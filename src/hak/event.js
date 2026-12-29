// src/hak/event.js: fungsi domain event di balik pintu D1 hak.js. Dipecah dari hak.js (butir 41) tanpa mengubah perilaku; modul lain hanya mengimpor ../hak.js.
import { boleh, jejakAdm, jejakTulis, peranEfektif, salah, tanpaTabel, terjemah, tolak } from "./inti.js";
import { N_MIN_KEYAKINAN } from "./keyakinan.js";
import { HARI_MS, tglLalin } from "./lalin.js";

/* ========================================= event (RSVP) ========================================== */
// Jumlah peserta terdaftar per acara: semua akun masuk boleh melihat angka (bukan baris orang lain).
export async function eventHitung(env, akun) {
  if (peranEfektif(akun) === "publik") throw tolak("event: harus masuk");
  const r = await env.DB.prepare("SELECT event_id, coalesce(sum(jumlah), 0) AS n FROM event_daftar WHERE status = 'terdaftar' GROUP BY event_id").all();
  return Object.fromEntries(r.results.map((x) => [x.event_id, x.n]));
}
// Peserta satu acara beserta nama/surel akun: admin dan super saja. `unduh` mencatat jejak 'tinjau' (ekspor berisi data pribadi).
export async function eventPeserta(env, akun, eventId, { unduh = false } = {}) {
  const p = peranEfektif(akun);
  if (!["admin", "super"].includes(p)) throw tolak("event: peserta hanya untuk admin");
  const KOL = "d.id, d.akun_id, a.nama, a.surel, d.jumlah, d.instansi, d.telepon, d.catatan, d.status, d.waktu";
  // hadir_pada ikut bila migrasi 0038 sudah diterapkan; sebelum itu daftar peserta tetap jalan tanpa kolom hadir.
  const r = (await tanpaTabel(() => env.DB.prepare(`SELECT ${KOL}, h.hadir_pada FROM event_daftar d JOIN akun a ON a.id = d.akun_id LEFT JOIN event_hadir h ON h.daftar_id = d.id WHERE d.event_id = ? ORDER BY d.id`).bind(String(eventId)).all()))
    ?? (await env.DB.prepare(`SELECT ${KOL} FROM event_daftar d JOIN akun a ON a.id = d.akun_id WHERE d.event_id = ? ORDER BY d.id`).bind(String(eventId)).all());
  if (unduh) await jejakTulis(env, { siapa: akun.id, peran: p, aksi: "tinjau", tabel: "event_daftar", barisId: String(eventId).slice(0, 80) });
  return r.results;
}

/* ============ event: tiket, hadir, tutup, sertifikat, survei, laporan (0038_event_hadir.sql; F65-201..204) ============ */
// Tabel baru tidak menambah jenis data: tiket/hadir/survei milik peserta mengikuti sel `event_daftar` (tiap akun hanya miliknya),
// pencatatan hadir, penutupan, agregat, dan laporan mengikuti sel `event_atur` (tulis hanya admin dan super). null = migrasi belum diterapkan.
export const BUTIR_SURVEI_EVENT = ["puas", "relevan", "selenggara", "minat"];
const KOL_SURVEI_EVENT = BUTIR_SURVEI_EVENT.map((k) => "k_" + k);
const gEventAdm = (akun) => { const r = boleh(akun?.peran, "ubah", "event_atur", undefined, akun); if (!r.ok) throw tolak(r.alasan); };
const gEventMasuk = (akun) => { if (peranEfektif(akun) === "publik" || !akun?.id) throw tolak("event: harus masuk"); };

// Sertifikat hanya terbit bila acara ditutup dan BUKAN oleh pembuat event anggota yang bukan admin: penutupan pembuat menunggu tinjauan METI
// (admin menutup lagi = mengesahkan, oleh berganti). Penutupan acara kalender dan ruang selalu oleh admin.
const DISAHKAN = `(t.ditutup IS NOT NULL AND NOT EXISTS (SELECT 1 FROM event_usul u JOIN akun k ON k.id = u.akun_id
  WHERE u.slug = t.event_id AND u.akun_id = t.oleh AND k.peran NOT IN ('admin','super'))) AS disahkan`;
