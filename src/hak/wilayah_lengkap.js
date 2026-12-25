// src/hak/wilayah_lengkap.js: halaman wilayah lengkap (0085): pengurus, laporan kegiatan, angka daerah, arsip dokumen.
// Tulis: admin pusat, atau admin wilayah yang provinsinya (dari lingkupWilayah, tidak pernah dari alamat) sama dengan baris yang disentuh.
import { ADM_HAK, gerbangAdm, gerbangMasuk, jejakAdm, lingkupWilayah, mk, salah, tanpaTabel, terjemah, tolak } from "./inti.js";
import { muatanUnitBaru } from "./unit.js";

export const WILAYAH_DOKUMEN = ["sk", "program", "notulen", "laporan", "lainnya"];
export const LAPORAN_BERKAS_MAKS = 10;
export const ISU_TAHAP = ["usulan", "audiensi", "dijawab", "selesai"];
const HARI_PENGINGAT = 183; // 6 bulan sebelum masa jabatan berakhir (R-11)
const hariIni = () => new Date().toISOString().slice(0, 10);
const tambahHari = (tgl, n) => new Date(Date.parse(tgl) + n * 86400e3).toISOString().slice(0, 10);
const semua = async (env, sql, ...b) => (await env.DB.prepare(sql).bind(...b).all()).results;
const jejak = (env, akun, aksi, tabel, idSql, ikat, ringkas) =>
  env.DB.prepare(`INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, ?, ?, ${idSql}, ? WHERE changes() > 0`)
    .bind(akun.id, akun.peran, aksi, tabel, ...ikat, JSON.stringify({ ringkas: String(ringkas).slice(0, 300) }));
// Satu pernyataan bersyarat + jejaknya, atomik. id null = baris yang baru disisipkan.
async function tulisSatu(env, akun, st, aksi, tabel, id, ringkas) {
  return tanpaTabel(async () => {
    try {
      const [r] = await env.DB.batch([st(), jejak(env, akun, aksi, tabel, id === null ? "CAST(last_insert_rowid() AS TEXT)" : "?", id === null ? [] : [String(id)], ringkas)]);
      return { ubah: r.meta.changes, id: r.meta.last_row_id };
    } catch (e) { throw terjemah(e); }
  });
}

// "pusat" | "wilayah" | false.
export async function wilayahPeran(env, akun, kode) {
  gerbangMasuk(akun);
  if (ADM_HAK.includes(akun.peran)) return "pusat";
  try { return (await lingkupWilayah(env, akun)) === kode ? "wilayah" : false; }
  catch (e) { if (e.status === 403) return false; throw e; }
}
async function wajibKelola(env, akun, kode) {
  const p = await wilayahPeran(env, akun, kode);
  if (!p) throw tolak("wilayah: di luar lingkup provinsi");
  return p;
}
// Boleh mengirim laporan: pengelola, atau pengurus provinsi itu yang masa jabatannya sedang berjalan.
async function bolehLapor(env, akun, kode) {
  if (await wilayahPeran(env, akun, kode)) return true;
  const t = hariIni();
  return !!(await tanpaTabel(() => env.DB.prepare("SELECT 1 AS y FROM wilayah_jabatan WHERE kode_prov = ? AND akun_id = ? AND mulai <= ? AND selesai >= ? LIMIT 1").bind(kode, akun.id, t, t).first(), true));
}

// Dipanggil rute tulis sebelum membaca badan: 403 bila akun tidak berhak di provinsi ini. Fungsi tulis tetap memeriksa ulang.
export async function wilayahWajibHak(env, akun, kode, perlu = "kelola") {
  if (!(perlu === "lapor" ? await bolehLapor(env, akun, kode) : await wilayahPeran(env, akun, kode))) throw tolak("wilayah: di luar lingkup provinsi");
}

