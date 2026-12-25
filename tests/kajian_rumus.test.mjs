// Model /kajian-program: hitungan tangan per program, dan data terbit melengkapi semua parameternya.
import test from 'node:test';
import assert from 'node:assert/strict';
import { model, MODEL, anuitas, kepekaan, nilaiParam } from '../public/inti/kajian_rumus.js';

const dekat = (a, b, t = 1e-6) => assert.ok(Math.abs(a - b) <= t * Math.max(1, Math.abs(b)), `${a} bukan ${b}`);
const DASAR = { tahun_awal: 2026, tahun_target: 2028 };
const P = {
  'plts-100gw': { ...DASAR, kapasitas_awal_gw: 2, target_gw: 10, tambah_awal_gw: 1, pertumbuhan_tambahan: 1, tambahan_maks_gw: 3, porsi_desa: 0.5, porsi_utilitas: 0.5, porsi_terapung: 0, porsi_atap: 0, capex_desa_usd_w: 1, capex_utilitas_usd_w: 1, capex_terapung_usd_w: 1, capex_atap_usd_w: 1, penurunan_biaya: 0, jam_baterai: 4, capex_baterai_usd_kwh: 250, produksi_kwh_per_kwp: 1300, faktor_emisi_t_mwh: 0.8, lahan_ha_per_mw: 1, tenaga_kerja_per_mw: 10, kapasitas_modul_dn_gw: 1, permintaan_listrik_twh: 91, pertumbuhan_listrik: 0 },
  b50: { ...DASAR, permintaan_solar_kl: 40e6, pertumbuhan_solar: 0, kadar_awal: 0.4, kadar_target: 0.5, kapasitas_fame_kl: 18e6, utilisasi_maks: 1, tambah_kapasitas_kl_tahun: 0, l_fame_per_t_cpo: 1000, produksi_cpo_t: 50e6, pertumbuhan_cpo: 0, pangan_oleokimia_t: 12e6, ekspor_t: 22e6, harga_cpo_usd_t: 900, biaya_olah_usd_t: 100, harga_solar_usd_l: 0.6, pungutan_usd_t: 100, volume_ekspor_kena_pungutan_t: 22e6, emisi_solar_kg_l: 2.7, penurunan_emisi: 0.5, hasil_cpo_t_ha: 4, impor_solar_kl: 5e6 },
  e10: { ...DASAR, permintaan_bensin_kl: 40e6, pertumbuhan_bensin: 0, kadar_awal: 0, kadar_target: 0.1, cakupan_wilayah: 0.5, kapasitas_fuel_grade_kl: 1e6, tambah_kapasitas_kl_tahun: 0, utilisasi_maks: 0.5, porsi_tetes: 0.5, porsi_tebu: 0.5, porsi_jagung: 0, porsi_singkong: 0, porsi_sorgum: 0, l_per_t_tetes: 250, l_per_t_tebu: 70, l_per_t_jagung: 400, l_per_t_singkong: 160, l_per_t_sorgum: 60, t_ha_tebu: 70, t_ha_jagung: 6, t_ha_singkong: 25, t_ha_sorgum: 50, tetes_tersedia_t: 2e6, harga_etanol_usd_l: 0.8, harga_bensin_usd_l: 0.6, rasio_energi: 0.7, emisi_bensin_kg_l: 2.3, penurunan_emisi: 0.6, impor_bensin_kl: 20e6 },
  'green-refinery-saf': { ...DASAR, permintaan_avtur_kl: 5e6, pertumbuhan_avtur: 0, kadar_awal: 0, kadar_target: 0.02, kapasitas_saf_kl: 0, tambah_kapasitas_kl_tahun: 25000, utilisasi_maks: 1, jelantah_tersedia_t: 200000, residu_sawit_tersedia_t: 1e6, porsi_jelantah: 1, porsi_residu_sawit: 0, porsi_cpo: 0, l_saf_per_t_bahan: 1000, harga_saf_usd_l: 1.8, harga_avtur_usd_l: 0.6, emisi_avtur_kg_l: 2.5, penurunan_emisi: 0.8, capex_usd_per_l_tahun: 2 },
  psel: { ...DASAR, fasilitas_beroperasi: 2, fasilitas_target: 10, mulai_bangun_per_tahun: 4, lama_bangun_tahun: 2, ton_hari_per_fasilitas: 1000, mw_per_1000_ton_hari: 20, faktor_kapasitas: 0.8, capex_usd_juta_per_1000_ton_hari: 150, biaya_operasi_usd_t: 20, timbulan_t_hari: 100000, pertumbuhan_timbulan: 0, harga_listrik_usd_kwh: 0.2, emisi_dihindari_t_per_t: 0.5, residu_abu: 0.2, peluang_batal: 0.25 },
  'jaringan-penyimpanan': { ...DASAR, transmisi_target_km: 4000, bangun_awal_km_tahun: 1000, pertumbuhan_bangun: 0, bangun_maks_km_tahun: 5000, capex_usd_juta_km: 0.5, simpan_awal_gw: 0, simpan_target_gw: 2, tambah_simpan_gw_tahun: 1, pertumbuhan_simpan: 0, simpan_maks_gw_tahun: 9, jam_simpan: 4, capex_baterai_usd_kwh: 200, terbarukan_awal_gw: 15, terbarukan_target_gw: 30, tambah_terbarukan_gw_tahun: 3, pertumbuhan_terbarukan: 0, km_per_gw_terbarukan: 1000, faktor_kapasitas_terbarukan: 0.5, pangsa_terbuang_bila_kurang: 0.5 },
  'energi-baru': { tahun_awal: 2026, pltn_target_gw: 0.5, pltn_tahun_target: 2034, pltn_persiapan_tahun: 4, pltn_lama_bangun_tahun: 6, pltn_keterlambatan_tahun: 2, pltn_capex_usd_kw: 6000, pltn_pembengkakan: 0.5, pltn_faktor_kapasitas: 0.9, pltn_operasi_usd_mwh: 25, pltn_umur_tahun: 60, biaya_modal: 0, h2_permintaan_t: 1.75e6, h2_pertumbuhan: 0, h2_porsi_hijau_target: 0.1, h2_tahun_target: 2030, elektroliser_kwh_kg: 50, elektroliser_capex_usd_kw: 1752, elektroliser_faktor_beban: 0.5, harga_listrik_hijau_usd_kwh: 0.06, harga_h2_abu_usd_kg: 2, emisi_h2_abu_kg_kg: 10, faktor_emisi_t_mwh: 0.8 },
  'pembiayaan-transisi': { ...DASAR, kebutuhan_usd_miliar_tahun: 10, realisasi_usd_miliar_tahun: 2, pertumbuhan_realisasi: 0, porsi_publik: 0.3, daya_ungkit: 2, dana_publik_tambahan_usd_miliar_tahun: 1, jetp_komitmen_usd_miliar: 20, jetp_disetujui_usd_miliar: 3, biaya_modal_indonesia: 0.1, biaya_modal_pembanding: 0.05, porsi_utang: 0.7, umur_proyek_tahun: 25, capex_plts_usd_kw: 1000, produksi_kwh_per_kwp: 1300, operasi_usd_kw_tahun: 13, harga_patokan_usd_kwh: 0.0695 },
};
const M = Object.fromEntries(Object.entries(P).map(([k, p]) => [k, model(k, p)]));

