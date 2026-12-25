// Pemilah berkas sebelum masuk arsip (RANCANGAN-INDUK-100 butir 86 dan 98). Murni, tanpa jaringan: dipakai peramban saat
// membongkar zip obrolan (bacaZip di impor_chat.js) dan server saat mencari nama hampir sama. Isi obrolan tidak pernah dikirim.

const EKSTENSI = { dokumen: ["pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "csv", "odt", "ods", "odp"], foto: ["jpg", "jpeg", "png", "webp", "heic", "gif"], video: ["mp4", "mov", "3gp", "mkv"], audio: ["opus", "ogg", "mp3", "m4a", "aac", "amr", "wav"] };
// Jenis yang diterima rute arsip (sama dengan tipeArsip di src/arsip.js).
export const DITERIMA = ["pdf", "docx", "xlsx", "pptx", "jpg", "jpeg", "png", "webp", "svg"];
// Penanda data pribadi dikenali dari nama berkas; "_" dan angka dianggap pemisah kata. Isi berkas tetap diperiksa orang.
const PRIBADI = [
  ["identitas", /(?<![a-z])(ktp|npwp|paspor|passport|kk|kartu keluarga|sim|bpjs|ijazah|akta|cv|riwayat hidup)(?![a-z])|(?<!\d)\d{16}(?!\d)/],
  ["rekening", /(?<![a-z])(rekening|rek|mutasi|slip gaji|bukti transfer|transfer)(?![a-z])/],
  ["kontak", /(?<![a-z])(kontak|contacts?|daftar (hp|nomor|telepon|peserta|hadir))(?![a-z])|absensi/],
];
const bersih = (s) => String(s ?? "").normalize("NFKC").toLowerCase().replace(/[_.\-]+/g, " ").replace(/\s+/g, " ").trim();
const pecah = (nama) => { const m = String(nama).split("/").pop().match(/^(.*?)(?:\.([a-z0-9]{1,5}))?$/i); return [m[1], (m[2] ?? "").toLowerCase()]; };

/** { nama, jenis, tahan, alasan }. Yang ditahan tidak dicentang dan tidak diunggah sebelum orang memeriksanya. */
export function pilahBerkas(nama) {
  const [pokok, ext] = pecah(nama), s = bersih(pokok);
  const jenis = ext === "vcf" ? "kontak" : ext === "txt" ? "teks_obrolan" : (Object.keys(EKSTENSI).find((k) => EKSTENSI[k].includes(ext)) ?? "lain");
  const alasan = jenis === "teks_obrolan" ? "teks_obrolan" : jenis === "kontak" ? "kontak"
    : PRIBADI.find(([, re]) => re.test(s))?.[0] ?? (DITERIMA.includes(ext) ? null : "jenis_tidak_diterima");
  return { nama, jenis, tahan: alasan !== null, alasan };
}

/** Kunci nama hampir sama: tanpa ekstensi, nomor salinan, penanda revisi, dan tanda baca. "" = terlalu pendek untuk dibandingkan. */
export function kunciMirip(nama) {
  const s = bersih(String(nama ?? "").replace(/\.(pdf|docx?|xlsx?|pptx?|jpe?g|png|webp|svg)$/i, ""))
    .replace(/\(\d{1,2}\)/g, " ")
    .replace(/(?<![a-z])(salinan|copy|copy of|final|fix|fixed|revisi|rev|draft|draf|baru|edit|compressed|signed|ttd|versi|ver|v)( ?\d{1,2})?(?![a-z0-9])/g, " ")
    .replace(/[^\p{L}\p{N}]+/gu, "");
  return s.length < 6 ? "" : s;
}

/** Kelompok butir yang nama atau judulnya hampir sama (dua butir ke atas). butir [{ id, judul, nama }]. */
export function kelompokMirip(butir) {
  const peta = new Map();
  for (const b of butir) for (const k of new Set([kunciMirip(b.judul), kunciMirip(b.nama)])) if (k) peta.set(k, (peta.get(k) ?? new Set()).add(b));
  const lihat = new Set(), hasil = [];
  for (const g of peta.values()) {
    const id = [...g].map((b) => b.id).sort().join();
    if (g.size > 1 && !lihat.has(id)) { lihat.add(id); hasil.push([...g]); }
  }
  return hasil;
}