/* ---------- baca ---------- */
const SQL_JABATAN = "SELECT id, kode_prov, nama, akun_id, jabatan, bidang, mulai, selesai, sk_id, tampil FROM wilayah_jabatan WHERE kode_prov = ?";
const SQL_LAPORAN = "SELECT l.id, l.kode_prov, l.akun_id, l.judul, l.tanggal, l.tempat, l.ringkasan, l.hasil, l.hadir, l.tindak_lanjut, l.status, l.alasan FROM wilayah_laporan l";
const SQL_BERKAS = "SELECT id, laporan_id, jenis, nama, tipe, ukuran FROM wilayah_laporan_berkas WHERE laporan_id IN (SELECT value FROM json_each(?))";
async function denganBerkas(env, laporan) {
  if (!laporan.length) return laporan;
  const b = await semua(env, SQL_BERKAS + " ORDER BY id", JSON.stringify(laporan.map((x) => x.id)));
  return laporan.map((l) => ({ ...l, berkas: b.filter((x) => x.laporan_id === l.id).map(({ laporan_id, ...x }) => x) }));
}
const tandai = (j) => ({ ...j, berakhir: j.selesai < hariIni(), segera_berakhir: j.selesai >= hariIni() && j.selesai <= tambahHari(hariIni(), HARI_PENGINGAT) });

// Status SK dan lama menunggu (butir 53). Bukti hanya dari dua tempat yang memang bertaut ke provinsi: nomor SK di meti_wilayah (diisi admin pusat)
// dan ajuan pembentukan yang masih berjalan. Register persuratan TIDAK dibaca di sini: surat tidak punya tautan ke provinsi, dan mencocokkan
// nama provinsi di perihal membocorkan surat rahasia atau draf serta salah cocok (Papua dan Papua Barat). menunggu_sejak = tanggal ajuan masuk.
async function statusSk(env, kode) {
  const w = await env.DB.prepare("SELECT status, sk_nomor, sk_tanggal, tgl_pelantikan, masa_bakti FROM meti_wilayah WHERE kode_prov = ?").bind(kode).first();
  const dasar = { nomor: w?.sk_nomor ?? null, tanggal: w?.sk_tanggal ?? null, pelantikan: w?.tgl_pelantikan ?? null, masa_bakti: w?.masa_bakti ?? null, tahap: null, menunggu_sejak: null, menunggu_hari: null };
  if (w?.sk_nomor) return { ...dasar, status: "terbit" };
  const ajuan = await env.DB.prepare("SELECT status, date(waktu, 'unixepoch') AS sejak FROM meti_wilayah_ajuan WHERE kode_prov = ? AND status IN ('diajukan','ditinjau','sk_terbit','pelantikan') ORDER BY CASE status WHEN 'pelantikan' THEN 3 WHEN 'sk_terbit' THEN 2 WHEN 'ditinjau' THEN 1 ELSE 0 END DESC, id LIMIT 1").bind(kode).first();
  const sejak = ajuan?.sejak ?? null;
  if (!sejak && !(w && w.status !== "belum")) return { ...dasar, status: "belum" };
  return { ...dasar, status: "menunggu", tahap: ajuan?.status ?? null, menunggu_sejak: sejak, menunggu_hari: sejak ? Math.max(0, Math.round((Date.parse(hariIni()) - Date.parse(sejak)) / 86400e3)) : null };
}

