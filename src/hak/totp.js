// src/hak/totp.js: masuk dua langkah TOTP (sisa audit 29, migrasi 0052) di balik pintu D1 hak.js. Modul lain hanya mengimpor ../hak.js.
// Hak ini hanya menyimpan dan membandingkan: rahasia sudah terenkripsi oleh src/totp.js, kode pemulihan dan tiket sudah di-hash. Tidak ada kolom yang keluar ke klien.
// Akun hanya menyentuh baris miliknya (akun_id dari sesi atau dari tiket). Jejak: aktifkan, matikan, pakai kode pemulihan.
import { MASIH_SAMA, gDaftar, ip16, kini, salah, tanpaTabel, terjemah } from "./inti.js";

const RE_HEX = /^[0-9a-f]{64}$/;
const tabelTiada = (e) => /no such table/i.test(String(e?.message) + String(e?.cause?.message));
const jejakT = (env, akun, aksi, tabel, ringkas, ip = null) =>
  env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke, ip_hash) SELECT id, peran, ?, ?, CAST(id AS TEXT), ?, ? FROM akun WHERE id = ? AND changes() > 0")
    .bind(aksi, tabel, JSON.stringify({ ringkas }), ip16(ip), akun.id);

// Status untuk layar profil: { aktif, sisa_pemulihan }. null = migrasi belum ada.
export async function totpStatus(env, akun) {
  gDaftar(akun, "akun_totp", "baca");
  return tanpaTabel(async () => {
    const r = await env.DB.prepare("SELECT t.aktif, (SELECT COUNT(*) FROM akun_totp_pulih p WHERE p.akun_id = t.akun_id AND p.dipakai IS NULL) AS sisa FROM akun_totp t WHERE t.akun_id = ?").bind(akun.id).first();
    return { aktif: r?.aktif === 1, sisa_pemulihan: r?.aktif === 1 ? r.sisa : 0 };
  });
}

// Jalur sistem (sebelum sesi ada): apakah akun ini wajib langkah kedua. Tabel belum ada = tidak ada akun ber-TOTP.
export async function totpAktif(env, akunId) {
  try { return !!(await env.DB.prepare("SELECT 1 AS x FROM akun_totp WHERE akun_id = ? AND aktif = 1").bind(akunId).first()); }
  catch (e) { if (tabelTiada(e)) return false; throw e; }
}

// Baris rahasia (terenkripsi) milik akun ini. null = tidak ada.
export async function totpRahasia(env, akun) {
  gDaftar(akun, "akun_totp", "baca");
  return tanpaTabel(async () => (await env.DB.prepare("SELECT rahasia_enc, aktif, langkah_terakhir, dibuat FROM akun_totp WHERE akun_id = ?").bind(akun.id).first()) ?? null);
}

// Penyiapan (aktif = 0): rahasia baru menimpa penyiapan lama. { sudah: true } bila TOTP sudah aktif (matikan dulu).
export async function totpSiapkan(env, akun, rahasiaEnc) {
  gDaftar(akun, "akun_totp", "tambah");
  if (typeof rahasiaEnc !== "string" || rahasiaEnc.length < 40 || rahasiaEnc.length > 200) throw salah("rahasia tidak sah");
  return tanpaTabel(async () => {
    const r = await env.DB.prepare("INSERT INTO akun_totp (akun_id, rahasia_enc) SELECT ?1, ?2 WHERE NOT EXISTS (SELECT 1 FROM akun_totp WHERE akun_id = ?1 AND aktif = 1) ON CONFLICT (akun_id) DO UPDATE SET rahasia_enc = excluded.rahasia_enc, langkah_terakhir = 0, dibuat = unixepoch() WHERE akun_totp.aktif = 0")
      .bind(akun.id, rahasiaEnc).run();
    return r.meta.changes === 1 ? { ok: true } : { sudah: true };
  });
}

// Aktifkan sesudah kode pertama benar: satu batch (aktif + langkah + 10 hash pemulihan + jejak). Penyiapan lebih tua dari `masa` detik ditolak.
// Hasil true bila baris benar-benar berpindah ke aktif (bukan sudah aktif, bukan kedaluwarsa, langkah tidak mundur).
export async function totpAktifkan(env, akun, langkah, hashPulih, masa = 900) {
  gDaftar(akun, "akun_totp", "ubah");
  if (!Number.isInteger(langkah) || langkah < 1 || !Array.isArray(hashPulih) || hashPulih.length !== 10 || hashPulih.some((h) => !RE_HEX.test(h))) throw salah("aktivasi tidak sah");
  const k = kini();
  return tanpaTabel(async () => {
    const jadi = "EXISTS (SELECT 1 FROM akun_totp WHERE akun_id = ? AND aktif = 1 AND aktif_pada = ? AND langkah_terakhir = ?)";
    try {
      const [u] = await env.DB.batch([
        env.DB.prepare("UPDATE akun_totp SET aktif = 1, aktif_pada = ?, langkah_terakhir = ? WHERE akun_id = ? AND aktif = 0 AND langkah_terakhir < ? AND dibuat >= ?").bind(k, langkah, akun.id, langkah, k - masa),
        jejakT(env, akun, "ubah", "akun_totp", "aktifkan masuk dua langkah"),
        env.DB.prepare(`DELETE FROM akun_totp_pulih WHERE akun_id = ? AND ${jadi}`).bind(akun.id, akun.id, k, langkah),
        ...hashPulih.map((h) => env.DB.prepare(`INSERT INTO akun_totp_pulih (akun_id, kode_hash) SELECT ?, ? WHERE ${jadi}`).bind(akun.id, h, akun.id, k, langkah)),
      ]);
      return u.meta.changes === 1;
    } catch (e) { throw terjemah(e); }
  });
}

