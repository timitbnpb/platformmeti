// src/hak/sekretariat.js: pintu D1 sekretariat (0086): surat serial, wewenang dan persetujuan, kode verifikasi, perwakilan, barang,
// akun resmi, laporan. Rute di src/sekretariat.js. Modul lain hanya mengimpor ../hak.js.
import { gerbangAdm, jejakAdm, mk, salah, tanpaTabel, terjemah, tolak } from "./inti.js";

const DALAM = ["pengurus", "admin", "super"];
const adm = (a) => a?.peran === "admin" || a?.peran === "super";
const jalan = (fn) => tanpaTabel(async () => { try { return await fn(); } catch (e) { throw terjemah(e); } });
const baca = (env, sql, ...b) => jalan(async () => (await env.DB.prepare(sql).bind(...b).all()).results);
const HARI = "date('now', '+7 hours')";
const jejakBila = (env, akun, aksi, tabel, id, ringkas) => env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, ?, ?, ?, ? WHERE changes() > 0")
  .bind(akun.id, akun.peran, aksi, tabel, String(id), JSON.stringify({ ringkas }));

/* ---------- surat serial (butir 2) ---------- */
// Semua draf, tautannya, dan jejak dalam satu batch.
export async function surSerialBuat(env, akun, perihal, drafs) {
  gerbangAdm(akun);
  const kol = ["deret", "jenis", "tanggal", "perihal", "kepada", "tembusan", "isi", "teks", "templat", "penanda", "sifat", "akses", "acara", "unit", "perlu_jawab", "batas_jawab"];
  const SERIAL = "(SELECT MAX(id) FROM srt_serial WHERE oleh = ?)";
  return jalan(async () => {
    const r = await env.DB.batch([
      env.DB.prepare("INSERT INTO srt_serial (perihal, oleh) VALUES (?, ?)").bind(perihal, akun.id),
      ...drafs.flatMap((d) => [
        env.DB.prepare(`INSERT INTO srt_keluar (${kol.join(", ")}, pembuat, penyunting) VALUES (${kol.map(() => "?").join(", ")}, ?, ?)`)
          .bind(...kol.map((k) => (["kepada", "tembusan", "isi", "penanda"].includes(k) ? JSON.stringify(d[k]) : d[k] ?? null)), akun.id, akun.id),
        env.DB.prepare(`INSERT INTO srt_serial_surat (serial_id, keluar_id) VALUES (${SERIAL}, last_insert_rowid())`).bind(akun.id),
      ]),
      env.DB.prepare(`INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, 'tambah', 'srt_serial', ${SERIAL}, ?)`).bind(akun.id, akun.peran, akun.id, JSON.stringify({ ringkas: `surat serial, ${drafs.length} draf` })),
    ]);
    return { id: r[0].meta.last_row_id, jumlah: drafs.length };
  });
}
export async function surSerialDaftar(env, akun) {
  gerbangAdm(akun);
  return baca(env, `SELECT s.id, s.perihal, s.dibuat, COUNT(x.keluar_id) AS jumlah, SUM(k.status = 'draf') AS draf, SUM(k.nomor IS NOT NULL) AS bernomor
    FROM srt_serial s JOIN srt_serial_surat x ON x.serial_id = s.id JOIN srt_keluar k ON k.id = x.keluar_id GROUP BY s.id ORDER BY s.id DESC LIMIT 100`);
}
export async function surSerialSurat(env, akun, id) {
  gerbangAdm(akun);
  return (await baca(env, "SELECT k.id, k.kepada, k.tanggal, k.nomor, k.status, k.versi FROM srt_serial_surat x JOIN srt_keluar k ON k.id = x.keluar_id WHERE x.serial_id = ? ORDER BY k.id", id))
    .map((x) => ({ ...x, kepada: JSON.parse(x.kepada) }));
}
// Hanya yang masih draf; yang sudah diperiksa atau bernomor dibiarkan.
export async function surSerialTanggal(env, akun, id, tanggal) {
  gerbangAdm(akun);
  return jalan(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare("UPDATE srt_keluar SET tanggal = ?, penyunting = ?, versi = versi + 1, diubah = unixepoch() WHERE status = 'draf' AND id IN (SELECT keluar_id FROM srt_serial_surat WHERE serial_id = ?)").bind(tanggal, akun.id, id),
      jejakBila(env, akun, "ubah", "srt_serial", id, "ganti tanggal draf"),
    ]);
    const total = await env.DB.prepare("SELECT COUNT(*) AS n FROM srt_serial_surat WHERE serial_id = ?").bind(id).first("n");
    if (!total) throw mk("tidak_ditemukan", 404, "serial tidak ada");
    return { diubah: r.meta.changes, dilewati: total - r.meta.changes };
  });
}

