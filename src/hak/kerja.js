// src/hak/kerja.js: fungsi domain kerja di balik pintu D1 hak.js. Dipecah dari hak.js (butir 41) tanpa mengubah perilaku; modul lain hanya mengimpor ../hak.js.
import { HALAMAN_ADM, RE_ID, gerbangAdm, gerbangLingkup, gerbangMasuk, kini, salah, tanpaTabel, terjemah, tolak } from "./inti.js";
import { RE_ID_ORG } from "./ikuti.js";
import { jejakOrg, orgTerhubung } from "./klaim.js";

// Lowongan (0028) -------------------------------------------------------------------------------------------------------------------
// Dipasang akun yang terhubung ke organisasi (org_klaim 'setuju'); tampil hanya setelah admin menerbitkan. Tautan lamaran = situs organisasi (https).
export const TEK_KERJA = ["surya", "bayu", "hidro", "panas-bumi", "bioenergi", "biomassa-sampah", "penyimpanan", "hidrogen", "nuklir"];
export const JENJANG_KERJA = ["magang", "pemula", "menengah", "senior", "pimpinan"];
const KOL_KERJA = "id, organisasi_id, organisasi_nama, judul, kode_prov, lokasi, teknologi, jenjang, deskripsi, tautan, batas, dibuat";

export async function kerjaTerbit(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT ${KOL_KERJA} FROM lowongan WHERE status = 'terbit' AND (batas IS NULL OR batas >= date('now')) ORDER BY id DESC LIMIT 200`).all()).results);
}

export async function kerjaSaya(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT ${KOL_KERJA}, status, catatan_admin FROM lowongan WHERE akun_id = ? ORDER BY id DESC LIMIT 50`).bind(akun.id).all()).results);
}

export async function kerjaPasang(env, akun, d) {
  gerbangMasuk(akun);
  if (!RE_ID_ORG.test(String(d.organisasiId)) || !TEK_KERJA.includes(d.teknologi) || !JENJANG_KERJA.includes(d.jenjang)) throw salah("lowongan tidak sah");
  return tanpaTabel(async () => {
    if (!(await orgTerhubung(env, akun, d.organisasiId))) throw tolak("lowongan: akun belum terhubung ke organisasi ini");
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("INSERT INTO lowongan (akun_id, organisasi_id, organisasi_nama, judul, kode_prov, lokasi, teknologi, jenjang, deskripsi, tautan, batas) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
          .bind(akun.id, d.organisasiId, d.organisasiNama, d.judul, d.kodeProv ?? null, d.lokasi ?? null, d.teknologi, d.jenjang, d.deskripsi ?? null, d.tautan, d.batas ?? null),
        jejakOrg(env, akun, "lowongan", "lowongan " + d.organisasiId),
      ]);
      return { id: r.meta.last_row_id };
    } catch (e) { throw terjemah(e); }
  });
}

export async function kerjaAntrean(env, akun, status, hal = 1, prov = null) {
  gerbangLingkup(akun, prov);
  if (!["menunggu", "terbit", "tolak"].includes(status)) throw salah("antrean tidak sah");
  const h = Math.min(Math.max(Number(hal) || 1, 1), 10000);
  return tanpaTabel(async () => {
    const [b, c] = await env.DB.batch([
      env.DB.prepare(`SELECT t.${KOL_KERJA.split(", ").join(", t.")}, t.status, t.catatan_admin, a.nama AS pengaju FROM lowongan t LEFT JOIN akun a ON a.id = t.akun_id WHERE t.status = ?1 AND (?4 IS NULL OR t.kode_prov = ?4) ORDER BY t.id DESC LIMIT ?2 OFFSET ?3`).bind(status, HALAMAN_ADM, (h - 1) * HALAMAN_ADM, prov),
      env.DB.prepare("SELECT COUNT(*) AS n FROM lowongan WHERE status = ?1 AND (?2 IS NULL OR kode_prov = ?2)").bind(status, prov),
    ]);
    return { baris: b.results, total: c.results[0].n };
  });
}

// Putus sekali (UPDATE hanya bila masih 'menunggu'); jejak hanya bila UPDATE mengubah baris.
export async function kerjaPutus(env, akun, id, aksi, catatan, prov = null) {
  gerbangLingkup(akun, prov);
  if (!["terbit", "tolak"].includes(aksi) || !RE_ID.test(String(id))) throw salah("putusan tidak sah");
  return tanpaTabel(async () => {
    const [u] = await env.DB.batch([
      env.DB.prepare("UPDATE lowongan SET status = ?1, catatan_admin = ?2, diputus_pada = ?3, diputus_oleh = ?4 WHERE id = ?5 AND status = 'menunggu' AND (?6 IS NULL OR (kode_prov = ?6 AND akun_id <> ?4))").bind(aksi, catatan ?? null, kini(), akun.id, Number(id), prov),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'tinjau', 'lowongan', ?, ? WHERE changes() > 0")
        .bind(akun.id, akun.peran, String(id), JSON.stringify({ ringkas: "lowongan " + aksi })),
    ]);
    return { ubah: u.meta.changes };
  });
}

// Butir 14 (tanpa migrasi). Tutup oleh pemasang = batas dimundurkan ke kemarin (hilang dari daftar dan minat); hanya miliknya yang masih tayang.
// Turunkan oleh admin pusat = status 'tolak' dengan alasan, yang terlihat oleh pemasang.
export async function kerjaTutup(env, akun, id) {
  gerbangMasuk(akun);
  if (!RE_ID.test(String(id))) throw salah("lowongan tidak sah");
  return tanpaTabel(async () => {
    const [u] = await env.DB.batch([
      env.DB.prepare("UPDATE lowongan SET batas = date('now', '-1 day') WHERE id = ? AND akun_id = ? AND status = 'terbit' AND (batas IS NULL OR batas >= date('now'))").bind(Number(id), akun.id),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'cabut', 'lowongan', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, String(id), JSON.stringify({ ringkas: "tutup lowongan" })),
    ]);
    return { ubah: u.meta.changes };
  });
}
export async function kerjaTurunkan(env, akun, id, catatan) {
  gerbangAdm(akun);
  if (!RE_ID.test(String(id)) || !catatan) throw salah("putusan tidak sah");
  return tanpaTabel(async () => {
    const [u] = await env.DB.batch([
      env.DB.prepare("UPDATE lowongan SET status = 'tolak', catatan_admin = ?, diputus_pada = ?, diputus_oleh = ? WHERE id = ? AND status = 'terbit'").bind(catatan, kini(), akun.id, Number(id)),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'cabut', 'lowongan', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, String(id), JSON.stringify({ ringkas: "turunkan lowongan" })),
    ]);
    return { ubah: u.meta.changes };
  });
}