// Terima satu langkah kode (atomik): hanya bila lebih baru dari langkah terakhir yang diterima. true = diterima (pakai ulang = false).
export async function totpPakaiLangkah(env, akunId, langkah) {
  if (!Number.isInteger(langkah) || langkah < 1) return false;
  const r = await env.DB.prepare("UPDATE akun_totp SET langkah_terakhir = ? WHERE akun_id = ? AND aktif = 1 AND langkah_terakhir < ?").bind(langkah, akunId, langkah).run();
  return r.meta.changes === 1;
}

// Hanguskan satu kode pemulihan (sekali pakai, atomik) + jejak. akun = { id } (dari tiket atau sesi). true = sah dan belum pernah dipakai.
export async function totpPakaiPulih(env, akun, kodeHash, ip = null) {
  if (!RE_HEX.test(String(kodeHash))) return false;
  const [u] = await env.DB.batch([
    env.DB.prepare("UPDATE akun_totp_pulih SET dipakai = ? WHERE akun_id = ? AND kode_hash = ? AND dipakai IS NULL AND EXISTS (SELECT 1 FROM akun_totp WHERE akun_id = ? AND aktif = 1)")
      .bind(kini(), akun.id, kodeHash, akun.id),
    jejakT(env, akun, "masuk", "akun_totp_pulih", "pakai kode pemulihan", ip),
  ]);
  return u.meta.changes === 1;
}

// Matikan: hapus rahasia dan semua kode pemulihan + jejak, satu batch. Bukti (kode atau sandi) sudah diperiksa rute. true = ada yang dimatikan.
export async function totpMatikan(env, akun) {
  gDaftar(akun, "akun_totp", "ubah");
  return tanpaTabel(async () => {
    const [d] = await env.DB.batch([
      env.DB.prepare("DELETE FROM akun_totp WHERE akun_id = ?").bind(akun.id),
      jejakT(env, akun, "cabut", "akun_totp", "matikan masuk dua langkah"),
      env.DB.prepare("DELETE FROM akun_totp_pulih WHERE akun_id = ?").bind(akun.id),
    ]);
    return d.meta.changes === 1;
  });
}

// Tiket langkah kedua (jalur sistem, sebelum sesi): hanya hash tersimpan.
export async function tiketBuat(env, { tiketHash, akunId, lewat, ke = null, umur = 300, sandi = null, surel = null }) {
  if (!RE_HEX.test(String(tiketHash)) || !["sandi", "google"].includes(lewat)) throw salah("tiket tidak sah");
  const r = await env.DB.prepare(`INSERT INTO masuk_tiket (tiket_hash, akun_id, lewat, ke, sampai) SELECT ?, id, ?, ?, ? ${MASIH_SAMA}`).bind(tiketHash, lewat, ke, kini() + umur, akunId, sandi, sandi, surel, surel).run();
  return r.meta.changes === 1;
}
// Baca tiket hidup + akun aktif ber-TOTP aktif (tanpa menghanguskan). null = tiket tak ada, kedaluwarsa, akun tak aktif, atau TOTP sudah dimatikan.
export async function tiketLihat(env, tiketHash) {
  if (!RE_HEX.test(String(tiketHash))) return null;
  return (await env.DB.prepare(
    "SELECT m.akun_id, m.lewat, m.ke, a.peran, a.nama, a.surel, a.sandi, a.bahasa, a.wajib_ganti, t.rahasia_enc, t.langkah_terakhir FROM masuk_tiket m " +
    "JOIN akun a ON a.id = m.akun_id AND a.status = 'aktif' JOIN akun_totp t ON t.akun_id = m.akun_id AND t.aktif = 1 WHERE m.tiket_hash = ? AND m.sampai > ?")
    .bind(tiketHash, kini()).first()) ?? null;
}
// Hanguskan tiket (sekali pakai). true = tiket ini yang menang.
export async function tiketPakai(env, tiketHash) {
  const r = await env.DB.prepare("DELETE FROM masuk_tiket WHERE tiket_hash = ? AND sampai > ?").bind(tiketHash, kini()).run();
  return r.meta.changes === 1;
}
