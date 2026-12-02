// src/hak/surel_keluar.js: fungsi domain surel_keluar di balik pintu D1 hak.js. Dipecah dari hak.js (butir 41) tanpa mengubah perilaku; modul lain hanya mengimpor ../hak.js.
import { RE_ID, boleh, gDaftar, gerbangAdm, kini, salah, sistem, tanpaTabel, terjemah, tolak } from "./inti.js";
import { RE_REF_KIRIM } from "./akademi.js";

/* ===================== Lencana, laporan warga, surel keluar (0041_lencana_laporan_surel.sql, F65-213..216) ===================== */
// Lencana yang disetujui untuk satu organisasi: jenis, uraian, tautan bukti, tanggal putusan, nama peninjau (admin). Tanpa data pengirim.
export async function lencanaOrganisasi(env, akun, organisasiId) {
  gDaftar(akun, "lencana", "baca");
  if (!RE_REF_KIRIM.test(String(organisasiId))) throw salah("organisasi tidak sah");
  return tanpaTabel(async () => (await env.DB.prepare("SELECT l.id, l.jenis, l.uraian, l.bukti_url, l.diputus_pada, a.nama AS peninjau FROM lencana l LEFT JOIN akun a ON a.id = l.diputus_oleh WHERE l.organisasi_id = ? AND l.status = 'disetujui' ORDER BY l.jenis").bind(organisasiId).all()).results);
}
// Laporan warga yang disetujui untuk satu proyek: isi dan tanggal saja. Nama pelapor tidak pernah keluar.
export async function laporanProyek(env, akun, proyekId) {
  gDaftar(akun, "laporan_warga", "baca");
  if (!RE_REF_KIRIM.test(String(proyekId))) throw salah("proyek tidak sah");
  return tanpaTabel(async () => (await env.DB.prepare("SELECT id, isi, dibuat, diputus_pada FROM laporan_warga WHERE proyek_id = ? AND status = 'disetujui' ORDER BY id DESC LIMIT 50").bind(proyekId).all()).results);
}

// ---- surel keluar. Platform ini TIDAK mengirim surel (K19). Yang ada hanya antrean (daftar yang akan dikirim) dan draf buletin.
export const PLAFON_PENGINGAT = 200; // paling banyak sekian akun diproses per jalan cron; sisanya giliran hari berikutnya (urut yang paling lama tidak diantrekan)
const gSurelKeluar = (akun) => { const r = boleh(akun?.peran, "baca", "surel_keluar", undefined, akun); if (!r.ok) throw tolak(r.alasan); };

// Jalur sistem (cron, tanpa akun): akun aktif yang memilih pengingat untuk minimal satu hal yang MASIH diikuti, dan surelnya tidak berhenti langganan.
async function pengingatCalon(env, batas = PLAFON_PENGINGAT) {
  const n = Math.min(Math.max(Number(batas) || 0, 1), PLAFON_PENGINGAT);
  return tanpaTabel(async () => {
    const a = (await env.DB.prepare(`SELECT a.id, a.peran, a.nama, a.bahasa, coalesce(p.terakhir, 0) AS terakhir FROM akun a LEFT JOIN surel_penanda p ON p.akun_id = a.id
      WHERE a.status = 'aktif'
        AND EXISTS (SELECT 1 FROM ikuti_surel s JOIN ikuti i ON i.akun_id = s.akun_id AND i.jenis = s.jenis AND i.ref = s.ref WHERE s.akun_id = a.id)
        AND NOT EXISTS (SELECT 1 FROM langganan l WHERE l.surel = lower(a.surel) AND l.status = 'berhenti')
      ORDER BY terakhir, a.id LIMIT ?`).bind(n).all()).results;
    if (!a.length) return [];
    const pilih = (await env.DB.prepare(`SELECT s.akun_id, s.jenis, s.ref FROM ikuti_surel s JOIN ikuti i ON i.akun_id = s.akun_id AND i.jenis = s.jenis AND i.ref = s.ref WHERE s.akun_id IN (${a.map(() => "?").join(",")})`).bind(...a.map((x) => x.id)).all()).results;
    return a.map((x) => ({ ...x, pilihan: pilih.filter((q) => q.akun_id === x.id).map((q) => q.jenis + "|" + q.ref) }));
  });
}
// Akun yang diperiksa tetapi tidak punya butir baru: penanda dimajukan (tidak pernah mundur) supaya gilirannya berputar. Tanpa ini, PLAFON akun terdepan
// yang sepi butir baru menahan akun berikutnya selamanya (tinjauan keamanan 15 Nov 2026). Disisakan sehari ke belakang agar butir bertanggal hari ini tidak terlewat.
async function pengingatLewati(env, akunId, sampai) {
  if (!RE_ID.test(String(akunId)) || !Number.isFinite(sampai)) return { ubah: 0 };
  return tanpaTabel(async () => ({ ubah: (await env.DB.prepare("INSERT INTO surel_penanda (akun_id, terakhir) VALUES (?, ?) ON CONFLICT (akun_id) DO UPDATE SET terakhir = max(terakhir, excluded.terakhir)").bind(Number(akunId), Math.floor(sampai)).run()).meta.changes }));
}
// Antrekan satu pengingat dan majukan penanda, atomik. kunci 'p:<akun>:<tanggal>' unik: paling banyak satu per akun per hari. Hasil { antre: 0 | 1 }.
async function pengingatAntre(env, akunId, tanggal, subjek, isi, sekarang = kini()) {
  if (!RE_ID.test(String(akunId)) || !/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) throw salah("pengingat tidak sah");
  return tanpaTabel(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare("INSERT OR IGNORE INTO surel_antre (jenis, akun_id, kunci, subjek, isi) VALUES ('pengingat', ?, ?, ?, ?)").bind(Number(akunId), `p:${akunId}:${tanggal}`, subjek, isi),
      env.DB.prepare("INSERT INTO surel_penanda (akun_id, terakhir) VALUES (?, ?) ON CONFLICT (akun_id) DO UPDATE SET terakhir = excluded.terakhir").bind(Number(akunId), sekarang),
    ]);
    return { antre: r.meta.changes };
  });
}
// Tautan berhenti satu klik (token diverifikasi rute): semua pilihan pengingat akun dimatikan dan yang masih antre dibatalkan.
async function pengingatMatikan(env, akunId) {
  if (!RE_ID.test(String(akunId))) return { ubah: 0 };
  return tanpaTabel(async () => {
    const [h] = await env.DB.batch([
      env.DB.prepare("DELETE FROM ikuti_surel WHERE akun_id = ?").bind(Number(akunId)),
      env.DB.prepare("UPDATE surel_antre SET status = 'batal' WHERE jenis = 'pengingat' AND akun_id = ? AND status = 'antre'").bind(Number(akunId)),
    ]);
    return { ubah: h.meta.changes };
  });
}
// Draf buletin satu minggu ISO: dibuat sekali (cron atau admin); minggu yang sudah punya draf tidak ditimpa. Hasil { baru: 0 | 1 }.
async function buletinDrafBuat(env, minggu, subjek, isi) {
  if (!/^\d{4}-W\d{2}$/.test(String(minggu))) throw salah("minggu tidak sah");
  return tanpaTabel(async () => ({ baru: (await env.DB.prepare("INSERT OR IGNORE INTO surel_draf (minggu, subjek, isi) VALUES (?, ?, ?)").bind(minggu, subjek, isi).run()).meta.changes }));
}
Object.assign(sistem, { pengingatCalon, pengingatAntre, pengingatLewati, pengingatMatikan, buletinDrafBuat });