/* ---------- perlu tindakan (butir 3, 4) ---------- */
export async function surTindakan(env, akun, hari = 7) {
  gerbangAdm(akun);
  const [kirim, masuk, disp] = await Promise.all([
    baca(env, `SELECT id, nomor, perihal, tgl_kirim, sifat, CAST(julianday(${HARI}) - julianday(tgl_kirim) AS INTEGER) AS hari FROM srt_keluar
      WHERE status = 'terkirim' AND asal = 'sistem' AND perlu_jawab = 1 AND tgl_kirim <= date(${HARI}, ?) ORDER BY tgl_kirim LIMIT 500`, `-${hari} days`),
    baca(env, `SELECT id, agenda, perihal, batas_jawab, sifat FROM srt_masuk WHERE status <> 'selesai' AND perlu_jawab = 1 AND batas_jawab IS NOT NULL AND batas_jawab <= date(${HARI}, '+3 days') ORDER BY batas_jawab LIMIT 500`),
    baca(env, `SELECT d.id, d.masuk_id, d.nomor, d.kepada_nama, d.batas, m.perihal FROM srt_disposisi d JOIN srt_masuk m ON m.id = d.masuk_id WHERE d.status <> 'selesai' AND d.batas < ${HARI} ORDER BY d.batas LIMIT 500`),
  ]);
  return { belum_dijawab: kirim, masuk_mendekati_batas: masuk, disposisi_lewat: disp };
}

