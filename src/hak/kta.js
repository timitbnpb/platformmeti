// src/hak/kta.js: fungsi domain kta di balik pintu D1 hak.js. Dipecah dari hak.js (butir 41) tanpa mengubah perilaku; modul lain hanya mengimpor ../hak.js.
import { ADM_HAK, baca, gerbangAdm, gerbangMasuk, ip16, salah, tanpaTabel, terjemah } from "./inti.js";

/* ========================= KTA virtual 0017 ========================= */
// Hasil null = migrasi 0017 belum diterapkan (rute membalas 503). Satu baris per anggota; jejak ikut satu batch dengan tulisnya.
export const JENIS_KTA = ["individu", "utama", "biasa", "luar biasa", "kehormatan"];
const KODE_KTA = { individu: "IND", utama: "UTM", biasa: "BSA", "luar biasa": "LBS", kehormatan: "KHR" };
// Kartu aktif yang lewat tanggal = kedaluwarsa; kolom status di tabel tidak pernah diubah sendiri.
export const STATUS_EF = "CASE WHEN status = 'aktif' AND berlaku_sampai IS NOT NULL AND berlaku_sampai < date('now') THEN 'kedaluwarsa' ELSE status END";
const KOLOM_KTA = "id, akun_id, anggota_id, nomor_kta, tahun_masuk, jenis, nama_cetak, instansi, berlaku_sampai, status, foto_kunci, bukti_kunci, nonce, dibuat, diubah, " + STATUS_EF + " AS status_ef";
const RE_TGL_KTA = /^\d{4}-\d{2}-\d{2}$/;
export const tglSah = (s) => RE_TGL_KTA.test(String(s)) && new Date(s + "T00:00:00Z").toISOString().slice(0, 10) === s;
const jejakKta = (env, akun, aksi, barisId, ringkas, ip) =>
  env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke, ip_hash) VALUES (?, ?, ?, 'kta', ?, ?, ?)")
    .bind(akun.id, akun.peran, aksi, barisId, JSON.stringify({ ringkas: String(ringkas).slice(0, 300) }), ip16(ip));
// Nomor METI-<tahun masuk>-<jenis>-<urut 5 digit>: urut = maksimum tahun itu + 1, dihitung di dalam UPDATE (UNIQUE menjaga balapan).
const SQL_NOMOR = "UPDATE kta SET nomor_kta = 'METI-' || tahun_masuk || '-' || ? || '-' || printf('%05d', (SELECT COALESCE(MAX(CAST(substr(k2.nomor_kta, -5) AS INTEGER)), 0) + 1 FROM kta k2 WHERE substr(k2.nomor_kta, 6, 4) = CAST(kta.tahun_masuk AS TEXT))) " +
  "WHERE id = ? AND nomor_kta IS NULL AND tahun_masuk IS NOT NULL";

// KTA milik akun sendiri (termasuk klaim tertunda); false bila belum ada, null bila migrasi 0017 belum diterapkan (juga untuk ktaBaca dan ktaPublik).
export async function ktaSaya(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT ${KOLOM_KTA} FROM kta WHERE akun_id = ?`).bind(akun.id).first()) ?? false);
}
// Satu KTA menurut id: admin bebas, akun lain hanya miliknya.
export async function ktaBaca(env, akun, id) {
  gerbangMasuk(akun);
  const adm = ADM_HAK.includes(akun.peran);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT ${KOLOM_KTA} FROM kta WHERE id = ?${adm ? "" : " AND akun_id = ?"}`).bind(...(adm ? [id] : [id, akun.id])).first()) ?? false);
}
// Log penyuntingan anggota untuk pencarian klaim (nama saja yang keluar ke klien; penyaringan di rute).
export async function ktaAnggotaLog(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => (await env.DB.prepare("SELECT id, anggota_id, aksi, data FROM anggota_ubah ORDER BY id LIMIT 5000").all()).results, true);
}
// Klaim keanggotaan: baris 'tertunda' milik akun. UNIQUE (akun, anggota) -> 409.
export async function ktaAjukan(env, akun, { anggotaId, nama, instansi = null, jenis, nonce, ipHash = null }) {
  gerbangMasuk(akun);
  if (!JENIS_KTA.includes(jenis)) throw salah("jenis tidak sah");
  return tanpaTabel(async () => {
    try {
      const [u] = await env.DB.batch([
        env.DB.prepare("INSERT INTO kta (akun_id, anggota_id, jenis, nama_cetak, instansi, status, nonce) VALUES (?, ?, ?, ?, ?, 'tertunda', ?)").bind(akun.id, anggotaId, jenis, nama, instansi, nonce),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke, ip_hash) VALUES (?, ?, 'tambah', 'kta', CAST(last_insert_rowid() AS TEXT), ?, ?)")
          .bind(akun.id, akun.peran, JSON.stringify({ ringkas: "klaim keanggotaan " + anggotaId }), ip16(ipHash)),
      ]);
      return { id: u.meta.last_row_id };
    } catch (e) { throw terjemah(e); }
  });
}
// Foto atau bukti milik akun sendiri (kolom dari daftar tetap). null bila tak ada KTA yang boleh diubah.
export async function ktaSetBerkas(env, akun, kolom, kunci) {
  gerbangMasuk(akun);
  if (!["foto_kunci", "bukti_kunci"].includes(kolom)) throw salah("kolom tidak sah");
  return tanpaTabel(async () => {
    const r = await env.DB.prepare(`UPDATE kta SET ${kolom} = ?, diubah = unixepoch() WHERE akun_id = ? AND status <> 'dicabut' RETURNING id`).bind(kunci, akun.id).first();
    if (r) await jejakKta(env, akun, "ubah", String(r.id), kolom === "foto_kunci" ? "foto KTA" : "bukti klaim KTA").run();
    return r?.id ?? null;
  });
}
// Verifikasi publik: hanya kolom yang boleh tampil + nonce (untuk pencocokan token; rute tidak meneruskannya). Klaim tertunda = tak ada.
export async function ktaPublik(env, id) {
  return tanpaTabel(async () => (await env.DB.prepare(
    `SELECT id, nama_cetak, jenis, berlaku_sampai, nonce, ${STATUS_EF} AS status_ef FROM kta WHERE id = ? AND status <> 'tertunda'`)
    .bind(id).first()) ?? false);
}

