// src/hak/trafik.js: sesi kunjungan (0069). Tulis hanya dari rute beacon; baca hanya admin. Tidak menyimpan akun, IP, atau jalur halaman per sesi.
import { gerbangAdm, tanpaTabel } from "./inti.js";
import { HARI_MS, lalinGaram, tglLalin } from "./lalin.js";

const UMUR = 95;
let disapu = "";
/** d: { s, h, jenis, nama, tampilan, aktif, total, ruas }. Sesi yang pernah memakai alat otomatis tetap 'agen'. */
export async function trafikCatat(env, d, kini = Date.now()) {
  const tgl = tglLalin(kini), w = Math.floor(kini / 1000);
  return tanpaTabel(async () => {
    if (disapu !== tgl) { disapu = tgl; await env.DB.prepare("DELETE FROM trafik_sesi WHERE tgl < ?").bind(tglLalin(kini - UMUR * HARI_MS)).run(); }
    await env.DB.prepare(`INSERT INTO trafik_sesi (s, tgl, h, jenis, nama, mulai, akhir, tampilan, aktif, total, ruas) VALUES (?1, ?2, ?3, ?4, ?5, ?6 - ?9, ?6, ?7, ?8, ?9, ?10)
      ON CONFLICT (s) DO UPDATE SET akhir = MAX(akhir, excluded.akhir), jenis = CASE WHEN jenis = 'orang' THEN excluded.jenis ELSE jenis END, nama = COALESCE(nama, excluded.nama),
        tampilan = MIN(tampilan + excluded.tampilan, 5000), aktif = MIN(aktif + excluded.aktif, 86400), total = MIN(total + excluded.total, 86400),
        ruas = CASE WHEN length(ruas) + length(excluded.ruas) <= 600 THEN ruas || excluded.ruas ELSE ruas END`)
      .bind(d.s, tgl, d.h, d.jenis, d.nama, w, d.tampilan, d.aktif, d.total, d.ruas).run();
    return true;
  });
}
export const trafikGaram = (env, kini = Date.now()) => lalinGaram(env, tglLalin(kini));
/** Angka per jenis untuk n hari terakhir dan n hari sebelumnya, deret harian, nama alat otomatis, dan 8 sesi terbaru. */
export async function trafikAdmin(env, akun, hari = 7, kini = Date.now()) {
  gerbangAdm(akun);
  const a = tglLalin(kini - (hari - 1) * HARI_MS), z = tglLalin(kini), a0 = tglLalin(kini - (2 * hari - 1) * HARI_MS), z0 = tglLalin(kini - hari * HARI_MS), q = (s) => env.DB.prepare(s);
  const JUMLAH = "SELECT jenis, COUNT(*) AS sesi, COUNT(DISTINCT h) AS pengunjung, SUM(tampilan) AS tampilan, SUM(aktif) AS aktif, SUM(total) AS total FROM trafik_sesi WHERE tgl BETWEEN ? AND ? GROUP BY jenis";
  return tanpaTabel(async () => {
    const [k, l, n, t, d, b, p] = await env.DB.batch([
      q(JUMLAH).bind(a, z), q(JUMLAH).bind(a0, z0),
      q("SELECT COALESCE(nama, '?') AS nama, COUNT(*) AS n FROM trafik_sesi WHERE tgl BETWEEN ? AND ? AND jenis = 'agen' GROUP BY 1 ORDER BY n DESC, 1 LIMIT 12").bind(a, z),
      q("SELECT jenis, nama, mulai, akhir, tampilan, aktif, total, ruas FROM trafik_sesi WHERE tgl >= ? ORDER BY akhir DESC LIMIT 8").bind(a),
      q("SELECT tgl, jenis, COUNT(*) AS sesi, SUM(tampilan) AS tampilan FROM trafik_sesi WHERE tgl BETWEEN ? AND ? GROUP BY tgl, jenis ORDER BY tgl").bind(a, z),
      q("SELECT kunci, SUM(n) AS n FROM lalin WHERE dim = 'jenis' AND tgl BETWEEN ? AND ? AND kunci IN ('ai_jawab','ai_crawl','mesin_cari','tak') GROUP BY kunci").bind(a, z),
      q("SELECT kunci, SUM(n) AS n FROM lalin WHERE dim = 'halaman' AND tgl BETWEEN ? AND ? GROUP BY kunci ORDER BY n DESC LIMIT 10").bind(a, z),
    ]);
    return { hari, dari: a, sampai: z, kini: k.results, lalu: l.results, alat: n.results, terbaru: t.results, harian: d.results, perayap: b.results, halaman: p.results };
  });
}