/* ---------- wewenang dan persetujuan (butir 5) ---------- */
const BERLAKU = `w.dicabut IS NULL AND ${HARI} >= w.mulai AND (w.selesai IS NULL OR ${HARI} <= w.selesai)`;
const pegang = (env, akunId) => jalan(() => env.DB.prepare(`SELECT w.id, w.jenis FROM srt_wewenang w WHERE w.akun_id = ? AND ${BERLAKU} ORDER BY w.jenis = 'utama' DESC, w.id DESC`).bind(akunId).first());
const gerbangDalam = (akun) => gerbangAdm(akun, DALAM);
export async function wewenangDaftar(env, akun) {
  gerbangDalam(akun);
  const saya = await pegang(env, akun.id);
  if (!adm(akun) && !saya) throw tolak("wewenang: bukan admin atau pemegang");
  return { saya: saya?.jenis ?? null, baris: await baca(env, `SELECT w.id, w.jenis, w.akun_id, a.nama, w.mulai, w.selesai, w.alasan, w.dicabut, w.dibuat, b.nama AS dibuat_nama, (${BERLAKU}) AS berlaku
    FROM srt_wewenang w JOIN akun a ON a.id = w.akun_id JOIN akun b ON b.id = w.dibuat_oleh ORDER BY w.id DESC LIMIT 100`) };
}
// Utama ditetapkan super; pengganti oleh super atau Ketua Umum yang berlaku hari ini.
export async function wewenangTambah(env, akun, d) {
  gerbangDalam(akun);
  if (akun.peran !== "super" && !(d.jenis === "pengganti" && (await pegang(env, akun.id))?.jenis === "utama")) throw tolak("wewenang: tidak berhak menunjuk");
  return jalan(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare("INSERT INTO srt_wewenang (jenis, akun_id, mulai, selesai, alasan, dibuat_oleh) SELECT ?, id, ?, ?, ?, ? FROM akun WHERE id = ? AND status = 'aktif' AND peran IN ('pengurus','admin','super')")
        .bind(d.jenis, d.mulai, d.selesai, d.alasan, akun.id, d.akun_id),
      jejakBila(env, akun, "tambah", "srt_wewenang", d.akun_id, `${d.jenis} ${d.mulai} sampai ${d.selesai ?? "seterusnya"}`),
    ]);
    if (!r.meta.changes) throw salah("akun bukan pengurus atau admin aktif");
    return { id: r.meta.last_row_id };
  });
}
export async function wewenangCabut(env, akun, id) {
  gerbangDalam(akun);
  const utama = (await pegang(env, akun.id))?.jenis === "utama";
  if (akun.peran !== "super" && !utama) throw tolak("wewenang: tidak berhak mencabut");
  return jalan(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare("UPDATE srt_wewenang SET dicabut = unixepoch() WHERE id = ? AND dicabut IS NULL AND (jenis = 'pengganti' OR ? = 1)").bind(id, akun.peran === "super" ? 1 : 0),
      jejakBila(env, akun, "cabut", "srt_wewenang", id, "dicabut"),
    ]);
    return r.meta.changes > 0;
  });
}
// Antrean: surat KU dan SK berstatus diperiksa yang versinya belum diputus. Pemegang wewenang melihat juga yang Rahasia.
export async function setujuAntrean(env, akun) {
  gerbangDalam(akun);
  const saya = await pegang(env, akun.id);
  if (!adm(akun) && !saya) throw tolak("persetujuan: bukan admin atau pemegang");
  const baris = await baca(env, `SELECT k.id, k.versi, k.deret, k.jenis, k.tanggal, k.perihal, k.kepada, k.teks, k.sifat, (k.pembuat = ?1 OR k.penyunting = ?1) AS milik_saya
    FROM srt_keluar k WHERE k.status = 'diperiksa' AND k.deret IN ('KU','SK') AND NOT EXISTS (SELECT 1 FROM srt_setuju s WHERE s.keluar_id = k.id AND s.versi = k.versi) ORDER BY k.id LIMIT 200`, akun.id);
  return { saya: saya?.jenis ?? null, baris: baris.map((x) => ({ ...x, kepada: JSON.parse(x.kepada), milik_saya: !!x.milik_saya })) };
}
// null = surat tidak di antrean (status atau versi berubah, atau sudah diputus). Tolak mengembalikan surat ke draf.
export async function setujuPutus(env, akun, id, versi, putusan, catatan) {
  gerbangDalam(akun);
  const saya = await pegang(env, akun.id);
  if (!saya) throw tolak("persetujuan: tidak memegang wewenang hari ini");
  return jalan(async () => {
    const k = await env.DB.prepare("SELECT pembuat, penyunting FROM srt_keluar WHERE id = ? AND versi = ? AND status = 'diperiksa' AND NOT EXISTS (SELECT 1 FROM srt_setuju s WHERE s.keluar_id = srt_keluar.id AND s.versi = srt_keluar.versi)").bind(id, versi).first();
    if (!k) return null;
    if (k.pembuat === akun.id || k.penyunting === akun.id) return { sendiri: true };
    await env.DB.batch([
      env.DB.prepare("INSERT INTO srt_setuju (keluar_id, versi, putusan, oleh, sebagai, wewenang_id, catatan) SELECT id, versi, ?, ?, ?, ?, ? FROM srt_keluar WHERE id = ? AND versi = ? AND status = 'diperiksa'")
        .bind(putusan, akun.id, saya.jenis, saya.id, catatan, id, versi),
      jejakBila(env, akun, "tinjau", "srt_keluar", id, `${putusan === "setuju" ? "disetujui" : "ditolak"} sebagai ${saya.jenis}`),
      ...(putusan === "tolak" ? [env.DB.prepare("UPDATE srt_keluar SET status = 'draf', pemeriksa = NULL, diperiksa_pada = NULL, versi = versi + 1 WHERE id = ? AND versi = ? AND status = 'diperiksa'").bind(id, versi)] : []),
    ]);
    return { ok: true, sebagai: saya.jenis };
  });
}
// Dipakai sebelum memberi nomor supaya pesannya jelas; penegaknya trigger srt_keluar_persetujuan. 0086 belum ada = tidak disyaratkan.
export async function surBelumDisetujui(env, akun, id, versi) {
  gerbangAdm(akun);
  return !!(await tanpaTabel(async () => env.DB.prepare(`SELECT 1 AS x FROM srt_keluar k WHERE k.id = ? AND k.versi = ? AND k.deret IN ('KU','SK')
    AND EXISTS (SELECT 1 FROM srt_wewenang w WHERE w.jenis = 'utama' AND w.dicabut IS NULL AND w.mulai <= ${HARI})
    AND NOT EXISTS (SELECT 1 FROM srt_setuju s WHERE s.keluar_id = k.id AND s.versi = k.versi AND s.putusan = 'setuju')`).bind(id, versi).first(), true));
}

