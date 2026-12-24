// src/hak/acara_materi.js: tarif acara, bukti bayar, materi (0072). null = tabel belum ada.
import { gerbangAdm, gerbangMasuk, tanpaTabel, terjemah } from "./inti.js";

const J = "INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, ?, ?, COALESCE(?, CAST(last_insert_rowid() AS TEXT)), ? WHERE changes() > 0";
const jejak = (env, akun, aksi, tabel, id, ringkas) => env.DB.prepare(J).bind(akun.id, akun.peran, aksi, tabel, id == null ? null : String(id).slice(0, 80), JSON.stringify({ ringkas }));
const KTA_BERLAKU = "SELECT 1 AS x FROM kta WHERE akun_id = ? AND status = 'aktif' AND (berlaku_sampai IS NULL OR berlaku_sampai >= date('now'))";
const anggota = (env, akunId) => tanpaTabel(async () => !!(await env.DB.prepare(KTA_BERLAKU).bind(akunId).first()), true);

// Tagihan satu akun di satu acara. Tanpa sesi sendiri: pemanggil (rute) sudah memastikan akunId milik sesi atau pemeriksanya admin.
// ponytail: tarif dibaca saat ini; KTA yang habis sesudah membayar tarif anggota membuat selisih tertagih lagi.
export async function acaraTagihan(env, eventId, akunId) {
  return tanpaTabel(async () => {
    const id = String(eventId);
    const [t, d, b] = await env.DB.batch([
      env.DB.prepare("SELECT tarif_anggota, tarif_umum FROM acara_tarif WHERE event_id = ?").bind(id),
      env.DB.prepare("SELECT jumlah FROM event_daftar WHERE event_id = ? AND akun_id = ? AND status = 'terdaftar'").bind(id, akunId),
      env.DB.prepare("SELECT id, jumlah, status, alasan, dibuat FROM acara_bayar WHERE event_id = ? AND akun_id = ? ORDER BY id DESC").bind(id, akunId),
    ]);
    const tarif = t.results[0] ?? null, ang = !!(await anggota(env, akunId));
    const per = tarif ? (ang ? tarif.tarif_anggota : tarif.tarif_umum) : null;
    const berbayar = !!tarif && (tarif.tarif_anggota > 0 || tarif.tarif_umum > 0);
    const orang = d.results[0]?.jumlah ?? 0;
    const dibayar = b.results.filter((x) => x.status === "setuju").reduce((a, x) => a + x.jumlah, 0);
    const kurang = per > 0 ? Math.max(per * orang - dibayar, 0) : 0;
    return { tarif: tarif ? { anggota: tarif.tarif_anggota, umum: tarif.tarif_umum } : null, anggota: ang, per, berbayar, orang, dibayar, kurang,
      lunas: !berbayar || (per !== null && kurang === 0), bayar: b.results[0] ?? null };
  });
}
export async function acaraTarifAtur(env, akun, eventId, a, u) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    await env.DB.batch([
      env.DB.prepare("INSERT INTO acara_tarif (event_id, tarif_anggota, tarif_umum, oleh) VALUES (?, ?, ?, ?) ON CONFLICT (event_id) DO UPDATE SET tarif_anggota = excluded.tarif_anggota, tarif_umum = excluded.tarif_umum, oleh = excluded.oleh, diubah = unixepoch()").bind(eventId, a, u, akun.id),
      jejak(env, akun, "ubah", "acara_tarif", eventId, "tarif acara"),
    ]);
    return { ok: true };
  });
}
export async function acaraBayarKirim(env, akun, eventId, { jumlah, kunci, tipe }) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("INSERT INTO acara_bayar (event_id, akun_id, jumlah, kunci, tipe) VALUES (?, ?, ?, ?, ?)").bind(eventId, akun.id, jumlah, kunci, tipe),
        jejak(env, akun, "kirim", "acara_bayar", null, "bukti bayar acara"),
      ]);
      return { id: r.meta.last_row_id };
    } catch (e) { throw terjemah(e); }
  });
}
// Berkas bukti: pemiliknya atau admin. false = tidak ada untuk Anda.
export async function acaraBayarBerkas(env, akun, id) {
  gerbangMasuk(akun);
  const adm = ["admin", "super"].includes(akun.peran);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT kunci, tipe FROM acara_bayar WHERE id = ?1 AND (?2 = 1 OR akun_id = ?3)`).bind(Number(id), adm ? 1 : 0, akun.id).first()) ?? false);
}
export async function acaraBayarAntrean(env, akun) {
  gerbangAdm(akun);
  return tanpaTabel(async () => (await env.DB.prepare("SELECT b.id, b.event_id, b.jumlah, b.dibuat, b.akun_id, a.nama FROM acara_bayar b JOIN akun a ON a.id = b.akun_id WHERE b.status = 'baru' ORDER BY b.id LIMIT 500").all()).results);
}
export async function acaraBayarPutus(env, akun, id, aksi, alasan) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const b = await env.DB.prepare("SELECT akun_id FROM acara_bayar WHERE id = ?").bind(Number(id)).first();
    if (!b) return { tidakAda: true };
    if (b.akun_id === akun.id) return { sendiri: true };
    const [u] = await env.DB.batch([
      env.DB.prepare("UPDATE acara_bayar SET status = ?, alasan = ?, diputus_pada = unixepoch(), diputus_oleh = ? WHERE id = ? AND status = 'baru'").bind(aksi, alasan, akun.id, Number(id)),
      jejak(env, akun, "tinjau", "acara_bayar", id, "bukti bayar " + aksi),
    ]);
    return { ubah: u.meta.changes };
  });
}
// Materi satu acara + hak akun ini. Kunci R2 dan url video hanya ikut bila boleh (kunci tidak pernah keluar ke klien: rute membuangnya).
export async function acaraMateriDaftar(env, akun, eventId, materiId = null) {
  gerbangMasuk(akun);
  const adm = ["admin", "super"].includes(akun.peran);
  return tanpaTabel(async () => {
    const r = (await env.DB.prepare(`SELECT id, event_id, judul, jenis, akses, kunci, nama, tipe, url FROM acara_materi WHERE ${materiId == null ? "event_id = ?" : "id = ?"} ORDER BY id`).bind(materiId == null ? String(eventId) : Number(materiId)).all()).results;
    if (!r.length) return [];
    const ang = !!(await anggota(env, akun.id));
    const hadir = !!(await tanpaTabel(() => env.DB.prepare("SELECT 1 AS x FROM event_daftar d JOIN event_hadir h ON h.daftar_id = d.id WHERE d.event_id = ? AND d.akun_id = ? AND d.status = 'terdaftar'").bind(r[0].event_id, akun.id).first(), true));
    return r.map((m) => ({ ...m, boleh: adm || m.akses === "akun" || (m.akses === "anggota" && ang) || (m.akses === "peserta" && hadir) }));
  });
}
export async function acaraMateriTambah(env, akun, m) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("INSERT INTO acara_materi (event_id, judul, jenis, akses, kunci, nama, tipe, url, oleh) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)").bind(m.event_id, m.judul, m.jenis, m.akses, m.kunci ?? null, m.nama ?? null, m.tipe ?? null, m.url ?? null, akun.id),
        jejak(env, akun, "tambah", "acara_materi", null, "materi acara"),
      ]);
      return { id: r.meta.last_row_id };
    } catch (e) { throw terjemah(e); }
  });
}
export async function acaraMateriHapus(env, akun, id) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const m = await env.DB.prepare("SELECT kunci FROM acara_materi WHERE id = ?").bind(Number(id)).first();
    if (!m) return { ada: false };
    await env.DB.batch([env.DB.prepare("DELETE FROM acara_materi WHERE id = ?").bind(Number(id)), jejak(env, akun, "hapus", "acara_materi", id, "materi dihapus")]);
    return { ada: true, kunci: m.kunci };
  });
}
