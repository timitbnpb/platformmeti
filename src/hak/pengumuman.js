// src/hak/pengumuman.js: pengumuman (0065). Sasaran disaring di server menurut peran; bot WhatsApp hanya menerima yang bertanda wa.
import { gerbangAdm, gerbangMasuk, jejakAdm, kini, kodeWilayah, tanpaTabel, terjemah } from "./inti.js";

export const PENGUMUMAN_TINGKAT = ["info", "penting", "mendesak"], PENGUMUMAN_SASARAN = ["semua", "anggota", "pengelola", "wilayah"];
const sasaranUntuk = (a) => ["admin", "super"].includes(a.peran) ? PENGUMUMAN_SASARAN : ["semua", ...(a.peran === "anggota" ? ["anggota"] : a.peran === "wilayah" ? ["wilayah"] : ["pengelola"])];

// Pengumuman provinsi (0079) hanya untuk anggota berprofil provinsi itu, admin wilayahnya, dan admin pusat. Tabel belum ada = semua pengumuman bersifat nasional.
async function saringProv(env, akun, id) {
  if (["admin", "super"].includes(akun.peran)) return { s: "", b: [] };
  const ada = await env.DB.prepare("SELECT 1 AS y FROM sqlite_master WHERE type = 'table' AND name = 'pengumuman_prov'").first();
  if (!ada) return { s: "", b: [] };
  const profil = await tanpaTabel(async () => (await env.DB.prepare("SELECT kode_prov FROM profil WHERE akun_id = ?").bind(akun.id).first())?.kode_prov, true);
  const kelola = await kodeWilayah(env, akun).catch(() => false);
  return { s: ` AND NOT EXISTS (SELECT 1 FROM pengumuman_prov w WHERE w.pengumuman_id = ${id} AND w.kode_prov NOT IN (?, ?))`, b: [profil || "-", kelola || "-"] };
}

export async function pengumumanAktif(env, akun) {
  gerbangMasuk(akun);
  const s = sasaranUntuk(akun), w = kini(), pv = await saringProv(env, akun, "p.id");
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT p.id, p.judul, p.isi, p.tautan, p.tingkat, p.mulai, p.selesai, (b.akun_id IS NOT NULL) AS dibaca FROM pengumuman p LEFT JOIN pengumuman_baca b ON b.pengumuman_id = p.id AND b.akun_id = ? WHERE p.selesai > ? AND p.mulai <= ? AND p.dicabut_pada IS NULL AND p.sasaran IN (${s.map(() => "?").join()})${pv.s} ORDER BY p.id DESC LIMIT 20`).bind(akun.id, w, w, ...s, ...pv.b).all()).results.map((x) => ({ ...x, dibaca: !!x.dibaca })));
}
export async function pengumumanBaca(env, akun, id) {
  gerbangMasuk(akun);
  const s = sasaranUntuk(akun), pv = await saringProv(env, akun, "pengumuman.id");
  return tanpaTabel(async () => {
    const r = await env.DB.prepare(`INSERT OR IGNORE INTO pengumuman_baca (pengumuman_id, akun_id) SELECT id, ? FROM pengumuman WHERE id = ? AND sasaran IN (${s.map(() => "?").join()})${pv.s}`).bind(akun.id, Number(id), ...s, ...pv.b).run();
    return { ubah: r.meta.changes };
  });
}
export async function pengumumanAdmin(env, akun) {
  gerbangAdm(akun);
  // kode_prov null = nasional (juga bila tabel 0079 belum ada)
  const ada = await env.DB.prepare("SELECT 1 AS y FROM sqlite_master WHERE type = 'table' AND name = 'pengumuman_prov'").first();
  const [kolom, gabung] = ada ? ["w.kode_prov", "LEFT JOIN pengumuman_prov w ON w.pengumuman_id = p.id"] : ["NULL AS kode_prov", ""];
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT p.id, p.judul, p.isi, p.tautan, p.tingkat, p.sasaran, p.wa, p.mulai, p.selesai, p.dicabut_pada, ${kolom}, a.nama AS pembuat, (SELECT COUNT(*) FROM pengumuman_baca b WHERE b.pengumuman_id = p.id) AS dibaca FROM pengumuman p LEFT JOIN akun a ON a.id = p.dibuat_oleh ${gabung} ORDER BY p.id DESC LIMIT 300`).all()).results);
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