/* ---------- kode verifikasi (butir 6) ---------- */
// Satu kode tetap per surat bernomor. null = surat belum bernomor atau tidak ada.
export async function surKode(env, akun, id, kodeBaru) {
  gerbangAdm(akun);
  return jalan(async () => {
    await env.DB.batch([
      env.DB.prepare("INSERT OR IGNORE INTO srt_kode (keluar_id, kode, oleh) SELECT id, ?, ? FROM srt_keluar WHERE id = ? AND nomor IS NOT NULL").bind(kodeBaru, akun.id, id),
      jejakBila(env, akun, "tambah", "srt_kode", id, "kode verifikasi"),
    ]);
    return env.DB.prepare("SELECT kode FROM srt_kode WHERE keluar_id = ?").bind(id).first("kode");
  });
}
// Tanpa sesi: hanya empat hal; perihal surat rahasia tidak pernah keluar.
export async function surVerifikasi(env, kode) {
  return jalan(() => env.DB.prepare(`SELECT k.nomor, k.tanggal, CASE WHEN k.sifat = 'rahasia' THEN NULL ELSE k.perihal END AS perihal, k.status
    FROM srt_kode c JOIN srt_keluar k ON k.id = c.keluar_id WHERE c.kode = ? AND k.nomor IS NOT NULL`).bind(kode).first());
}

/* ---------- perwakilan (butir 8) ---------- */
export const KOL_WAKIL = ["judul", "masuk_id", "tanggal", "selesai", "jam", "zona", "tempat", "batas_jawab", "wakil_akun", "wakil_nama", "cadangan_akun", "cadangan_nama", "tugas_id", "status"];
const PILIH_WAKIL = `w.id, ${KOL_WAKIL.map((k) => "w." + k).join(", ")}, w.laporan, w.laporan_pada,
  COALESCE(a.nama, w.wakil_nama) AS wakil, COALESCE(c.nama, w.cadangan_nama) AS cadangan FROM srt_wakil w LEFT JOIN akun a ON a.id = w.wakil_akun LEFT JOIN akun c ON c.id = w.cadangan_akun`;
// Admin: semua. Selain itu hanya yang menunjuk dirinya sebagai wakil atau cadangan.
export async function wakilDaftar(env, akun, status = null) {
  gerbangDalam(akun);
  return baca(env, `SELECT ${PILIH_WAKIL} WHERE (?1 = 1 OR w.wakil_akun = ?2 OR w.cadangan_akun = ?2) AND (?3 IS NULL OR w.status = ?3) ORDER BY w.tanggal DESC, w.id DESC LIMIT 500`, adm(akun) ? 1 : 0, akun.id, status);
}
// Rujukan harus sah: surat masuk ada, surat tugas berjenis tugas.
export async function wakilSimpan(env, akun, id, d) {
  gerbangAdm(akun);
  return jalan(async () => {
    if (d.masuk_id && !(await env.DB.prepare("SELECT 1 AS x FROM srt_masuk WHERE id = ?").bind(d.masuk_id).first())) throw salah("masuk_id");
    if (d.tugas_id && !(await env.DB.prepare("SELECT 1 AS x FROM srt_keluar WHERE id = ? AND jenis = 'tugas'").bind(d.tugas_id).first())) throw salah("tugas_id");
    const kol = KOL_WAKIL.filter((k) => k in d), nilai = kol.map((k) => d[k]);
    const [r] = await env.DB.batch([
      id == null
        ? env.DB.prepare(`INSERT INTO srt_wakil (${kol.join(", ")}, oleh) VALUES (${kol.map(() => "?").join(", ")}, ?)`).bind(...nilai, akun.id)
        : env.DB.prepare(`UPDATE srt_wakil SET ${kol.map((k) => k + " = ?").join(", ")}, diubah = unixepoch() WHERE id = ?`).bind(...nilai, id),
      jejakBila(env, akun, id == null ? "tambah" : "ubah", "srt_wakil", id ?? "baru", "perwakilan"),
    ]);
    return r.meta.changes ? (id ?? r.meta.last_row_id) : null;
  });
}
export async function wakilLapor(env, akun, id, laporan) {
  gerbangDalam(akun);
  return jalan(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare("UPDATE srt_wakil SET laporan = ?1, laporan_oleh = ?2, laporan_pada = unixepoch(), status = 'selesai', diubah = unixepoch() WHERE id = ?3 AND status <> 'batal' AND (?4 = 1 OR wakil_akun = ?2 OR cadangan_akun = ?2)").bind(laporan, akun.id, id, adm(akun) ? 1 : 0),
      jejakBila(env, akun, "ubah", "srt_wakil", id, "laporan hasil"),
    ]);
    return r.meta.changes > 0;
  });
}

