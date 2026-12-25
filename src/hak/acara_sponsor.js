// src/hak/acara_sponsor.js: pintu D1 dasbor sponsor dan booth (0084, R-7). Hanya admin dan tim ber-hak keuangan. Tulis baris lewat ruangAnakSimpan. Rute di src/acara_sponsor.js.
import { gerbangAdm, jejakAdm, mk, tanpaTabel, terjemah, tolak } from "./inti.js";
import { ruangHak } from "./ruang_acara.js";

const uang = async (env, akun, kode) => {
  const h = await ruangHak(env, akun, kode);
  if (h && !h.uang) throw tolak("sponsor acara: hanya keuangan");
  return h;
};
export async function acaraSponsorDasbor(env, akun, kode) {
  const h = await uang(env, akun, kode);
  if (!h) return null;
  return tanpaTabel(async () => {
    const id = h.r.id, q = (sql) => env.DB.prepare(sql).bind(id);
    const [s, b, k, r] = await env.DB.batch([
      q("SELECT * FROM acara_sponsor WHERE ruang_id = ? ORDER BY status, nama, id"),
      q("SELECT * FROM acara_booth WHERE ruang_id = ? ORDER BY nomor"),
      q("SELECT * FROM acara_kewajiban WHERE ruang_id = ? ORDER BY COALESCE(tenggat, '9'), id"),
      q("SELECT status, COUNT(*) AS n, COALESCE(SUM(nilai_idr), 0) AS nilai_idr FROM acara_sponsor WHERE ruang_id = ? GROUP BY status"),
    ]);
    // minat dari /sponsor berisi data pribadi: hanya admin (matriks sponsor_minat)
    const minat = h.adm ? ((await tanpaTabel(async () => (await env.DB.prepare(`SELECT m.id, m.lembaga, m.nama, m.status, m.dibuat FROM sponsor_minat m
      WHERE NOT EXISTS (SELECT 1 FROM acara_sponsor x WHERE x.minat_id = m.id) ORDER BY m.id DESC LIMIT 200`).all()).results, true)) ?? []) : [];
    return { sponsor: s.results, booth: b.results, kewajiban: k.results, ringkas: r.results, minat };
  });
}
export async function acaraSponsorDariMinat(env, akun, kode, minatId) {
  gerbangAdm(akun);
  const h = await uang(env, akun, kode);
  if (!h) return null;
  return tanpaTabel(async () => {
    try {
      const r = await env.DB.prepare(`INSERT INTO acara_sponsor (ruang_id, nama, status, kontak, minat_id)
        SELECT ?1, lembaga, 'berminat', substr(nama || ' <' || surel || '>', 1, 200), id FROM sponsor_minat WHERE id = ?2`).bind(h.r.id, minatId).run();
      if (!r.meta.changes) throw mk("tidak_ditemukan", 404, "minat tidak ada");
      await jejakAdm(env, akun, "tambah", "acara_sponsor", r.meta.last_row_id, `${kode} dari minat ${minatId}`).run();
      return { id: r.meta.last_row_id };
    } catch (e) { throw terjemah(e); }
  });
}
// Sponsor lintas acara (tab admin).
export async function acaraSponsorLintas(env, akun) {
  gerbangAdm(akun);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT r.kode, r.nama AS acara, s.status, COUNT(*) AS n, COALESCE(SUM(s.nilai_idr), 0) AS nilai_idr
    FROM acara_sponsor s JOIN acara_ruang r ON r.id = s.ruang_id GROUP BY r.id, s.status ORDER BY r.mulai DESC, s.status`).all()).results);
}
