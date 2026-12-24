/* PLTB darat. Murni. Satuan: angin m/s, tinggi dan rotor m, daya MW (turbin) atau kW (kurva), lahan ha, uang Rp.
   Angin di tinggi hub: hukum pangkat. Udara lebih tipis: kecepatan setara v (rho/1,225)^(1/3), rho = 1,225 exp(-elevasi/8434).
   Kecepatan nominal dari rotor: vr = (P / (0,5 x 1,225 x A x Cp))^(1/3). Faktor kapasitas: integral kurva daya x Weibull.
   Jarak antarturbin J diameter searah angin dan J/2 melintang. Rugi wake isian berlaku pada jarak acuan, berbanding terbalik dengan J. */
import { arusKas } from "../uang.js";
import { fkBayu, dayaRelatif, gamma } from "../../inti/kelayakan_rumus.js";
import { tarifPatokan } from "./pltmh.js";
import { kunciEmisi } from "./kendaraan.js";

// hipotesis: 8,5 m/s setara sekitar 130 sampai 150 W/m2 sapuan rotor, di bawah turbin angin lemah yang lazim
export const V_NOMINAL_MIN = 8.5;
export const FK_TINGGI = 0.5;

export const kecepatanHub = (v, tinggiUkur, hub, geser) => v * (hub / tinggiUkur) ** geser;
export const kerapatan = (elevasi) => 1.225 * Math.exp(-elevasi / 8434);
export const vNominal = (mw, rotor, cp) => ((mw * 1e6) / (0.5 * 1.225 * Math.PI * (rotor / 2) ** 2 * cp)) ** (1 / 3);
export const lahanPerTurbin = (jarak, rotor) => (jarak * rotor * (jarak * rotor) / 2) / 1e4; // ha
export const jumlahTurbin = (targetMw, turbinMw, lahanHa, haPerTurbin) => Math.max(0, Math.min(Math.floor(targetMw / turbinMw + 1e-9), Math.floor(lahanHa / haPerTurbin + 1e-9)));

