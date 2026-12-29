/* Karbon dan sertifikat energi (REC). Murni. Satuan: energi kWh per tahun, emisi tCO2, faktor emisi tCO2/MWh (= kg/kWh),
   biaya Gold Standard dalam USD (dikali kurs), harga kredit Rp/tCO2e, harga REC Rp/MWh, "persen" ditulis 0..100.
   Kredit = emisi dihindari x (1 - cadangan). Kredit dijual dan biaya verifikasi dibayar pada tahun verifikasi.
   REC: 1 sertifikat per MWh, dijual tiap tahun. */
import { arusKas } from "../uang.js";

export const SISTEM = ["sumatera", "jawa_bali", "kalbar", "kalseltengtimra", "sulbagut", "sulbagsel", "ambon", "halmahera", "jayapura", "merauke", "nabire", "wamena", "manokwari", "sorong", "lombok", "timor"];
const PROV_SISTEM = { 31: "jawa_bali", 32: "jawa_bali", 33: "jawa_bali", 34: "jawa_bali", 35: "jawa_bali", 36: "jawa_bali", 51: "jawa_bali", 52: "lombok", 53: "timor", 61: "kalbar", 62: "kalseltengtimra", 63: "kalseltengtimra", 64: "kalseltengtimra", 65: "kalseltengtimra", 71: "sulbagut", 72: "sulbagsel", 73: "sulbagsel", 74: "sulbagsel", 75: "sulbagut", 76: "sulbagsel", 81: "ambon", 82: "halmahera", 91: "jayapura", 92: "manokwari", 93: "merauke", 94: "nabire", 95: "wamena", 96: "sorong" };
/** Sistem kelistrikan utama sebuah provinsi (pendekatan; 11 sampai 21 = Sumatera-Bangka). */
export const sistemProv = (kode) => PROV_SISTEM[kode] ?? "sumatera";

