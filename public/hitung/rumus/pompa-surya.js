/* Pompa air surya. Murni. Satuan: air m3/hari, debit m3/s (sumur: liter/detik), head dan panjang m, diameter mm, daya kW dan kWp, uang Rp.
   Pompa bekerja selama jam surya efektif (GTI/365). Rugi gesek pipa: Hazen-Williams, ditambah 10 persen untuk belokan dan katup.
   Diameter: ukuran pasar terkecil dengan kecepatan air paling tinggi 1,5 m/s. Pembanding: pompa bermesin solar untuk air yang sama. */
import { arusKas, npv, irr, balikModal } from "../uang.js";

export const DIAMETER = [25, 32, 40, 50, 63, 80, 100, 125, 150, 200, 250, 300, 350, 400, 500, 600];
export const kebutuhanAir = (m) => (m.pakai === "rumah" ? (m.orang * m.liter) / 1000 : m.hektar * m.air_ha);
export const pilihDiameter = (q, vMaks = 1.5) => DIAMETER.find((d) => q / ((Math.PI * (d / 1000) ** 2) / 4) <= vMaks) ?? DIAMETER.at(-1);
/** Hazen-Williams: rugi head (m) pipa panjang l, debit q m3/s, diameter d m. */
export const gesek = (l, q, d, c) => (10.67 * l * q ** 1.852) / (c ** 1.852 * d ** 4.87);
/** Energi hidrolik kWh untuk mengangkat v m3 setinggi h m. */
export const energiHidrolik = (v, h) => (9.81 * v * h) / 3600;

