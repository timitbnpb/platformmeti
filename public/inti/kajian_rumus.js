/* Model tujuh program strategis di /kajian-program. Murni: dipakai layar dan uji (tests/kajian_rumus.test.mjs).
   model(kode, p) menerima parameter { kunci: angka } dan mengembalikan
   { tahun: [..], seri: { <kunci>: [..] }, hasil: { <kunci>: angka|null }, utama: <kunci hasil untuk uji kepekaan> }.
   Semua model menghitung kelayakan fisik dan biaya secara sederhana per tahun; bukan ramalan. Anggapan tetap ada di ANGGAPAN dan ditulis di layar. */
export const ANGGAPAN = { horizon: 2045, psel_bunga: 0.1, psel_umur: 20, h2_umur: 20 };
const deretTahun = (a, b) => Array.from({ length: Math.max(1, b - a + 1) }, (_, i) => a + i);
const naik = (awal, akhir, a, b, y) => (y >= b ? akhir : y <= a ? awal : awal + ((akhir - awal) * (y - a)) / (b - a));
/** Cicilan tahunan per satu satuan modal. */
export const anuitas = (bunga, umur) => (bunga > 0 ? bunga / (1 - (1 + bunga) ** -umur) : 1 / umur);
const jumlah = (a) => a.reduce((s, x) => s + x, 0);
const pada = (tahun, y) => Math.min(tahun.length - 1, Math.max(0, y - tahun[0]));

/** Kapasitas yang tumbuh: tambahan tahunan naik sebesar g sampai batas atas, berhenti di target. */
function tumbuh(tahun, awal, tambah, g, maks, target) {
  let kap = awal, laju = tambah;
  const isi = [awal], tambahan = [0];
  for (let i = 1; i < tahun.length; i++) {
    if (i > 1) laju *= 1 + g;
    const t = Math.max(0, Math.min(laju, maks, target - kap));
    kap += t; isi.push(kap); tambahan.push(t);
  }
  const j = isi.findIndex((v) => v >= target - 1e-9);
  return { isi, tambahan, capai: j < 0 ? null : tahun[j] };
}
const rentang = (p) => deretTahun(p.tahun_awal, Math.max(ANGGAPAN.horizon, p.tahun_target));

function plts(p) {
  const tahun = rentang(p), t = tumbuh(tahun, p.kapasitas_awal_gw, p.tambah_awal_gw * (1 + p.pertumbuhan_tambahan), p.pertumbuhan_tambahan, p.tambahan_maks_gw, p.target_gw), j = pada(tahun, p.tahun_target);
  const perW = p.porsi_desa * (p.capex_desa_usd_w + (p.jam_baterai * p.capex_baterai_usd_kwh) / 1000) + p.porsi_utilitas * p.capex_utilitas_usd_w + p.porsi_terapung * p.capex_terapung_usd_w + p.porsi_atap * p.capex_atap_usd_w;
  const dana = t.tambahan.map((g, i) => g * perW * (1 - p.penurunan_biaya) ** i); // GW x USD/W = miliar USD
  const s = (a) => jumlah(a.slice(0, j + 1)), kap = t.isi[j], twh = (kap * p.produksi_kwh_per_kwp) / 1000, baru = s(t.tambahan);
  return { tahun, utama: 'kapasitas', seri: { terpasang: t.isi, jalur_target: tahun.map((y) => naik(p.kapasitas_awal_gw, p.target_gw, p.tahun_awal, p.tahun_target, y)), dana_tahunan: dana },
    hasil: { kapasitas: kap, kurang: Math.max(0, p.target_gw - kap), capai: t.capai, tambah_perlu: (p.target_gw - p.kapasitas_awal_gw) / Math.max(1, p.tahun_target - p.tahun_awal), dana: s(dana), listrik: twh,
      pangsa_listrik: twh / (p.permintaan_listrik_twh * (1 + p.pertumbuhan_listrik) ** (p.tahun_target - p.tahun_awal)), emisi: twh * p.faktor_emisi_t_mwh, lahan: baru * 1000 * (p.porsi_desa + p.porsi_utilitas) * p.lahan_ha_per_mw,
      baterai: baru * p.porsi_desa * p.jam_baterai, kerja: baru * 1000 * p.tenaga_kerja_per_mw, modul_dn: baru ? s(t.tambahan.map((g) => Math.min(g, p.kapasitas_modul_dn_gw))) / baru : null } };
}