// Halaman provinsi. semuanya = tampilan kelola (termasuk yang disembunyikan, menunggu, atau ditarik).
export async function wilayahLengkap(env, akun, kode, { semuanya = false } = {}) {
  gerbangMasuk(akun);
  const peran = semuanya ? await wajibKelola(env, akun, kode) : await wilayahPeran(env, akun, kode);
  return tanpaTabel(async () => {
    const [jab, lap, angka, dok, isu, sk] = await Promise.all([
      semua(env, SQL_JABATAN + (semuanya ? "" : " AND tampil = 1") + " ORDER BY id LIMIT 300", kode),
      // pengurus yang bukan pengelola tetap melihat laporannya sendiri yang belum disetujui
      semua(env, SQL_LAPORAN + " WHERE l.kode_prov = ?1 AND (?2 = 1 OR l.status = 'disetujui' OR l.akun_id = ?3) ORDER BY l.tanggal DESC, l.id DESC LIMIT 100", kode, semuanya ? 1 : 0, akun.id),
      semua(env, "SELECT id, nama, nilai, satuan, tahun, sumber_url, status FROM wilayah_angka WHERE kode_prov = ?" + (semuanya ? "" : " AND status = 'tayang'") + " ORDER BY nama, tahun DESC LIMIT 200", kode),
      semua(env, "SELECT id, jenis, judul, tanggal, ukuran, kunci IS NOT NULL AS ada_berkas, status, alasan FROM wilayah_dokumen WHERE kode_prov = ?" + (semuanya ? "" : " AND status = 'tayang'") + " ORDER BY id DESC LIMIT 100", kode),
      semua(env, "SELECT id, judul, uraian, pihak, tahap, tanggal, tgl_audiensi, jawaban, hasil, status, alasan FROM wilayah_isu WHERE kode_prov = ?" + (semuanya ? "" : " AND status = 'tayang'") + " ORDER BY tanggal DESC, id DESC LIMIT 100", kode),
      statusSk(env, kode),
    ]);
    return {
      pengurus: jab.map(({ kode_prov, akun_id, ...j }) => tandai(semuanya ? { ...j, akun_id } : j)),
      laporan: (await denganBerkas(env, lap)).map(({ akun_id, kode_prov, ...l }) => ({ ...l, milik_saya: akun_id === akun.id })),
      angka, dokumen: dok, isu, sk,
      boleh: { kelola: !!peran, pusat: peran === "pusat", lapor: await bolehLapor(env, akun, kode) },
    };
  });
}

// Untuk kalender gabungan: laporan yang disetujui saja. null kode = semua provinsi; dari/sampai = YYYY-MM-DD.
export async function wilayahLaporanTayang(env, akun, { kode = null, dari = null, sampai = null } = {}) {
  gerbangMasuk(akun);
  return (await tanpaTabel(() => semua(env, "SELECT id, kode_prov, judul, tanggal, tempat FROM wilayah_laporan WHERE status = 'disetujui' AND (?1 IS NULL OR kode_prov = ?1) AND (?2 IS NULL OR tanggal >= ?2) AND (?3 IS NULL OR tanggal <= ?3) ORDER BY tanggal DESC, id DESC LIMIT 500", kode, dari, sampai), true)) ?? [];
}

// Untuk modul pengingat (dipanggil cron, tanpa akun): jabatan yang berakhir dalam `hari` ke depan.
// penerima = pemegang jabatan (bila punya akun aktif) dan admin wilayah provinsinya. Tabel belum ada = [].
export async function wilayahJabatanBerakhir(env, { hari = HARI_PENGINGAT, kini = hariIni() } = {}) {
  return (await tanpaTabel(async () => (await semua(env, `SELECT j.id, j.kode_prov, j.nama, j.jabatan, j.selesai,
      (SELECT json_group_array(a.id) FROM akun a WHERE a.status = 'aktif' AND (a.id = j.akun_id
        OR a.id IN (SELECT w.akun_id FROM wilayah_akun w WHERE w.kode_prov = j.kode_prov)
        OR (a.peran = 'wilayah' AND a.cakupan_prov = j.kode_prov AND a.id NOT IN (SELECT akun_id FROM wilayah_akun)))) AS penerima
    FROM wilayah_jabatan j WHERE j.tampil = 1 AND j.selesai >= ?1 AND j.selesai <= ?2 ORDER BY j.selesai, j.id LIMIT 500`, kini, tambahHari(kini, hari)))
    .map((x) => ({ ...x, penerima: JSON.parse(x.penerima) })), true)) ?? [];
}

