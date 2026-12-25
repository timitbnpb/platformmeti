// src/hak/wilayah_admin.js: admin METI Wilayah (0079, docs/perencanaan/ADMIN-WILAYAH.md). Wewenang pusat, dibatasi satu provinsi.
// Provinsi SELALU dari lingkupWilayah() (tautan akun di D1), tidak pernah dari peramban. Antrean bersama memakai fungsi pusat dengan argumen prov.
import { PRIVASI_BAWAAN } from "./profil.js";
import { HALAMAN_ADM, RE_ID, gerbangAdm, lingkupWilayah, salah, tanpaTabel, terjemah } from "./inti.js";

export const WILAYAH_TIM_MAKS = 10;
// Jejak menurut BARIS yang disentuh, bukan hanya pelakunya: rekan yang pindah provinsi atau juga admin pusat tidak membawa jejak provinsi lain ke sini.
const ID_DI = (tabel, kolom, sel = "id") => `j.baris_id IN (SELECT CAST(${sel} AS TEXT) FROM ${tabel} WHERE ${kolom} = ?1)`;
const JEJAK_SYARAT = [
  ["wilayah_ajuan", ID_DI("wilayah_ajuan", "kode_prov")],
  ["pendaftaran", `j.aksi = 'tinjau' AND json_extract(j.ke, '$.ringkas') NOT LIKE 'bukti iuran%' AND ${ID_DI("pendaftaran", "prov")}`],
  ["event_usul", `j.aksi IN ('tinjau','cabut') AND json_extract(j.ke, '$.ringkas') <> 'event dibatalkan pembuat' AND ${ID_DI("event_usul", "prov")}`],
  ["setoran", `(j.aksi = 'tinjau' OR json_extract(j.ke, '$.ringkas') = 'cabut setoran') AND ${ID_DI("setoran", "prov")}`],
  ["lowongan", `j.aksi = 'tinjau' AND ${ID_DI("lowongan", "kode_prov")}`],
  ["pengumuman", ID_DI("pengumuman_prov", "kode_prov", "pengumuman_id")],
  ["wilayah_akun", "json_extract(j.ke, '$.ringkas') LIKE '%provinsi ' || ?1"],
  ["halaman_draf", "j.baris_id = 'wilayah:' || ?1"], ["halaman_terbit", "j.baris_id = 'wilayah:' || ?1"],
  ["halaman_berkas", "json_extract(j.ke, '$.ringkas') LIKE '%wilayah:' || ?1"],
].map(([t, s]) => `(j.tabel = '${t}' AND ${s})`).join(" OR ");
const hal1 = (v) => Math.min(Math.max(parseInt(v, 10) || 1, 1), 10000);
const TIM_SQL = "SELECT akun_id FROM wilayah_akun WHERE kode_prov = ?1 UNION SELECT id FROM akun WHERE peran = 'wilayah' AND cakupan_prov = ?1 AND id NOT IN (SELECT akun_id FROM wilayah_akun)";

export async function wilayahRingkas(env, akun) {
  const kode = await lingkupWilayah(env, akun);
  const n = (sql) => tanpaTabel(async () => (await env.DB.prepare(sql).bind(kode).first()).n, true);
  const [pendaftaran, event, setoran, kerja, sk, anggota, kegiatan] = await Promise.all([
    n("SELECT COUNT(*) AS n FROM pendaftaran WHERE status = 'menunggu' AND prov = ?"),
    n("SELECT COUNT(*) AS n FROM event_usul WHERE status = 'menunggu' AND prov = ?"),
    n("SELECT COUNT(*) AS n FROM setoran WHERE status = 'menunggu' AND prov = ?"),
    n("SELECT COUNT(*) AS n FROM lowongan WHERE status = 'menunggu' AND kode_prov = ?"),
    n("SELECT COUNT(*) AS n FROM wilayah_ajuan WHERE status = 'baru' AND kode_prov = ?"),
    n("SELECT COUNT(*) AS n FROM akun a JOIN profil p ON p.akun_id = a.id WHERE a.status = 'aktif' AND p.kode_prov = ?"),
    n("SELECT COUNT(*) AS n FROM wilayah_ajuan WHERE jenis = 'kegiatan' AND status = 'setuju' AND kode_prov = ?"),
  ]);
  return { kode, antrean: { pendaftaran, event, setoran, kerja }, menunggu_pusat: sk, anggota, kegiatan };
}

