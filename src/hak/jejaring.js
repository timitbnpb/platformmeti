// src/hak/jejaring.js: fungsi domain jejaring di balik pintu D1 hak.js. Dipecah dari hak.js (butir 41) tanpa mengubah perilaku; modul lain hanya mengimpor ../hak.js.
import { UNIT_KODE } from "../../public/inti/unit.js";
import { ADM_HAK, RE_ID, gDaftar, gerbangAdm, salah, tanpaTabel, terjemah } from "./inti.js";
import { jejakOrg } from "./klaim.js";

/* ===================== Jejaring (0040_jejaring.sql, F65-210..212): minat lowongan, mentor, forum per bidang ===================== */
export const BIDANG_METI = ["organisasi", "advokasi", "sdm", "pendanaan", "umkm", "esg", "komunikasi", "internasional", "data"];
const HALAMAN_FORUM = 20;

// ---- minat lowongan (F65-212, C-03): tanpa CV. Trigger kerja_minat_sah menolak lowongan tutup dan lowongan milik sendiri.
// Hasil: { id } | { ganda: true } | { tutup: true }; null = tabel belum ada.
export async function kerjaMinatKirim(env, akun, lowonganId, pesan = null) {
  gDaftar(akun, "kerja_minat");
  if (!RE_ID.test(String(lowonganId))) throw salah("lowongan tidak sah");
  return tanpaTabel(async () => {
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("INSERT INTO kerja_minat (lowongan_id, akun_id, pesan) VALUES (?, ?, ?)").bind(Number(lowonganId), akun.id, pesan ?? null),
        jejakOrg(env, akun, "kerja_minat", "minat lowongan " + lowonganId),
      ]);
      return { id: r.meta.last_row_id };
    } catch (e) {
      const m = String(e?.message) + String(e?.cause?.message);
      if (/UNIQUE/i.test(m)) return { ganda: true };
      if (/tidak boleh|FOREIGN/i.test(m)) return { tutup: true };
      throw terjemah(e);
    }
  });
}
// Menarik minat = baris dihapus. Hanya milik sendiri (akun dari sesi).
export async function kerjaMinatTarik(env, akun, lowonganId) {
  gDaftar(akun, "kerja_minat", "ubah");
  if (!RE_ID.test(String(lowonganId))) throw salah("lowongan tidak sah");
  return tanpaTabel(async () => {
    const [u] = await env.DB.batch([
      env.DB.prepare("DELETE FROM kerja_minat WHERE lowongan_id = ? AND akun_id = ?").bind(Number(lowonganId), akun.id),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'hapus', 'kerja_minat', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, String(lowonganId), JSON.stringify({ ringkas: "tarik minat lowongan" })),
    ]);
    return { ubah: u.meta.changes };
  });
}
// Lowongan yang saya minati (id saja) dan jumlah peminat pada lowongan yang saya pasang. Minat pada lowongan tutup tidak keluar.
export async function kerjaMinatSaya(env, akun) {
  gDaftar(akun, "kerja_minat", "baca");
  return tanpaTabel(async () => {
    const buka = "l.status = 'terbit' AND (l.batas IS NULL OR l.batas >= date('now'))";
    const [m, p] = await env.DB.batch([
      env.DB.prepare(`SELECT m.lowongan_id FROM kerja_minat m JOIN lowongan l ON l.id = m.lowongan_id WHERE m.akun_id = ? AND ${buka}`).bind(akun.id),
      env.DB.prepare(`SELECT m.lowongan_id, COUNT(*) AS n FROM kerja_minat m JOIN lowongan l ON l.id = m.lowongan_id WHERE l.akun_id = ? AND ${buka} GROUP BY m.lowongan_id`).bind(akun.id),
    ]);
    return { minat: m.results.map((r) => r.lowongan_id), peminat: Object.fromEntries(p.results.map((r) => [r.lowongan_id, r.n])) };
  });
}
// Peminat satu lowongan: hanya pemasang lowongan itu, admin, dan super. Hanya nama dan pesan. undefined = bukan miliknya atau lowongan tutup (rute membalas 404 seragam).
export async function kerjaPeminat(env, akun, lowonganId) {
  gDaftar(akun, "kerja_minat", "baca");
  if (!RE_ID.test(String(lowonganId))) return undefined;
  return tanpaTabel(async () => {
    const l = await env.DB.prepare("SELECT akun_id FROM lowongan WHERE id = ? AND status = 'terbit' AND (batas IS NULL OR batas >= date('now'))").bind(Number(lowonganId)).first();
    if (!l || (l.akun_id !== akun.id && !ADM_HAK.includes(akun.peran))) return undefined;
    return (await env.DB.prepare("SELECT a.nama, m.pesan, m.dibuat FROM kerja_minat m JOIN akun a ON a.id = m.akun_id WHERE m.lowongan_id = ? ORDER BY m.id DESC LIMIT 200").bind(Number(lowonganId)).all()).results;
  });
}

