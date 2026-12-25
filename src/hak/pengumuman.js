// src/hak/pengumuman.js: pengumuman (0065). Sasaran disaring di server menurut peran; bot WhatsApp hanya menerima yang bertanda wa.
import { gerbangAdm, gerbangMasuk, jejakAdm, kini, tanpaTabel, terjemah } from "./inti.js";

export const PENGUMUMAN_TINGKAT = ["info", "penting", "mendesak"], PENGUMUMAN_SASARAN = ["semua", "anggota", "pengelola", "wilayah"];
const sasaranUntuk = (a) => ["admin", "super"].includes(a.peran) ? PENGUMUMAN_SASARAN : ["semua", ...(a.peran === "anggota" ? ["anggota"] : a.peran === "wilayah" ? ["wilayah"] : ["pengelola"])];

export async function pengumumanAktif(env, akun) {
  gerbangMasuk(akun);
  const s = sasaranUntuk(akun), w = kini();
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT p.id, p.judul, p.isi, p.tautan, p.tingkat, p.mulai, p.selesai, (b.akun_id IS NOT NULL) AS dibaca FROM pengumuman p LEFT JOIN pengumuman_baca b ON b.pengumuman_id = p.id AND b.akun_id = ? WHERE p.selesai > ? AND p.mulai <= ? AND p.dicabut_pada IS NULL AND p.sasaran IN (${s.map(() => "?").join()}) ORDER BY p.id DESC LIMIT 20`).bind(akun.id, w, w, ...s).all()).results.map((x) => ({ ...x, dibaca: !!x.dibaca })));
}
export async function pengumumanBaca(env, akun, id) {
  gerbangMasuk(akun);
  const s = sasaranUntuk(akun);
  return tanpaTabel(async () => {
    const r = await env.DB.prepare(`INSERT OR IGNORE INTO pengumuman_baca (pengumuman_id, akun_id) SELECT id, ? FROM pengumuman WHERE id = ? AND sasaran IN (${s.map(() => "?").join()})`).bind(akun.id, Number(id), ...s).run();
    return { ubah: r.meta.changes };
  });
}
export async function pengumumanAdmin(env, akun) {
  gerbangAdm(akun);
  return tanpaTabel(async () => (await env.DB.prepare("SELECT p.id, p.judul, p.isi, p.tautan, p.tingkat, p.sasaran, p.wa, p.mulai, p.selesai, p.dicabut_pada, a.nama AS pembuat, (SELECT COUNT(*) FROM pengumuman_baca b WHERE b.pengumuman_id = p.id) AS dibaca FROM pengumuman p LEFT JOIN akun a ON a.id = p.dibuat_oleh ORDER BY p.id DESC LIMIT 300").all()).results);
}
export async function pengumumanBuat(env, akun, d) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("INSERT INTO pengumuman (judul, isi, tautan, tingkat, sasaran, wa, mulai, selesai, dibuat_oleh) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)").bind(d.judul, d.isi, d.tautan, d.tingkat, d.sasaran, d.wa ? 1 : 0, d.mulai, d.selesai, akun.id),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, 'tambah', 'pengumuman', CAST(last_insert_rowid() AS TEXT), ?)").bind(akun.id, akun.peran, JSON.stringify({ ringkas: `${d.sasaran}${d.wa ? ", WhatsApp" : ""}: ${d.judul}` })),
      ]);
      return { id: r.meta.last_row_id };
    } catch (e) { throw terjemah(e); }
  });
}
export async function pengumumanCabut(env, akun, id) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const r = await env.DB.prepare("UPDATE pengumuman SET dicabut_pada = unixepoch() WHERE id = ? AND dicabut_pada IS NULL").bind(Number(id)).run();
    if (r.meta.changes) await jejakAdm(env, akun, "cabut", "pengumuman", id, "cabut pengumuman").run();
    return { ubah: r.meta.changes };
  });
}
/** Tanpa akun: dipanggil rute bot sesudah secret cocok. Hanya bertanda wa, sedang berlaku, dan terbit sesudah `sejak`; paling banyak 3 sekali ambil. */
export async function pengumumanWa(env, sejak = 0) {
  const w = kini();
  return tanpaTabel(async () => (await env.DB.prepare("SELECT id, judul, isi, tautan, tingkat FROM pengumuman WHERE wa = 1 AND sasaran = 'semua' AND dicabut_pada IS NULL AND mulai <= ? AND selesai > ? AND id > ? ORDER BY id LIMIT 3").bind(w, w, Number(sejak)).all()).results);
}
