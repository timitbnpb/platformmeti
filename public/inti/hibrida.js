/* Simulasi pembangkit hibrida surya, angin, baterai, dan diesel per jam: kendali biasa lawan kendali cerdas. Murni; uji: tests/hibrida.test.mjs.
   Biasa: baterai menutup kekurangan, diesel menyala bila baterai habis dan hanya mengikuti beban.
   Cerdas: sebagian beban digeser ke jam yang kelebihan listrik (memakai prakiraan sehari ke depan), dan saat harus menyala diesel bekerja di daya hemat sambil mengisi baterai.
   ponytail: cuaca buatan yang berulang sama, prakiraan dianggap tepat, tanpa rugi jaringan dan umur baterai. Ganti deret cuaca dengan data terukur untuk rancangan sungguhan. */
const jumlah = (a) => a.reduce((s, x) => s + x, 0);

/** Deret acak yang selalu sama untuk benih yang sama. */
function acak(benih) {
  let s = benih >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Faktor kapasitas per jam. surya_harian = jam puncak rata-rata (kWh per kWp per hari), fk_angin = faktor kapasitas rata-rata. */
export function cuaca({ hari = 28, surya_harian = 4.2, fk_angin = 0.25, benih = 7 }) {
  const r = acak(benih);
  const bentuk = Array.from({ length: 24 }, (_, j) => Math.max(0, Math.sin(((j - 5.5) / 13) * Math.PI)) * (j > 5 && j < 19 ? 1 : 0));
  const jb = jumlah(bentuk);
  let surya = [];
  let angin = [];
  let lalu = 0.5;
  for (let h = 0; h < hari; h++) {
    const cerah = 0.4 + 0.9 * r();
    for (let j = 0; j < 24; j++) {
      surya.push((bentuk[j] / jb) * cerah);
      lalu = 0.9 * lalu + 0.1 * r() * (1 + 0.25 * Math.sin(((j - 9) / 24) * 2 * Math.PI)); // angin berubah pelan dan sedikit lebih kuat sore
      angin.push(lalu ** 3);
    }
  }
  const skala = (a, rata) => { const k = (rata * a.length) / jumlah(a); return a.map((x) => Math.min(1, x * k)); };
  surya = skala(surya, surya_harian / 24);
  angin = skala(angin, fk_angin);
  return { hari, surya, angin };
}

/** Geser porsi beban harian ke jam dengan kelebihan terbesar; jumlah per hari tetap. */
export function geserBeban(beban, sumber, porsi) {
  const o = beban.slice();
  for (let h = 0; h + 24 <= beban.length; h += 24) {
    const lebih = Array.from({ length: 24 }, (_, j) => Math.max(0, sumber[h + j] - beban[h + j]));
    const n = jumlah(lebih);
    if (!n) continue;
    const kurang = Array.from({ length: 24 }, (_, j) => Math.max(0, beban[h + j] - sumber[h + j]) * porsi);
    const pindah = Math.min(jumlah(kurang), n);
    const kk = jumlah(kurang);
    for (let j = 0; j < 24; j++) o[h + j] += (pindah * lebih[j]) / n - (kk ? (pindah * kurang[j]) / kk : 0);
  }
  return o;
}

/** p: { beban_harian_kwh, profil_beban[24] rata-rata 1, surya_kw, angin_kw, baterai_kwh, diesel_kw, efisiensi, kedalaman, liter_kwh, porsi_kosong, porsi_geser }. */
export function simulasi(p, c, cerdas) {
  const jam = c.surya.length;
  const sumber = c.surya.map((x, i) => x * p.surya_kw + c.angin[i] * p.angin_kw);
  const asal = Array.from({ length: jam }, (_, i) => (p.beban_harian_kwh / 24) * p.profil_beban[i % 24]);
  const beban = cerdas ? geserBeban(asal, sumber, p.porsi_geser ?? 0.15) : asal;
  const pakai = p.baterai_kwh * (p.kedalaman ?? 0.8);
  const ef = p.efisiensi ?? 0.9;
  const kosong = p.porsi_kosong ?? 0.25; // bagian bahan bakar yang habis walau daya nol, dibanding saat daya penuh
  let isi = pakai / 2;
  const o = { liter: 0, diesel_kwh: 0, terbuang: 0, padam: 0, jam_diesel: 0, deret: [] };
  for (let i = 0; i < jam; i++) {
    const selisih = sumber[i] - beban[i];
    let diesel = 0;
    let buang = 0;
    let padam = 0;
    if (selisih >= 0) {
      const masuk = Math.min(selisih * ef, pakai - isi);
      isi += masuk;
      buang = selisih - masuk / ef;
    } else {
      const butuh = -selisih;
      if (isi >= butuh) isi -= butuh;
      else {
        const perlu = cerdas ? Math.max(0, butuh - isi) : butuh;
        const ruang = cerdas ? (pakai - Math.max(0, isi - butuh)) / ef : 0;
        diesel = Math.min(p.diesel_kw, cerdas ? Math.min(Math.max(perlu, p.diesel_kw * 0.8), butuh + ruang) : perlu);
        const net = diesel - butuh;
        if (net >= 0) isi = Math.min(pakai, isi + net * ef);
        else { const ambil = Math.min(isi, -net); isi -= ambil; padam = -net - ambil; }
      }
    }
    if (diesel > 0) {
      o.liter += p.liter_kwh * (kosong * p.diesel_kw + (1 - kosong) * diesel);
      o.jam_diesel += 1;
    }
    o.diesel_kwh += diesel;
    o.terbuang += buang;
    o.padam += padam;
    o.deret.push({ beban: beban[i], surya: c.surya[i] * p.surya_kw, angin: c.angin[i] * p.angin_kw, diesel, isi: pakai ? isi / pakai : 0 });
  }
  const total = jumlah(beban);
  const terlayani = total - o.padam; // porsi terbarukan hanya dari listrik yang benar-benar sampai; tanpa listrik terlayani tidak ada porsinya
  const kali = 365 / c.hari;
  return { ...o, beban_kwh: total, porsi_terbarukan: terlayani > 1e-6 * total ? Math.max(0, 1 - o.diesel_kwh / terlayani) : null, porsi_terbuang: o.terbuang / Math.max(1e-9, jumlah(sumber)), porsi_padam: o.padam / total, liter_tahun: o.liter * kali, beban_tahun: total * kali };
}

/** Biaya listrik per kWh (US$) dari modal tahunan, operasi, dan solar. */
export function biayaListrik(p, h, b) {
  const an = (n) => (b.bunga ? b.bunga / (1 - (1 + b.bunga) ** -n) : 1 / n);
  const tetap = p.surya_kw * b.surya + p.angin_kw * b.angin + (b.kendali ?? 0);
  const modal = tetap * an(b.umur) + p.baterai_kwh * b.baterai * an(b.umur_baterai ?? 10);
  const operasi = (tetap + p.baterai_kwh * b.baterai) * (b.opex ?? 0.02);
  const solar = h.liter_tahun * b.solar_liter;
  return { modal_awal: tetap + p.baterai_kwh * b.baterai, per_kwh: (modal + operasi + solar) / (h.beban_tahun * (1 - h.porsi_padam)), solar_tahun: solar };
}
