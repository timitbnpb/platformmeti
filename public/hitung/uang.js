/* Jembatan alat hitung ke inti/model_keuangan_rumus.js. Murni (tanpa DOM, tanpa fetch).
   Satuan: uang Rp nominal, energi kWh per tahun, bunga/porsi/pajak/diskonto sebagai PECAHAN (0,11 = 11 persen). */
import { npv, irr, jadwalUtang, pajakTahunan, balikModal } from "../inti/model_keuangan_rumus.js";

export { npv, irr, balikModal, jadwalUtang };

const deret = (v, umur) => Array.from({ length: umur }, (_, i) => (typeof v === "function" ? v(i + 1) : v ?? 0));

/**
 * arusKas({ capex, opexTahun, manfaatTahun, umur, ganti, skema, pajak, diskonto, kwh })
 *  capex        Rp, tahun 0
 *  opexTahun    Rp/tahun: angka, atau fungsi (tahun 1..umur) => Rp
 *  manfaatTahun Rp/tahun (pendapatan atau penghematan): angka atau fungsi
 *  ganti        [{ tahun, nilai }] penggantian alat (Rp)
 *  skema        { utang: 0..1, bunga, tenor, hibah: 0..1 }; kosong = tunai
 *  pajak        { tarif, susut (tahun), libur (tahun), dasarSusut (Rp; bawaan capex) }; kosong = tanpa pajak
 *  diskonto     pecahan
 *  kwh          energi per tahun (angka atau fungsi) untuk LCOE; kosong = lcoe null
 * -> { arus: { proyek, ekuitas, kumulatif }, ukuran: { roi, irr, npv, balik, lcoe, dscr } }, indeks arus 0 = tahun 0.
 *  roi, irr, npv, balik, kumulatif dihitung dari sudut modal sendiri (ekuitas); tunai = sama dengan proyek.
 *  roi = jumlah seluruh arus ekuitas (sudah termasuk modal di tahun 0) dibagi modal sendiri. Modal sendiri 0 = null.
 *  lcoe = (capex + nilai kini opex dan ganti) / nilai kini energi. dscr = terendah selama tenor.
 */
export function arusKas({ capex, opexTahun = 0, manfaatTahun = 0, umur, ganti = [], skema = {}, pajak = null, diskonto = 0, kwh = null }) {
  const n = Math.max(1, Math.round(umur));
  const hibah = capex * Math.min(1, skema.hibah || 0), utang = Math.min(capex * (skema.utang || 0), capex - hibah);
  const sisa = capex - utang - hibah, modal = sisa < 1 ? 0 : sisa; // sisa pembulatan biner bukan modal sendiri
  const opex = deret(opexTahun, n), manfaat = deret(manfaatTahun, n);
  for (const g of ganti) if (g.tahun >= 1 && g.tahun <= n) opex[Math.round(g.tahun) - 1] += g.nilai;
  const jadwal = jadwalUtang(utang, skema.bunga || 0, Math.min(skema.tenor || 0, n), n);
  const ebitda = opex.map((o, i) => manfaat[i] - o);
  const susut = Math.max(1, Math.round(pajak?.susut || n)), dep = ebitda.map((_, i) => (i < susut ? (pajak?.dasarSusut ?? capex) / susut : 0));
  const tarif = pajak?.tarif || 0, libur = pajak?.libur || 0;
  const pjU = pajakTahunan(ebitda.map((e, i) => e - dep[i]), tarif, libur), pjL = pajakTahunan(ebitda.map((e, i) => e - dep[i] - jadwal[i].bunga), tarif, libur);
  const proyek = [-capex, ...ebitda.map((e, i) => e - pjU[i])];
  // tenor 0 dengan utang > 0 dianggap dilunasi di tahun 0: utang hanya berlaku bila ada tenor
  const ekuitas = [0 - (skema.tenor > 0 ? modal : capex - hibah), ...ebitda.map((e, i) => e - pjL[i] - jadwal[i].cicilan)];
  let k = 0;
  const kumulatif = ekuitas.map((x) => (k += x));
  const ds = jadwal.map((j, i) => (j.cicilan > 0 ? (ebitda[i] - pjL[i]) / j.cicilan : null)).filter((x) => x != null);
  const pv = (a) => a.reduce((s, x, i) => s + x / (1 + diskonto) ** (i + 1), 0);
  const e = kwh == null ? 0 : pv(deret(kwh, n));
  const m0 = -ekuitas[0];
  return {
    arus: { proyek, ekuitas, kumulatif },
    ukuran: {
      roi: m0 > 0 ? kumulatif[n] / m0 : null,
      irr: irr(ekuitas),
      npv: npv(diskonto, ekuitas),
      balik: m0 > 0 ? balikModal(ekuitas) : null,
      lcoe: e > 0 ? (capex + pv(opex)) / e : null,
      dscr: ds.length ? Math.min(...ds) : null,
    },
  };
}

/** Tahun penggantian alat: tiap kelipatan selang yang masih di bawah umur. */
export const tahunGanti = (selang, umur) => Array.from({ length: Math.max(0, Math.ceil(umur / selang) - 1) }, (_, i) => (i + 1) * selang);
