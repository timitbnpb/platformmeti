// src/hak/rilis.js: fungsi domain rilis di balik pintu D1 hak.js. Dipecah dari hak.js (butir 41) tanpa mengubah perilaku; modul lain hanya mengimpor ../hak.js.
import { RE_ID, gDaftar, gerbangMasuk, kini, salah, tanpaTabel, terjemah, tolak } from "./inti.js";
import { orgKlaimSetuju } from "./kiriman.js";
import { jejakOrgA } from "./org.js";

/* ========================= Gelombang 5, fitur 94 (tur) dan 100 (apa yang baru), migrasi 0049 ========================= */
// Tur dan penanda "sudah dilihat" adalah preferensi pribadi (pola ikuti): milik sendiri, tanpa jejak. Catatan rilis ditulis admin atau super; draf tidak terlihat selain mereka.
// tautan hanya jalur dalam situs (SQL 0049 menjaga; fungsi ini menolak lebih dulu supaya galatnya 422, bukan 500).
export const JENIS_RILIS = ["fitur", "data", "dokumen"];
const RE_TAUTAN = /^\/[a-z0-9/_#?=&.-]{1,198}$/, RE_TUR = /^[a-z0-9_-]{1,30}$/;
const RILIS_ADM = ["admin", "super"];

// Jalur tur yang boleh diikuti akun ini: dasar (semua), organisasi (pemilik atau pengelola organisasi), pengurus, admin (admin dan super).
export async function turJalur(env, akun) {
  gerbangMasuk(akun);
  const j = ["dasar"];
  if ((await orgKlaimSetuju(env, akun))?.length) j.push("organisasi");
  if (akun.peran === "pengurus") j.push("pengurus");
  if (RILIS_ADM.includes(akun.peran)) j.push("admin");
  return j;
}

// Hasil tur akun ini: { tur: { versi, hasil } }. Versi terbaru dari berkas teks ditentukan rute; selesai bila versi tersimpan >= versi terbaru.
export async function turAmbil(env, akun) {
  gDaftar(akun, "tur_selesai", "baca");
  return tanpaTabel(async () => Object.fromEntries((await env.DB.prepare("SELECT tur, versi, hasil FROM tur_selesai WHERE akun_id = ?").bind(akun.id).all()).results.map((x) => [x.tur, { versi: x.versi, hasil: x.hasil }])), true).then((r) => r ?? {});
}

// UPSERT satu baris milik sendiri; versi lebih rendah tidak menimpa yang lebih tinggi. Hasil { ok } | { tolak: "bukan_jalur" }.
export async function turSelesai(env, akun, tur, versi, hasil) {
  gDaftar(akun, "tur_selesai", "tambah");
  if (!RE_TUR.test(String(tur)) || !Number.isInteger(versi) || versi < 1 || versi > 1000 || !["selesai", "lewati"].includes(hasil)) throw salah("tur tidak sah");
  if (!(await turJalur(env, akun)).includes(tur)) return { tolak: "bukan_jalur" };
  return tanpaTabel(async () => {
    await env.DB.prepare("INSERT INTO tur_selesai (akun_id, tur, versi, hasil) VALUES (?, ?, ?, ?) ON CONFLICT (akun_id, tur) DO UPDATE SET versi = excluded.versi, hasil = excluded.hasil, waktu = unixepoch() WHERE excluded.versi >= tur_selesai.versi")
      .bind(akun.id, tur, versi, hasil).run();
    return { ok: true };
  });
}

// Catatan rilis. Non-admin: hanya terbit; admin dan super: juga draf bila status diminta ('draf' | 'semua'). { baris, jumlah_baru } (jumlah_baru = terbit sesudah baru_lihat, maks 99).
export async function rilisDaftar(env, akun, { status = null, sejak = null } = {}) {
  gDaftar(akun, "rilis_catatan", "baca");
  if (status !== null && !["terbit", "draf", "semua"].includes(status)) throw salah("status tidak sah");
  if (sejak !== null && !(Number.isInteger(sejak) && sejak >= 0)) throw salah("sejak tidak sah");
  const adm = RILIS_ADM.includes(akun.peran);
  const st = adm && status === "draf" ? ["draf"] : adm && status === "semua" ? ["draf", "terbit"] : ["terbit"];
  return tanpaTabel(async () => {
    const lihat = (await env.DB.prepare("SELECT waktu FROM baru_lihat WHERE akun_id = ?").bind(akun.id).first())?.waktu ?? 0;
    const baris = (await env.DB.prepare(`SELECT id, jenis, judul, isi, tautan, judul_en, isi_en, status, terbit_pada, dibuat FROM rilis_catatan WHERE status IN (${st.map(() => "?").join(",")}) AND COALESCE(terbit_pada, dibuat) > ? ORDER BY COALESCE(terbit_pada, dibuat) DESC, id DESC LIMIT 100`).bind(...st, sejak ?? 0).all()).results;
    const baru = (await env.DB.prepare("SELECT COUNT(*) AS n FROM rilis_catatan WHERE status = 'terbit' AND terbit_pada > ?").bind(lihat).first()).n;
    return { baris: baris.map((b) => ({ ...b, baru: b.status === "terbit" && b.terbit_pada > lihat })), jumlah_baru: Math.min(baru, 99) };
  });
}

// Menandai /baru sudah dilihat (milik sendiri).
export async function baruLihat(env, akun, kini_ = kini()) {
  gDaftar(akun, "baru_lihat", "tambah");
  return tanpaTabel(async () => { await env.DB.prepare("INSERT INTO baru_lihat (akun_id, waktu) VALUES (?, ?) ON CONFLICT (akun_id) DO UPDATE SET waktu = excluded.waktu").bind(akun.id, kini_).run(); return { ok: true }; });
}

// d (sudah divalidasi rute): { jenis, judul, isi, tautan?, judul_en?, isi_en?, terbit: boolean }. id null = baru. admin atau super. Terbit pertama kali mengisi terbit_pada.
export async function rilisSimpan(env, akun, d, id = null) {
  gDaftar(akun, "rilis_catatan", id === null ? "tambah" : "ubah");
  if (!JENIS_RILIS.includes(d?.jenis) || typeof d.judul !== "string" || d.judul.length < 3 || d.judul.length > 120 || typeof d.isi !== "string" || d.isi.length < 1 || d.isi.length > 600) throw salah("catatan tidak sah");
  if (d.tautan != null && (typeof d.tautan !== "string" || !RE_TAUTAN.test(d.tautan) || d.tautan.startsWith("//"))) throw salah("tautan hanya jalur dalam situs");
  if ((d.judul_en == null) !== (d.isi_en == null) || (d.judul_en != null && (d.judul_en.length < 3 || d.judul_en.length > 120 || d.isi_en.length < 1 || d.isi_en.length > 600))) throw salah("judul_en dan isi_en berpasangan");
  if (id !== null && !RE_ID.test(String(id))) throw salah("id tidak sah");
  const st = d.terbit === true ? "terbit" : "draf";
  return tanpaTabel(async () => {
    try {
      if (id === null) {
        const [r] = await env.DB.batch([
          env.DB.prepare("INSERT INTO rilis_catatan (jenis, judul, isi, tautan, judul_en, isi_en, status, oleh, terbit_pada) VALUES (?, ?, ?, ?, ?, ?, ?, ?, CASE WHEN ? = 'terbit' THEN unixepoch() END)")
            .bind(d.jenis, d.judul, d.isi, d.tautan ?? null, d.judul_en ?? null, d.isi_en ?? null, st, akun.id, st),
          env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, 'tambah', 'rilis_catatan', CAST(last_insert_rowid() AS TEXT), ?)").bind(akun.id, akun.peran, JSON.stringify({ ringkas: `catatan rilis ${st}` })),
        ]);
        return { id: r.meta.last_row_id };
      }
      const [u] = await env.DB.batch([
        env.DB.prepare("UPDATE rilis_catatan SET jenis = ?, judul = ?, isi = ?, tautan = ?, judul_en = ?, isi_en = ?, status = ?, terbit_pada = CASE WHEN ? = 'terbit' THEN COALESCE(terbit_pada, unixepoch()) ELSE terbit_pada END WHERE id = ?")
          .bind(d.jenis, d.judul, d.isi, d.tautan ?? null, d.judul_en ?? null, d.isi_en ?? null, st, st, Number(id)),
        jejakOrgA(env, akun, "ubah", "rilis_catatan", id, `catatan rilis ${st}`),
      ]);
      return u.meta.changes ? { id: Number(id) } : null;
    } catch (e) { throw terjemah(e); }
  });
}

export async function rilisHapus(env, akun, id) {
  gDaftar(akun, "rilis_catatan", "hapus");
  if (!RE_ID.test(String(id))) throw salah("id tidak sah");
  return tanpaTabel(async () => {
    const [u] = await env.DB.batch([
      env.DB.prepare("DELETE FROM rilis_catatan WHERE id = ?").bind(Number(id)),
      jejakOrgA(env, akun, "hapus", "rilis_catatan", id, "hapus catatan rilis"),
    ]);
    return { ubah: u.meta.changes };
  });
}