/** Kebutuhan bahan bakar nabati, kapasitas pabrik, dan pasokannya; dipakai B50, E10, dan SAF. */
function campuran(p, permintaan, tumbuhPermintaan, kapasitas, cakupan = 1) {
  const tahun = rentang(p), minta = tahun.map((_, i) => permintaan * (1 + tumbuhPermintaan) ** i), butuh = minta.map((v, i) => v * naik(p.kadar_awal, p.kadar_target * cakupan, p.tahun_awal, p.tahun_target, tahun[i]));
  const kap = tahun.map((_, i) => (kapasitas + p.tambah_kapasitas_kl_tahun * i) * p.utilisasi_maks), pasok = butuh.map((b, i) => Math.min(b, kap[i]));
  const j = pada(tahun, p.tahun_target), k = tahun.findIndex((y, i) => y >= p.tahun_target && kap[i] >= butuh[i]);
  return { tahun, minta, butuh, kap, pasok, j, capai: k < 0 ? null : tahun[k] };
}

function b50(p) {
  const c = campuran(p, p.permintaan_solar_kl, p.pertumbuhan_solar, p.kapasitas_fame_kl), { j } = c;
  const cpo = c.pasok.map((v) => (v * 1000) / p.l_fame_per_t_cpo), produksi = c.tahun.map((_, i) => p.produksi_cpo_t * (1 + p.pertumbuhan_cpo) ** i), sisa = produksi.map((v, i) => v - p.pangan_oleokimia_t - cpo[i]);
  const harga = (p.harga_cpo_usd_t + p.biaya_olah_usd_t) / p.l_fame_per_t_cpo, selisih = harga - p.harga_solar_usd_l, insentif = (Math.max(0, selisih) * c.pasok[j] * 1000) / 1e9, pungutan = (p.pungutan_usd_t * Math.max(0, Math.min(p.volume_ekspor_kena_pungutan_t, p.volume_ekspor_kena_pungutan_t * (sisa[j] / p.ekspor_t)))) / 1e9;
  return { tahun: c.tahun, utama: 'neraca_dana', seri: { butuh: c.butuh, pasok_maks: c.kap, ekspor_sisa: sisa },
    hasil: { butuh: c.butuh[j], pasok: c.pasok[j], kurang: c.butuh[j] - c.pasok[j], kadar_nyata: c.pasok[j] / c.minta[j], capai: c.capai, cpo: cpo[j], pangsa_cpo: cpo[j] / produksi[j], ekspor_sisa: sisa[j], ekspor_ubah: sisa[j] / p.ekspor_t - 1, harga_fame: harga, insentif, pungutan, neraca_dana: pungutan - insentif,
      hemat_impor: Math.min(p.impor_solar_kl, Math.max(0, c.pasok[j] - c.pasok[0])), emisi: (c.pasok[j] * 1000 * p.emisi_solar_kg_l * p.penurunan_emisi) / 1e9, lahan_setara: Math.max(0, cpo[j] - cpo[0]) / p.hasil_cpo_t_ha } };
}

