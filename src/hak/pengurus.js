// src/hak/pengurus.js: pintu D1 jabatan bertanggal, komitmen, usul kursi, nonaktif dan berhenti (0087). Rute di src/pengurus.js.
import { gerbangAdm, gerbangMasuk, jejakAdm, salah, tanpaTabel, terjemah } from "./inti.js";

const adm = (a) => a?.peran === "admin" || a?.peran === "super";
const jalan = (fn) => tanpaTabel(async () => { try { return await fn(); } catch (e) { throw terjemah(e); } });
const baca = (env, sql, ...b) => jalan(async () => (await env.DB.prepare(sql).bind(...b).all()).results);
const HARI = "date('now', '+7 hours')";
const jejakBila = (env, akun, aksi, tabel, id, ringkas) => env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, ?, ?, ?, ? WHERE changes() > 0")
  .bind(akun.id, akun.peran, aksi, tabel, String(id), JSON.stringify({ ringkas }));

/* ---------- jabatan (butir 27, 28, 30) ---------- */
// Berlaku pada tanggal (bawaan hari ini WIB); kursi kosong ikut (nama null).
export async function jabatanBagan(env, akun) {
  gerbangMasuk(akun);
  return baca(env, `SELECT j.id, j.unit, j.jabatan, COALESCE(a.nama, j.nama) AS nama, j.mulai, j.selesai, j.urut, k.nomor AS sk_nomor, k.tanggal AS sk_tanggal
    FROM pengurus_jabatan j JOIN srt_keluar k ON k.id = j.sk_id AND k.status <> 'batal' LEFT JOIN akun a ON a.id = j.akun_id
    WHERE j.batal = 0 AND j.mulai <= ${HARI} AND (j.selesai IS NULL OR j.selesai >= ${HARI}) ORDER BY j.unit, j.urut, j.id LIMIT 2000`);
}
export async function jabatanDaftar(env, akun) {
  gerbangAdm(akun);
  return baca(env, `SELECT j.id, j.sk_id, j.unit, j.jabatan, j.akun_id, COALESCE(a.nama, j.nama) AS nama, j.mulai, j.selesai, j.urut, j.batal, j.komitmen_pada, k.nomor AS sk_nomor
    FROM pengurus_jabatan j LEFT JOIN srt_keluar k ON k.id = j.sk_id LEFT JOIN akun a ON a.id = j.akun_id ORDER BY j.unit, j.urut, j.mulai DESC, j.id LIMIT 5000`);
}
export async function jabatanSendiri(env, akun) {
  gerbangMasuk(akun);
  return baca(env, "SELECT id, unit, jabatan, mulai, selesai, komitmen_teks, komitmen_pada FROM pengurus_jabatan WHERE akun_id = ? AND batal = 0 ORDER BY mulai DESC, id LIMIT 100", akun.id);
}
export async function jabatanTambah(env, akun, skId, baris) {
  gerbangAdm(akun);
  return jalan(async () => {
    if (!(await env.DB.prepare("SELECT 1 AS x FROM srt_keluar WHERE id = ? AND jenis = 'sk' AND status IN ('bernomor','terkirim','dijawab')").bind(skId).first())) throw salah("sk_id");
    await env.DB.batch([
      ...baris.map((d) => env.DB.prepare("INSERT INTO pengurus_jabatan (sk_id, unit, jabatan, akun_id, nama, mulai, selesai, urut, oleh) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
        .bind(skId, d.unit, d.jabatan, d.akun_id ?? null, d.nama ?? null, d.mulai, d.selesai ?? null, d.urut ?? 0, akun.id)),
      jejakAdm(env, akun, "tambah", "pengurus_jabatan", skId, `${baris.length} jabatan menurut SK`),
    ]);
    return baris.length;
  });
}
export async function jabatanUbah(env, akun, id, d) {
  gerbangAdm(akun);
  const kol = ["selesai", "urut", "batal"].filter((k) => k in d);
  return jalan(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare(`UPDATE pengurus_jabatan SET ${kol.map((k) => k + " = ?").join(", ")} WHERE id = ?`).bind(...kol.map((k) => d[k]), id),
      jejakBila(env, akun, "ubah", "pengurus_jabatan", id, "kolom: " + kol.join(", ")),
    ]);
    return r.meta.changes > 0;
  });
}
/* ---------- komitmen (butir 29) ---------- */
export async function komitmenSetuju(env, akun, id, teks) {
  gerbangMasuk(akun);
  return jalan(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare("UPDATE pengurus_jabatan SET komitmen_teks = ?, komitmen_pada = unixepoch() WHERE id = ? AND akun_id = ? AND batal = 0 AND komitmen_pada IS NULL").bind(teks, id, akun.id),
      jejakBila(env, akun, "ubah", "pengurus_jabatan", id, "komitmen disetujui"),
    ]);
    return r.meta.changes > 0;
  });
}