// Admin: ringkasan antrean dan daftar draf buletin (terbaru dulu), plus jumlah pelanggan aktif yang AKAN menerima bila disetujui sekarang.
export async function surelKeluarRingkas(env, akun) {
  gSurelKeluar(akun);
  return tanpaTabel(async () => {
    const [a, d, l] = await env.DB.batch([
      env.DB.prepare("SELECT jenis, status, COUNT(*) AS n FROM surel_antre GROUP BY jenis, status"),
      env.DB.prepare("SELECT id, minggu, subjek, isi, status, penerima, dibuat, diputus_pada FROM surel_draf ORDER BY id DESC LIMIT 12"),
      env.DB.prepare("SELECT COUNT(*) AS n FROM langganan WHERE status = 'aktif'"),
    ]);
    return { antre: a.results, draf: d.results, pelanggan_aktif: l.results[0].n };
  });
}
// Putusan admin atas draf: setuju = draf disetujui DAN satu baris antrean per pelanggan aktif (satu batch); batal = draf dibatalkan. Hanya dari status 'draf'.
// Tidak ada jalur lain yang mengantrekan buletin; trigger surel_antre_buletin_sah menolak draf yang belum disetujui.
export async function buletinPutus(env, akun, id, aksi) {
  gSurelKeluar(akun); gerbangAdm(akun);
  if (!["setuju", "batal"].includes(aksi) || !RE_ID.test(String(id))) throw salah("putusan tidak sah");
  return tanpaTabel(async () => {
    try {
      const n = Number(id), t = kini();
      if (aksi === "batal") {
        const [u] = await env.DB.batch([
          env.DB.prepare("UPDATE surel_draf SET status = 'batal', diputus_pada = ?, diputus_oleh = ? WHERE id = ? AND status = 'draf'").bind(t, akun.id, n),
          env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'tinjau', 'surel_draf', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, String(n), JSON.stringify({ ringkas: "buletin batal" })),
        ]);
        return { ubah: u.meta.changes, antre: 0 };
      }
      const [u, , q] = await env.DB.batch([
        env.DB.prepare("UPDATE surel_draf SET status = 'disetujui', diputus_pada = ?, diputus_oleh = ?, penerima = (SELECT COUNT(*) FROM langganan WHERE status = 'aktif') WHERE id = ? AND status = 'draf'").bind(t, akun.id, n),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'tinjau', 'surel_draf', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, String(n), JSON.stringify({ ringkas: "buletin disetujui dan diantrekan" })),
        env.DB.prepare("INSERT OR IGNORE INTO surel_antre (jenis, langganan_id, draf_id, kunci, subjek, isi) SELECT 'buletin', l.id, d.id, 'b:' || d.id || ':' || l.id, d.subjek, d.isi FROM surel_draf d JOIN langganan l ON l.status = 'aktif' WHERE d.id = ? AND d.status = 'disetujui' AND d.diputus_pada = ? AND d.diputus_oleh = ?").bind(n, t, akun.id),
      ]);
      return { ubah: u.meta.changes, antre: u.meta.changes ? q.meta.changes : 0 };
    } catch (e) { throw terjemah(e); }
  });
}
