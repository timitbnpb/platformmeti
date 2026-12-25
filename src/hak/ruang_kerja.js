// src/hak/ruang_kerja.js: tugas, KPI, pendataan, verifikasi (0067). Pengelola = pengurus, admin, super; pemeriksa = pengelola dan kurator.
// Anggota dan pengurus wilayah hanya melihat tugas dan KPI miliknya sendiri, dan mengisi pendataan yang terbuka.
import { gerbangMasuk, tanpaTabel, terjemah, tolak } from "./inti.js";

const KELOLA = ["pengurus", "admin", "super"], PERIKSA = ["pengurus", "kurator", "admin", "super"];
export const RK_STATUS = ["rencana", "jalan", "tinjau", "selesai", "batal"], RK_PRIORITAS = ["tinggi", "sedang", "rendah"], RK_KOLOM = ["teks", "angka", "tanggal", "tautan"];
const kelola = (a) => KELOLA.includes(a.peran), periksa = (a) => PERIKSA.includes(a.peran);
const gKelola = (a) => { gerbangMasuk(a); if (!kelola(a)) throw tolak("ruang kerja: hanya pengelola"); };
const gPeriksa = (a) => { gerbangMasuk(a); if (!periksa(a)) throw tolak("ruang kerja: hanya pemeriksa"); };
const jejak = (env, a, aksi, tabel, ringkas, id = null) => env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, ?, ?, COALESCE(?, CAST(last_insert_rowid() AS TEXT)), ? WHERE changes() > 0")
  .bind(a.id, a.peran, aksi, tabel, id === null ? null : String(id), JSON.stringify({ ringkas: String(ringkas).slice(0, 300) }));
const urai = (s, b) => { try { return JSON.parse(s); } catch { return b; } };
const buat = async (env, a, sql, nilai, tabel, ringkas) => tanpaTabel(async () => {
  try { const [r] = await env.DB.batch([env.DB.prepare(sql).bind(...nilai), jejak(env, a, "tambah", tabel, ringkas)]); return { id: r.meta.last_row_id }; } catch (e) { throw terjemah(e); }
});

