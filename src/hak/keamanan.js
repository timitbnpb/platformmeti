// src/hak/keamanan.js: fungsi domain keamanan di balik pintu D1 hak.js. Dipecah dari hak.js (butir 41) tanpa mengubah perilaku; modul lain hanya mengimpor ../hak.js.
import { AKSI, MATRIKS, PERAN, boleh, kini, salah, tolak } from "./inti.js";

const gerbangSesiAdm = (akun, aksi) => { const i = boleh(akun?.peran, aksi, "sesi_admin", undefined, akun); if (!i.ok) throw tolak(i.alasan); };

// Semua sesi aktif (maks 300, terbaru dulu). sid = 16 hex pertama hash token (pegangan cabut; tak cukup memalsukan sesi). Hash penuh tak keluar.
export async function sesiAdminDaftar(env, akun, idHashIni) {
  gerbangSesiAdm(akun, "baca");
  const penuh = "SELECT s.id_hash, s.akun_id, a.nama, a.surel, a.peran, s.dibuat, s.sampai, i.perangkat, i.jenis, i.kota, i.wilayah, i.negara, v.terakhir " +
    "FROM sesi s JOIN akun a ON a.id = s.akun_id LEFT JOIN sesi_info i ON i.id_hash = s.id_hash LEFT JOIN sesi_aktif v ON v.id_hash = s.id_hash " +
    "WHERE s.sampai > ? ORDER BY s.dibuat DESC LIMIT 300";
  const dasar = "SELECT s.id_hash, s.akun_id, a.nama, a.surel, a.peran, s.dibuat, s.sampai FROM sesi s JOIN akun a ON a.id = s.akun_id WHERE s.sampai > ? ORDER BY s.dibuat DESC LIMIT 300";
  let r;
  try { r = await env.DB.prepare(penuh).bind(kini()).all(); }
  catch (e) { if (!/no such table/i.test(String(e?.message) + String(e?.cause?.message))) throw e; r = await env.DB.prepare(dasar).bind(kini()).all(); }
  return r.results.map((s) => ({
    sid: s.id_hash.slice(0, 16), ini: s.id_hash === idHashIni, akun_id: s.akun_id, nama: s.nama, surel: s.surel, peran: s.peran,
    dibuat: s.dibuat, aktif: s.terakhir ?? s.dibuat, sampai: s.sampai,
    perangkat: s.perangkat ?? null, jenis: s.jenis ?? null, kota: s.kota ?? null, wilayah: s.wilayah ?? null, negara: s.negara ?? null,
  }));
}
// Cabut satu sesi menurut sid. Sesi yang sedang dipakai pemanggil tidak lewat sini (pakai keluar); Admin tak menyentuh sesi akun super.
export async function sesiAdminCabut(env, akun, idHashIni, sid) {
  gerbangSesiAdm(akun, "cabut");
  if (!/^[0-9a-f]{16}$/.test(String(sid))) throw salah("sid tidak sah");
  const t = await env.DB.prepare("SELECT s.id_hash, s.akun_id, a.peran FROM sesi s JOIN akun a ON a.id = s.akun_id WHERE substr(s.id_hash, 1, 16) = ?").bind(sid).first();
  if (!t) return { dicabut: 0 };
  if (t.id_hash === idHashIni) throw salah("sesi ini dicabut lewat keluar");
  const izin = boleh(akun.peran, "cabut", "sesi_admin", { peran: t.peran }, akun);
  if (!izin.ok) throw tolak(izin.alasan);
  const [r] = await env.DB.batch([
    env.DB.prepare("DELETE FROM sesi WHERE id_hash = ?").bind(t.id_hash),
    env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'cabut', 'sesi', ?, ? WHERE changes() > 0")
      .bind(akun.id, akun.peran, String(t.akun_id), JSON.stringify({ ringkas: "cabut satu sesi" })),
  ]);
  return { dicabut: r.meta.changes };
}
// Riwayat gagal masuk 30 hari: surel sudah disamarkan saat ditulis (sesi.js), IP hanya 8 hex pertama dari hash; tanpa id akun.
export async function gagalMasukDaftar(env, akun, sekarang = Date.now()) {
  gerbangSesiAdm(akun, "baca");
  const dari = Math.floor(sekarang / 1000) - 30 * 86400;
  const [daftar, tot] = await env.DB.batch([
    env.DB.prepare("SELECT kapan, ke, ip_hash FROM jejak WHERE aksi = 'masuk-gagal' AND kapan >= ? ORDER BY kapan DESC LIMIT 500").bind(dari),
    env.DB.prepare("SELECT COUNT(*) AS n, COUNT(DISTINCT ip_hash) AS ip FROM jejak WHERE aksi = 'masuk-gagal' AND kapan >= ?").bind(dari),
  ]);
  const surel = (ke) => { try { return String(JSON.parse(ke)?.ringkas ?? "") || null; } catch { return null; } };
  return {
    total: tot.results[0].n, ip_unik: tot.results[0].ip,
    baris: daftar.results.map((x) => ({ waktu: x.kapan, surel: surel(x.ke), ip: x.ip_hash ? x.ip_hash.slice(0, 8) : null })),
  };
}
// Matriks hak apa adanya dari MATRIKS: aksi diturunkan dari boleh() (penegak yang sama), bukan salinan.
export function matriksHak(akun) {
  gerbangSesiAdm(akun, "baca");
  return {
    peran: PERAN,
    jenis: Object.keys(MATRIKS).map((j) => ({ jenis: j, sel: PERAN.map((p, i) => ({ kode: MATRIKS[j][i], aksi: AKSI.filter((a) => boleh(p, a, j).ok) })) })),
  };
}