/* --- admin --- */
const BATAS_KTA = 20000;
// Semua baris KTA + nama/surel akun terkait. csv=true mencatat jejak 'kirim' (ekspor berisi data pribadi).
export async function ktaDaftar(env, akun, { csv = false } = {}) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const r = await env.DB.prepare(`SELECT k.id, k.akun_id, k.anggota_id, k.nomor_kta, k.tahun_masuk, k.jenis, k.nama_cetak, k.instansi, k.berlaku_sampai, k.status, k.foto_kunci IS NOT NULL AS ada_foto, k.bukti_kunci IS NOT NULL AS ada_bukti, k.dibuat, k.diubah,
      CASE WHEN k.status = 'aktif' AND k.berlaku_sampai IS NOT NULL AND k.berlaku_sampai < date('now') THEN 'kedaluwarsa' ELSE k.status END AS status_ef, a.nama AS akun_nama, a.surel AS akun_surel
      FROM kta k LEFT JOIN akun a ON a.id = k.akun_id ORDER BY k.id LIMIT ?`).bind(BATAS_KTA).all();
    if (csv) await jejakKta(env, akun, "kirim", "csv", "unduh csv kta, " + r.results.length + " baris").run();
    return r.results;
  });
}
// Terbitkan (baru, atau terbitkan ulang yang dicabut/tertunda) untuk satu anggota. akunSurel opsional: kaitkan ke akun aktif itu.
export async function ktaTerbit(env, akun, d) {
  gerbangAdm(akun);
  if (!JENIS_KTA.includes(d.jenis)) throw salah("jenis tidak sah");
  if (!tglSah(d.berlaku_sampai)) throw salah("tanggal tidak sah");
  return tanpaTabel(async () => {
    let akunId = null;
    if (d.akunSurel) {
      akunId = (await env.DB.prepare("SELECT id FROM akun WHERE surel = ? AND status = 'aktif'").bind(String(d.akunSurel).trim().toLowerCase()).first())?.id;
      if (!akunId) throw salah("akun tidak ditemukan");
    }
    const tahun = d.tahun_masuk ?? new Date().getUTCFullYear();
    try {
      const [, , , baca] = await env.DB.batch([
        env.DB.prepare("INSERT INTO kta (akun_id, anggota_id, jenis, nama_cetak, instansi, berlaku_sampai, status, tahun_masuk, nonce) VALUES (?1, ?2, ?3, ?4, ?5, ?6, 'aktif', ?7, ?8) " +
          "ON CONFLICT (anggota_id) DO UPDATE SET akun_id = COALESCE(excluded.akun_id, kta.akun_id), jenis = excluded.jenis, nama_cetak = excluded.nama_cetak, instansi = excluded.instansi, " +
          "berlaku_sampai = excluded.berlaku_sampai, status = 'aktif', tahun_masuk = COALESCE(kta.tahun_masuk, excluded.tahun_masuk), diubah = unixepoch()")
          .bind(akunId, d.anggotaId, d.jenis, d.nama, d.instansi ?? null, d.berlaku_sampai, tahun, d.nonce),
        env.DB.prepare(SQL_NOMOR.replace("WHERE id = ?", "WHERE anggota_id = ?")).bind(KODE_KTA[d.jenis], d.anggotaId),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke, ip_hash) SELECT ?, ?, 'tambah', 'kta', CAST(id AS TEXT), ?, ? FROM kta WHERE anggota_id = ?")
          .bind(akun.id, akun.peran, JSON.stringify({ ringkas: "terbit " + d.jenis + " sampai " + d.berlaku_sampai }), ip16(d.ipHash), d.anggotaId),
        env.DB.prepare("SELECT id, nomor_kta, akun_id FROM kta WHERE anggota_id = ?").bind(d.anggotaId),
      ]);
      return baca.results[0];
    } catch (e) { throw terjemah(e); }
  });
}
// aksi: setujui (klaim tertunda -> aktif, d: jenis, berlaku_sampai, nama?, instansi?), tolak (hapus klaim tertunda),
// perpanjang (d: berlaku_sampai), cabut. { ok } false bila baris tak ada atau keadaannya tak cocok.
export async function ktaAksi(env, akun, id, aksi, d = {}, ipHash = null) {
  gerbangAdm(akun);
  if (!["setujui", "tolak", "perpanjang", "cabut"].includes(aksi)) throw salah("aksi tidak dikenal");
  if (["setujui", "perpanjang"].includes(aksi) && !tglSah(d.berlaku_sampai)) throw salah("tanggal tidak sah");
  if (aksi === "setujui" && !JENIS_KTA.includes(d.jenis)) throw salah("jenis tidak sah");
  const bid = String(id);
  return tanpaTabel(async () => {
    try {
      if (aksi === "tolak") {
        const [h] = await env.DB.batch([
          env.DB.prepare("DELETE FROM kta WHERE id = ? AND status = 'tertunda' AND nomor_kta IS NULL").bind(id),
          env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke, ip_hash) SELECT ?, ?, 'hapus', 'kta', ?, ?, ? WHERE changes() > 0")
            .bind(akun.id, akun.peran, bid, JSON.stringify({ ringkas: "klaim ditolak" }), ip16(ipHash)),
        ]);
        return { ok: h.meta.changes > 0 };
      }
      const p = {
        setujui: ["UPDATE kta SET status = 'aktif', jenis = ?, berlaku_sampai = ?, nama_cetak = COALESCE(?, nama_cetak), instansi = COALESCE(?, instansi), tahun_masuk = COALESCE(tahun_masuk, ?), diubah = unixepoch() WHERE id = ? AND status = 'tertunda'",
          [d.jenis, d.berlaku_sampai, d.nama ?? null, d.instansi ?? null, new Date().getUTCFullYear(), id], "tambah", "klaim disetujui sebagai " + d.jenis],
        perpanjang: ["UPDATE kta SET berlaku_sampai = ?, diubah = unixepoch() WHERE id = ? AND status IN ('aktif','kedaluwarsa')", [d.berlaku_sampai, id], "ubah", "perpanjang sampai " + d.berlaku_sampai],
        cabut: ["UPDATE kta SET status = 'dicabut', diubah = unixepoch() WHERE id = ? AND status <> 'dicabut'", [id], "cabut", "kta dicabut"],
      }[aksi];
      const s = [
        env.DB.prepare(p[0]).bind(...p[1]),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke, ip_hash) SELECT ?, ?, ?, 'kta', ?, ?, ? WHERE changes() > 0")
          .bind(akun.id, akun.peran, p[2], bid, JSON.stringify({ ringkas: p[3] }), ip16(ipHash)),
      ];
      if (aksi === "setujui") s.push(env.DB.prepare(SQL_NOMOR).bind(KODE_KTA[d.jenis], id));
      const [h] = await env.DB.batch(s);
      return { ok: h.meta.changes > 0 };
    } catch (e) { throw terjemah(e); }
  });
}
// Masa berlaku massal (opsional satu jenis): hanya menaikkan tanggal, tidak pernah memendekkan; yang sudah lewat ikut hanya bila lewat = true.
// pratinjau = hitung saja: { diubah, lewat } (lewat = kartu kedaluwarsa yang akan ikut atau dilewati). Satu jejak berisi jumlah kartu.
export async function ktaMasa(env, akun, { berlaku_sampai, jenis = null, lewat = false, pratinjau = false, ipHash = null }) {
  gerbangAdm(akun);
  if (!tglSah(berlaku_sampai)) throw salah("tanggal tidak sah");
  if (jenis !== null && !JENIS_KTA.includes(jenis)) throw salah("jenis tidak sah");
  const NAIK = "status IN ('aktif','kedaluwarsa') AND berlaku_sampai < ?1 AND (?2 IS NULL OR jenis = ?2)", LEWAT = "(status = 'kedaluwarsa' OR berlaku_sampai < date('now'))";
  return tanpaTabel(async () => {
    if (pratinjau) {
      const r = await env.DB.prepare(`SELECT COUNT(*) AS n, COALESCE(SUM(${LEWAT}), 0) AS lewat FROM kta WHERE ${NAIK}`).bind(berlaku_sampai, jenis).first();
      return { diubah: lewat ? r.n : r.n - r.lewat, lewat: r.lewat };
    }
    const [h] = await env.DB.batch([
      env.DB.prepare(`UPDATE kta SET berlaku_sampai = ?1, status = 'aktif', diubah = unixepoch() WHERE ${NAIK} AND (?3 = 1 OR NOT ${LEWAT})`).bind(berlaku_sampai, jenis, lewat ? 1 : 0),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke, ip_hash) VALUES (?, ?, 'ubah', 'kta', 'massal', json_object('ringkas', 'masa berlaku massal sampai ' || ? || ', ' || changes() || ' kartu'), ?)")
        .bind(akun.id, akun.peran, berlaku_sampai, ip16(ipHash)),
    ]);
    return { diubah: h.meta.changes };
  });
}