/* ---------- usul kursi (butir 31) ---------- */
export async function usulKursiBuat(env, akun, d) {
  gerbangMasuk(akun);
  return jalan(async () => {
    const r = await env.DB.prepare("INSERT INTO usul_kursi (akun_id, jenis, unit, nama, alasan) VALUES (?, ?, ?, ?, ?)").bind(akun.id, d.jenis, d.unit ?? null, d.nama, d.alasan).run();
    await jejakAdm(env, akun, "tambah", "usul_kursi", r.meta.last_row_id, "usul " + d.jenis).run();
    return r.meta.last_row_id;
  });
}
const KOL_USUL = "u.id, u.jenis, u.unit, u.nama, u.alasan, u.status, u.putusan, u.diputus_pada, u.dibuat";
export async function usulKursiSaya(env, akun) {
  gerbangMasuk(akun);
  return baca(env, `SELECT ${KOL_USUL} FROM usul_kursi u WHERE u.akun_id = ? ORDER BY u.id DESC LIMIT 100`, akun.id);
}
export async function usulKursiSemua(env, akun) {
  gerbangAdm(akun);
  return baca(env, `SELECT ${KOL_USUL}, u.akun_id, a.nama AS pengusul FROM usul_kursi u JOIN akun a ON a.id = u.akun_id ORDER BY u.id DESC LIMIT 1000`);
}
const TERBUKA_USUL = "status IN ('diajukan','ditinjau')";
export async function usulKursiPutus(env, akun, id, status, putusan) {
  gerbangAdm(akun);
  return jalan(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare(`UPDATE usul_kursi SET status = ?, putusan = ?, diputus_oleh = ?, diputus_pada = unixepoch() WHERE id = ? AND akun_id <> ? AND ${TERBUKA_USUL}`).bind(status, putusan, akun.id, id, akun.id),
      jejakBila(env, akun, "tinjau", "usul_kursi", id, status),
    ]);
    return r.meta.changes > 0;
  });
}
export async function usulKursiTarik(env, akun, id) {
  gerbangMasuk(akun);
  return jalan(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare(`UPDATE usul_kursi SET status = 'ditarik' WHERE id = ? AND akun_id = ? AND ${TERBUKA_USUL}`).bind(id, akun.id),
      jejakBila(env, akun, "ubah", "usul_kursi", id, "ditarik"),
    ]);
    return r.meta.changes > 0;
  });
}