/* ---------- pengurus ---------- */
const KOLOM_JABATAN = ["nama", "akun_id", "jabatan", "bidang", "mulai", "selesai", "sk_id", "tampil"];
// Akun yang ditautkan harus aktif dan (untuk admin wilayah) berprofil provinsi itu; SK harus dokumen SK provinsi itu.
async function periksaTaut(env, peran, kode, d) {
  if (d.akun_id != null && !(await env.DB.prepare("SELECT 1 AS y FROM akun a LEFT JOIN profil p ON p.akun_id = a.id WHERE a.id = ?1 AND a.status = 'aktif' AND (?2 = 'pusat' OR p.kode_prov = ?3)").bind(d.akun_id, peran, kode).first())) throw salah("akun tidak sah");
  if (d.sk_id != null && !(await env.DB.prepare("SELECT 1 AS y FROM wilayah_dokumen WHERE id = ? AND kode_prov = ? AND jenis = 'sk'").bind(d.sk_id, kode).first())) throw salah("SK tidak sah");
}
export async function wilayahJabatanSimpan(env, akun, kode, id, d) {
  const peran = await wajibKelola(env, akun, kode);
  const kol = KOLOM_JABATAN.filter((k) => d[k] !== undefined);
  if (!kol.length) throw salah("tidak ada kolom sah");
  return tanpaTabel(async () => {
    await periksaTaut(env, peran, kode, d);
    const nilai = kol.map((k) => d[k]);
    return tulisSatu(env, akun, () => (id === null
      ? env.DB.prepare(`INSERT INTO wilayah_jabatan (kode_prov, oleh, ${kol.join(", ")}) VALUES (?, ?, ${kol.map(() => "?").join(", ")})`).bind(kode, akun.id, ...nilai)
      : env.DB.prepare(`UPDATE wilayah_jabatan SET ${kol.map((k) => k + " = ?").join(", ")}, diubah = unixepoch(), oleh = ? WHERE id = ? AND kode_prov = ?`).bind(...nilai, akun.id, id, kode)),
    id === null ? "tambah" : "ubah", "wilayah_jabatan", id, `pengurus wilayah ${kode}: ${kol.join(", ")}`);
  });
}

