/* cocok_pendana.js (G45-1002): pencocok pendana dan kebutuhan dana proyek. Murni (tanpa DOM, tanpa fetch); ALGORITMA §3.
   Bobot sama rata dan terbuka; komponen tanpa data dikeluarkan, rata-rata dari yang ada; kurang dari tiga komponen = tak dinilai.
   Hasil adalah Hipotesis: kecocokan data, bukan rekomendasi atau jaminan pendanaan (KEPUTUSAN Q-03). */

export const KOMPONEN_PENDANA = ["teknologi", "instrumen", "tiket", "wilayah", "tahap"];
export const MIN_KOMPONEN = 3;
export const TAMPIL_TERATAS = 10;

const ada = (v) => typeof v === "number" && Number.isFinite(v);
const bulat4 = (x) => Math.round(x * 1e4) / 1e4;
const kosong = (l) => !Array.isArray(l) || !l.length;

/** Nilai kebutuhan dalam USD; IDR dibagi kurs bertanggal; mata uang lain atau kurs hilang = null. */
export function keUsd(jumlah, mataUang, kurs) {
  if (!ada(jumlah) || jumlah <= 0) return null;
  if (mataUang === "USD") return jumlah;
  if (mataUang === "IDR" && ada(kurs) && kurs > 0) return jumlah / kurs;
  return null;
}

/** s = profil pendana, d = kebutuhan { teknologi, provinsi, status, jenis, jumlah, mata_uang }, T = 'YYYY-MM-DD'.
 *  Hasil null bila gerbang keras gagal (teknologi tak ada, tenggat lewat); selain itu { dinilai, skor 0..1|null, komponen }. */
export function skorPendana(s, d, { kurs = null, T = null } = {}) {
  if (!Array.isArray(s?.teknologi) || !s.teknologi.includes(d?.teknologi)) return null;
  if (s.tenggat && T && s.tenggat < T) return null;
  const k = { teknologi: 1, instrumen: null, tiket: null, wilayah: null, tahap: null };
  if (!kosong(s.instrumen)) k.instrumen = s.instrumen.includes(d.jenis) ? 1 : s.instrumen.includes("campuran") ? 0.5 : 0;
  const u = keUsd(d.jumlah, d.mata_uang, kurs), min = s.tiket_min_usd, maks = s.tiket_maks_usd;
  if (u != null && (ada(min) || ada(maks))) {
    k.tiket = ada(min) && u < min ? u / min : ada(maks) && u > maks ? maks / u : 1;
  }
  if (!kosong(s.wilayah)) k.wilayah = s.wilayah.includes("nasional") || s.wilayah.includes(d.provinsi) ? 1 : 0;
  if (!kosong(s.tahap)) k.tahap = s.tahap.includes(d.status) ? 1 : 0;
  const ada_ = Object.values(k).filter((v) => v != null);
  if (ada_.length < MIN_KOMPONEN) return { dinilai: false, skor: null, komponen: k };
  return { dinilai: true, skor: bulat4(ada_.reduce((a, b) => a + b, 0) / ada_.length), komponen: k };
}

/** Pendana yang dinilai untuk satu kebutuhan: skor menurun, lalu tanggal periksa profil terbaru, lalu nama; 10 teratas. */
export function cocokkanPendana(profil, d, opsi = {}) {
  const hasil = [];
  for (const s of profil ?? []) {
    const h = skorPendana(s, d, opsi);
    if (h?.dinilai) hasil.push({ id: s.id, nama: s.nama, skor: h.skor, komponen: h.komponen, tanggal_periksa: s.tanggal_periksa ?? "" });
  }
  hasil.sort((a, b) => b.skor - a.skor || (a.tanggal_periksa < b.tanggal_periksa ? 1 : a.tanggal_periksa > b.tanggal_periksa ? -1 : 0) || String(a.nama).localeCompare(String(b.nama)));
  return hasil.slice(0, TAMPIL_TERATAS);
}
