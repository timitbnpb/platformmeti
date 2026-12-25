// src/hak/unit.js: pintu D1 untuk profil dan pimpinan unit, serta muatan milik modul unit (0082). Rute di src/unit.js. Modul lain hanya mengimpor ../hak.js.
import { ADM_HAK, gerbangAdm, gerbangMasuk, jejakAdm, mk, salah, tanpaTabel, terjemah } from "./inti.js";

const adm = (akun) => ADM_HAK.includes(akun.peran);
export const UNIT_KOLOM = ["ringkas", "tugas", "fokus", "kontak_url", "status"];

/** Set kode unit yang dipimpin akun (ketua atau wakil). */
export async function unitPimpin(env, akun) {
  gerbangMasuk(akun);
  return new Set(await tanpaTabel(async () => (await env.DB.prepare("SELECT unit FROM unit_pimpinan WHERE akun_id = ?").bind(akun.id).all()).results.map((r) => r.unit)));
}
const baris = ({ foto, ...r }) => ({ ...r, tugas: JSON.parse(r.tugas), fokus: JSON.parse(r.fokus), ada_foto: !!foto });
// Selain admin hanya profil terbit.
export async function unitProfil(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const [p, m, n] = await env.DB.batch([
      env.DB.prepare(`SELECT kode, ringkas, tugas, fokus, kontak_url, foto_kunci IS NOT NULL AS foto, status, diubah FROM unit_profil ${adm(akun) ? "" : "WHERE status = 'terbit'"}`),
      env.DB.prepare("SELECT u.unit, u.akun_id, u.jabatan, a.nama FROM unit_pimpinan u JOIN akun a ON a.id = u.akun_id WHERE a.status = 'aktif' ORDER BY u.unit, u.jabatan, a.nama"),
      env.DB.prepare("SELECT unit, COUNT(*) AS n FROM proker WHERE status IN ('disahkan','berjalan','selesai','tertunda') GROUP BY unit"),
    ]);
    return { profil: p.results.map(baris), pimpinan: m.results.map((x) => (adm(akun) ? x : { unit: x.unit, jabatan: x.jabatan, nama: x.nama })), jumlah: n.results };
  });
}
export async function unitSimpan(env, akun, kode, d) {
  gerbangAdm(akun);
  const kol = Object.keys(d).filter((k) => UNIT_KOLOM.includes(k));
  if (!kol.length) throw salah("tidak ada perubahan");
  const nilai = kol.map((k) => (k === "tugas" || k === "fokus" ? JSON.stringify(d[k]) : d[k]));
  return tanpaTabel(async () => {
    try {
      await env.DB.batch([
        env.DB.prepare(`INSERT INTO unit_profil (kode, ${kol.join(", ")}, oleh) VALUES (?, ${kol.map(() => "?").join(", ")}, ?)
          ON CONFLICT (kode) DO UPDATE SET ${kol.map((k) => `${k} = excluded.${k}`).join(", ")}, oleh = excluded.oleh, diubah = unixepoch()`).bind(kode, ...nilai, akun.id),
        jejakAdm(env, akun, "ubah", "unit_profil", kode, "kolom: " + kol.join(", ")),
      ]);
    } catch (e) { throw terjemah(e); }
  });
}
export async function unitFotoKunci(env, akun, kode) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => env.DB.prepare(`SELECT foto_kunci FROM unit_profil WHERE kode = ?${adm(akun) ? "" : " AND status = 'terbit'"}`).bind(kode).first("foto_kunci"));
}
// { lama } = kunci R2 yang digantikan.
export async function unitFotoPasang(env, akun, kode, kunci) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const [l] = await env.DB.batch([
      env.DB.prepare("SELECT foto_kunci AS lama FROM unit_profil WHERE kode = ?").bind(kode),
      env.DB.prepare("INSERT INTO unit_profil (kode, foto_kunci, oleh) VALUES (?, ?, ?) ON CONFLICT (kode) DO UPDATE SET foto_kunci = excluded.foto_kunci, oleh = excluded.oleh, diubah = unixepoch()").bind(kode, kunci, akun.id),
      jejakAdm(env, akun, "ubah", "unit_profil", kode, "pasang foto"),
    ]);
    return { lama: l.results[0]?.lama ?? null };
  });
}
// cari = { akun_id } atau { surel }; hanya akun aktif.
export async function unitTunjuk(env, akun, unit, jabatan, cari) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const s = await env.DB.prepare(`SELECT id, nama FROM akun WHERE ${cari.akun_id ? "id" : "surel"} = ? AND status = 'aktif'`).bind(cari.akun_id ?? cari.surel).first();
    if (!s) throw mk("tidak_ditemukan", 404, "akun aktif tidak ada");
    await env.DB.batch([
      env.DB.prepare("INSERT INTO unit_pimpinan (unit, akun_id, jabatan, oleh) VALUES (?, ?, ?, ?) ON CONFLICT (unit, akun_id) DO UPDATE SET jabatan = excluded.jabatan, oleh = excluded.oleh").bind(unit, s.id, jabatan, akun.id),
      jejakAdm(env, akun, "tambah", "unit_pimpinan", `${unit}:${s.id}`, jabatan),
    ]);
    return { akun_id: s.id, nama: s.nama };
  });
}
export async function unitLepas(env, akun, unit, akunId) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare("DELETE FROM unit_pimpinan WHERE unit = ? AND akun_id = ?").bind(unit, akunId),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id) SELECT ?, ?, 'cabut', 'unit_pimpinan', ? WHERE changes() > 0").bind(akun.id, akun.peran, `${unit}:${akunId}`),
    ]);
    return r.meta.changes > 0;
  });
}

/* ---------- muatan (tabel muatan dari 0080) ---------- */
export async function muatanUnitBaru(env, akun, jenis, m, jumlah) {
  gerbangAdm(akun);
  const r = await env.DB.prepare("INSERT INTO muatan (jenis, nama_berkas, sha256, jumlah, status, oleh) VALUES (?, ?, ?, ?, 'aktif', ?)").bind(jenis, m.nama_berkas, m.sha256, jumlah, akun.id).run();
  return r.meta.last_row_id;
}
/* Batalkan: hapus hanya baris muatan itu yang belum disunting. hapus = daftar [tabel, syarat tambahan] milik pemanggil (teks tetap, bukan masukan). */
export async function muatanUnitBatal(env, akun, jenis, id, hapus) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const m = await env.DB.prepare("SELECT status FROM muatan WHERE id = ? AND jenis = ?").bind(id, jenis).first();
    if (!m) throw mk("tidak_ditemukan", 404, "muatan tidak ada");
    if (m.status !== "aktif") throw mk("konflik", 409, "muatan sudah dibatalkan");
    const r = await env.DB.batch([
      ...hapus.map(([t, syarat = ""]) => env.DB.prepare(`DELETE FROM ${t} WHERE muatan_id = ? AND diubah IS NULL ${syarat}`).bind(id)),
      env.DB.prepare("UPDATE muatan SET status = 'dibatalkan', dibatalkan = unixepoch() WHERE id = ?").bind(id),
      jejakAdm(env, akun, "cabut", "muatan", id, "batalkan muatan " + jenis),
    ]);
    const dibatalkan = r.slice(0, hapus.length).reduce((n, x) => n + x.meta.changes, 0);
    let tinggal = 0;
    for (const [t] of hapus) tinggal += await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${t} WHERE muatan_id = ?`).bind(id).first("n");
    return { dibatalkan, dipertahankan: tinggal };
  });
}