// Pendaftaran milik akun ini di satu acara + status hadir, penutupan, dan sudah-survei. false = tidak terdaftar.
export async function eventTiketSaya(env, akun, eventId) {
  gEventMasuk(akun);
  return tanpaTabel(async () => (await env.DB.prepare(
    `SELECT d.id, d.event_id, d.status, d.waktu, d.jumlah, h.hadir_pada, t.ditutup, ${DISAHKAN},
       EXISTS (SELECT 1 FROM event_survei s WHERE s.event_id = d.event_id AND s.akun_id = d.akun_id) AS sudah_survei
     FROM event_daftar d LEFT JOIN event_hadir h ON h.daftar_id = d.id LEFT JOIN event_tutup t ON t.event_id = d.event_id
     WHERE d.event_id = ? AND d.akun_id = ?`).bind(String(eventId), akun.id).first()) ?? false);
}

// Hadir dan penutupan untuk SEMUA pendaftaran akun ini (GET /api/event, kontrak layar 6b): { daftar_id: { id, event_id, waktu, hadir_pada, ditutup } }.
// Kolom waktu ikut karena token sertifikat dihitung dari (id, acara, waktu). Tabel 0038 belum ada = {} (daftar acara tetap jalan).
export async function eventHadirSaya(env, akun) {
  gEventMasuk(akun);
  const r = await tanpaTabel(() => env.DB.prepare(
    `SELECT d.id, d.event_id, d.waktu, h.hadir_pada, t.ditutup, ${DISAHKAN} FROM event_daftar d LEFT JOIN event_hadir h ON h.daftar_id = d.id LEFT JOIN event_tutup t ON t.event_id = d.event_id
     WHERE d.akun_id = ? AND d.status = 'terdaftar' AND h.hadir_pada IS NOT NULL`).bind(akun.id).all(), true);
  return Object.fromEntries((r?.results ?? []).map((x) => [x.id, x]));
}

// Baris pendaftaran untuk MEMERIKSA TOKEN (tiket oleh admin, sertifikat publik). Tanpa penjaga peran karena pemanggil belum tentu punya sesi:
// rute WAJIB membandingkan token (waktu tetap) sebelum memakai satu kolom pun, dan hanya meneruskan nama peserta. false = tidak ada.
export async function eventDaftarUntukToken(env, daftarId) {
  return tanpaTabel(async () => (await env.DB.prepare(
    `SELECT d.id, d.akun_id, d.event_id, d.status, d.waktu, d.jumlah, a.nama, h.hadir_pada, t.ditutup, ${DISAHKAN}
     FROM event_daftar d JOIN akun a ON a.id = d.akun_id LEFT JOIN event_hadir h ON h.daftar_id = d.id LEFT JOIN event_tutup t ON t.event_id = d.event_id
     WHERE d.id = ?`).bind(Number(daftarId)).first()) ?? false);
}

