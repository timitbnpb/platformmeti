// src/hak/iuran.js: fungsi domain iuran di balik pintu D1 hak.js. Dipecah dari hak.js (butir 41) tanpa mengubah perilaku; modul lain hanya mengimpor ../hak.js.
import { ADM_HAK, gDaftar, gerbangAdm, salah, sistem, tanpaTabel, terjemah } from "./inti.js";

/* ===================== F65-301: perpanjangan iuran mandiri (0043_ringkas_iuran.sql) ===================== */
// gross SELALU dihitung rute dari tarif tahunan kategori (public/data/keanggotaan.json) untuk jenis KTA yang dibaca DI SINI dari D1; tidak pernah dari badan permintaan.
// Jenis KTA -> kode kategori tarif. Hanya dua yang punya padanan tunggal; 'biasa' (perusahaan, organisasi, koperasi) terbagi tiga kategori tarif,
// 'luar biasa' dan 'kehormatan' tidak punya tarif, jadi ketiganya tidak bisa memperpanjang sendiri.
export const JENIS_IURAN = { individu: "individu", utama: "utama" };
const KOLOM_IURAN = "id, jalur, jenis, gross, status, berlaku_sampai, alasan, dibuat, diputus_pada";
const ktaIuran = (env, akunId) => env.DB.prepare("SELECT id, jenis, nama_cetak, nomor_kta, berlaku_sampai, status FROM kta WHERE akun_id = ? AND status IN ('aktif','kedaluwarsa') AND nomor_kta IS NOT NULL").bind(akunId).first();
// KTA milik akun (yang bisa diperpanjang) dan riwayat pembayarannya. { kta: baris | null, riwayat: [] }; null = tabel belum ada.
export async function iuranSaya(env, akun) {
  gDaftar(akun, "iuran_bayar", "baca");
  return tanpaTabel(async () => ({ kta: (await ktaIuran(env, akun.id)) ?? null,
    riwayat: (await env.DB.prepare(`SELECT ${KOLOM_IURAN} FROM iuran_bayar WHERE akun_id = ? ORDER BY id DESC LIMIT 30`).bind(akun.id).all()).results }));
}
// Buat pembayaran. tarif = fungsi (jenisKta) -> rupiah bulat > 0 atau null, dipanggil dengan jenis yang DIBACA DARI D1.
// d = { jalur: 'midtrans', orderId } atau { jalur: 'bukti', kunci, tipe }. Hasil { id, gross, nama, surel } | { tanpaKta } | { tanpaTarif } | { aktif } (sudah ada bukti menunggu).
export async function iuranBuat(env, akun, d, tarif) {
  gDaftar(akun, "iuran_bayar");
  if (!["midtrans", "bukti"].includes(d?.jalur) || typeof tarif !== "function") throw salah("iuran tidak sah");
  return tanpaTabel(async () => {
    const k = await ktaIuran(env, akun.id);
    if (!k) return { tanpaKta: true };
    const gross = JENIS_IURAN[k.jenis] ? tarif(JENIS_IURAN[k.jenis]) : null;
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
// atau dari hari ini bila sudah lewat; (3) masa berlaku baru dicatat di pembayaran; (4) jejak. Tiap langkah hanya jalan bila langkah sebelumnya mengubah baris.
function batchLunas(env, where, bind, oleh, siapa, peran) {
  return [
    env.DB.prepare(`UPDATE iuran_bayar SET status = 'lunas', diputus_pada = unixepoch(), diputus_oleh = ? WHERE ${where} AND status = 'menunggu'`).bind(oleh, ...bind),
    env.DB.prepare(`UPDATE kta SET berlaku_sampai = date(max(coalesce(berlaku_sampai, date('now')), date('now')), '+1 year'), status = 'aktif', diubah = unixepoch()
      WHERE changes() > 0 AND id = (SELECT kta_id FROM iuran_bayar WHERE ${where}) AND status IN ('aktif','kedaluwarsa')`).bind(...bind),
    env.DB.prepare(`UPDATE iuran_bayar SET berlaku_sampai = (SELECT berlaku_sampai FROM kta WHERE id = iuran_bayar.kta_id) WHERE changes() > 0 AND ${where}`).bind(...bind),
    env.DB.prepare(`INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'tinjau', 'iuran_bayar', CAST(id AS TEXT), ? FROM iuran_bayar WHERE changes() > 0 AND ${where}`).bind(siapa, peran, JSON.stringify({ ringkas: "iuran lunas, KTA diperpanjang" }), ...bind),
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
    const [r] = await env.DB.batch(batchLunas(env, "order_id = ?", [String(orderId)], null, null, "sistem"));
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
      const [r] = await env.DB.batch(aksi === "setuju" ? batchLunas(env, "id = ? AND jalur = 'bukti' AND akun_id <> ?", [Number(id), akun.id], akun.id, akun.id, akun.peran) /* bukan bukti milik peninjau sendiri */ : [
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
