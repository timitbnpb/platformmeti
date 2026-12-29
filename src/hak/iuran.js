// src/hak/iuran.js: fungsi domain iuran di balik pintu D1 hak.js. Dipecah dari hak.js (butir 41) tanpa mengubah perilaku; modul lain hanya mengimpor ../hak.js.
import { ADM_HAK, gDaftar, gerbangAdm, salah, sistem, tanpaTabel, terjemah } from "./inti.js";
import { basisAda } from "./anggota_basis.js";

/* ===================== F65-301: perpanjangan iuran mandiri (0043_ringkas_iuran.sql) ===================== */
// gross SELALU dihitung rute dari tarif tahunan kategori (public/data/keanggotaan.json) untuk jenis KTA yang dibaca DI SINI dari D1; tidak pernah dari badan permintaan.
// Jenis KTA -> kode kategori tarif. Hanya dua yang punya padanan tunggal; 'biasa' (perusahaan, organisasi, koperasi) terbagi tiga kategori tarif,
// 'luar biasa' dan 'kehormatan' tidak punya tarif, jadi ketiganya tidak bisa memperpanjang sendiri.
export const JENIS_IURAN = { individu: "individu", utama: "utama" };
const KOLOM_IURAN = "id, jalur, jenis, gross, status, berlaku_sampai, alasan, dibuat, diputus_pada";
/* ---------- aturan bersama iuran, tagihan, dan kas ----------
   Satu pembayaran = satu tahun iuran = KTA bertambah satu tahun, lewat jalur mana pun. Tahun iurannya: tagihan terbuka paling awal mulai tahun berjalan;
   tanpa tagihan, tahun mulai masa berlaku yang baru. Tagihan tahun lampau tidak ikut tertutup. */
export const PANJANG_SQL = "date(max(coalesce(berlaku_sampai, date('now')), date('now')), '+1 year')";
export const TAHUN_INI_SQL = "CAST(strftime('%Y', 'now', '+7 hours') AS INTEGER)";
const tahunMulai = (sampai) => `CAST(strftime('%Y', ${sampai}, '-1 year', '+1 day') AS INTEGER)`;
const tagihanBerikut = (kolom, anggota) => `(SELECT t.${kolom} FROM iuran_tagihan t WHERE t.anggota_id = ${anggota} AND t.status IN ('terbuka','menunggu') AND t.tahun >= ${TAHUN_INI_SQL} ORDER BY t.tahun LIMIT 1)`;
// id pembayaran iuran_bayar yang sudah mencakup tahun tagihan t tanpa menutup tagihan mana pun; NULL = belum ada. Dinilai SAAT tagihan dilunasi dan disimpan di bayar_id
// (0 = dilunasi admin, uangnya berdiri sendiri), supaya pembayaran sesudahnya tidak dianggap uang yang sama. bayar_id NULL pada tagihan lunas = data sebelum aturan ini.
export const sudahBayarSql = (t) => `(SELECT MIN(ib.id) FROM iuran_bayar ib JOIN kta kb ON kb.id = ib.kta_id WHERE ib.status = 'lunas' AND ib.berlaku_sampai IS NOT NULL AND kb.anggota_id = ${t}.anggota_id
  AND ${tahunMulai("ib.berlaku_sampai")} = ${t}.tahun AND NOT EXISTS (SELECT 1 FROM iuran_tagihan tb WHERE tb.bayar_id = ib.id))`;
// Bukti transfer yang belum diputus milik anggota tagihan t: bisa jadi transfer yang sama. Pesanan daring tidak ikut: uangnya baru dihitung bila gerbang bayar memastikan masuk, dan pesanan yang ditinggalkan bisa menunggu selamanya.
export const buktiMenungguSql = (t) => `EXISTS (SELECT 1 FROM iuran_bayar im JOIN kta km ON km.id = im.kta_id WHERE im.status = 'menunggu' AND im.jalur = 'bukti' AND (km.anggota_id = ${t}.anggota_id OR im.akun_id = ${t}.akun_id))`;
// Bahan kategori: tagihan terakhir yang tidak dibatalkan, yang bisa dikoreksi admin (lalu), menang atas jenis pendaftaran yang tertaut ke akunnya (daftar).
export const kategoriSql = (akun, anggota) => `(SELECT p.jenis FROM pendaftaran p WHERE p.akun_id = ${akun} AND p.status = 'disetujui' ORDER BY p.id DESC LIMIT 1) AS daftar,
  (SELECT t.kategori FROM iuran_tagihan t WHERE t.anggota_id = ${anggota} AND t.status <> 'dibatalkan' ORDER BY t.tahun DESC LIMIT 1) AS lalu`;
