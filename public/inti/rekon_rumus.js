/* rekon_rumus.js (G45-401): rekonsiliasi angka beda sumber. Murni (tanpa DOM, tanpa fetch); ALGORITMA §1.
   Ambang adalah konstanta tunggal berstatus Hipotesis (C-16). Angka rujukan dipilih, TIDAK PERNAH dirata-ratakan; sumber yang kalah tetap tampil. */

export const AMBANG_SELARAS = 0.02;
export const AMBANG_KECIL = 0.10;
export const BOBOT_BUKTI = { resmi: 3, kajian: 2, cuplikan: 1, turunan: 0 };
export const SEBAB = ["cakupan", "sistem", "tanggal", "metode", "pembulatan", "revisi"];
// satuan -> [dasar, faktor]. Dasar berbeda = tak sebanding (MWp, MWac, dan MW tidak saling dikonversi).
const SATUAN = { MW: ["MW", 1], GW: ["MW", 1000], MWp: ["MWp", 1], MWac: ["MWac", 1], kWh: ["kWh", 1], MWh: ["kWh", 1e3], GWh: ["kWh", 1e6], TWh: ["kWh", 1e9] };
const median = (l) => { const s = l.toSorted((a, b) => a - b), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const bulat4 = (x) => Math.round(x * 1e4) / 1e4;

/** Normalisasi satu nilai ke satuan dasar. kurs = { usd_idr } bertanggal; IDR/USD tanpa kurs = null. Satuan asing dipakai apa adanya (dasar = satuannya). */
export function normalisasi(nilai, satuan, kurs) {
  if (!Number.isFinite(nilai)) return null;
  if (satuan === "USD") return { nilai, dasar: "USD", faktor: 1 };
  if (satuan === "IDR") return kurs?.usd_idr > 0 ? { nilai: nilai / kurs.usd_idr, dasar: "USD", faktor: 1 / kurs.usd_idr } : null;
  const [dasar, faktor] = SATUAN[satuan] ?? [satuan, 1];
  return { nilai: nilai * faktor, dasar, faktor };
}

/** Kelompok tahun: jangkar = tahun yang paling banyak sumbernya dalam selisih <= 1 (seri: tahun lebih baru). Sisanya "beda_tahun". */
function kelompokTahun(s) {
  const tahun = [...new Set(s.map((x) => x.tahun_data))].sort((a, b) => b - a);
  let jangkar = tahun[0], terbaik = -1;
  for (const t of tahun) { const n = s.filter((x) => Math.abs(x.tahun_data - t) <= 1).length; if (n > terbaik) { terbaik = n; jangkar = t; } }
  return { utama: s.filter((x) => Math.abs(x.tahun_data - jangkar) <= 1), beda_tahun: s.filter((x) => Math.abs(x.tahun_data - jangkar) > 1) };
}

/** Penjelas: bidang definisi yang BEDA (kedua sisi terisi) antara sumber maksimum dan minimum. */
export function sebabSelisih(maks, min, selisihMutlak, satuTerkecil) {
  const s = [], d1 = maks.definisi ?? {}, d2 = min.definisi ?? {};
  const beda = (a, b) => a != null && b != null && String(a) !== String(b);
  if (beda(d1.cakupan, d2.cakupan)) s.push("cakupan");
  if (beda(d1.sistem, d2.sistem)) s.push("sistem");
  if (beda(maks.tanggal_data, min.tanggal_data)) s.push("tanggal");
  if (beda(d1.metode, d2.metode)) s.push("metode");
  if (selisihMutlak < satuTerkecil) s.push("pembulatan");
  if (maks.revisi_dari === min.id || min.revisi_dari === maks.id) s.push("revisi");
  return s;
}

/** Angka rujukan: putusan (alasan wajib, sumber harus ada) menimpa; selain itu tingkat_bukti menurun, lalu tanggal_data terbaru, lalu id. */
export function pilihRujukan(sumber, putusan) {
  const urut = sumber.toSorted((a, b) => (BOBOT_BUKTI[b.tingkat_bukti] ?? -1) - (BOBOT_BUKTI[a.tingkat_bukti] ?? -1)
    || String(b.tanggal_data ?? "").localeCompare(String(a.tanggal_data ?? "")) || String(a.id).localeCompare(String(b.id)));
  const p = putusan?.alasan?.trim() && sumber.find((x) => x.id === putusan.sumber_id);
  const rujukan = p || urut[0];
  return { rujukan, kalah: urut.filter((x) => x !== rujukan), dasar: p ? "putusan" : "bukti" };
}

/** Rekonsiliasi satu besaran. Hasil { id, kelas, n, selisih_rel, median, sebab, rujukan, kalah, dasar_rujukan, beda_tahun, satu_sumber }.
 *  kelas: selaras | kecil | besar | satu_sumber | beda_tahun | tak_sebanding. */
export function rekonsiliasi(b, { kurs = null, putusan = null } = {}) {
  const dasar = { id: b.id, n: 0, selisih_rel: null, median: null, sebab: [], rujukan: null, kalah: [], dasar_rujukan: null, beda_tahun: [], satu_sumber: (b.sumber ?? []).length < 2 };
  const s = (b.sumber ?? []).map((x) => ({ x, n: normalisasi(x.nilai, x.satuan, kurs) }));
  const tanpaKurs = s.filter((e) => !e.n).map((e) => e.x.id);
  const ok = s.filter((e) => e.n);
  const pr = ok.length ? pilihRujukan(ok.map((e) => e.x), putusan) : null;
  if (pr) Object.assign(dasar, { rujukan: pr.rujukan.id, kalah: pr.kalah.map((k) => k.id), dasar_rujukan: pr.dasar });
  if (ok.length < 2) return { ...dasar, kelas: tanpaKurs.length ? "tak_sebanding" : "satu_sumber", tanpa_kurs: tanpaKurs };
  if (new Set(ok.map((e) => e.n.dasar)).size > 1) return { ...dasar, kelas: "tak_sebanding", tanpa_kurs: tanpaKurs };
  const { utama, beda_tahun } = kelompokTahun(ok.map((e) => ({ ...e.x, _n: e.n })));
  const bt = beda_tahun.map((e) => e.id);
  if (utama.length < 2) return { ...dasar, kelas: "beda_tahun", beda_tahun: bt };
  const v = utama.map((e) => e._n.nilai), med = median(v), maks = utama.find((e) => e._n.nilai === Math.max(...v)), min = utama.find((e) => e._n.nilai === Math.min(...v));
  const rel = med === 0 ? (Math.max(...v) === Math.min(...v) ? 0 : Infinity) : (Math.max(...v) - Math.min(...v)) / Math.abs(med);
  const kelas = rel <= AMBANG_SELARAS ? "selaras" : rel <= AMBANG_KECIL ? "kecil" : "besar";
  const sebab = kelas === "selaras" ? [] : sebabSelisih(maks, min, Math.max(...v) - Math.min(...v), Math.min(...utama.map((e) => e._n.faktor)));
  return { ...dasar, kelas, n: utama.length, selisih_rel: Number.isFinite(rel) ? bulat4(rel) : null, median: med, sebab, belum_dijelaskan: kelas === "besar" && !sebab.length, beda_tahun: bt };
}

/** Jenis cakupan (terlacak vs nasional): pelanggaran bila terlacak > nasional. */
export const cekCakupan = (terlacak, nasional) => ({ melebihi: terlacak > nasional, persen: nasional > 0 ? Math.round(Math.min(100, terlacak / nasional * 100) * 10) / 10 : null });

/** Cakupan registri: persen besaran dengan minimal dua sumber (null bila registri kosong). */
export const cakupanRegistri = (besaran) => (besaran.length ? Math.round(besaran.filter((b) => (b.sumber ?? []).length >= 2).length / besaran.length * 1000) / 10 : null);