/* ---------- nonaktif, keberatan, berhenti (butir 26) ---------- */
// Baris anggota milik akun: tautan di basis anggota atau KTA-nya.
const MILIK = "anggota_id IN (SELECT id FROM anggota_basis WHERE akun_id = ?1 UNION SELECT anggota_id FROM kta WHERE akun_id = ?1)";
const KOL_PUTUS = "id, anggota_id, jenis, asal, alasan, batas_keberatan, keberatan, keberatan_pada, status, putusan, diputus_pada, dibuat";
export async function putusanSemua(env, akun) {
  gerbangAdm(akun);
  return baca(env, `SELECT ${KOL_PUTUS.split(", ").map((k) => "p." + k).join(", ")}, b.nama FROM anggota_putusan p LEFT JOIN anggota_basis b ON b.id = p.anggota_id ORDER BY p.id DESC LIMIT 2000`);
}
export async function putusanSaya(env, akun) {
  gerbangMasuk(akun);
  return baca(env, `SELECT ${KOL_PUTUS} FROM anggota_putusan WHERE ${MILIK} ORDER BY id DESC LIMIT 50`, akun.id);
}
/** Akun ini terkait dengan satu baris anggota? Syarat yang sama dengan berhentiAjukan. */
export async function terkaitAnggota(env, akun) {
  gerbangMasuk(akun);
  return (await baca(env, "SELECT 1 ada FROM anggota_basis WHERE akun_id = ?1 OR id IN (SELECT anggota_id FROM kta WHERE akun_id = ?1) LIMIT 1", akun.id)).length > 0;
}
// false = anggota tidak ada. Sudah ada keputusan terbuka = 409 (indeks unik).
export async function putusanBuat(env, akun, d) {
  gerbangAdm(akun);
  return jalan(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare("INSERT INTO anggota_putusan (anggota_id, jenis, asal, alasan, batas_keberatan, dibuat_oleh) SELECT id, ?, 'admin', ?, ?, ? FROM anggota_basis WHERE id = ?")
        .bind(d.jenis, d.alasan, d.batas_keberatan, akun.id, d.anggota_id),
      jejakBila(env, akun, "tambah", "anggota_putusan", d.anggota_id, d.jenis),
    ]);
    return r.meta.changes ? r.meta.last_row_id : false;
  });
}
export async function berhentiAjukan(env, akun, alasan) {
  gerbangMasuk(akun);
  return jalan(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare("INSERT INTO anggota_putusan (anggota_id, jenis, asal, alasan, dibuat_oleh) SELECT id, 'berhenti', 'anggota', ?2, ?1 FROM anggota_basis WHERE akun_id = ?1 OR id IN (SELECT anggota_id FROM kta WHERE akun_id = ?1) ORDER BY akun_id = ?1 DESC LIMIT 1").bind(akun.id, alasan),
      jejakBila(env, akun, "tambah", "anggota_putusan", "sendiri", "pengajuan berhenti"),
    ]);
    return r.meta.changes ? r.meta.last_row_id : false;
  });
}
export async function keberatanAjukan(env, akun, id, teks) {
  gerbangMasuk(akun);
  return jalan(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare(`UPDATE anggota_putusan SET keberatan = ?2, keberatan_pada = unixepoch(), status = 'keberatan'
        WHERE id = ?3 AND ${MILIK} AND asal = 'admin' AND status = 'diberitahukan' AND batas_keberatan >= ${HARI}`).bind(akun.id, teks, id),
      jejakBila(env, akun, "ubah", "anggota_putusan", id, "keberatan"),
    ]);
    return r.meta.changes > 0;
  });
}
// Menetapkan hanya sesudah keberatan masuk, batasnya lewat, atau permintaan anggota sendiri. Tidak memutus perkara sendiri.
export async function putusanPutus(env, akun, id, status, putusan) {
  gerbangAdm(akun);
  return jalan(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare(`UPDATE anggota_putusan SET status = ?2, putusan = ?3, diputus_oleh = ?1, diputus_pada = unixepoch()
        WHERE id = ?4 AND status IN ('diberitahukan','keberatan') AND NOT (${MILIK})
          AND (?2 = 'dibatalkan' OR asal = 'anggota' OR status = 'keberatan' OR batas_keberatan < ${HARI})`).bind(akun.id, status, putusan, id),
      jejakBila(env, akun, "tinjau", "anggota_putusan", id, status),
      env.DB.prepare("UPDATE anggota_basis SET status = 'nonaktif', diubah = unixepoch() WHERE ?2 = 'ditetapkan' AND changes() > 0 AND id = (SELECT anggota_id FROM anggota_putusan WHERE id = ?1)").bind(id, status),
    ]);
    return r.meta.changes > 0;
  });
}
