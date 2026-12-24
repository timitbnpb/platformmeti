// src/hak/saran.js: saran dan masukan (0068). Pengirim melihat miliknya; pengguna lain hanya yang ditayangkan pengelola; pengelola melihat semua.
import { gerbangAdm, gerbangMasuk, tanpaTabel, terjemah } from "./inti.js";

export const SARAN_JENIS = ["saran", "masukan", "keluhan", "pujian"], SARAN_TOPIK = ["data", "fitur", "tampilan", "organisasi", "layanan", "lain"], SARAN_STATUS = ["baru", "ditinjau", "dikerjakan", "selesai", "tidak"];
const PER = 20, hal1 = (h) => Math.min(Math.max(Number(h) || 1, 1), 10000);
const DUKUNG = "(SELECT COUNT(*) FROM saran_dukung d WHERE d.saran_id = s.id) AS dukung, EXISTS (SELECT 1 FROM saran_dukung d WHERE d.saran_id = s.id AND d.akun_id = ?1) AS saya_dukung";
const JEJAK = "INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, ?, 'saran', COALESCE(?, CAST(last_insert_rowid() AS TEXT)), ? WHERE changes() > 0";

export async function saranDaftar(env, akun, { milik = false, hal = 1 } = {}) {
  gerbangMasuk(akun);
  const syarat = milik ? "s.akun_id = ?1" : "s.tayang = 1 AND ?1 = ?1";
  return tanpaTabel(async () => {
    const [b, c] = await env.DB.batch([
      env.DB.prepare(`SELECT s.id, s.jenis, s.topik, s.judul, s.isi, s.status, s.tayang, s.tanggapan, s.dibuat, CASE WHEN s.tampil_nama = 1 THEN a.nama END AS nama, ${DUKUNG} FROM saran s JOIN akun a ON a.id = s.akun_id WHERE ${syarat} ORDER BY ${milik ? "" : "dukung DESC, "}s.id DESC LIMIT ${PER} OFFSET ?2`).bind(akun.id, (hal1(hal) - 1) * PER),
      env.DB.prepare(`SELECT COUNT(*) AS n FROM saran s WHERE ${syarat}`).bind(akun.id),
    ]);
    return { baris: b.results.map((x) => ({ ...x, saya_dukung: !!x.saya_dukung })), total: c.results[0].n, per: PER };
  });
}
export async function saranBaru(env, akun, d) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("INSERT INTO saran (akun_id, jenis, topik, judul, isi, tampil_nama) VALUES (?, ?, ?, ?, ?, ?)").bind(akun.id, d.jenis, d.topik, d.judul, d.isi, d.tampil_nama ? 1 : 0),
        env.DB.prepare(JEJAK).bind(akun.id, akun.peran, "kirim", null, JSON.stringify({ ringkas: d.jenis + " " + d.topik })),
      ]);
      return { id: r.meta.last_row_id };
    } catch (e) { throw terjemah(e); }
  });
}
/** Dukung atau batal dukung; hanya saran yang tayang dan bukan milik sendiri. */
export async function saranDukung(env, akun, id, dukung) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    if (!(await env.DB.prepare("SELECT 1 AS x FROM saran WHERE id = ? AND tayang = 1 AND akun_id <> ?").bind(Number(id), akun.id).first())) return { ada: false };
    const [, n] = await env.DB.batch([
      env.DB.prepare(dukung ? "INSERT OR IGNORE INTO saran_dukung (saran_id, akun_id) VALUES (?, ?)" : "DELETE FROM saran_dukung WHERE saran_id = ? AND akun_id = ?").bind(Number(id), akun.id),
      env.DB.prepare("SELECT COUNT(*) AS n FROM saran_dukung WHERE saran_id = ?").bind(Number(id)),
    ]);
    return { ada: true, dukung: n.results[0].n };
  });
}
export async function saranAdmin(env, akun, status, hal = 1) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const [b, c] = await env.DB.batch([
      env.DB.prepare(`SELECT s.id, s.jenis, s.topik, s.judul, s.isi, s.status, s.tayang, s.tanggapan, s.dibuat, s.tampil_nama, a.nama, (SELECT COUNT(*) FROM saran_dukung d WHERE d.saran_id = s.id) AS dukung FROM saran s JOIN akun a ON a.id = s.akun_id WHERE s.status = ? ORDER BY s.id DESC LIMIT ${PER} OFFSET ?`).bind(status, (hal1(hal) - 1) * PER),
      env.DB.prepare("SELECT status, COUNT(*) AS n FROM saran GROUP BY status"),
    ]);
    return { baris: b.results, per: PER, hitung: Object.fromEntries(c.results.map((x) => [x.status, x.n])) };
  });
}
export async function saranTanggapi(env, akun, id, { status, tayang, tanggapan }) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    try {
      const [u] = await env.DB.batch([
        env.DB.prepare("UPDATE saran SET status = ?, tayang = ?, tanggapan = ?, ditanggapi_pada = unixepoch(), ditanggapi_oleh = ? WHERE id = ?").bind(status, tayang ? 1 : 0, tanggapan, akun.id, Number(id)),
        env.DB.prepare(JEJAK).bind(akun.id, akun.peran, "tinjau", String(id), JSON.stringify({ ringkas: `saran ${status}${tayang ? ", tayang" : ""}` })),
      ]);
      return { ubah: u.meta.changes };
    } catch (e) { throw terjemah(e); }
  });
}
