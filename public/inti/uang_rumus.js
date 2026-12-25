/* Rumus murni "uang proyek" (tanpa DOM): biaya per MW, ringkasan per teknologi, harga jual, dan proyek serupa.
   Dipakai scripts/pipa/uang_proyek.mjs, layar, dan tests/uang-rumus.test.mjs. Aturan: docs/perencanaan/uang-proyek/ALGORITMA.md. */
export const MIN_CONTOH = 5; // di bawah ini hanya titik, tanpa nilai tengah
export const BATAS_WAJAR = 3; // lebih dari 3 kali, atau kurang dari sepertiga, titik tengah katalog = perlu diperiksa
export const SATUAN_DAYA = ["MW", "MWac", "MWp"];
export const MAKS_SERUPA = 5;

const positif = (x) => typeof x === "number" && Number.isFinite(x) && x > 0;

/** Nilai uang ke USD. Rupiah memakai kurs rata-rata tahun nilainya; tahun atau kurs tidak ada = null. */
export function keUsd(nilai, satuan, tahun, kurs) {
  if (!positif(nilai)) return null;
  if (satuan === "USD") return nilai;
  return satuan === "IDR" && positif(kurs?.[tahun]) ? nilai / kurs[tahun] : null;
}

/** Biaya per MW satu proyek. Masukan { nilai, satuan, tahun, mw, satuan_mw, lingkup }; acuan = titik tengah katalog USD per MW, atau null. */
export function biayaPerMw(d, kurs, acuan = null) {
  const usd = keUsd(d.nilai, d.satuan, d.tahun, kurs);
  const kosong = (keadaan) => ({ usd, usd_per_mw: null, keadaan });
  if (d.satuan_mw && !SATUAN_DAYA.includes(d.satuan_mw)) return kosong("satuan-bukan-mw");
  if (!positif(d.mw) || !d.lingkup || d.lingkup === "tidak-jelas") return kosong("lingkup-tidak-jelas");
  if (usd == null) return kosong("tahun-tidak-jelas");
  if (d.campur) return kosong("termasuk-" + d.campur);
  const v = usd / d.mw;
  const janggal = positif(acuan) && (v > acuan * BATAS_WAJAR || v < acuan / BATAS_WAJAR);
  return { usd, usd_per_mw: v, keadaan: janggal ? "perlu-periksa" : "terhitung" };
}

/** Kuantil dengan interpolasi linear; larik kosong = null. */
export function kuantil(larik, q) {
  const a = larik.filter((x) => Number.isFinite(x)).sort((x, y) => x - y);
  if (!a.length) return null;
  const i = (a.length - 1) * q, b = Math.floor(i);
  return a[b] + (i - b) * ((a[b + 1] ?? a[b]) - a[b]);
}

/** MWp (panel) tidak dicampur dengan MW dan MWac (daya ke jaringan). */
export const kelasSatuan = (s) => (s === "MWp" ? "MWp" : "MW");

/** Ringkasan per teknologi dan kelas satuan, hanya dari baris "terhitung". Kurang dari MIN_CONTOH: jumlah saja. */
export function ringkasBiaya(baris) {
  const per = new Map();
  for (const b of baris) if (b.keadaan === "terhitung") {
    const k = b.tek + "|" + kelasSatuan(b.satuan_mw);
    per.set(k, [...(per.get(k) || []), b.usd_per_mw]);
  }
  return [...per].map(([k, a]) => {
    const [tek, satuan] = k.split("|"), cukup = a.length >= MIN_CONTOH;
    return { tek, satuan, jumlah: a.length, tengah: cukup ? kuantil(a, 0.5) : null, bawah: cukup ? kuantil(a, 0.25) : null, atas: cukup ? kuantil(a, 0.75) : null };
  }).sort((a, b) => b.jumlah - a.jumlah || a.tek.localeCompare(b.tek));
}

/** Harga jual ke sen USD per kWh. */
export function keSen(nilai, satuan, tahun, kurs) {
  if (!positif(nilai)) return null;
  if (satuan === "sen USD/kWh") return nilai;
  return satuan === "Rp/kWh" && positif(kurs?.[tahun]) ? (nilai / kurs[tahun]) * 100 : null;
}

const PULAU = { 1: "sumatera", 2: "sumatera", 3: "jawa", 5: "nusa", 6: "kalimantan", 7: "sulawesi", 8: "maluku", 9: "papua" };
const pulau = (kode) => PULAU[String(kode ?? "")[0]] ?? null;
/** Proyek serupa: teknologi sama, ukuran 0,5 sampai 2 kali; urut provinsi sama, pulau sama, lalu tahun terdekat. */
export function proyekSerupa(p, baris, maks = MAKS_SERUPA) {
  if (!positif(p?.mw)) return [];
  const dekat = (b) => (p.prov_kode && b.prov_kode === p.prov_kode ? 0 : pulau(p.prov_kode) && pulau(b.prov_kode) === pulau(p.prov_kode) ? 1 : 2);
  const jarak = (b) => (p.tahun && b.tahun ? Math.abs(b.tahun - p.tahun) : 999);
  return baris.filter((b) => b.id !== p.id && b.tek === p.tek && positif(b.mw) && b.mw >= p.mw / 2 && b.mw <= p.mw * 2)
    .sort((a, b) => dekat(a) - dekat(b) || jarak(a) - jarak(b) || a.id.localeCompare(b.id)).slice(0, maks);
}