test('PLTS: laju dibatasi, uang dan listrik cocok hitungan tangan', () => {
  const h = M['plts-100gw'].hasil; // tambahan 2027 = 2 GW, 2028 = 3 GW (dibatasi)
  dekat(h.kapasitas, 7); dekat(h.kurang, 3); assert.equal(h.capai, 2029); dekat(h.dana, 7.5); dekat(h.listrik, 9.1); dekat(h.pangsa_listrik, 0.1); dekat(h.modul_dn, 0.4); dekat(h.baterai, 10);
});
test('B50: pabrik membatasi campuran, ekspor dan dana mengikuti', () => {
  const h = M.b50.hasil;
  dekat(h.butuh, 20e6); dekat(h.pasok, 18e6); dekat(h.kadar_nyata, 0.45); assert.equal(h.capai, null); dekat(h.cpo, 18e6); dekat(h.ekspor_sisa, 20e6); dekat(h.insentif, 7.2); dekat(h.pungutan, 2); dekat(h.neraca_dana, -5.2); dekat(h.lahan_setara, 0.5e6);
});
test('E10: cakupan wilayah, bahan baku, dan lahan', () => {
  const { hasil: h, rinci } = M.e10;
  dekat(h.butuh, 2e6); dekat(h.pasok, 0.5e6); dekat(h.kurang, 1.5e6); dekat(rinci.bahan.tetes, 1e6); dekat(h.tetes_terpakai, 0.5); dekat(rinci.lahan.tebu, (250000 * 1000) / 70 / 70); dekat(h.selisih_harga, 0.38);
});
test('SAF: kebutuhan bahan baku dan kenaikan harga avtur', () => {
  const h = M['green-refinery-saf'].hasil;
  dekat(h.butuh, 100000); dekat(h.pasok, 50000); dekat(h.jelantah_terpakai, 0.5); dekat(h.kenaikan_avtur, 0.04); dekat(h.beban, 0.12); dekat(h.dana, 0.2);
});
test('PSEL: antrean bangun, proyek batal, dan biaya layanan per ton', () => {
  const h = M.psel.hasil; // 4 x 0,75 proyek per tahun, dua tahun bangun: 2 + 3 pada 2028
  dekat(h.fasilitas, 5); dekat(h.pangsa_sampah, 0.05); dekat(h.pendapatan_ton, 76.8); dekat(h.biaya_ton, (150e6 * anuitas(0.1, 20)) / 365000 + 20); assert.ok(h.biaya_layanan < 0);
});
test('Jaringan: terbarukan yang tertahan dan listrik terbuang', () => {
  const h = M['jaringan-penyimpanan'].hasil;
  dekat(h.transmisi, 2000); dekat(h.tertahan, 4); dekat(h.terbuang, 4 * 8.76 * 0.25); dekat(h.dana_transmisi, 2); dekat(h.dana_simpan, 1.6);
});
test('Energi baru: jadwal PLTN dan biaya hidrogen', () => {
  const h = M['energi-baru'].hasil;
  assert.equal(h.pltn_mulai, 2038); assert.equal(h.pltn_mundur, 4); dekat(h.pltn_biaya, 9000 / 60 / (8.76 * 0.9) + 25); dekat(h.h2_listrik, 8.75); dekat(h.h2_biaya, 3 + (1752 / 20) * 50 / 4380);
});
test('Pembiayaan: kesenjangan dan pengaruh biaya modal', () => {
  const h = M['pembiayaan-transisi'].hasil;
  dekat(h.nyata, 5); dekat(h.kurang, 10); dekat(h.publik_perlu, 10 / 2 / 3); assert.ok(h.selisih_modal > 0.4 && h.selisih_modal < 0.6); dekat(h.jetp_terserap, 0.15);
});
test('kepekaan urut dari pengaruh terbesar; semua model tanpa NaN', () => {
  assert.deepEqual(Object.keys(MODEL).sort(), Object.keys(P).sort());
  for (const [k, m] of Object.entries(M)) for (const [n, v] of Object.entries(m.hasil)) assert.ok(v === null || Number.isFinite(v), `${k}.${n}`);
  const prm = Object.fromEntries(Object.entries(P['plts-100gw']).map(([k, v]) => [k, { nilai: v, min: v, maks: v }])); prm.tambahan_maks_gw.min = 1; prm.tambah_awal_gw.maks = 1.2;
  const s = kepekaan('plts-100gw', prm); assert.equal(s[0].k, 'tambahan_maks_gw'); assert.equal(s[0].dasar, 7); assert.equal(nilaiParam(prm, { target_gw: 5 }).target_gw, 5);
});