/** Seluruh isi ruang kerja yang boleh dilihat akun ini, dalam satu panggilan. */
export async function rkRingkas(env, akun) {
  gerbangMasuk(akun);
  const semua = periksa(akun), saring = semua ? "" : "WHERE t.akun_id = ?1";
  const P = (sql, pakai) => (pakai ? env.DB.prepare(sql).bind(akun.id) : env.DB.prepare(sql));
  return tanpaTabel(async () => {
    const [t, k, c, d, o, n] = await env.DB.batch([
      P(`SELECT t.id, t.judul, t.uraian, t.bidang, t.akun_id, a.nama AS penanggung, t.kpi_id, t.prioritas, t.mulai, t.tenggat, t.status, t.kemajuan, t.diubah FROM rk_tugas t JOIN akun a ON a.id = t.akun_id ${saring} ORDER BY t.tenggat DESC, t.id DESC LIMIT 1000`, !semua),
      P(`SELECT t.id, t.nama, t.akun_id, a.nama AS penanggung, t.satuan, t.sasaran, t.arah, t.mulai, t.tenggat, t.cara_ukur, t.aktif FROM rk_kpi t JOIN akun a ON a.id = t.akun_id ${saring} ORDER BY t.aktif DESC, t.tenggat, t.id LIMIT 500`, !semua),
      P(`SELECT c.id, c.kpi_id, c.akun_id, a.nama AS pengisi, c.tanggal, c.nilai, c.bukti_url, c.status, c.catatan FROM rk_capaian c JOIN rk_kpi t ON t.id = c.kpi_id JOIN akun a ON a.id = c.akun_id ${saring} ORDER BY c.tanggal DESC, c.id DESC LIMIT 2000`, !semua),
      env.DB.prepare("SELECT d.id, d.judul, d.petunjuk, d.kolom, d.sasaran, d.tenggat, d.terbuka, (SELECT COUNT(*) FROM rk_isian i WHERE i.data_id = d.id AND i.status = 'sah') AS sah, (SELECT COUNT(*) FROM rk_isian i WHERE i.data_id = d.id AND i.status = 'baru') AS baru FROM rk_data d ORDER BY d.terbuka DESC, d.tenggat, d.id LIMIT 200"),
      env.DB.prepare(kelola(akun) ? "SELECT id, nama, peran FROM akun WHERE status = 'aktif' ORDER BY nama LIMIT 2000" : "SELECT id, nama, peran FROM akun WHERE 0"),
      env.DB.prepare("SELECT COUNT(*) AS n FROM rk_isian WHERE status = 'baru' AND akun_id <> ?").bind(akun.id),
    ]);
    return { saya: { id: akun.id, kelola: kelola(akun), periksa: semua }, tugas: t.results, kpi: k.results, capaian: c.results, data: d.results.map((x) => ({ ...x, kolom: urai(x.kolom, []) })), orang: o.results, isian_baru: semua ? n.results[0].n : 0 };
  });
}
export async function rkTugasBaru(env, akun, d) {
  gKelola(akun);
  return buat(env, akun, "INSERT INTO rk_tugas (judul, uraian, bidang, akun_id, kpi_id, prioritas, mulai, tenggat, dibuat_oleh) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [d.judul, d.uraian, d.bidang, d.akun_id, d.kpi_id, d.prioritas, d.mulai, d.tenggat, akun.id], "rk_tugas", d.judul);
}
/** Kemajuan tugas. Penanggung jawab paling jauh ke 'tinjau'; 'selesai' hanya oleh pengelola yang bukan penanggung jawabnya. */
export async function rkTugasMaju(env, akun, id, d) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const t = await env.DB.prepare("SELECT akun_id, status FROM rk_tugas WHERE id = ?").bind(Number(id)).first();
    if (!t || (t.akun_id !== akun.id && !periksa(akun))) return { ada: false };
    if (t.akun_id !== akun.id && !kelola(akun)) throw tolak("ruang kerja: bukan penanggung jawab");
    if (["selesai", "batal"].includes(d.status) && (!kelola(akun) || (d.status === "selesai" && t.akun_id === akun.id))) throw tolak("ruang kerja: diselesaikan oleh pengelola lain");
    if (["selesai", "batal"].includes(t.status) && !kelola(akun)) return { ada: true, ubah: 0 };
    try {
      const [u] = await env.DB.batch([
        env.DB.prepare("UPDATE rk_tugas SET status = ?, kemajuan = ?, diubah = unixepoch() WHERE id = ?").bind(d.status, d.status === "selesai" ? 100 : d.kemajuan, Number(id)),
        env.DB.prepare("INSERT INTO rk_catatan (tugas_id, akun_id, status, kemajuan, isi, bukti_url) VALUES (?, ?, ?, ?, ?, ?)").bind(Number(id), akun.id, d.status, d.status === "selesai" ? 100 : d.kemajuan, d.isi, d.bukti_url),
        jejak(env, akun, "ubah", "rk_tugas", `tugas ${id}: ${d.status}`, id),
      ]);
      return { ada: true, ubah: u.meta.changes };
    } catch (e) { throw terjemah(e); }
  });
}
export async function rkTugasCatatan(env, akun, id) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const t = await env.DB.prepare("SELECT akun_id FROM rk_tugas WHERE id = ?").bind(Number(id)).first();
    if (!t || (t.akun_id !== akun.id && !periksa(akun))) return undefined;
    return (await env.DB.prepare("SELECT c.id, a.nama, c.status, c.kemajuan, c.isi, c.bukti_url, c.dibuat FROM rk_catatan c JOIN akun a ON a.id = c.akun_id WHERE c.tugas_id = ? ORDER BY c.id DESC LIMIT 200").bind(Number(id)).all()).results;
  });
}
export async function rkKpiBaru(env, akun, d) {
  gKelola(akun);
  return buat(env, akun, "INSERT INTO rk_kpi (nama, akun_id, satuan, sasaran, arah, mulai, tenggat, cara_ukur, dibuat_oleh) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [d.nama, d.akun_id, d.satuan, d.sasaran, d.arah, d.mulai, d.tenggat, d.cara_ukur, akun.id], "rk_kpi", d.nama);
}
/** Capaian diisi penanggung jawab KPI atau pengelola; menunggu pengesahan orang lain. */
export async function rkCapaianBaru(env, akun, kpiId, d) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const k = await env.DB.prepare("SELECT akun_id FROM rk_kpi WHERE id = ? AND aktif = 1").bind(Number(kpiId)).first();
    if (!k || (k.akun_id !== akun.id && !kelola(akun))) return { ada: false };
    return { ada: true, ...(await buat(env, akun, "INSERT INTO rk_capaian (kpi_id, akun_id, tanggal, nilai, bukti_url) VALUES (?, ?, ?, ?, ?)", [Number(kpiId), akun.id, d.tanggal, d.nilai, d.bukti_url], "rk_capaian", "capaian KPI " + kpiId)) };
  });
}
export async function rkDataBaru(env, akun, d) {
  gPeriksa(akun);
  return buat(env, akun, "INSERT INTO rk_data (judul, petunjuk, kolom, sasaran, tenggat, dibuat_oleh) VALUES (?, ?, ?, ?, ?, ?)", [d.judul, d.petunjuk, JSON.stringify(d.kolom), d.sasaran, d.tenggat, akun.id], "rk_data", d.judul);
}
export async function rkDataTutup(env, akun, id) {
  gPeriksa(akun);
  return tanpaTabel(async () => {
    const [u] = await env.DB.batch([env.DB.prepare("UPDATE rk_data SET terbuka = 0 WHERE id = ? AND terbuka = 1").bind(Number(id)), jejak(env, akun, "ubah", "rk_data", "tutup pendataan " + id, id)]);
    return { ubah: u.meta.changes };
  });
}
export const rkDataKolom = async (env, akun, id) => { gerbangMasuk(akun); return tanpaTabel(async () => { const r = await env.DB.prepare("SELECT kolom FROM rk_data WHERE id = ? AND terbuka = 1").bind(Number(id)).first(); return r ? urai(r.kolom, []) : undefined; }); };
export async function rkIsianBaru(env, akun, id, isi, sumber) {
  gerbangMasuk(akun);
  return buat(env, akun, "INSERT INTO rk_isian (data_id, akun_id, isi, sumber_url) VALUES (?, ?, ?, ?)", [Number(id), akun.id, JSON.stringify(isi), sumber], "rk_isian", "isian pendataan " + id);
}
const PER = 25;
/** Isian satu pendataan. Pemeriksa melihat semua; selain itu yang sudah sah dan miliknya sendiri. */
export async function rkIsianDaftar(env, akun, id, status, hal = 1) {
  gerbangMasuk(akun);
  const h = Math.min(Math.max(Number(hal) || 1, 1), 10000), syarat = `i.data_id = ?1 AND i.status = ?2${periksa(akun) ? " AND ?3 = ?3" : " AND (i.status = 'sah' OR i.akun_id = ?3)"}`;
  return tanpaTabel(async () => {
    const [b, c] = await env.DB.batch([
      env.DB.prepare(`SELECT i.id, i.isi, i.sumber_url, i.status, i.catatan, i.dibuat, i.akun_id = ?3 AS milik_saya, a.nama AS pengisi FROM rk_isian i JOIN akun a ON a.id = i.akun_id WHERE ${syarat} ORDER BY i.id DESC LIMIT ${PER} OFFSET ?4`).bind(Number(id), status, akun.id, (h - 1) * PER),
      env.DB.prepare(`SELECT COUNT(*) AS n FROM rk_isian i WHERE ${syarat}`).bind(Number(id), status, akun.id),
    ]);
    return { baris: b.results.map((x) => ({ ...x, milik_saya: !!x.milik_saya, isi: urai(x.isi, []) })), total: c.results[0].n, per: PER };
  });
}
/** Sahkan atau tolak capaian atau isian. Pengisi tidak bisa memutus miliknya sendiri; sekali putus. */
export async function rkPutus(env, akun, jenis, id, aksi, catatan) {
  gPeriksa(akun);
  const tabel = jenis === "capaian" ? "rk_capaian" : "rk_isian";
  return tanpaTabel(async () => {
    const x = await env.DB.prepare(`SELECT akun_id FROM ${tabel} WHERE id = ?`).bind(Number(id)).first();
    if (!x) return { ada: false };
    if (x.akun_id === akun.id) throw tolak("ruang kerja: tidak boleh memutus milik sendiri");
    try {
      const [u] = await env.DB.batch([
        env.DB.prepare(`UPDATE ${tabel} SET status = ?, catatan = ?, diputus_oleh = ?, diputus_pada = unixepoch() WHERE id = ? AND status = 'baru'`).bind(aksi, catatan, akun.id, Number(id)),
        jejak(env, akun, "tinjau", tabel, `${jenis} ${id} ${aksi}`, id),
      ]);
      return { ada: true, ubah: u.meta.changes };
    } catch (e) { throw terjemah(e); }
  });
}
