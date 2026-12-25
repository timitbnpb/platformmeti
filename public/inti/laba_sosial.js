/* Kelayakan proyek (NPV, IRR, balik modal, DSCR, biaya per unit) dan SROI untuk /kajian-program dan /kalkulator-dampak. Murni; uji: tests/laba_sosial.test.mjs.
   Uang dalam satu mata uang yang sama dengan masukannya. Tahun 0 = keputusan investasi. */
export const npv = (arus, r) => arus.reduce((s, v, t) => s + v / (1 + r) ** t, 0);
/** IRR dengan belah dua di antara -99% dan 1000%; null bila arus tidak berganti tanda. */
export function irr(arus) {
  let a = -0.99, b = 10, fa = npv(arus, a);
  if (!(fa * npv(arus, b) < 0)) return null;
  for (let i = 0; i < 200; i++) { const m = (a + b) / 2, fm = npv(arus, m); if (fa * fm <= 0) b = m; else { a = m; fa = fm; } }
  return (a + b) / 2;
}
/** Tahun balik modal tanpa diskonto, dengan pecahan tahun; null bila tidak pernah. */
export function balikModal(arus) {
  let k = 0;
  for (let t = 0; t < arus.length; t++) { const n = k + arus[t]; if (k < 0 && n >= 0) return t - 1 + -k / arus[t]; k = n; }
  return null;
}
const cicilan = (pokok, r, n) => (r > 0 ? (pokok * r) / (1 - (1 + r) ** -n) : pokok / n);

/** Batas atas masa hitung; isian lebih besar dijepit supaya hitungan tidak pernah membekukan layar. */
export const MAKS_TAHUN = 100;
const masa = (v) => Math.min(MAKS_TAHUN, Math.max(0, Math.round(v) || 0));

export function kelayakan(p) {
  const N = masa(p.umur_tahun), B = Math.max(1, masa(p.bangun_tahun)), utang = p.capex_usd * p.porsi_utang, bayar = Math.max(1, Math.round(p.tenor_tahun - p.tenggang_tahun)), pmt = utang ? cicilan(utang, p.bunga_utang, bayar) : 0;
  const tahun = [], proyek = [], ekuitas = [], rinci = [], dscr = [];
  let sisa = utang;
  for (let t = 0; t < B; t++) { tahun.push(t); proyek.push(-p.capex_usd / B); ekuitas.push(-(p.capex_usd - utang) / B); rinci.push({ pendapatan: 0, biaya: 0, pajak: 0, utang: 0 }); }
  for (let y = 1; y <= N; y++) {
    const prod = p.produksi_tahun * (1 - p.penurunan_produksi) ** (y - 1), pendapatan = prod * p.harga_jual_usd * (1 + p.kenaikan_harga) ** (y - 1) + p.pendapatan_lain_usd_tahun, biaya = (p.opex_usd_tahun + p.bahan_baku_usd_tahun) * (1 + p.kenaikan_opex) ** (y - 1);
    const susut = y <= p.penyusutan_tahun ? p.capex_usd / p.penyusutan_tahun : 0, bunga = sisa * p.bunga_utang, tenggang = y <= p.tenggang_tahun, layani = sisa > 1e-6 ? (tenggang ? bunga : Math.min(pmt, sisa + bunga)) : 0;
    const pajakProyek = Math.max(0, pendapatan - biaya - susut) * p.pajak, pajak = Math.max(0, pendapatan - biaya - susut - bunga) * p.pajak;
    if (layani > 0) { dscr.push((pendapatan - biaya - pajak) / layani); sisa -= layani - bunga; }
    tahun.push(B - 1 + y); proyek.push(pendapatan - biaya - pajakProyek); ekuitas.push(pendapatan - biaya - pajak - layani); rinci.push({ pendapatan, biaya, pajak, utang: layani });
  }
  const wacc = p.porsi_utang * p.bunga_utang * (1 - p.pajak) + (1 - p.porsi_utang) * p.imbal_ekuitas, dis = (f) => rinci.reduce((s, r, t) => s + f(r, t) / (1 + wacc) ** t, 0);
  const pvProduksi = dis((_, t) => (t < B ? 0 : p.produksi_tahun * (1 - p.penurunan_produksi) ** (t - B))), pvModal = Array.from({ length: B }, (_, t) => p.capex_usd / B / (1 + wacc) ** t).reduce((a, b) => a + b, 0);
  const pvBiaya = dis((r) => r.biaya), lain = dis((_, t) => (t < B ? 0 : p.pendapatan_lain_usd_tahun));
  return { tahun, proyek, ekuitas, rinci, wacc, npv: npv(proyek, wacc), npv_ekuitas: npv(ekuitas, p.imbal_ekuitas), irr: irr(proyek), irr_ekuitas: p.porsi_utang < 1 ? irr(ekuitas) : null, balik: balikModal(proyek), dscr_min: dscr.length ? Math.min(...dscr) : null, biaya_unit: pvProduksi ? (pvModal + pvBiaya - lain) / pvProduksi : null, pv_modal: pvModal, pv_biaya: pvBiaya };
}

/** Satu hasil SROI: nilai kini bersih setelah tanpa_program, tergeser, kontribusi, dan susut tahunan. */
export function nilaiHasil(h, { diskonto, tahun }, nilai = h.nilai_satuan_usd) {
  const kotor = h.jumlah_tahun * nilai, bersih = kotor * (1 - h.tanpa_program) * (1 - h.tergeser) * h.kontribusi, n = Math.min(MAKS_TAHUN, tahun, h.durasi_tahun);
  let pv = 0, pvKotor = 0;
  for (let t = 1; t <= n; t++) { const d = (1 + diskonto) ** t; pvKotor += kotor / d; pv += (bersih * (1 - h.susut) ** (t - 1)) / d; }
  return { kotor, bersih, pv, pvKotor };
}
/** SROI = nilai kini hasil bersih dibagi nilai kini masukan. Rentang memakai min_usd dan maks_usd tiap hasil. */
export function sroi(s) {
  const o = { diskonto: s.diskonto_sosial, tahun: s.tahun_analisis }, baris = s.hasil.map((h) => ({ ...h, ...nilaiHasil(h, o) })), total = (f) => s.hasil.reduce((a, h) => a + f(h), 0);
  const kotor = total((h) => nilaiHasil(h, o).pvKotor), nilai = total((h) => nilaiHasil(h, o).pv), bawah = total((h) => nilaiHasil(h, o, h.min_usd ?? h.nilai_satuan_usd).pv), atas = total((h) => nilaiHasil(h, o, h.maks_usd ?? h.nilai_satuan_usd).pv);
  const langkah = [['tanpa_program', (h, v) => v * (1 - h.tanpa_program)], ['tergeser', (h, v) => v * (1 - h.tergeser)], ['kontribusi', (h, v) => v * h.kontribusi]];
  const jenjang = [{ k: 'kotor', v: kotor }]; let isi = s.hasil.map((h) => nilaiHasil(h, o).pvKotor);
  for (const [k, f] of langkah) { isi = isi.map((v, i) => f(s.hasil[i], v)); jenjang.push({ k, v: isi.reduce((a, b) => a + b, 0) }); }
  jenjang.push({ k: 'susut', v: nilai });
  return { baris, nilai, kotor, jenjang, rasio: nilai / s.investasi_usd, rasio_bawah: bawah / s.investasi_usd, rasio_atas: atas / s.investasi_usd, npv_sosial: nilai - s.investasi_usd };
}