// Catat hadir SEKALI: INSERT OR IGNORE pada PRIMARY KEY (atomik, juga saat dua pindai bersamaan). Pindai kedua mengembalikan jam pindai pertama.
// false = pendaftaran tidak aktif atau bukan milik acara itu (ditolak trigger event_hadir_sah).
export async function eventHadirCatat(env, akun, daftarId, eventId) {
  gEventAdm(akun);
  return hadirCatat(env, akun, daftarId, eventId);
}
/* ---- pembuat event anggota (REKOMENDASI-150 nomor 55): catat hadir dan tutup HANYA untuk event tayang miliknya ---- */
const MILIK_EV = "EXISTS (SELECT 1 FROM event_usul WHERE slug = ?1 AND akun_id = ?2 AND status = 'tayang')";
export async function eventPembuat(env, akun, eventId) {
  gEventMasuk(akun);
  return tanpaTabel(async () => !!(await env.DB.prepare(`SELECT ${MILIK_EV} AS ya`).bind(String(eventId), akun.id).first("ya")));
}
/** { slug: { ditutup, disahkan, hadir } } event tayang buatan akun ini. */
export async function eventKelolaSaya(env, akun) {
  gEventMasuk(akun);
  const r = await tanpaTabel(() => env.DB.prepare(`SELECT u.slug, t.ditutup, ${DISAHKAN}, (SELECT count(*) FROM event_hadir h WHERE h.event_id = u.slug) AS hadir
    FROM event_usul u LEFT JOIN event_tutup t ON t.event_id = u.slug WHERE u.akun_id = ? AND u.status = 'tayang'`).bind(akun.id).all(), true);
  return Object.fromEntries((r?.results ?? []).map(({ slug, disahkan, ...x }) => [slug, { ...x, disahkan: !!disahkan }]));
}
export async function eventHadirPembuat(env, akun, daftarId, eventId) {
  if (!(await eventPembuat(env, akun, eventId))) throw tolak("event: bukan pembuat acara");
  return hadirCatat(env, akun, daftarId, eventId, true);
}
// Pembuat hanya membuka penutupannya sendiri; penutupan oleh METI tidak bisa dibuka atau ditimpa. { ditutup, dikunci }.
export async function eventTutupPembuat(env, akun, eventId, tutup) {
  if (!(await eventPembuat(env, akun, eventId))) throw tolak("event: bukan pembuat acara");
  return tanpaTabel(async () => {
    const id = String(eventId);
    await env.DB.batch([
      tutup ? env.DB.prepare("INSERT OR IGNORE INTO event_tutup (event_id, oleh) VALUES (?, ?)").bind(id, akun.id) : env.DB.prepare("DELETE FROM event_tutup WHERE event_id = ? AND oleh = ?").bind(id, akun.id),
      jejakAdm(env, akun, "ubah", "event_tutup", id, tutup ? "acara ditutup pembuat" : "pembuat membuka lagi"),
    ]);
    const r = await env.DB.prepare("SELECT ditutup, oleh FROM event_tutup WHERE event_id = ?").bind(id).first();
    return { ditutup: r?.ditutup ?? null, dikunci: !!r && r.oleh !== akun.id };
  });
}
// Tanpa penjaga peran: pemanggil (eventHadirCatat, ruangHadirCatat di ruang_acara.js) WAJIB sudah memeriksa haknya. Tidak diekspor ulang oleh hak.js.
// hanyaBuka (pembuat acara): tidak menambah hadir pada acara yang sudah ditutup, supaya tidak ada sertifikat yang lolos dari tinjauan.
export function hadirCatat(env, akun, daftarId, eventId, hanyaBuka = false) {
  return tanpaTabel(async () => {
    let ins;
    try { ins = await env.DB.prepare(`INSERT OR IGNORE INTO event_hadir (daftar_id, event_id, oleh) SELECT ?1, ?2, ?3${hanyaBuka ? " WHERE NOT EXISTS (SELECT 1 FROM event_tutup WHERE event_id = ?2)" : ""}`).bind(Number(daftarId), String(eventId), akun.id).run(); }
    catch (e) { if (/tidak boleh/i.test(String(e?.message) + String(e?.cause?.message))) return false; throw terjemah(e); }
    const baru = ins.meta.changes > 0;
    const r = await env.DB.prepare("SELECT hadir_pada FROM event_hadir WHERE daftar_id = ?").bind(Number(daftarId)).first();
    if (!r) return hanyaBuka ? { ditutup: true } : false;
    if (baru) await jejakAdm(env, akun, "tinjau", "event_hadir", daftarId, "hadir " + String(eventId)).run();
    return { baru, hadir_pada: r.hadir_pada };
  });
}

// Tutup (atau buka lagi) acara: sertifikat dan survei terbuka hanya selama baris ini ada.
export async function eventTutupAtur(env, akun, eventId, tutup) {
  gEventAdm(akun);
  return tanpaTabel(async () => {
    const id = String(eventId);
    await env.DB.batch([
      // admin yang menutup acara yang sudah ditutup pembuat = mengesahkan sertifikat
      tutup ? env.DB.prepare("INSERT INTO event_tutup (event_id, oleh) VALUES (?, ?) ON CONFLICT (event_id) DO UPDATE SET oleh = excluded.oleh").bind(id, akun.id) : env.DB.prepare("DELETE FROM event_tutup WHERE event_id = ?").bind(id),
      jejakAdm(env, akun, "ubah", "event_tutup", id, tutup ? "acara ditutup" : "acara dibuka lagi"),
    ]);
    const r = await env.DB.prepare("SELECT ditutup FROM event_tutup WHERE event_id = ?").bind(id).first();
    return { ditutup: r?.ditutup ?? null };
  });
}