/* ---------- laporan kegiatan ---------- */
// Laporan pengelola langsung tayang (AW-3); laporan pengurus menunggu keputusan.
export async function wilayahLaporanBaru(env, akun, kode, d) {
  if (!(await bolehLapor(env, akun, kode))) throw tolak("wilayah: bukan pengurus provinsi ini");
  const langsung = !!(await wilayahPeran(env, akun, kode));
  const r = await tulisSatu(env, akun, () => env.DB.prepare(`INSERT INTO wilayah_laporan (kode_prov, akun_id, judul, tanggal, tempat, ringkasan, hasil, hadir, tindak_lanjut, status, diputus_pada, diputus_oleh)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(kode, akun.id, d.judul, d.tanggal, d.tempat, d.ringkasan, d.hasil, d.hadir, d.tindak_lanjut,
    langsung ? "disetujui" : "menunggu", langsung ? Math.floor(Date.now() / 1000) : null, langsung ? akun.id : null),
  "tambah", "wilayah_laporan", null, `laporan kegiatan wilayah ${kode}`);
  return { id: r.id, status: langsung ? "disetujui" : "menunggu" };
}
export async function wilayahLaporanPutus(env, akun, kode, id, aksi, alasan) {
  await wajibKelola(env, akun, kode);
  const [dari, ke] = { setuju: ["menunggu", "disetujui"], tolak: ["menunggu", "ditolak"], tarik: ["disetujui", "ditarik"] }[aksi];
  return tulisSatu(env, akun, () => env.DB.prepare(`UPDATE wilayah_laporan SET status = ?1, alasan = ?2, diputus_pada = unixepoch(), diputus_oleh = ?3
    WHERE id = ?4 AND kode_prov = ?5 AND status = ?6 AND (?1 <> 'disetujui' OR akun_id IS NOT ?3)`).bind(ke, alasan, akun.id, id, kode, dari),
  aksi === "tarik" ? "cabut" : "tinjau", "wilayah_laporan", id, `laporan wilayah ${kode}: ${ke}`);
}
// Pengelola kapan saja (kecuali ditolak atau ditarik); pengirim hanya selagi menunggu.
export async function wilayahLaporanBolehUnggah(env, akun, id) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const l = await env.DB.prepare("SELECT kode_prov, akun_id, status FROM wilayah_laporan WHERE id = ?").bind(id).first();
    if (!l) return false;
    if (l.akun_id === akun.id && l.status === "menunggu") return true;
    return ["menunggu", "disetujui"].includes(l.status) && !!(await wilayahPeran(env, akun, l.kode_prov));
  });
}
// Dipanggil sesudah wilayahLaporanBolehUnggah. Batas berkas diperiksa di pernyataan yang sama.
export async function wilayahLaporanBerkasTambah(env, akun, id, m) {
  gerbangMasuk(akun);
  return tulisSatu(env, akun, () => env.DB.prepare(`INSERT INTO wilayah_laporan_berkas (laporan_id, jenis, kunci, nama, tipe, ukuran, izin_tayang)
    SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7 WHERE (SELECT COUNT(*) FROM wilayah_laporan_berkas WHERE laporan_id = ?1) < ${LAPORAN_BERKAS_MAKS}`)
    .bind(id, m.jenis, m.kunci, m.nama, m.tipe, m.ukuran, m.izin ? 1 : 0), "tambah", "wilayah_laporan_berkas", null, "berkas laporan " + id);
}
export async function wilayahLaporanBerkas(env, akun, berkasId) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const x = await env.DB.prepare("SELECT b.kunci, b.nama, b.tipe, l.kode_prov, l.akun_id, l.status FROM wilayah_laporan_berkas b JOIN wilayah_laporan l ON l.id = b.laporan_id WHERE b.id = ?").bind(berkasId).first();
    if (!x || (x.status !== "disetujui" && x.akun_id !== akun.id && !(await wilayahPeran(env, akun, x.kode_prov)))) return null;
    return x;
  });
}

/* ---------- angka daerah ---------- */
// Nama + tahun yang sama menimpa nilai lama dan menayangkannya lagi.
export async function wilayahAngkaSimpan(env, akun, kode, d) {
  await wajibKelola(env, akun, kode);
  return tanpaTabel(async () => {
    await tulisSatu(env, akun, () => env.DB.prepare(`INSERT INTO wilayah_angka (kode_prov, nama, nilai, satuan, tahun, sumber_url, oleh) VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT (kode_prov, nama, tahun) DO UPDATE SET nilai = excluded.nilai, satuan = excluded.satuan, sumber_url = excluded.sumber_url, status = 'tayang', diubah = unixepoch(), oleh = excluded.oleh`)
      .bind(kode, d.nama, d.nilai, d.satuan, d.tahun, d.sumber_url, akun.id), "ubah", "wilayah_angka", `${kode}:${d.tahun}`, `angka daerah ${kode}: ${d.nama}`);
    const r = await env.DB.prepare("SELECT id FROM wilayah_angka WHERE kode_prov = ? AND nama = ? AND tahun = ?").bind(kode, d.nama, d.tahun).first();
    return { id: r.id };
  });
}
export async function wilayahAngkaTarik(env, akun, kode, id, alasan) {
  await wajibKelola(env, akun, kode);
  return tulisSatu(env, akun, () => env.DB.prepare("UPDATE wilayah_angka SET status = 'ditarik', diubah = unixepoch(), oleh = ? WHERE id = ? AND kode_prov = ? AND status = 'tayang'").bind(akun.id, id, kode),
    "cabut", "wilayah_angka", id, `tarik angka daerah ${kode}: ${alasan}`);
}

/* ---------- arsip dokumen ---------- */
// SK diurus pusat (ADMIN-WILAYAH.md §2).
export async function wilayahDokumenBoleh(env, akun, kode, jenis) {
  const p = await wajibKelola(env, akun, kode);
  if (jenis === "sk" && p !== "pusat") throw tolak("wilayah: SK diurus pusat");
}
export async function wilayahDokumenBaru(env, akun, kode, d) {
  await wilayahDokumenBoleh(env, akun, kode, d.jenis);
  return tulisSatu(env, akun, () => env.DB.prepare("INSERT INTO wilayah_dokumen (kode_prov, jenis, judul, tanggal, kunci, ukuran, oleh) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .bind(kode, d.jenis, d.judul, d.tanggal, d.kunci, d.ukuran, akun.id), "tambah", "wilayah_dokumen", null, `dokumen wilayah ${kode}: ${d.jenis}`);
}
export async function wilayahDokumenTarik(env, akun, kode, id, alasan) {
  const p = await wajibKelola(env, akun, kode);
  return tulisSatu(env, akun, () => env.DB.prepare("UPDATE wilayah_dokumen SET status = 'ditarik', alasan = ?, diubah = unixepoch(), oleh = ? WHERE id = ? AND kode_prov = ? AND status = 'tayang' AND (? = 'pusat' OR jenis <> 'sk')")
    .bind(alasan, akun.id, id, kode, p), "cabut", "wilayah_dokumen", id, `tarik dokumen wilayah ${kode}`);
}
export async function wilayahDokumenBerkas(env, akun, id) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const x = await env.DB.prepare("SELECT kode_prov, judul, kunci, status FROM wilayah_dokumen WHERE id = ?").bind(id).first();
    if (!x || !x.kunci || (x.status !== "tayang" && !(await wilayahPeran(env, akun, x.kode_prov)))) return null;
    return x;
  });
}

/* ---------- isu daerah (butir 56) ---------- */
const KOLOM_ISU = ["judul", "uraian", "pihak", "tahap", "tanggal", "tgl_audiensi", "jawaban", "hasil"];
export async function wilayahIsuSimpan(env, akun, kode, id, d) {
  await wajibKelola(env, akun, kode);
  const kol = KOLOM_ISU.filter((k) => d[k] !== undefined);
  if (!kol.length) throw salah("tidak ada kolom sah");
  const nilai = kol.map((k) => d[k]);
  return tulisSatu(env, akun, () => (id === null
    ? env.DB.prepare(`INSERT INTO wilayah_isu (kode_prov, oleh, ${kol.join(", ")}) VALUES (?, ?, ${kol.map(() => "?").join(", ")})`).bind(kode, akun.id, ...nilai)
    : env.DB.prepare(`UPDATE wilayah_isu SET ${kol.map((k) => k + " = ?").join(", ")}, diubah = unixepoch(), oleh = ? WHERE id = ? AND kode_prov = ? AND status = 'tayang'`).bind(...nilai, akun.id, id, kode)),
  id === null ? "tambah" : "ubah", "wilayah_isu", id, `isu daerah ${kode}: ${kol.join(", ")}`);
}
export async function wilayahIsuTarik(env, akun, kode, id, alasan) {
  await wajibKelola(env, akun, kode);
  return tulisSatu(env, akun, () => env.DB.prepare("UPDATE wilayah_isu SET status = 'ditarik', alasan = ?, diubah = unixepoch(), oleh = ? WHERE id = ? AND kode_prov = ? AND status = 'tayang'").bind(alasan, akun.id, id, kode),
    "cabut", "wilayah_isu", id, `tarik isu daerah ${kode}`);
}

/* ---------- muat massal (tabel muatan 0080), hanya admin pusat ---------- */
const kecil = (s) => String(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
// Kunci ganda per jenis baris; dipakai rute untuk pratinjau dan di sini untuk baris yang sudah ada.
export const wilayahMuatKunci = (x) => ({ wilayah: () => `w|${x.kode_prov}`, pengurus: () => `p|${x.kode_prov}|${kecil(x.nama)}|${kecil(x.jabatan)}`, kegiatan: () => `k|${x.kode_prov}|${x.tanggal}|${kecil(x.judul)}`,
  dokumen: () => `d|${x.kode_prov}|${kecil(x.judul)}`, angka: () => `a|${x.kode_prov}|${kecil(x.nama)}|${x.tahun}`, isu: () => `i|${x.kode_prov}|${kecil(x.judul)}` })[x.jenis]();
export async function wilayahMuatAda(env, akun) {
  gerbangAdm(akun);
  return tanpaTabel(async () => (await semua(env, `SELECT 'pengurus' AS jenis, kode_prov, nama, jabatan, NULL AS judul, NULL AS tanggal, NULL AS tahun FROM wilayah_jabatan
    UNION ALL SELECT 'kegiatan', kode_prov, NULL, NULL, judul, tanggal, NULL FROM wilayah_laporan WHERE status IN ('menunggu','disetujui')
    UNION ALL SELECT 'dokumen', kode_prov, NULL, NULL, judul, NULL, NULL FROM wilayah_dokumen
    UNION ALL SELECT 'angka', kode_prov, nama, NULL, NULL, NULL, tahun FROM wilayah_angka
    UNION ALL SELECT 'isu', kode_prov, NULL, NULL, judul, NULL, NULL FROM wilayah_isu`)).map(wilayahMuatKunci));
}
// [tabel, kolom tujuan, kunci JSON, kolom pencatat, kolom dan nilai tetap]
const MUAT_TABEL = {
  pengurus: ["wilayah_jabatan", ["nama", "jabatan", "bidang", "mulai", "selesai", "tampil"], "oleh"],
  kegiatan: ["wilayah_laporan", ["judul", "tanggal", "tempat", "ringkasan", "hasil", "hadir", "tindak_lanjut"], "akun_id", ", status, diputus_pada, diputus_oleh", ", 'disetujui', unixepoch(), ?3"],
  dokumen: ["wilayah_dokumen", ["jenis", "judul", "tanggal"], "oleh"],
  angka: ["wilayah_angka", ["nama", "nilai", "satuan", "tahun", "sumber_url"], "oleh"],
  isu: ["wilayah_isu", ["judul", "uraian", "pihak", "tahap", "tanggal", "tgl_audiensi", "jawaban", "hasil"], "oleh"],
};
const KOLOM_MW_MUAT = ["status", "sekretariat", "sk_nomor", "sk_tanggal", "masa_bakti", "tgl_pelantikan", "bidang", "sumber", "status_per"];
const bawaanMw = (k) => (k === "status" ? "'belum'" : k === "bidang" ? "'[]'" : "NULL");
// baris sudah diperiksa rute (src/wilayah_lengkap.js periksaMuat). Baris "dokumen" membawa jenis dokumen di kunci jenis_dok.
export async function wilayahMuat(env, akun, m, baris) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    try {
      const id = await muatanUnitBaru(env, akun, "wilayah", m, baris.length), st = [];
      for (const x of baris.filter((v) => v.jenis === "wilayah")) {
        const nilai = KOLOM_MW_MUAT.map((k) => (x[k] == null ? null : k === "bidang" ? JSON.stringify(x[k]) : x[k]));
        st.push(env.DB.prepare(`INSERT INTO wilayah_muat_asal (muatan_id, kode_prov, sebelum) VALUES (?1, ?2, (SELECT json_object(${KOLOM_MW_MUAT.map((k) => `'${k}', ${k}`).join(", ")}) FROM meti_wilayah WHERE kode_prov = ?2))`).bind(id, x.kode_prov));
        // hanya kolom yang diisi yang menimpa nilai lama
        st.push(env.DB.prepare(`INSERT INTO meti_wilayah (kode_prov, ${KOLOM_MW_MUAT.join(", ")}, diubah_oleh) VALUES (?1, ${KOLOM_MW_MUAT.map((k, i) => `COALESCE(?${i + 2}, ${bawaanMw(k)})`).join(", ")}, ?${KOLOM_MW_MUAT.length + 2})
          ON CONFLICT (kode_prov) DO UPDATE SET ${KOLOM_MW_MUAT.map((k, i) => `${k} = COALESCE(?${i + 2}, meti_wilayah.${k})`).join(", ")}, diubah = unixepoch(), diubah_oleh = excluded.diubah_oleh`).bind(x.kode_prov, ...nilai, akun.id));
      }
      for (const [jenis, [tabel, kol, pencatat, kolTetap = "", nilaiTetap = ""]] of Object.entries(MUAT_TABEL)) {
        const isi = baris.filter((x) => x.jenis === jenis).map((x) => (jenis === "dokumen" ? { ...x, jenis: x.jenis_dok } : x));
        if (isi.length) st.push(env.DB.prepare(`INSERT INTO ${tabel} (kode_prov, muatan_id, ${pencatat}, ${kol.join(", ")}${kolTetap})
          SELECT json_extract(value, '$.kode_prov'), ?2, ?3, ${kol.map((k) => `json_extract(value, '$.${k}')`).join(", ")}${nilaiTetap} FROM json_each(?1)`).bind(JSON.stringify(isi), id, akun.id));
      }
      st.push(jejakAdm(env, akun, "tambah", "muatan", id, `muat wilayah, ${baris.length} baris`));
      await env.DB.batch(st);
      return id;
    } catch (e) { throw terjemah(e); }
  });
}
// Batalkan: baris muatan yang belum disunting dihapus; nilai meti_wilayah dikembalikan bila belum diubah lagi sesudah muatan.
export async function wilayahMuatBatal(env, akun, id) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const m = await env.DB.prepare("SELECT status, dibuat FROM muatan WHERE id = ? AND jenis = 'wilayah'").bind(id).first();
    if (!m) throw mk("tidak_ditemukan", 404, "muatan tidak ada");
    if (m.status !== "aktif") throw mk("konflik", 409, "muatan sudah dibatalkan");
    const batas = m.dibuat + 5, tabel = ["wilayah_jabatan", "wilayah_dokumen", "wilayah_angka", "wilayah_isu"];
    const r = await env.DB.batch([
      env.DB.prepare(`UPDATE meti_wilayah SET ${KOLOM_MW_MUAT.map((k) => `${k} = COALESCE(json_extract(a.sebelum, '$.${k}'), ${bawaanMw(k)})`).join(", ")}, diubah = unixepoch(), diubah_oleh = ?3
        FROM wilayah_muat_asal a WHERE a.muatan_id = ?1 AND a.kode_prov = meti_wilayah.kode_prov AND meti_wilayah.diubah <= ?2`).bind(id, batas, akun.id),
      env.DB.prepare("DELETE FROM wilayah_laporan WHERE muatan_id = ?1 AND status = 'disetujui' AND diputus_pada <= ?2 AND NOT EXISTS (SELECT 1 FROM wilayah_laporan_berkas b WHERE b.laporan_id = wilayah_laporan.id)").bind(id, batas),
      ...tabel.map((t) => env.DB.prepare(`DELETE FROM ${t} WHERE muatan_id = ?1 AND diubah <= ?2${t === "wilayah_dokumen" ? " AND kunci IS NULL AND NOT EXISTS (SELECT 1 FROM wilayah_jabatan j WHERE j.sk_id = wilayah_dokumen.id)" : ""}`).bind(id, batas)),
      env.DB.prepare("UPDATE muatan SET status = 'dibatalkan', dibatalkan = unixepoch() WHERE id = ?").bind(id),
      jejakAdm(env, akun, "cabut", "muatan", id, "batalkan muatan wilayah"),
    ]);
    let tinggal = 0;
    for (const t of ["wilayah_laporan", ...tabel]) tinggal += await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${t} WHERE muatan_id = ?`).bind(id).first("n");
    return { dibatalkan: r.slice(0, 2 + tabel.length).reduce((n, x) => n + x.meta.changes, 0), dipertahankan: tinggal };
  });
}
