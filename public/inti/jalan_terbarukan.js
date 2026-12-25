/* Jalan listrik terbarukan Indonesia per sistem pulau. Murni; uji: tests/jalan_terbarukan.test.mjs.
   Neraca satu hari rata-rata, 24 jam: hidro, panas bumi, bioenergi, dan bayu dibangun lebih dulu sampai batas wajarnya; surya dan baterai menutup sisanya.
   ponytail: satu hari rata-rata tanpa musim, awan berhari-hari, atau aliran antarpulau. Naikkan ke simulasi 8.760 jam bila data per jam tersedia. */
/** Belanja jaringan sebagai bagian dari belanja pembangkit dan baterai (asumsi, tertulis di layar). */
export const PORSI_JARINGAN = 0.2;
export const TETAP = ['panas_bumi', 'bioenergi', 'hidro', 'bayu'];
export const SUMBER = [...TETAP, 'surya'];
const jumlah = (a) => a.reduce((s, x) => s + x, 0);

/** Satu sistem pada satu tahun. porsi = bagian listrik terbarukan (0..1). Hasil: GW, GWh baterai, TWh per sumber, kurva 24 jam (GW). */
export function sistemTahun(s, tek, profil, { tahun, porsi, tumbuh = s.tumbuh, kemajuan = 1, efisiensi = 0.88 }) {
  const twh = s.listrik_twh * (1 + tumbuh) ** (tahun - s.tahun);
  const rata = twh / 8.76;
  const beban = profil.beban.map((x) => x * rata);
  const target = twh * porsi;
  const gw = {};
  const isi = {};
  let sisa = target;
  for (const k of TETAP) {
    const kini = s.kini_gw[k] ?? 0;
    const batas = Math.max(kini, kini + ((s.batas_gw[k] ?? 0) - kini) * kemajuan);
    const fk = tek[k].faktor_kapasitas * 8.76;
    gw[k] = Math.min(batas, kini + Math.max(0, sisa - kini * fk) / fk);
    isi[k] = Math.min(sisa, gw[k] * fk);
    sisa = Math.max(0, sisa - isi[k]);
  }
  // sumber tetap dan sisa fosil dianggap rata sepanjang hari
  const datar = (jumlah(Object.values(isi)) + (twh - target)) / 8.76;
  const hari = (E) => {
    let kurang = 0;
    let lebih = 0;
    profil.surya.forEach((p, i) => {
      const n = beban[i] - datar - E * p;
      if (n > 0) kurang += n;
      else lebih -= n;
    });
    return { kurang, lebih };
  };
  // energi surya harian E (GWh) terkecil yang kelebihannya, sesudah rugi baterai, menutup kekurangan malam
  let E = 0;
  let baterai = 0;
  if (sisa > 1e-9) {
    let a = 0;
    let b = jumlah(beban) * 3;
    for (let i = 0; i < 60; i++) {
      const m = (a + b) / 2;
      const h = hari(m);
      if (h.lebih * efisiensi >= h.kurang) b = m;
      else a = m;
    }
    E = b;
    baterai = hari(E).kurang / efisiensi;
  }
  gw.surya = Math.max(s.kini_gw.surya ?? 0, (E * 365) / s.kwh_per_kwp);
  isi.surya = sisa;
  return { twh, gw, isi, baterai_gwh: baterai, fosil_twh: twh - target, kurva: { beban, datar, surya: profil.surya.map((p) => E * p) } };
}