export function hitung(m, D) {
  const A = (k) => D.asumsi(k).nilai;
  const perTurbin = lahanPerTurbin(m.jarak, m.rotor);
  const n = jumlahTurbin(m.kapasitas, m.turbin_mw, m.lahan, perTurbin);
  if (!n) return { tolak: [m.lahan < perTurbin ? { isian: "lahan", kunci: "tolak.lahan", param: { min: Math.ceil(perTurbin) } } : { isian: "kapasitas", kunci: "tolak.kapasitas", param: { min: m.turbin_mw } }] };
  const vr = vNominal(m.turbin_mw, m.rotor, A("pltb_cp"));
  if (vr < V_NOMINAL_MIN) return { tolak: [{ isian: "rotor", kunci: "tolak.rotor", param: { min: V_NOMINAL_MIN } }] };
  const mw = n * m.turbin_mw;
  const vHub = kecepatanHub(m.angin, m.tinggi_ukur, m.hub, m.geser), rho = kerapatan(m.elevasi);
  const vSetara = vHub * (rho / 1.225) ** (1 / 3);
  const kurva = { vIn: A("pltb_cut_in"), vOut: A("pltb_cut_out") };
  kurva.vNominal = Math.max(kurva.vIn + 1, vr);
  const fkKotor = fkBayu(vSetara, { k: m.weibull_k, rugi: 0, kurva });
  const wake = Math.min(0.5, (m.rugi_wake / 100) * (A("pltb_jarak") / m.jarak));
  const fk = fkKotor * (1 - wake) * (m.ketersediaan / 100) * (1 - m.rugi_listrik / 100);
  const produksi = mw * 1000 * 8760 * fk;
  if (!(produksi > 1)) return { tolak: [{ isian: "angin", kunci: "tolak.angin" }] };

  const kurs = A("kurs_rp_usd"), pembangkit = m.capex * mw * 1000 * kurs;
  const porsiT = A("pltb_porsi_turbin") / 100, porsiS = A("pltb_porsi_sipil") / 100;
  const baris = [
    { id: "turbin", nilai: pembangkit * porsiT, asumsi: "pltb_porsi_turbin" },
    { id: "sipil", nilai: pembangkit * porsiS, asumsi: "pltb_porsi_sipil" },
    { id: "listrik", nilai: pembangkit * (1 - porsiT - porsiS), asumsi: "pltb_capex" },
    { id: "transmisi", nilai: m.jalur * m.harga_transmisi * 1e9, asumsi: "transmisi_biaya" },
  ];
  const capex = baris.reduce((s, b) => s + b.nilai, 0), om = m.opex * mw * kurs;
  const patok = m.tarif_mode === "patokan", tarif = patok ? tarifPatokan(D, "bayu", mw, m.prov) : () => m.tarif;
  const umur = Math.min(30, A("pltb_umur")), pinjam = m.skema === "pinjaman";
  const { arus, ukuran } = arusKas({
    capex, opexTahun: om, manfaatTahun: (y) => produksi * tarif(y), umur,
    skema: pinjam ? { utang: m.porsi_utang / 100, bunga: m.bunga / 100, tenor: m.tenor } : {},
    pajak: { tarif: A("pajak_badan") / 100 }, diskonto: m.diskonto / 100, kwh: produksi,
  });

  const c = vSetara / gamma(1 + 1 / m.weibull_k), v = Array.from({ length: 26 }, (_, i) => i);
  const cdf = (x) => 1 - Math.exp(-((x / c) ** m.weibull_k));
  const jam = v.map((i) => 8760 * (cdf(i + 0.5) - cdf(Math.max(0, i - 0.5))));
  const peringatan = [{ kunci: "ingat.ukur", nilai: {} }];
  if (n < Math.floor(m.kapasitas / m.turbin_mw + 1e-9)) peringatan.push({ kunci: "ingat.lahan", nilai: { n, mw } });
  if (m.jarak < 5) peringatan.push({ kunci: "ingat.jarak", nilai: {} });
  if (fk < 0.2) peringatan.push({ kunci: "ingat.fk", nilai: { fk: fk * 100 } });
  if (fk > FK_TINGGI) peringatan.push({ kunci: "ingat.fk_tinggi", nilai: { fk: fk * 100 } });
  if (mw >= 50) peringatan.push({ kunci: "ingat.amdal", nilai: {} });

  if (patok) peringatan.push({ kunci: "ingat.patokan", nilai: {} });

  const emisi = kunciEmisi(m.prov);
  return {
    tolak: [],
    utama: [
      { id: "daya", nilai: mw, satuan: "MW" },
      { id: "produksi", nilai: produksi, satuan: "kWh" },
      { id: "fk", nilai: fk * 100, satuan: "%" },
      { id: "capex", nilai: capex, satuan: "Rp" },
      { id: "balik", nilai: ukuran.balik, satuan: "tahun" },
    ],
    rancangan: [
      { id: "turbin", jumlah: n, satuan: "unit", nilai: `${m.turbin_mw} MW`, ket: "ket.turbin" },
      { id: "rotor", jumlah: m.rotor, satuan: "m", nilai: null },
      { id: "menara", jumlah: m.hub, satuan: "m", nilai: null },
      { id: "nominal", jumlah: kurva.vNominal, satuan: "m/s", nilai: null, ket: "ket.nominal" },
      { id: "angin_hub", jumlah: vHub, satuan: "m/s", nilai: null },
      { id: "jarak", jumlah: m.jarak * m.rotor, satuan: "m", nilai: null, ket: "ket.jarak" },
      { id: "lahan", jumlah: n * perTurbin, satuan: "ha", nilai: null, ket: "ket.lahan" },
      { id: "tapak", jumlah: (mw * A("pltb_luas")) / 1e4, satuan: "ha", nilai: null, ket: "ket.tapak" },
      { id: "transmisi", jumlah: m.jalur, satuan: "km", nilai: null },
    ],
    produksi: { tahunan_kwh: produksi, bulanan_kwh: [] },
    capex: { total: capex, baris },
    opex: { total: om, baris: [{ id: "om", nilai: om, asumsi: "pltb_opex" }] },
    arus,
    ukuran,
    emisi: { ton_per_tahun: (produksi * A(emisi)) / 1000, asumsi: emisi },
    grafik: [
      { id: "kurva", bentuk: "garis", x: v.map(String), seri: [{ id: "daya", y: v.map((x) => dayaRelatif(x, kurva) * m.turbin_mw * 1000) }], satuan: "kW" },
      { id: "sebaran", bentuk: "kolom", x: v.map(String), seri: [{ id: "jam", y: jam }], satuan: "jam" },
      { id: "capex", bentuk: "donat", x: baris.map((b) => "biaya." + b.id), seri: [{ id: "biaya", y: baris.map((b) => b.nilai) }], satuan: "Rp" },
    ],
    peringatan,
  };
}