/* ---------- barang (butir 13) ---------- */
const SISA = "(SELECT COALESCE(SUM(CASE jenis WHEN 'masuk' THEN jumlah ELSE -jumlah END), 0) FROM sek_mutasi WHERE barang_id = b.id)";
export async function barangDaftar(env, akun) {
  gerbangAdm(akun);
  return baca(env, `SELECT b.id, b.nama, b.satuan, b.catatan, ${SISA} AS sisa FROM sek_barang b ORDER BY b.nama LIMIT 1000`);
}
export async function barangMutasi(env, akun, id) {
  gerbangAdm(akun);
  const [barang] = await baca(env, `SELECT b.id, b.nama, b.satuan, b.catatan, ${SISA} AS sisa FROM sek_barang b WHERE b.id = ?`, id);
  return barang ? { barang, mutasi: await baca(env, "SELECT m.id, m.jenis, m.jumlah, m.penerima, m.tanggal, m.catatan, a.nama AS oleh_nama FROM sek_mutasi m LEFT JOIN akun a ON a.id = m.oleh WHERE m.barang_id = ? ORDER BY m.id DESC LIMIT 1000", id) } : null;
}
export async function barangTambah(env, akun, d) {
  gerbangAdm(akun);
  return jalan(async () => {
    const r = await env.DB.prepare("INSERT INTO sek_barang (nama, satuan, catatan) VALUES (?, ?, ?)").bind(d.nama, d.satuan, d.catatan ?? null).run();
    await jejakAdm(env, akun, "tambah", "sek_barang", r.meta.last_row_id, "barang baru").run();
    return r.meta.last_row_id;
  });
}
// false = barang tidak ada. Stok minus ditolak trigger (409).
export async function mutasiTambah(env, akun, barangId, d) {
  gerbangAdm(akun);
  return jalan(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare("INSERT INTO sek_mutasi (barang_id, jenis, jumlah, penerima, tanggal, catatan, oleh) SELECT id, ?, ?, ?, ?, ?, ? FROM sek_barang WHERE id = ?")
        .bind(d.jenis, d.jumlah, d.penerima ?? null, d.tanggal, d.catatan ?? null, akun.id, barangId),
      jejakBila(env, akun, "tambah", "sek_mutasi", barangId, `${d.jenis} ${d.jumlah}`),
    ]);
    return r.meta.changes > 0;
  });
}

/* ---------- akun resmi (butir 96): tanpa kolom rahasia ---------- */
export const KOL_AKUN_RESMI = ["layanan", "pengenal", "url", "pemegang", "cadangan", "dua_langkah", "pemulihan", "catatan", "diperiksa", "aktif"];
export async function akunResmiDaftar(env, akun) {
  gerbangAdm(akun);
  return baca(env, `SELECT id, ${KOL_AKUN_RESMI.join(", ")}, diubah FROM sek_akun ORDER BY aktif DESC, layanan LIMIT 500`);
}
export async function akunResmiSimpan(env, akun, id, d) {
  gerbangAdm(akun);
  const kol = KOL_AKUN_RESMI.filter((k) => k in d), nilai = kol.map((k) => d[k]);
  return jalan(async () => {
    const [r] = await env.DB.batch([
      id == null
        ? env.DB.prepare(`INSERT INTO sek_akun (${kol.join(", ")}, oleh) VALUES (${kol.map(() => "?").join(", ")}, ?)`).bind(...nilai, akun.id)
        : env.DB.prepare(`UPDATE sek_akun SET ${kol.map((k) => k + " = ?").join(", ")}, oleh = ?, diubah = unixepoch() WHERE id = ?`).bind(...nilai, akun.id, id),
      jejakBila(env, akun, id == null ? "tambah" : "ubah", "sek_akun", id ?? "baru", "kolom: " + kol.join(", ")),
    ]);
    return r.meta.changes ? (id ?? r.meta.last_row_id) : null;
  });
}