/** Seluruh Indonesia sepanjang tahun: porsi naik lurus sampai o.porsi pada o.akhir; biaya turun lurus ke capex_2040. */
export function jalan(d, o) {
  const awal = o.awal ?? 2026;
  const tek = Object.fromEntries(d.teknologi.map((t) => [t.id, t]));
  const profil = { beban: d.profil_beban, surya: d.profil_surya };
  const lama = o.akhir - awal;
  const laju = (s) => o.tumbuh ?? s.tumbuh;
  const kiniTwh = (s) => jumlah(TETAP.map((k) => (s.kini_gw[k] ?? 0) * tek[k].faktor_kapasitas * 8.76)) + ((s.kini_gw.surya ?? 0) * s.kwh_per_kwp) / 1000;
  const biaya = (k, y) => {
    const t = tek[k];
    const n = o.biaya?.[k] ?? t.capex.nilai;
    const z = t.capex_2040 == null ? n : (t.capex_2040 * n) / t.capex.nilai;
    return n + (z - n) * Math.min(1, (y - awal) / (2040 - awal));
  };
  const baris = [];
  let lalu = null;
  for (let y = awal; y <= o.akhir; y++) {
    const f = (y - awal) / lama;
    const kini = {};
    for (const s of d.sistem) {
      const mula = Math.min(1, kiniTwh(s) / (s.listrik_twh * (1 + laju(s)) ** (awal - s.tahun)));
      const h = sistemTahun(s, tek, profil, { tahun: y, porsi: mula + (Math.max(mula, o.porsi) - mula) * f, tumbuh: laju(s), kemajuan: f });
      if (lalu) {
        for (const k of SUMBER) h.gw[k] = Math.max(h.gw[k], lalu[s.id].gw[k]);
        h.baterai_gwh = Math.max(h.baterai_gwh, lalu[s.id].baterai_gwh);
      }
      kini[s.id] = h;
    }
    const semua = (ambil) => jumlah(d.sistem.map((s) => ambil(kini[s.id])));
    const dulu = (ambil) => (lalu ? jumlah(d.sistem.map((s) => ambil(lalu[s.id]))) : semua(ambil));
    const gw = {};
    const isi = {};
    const dana = {};
    let bangun = 0;
    let operasi = 0;
    for (const k of SUMBER) {
      gw[k] = semua((x) => x.gw[k]);
      isi[k] = semua((x) => x.isi[k]);
      const tambah = gw[k] - dulu((x) => x.gw[k]);
      dana[k] = (tambah * biaya(k, y)) / 1000; // GW x US$/kW = juta US$, dibagi 1.000 jadi miliar
      bangun += tambah * 1000 * (tek[k].kerja_bangun_orang_tahun_per_mw ?? 0);
      operasi += gw[k] * 1000 * (tek[k].kerja_operasi_per_mw ?? 0);
    }
    const baterai = semua((x) => x.baterai_gwh);
    dana.baterai = ((baterai - dulu((x) => x.baterai_gwh)) * biaya('baterai', y)) / 1000;
    dana.jaringan = jumlah(Object.values(dana)) * (o.porsi_jaringan ?? PORSI_JARINGAN);
    const twh = semua((x) => x.twh);
    const fosil = semua((x) => x.fosil_twh);
    baris.push({ tahun: y, twh, porsi: 1 - fosil / twh, gw, isi, baterai_gwh: baterai, dana, dana_total: jumlah(Object.values(dana)), kerja_bangun: bangun, kerja_operasi: operasi, fosil_twh: fosil, emisi_mt: fosil * (o.faktor_fosil ?? 0.95) });
    lalu = kini;
  }
  const a = baris[0];
  const z = baris.at(-1);
  const dana = jumlah(baris.map((b) => b.dana_total));
  return {
    baris, sistem: lalu, dana, dana_tahun: dana / Math.max(1, lama),
    kerja_puncak: Math.max(...baris.map((b) => b.kerja_bangun + b.kerja_operasi)), kerja_akhir: z.kerja_operasi,
    lahan_ha: jumlah(SUMBER.map((k) => (z.gw[k] - a.gw[k]) * 1000 * (tek[k].lahan_ha_per_mw ?? 0))),
  };
}

/** Penghematan terhadap jalan tanpa perubahan porsi: bahan bakar fosil (US$ miliar) dan emisi (juta ton) yang terhindar, dikurangi biaya operasi kapasitas baru. */
export function hemat(j, d, { bahan_bakar_usd_mwh, faktor_fosil = 0.95 }) {
  const tek = Object.fromEntries(d.teknologi.map((t) => [t.id, t]));
  const a = j.baris[0];
  const baris = j.baris.map((b) => {
    const diganti = Math.max(0, b.twh * (1 - a.porsi) - b.fosil_twh);
    const operasi = jumlah(SUMBER.map((k) => ((b.gw[k] - a.gw[k]) * tek[k].capex.nilai * (tek[k].opex_persen ?? 0)) / 1000));
    return { tahun: b.tahun, diganti_twh: diganti, bahan_bakar: (diganti * bahan_bakar_usd_mwh) / 1000, operasi, bersih: (diganti * bahan_bakar_usd_mwh) / 1000 - operasi, emisi_mt: diganti * faktor_fosil };
  });
  const total = (k) => jumlah(baris.map((b) => b[k]));
  return { baris, bahan_bakar: total('bahan_bakar'), operasi: total('operasi'), bersih: total('bersih'), emisi_mt: total('emisi_mt'), diganti_twh: total('diganti_twh') };
}

/** Bagian energi akhir yang bisa diganti listrik terbarukan. sektor: [{ id, energi, listrik, bisa_listrik (0..1 dari energi non-listrik), hemat (energi listrik per energi bahan bakar) }]. */
export function gantiEnergi(sektor, porsiListrik) {
  const baris = sektor.map((s) => {
    const pindah = (s.energi - s.listrik) * s.bisa_listrik;
    const listrik = s.listrik + pindah * s.hemat;
    const energi = s.energi - pindah + pindah * s.hemat;
    return { id: s.id, energi, listrik, terbarukan: listrik * porsiListrik };
  });
  const e = jumlah(baris.map((b) => b.energi));
  const kini = jumlah(sektor.map((s) => s.energi));
  return {
    baris, energi: e, turun: 1 - e / kini,
    porsi_tanpa_pindah: (jumlah(sektor.map((s) => s.listrik)) * porsiListrik) / kini,
    porsi_terbarukan: jumlah(baris.map((b) => b.terbarukan)) / e,
  };
}
