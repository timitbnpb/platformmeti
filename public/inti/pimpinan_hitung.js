/* Linimasa pimpinan lembaga untuk /o/<id> (GM-21): jabatan orang.json yang tertaut organisasi_id. Murni, tanpa DOM.
   Digambar hanya yang bertanggal mulai; tanpa tanggal selesai dianggap berjalan hanya bila kini=true. */

/* "2025", "2024-09", "2024-09-30" menjadi tahun desimal; selain itu null */
export function tahunDes(s) {
  const m = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(String(s ?? ""));
  if (!m) return null;
  const b = m[2] ? +m[2] : 1, h = m[3] ? +m[3] : 1;
  return b >= 1 && b <= 12 && h >= 1 && h <= 31 ? +m[1] + (b - 1 + (h - 1) / 31) / 12 : null;
}

export const BATAS_PIMPINAN = 100; /* lebih dari ini: hanya jabatan pimpinan yang digambar */
const PIMPINAN = /^(plt\.? )?(ketua umum|ketua dewan|ketua bidang|wakil ketua|sekretaris jenderal|bendahara umum|direktur eksekutif|direktur utama|direktur jenderal|komisaris utama|presiden|president|chairman|menteri|wakil menteri|kepala)/i;
export const MIN_BARIS = 4;

/* orang: orang.json baris[]. Hasil: baris [{nama,jabatan,mulai,selesai,sumber_url}] urut mulai; tampil = cukup untuk digambar. */
export function pimpinanLembaga(orang, orgId) {
  let semua = [];
  for (const p of orang ?? []) for (const j of p.jabatan ?? []) if (orgId && j.organisasi_id === orgId) semua.push({ nama: p.nama, jabatan: j.jabatan || "", mulai: j.mulai || "", selesai: j.selesai || null, kini: j.kini === true, sumber_url: j.sumber_url || "" });
  const dibatasi = semua.length > BATAS_PIMPINAN;
  if (dibatasi) semua = semua.filter((r) => PIMPINAN.test(r.jabatan));
  const tanpaMulai = semua.filter((r) => tahunDes(r.mulai) == null).length;
  const sah = semua.filter((r) => tahunDes(r.mulai) != null && (tahunDes(r.selesai) != null || (!r.selesai && r.kini)));
  /* entri ganda satu masa jabatan: nama dan mulai sama, selesai sama atau salah satunya kosong, jabatan sama
     tanpa rincian dalam kurung atau yang satu awalan yang lain ("Wakil Ketua I Dewan Pakar"): satu baris, jabatan terpanjang */
  const inti = (x) => x.replace(/\s*\(.*\)$/, "") + " ";
  const unik = [];
  for (const r of sah) {
    const a = inti(r.jabatan), s = unik.find((q) => q.nama === r.nama && q.mulai === r.mulai && (!q.selesai || !r.selesai || q.selesai === r.selesai) && (inti(q.jabatan).startsWith(a) || a.startsWith(inti(q.jabatan))));
    if (!s) { unik.push({ ...r }); continue; }
    if (r.jabatan.length > s.jabatan.length) { s.jabatan = r.jabatan; s.sumber_url = r.sumber_url || s.sumber_url; }
    s.selesai ||= r.selesai;
  }
  const baris = unik.map(({ kini, ...r }) => r).sort((a, b) => tahunDes(a.mulai) - tahunDes(b.mulai) || a.nama.localeCompare(b.nama, "id"));
  return { baris, tanpaMulai, tanpaSelesai: semua.length - tanpaMulai - sah.length, dibatasi, tampil: baris.length >= MIN_BARIS && baris.some((r) => r.selesai) };
}