// ---- mentor (F65-211, C-04): daftar dan permintaan lewat kirimanBuat('mentor' | 'minta'). Di sini hanya yang tampil ke orang lain.
export async function mentorDaftar(env, akun) {
  gDaftar(akun, "mentor", "baca");
  return tanpaTabel(async () => (await env.DB.prepare("SELECT m.id, m.bidang, m.uraian, a.nama, (m.akun_id = ?) AS saya FROM mentor m JOIN akun a ON a.id = m.akun_id WHERE m.status = 'disetujui' AND a.status = 'aktif' ORDER BY m.bidang, a.nama LIMIT 300").bind(akun.id).all()).results);
}
// Permintaan yang ditujukan kepada saya sebagai mentor: hanya yang SUDAH disetujui admin; nama peminta dan pesan saja.
export async function mentorPermintaan(env, akun) {
  gDaftar(akun, "mentor_minta", "baca");
  return tanpaTabel(async () => (await env.DB.prepare("SELECT q.id, a.nama, q.pesan, q.diputus_pada FROM mentor_minta q JOIN mentor m ON m.id = q.mentor_id JOIN akun a ON a.id = q.akun_id WHERE m.akun_id = ? AND m.status = 'disetujui' AND q.status = 'disetujui' ORDER BY q.id DESC LIMIT 100").bind(akun.id).all()).results);
}