// Anggota provinsi ini: tanpa surel dan telepon, dan pilihan privasi profil dihormati. Akun admin pusat tidak ditampilkan.
// Lokasi yang disembunyikan = tidak masuk daftar sama sekali, sebab hadir di daftar ini sudah membuka provinsinya.
// Bagian yang tidak tercatat memakai PRIVASI_BAWAAN, sama seperti privasiPenuh().
const LIHAT = (bagian, kolom) => `CASE WHEN COALESCE(json_extract(p.privasi, '$.${bagian}'), '${PRIVASI_BAWAAN[bagian]}') = 'semua' THEN p.${kolom} END`;
export async function wilayahAnggota(env, akun, { cari = null, hal = 1 } = {}) {
  const kode = await lingkupWilayah(env, akun);
  const w = ["a.status = 'aktif'", "a.peran NOT IN ('admin','super')", "p.kode_prov = ?", `COALESCE(json_extract(p.privasi, '$.lokasi'), '${PRIVASI_BAWAAN.lokasi}') = 'semua'`], b = [kode];
  if (cari) { w.push(`instr(lower(a.nama || ' ' || COALESCE(${LIHAT("pekerjaan", "instansi")}, '')), lower(?)) > 0`); b.push(String(cari).slice(0, 100)); }
  const dari = `FROM akun a JOIN profil p ON p.akun_id = a.id WHERE ${w.join(" AND ")}`;
  return tanpaTabel(async () => {
    const [r, c] = await env.DB.batch([
      env.DB.prepare(`SELECT a.id, a.nama, ${LIHAT("pekerjaan", "jabatan")} AS jabatan, ${LIHAT("pekerjaan", "instansi")} AS instansi, p.kota, a.dibuat ${dari} ORDER BY a.nama, a.id LIMIT ? OFFSET ?`).bind(...b, HALAMAN_ADM, (hal1(hal) - 1) * HALAMAN_ADM),
      env.DB.prepare(`SELECT COUNT(*) AS n ${dari}`).bind(...b),
    ]);
    return { baris: r.results, total: c.results[0].n, per: HALAMAN_ADM };
  });
}

