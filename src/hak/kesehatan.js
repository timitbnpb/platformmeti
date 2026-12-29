// hak/kesehatan.js: satu-satunya SQL pantau_galat, pantau_cepat, tugas_jalan (migrations/0058).
// Tulis bersifat lunak: tabel belum ada = diam (null), situs tetap jalan penuh. Baca admin = 503 fitur_belum_aktif.
import { tanpaTabel, tolak } from "./inti.js";

const MAKS_SIDIK = 200, MAKS_HALAMAN = 300; // plafon baris baru per hari supaya kiriman liar tidak memenuhi D1
const hariIni = () => new Date().toISOString().slice(0, 10);
const sejak = (n) => new Date(Date.now() - (n - 1) * 86400000).toISOString().slice(0, 10);

export const pantauGalat = (env, x) => tanpaTabel(() => env.DB.prepare(
  `INSERT INTO pantau_galat (sidik, hari, pesan, berkas, baris, halaman, versi, peramban)
   SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8
   WHERE EXISTS (SELECT 1 FROM pantau_galat WHERE hari = ?2 AND sidik = ?1) OR (SELECT COUNT(*) FROM pantau_galat WHERE hari = ?2) < ${MAKS_SIDIK}
   ON CONFLICT (hari, sidik) DO UPDATE SET jumlah = jumlah + 1, terakhir = unixepoch(), halaman = excluded.halaman, versi = excluded.versi, peramban = excluded.peramban`)
  .bind(x.sidik, hariIni(), x.pesan, x.berkas, x.baris, x.halaman, x.versi, x.peramban).run(), true);

export const pantauCepat = (env, halaman, ukuran) => tanpaTabel(() => env.DB.batch(ukuran.map((u) => env.DB.prepare(
  `INSERT INTO pantau_cepat (hari, halaman, metrik, baik, buruk, jumlah)
   SELECT ?1, ?2, ?3, ?4, ?5, ?6
   WHERE EXISTS (SELECT 1 FROM pantau_cepat WHERE hari = ?1 AND halaman = ?2) OR (SELECT COUNT(DISTINCT halaman) FROM pantau_cepat WHERE hari = ?1) < ${MAKS_HALAMAN}
   ON CONFLICT (hari, halaman, metrik) DO UPDATE SET n = n + 1, baik = baik + excluded.baik, buruk = buruk + excluded.buruk, jumlah = jumlah + excluded.jumlah`)
  .bind(hariIni(), halaman, u.metrik, u.baik, u.buruk, u.nilai))), true);

export const tugasCatat = (env, x) => tanpaTabel(() => env.DB.batch([
  env.DB.prepare("INSERT INTO tugas_jalan (nama, mulai, ms, ok, catatan) VALUES (?, ?, ?, ?, ?)").bind(x.nama, x.mulai, x.ms, x.ok ? 1 : 0, x.catatan ?? null),
  env.DB.prepare("DELETE FROM tugas_jalan WHERE mulai < unixepoch() - 2592000"),
  env.DB.prepare("DELETE FROM pantau_galat WHERE hari < ?").bind(sejak(30)),
  env.DB.prepare("DELETE FROM pantau_cepat WHERE hari < ?").bind(sejak(90)),
]), true);

/* Kapan semua tugas harian terakhir sukses: yang paling tua di antara sukses terakhir tiap tugas (detik epoch). null = belum pernah ada catatan;
   0 = ada tugas yang tidak pernah sukses. pengingat-acara jalan tiap jam, jadi tidak dihitung.
   ponytail: tugas yang dihapus dari cron masih dihitung sampai catatannya terpangkas (30 hari). */
export const tugasHarianSukses = (env) => tanpaTabel(async () => (await env.DB.prepare(
  "SELECT MIN(t) AS t FROM (SELECT COALESCE(MAX(CASE WHEN ok = 1 THEN mulai END), 0) AS t FROM tugas_jalan WHERE nama <> 'pengingat-acara' GROUP BY nama)").first()).t, true);

export async function pantauAdmin(env, akun) {
  if (!["admin", "super"].includes(akun?.peran)) throw tolak("hanya admin");
  return tanpaTabel(async () => {
    const dari = sejak(7);
    const [g, c, j] = await env.DB.batch([
      // kolom polos mengikuti baris MAX(terakhir)
      env.DB.prepare("SELECT pesan, berkas, baris, halaman, versi, peramban, SUM(jumlah) AS jumlah, MAX(terakhir) AS terakhir FROM pantau_galat WHERE hari >= ? GROUP BY sidik ORDER BY jumlah DESC, terakhir DESC LIMIT 50").bind(dari),
      env.DB.prepare("SELECT halaman, metrik, SUM(n) AS n, SUM(baik) AS baik, SUM(buruk) AS buruk, SUM(jumlah) AS jumlah FROM pantau_cepat WHERE hari >= ? GROUP BY halaman, metrik ORDER BY n DESC, halaman LIMIT 90").bind(dari),
      env.DB.prepare("SELECT nama, MAX(mulai) AS mulai, ms, ok, catatan, COUNT(*) AS jalan, SUM(ok = 0) AS gagal FROM tugas_jalan GROUP BY nama ORDER BY nama"),
    ]);
    return { galat: g.results, cepat: c.results, tugas: j.results };
  });
}