// ---- forum per bidang (F65-210, C-04). Teks polos; yang disembunyikan tidak keluar ke non-admin sama sekali.
const gForum = (akun, aksi = "tambah") => gDaftar(akun, "forum", aksi);
const bidangSah = (b) => { if (!UNIT_KODE.includes(b)) throw salah("bidang tidak sah"); return b; };
export async function forumDaftar(env, akun, bidang, hal = 1) {
  gForum(akun, "baca"); bidangSah(bidang);
  const h = Math.min(Math.max(Number(hal) || 1, 1), 10000), adm = ADM_HAK.includes(akun.peran) ? 1 : 0;
  return tanpaTabel(async () => {
    const [b, c] = await env.DB.batch([
      env.DB.prepare(`SELECT u.id, u.judul, u.dibuat, u.tersembunyi, a.nama, (SELECT COUNT(*) FROM forum_balasan r WHERE r.utas_id = u.id AND (r.tersembunyi = 0 OR ? = 1)) AS balasan
        FROM forum_utas u JOIN akun a ON a.id = u.akun_id WHERE u.bidang = ? AND (u.tersembunyi = 0 OR ? = 1) ORDER BY u.id DESC LIMIT ? OFFSET ?`).bind(adm, bidang, adm, HALAMAN_FORUM, (h - 1) * HALAMAN_FORUM),
      env.DB.prepare("SELECT COUNT(*) AS n FROM forum_utas WHERE bidang = ? AND (tersembunyi = 0 OR ? = 1)").bind(bidang, adm),
    ]);
    return { baris: b.results, total: c.results[0].n, per: HALAMAN_FORUM };
  });
}
// Satu utas dan balasannya. undefined = tidak ada atau disembunyikan bagi non-admin.
export async function forumUtas(env, akun, id) {
  gForum(akun, "baca");
  if (!RE_ID.test(String(id))) return undefined;
  const adm = ADM_HAK.includes(akun.peran) ? 1 : 0;
  return tanpaTabel(async () => {
    const [u, r] = await env.DB.batch([
      env.DB.prepare("SELECT u.id, u.bidang, u.judul, u.isi, u.dibuat, u.tersembunyi, u.alasan, a.nama FROM forum_utas u JOIN akun a ON a.id = u.akun_id WHERE u.id = ? AND (u.tersembunyi = 0 OR ? = 1)").bind(Number(id), adm),
      env.DB.prepare("SELECT r.id, r.isi, r.dibuat, r.tersembunyi, r.alasan, a.nama FROM forum_balasan r JOIN akun a ON a.id = r.akun_id WHERE r.utas_id = ? AND (r.tersembunyi = 0 OR ? = 1) ORDER BY r.id LIMIT 500").bind(Number(id), adm),
    ]);
    return u.results[0] ? { ...u.results[0], balasan: r.results } : undefined;
  });
}
export async function forumUtasBaru(env, akun, bidang, judul, isi) {
  gForum(akun); bidangSah(bidang);
  return tanpaTabel(async () => {
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("INSERT INTO forum_utas (bidang, akun_id, judul, isi) VALUES (?, ?, ?, ?)").bind(bidang, akun.id, judul, isi),
        jejakOrg(env, akun, "forum_utas", "utas forum " + bidang),
      ]);
      return { id: r.meta.last_row_id };
    } catch (e) {
      // 0083 belum jalan: forum unit baru belum aktif, bukan galat masukan
      if (/CHECK constraint failed: bidang/.test(String(e?.message) + String(e?.cause?.message))) return null;
      throw terjemah(e);
    }
  });
}
// Hasil { id } | { tutup: true } (utas tidak ada atau disembunyikan).
export async function forumBalas(env, akun, utasId, isi) {
  gForum(akun);
  if (!RE_ID.test(String(utasId))) throw salah("utas tidak sah");
  return tanpaTabel(async () => {
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("INSERT INTO forum_balasan (utas_id, akun_id, isi) VALUES (?, ?, ?)").bind(Number(utasId), akun.id, isi),
        jejakOrg(env, akun, "forum_balasan", "balasan forum " + utasId),
      ]);
      return { id: r.meta.last_row_id };
    } catch (e) {
      if (/tidak boleh|FOREIGN/i.test(String(e?.message) + String(e?.cause?.message))) return { tutup: true };
      throw terjemah(e);
    }
  });
}
// Satu laporan per akun per sasaran; laporan ulang diabaikan. Sasaran yang tidak ada atau sudah disembunyikan = { ada: false }.
export async function forumLapor(env, akun, jenis, id, alasan) {
  gForum(akun);
  if (!["utas", "balasan"].includes(jenis) || !RE_ID.test(String(id))) throw salah("laporan tidak sah");
  const tabel = jenis === "utas" ? "forum_utas" : "forum_balasan";
  return tanpaTabel(async () => {
    if (!(await env.DB.prepare(`SELECT 1 AS x FROM ${tabel} WHERE id = ? AND tersembunyi = 0`).bind(Number(id)).first())) return { ada: false };
    try {
      await env.DB.batch([
        env.DB.prepare("INSERT OR IGNORE INTO forum_lapor (jenis, sasaran_id, akun_id, alasan) VALUES (?, ?, ?, ?)").bind(jenis, Number(id), akun.id, alasan),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'kirim', 'forum_lapor', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, `${jenis}:${id}`, JSON.stringify({ ringkas: "lapor forum " + jenis })),
      ]);
      return { ada: true };
    } catch (e) { throw terjemah(e); }
  });
}
// Antrean laporan untuk admin: sasaran yang masih tampil, jumlah pelapor, alasan terbaru, cuplikan isi.
export async function forumLaporan(env, akun, hal = 1) {
  gerbangAdm(akun);
  const h = Math.min(Math.max(Number(hal) || 1, 1), 10000);
  // Urut jumlah laporan dulu lalu yang terbaru, berpaginasi: banjir laporan atas sasaran lain tidak bisa mendorong sasaran yang banyak dilaporkan keluar dari daftar.
  const masihTampil = "CASE l.jenis WHEN 'utas' THEN (SELECT tersembunyi FROM forum_utas WHERE id = l.sasaran_id) ELSE (SELECT tersembunyi FROM forum_balasan WHERE id = l.sasaran_id) END = 0";
  return tanpaTabel(async () => {
    const [b, c] = await env.DB.batch([
      env.DB.prepare(`SELECT l.jenis, l.sasaran_id AS id, COUNT(*) AS n, MAX(l.dibuat) AS terakhir,
      (SELECT x.alasan FROM forum_lapor x WHERE x.jenis = l.jenis AND x.sasaran_id = l.sasaran_id ORDER BY x.dibuat DESC, x.akun_id DESC LIMIT 1) AS alasan,
      CASE l.jenis WHEN 'utas' THEN (SELECT substr(judul || ': ' || isi, 1, 300) FROM forum_utas WHERE id = l.sasaran_id) ELSE (SELECT substr(isi, 1, 300) FROM forum_balasan WHERE id = l.sasaran_id) END AS cuplikan,
      CASE l.jenis WHEN 'utas' THEN l.sasaran_id ELSE (SELECT utas_id FROM forum_balasan WHERE id = l.sasaran_id) END AS utas_id
    FROM forum_lapor l WHERE ${masihTampil}
    GROUP BY l.jenis, l.sasaran_id ORDER BY n DESC, terakhir DESC LIMIT ? OFFSET ?`).bind(HALAMAN_FORUM, (h - 1) * HALAMAN_FORUM),
      env.DB.prepare(`SELECT COUNT(*) AS n FROM (SELECT 1 FROM forum_lapor l WHERE ${masihTampil} GROUP BY l.jenis, l.sasaran_id)`),
    ]);
    return { baris: b.results, total: c.results[0].n, per: HALAMAN_FORUM };
  });
}
// Admin menyembunyikan (alasan wajib) atau menampilkan lagi. Jejak hanya bila baris berubah.
export async function forumSembunyi(env, akun, jenis, id, sembunyi, alasan = null) {
  gerbangAdm(akun);
  if (!["utas", "balasan"].includes(jenis) || !RE_ID.test(String(id)) || typeof sembunyi !== "boolean") throw salah("sasaran tidak sah");
  if (sembunyi && (typeof alasan !== "string" || alasan.trim().length < 3 || alasan.length > 500)) throw salah("alasan wajib");
  const tabel = jenis === "utas" ? "forum_utas" : "forum_balasan";
  return tanpaTabel(async () => {
    const [u] = await env.DB.batch([
      env.DB.prepare(`UPDATE ${tabel} SET tersembunyi = ?, alasan = ? WHERE id = ? AND tersembunyi = ?`).bind(sembunyi ? 1 : 0, sembunyi ? alasan.trim() : null, Number(id), sembunyi ? 0 : 1),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'tinjau', ?, ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, tabel, String(id), JSON.stringify({ ringkas: (sembunyi ? "sembunyikan " : "tampilkan lagi ") + jenis + (sembunyi ? ": " + alasan.trim().slice(0, 200) : "") })),
    ]);
    return { ubah: u.meta.changes };
  });
}