// KTA tidak punya jenis pelajar: pelajar memegang KTA individu dengan tarif pelajar.
export const kategoriKta = (k) => (k.jenis === "individu" && (k.lalu ?? k.daftar) === "pelajar" ? "pelajar" : JENIS_IURAN[k.jenis] ?? null);

const ktaIuran = (env, akunId) => env.DB.prepare(`SELECT k.id, k.jenis, k.nama_cetak, k.nomor_kta, k.berlaku_sampai, k.status, ${kategoriSql("k.akun_id", "k.anggota_id")}, ${tagihanBerikut("nominal", "k.anggota_id")} AS tagihan_nominal,
  COALESCE(${tagihanBerikut("tahun", "k.anggota_id")}, CAST(strftime('%Y', max(coalesce(k.berlaku_sampai, date('now')), date('now')), '+1 day') AS INTEGER)) AS tahun_iuran
  FROM kta k WHERE k.akun_id = ? AND k.status IN ('aktif','kedaluwarsa') AND k.nomor_kta IS NOT NULL`).bind(akunId).first();
// KTA milik akun (yang bisa diperpanjang) dan riwayat pembayarannya. { kta: baris | null, riwayat: [] }; null = tabel belum ada.
export async function iuranSaya(env, akun) {
  gDaftar(akun, "iuran_bayar", "baca");
  return tanpaTabel(async () => ({ kta: (await ktaIuran(env, akun.id)) ?? null,
    riwayat: (await env.DB.prepare(`SELECT ${KOLOM_IURAN} FROM iuran_bayar WHERE akun_id = ? ORDER BY id DESC LIMIT 30`).bind(akun.id).all()).results }));
}
// Buat pembayaran. tarif = fungsi (kategori) -> rupiah bulat > 0 atau null, dipanggil dengan kategori yang DIBACA DARI D1; ada tagihan terbuka = jumlah tagihan itu.
// d = { jalur: 'midtrans', orderId } atau { jalur: 'bukti', kunci, tipe }. Hasil { id, gross, nama, surel } | { tanpaKta } | { tanpaTarif } | { aktif } (sudah ada bukti menunggu).
export async function iuranBuat(env, akun, d, tarif) {
  gDaftar(akun, "iuran_bayar");
  if (!["midtrans", "bukti"].includes(d?.jalur) || typeof tarif !== "function") throw salah("iuran tidak sah");
  return tanpaTabel(async () => {
    const k = await ktaIuran(env, akun.id);
    if (!k) return { tanpaKta: true };
    const gross = JENIS_IURAN[k.jenis] ? k.tagihan_nominal ?? tarif(kategoriKta(k)) : null;
    if (!Number.isInteger(gross) || gross <= 0) return { tanpaTarif: true };
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("INSERT INTO iuran_bayar (akun_id, kta_id, jalur, order_id, bukti_kunci, bukti_tipe, jenis, gross) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
          .bind(akun.id, k.id, d.jalur, d.jalur === "midtrans" ? String(d.orderId) : null, d.jalur === "bukti" ? String(d.kunci) : null, d.jalur === "bukti" ? String(d.tipe) : null, k.jenis, gross),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'kirim', 'iuran_bayar', CAST(last_insert_rowid() AS TEXT), ? WHERE changes() > 0").bind(akun.id, akun.peran, JSON.stringify({ ringkas: "iuran " + d.jalur })),
      ]);
      const a = await env.DB.prepare("SELECT surel FROM akun WHERE id = ?").bind(akun.id).first();
      return { id: r.meta.last_row_id, gross, nama: k.nama_cetak, surel: a?.surel ?? null };
    } catch (e) {
      if (/UNIQUE/i.test(String(e?.message) + String(e?.cause?.message))) return { aktif: true };
      throw terjemah(e);
    }
  });
}
// Lunas: SATU batch. (1) tandai lunas hanya dari 'menunggu' (notifikasi berulang tidak berpengaruh); (2) KTA diperpanjang setahun dari masa berlaku lama,
// atau dari hari ini bila sudah lewat; (3) masa berlaku baru dicatat di pembayaran; (4) jejak; (5) tagihan tahunnya ditutup dan tahunnya ditandai lunas di basis. Tiap langkah hanya jalan bila langkah sebelumnya mengubah baris.
async function batchLunas(env, where, bind, oleh, siapa, peran) {
  const BAYAR = `(SELECT i.id, i.gross, k.anggota_id, ${tahunMulai("i.berlaku_sampai")} AS mulai FROM (SELECT * FROM iuran_bayar WHERE ${where}) i JOIN kta k ON k.id = i.kta_id WHERE i.status = 'lunas' AND i.berlaku_sampai IS NOT NULL) d`;
  // Tagihan yang jumlahnya lebih besar dari pembayaran tetap terbuka, dan tahunnya tidak ditandai lunas.
  const tutup = (await basisAda(env)) ? [
    env.DB.prepare(`UPDATE iuran_tagihan SET status = 'lunas', dibayar_pada = date('now', '+7 hours'), bayar_id = d.id FROM ${BAYAR}
      WHERE changes() > 0 AND iuran_tagihan.id = ${tagihanBerikut("id", "d.anggota_id")} AND iuran_tagihan.nominal <= d.gross`).bind(...bind),
    env.DB.prepare(`INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'tinjau', 'iuran_tagihan', CAST(id AS TEXT), ? FROM iuran_tagihan WHERE changes() > 0 AND bayar_id = (SELECT id FROM iuran_bayar WHERE ${where})`)
      .bind(siapa, peran, JSON.stringify({ ringkas: "lunas lewat perpanjangan mandiri" }), ...bind),
    env.DB.prepare(`UPDATE anggota_basis SET iuran = json_set(iuran, '$."' || y.tahun || '"', '1'), diubah = unixepoch(), sebelum = NULL
      FROM (SELECT d.anggota_id, COALESCE((SELECT t.tahun FROM iuran_tagihan t WHERE t.bayar_id = d.id), CASE WHEN ${tagihanBerikut("id", "d.anggota_id")} IS NULL THEN d.mulai END) AS tahun FROM ${BAYAR}) y
      WHERE anggota_basis.id = y.anggota_id AND y.tahun IS NOT NULL AND COALESCE(json_extract(anggota_basis.iuran, '$."' || y.tahun || '"'), '0') <> '1'`).bind(...bind),
  ] : [];
  return [
    env.DB.prepare(`UPDATE iuran_bayar SET status = 'lunas', diputus_pada = unixepoch(), diputus_oleh = ? WHERE ${where} AND status = 'menunggu'`).bind(oleh, ...bind),
    env.DB.prepare(`UPDATE kta SET berlaku_sampai = ${PANJANG_SQL}, status = 'aktif', diubah = unixepoch()
      WHERE changes() > 0 AND id = (SELECT kta_id FROM iuran_bayar WHERE ${where}) AND status IN ('aktif','kedaluwarsa')`).bind(...bind),
    env.DB.prepare(`UPDATE iuran_bayar SET berlaku_sampai = (SELECT berlaku_sampai FROM kta WHERE id = iuran_bayar.kta_id) WHERE changes() > 0 AND ${where}`).bind(...bind),
    env.DB.prepare(`INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'tinjau', 'iuran_bayar', CAST(id AS TEXT), ? FROM iuran_bayar WHERE changes() > 0 AND ${where}`).bind(siapa, peran, JSON.stringify({ ringkas: "iuran lunas, KTA diperpanjang" }), ...bind),
    ...tutup,
    // Lunas tetapi KTA tidak diperpanjang (mis. KTA dicabut sesudah pesanan dibuat): uang sudah masuk, jadi dicatat sekali supaya admin menindaklanjuti (tinjauan keamanan 15 Nov 2026).
    env.DB.prepare(`INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'tinjau', 'iuran_bayar', CAST(id AS TEXT), ? FROM iuran_bayar
      WHERE ${where} AND status = 'lunas' AND berlaku_sampai IS NULL
        AND NOT EXISTS (SELECT 1 FROM jejak j WHERE j.tabel = 'iuran_bayar' AND j.baris_id = CAST(iuran_bayar.id AS TEXT) AND j.ke LIKE '%KTA TIDAK diperpanjang%')`).bind(siapa, peran, JSON.stringify({ ringkas: "iuran lunas tetapi KTA TIDAK diperpanjang: perlu ditinjau admin" }), ...bind),
  ];
}
// Jalur sistem (webhook Midtrans yang tanda tangannya SUDAH diverifikasi rute): baca pesanan, lalu selesaikan.
async function iuranOnlineBaca(env, orderId) {
  return tanpaTabel(async () => (await env.DB.prepare("SELECT id, order_id, gross, status FROM iuran_bayar WHERE order_id = ? AND jalur = 'midtrans'").bind(String(orderId)).first()) ?? false);
}
async function iuranOnlineSelesai(env, orderId, lunas) {
  return tanpaTabel(async () => {
    if (!lunas) return { ubah: (await env.DB.prepare("UPDATE iuran_bayar SET status = 'gagal', diputus_pada = unixepoch() WHERE order_id = ? AND jalur = 'midtrans' AND status = 'menunggu'").bind(String(orderId)).run()).meta.changes };
    const [r] = await env.DB.batch(await batchLunas(env, "order_id = ?", [String(orderId)], null, null, "sistem"));
    return { ubah: r.meta.changes };
  });
}
Object.assign(sistem, { iuranOnlineBaca, iuranOnlineSelesai });
// Admin: antrean bukti transfer (menunggu dulu, lalu yang terbaru).
export async function iuranAntrean(env, akun) {
  gerbangAdm(akun);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT i.id, i.jalur, i.jenis, i.gross, i.status, i.berlaku_sampai, i.alasan, i.dibuat, i.diputus_pada, i.bukti_kunci IS NOT NULL AS ada_bukti, k.nama_cetak AS nama, k.nomor_kta, k.berlaku_sampai AS kta_sampai
    FROM iuran_bayar i JOIN kta k ON k.id = i.kta_id ORDER BY (i.status = 'menunggu' AND i.jalur = 'bukti') DESC, i.id DESC LIMIT 100`).all()).results);
}
// Berkas bukti: pemiliknya atau admin. false = tidak ada atau bukan haknya.
export async function iuranBuktiBerkas(env, akun, id) {
  gDaftar(akun, "iuran_bayar", "baca");
  return tanpaTabel(async () => {
    const r = await env.DB.prepare("SELECT akun_id, bukti_kunci AS kunci, bukti_tipe AS tipe FROM iuran_bayar WHERE id = ? AND jalur = 'bukti'").bind(Number(id)).first();
    return r && (r.akun_id === akun.id || ADM_HAK.includes(akun.peran)) ? { kunci: r.kunci, tipe: r.tipe } : false;
  });
}
// Admin memutus bukti transfer: setuju = lunas + perpanjang (batch yang sama dengan Midtrans); tolak wajib beralasan. Hanya dari 'menunggu'. { ok }.
export async function iuranPutus(env, akun, id, aksi, alasan = null) {
  gerbangAdm(akun);
  if (!["setuju", "tolak"].includes(aksi)) throw salah("aksi tidak dikenal");
  if (aksi === "tolak" && !(typeof alasan === "string" && alasan.trim().length >= 3 && alasan.length <= 500)) throw salah("alasan wajib");
  return tanpaTabel(async () => {
    try {
      const [r] = await env.DB.batch(aksi === "setuju" ? await batchLunas(env, "id = ? AND jalur = 'bukti' AND akun_id <> ?", [Number(id), akun.id], akun.id, akun.id, akun.peran) /* bukan bukti milik peninjau sendiri */ : [
        env.DB.prepare("UPDATE iuran_bayar SET status = 'ditolak', alasan = ?, diputus_pada = unixepoch(), diputus_oleh = ? WHERE id = ? AND jalur = 'bukti' AND status = 'menunggu'").bind(alasan.trim(), akun.id, Number(id)),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'tinjau', 'iuran_bayar', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, String(id), JSON.stringify({ ringkas: "bukti iuran ditolak" })),
      ]);
      return { ok: r.meta.changes > 0 };
    } catch (e) { throw terjemah(e); }
  });
}
// Bukti pembayaran (untuk dicetak): hanya pembayaran LUNAS milik akun itu. false = tidak ada atau bukan miliknya.
export async function iuranBuktiBayar(env, akun, id) {
  gDaftar(akun, "iuran_bayar", "baca");
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT i.id, i.jalur, i.jenis, i.gross, i.status, i.berlaku_sampai, i.diputus_pada, k.nama_cetak AS nama, k.nomor_kta
    FROM iuran_bayar i JOIN kta k ON k.id = i.kta_id WHERE i.id = ? AND i.akun_id = ? AND i.status = 'lunas'`).bind(Number(id), akun.id).first()) ?? false);
}
