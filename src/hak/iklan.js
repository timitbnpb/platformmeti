// src/hak/iklan.js: satu-satunya pintu D1 untuk iklan (0093, KEPUTUSAN-METI E-68). Rute di src/iklan.js.
// Selain admin hanya menerima iklan aktif (tayang, bergambar, hari ini di dalam masa tayang) tanpa tautan tujuan, tayang, klik, atau pengisi.
// Tayang dan klik adalah penghitung agregat per hari tanpa jejak; perubahan oleh admin selalu berjejak.
import { gerbangAdm, gerbangMasuk, salah, tanpaTabel, terjemah } from "./inti.js";

export const IKLAN_LETAK = ["samping", "sela", "popup"];
export const IKLAN_STATUS = ["draf", "tayang", "henti"];
export const IKLAN_KOLOM = ["judul", "pemasang", "alt", "tautan", "letak", "mulai", "selesai", "status"];
const RE_TGL = /^\d{4}-\d{2}-\d{2}$/;
const AKTIF = "status = 'tayang' AND gambar_kunci IS NOT NULL AND ?1 BETWEEN mulai AND selesai"; // ?1 = tanggal hari ini (WIB)
const tglSah = (tgl) => { if (!RE_TGL.test(String(tgl))) throw salah("tanggal tidak sah"); };

/* ---- akun masuk ---- */
export async function iklanAktif(env, akun, tgl) {
  gerbangMasuk(akun); tglSah(tgl);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT id, judul, pemasang, alt, letak FROM iklan WHERE ${AKTIF} ORDER BY letak, id LIMIT 30`).bind(tgl).all()).results);
}
// Kunci R2 gambar: iklan aktif untuk semua akun, status apa pun untuk admin (pratinjau). null = tidak ada.
export async function iklanGambar(env, akun, id, tgl) {
  gerbangMasuk(akun); tglSah(tgl);
  const adm = ["admin", "super"].includes(akun.peran) ? 1 : 0;
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT gambar_kunci AS kunci FROM iklan WHERE id = ?2 AND gambar_kunci IS NOT NULL AND (?3 = 1 OR (${AKTIF}))`).bind(tgl, id, adm).first())?.kunci ?? null);
}
// Tautan tujuan yang tersimpan milik iklan aktif; null = tidak aktif. Satu-satunya sumber alamat pengalihan.
export async function iklanTujuan(env, akun, id, tgl) {
  gerbangMasuk(akun); tglSah(tgl);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT tautan FROM iklan WHERE id = ?2 AND ${AKTIF}`).bind(tgl, id).first())?.tautan ?? null);
}
// Tambah satu tayang atau klik untuk tiap iklan aktif di `ids` (paling banyak 10). Id tak aktif diabaikan.
export async function iklanHitung(env, akun, ids, kolom, tgl) {
  gerbangMasuk(akun); tglSah(tgl);
  if (!["tayang", "klik"].includes(kolom)) throw salah("kolom tidak sah");
  if (!Array.isArray(ids) || !ids.length || ids.length > 10 || ids.some((x) => !Number.isInteger(x) || x < 1)) throw salah("id tidak sah");
  return tanpaTabel(async () => (await env.DB.prepare(`INSERT INTO iklan_hitung (iklan_id, tgl, ${kolom}) SELECT id, ?1, 1 FROM iklan WHERE id IN (${ids.map((_, i) => "?" + (i + 2)).join(", ")}) AND ${AKTIF}
    ON CONFLICT (iklan_id, tgl) DO UPDATE SET ${kolom} = ${kolom} + 1`).bind(tgl, ...ids).run()).meta.changes);
}

/* ---- admin ---- */
// ponytail: 500 iklan terbaru, paginasi server bila melewatinya
export async function iklanAdmin(env, akun) {
  gerbangAdm(akun);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT i.id, i.judul, i.pemasang, i.alt, i.tautan, i.letak, i.mulai, i.selesai, i.status, i.diubah, i.gambar_kunci IS NOT NULL AS ada,
    COALESCE(h.tayang, 0) AS tayang, COALESCE(h.klik, 0) AS klik FROM iklan i
    LEFT JOIN (SELECT iklan_id, SUM(tayang) AS tayang, SUM(klik) AS klik FROM iklan_hitung GROUP BY iklan_id) h ON h.iklan_id = i.id ORDER BY i.id DESC LIMIT 500`).all()).results.map((r) => ({ ...r, ada: !!r.ada })));
}
// id null = iklan baru. d hanya berisi kolom IKLAN_KOLOM yang sudah divalidasi rute. { id } | null (tidak ada).
export async function iklanSimpan(env, akun, id, d) {
  gerbangAdm(akun);
  const kol = Object.keys(d);
  if (!kol.length || kol.some((k) => !IKLAN_KOLOM.includes(k))) throw salah("kolom tidak sah");
  const nilai = kol.map((k) => d[k]);
  return tanpaTabel(async () => {
    try {
      const ringkas = JSON.stringify({ ringkas: id == null ? `letak ${d.letak}, status ${d.status ?? "draf"}` : d.status ? `status ${d.status}` : "ubah isi" });
      const [r] = await env.DB.batch(id == null ? [
        env.DB.prepare(`INSERT INTO iklan (${kol.join(", ")}, oleh) VALUES (${kol.map(() => "?").join(", ")}, ?)`).bind(...nilai, akun.id),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'tambah', 'iklan', CAST(last_insert_rowid() AS TEXT), ? WHERE changes() > 0").bind(akun.id, akun.peran, ringkas),
      ] : [
        env.DB.prepare(`UPDATE iklan SET ${kol.map((k) => k + " = ?").join(", ")}, diubah = unixepoch(), oleh = ? WHERE id = ?`).bind(...nilai, akun.id, id),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'ubah', 'iklan', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, String(id), ringkas),
      ]);
      return r.meta.changes ? { id: id ?? r.meta.last_row_id } : null;
    } catch (e) { throw terjemah(e); }
  });
}
// Pasang gambar baru; { lama } = kunci R2 yang digantikan (dihapus rute) | null (iklannya tidak ada).
export async function iklanGambarPasang(env, akun, id, kunci) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    try {
      const [l, r] = await env.DB.batch([
        env.DB.prepare("SELECT gambar_kunci AS lama FROM iklan WHERE id = ?").bind(id),
        env.DB.prepare("UPDATE iklan SET gambar_kunci = ?, diubah = unixepoch(), oleh = ? WHERE id = ?").bind(kunci, akun.id, id),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'ubah', 'iklan', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, String(id), JSON.stringify({ ringkas: "pasang gambar" })),
      ]);
      return r.meta.changes ? { lama: l.results[0]?.lama ?? null } : null;
    } catch (e) { throw terjemah(e); }
  });
}