export function hitung(m, D) {
  const A = (k) => D.asumsi(k).nilai;
  const v = kebutuhanAir(m), jam = m.gti / 365, q = v / (jam * 3600), qLps = q * 1000;
  if (qLps > m.debit_sumur) return { tolak: [{ isian: "debit_sumur", kunci: "tolak.debit", param: { perlu: Math.ceil(qLps * 100) / 100 } }] };
  const d = pilihDiameter(q), hf = 1.1 * gesek(m.pipa, q, d / 1000, A("pompa_hazen_c"));
  const head = m.statis + m.surutan + m.tandon_tinggi + hf;
  const eta = A("pompa_efisiensi"), eHari = energiHidrolik(v, head) / eta, daya = eHari / jam;
  const modul = Math.ceil(((daya / A("plts_pr")) * 1000) / m.modul_wp - 1e-9), kwp = (modul * m.modul_wp) / 1000;
  const tandon = v * m.cadangan;

  const capexSurya = kwp * m.harga_kwp, capexTandon = tandon * m.harga_tandon, capexPipa = m.pipa * d * A("pompa_pipa_biaya");
  const capex = capexSurya + capexTandon + capexPipa, om = capexSurya * (m.om / 100);
  const liter = eHari * 365 * A("pompa_solar_sfc"), capexDiesel = daya * A("pompa_solar_capex"), omDiesel = capexDiesel * (A("pompa_solar_om") / 100);
  const umur = Math.round(A("plts_umur")), tGanti = Math.max(1, Math.round(A("pompa_ganti_tahun"))), ganti = capexSurya * (A("pompa_ganti_persen") / 100);
  const bbm = (y) => liter * m.harga_solar * (1 + m.naik / 100) ** (y - 1);
  const gantiList = [];
  for (let y = tGanti + 1; y <= umur; y += tGanti) gantiList.push({ tahun: y, nilai: ganti }, { tahun: y, nilai: -capexDiesel });
  const skema = m.skema === "hibah" ? { hibah: m.hibah / 100 } : m.skema === "pinjaman" ? { utang: m.porsi_utang / 100, bunga: m.bunga / 100, tenor: m.tenor } : {};
  // pompa solar juga butuh mesin, tandon, dan pipa: yang dinilai hanya selisih modalnya; pinjaman dan hibah tetap dari capex penuh
  const capexPembanding = capexDiesel + capexTandon + capexPipa, diskonto = m.diskonto / 100;
  const penuh = arusKas({ capex, opexTahun: om, manfaatTahun: (y) => bbm(y) + omDiesel, umur, ganti: gantiList, skema, diskonto });
  const geser = (a) => a.map((x, i) => (i ? x : x + capexPembanding));
  const ekuitas = geser(penuh.arus.ekuitas), modal = -ekuitas[0];
  let k = 0;
  const kumulatif = ekuitas.map((x) => (k += x));
  const arus = { proyek: geser(penuh.arus.proyek), ekuitas, kumulatif };
  // LCOE: biaya sistem surya saja per kWh
  const gantiSurya = gantiList.filter((g) => g.nilai > 0);
  const ukuran = {
    roi: modal > 0 ? kumulatif[umur] / modal : null,
    irr: modal > 0 ? irr(ekuitas) : null,
    npv: npv(diskonto, ekuitas),
    balik: modal > 0 ? balikModal(ekuitas) : null,
    lcoe: arusKas({ capex: capexSurya, opexTahun: om, umur, ganti: gantiSurya, diskonto, kwh: eHari * 365 }).ukuran.lcoe,
    dscr: penuh.ukuran.dscr,
  };

  // biaya kumulatif tunai kedua pilihan, tanpa diskonto
  const gantiDi = (y) => y > 1 && (y - 1) % tGanti === 0;
  let ks = capex, kd = capexDiesel + capexTandon + capexPipa;
  const surya = [ks / 1e6], diesel = [kd / 1e6];
  for (let y = 1; y <= umur; y++) {
    ks += om + (gantiDi(y) ? ganti : 0);
    kd += bbm(y) + omDiesel + (gantiDi(y) ? capexDiesel : 0);
    surya.push(ks / 1e6);
    diesel.push(kd / 1e6);
  }
  const peringatan = [{ kunci: "ingat.selisih", nilai: {} }, { kunci: "ingat.sumur", nilai: {} }];
  if (m.cadangan < 1) peringatan.push({ kunci: "ingat.cadangan", nilai: {} });
  if (head > 150) peringatan.push({ kunci: "ingat.head", nilai: {} });

  return {
    tolak: [],
    utama: [
      { id: "hemat", nilai: bbm(1) + omDiesel - om, satuan: "Rp" },
      { id: "kwp", nilai: kwp, satuan: "kWp" },
      { id: "capex", nilai: capex, satuan: "Rp" },
      { id: "solar", nilai: liter, satuan: "liter" },
      { id: "balik", nilai: ukuran.balik, satuan: "tahun" },
    ],
    rancangan: [
      { id: "air", jumlah: v, satuan: "m3", nilai: null, ket: "ket.air" },
      { id: "pompa", jumlah: 1, satuan: "unit", nilai: `${Math.ceil(daya * 1.2 * 10) / 10} kW, ${Math.ceil(head)} m, ${Math.ceil(qLps * 10) / 10} l/s`, ket: "ket.pompa" },
      { id: "modul", jumlah: modul, satuan: "unit", nilai: `${Math.round(m.modul_wp)} Wp` },
      { id: "pengendali", jumlah: 1, satuan: "unit", nilai: null, ket: "ket.pengendali" },
      { id: "pipa", jumlah: m.pipa, satuan: "m", nilai: `${d} mm`, ket: "ket.pipa" },
      { id: "tandon", jumlah: tandon, satuan: "m3", nilai: null, ket: "ket.tandon" },
    ],
    produksi: { tahunan_kwh: kwp * jam * 365 * A("plts_pr"), bulanan_kwh: [] },
    capex: { total: capex, baris: [{ id: "surya", nilai: capexSurya, asumsi: "pompa_surya_capex" }, { id: "tandon", nilai: capexTandon, asumsi: "pompa_tandon_biaya" }, { id: "pipa", nilai: capexPipa, asumsi: "pompa_pipa_biaya" }] },
    opex: { total: om, baris: [{ id: "om", nilai: om, asumsi: "pompa_surya_opex" }] },
    arus,
    ukuran,
    emisi: { ton_per_tahun: (liter * A("faktor_emisi_solar")) / 1000, asumsi: "faktor_emisi_solar" },
    grafik: [
      { id: "head", bentuk: "air-terjun", x: ["head.statis", "head.surutan", "head.tandon", "head.gesek"], seri: [{ id: "head", y: [m.statis, m.surutan, m.tandon_tinggi, hf] }], satuan: "m" },
      { id: "biaya", bentuk: "garis", x: surya.map((_, i) => String(i)), seri: [{ id: "surya", y: surya }, { id: "diesel", y: diesel }], satuan: "jtrp" },
    ],
    peringatan,
  };
}