/** Murni: { puas, relevan, selenggara, minat } bulat 1-5, tanpa kunci lain; selain itu galat 422. */
export function periksaSurveiEvent(d) {
  if (!d || typeof d !== "object" || Array.isArray(d)) throw salah("jawaban tidak sah");
  const kunci = Object.keys(d);
  if (kunci.length !== BUTIR_SURVEI_EVENT.length || kunci.some((k) => !BUTIR_SURVEI_EVENT.includes(k))) throw salah("butir tidak sah");
  for (const k of BUTIR_SURVEI_EVENT) if (!Number.isInteger(d[k]) || d[k] < 1 || d[k] > 5) throw salah("nilai butir tidak sah");
  return d;
}
// Simpan jawaban survei akun ini (akun dari sesi). Ganda = 409 (PRIMARY KEY); belum hadir atau acara belum ditutup = 409 (trigger). Jejak tanpa nilai.
export async function eventSurveiJawab(env, akun, eventId, d) {
  gEventMasuk(akun);
  periksaSurveiEvent(d);
  return tanpaTabel(async () => {
    try {
      await env.DB.batch([
        env.DB.prepare(`INSERT INTO event_survei (event_id, akun_id, ${KOL_SURVEI_EVENT.join(", ")}) VALUES (?, ?, ?, ?, ?, ?)`).bind(String(eventId), akun.id, ...BUTIR_SURVEI_EVENT.map((k) => d[k])),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, 'kirim', 'event_survei', ?, ?)")
          .bind(akun.id, akun.peran, String(eventId).slice(0, 80), JSON.stringify({ ringkas: "jawab survei acara" })),
      ]);
      return { ok: true };
    } catch (e) { throw terjemah(e); }
  });
}

// Laporan satu acara untuk admin: pendaftaran, hadir, agregat survei, dan kunjungan. Tidak ada baris per orang.
// Survei dengan n < N_MIN_KEYAKINAN hanya mengembalikan n. Kunjungan: statistik hanya mencatat SEMUA halaman /event/* bersama
// (lalin.jalurBersih membuang slug), jadi angkanya untuk seluruh acara, bukan acara ini; klik ke sponsor tidak pernah dicatat.
export async function eventLaporan(env, akun, eventId, sekarang = Date.now()) {
  gEventAdm(akun);
  return tanpaTabel(async () => {
    const id = String(eventId);
    const [d, h, t, s] = await env.DB.batch([
      env.DB.prepare("SELECT count(*) AS pendaftaran, coalesce(sum(jumlah), 0) AS orang FROM event_daftar WHERE event_id = ? AND status = 'terdaftar'").bind(id),
      env.DB.prepare("SELECT count(*) AS n FROM event_hadir WHERE event_id = ?").bind(id),
      env.DB.prepare(`SELECT t.ditutup, ${DISAHKAN} FROM event_tutup t WHERE t.event_id = ?`).bind(id),
      env.DB.prepare(`SELECT count(*) AS n, ${KOL_SURVEI_EVENT.map((c) => `AVG(${c}) AS ${c}`).join(", ")} FROM event_survei WHERE event_id = ?`).bind(id),
    ]);
    const sv = s.results[0], n = sv?.n ?? 0;
    const dari = tglLalin(sekarang - 29 * HARI_MS);
    const k = await tanpaTabel(async () => (await env.DB.prepare("SELECT coalesce(sum(n), 0) AS n FROM lalin WHERE dim = 'halaman' AND kunci = '/event/*' AND tgl >= ?").bind(dari).first()).n);
    return {
      pendaftaran: d.results[0].pendaftaran, orang: d.results[0].orang, hadir: h.results[0].n, ditutup: t.results[0]?.ditutup ?? null, tinjauan: !!t.results[0] && !t.results[0].disahkan,
      survei: n < N_MIN_KEYAKINAN ? { n, tersembunyi: true } : { n, tersembunyi: false, rata: Object.fromEntries(BUTIR_SURVEI_EVENT.map((b) => [b, Math.round(sv["k_" + b] * 10) / 10])) },
      kunjungan_semua_acara: k == null ? null : { n: k, dari },
    };
  });
}