function e10(p) {
  const c = campuran(p, p.permintaan_bensin_kl, p.pertumbuhan_bensin, p.kapasitas_fuel_grade_kl, p.cakupan_wilayah), { j } = c, bahan = {}, lahan = {};
  for (const b of ['tetes', 'tebu', 'jagung', 'singkong', 'sorgum']) { bahan[b] = (c.pasok[j] * p['porsi_' + b] * 1000) / p[`l_per_t_${b}`]; if (b !== 'tetes') lahan[b] = bahan[b] / p['t_ha_' + b]; }
  return { tahun: c.tahun, utama: 'kurang', seri: { butuh: c.butuh, pasok_maks: c.kap },
    hasil: { butuh: c.butuh[j], pasok: c.pasok[j], kurang: c.butuh[j] - c.pasok[j], capai: c.capai, bahan_t: jumlah(Object.values(bahan)), tetes_terpakai: bahan.tetes / p.tetes_tersedia_t, lahan: jumlah(Object.values(lahan)), selisih_harga: p.harga_etanol_usd_l - p.harga_bensin_usd_l * p.rasio_energi,
      beban: ((p.harga_etanol_usd_l - p.harga_bensin_usd_l * p.rasio_energi) * c.butuh[j] * 1000) / 1e9, hemat_impor: Math.min(p.impor_bensin_kl, c.pasok[j] * p.rasio_energi), emisi: (c.pasok[j] * 1000 * p.rasio_energi * p.emisi_bensin_kg_l * p.penurunan_emisi) / 1e9 }, rinci: { bahan, lahan } };
}

function saf(p) {
  const c = campuran(p, p.permintaan_avtur_kl, p.pertumbuhan_avtur, p.kapasitas_saf_kl), { j } = c, t = (c.butuh[j] * 1000) / p.l_saf_per_t_bahan;
  return { tahun: c.tahun, utama: 'kurang', seri: { butuh: c.butuh, pasok_maks: c.kap },
    hasil: { butuh: c.butuh[j], pasok: c.pasok[j], kurang: c.butuh[j] - c.pasok[j], capai: c.capai, bahan_t: t, jelantah_terpakai: (t * p.porsi_jelantah) / p.jelantah_tersedia_t, residu_terpakai: (t * p.porsi_residu_sawit) / p.residu_sawit_tersedia_t, cpo: t * p.porsi_cpo,
      beban: ((p.harga_saf_usd_l - p.harga_avtur_usd_l) * c.butuh[j] * 1000) / 1e9, kenaikan_avtur: ((p.harga_saf_usd_l / p.harga_avtur_usd_l - 1) * c.butuh[j]) / c.minta[j], dana: (Math.max(0, c.butuh[j] / p.utilisasi_maks - p.kapasitas_saf_kl) * 1000 * p.capex_usd_per_l_tahun) / 1e9, emisi: (c.pasok[j] * 1000 * p.emisi_avtur_kg_l * p.penurunan_emisi) / 1e9 } };
}

function psel(p) {
  const tahun = rentang(p), jadi = (1 - p.peluang_batal) * p.mulai_bangun_per_tahun, n = tahun.map((_, i) => Math.min(p.fasilitas_target, p.fasilitas_beroperasi + jadi * Math.max(0, i + 1 - p.lama_bangun_tahun)));
  const j = pada(tahun, p.tahun_target), k = n.findIndex((v) => v >= p.fasilitas_target - 1e-9), olah = n[j] * p.ton_hari_per_fasilitas, mw = (olah / 1000) * p.mw_per_1000_ton_hari, twh = (mw * 8760 * p.faktor_kapasitas) / 1e6;
  const kwhT = (p.mw_per_1000_ton_hari * 1000 * 24 * p.faktor_kapasitas) / 1000, biaya = (p.capex_usd_juta_per_1000_ton_hari * 1e6 * anuitas(ANGGAPAN.psel_bunga, ANGGAPAN.psel_umur)) / (365 * 1000) + p.biaya_operasi_usd_t;
  return { tahun, utama: 'biaya_layanan', seri: { fasilitas: n, jalur_target: tahun.map((y) => naik(p.fasilitas_beroperasi, p.fasilitas_target, p.tahun_awal, p.tahun_target, y)) },
    hasil: { fasilitas: n[j], kurang: p.fasilitas_target - n[j], capai: k < 0 ? null : tahun[k], olah, pangsa_sampah: olah / (p.timbulan_t_hari * (1 + p.pertumbuhan_timbulan) ** (p.tahun_target - p.tahun_awal)), daya: mw, listrik: twh, dana: ((p.fasilitas_target - p.fasilitas_beroperasi) * p.ton_hari_per_fasilitas * p.capex_usd_juta_per_1000_ton_hari) / 1e6,
      biaya_ton: biaya, pendapatan_ton: kwhT * p.harga_listrik_usd_kwh, biaya_layanan: biaya - kwhT * p.harga_listrik_usd_kwh, emisi: (olah * 365 * p.emisi_dihindari_t_per_t) / 1e6, abu: olah * p.residu_abu } };
}

