// src/hak/baca_artikel.js: satu-satunya pintu D1 untuk jumlah dibaca artikel Siaran pers (0093, KEPUTUSAN-METI E-68). Rute di src/baca_artikel.js.
// Yang tersimpan hanya angka terkumpul per artikel dan sidik bergaram harian; tidak ada akun, IP, atau perangkat. Tanpa jejak: penghitung agregat, bukan perubahan data.
import { gerbangMasuk, salah, tanpaTabel } from "./inti.js";
import { lalinGaram } from "./lalin.js";

const RE_ARTIKEL = /^[A-Za-z0-9_-]{2,60}$/;

// Butir terbit dari admin (berita_meti) yang dibuka di dialog /siaran-pers; artikel dari data statis diperiksa rute.
export async function bacaArtikelD1(env, akun, ref) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => !!(await env.DB.prepare("SELECT 1 AS x FROM berita_meti WHERE ref = ? AND terbit = 1").bind(ref).first()), true);
}
// Satu pembacaan per pembaca per artikel per hari. sidik(garam) -> 16 hex; garam harian dimusnahkan lalinGaram saat hari berganti.
// -> { n, baru }: n = jumlah terkumpul sesudah pembacaan ini.
export async function bacaCatat(env, akun, artikel, tgl, sidik) {
  gerbangMasuk(akun);
  if (!RE_ARTIKEL.test(String(artikel))) throw salah("artikel tidak sah");
  return tanpaTabel(async () => {
    const h = await sidik(await lalinGaram(env, tgl));
    const [s, , r] = await env.DB.batch([
      env.DB.prepare("INSERT OR IGNORE INTO baca_sidik (tgl, h) VALUES (?, ?)").bind(tgl, h),
      env.DB.prepare("INSERT INTO baca_artikel (artikel, n) SELECT ?, 1 WHERE changes() = 1 ON CONFLICT (artikel) DO UPDATE SET n = n + 1, diubah = unixepoch()").bind(artikel),
      env.DB.prepare("SELECT n FROM baca_artikel WHERE artikel = ?").bind(artikel),
      env.DB.prepare("DELETE FROM baca_sidik WHERE tgl < ?").bind(tgl),
    ]);
    return { n: r.results[0]?.n ?? 0, baru: s.meta.changes === 1 };
  });
}
// { n: { artikel: jumlah } } hanya yang pernah dibaca, terbanyak dulu. Satu bacaan atas angka terkumpul, bukan COUNT.
// ponytail: 2000 artikel teratas; tambah paginasi bila arsip melewatinya.
export async function bacaJumlah(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => ({ n: Object.fromEntries((await env.DB.prepare("SELECT artikel, n FROM baca_artikel WHERE n > 0 ORDER BY n DESC, artikel LIMIT 2000").all()).results.map((x) => [x.artikel, x.n])) }));
}