/* ---------- tim: rekan sesama admin provinsi ini ---------- */
export async function wilayahTim(env, akun) {
  const kode = await lingkupWilayah(env, akun);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT a.id, a.nama, w.dibuat, a.id = ?2 AS saya, COALESCE(w.oleh = ?2, 0) AS bisa_dilepas FROM akun a LEFT JOIN wilayah_akun w ON w.akun_id = a.id WHERE a.status = 'aktif' AND a.id IN (${TIM_SQL}) ORDER BY a.nama`).bind(kode, akun.id).all())
    .results.map((x) => ({ ...x, saya: !!x.saya, bisa_dilepas: !!x.bisa_dilepas && !x.saya })));
}
// Hanya akun anggota biasa yang profilnya di provinsi ini dan belum mengurus provinsi lain. Alasan gagal tidak dibedakan supaya surel tidak bisa ditebak.
export async function wilayahTimTambah(env, akun, surel) {
  const kode = await lingkupWilayah(env, akun);
  return tanpaTabel(async () => {
    const jumlah = (await env.DB.prepare(`SELECT COUNT(*) AS n FROM (${TIM_SQL})`).bind(kode).first()).n;
    if (jumlah >= WILAYAH_TIM_MAKS) return { penuh: true };
    const a = await env.DB.prepare(`SELECT a.id FROM akun a JOIN profil p ON p.akun_id = a.id WHERE a.surel = ? AND a.status = 'aktif' AND a.peran NOT IN ('admin','super','wilayah') AND p.kode_prov = ?
      AND NOT EXISTS (SELECT 1 FROM wilayah_akun w WHERE w.akun_id = a.id)`).bind(String(surel).trim().toLowerCase(), kode).first();
    if (!a) return { ada: false };
    const [r] = await env.DB.batch([
      env.DB.prepare(`INSERT OR IGNORE INTO wilayah_akun (akun_id, kode_prov, oleh) SELECT ?2, ?1, ?3 WHERE (SELECT COUNT(*) FROM (${TIM_SQL})) < ${WILAYAH_TIM_MAKS}`).bind(kode, a.id, akun.id),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'tambah', 'wilayah_akun', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, String(a.id), JSON.stringify({ ringkas: "admin wilayah menambah rekan di provinsi " + kode })),
    ]);
    return { ada: r.meta.changes === 1 };
  });
}
// Hanya rekan yang ia tambahkan sendiri. Admin yang ditunjuk pusat atau ditambahkan rekan lain dilepas oleh penambahnya atau pusat.
export async function wilayahTimLepas(env, akun, id) {
  const kode = await lingkupWilayah(env, akun);
  if (!RE_ID.test(String(id)) || Number(id) === akun.id) return { dicabut: 0 };
  return tanpaTabel(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare("DELETE FROM wilayah_akun WHERE akun_id = ? AND kode_prov = ? AND oleh = ?").bind(Number(id), kode, akun.id),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'hapus', 'wilayah_akun', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, String(id), JSON.stringify({ ringkas: "admin wilayah melepas rekan di provinsi " + kode })),
    ]);
    return { dicabut: r.meta.changes };
  });
}

/* ---------- data dan halaman wilayah: terbit langsung ---------- */
// Menarik data yang sudah terbit. Barisnya tetap ada sebagai riwayat. pusat = admin pusat: semua provinsi, termasuk SK.
export async function wilayahAjuanTarik(env, akun, id, alasan, { pusat = false } = {}) {
  if (pusat) gerbangAdm(akun);
  const kode = pusat ? null : await lingkupWilayah(env, akun);
  if (!RE_ID.test(String(id))) return { ubah: 0 };
  return tanpaTabel(async () => {
    const [u] = await env.DB.batch([
      env.DB.prepare(`UPDATE wilayah_ajuan SET status = 'tolak', catatan_admin = ?1, diputus_pada = unixepoch(), diputus_oleh = ?2 WHERE id = ?3 AND status = 'setuju' AND (?4 IS NULL OR (kode_prov = ?4 AND jenis <> 'sk'))`).bind(alasan, akun.id, Number(id), kode),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'cabut', 'wilayah_ajuan', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, String(id), JSON.stringify({ ringkas: "tarik data wilayah " + (kode ?? "oleh pusat") })),
    ]);
    return { ubah: u.meta.changes };
  });
}
// Draf halaman provinsi menjadi versi terbit. versi = yang dilihat penyunting; berubah sesudahnya = konflik. Draf yang ditolak pusat harus disunting dulu.
// Halaman yang dicabut pusat hanya bisa tayang lagi lewat persetujuan pusat: selama tidak ada versi terbit dan ada jejak cabut, terbit langsung tertahan.
export async function wilayahHalamanTerbit(env, akun, versi) {
  const kode = await lingkupWilayah(env, akun);
  if (!Number.isInteger(versi)) throw salah("versi wajib");
  return tanpaTabel(async () => {
    try {
      const boleh = "status NOT IN ('disetujui','ditolak') AND isi <> '{\"blok\":[]}' AND (EXISTS (SELECT 1 FROM halaman_terbit t WHERE t.jenis = 'wilayah' AND t.ref = ?2) OR NOT EXISTS (SELECT 1 FROM jejak j WHERE j.tabel = 'halaman_terbit' AND j.baris_id = 'wilayah:' || ?2 AND j.aksi = 'cabut'))";
      if (await env.DB.prepare("SELECT 1 AS y FROM jejak j WHERE j.tabel = 'halaman_terbit' AND j.baris_id = 'wilayah:' || ?1 AND j.aksi = 'cabut' AND NOT EXISTS (SELECT 1 FROM halaman_terbit t WHERE t.jenis = 'wilayah' AND t.ref = ?1) LIMIT 1").bind(kode).first()) return { ubah: 0, ditahan: true };
      const [u] = await env.DB.batch([
        env.DB.prepare(`UPDATE halaman_draf SET status = 'disetujui', catatan = NULL, pengirim = COALESCE(pengirim, ?1), diputus_pada = unixepoch(), diputus_oleh = ?1 WHERE jenis = 'wilayah' AND ref = ?2 AND versi = ?3 AND ${boleh}`).bind(akun.id, kode, versi),
        env.DB.prepare(`INSERT INTO halaman_terbit (jenis, ref, isi, disetujui_oleh) SELECT jenis, ref, isi, ?1 FROM halaman_draf WHERE jenis = 'wilayah' AND ref = ?2 AND versi = ?3 AND changes() > 0
          ON CONFLICT (jenis, ref) DO UPDATE SET isi = excluded.isi, terbit_pada = unixepoch(), disetujui_oleh = excluded.disetujui_oleh`).bind(akun.id, kode, versi),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'tinjau', 'halaman_terbit', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, "wilayah:" + kode, JSON.stringify({ ringkas: "admin wilayah menerbitkan halaman" })),
      ]);
      return { ubah: u.meta.changes };
    } catch (e) { throw terjemah(e); }
  });
}

/* ---------- pengumuman provinsi ---------- */
export async function wilayahPengumuman(env, akun) {
  const kode = await lingkupWilayah(env, akun);
  return tanpaTabel(async () => (await env.DB.prepare("SELECT p.id, p.judul, p.isi, p.tautan, p.tingkat, p.mulai, p.selesai, p.dicabut_pada, a.nama AS pembuat, (SELECT COUNT(*) FROM pengumuman_baca b WHERE b.pengumuman_id = p.id) AS dibaca FROM pengumuman_prov w JOIN pengumuman p ON p.id = w.pengumuman_id LEFT JOIN akun a ON a.id = p.dibuat_oleh WHERE w.kode_prov = ? ORDER BY p.id DESC LIMIT 200").bind(kode).all()).results);
}
export async function wilayahPengumumanBuat(env, akun, d) {
  const kode = await lingkupWilayah(env, akun);
  return tanpaTabel(async () => {
    try {
      // pengumuman_id adalah rowid pengumuman_prov, jadi last_insert_rowid() tetap id pengumuman untuk baris jejak
      const [r] = await env.DB.batch([
        env.DB.prepare("INSERT INTO pengumuman (judul, isi, tautan, tingkat, sasaran, wa, mulai, selesai, dibuat_oleh) VALUES (?, ?, ?, ?, 'semua', 0, ?, ?, ?)").bind(d.judul, d.isi, d.tautan, d.tingkat, d.mulai, d.selesai, akun.id),
        env.DB.prepare("INSERT INTO pengumuman_prov (pengumuman_id, kode_prov) VALUES (last_insert_rowid(), ?)").bind(kode),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, 'tambah', 'pengumuman', CAST(last_insert_rowid() AS TEXT), ?)").bind(akun.id, akun.peran, JSON.stringify({ ringkas: `provinsi ${kode}: ${d.judul}` })),
      ]);
      return { id: r.meta.last_row_id };
    } catch (e) { throw terjemah(e); }
  });
}
export async function wilayahPengumumanCabut(env, akun, id) {
  const kode = await lingkupWilayah(env, akun);
  if (!RE_ID.test(String(id))) return { ubah: 0 };
  return tanpaTabel(async () => {
    const [u] = await env.DB.batch([
      env.DB.prepare("UPDATE pengumuman SET dicabut_pada = unixepoch() WHERE id = ? AND dicabut_pada IS NULL AND id IN (SELECT pengumuman_id FROM pengumuman_prov WHERE kode_prov = ?)").bind(Number(id), kode),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'cabut', 'pengumuman', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, String(id), JSON.stringify({ ringkas: "cabut pengumuman provinsi " + kode })),
    ]);
    return { ubah: u.meta.changes };
  });
}

// Jejak kerja tim provinsi ini, hanya tabel yang diurus admin wilayah.
export async function wilayahJejak(env, akun, hal = 1) {
  const kode = await lingkupWilayah(env, akun);
  const syarat = `j.siapa IN (${TIM_SQL}) AND (${JEJAK_SYARAT})`;
  return tanpaTabel(async () => {
    const [r, c] = await env.DB.batch([
      env.DB.prepare(`SELECT j.id, j.kapan AS waktu, a.nama, j.aksi, j.tabel, j.baris_id, json_extract(j.ke, '$.ringkas') AS ringkas FROM jejak j LEFT JOIN akun a ON a.id = j.siapa WHERE ${syarat} ORDER BY j.id DESC LIMIT ?2 OFFSET ?3`).bind(kode, HALAMAN_ADM, (hal1(hal) - 1) * HALAMAN_ADM),
      env.DB.prepare(`SELECT COUNT(*) AS n FROM jejak j WHERE ${syarat}`).bind(kode),
    ]);
    return { baris: r.results, total: c.results[0].n, per: HALAMAN_ADM };
  });
}