export function hitung(m, D) {
  const A = (k) => D.asumsi(k).nilai;
  const n = Math.round(m.periode), P = Math.round(m.verifikasi), kurs = m.kurs, kredit = m.skema === "kredit";
  const faktor = m.dasar === "diesel" ? A("pltd_sfc") * A("faktor_emisi_solar") : m.faktor;
  if (!(faktor > 0)) return { tolak: [{ isian: "faktor", kunci: "tolak.faktor" }] };
  const tahun = Array.from({ length: n }, (_, i) => i + 1);
  const mwh = tahun.map((t) => (m.produksi * (1 - m.degradasi / 100) ** (t - 1)) / 1000);
  const ton = mwh.map((e) => e * faktor);
  const unit = kredit ? ton.map((x) => x * (1 - m.buffer / 100)) : mwh;
  const harga0 = kredit ? m.harga_karbon : m.harga_rec;
  const jual = tahun.map(() => 0);
  let tahan = 0;
  tahun.forEach((t, i) => {
    tahan += unit[i];
    if (!kredit || t % P === 0 || t === n) { jual[i] = tahan; tahan = 0; }
  });
  const pendapatan = tahun.map((t, i) => jual[i] * harga0 * (1 + m.naik / 100) ** (t - 1));

  const baris = kredit
    ? [{ id: "dokumen", nilai: m.dokumen * kurs, asumsi: "karbon_biaya_dokumen" }, { id: "tinjau", nilai: m.tinjau * kurs, asumsi: "karbon_biaya_tinjau_awal" }, { id: "registrasi", nilai: m.registrasi * kurs, asumsi: "karbon_biaya_registrasi" }]
    : [{ id: "rec_daftar", nilai: m.rec_daftar * kurs }];
  const capex = baris.reduce((s, b) => s + b.nilai, 0);
  const akun = tahun.map(() => (kredit ? m.akun * kurs : 0));
  const verif = tahun.map((t, i) => (kredit && jual[i] > 0 ? (m.verifikator + m.kinerja) * kurs : 0));
  const terbit = tahun.map((_, i) => (kredit ? jual[i] * m.terbit * kurs : unit[i] * m.rec_terbit));
  const opex = tahun.map((_, i) => akun[i] + verif[i] + terbit[i]);
  const { arus, ukuran } = arusKas({
    capex, opexTahun: (t) => opex[t - 1], manfaatTahun: (t) => pendapatan[t - 1], umur: n,
    pajak: { tarif: m.pajak / 100, susut: n }, diskonto: m.diskonto / 100,
  });
  const jumlah = (a) => a.reduce((s, x) => s + x, 0);
  const pv = (a) => a.reduce((s, x, i) => s + x / (1 + m.diskonto / 100) ** (i + 1), 0);
  const penyebut = pv(tahun.map((t, i) => jual[i] * (1 + m.naik / 100) ** (t - 1)));
  const impas = penyebut > 0 ? (capex + pv(opex)) / penyebut : null;
  const bersih = arus.kumulatif[n];
  const pajak = jumlah(pendapatan) - jumlah(opex) - capex - bersih;
  const rata = [{ id: "akun", nilai: jumlah(akun) / n, asumsi: "karbon_biaya_akun" }, { id: "verifikasi", nilai: jumlah(verif) / n, asumsi: "karbon_biaya_verifikator" }, { id: "terbit", nilai: jumlah(terbit) / n }];

  const peringatan = [{ kunci: "ingat.ganda", nilai: {} }, { kunci: "ingat.tambahan", nilai: {} }];
  if (ukuran.npv < 0) peringatan.push({ kunci: "ingat.rugi", nilai: {} });

  return {
    tolak: [],
    utama: [
      { id: "ton", nilai: ton[0], satuan: "tCO2" },
      { id: "bersih", nilai: bersih / n, satuan: "Rp" },
      { id: "npv", nilai: ukuran.npv, satuan: "Rp" },
      { id: kredit ? "impas_karbon" : "impas_rec", nilai: impas, satuan: kredit ? "Rp/tCO2" : "Rp/MWh" },
    ],
    rancangan: [
      { id: "faktor", jumlah: faktor, satuan: "tCO2/MWh", nilai: null, ket: m.dasar === "diesel" ? "ket.faktor_diesel" : "ket.faktor_grid" },
      { id: kredit ? "kredit" : "rec", jumlah: jumlah(unit), satuan: kredit ? "kredit" : "MWh", nilai: null, ket: "ket.unit" },
      ...(kredit ? [{ id: "audit", jumlah: jual.filter((x) => x > 0).length, satuan: "kali", nilai: null, ket: "ket.audit" }] : []),
      { id: "meter", jumlah: 1, satuan: "unit", nilai: null, ket: "ket.meter" },
    ],
    produksi: { tahunan_kwh: m.produksi, bulanan_kwh: [] },
    capex: { total: capex, baris },
    opex: { total: jumlah(rata.map((b) => b.nilai)), baris: rata },
    arus,
    ukuran,
    emisi: { ton_per_tahun: ton[0], asumsi: "faktor_emisi_grid" },
    grafik: [
      { id: "aliran", bentuk: "air-terjun", x: ["aliran.pendapatan", "aliran.persiapan", "aliran.verifikasi", "aliran.terbit", "aliran.pajak"], seri: [{ id: "nilai", y: [jumlah(pendapatan), -capex, -jumlah(verif), -jumlah(akun) - jumlah(terbit), -pajak] }], satuan: "Rp" },
      { id: "jalur", bentuk: "batang", x: ["jalur.kredit", "jalur.rec", "jalur.pajak"], seri: [{ id: "nilai", y: [ton[0] * (1 - m.buffer / 100) * m.harga_karbon, mwh[0] * m.harga_rec, ton[0] * A("pajak_karbon_min") * 1000] }], satuan: "Rp" },
      { id: "emisi", bentuk: "kolom", x: tahun.map(String), seri: [{ id: "emisi", y: ton }], satuan: "tCO2" },
    ],
    peringatan,
  };
}
