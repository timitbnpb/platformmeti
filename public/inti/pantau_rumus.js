/* Pembantu murni pantauan (B71, B72): dipakai peramban (inti/pantau.js) DAN server (src/kesehatan.js), supaya penyaringan data pribadi satu sumber. */

/* Ambang Core Web Vitals: [batas baik, batas buruk]. LCP dan INP milidetik, CLS tanpa satuan. */
export const AMBANG = { lcp: [2500, 4000], inp: [200, 500], cls: [0.1, 0.25] };

const BERPARAM = /^(o|p|anggota|event|video|siaran-pers|daftar|kta|sertifikat)$/;

/** Jalur halaman tanpa query, hash, id, atau token. */
export function rapikanJalur(jalur) {
  const bagian = String(jalur || "/").split(/[?#]/)[0].replace(/\.html$/, "").split("/").filter(Boolean);
  const hasil = bagian.map((b, i) => ((i > 0 && BERPARAM.test(bagian[0]) && b !== "lacak") || /\d/.test(b) || b.length > 30 ? ":id" : b));
  const p = "/" + hasil.join("/").replace(/:id(\/:id)+/g, ":id");
  return /^\/[\w:./-]{0,79}$/.test(p) ? p : "/lain";
}

/** Pesan galat tanpa isi yang bisa berasal dari pengguna: kutipan, surel, kode panjang, angka panjang, query. */
export const bersihkanPesan = (s) => String(s ?? "")
  .replace(/\s+/g, " ")
  .replace(/(https?:\/\/[^\s?#"')]+)[?#][^\s"')]*/g, "$1")
  .replace(/[^\s@"']+@[^\s@"']+\.\w+/g, "[surel]")
  .replace(/(reading |property )?(["'`])(?:(?!\2).)*\2/g, (m, awal) => (awal ? m : "[teks]"))
  .replace(/(?=[A-Za-z_-]*\d)[\w-]{16,}/g, "[kode]")
  .replace(/\d{4,}/g, "#")
  .trim().slice(0, 160);