/* ---------- laporan triwulan dan ringkasan (butir 14, 90) ---------- */
// Angka dan judul kegiatan untuk rentang tanggal. Tanpa nama orang; surat Rahasia tidak dihitung maupun disebut.
// Sumber yang tabelnya belum ada dilewati (null).
export async function rekapRentang(env, akun, dari, sampai) {
  gerbangAdm(akun);
  const q = (sql, ...b) => tanpaTabel(async () => (await env.DB.prepare(sql).bind(...b).all()).results, true);
  const TIDAK_RAHASIA = "sifat <> 'rahasia'";
  const [masuk, keluar, perihal, disposisi, tunggu, ruang, agenda, proker, tugas] = await Promise.all([
    q(`SELECT COUNT(*) AS n, COALESCE(SUM(status <> 'selesai'), 0) AS terbuka FROM srt_masuk WHERE ${TIDAK_RAHASIA} AND diterima BETWEEN ? AND ?`, dari, sampai),
    q(`SELECT COUNT(*) AS n FROM srt_keluar WHERE ${TIDAK_RAHASIA} AND status IN ('bernomor','terkirim','dijawab') AND tanggal BETWEEN ? AND ?`, dari, sampai),
    q(`SELECT nomor, tanggal, perihal FROM srt_keluar WHERE ${TIDAK_RAHASIA} AND status IN ('bernomor','terkirim','dijawab') AND tanggal BETWEEN ? AND ? ORDER BY tanggal, id LIMIT 200`, dari, sampai),
    q(`SELECT COUNT(*) AS n FROM srt_disposisi d JOIN srt_masuk m ON m.id = d.masuk_id WHERE m.${TIDAK_RAHASIA} AND d.status <> 'selesai'`),
    q(`SELECT COUNT(*) AS n FROM srt_keluar WHERE ${TIDAK_RAHASIA} AND asal = 'sistem' AND perlu_jawab = 1 AND status = 'terkirim' AND tgl_kirim <= date(${HARI}, '-7 days')`),
    q("SELECT nama AS judul, substr(mulai, 1, 10) AS tanggal FROM acara_ruang WHERE akses <> 'panitia' AND status IN ('dikonfirmasi','berlangsung','selesai') AND substr(mulai, 1, 10) BETWEEN ? AND ? ORDER BY mulai LIMIT 100", dari, sampai),
    q("SELECT judul, tanggal, jenis FROM agenda_kegiatan WHERE tanggal BETWEEN ? AND ? ORDER BY tanggal LIMIT 100", dari, sampai),
    q("SELECT unit, judul FROM proker WHERE status = 'selesai' AND date(COALESCE(diubah, waktu), 'unixepoch', '+7 hours') BETWEEN ? AND ? ORDER BY unit LIMIT 100", dari, sampai),
    q(`SELECT COUNT(*) AS n, COALESCE(SUM(tenggat < ${HARI}), 0) AS lewat FROM acara_tugas WHERE status IN ('belum','dikerjakan')`),
  ]);
  return { masuk: masuk?.[0] ?? null, keluar: keluar?.[0] ?? null, perihal: perihal ?? [], disposisi: disposisi?.[0] ?? null, tunggu: tunggu?.[0] ?? null, acara: ruang ?? [], agenda: agenda ?? [], proker: proker ?? [], tugas: tugas?.[0] ?? null };
}
export async function laporanDaftar(env, akun) {
  gerbangDalam(akun);
  return baca(env, "SELECT tahun, triwulan, status, isi, diubah FROM sek_laporan WHERE ?1 = 1 OR status = 'terbit' ORDER BY tahun DESC, triwulan DESC LIMIT 100", adm(akun) ? 1 : 0);
}
// false = sudah terbit (tidak ditimpa).
export async function laporanSimpan(env, akun, tahun, triwulan, isi, status) {
  gerbangAdm(akun);
  return jalan(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare(`INSERT INTO sek_laporan (tahun, triwulan, isi, status, oleh) VALUES (?, ?, ?, ?, ?)
        ON CONFLICT (tahun, triwulan) DO UPDATE SET isi = excluded.isi, status = excluded.status, oleh = excluded.oleh, diubah = unixepoch() WHERE sek_laporan.status = 'draf'`).bind(tahun, triwulan, isi, status, akun.id),
      jejakBila(env, akun, "ubah", "sek_laporan", `${tahun}-${triwulan}`, status),
    ]);
    return r.meta.changes > 0;
  });
}