function jaringan(p) {
  const tahun = rentang(p), j = pada(tahun, p.tahun_target);
  const km = tumbuh(tahun, 0, p.bangun_awal_km_tahun, p.pertumbuhan_bangun, p.bangun_maks_km_tahun, p.transmisi_target_km), simpan = tumbuh(tahun, p.simpan_awal_gw, p.tambah_simpan_gw_tahun, p.pertumbuhan_simpan, p.simpan_maks_gw_tahun, p.simpan_target_gw), et = tumbuh(tahun, p.terbarukan_awal_gw, p.tambah_terbarukan_gw_tahun, p.pertumbuhan_terbarukan, Infinity, p.terbarukan_target_gw);
  const tertahan = et.isi.map((v, i) => Math.max(0, v - p.terbarukan_awal_gw - km.isi[i] / p.km_per_gw_terbarukan));
  return { tahun, utama: 'tertahan', seri: { transmisi: km.isi, simpan: simpan.isi, terbarukan: et.isi, tertahan },
    hasil: { transmisi: km.isi[j], kurang: p.transmisi_target_km - km.isi[j], capai: km.capai, simpan: simpan.isi[j], simpan_capai: simpan.capai, terbarukan: et.isi[j], tertahan: tertahan[j], terbuang: (tertahan[j] * 8.76 * p.faktor_kapasitas_terbarukan * p.pangsa_terbuang_bila_kurang),
      km_perlu: p.transmisi_target_km / Math.max(1, p.tahun_target - p.tahun_awal), dana_transmisi: (p.transmisi_target_km * p.capex_usd_juta_km) / 1000, dana_simpan: ((p.simpan_target_gw - p.simpan_awal_gw) * p.jam_simpan * p.capex_baterai_usd_kwh) / 1000 } };
}

function energiBaru(p) {
  const tahun = rentang({ ...p, tahun_target: Math.max(p.pltn_tahun_target, p.h2_tahun_target) }), mulai = Math.ceil(p.tahun_awal + p.pltn_persiapan_tahun + p.pltn_lama_bangun_tahun + p.pltn_keterlambatan_tahun), bangun = p.pltn_lama_bangun_tahun + p.pltn_keterlambatan_tahun;
  const modal = p.pltn_capex_usd_kw * (1 + p.pltn_pembengkakan) * (1 + p.biaya_modal) ** (bangun / 2), lcoe = (modal * anuitas(p.biaya_modal, p.pltn_umur_tahun)) / (8.76 * p.pltn_faktor_kapasitas) + p.pltn_operasi_usd_mwh;
  const minta = tahun.map((_, i) => p.h2_permintaan_t * (1 + p.h2_pertumbuhan) ** i), hijau = minta.map((v, i) => v * naik(0, p.h2_porsi_hijau_target, p.tahun_awal, p.h2_tahun_target, tahun[i])), k = pada(tahun, p.h2_tahun_target), twh = (hijau[k] * p.elektroliser_kwh_kg) / 1e6;
  const h2 = p.elektroliser_kwh_kg * p.harga_listrik_hijau_usd_kwh + (p.elektroliser_capex_usd_kw * anuitas(p.biaya_modal, ANGGAPAN.h2_umur) * p.elektroliser_kwh_kg) / (8760 * p.elektroliser_faktor_beban);
  return { tahun, utama: 'pltn_biaya', seri: { pltn: tahun.map((y) => (y >= mulai ? p.pltn_target_gw : 0)), h2_hijau: hijau },
    hasil: { pltn_mulai: mulai, pltn_mundur: mulai - p.pltn_tahun_target, pltn_dana: p.pltn_target_gw * (modal / 1000), pltn_biaya: lcoe, pltn_listrik: p.pltn_target_gw * 8.76 * p.pltn_faktor_kapasitas, h2_hijau: hijau[k], h2_listrik: twh, h2_elektroliser: twh / (8.76 * p.elektroliser_faktor_beban), h2_biaya: h2, h2_selisih: h2 - p.harga_h2_abu_usd_kg,
      h2_emisi: (hijau[k] * p.emisi_h2_abu_kg_kg) / 1e6, h2_emisi_jaringan: p.elektroliser_kwh_kg * p.faktor_emisi_t_mwh } };
}

