// src/hak/direktori_anggota.js: direktori anggota sukarela dan sertifikat kompetensi (0073). null = tabel belum ada.
import { gerbangAdm, gerbangMasuk, tanpaTabel, terjemah } from "./inti.js";

export const DIR_ANGGOTA_KOLOM = ["subsektor", "keahlian", "peran", "cari_peran", "cari_subsektor"];
const J = "INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, ?, ?, COALESCE(?, CAST(last_insert_rowid() AS TEXT)), ? WHERE changes() > 0";
const jejak = (env, akun, aksi, tabel, id, ringkas) => env.DB.prepare(J).bind(akun.id, akun.peran, aksi, tabel, id == null ? null : String(id), JSON.stringify({ ringkas }));
const BERLAKU = "k.status = 'aktif' AND (k.berlaku_sampai IS NULL OR k.berlaku_sampai >= date('now'))";
const urai = (r) => { for (const k of DIR_ANGGOTA_KOLOM) r[k] = JSON.parse(r[k]); return r; };
const punyaKta = async (env, akunId) => !!(await tanpaTabel(() => env.DB.prepare(`SELECT 1 AS x FROM kta k WHERE k.akun_id = ? AND ${BERLAKU}`).bind(akunId).first(), true));

export async function dirAnggotaSaya(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const [p, s] = await env.DB.batch([
      env.DB.prepare("SELECT ikut, subsektor, keahlian, provinsi, peran, cari_peran, cari_subsektor, cari FROM dir_profil WHERE akun_id = ?").bind(akun.id),
      env.DB.prepare("SELECT id, nama, penerbit, nomor, berlaku_sampai, status FROM dir_sertifikat WHERE akun_id = ? ORDER BY id").bind(akun.id),
    ]);
    return { kta: await punyaKta(env, akun.id), profil: p.results[0] ? urai(p.results[0]) : null, sertifikat: s.results };
  });
}
export async function dirAnggotaSimpan(env, akun, d) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    try {
      const nilai = [d.ikut ? 1 : 0, ...DIR_ANGGOTA_KOLOM.map((k) => JSON.stringify(d[k])), d.provinsi, d.cari];
      await env.DB.batch([
        env.DB.prepare(`INSERT INTO dir_profil (akun_id, ikut, ${DIR_ANGGOTA_KOLOM.join(", ")}, provinsi, cari) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT (akun_id) DO UPDATE SET ${["ikut", ...DIR_ANGGOTA_KOLOM, "provinsi", "cari"].map((k) => `${k} = excluded.${k}`).join(", ")}, diubah = unixepoch()`).bind(akun.id, ...nilai),
        jejak(env, akun, "ubah", "dir_profil", akun.id, d.ikut ? "ikut direktori anggota" : "tidak tampil di direktori anggota"),
      ]);
      return { ok: true };
    } catch (e) { throw terjemah(e); }
  });
}
// Semua yang ikut dan ber-KTA berlaku. Hanya pemegang KTA berlaku (atau admin) yang boleh melihat: { dilarang: true }.
// ponytail: disaring dan diberi skor di Worker, batas 2000 anggota; di atas itu pindahkan saringan ke SQL.
export async function dirAnggotaDaftar(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const adm = ["admin", "super"].includes(akun.peran);
    if (!adm && !(await punyaKta(env, akun.id))) return { dilarang: true };
    const [p, s] = await env.DB.batch([
      env.DB.prepare(`SELECT p.akun_id, a.nama, k.instansi, p.subsektor, p.keahlian, p.provinsi, p.peran, p.cari_peran, p.cari_subsektor, p.cari
        FROM dir_profil p JOIN akun a ON a.id = p.akun_id AND a.status = 'aktif' JOIN kta k ON k.akun_id = p.akun_id AND ${BERLAKU} WHERE p.ikut = 1 ORDER BY p.diubah DESC LIMIT 2000`),
      env.DB.prepare("SELECT akun_id, nama, penerbit, nomor, berlaku_sampai, status FROM dir_sertifikat WHERE status <> 'ditolak' ORDER BY id"),
    ]);
    const sert = {};
    for (const { akun_id, ...x } of s.results) (sert[akun_id] ||= []).push(x);
    return { baris: p.results.map((r) => ({ ...urai(r), sertifikat: sert[r.akun_id] ?? [] })) };
  });
}
export async function dirAnggotaSertTambah(env, akun, d) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("INSERT INTO dir_sertifikat (akun_id, nama, penerbit, nomor, berlaku_sampai) SELECT ?1, ?2, ?3, ?4, ?5 WHERE (SELECT COUNT(*) FROM dir_sertifikat WHERE akun_id = ?1) < 20").bind(akun.id, d.nama, d.penerbit, d.nomor, d.berlaku_sampai),
        jejak(env, akun, "tambah", "dir_sertifikat", null, "sertifikat kompetensi"),
      ]);
      return r.meta.changes ? { id: r.meta.last_row_id } : { penuh: true };
    } catch (e) { throw terjemah(e); }
  });
}
export async function dirAnggotaSertHapus(env, akun, id) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare("DELETE FROM dir_sertifikat WHERE id = ? AND akun_id = ?").bind(Number(id), akun.id),
      jejak(env, akun, "hapus", "dir_sertifikat", id, "sertifikat dihapus pemilik"),
    ]);
    return { ubah: r.meta.changes };
  });
}
export async function dirAnggotaSertAntrean(env, akun) {
  gerbangAdm(akun);
  return tanpaTabel(async () => (await env.DB.prepare("SELECT s.id, s.nama, s.penerbit, s.nomor, s.berlaku_sampai, s.dibuat, a.nama AS pemilik FROM dir_sertifikat s JOIN akun a ON a.id = s.akun_id WHERE s.status = 'belum' ORDER BY s.id LIMIT 500").all()).results);
}
export async function dirAnggotaSertPutus(env, akun, id, status) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const s = await env.DB.prepare("SELECT akun_id FROM dir_sertifikat WHERE id = ?").bind(Number(id)).first();
    if (!s) return { tidakAda: true };
    if (s.akun_id === akun.id) return { sendiri: true };
    const [u] = await env.DB.batch([
      env.DB.prepare("UPDATE dir_sertifikat SET status = ?, diperiksa_oleh = ?, diperiksa_pada = unixepoch() WHERE id = ? AND status = 'belum'").bind(status, akun.id, Number(id)),
      jejak(env, akun, "tinjau", "dir_sertifikat", id, "sertifikat " + status),
    ]);
    return { ubah: u.meta.changes };
  });
}