function pembiayaan(p) {
  const tahun = rentang(p), j = pada(tahun, p.tahun_target), nyata = tahun.map((_, i) => p.realisasi_usd_miliar_tahun * (1 + p.pertumbuhan_realisasi) ** i + (i ? p.dana_publik_tambahan_usd_miliar_tahun * (1 + p.daya_ungkit) : 0)), butuh = tahun.map(() => p.kebutuhan_usd_miliar_tahun);
  const s = (a) => jumlah(a.slice(1, j + 1)), lcoe = (b) => (p.capex_plts_usd_kw * anuitas(b, p.umur_proyek_tahun) + p.operasi_usd_kw_tahun) / p.produksi_kwh_per_kwp, k = nyata.findIndex((v) => v >= p.kebutuhan_usd_miliar_tahun);
  const kurang = s(butuh.map((v, i) => Math.max(0, v - nyata[i])));
  return { tahun, utama: 'kurang', seri: { butuh, nyata: nyata.map((v, i) => Math.min(v, butuh[i])) }, // deret berhenti di kebutuhan: dana di atasnya tidak berarti
    hasil: { nyata: nyata[j], kurang, capai: k < 0 ? null : tahun[k], publik_perlu: kurang / Math.max(1, p.tahun_target - p.tahun_awal) / (1 + p.daya_ungkit), jetp_terserap: p.jetp_disetujui_usd_miliar / p.jetp_komitmen_usd_miliar, listrik_indonesia: lcoe(p.biaya_modal_indonesia), listrik_pembanding: lcoe(p.biaya_modal_pembanding), selisih_modal: lcoe(p.biaya_modal_indonesia) / lcoe(p.biaya_modal_pembanding) - 1, ruang_harga: p.harga_patokan_usd_kwh - lcoe(p.biaya_modal_indonesia) } };
}

export const MODEL = { 'plts-100gw': plts, b50, e10, 'green-refinery-saf': saf, psel, 'jaringan-penyimpanan': jaringan, 'energi-baru': energiBaru, 'pembiayaan-transisi': pembiayaan };
export const model = (kode, p) => MODEL[kode](p);
/** { kunci: { nilai } } dan ubahan skenario menjadi { kunci: angka }. */
export const nilaiParam = (param, ubah = {}) => Object.fromEntries(Object.entries(param).map(([k, x]) => [k, ubah[k] ?? x.nilai]));
/** Kepekaan: ubah satu parameter ke min dan maks, sisanya tetap; urut dari pengaruh terbesar pada hasil utama. */
export function kepekaan(kode, param, dasar = nilaiParam(param), kunci = null) {
  const h0 = model(kode, dasar), u = kunci || h0.utama, v0 = h0.hasil[u];
  return Object.entries(param).filter(([k, x]) => !/^(tahun_awal|kurs_)/.test(k) && x.min != null && x.maks != null && x.min !== x.maks).map(([k, x]) => ({ k, rendah: model(kode, { ...dasar, [k]: x.min }).hasil[u], tinggi: model(kode, { ...dasar, [k]: x.maks }).hasil[u] }))
    .filter((r) => Number.isFinite(r.rendah) && Number.isFinite(r.tinggi)).map((r) => ({ ...r, dasar: v0, lebar: Math.max(Math.abs(r.tinggi - v0), Math.abs(r.rendah - v0)) })).filter((r) => r.lebar > 0).sort((a, b) => b.lebar - a.lebar);
}
