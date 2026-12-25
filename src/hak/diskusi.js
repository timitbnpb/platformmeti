// src/hak/diskusi.js: diskusi artikel (0064) di balik pintu D1 hak.js. Akun selalu dari sesi; milik orang lain = tidak ada (rute membalas 404).
import { ADM_HAK, gerbangAdm, gerbangMasuk, kini, tanpaTabel, terjemah, tolak } from "./inti.js";

export const DISKUSI_PER = 10;
export const DISKUSI_SUNTING = 15 * 60;
const PER_ADM = 20;

const adm = (akun) => (ADM_HAK.includes(akun.peran) ? 1 : 0);
const DILAPORKAN = (id) => `EXISTS (SELECT 1 FROM diskusi_lapor l WHERE l.komentar_id = ${id} AND l.selesai = 0)`;
// Jejak hanya bila pernyataan sebelumnya di batch benar mengubah baris.
const jejak = (env, akun, aksi, tabel, baris, ringkas) =>
  env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, ?, ?, ?, ? WHERE changes() > 0")
    .bind(akun.id, akun.peran, aksi, tabel, String(baris).slice(0, 80), JSON.stringify({ ringkas: ringkas.slice(0, 300) }));
const jalan = (fn) => tanpaTabel(async () => { try { return await fn(); } catch (e) { throw terjemah(e); } });

export async function diskusiHitung(env, akun, jenis, ids) {
  gerbangMasuk(akun);
  const tanya = ids.map(() => "?").join(",");
  return jalan(async () => {
    const [s, k] = await env.DB.batch([
      env.DB.prepare(`SELECT sasaran_id AS id, COUNT(*) AS n, MAX(akun_id = ?) AS saya FROM diskusi_suka WHERE jenis = ? AND sasaran_id IN (${tanya}) GROUP BY sasaran_id`).bind(akun.id, jenis, ...ids),
      env.DB.prepare(`SELECT sasaran_id AS id, COUNT(*) AS n FROM diskusi_komentar WHERE jenis = ? AND tersembunyi = 0 AND dihapus = 0 AND sasaran_id IN (${tanya}) GROUP BY sasaran_id`).bind(jenis, ...ids),
    ]);
    const hasil = Object.fromEntries(ids.map((id) => [id, { suka: 0, komentar: 0, saya: false }]));
    for (const r of s.results) Object.assign(hasil[r.id], { suka: r.n, saya: !!r.saya });
    for (const r of k.results) hasil[r.id].komentar = r.n;
    return hasil;
  });
}

const KOLOM = `k.id, k.akun_id, a.nama, k.induk_id, k.isi, k.tersembunyi, k.alasan, k.dihapus, k.dibuat, k.diubah,
  (SELECT COUNT(*) FROM diskusi_suka_komentar s WHERE s.komentar_id = k.id) AS suka,
  EXISTS (SELECT 1 FROM diskusi_suka_komentar s WHERE s.komentar_id = k.id AND s.akun_id = ?) AS disukai,
  ${DILAPORKAN("k.id")} AS dilaporkan`;
// Isi komentar yang dihapus atau disembunyikan tidak keluar, kecuali ke penulisnya (tersembunyi) dan admin.
const bentuk = (akun) => (x) => {
  const milik = x.akun_id === akun.id, lihat = !x.dihapus && (!x.tersembunyi || milik || adm(akun) === 1);
  return { id: x.id, akun_id: x.akun_id, nama: x.nama, isi: lihat ? x.isi : null, dibuat: x.dibuat, diubah: x.diubah, dihapus: !!x.dihapus, tersembunyi: x.tersembunyi,
    alasan: adm(akun) || milik ? x.alasan : null, suka: x.suka, disukai: !!x.disukai, milik, bisaSunting: milik && !x.dihapus && !x.tersembunyi && !x.dilaporkan && kini() - x.dibuat <= DISKUSI_SUNTING };
};

export async function diskusiBaca(env, akun, jenis, id, urut, hal) {
  gerbangMasuk(akun);
  // Induk yang tersembunyi tampil hanya bila masih punya balasan tampak (atau milik sendiri / admin).
  const tampak = "k.jenis = ? AND k.sasaran_id = ? AND k.induk_id IS NULL AND (k.tersembunyi = 0 OR k.dihapus = 1 OR ? = 1 OR k.akun_id = ? OR EXISTS (SELECT 1 FROM diskusi_komentar b WHERE b.induk_id = k.id AND b.tersembunyi = 0 AND b.dihapus = 0))";
  const w = [jenis, id, adm(akun), akun.id];
  return jalan(async () => {
    const [i, c, s] = await env.DB.batch([
      env.DB.prepare(`SELECT ${KOLOM} FROM diskusi_komentar k JOIN akun a ON a.id = k.akun_id WHERE ${tampak} ORDER BY ${urut === "suka" ? "suka DESC, " : ""}k.id DESC LIMIT ? OFFSET ?`)
        .bind(akun.id, ...w, DISKUSI_PER, (hal - 1) * DISKUSI_PER),
      env.DB.prepare(`SELECT COUNT(*) AS n FROM diskusi_komentar k WHERE ${tampak}`).bind(...w),
      env.DB.prepare("SELECT COUNT(*) AS n, MAX(akun_id = ?) AS saya FROM diskusi_suka WHERE jenis = ? AND sasaran_id = ?").bind(akun.id, jenis, id),
    ]);
    const induk = i.results.map(bentuk(akun));
    const balasan = induk.length ? (await env.DB.prepare(`SELECT ${KOLOM} FROM diskusi_komentar k JOIN akun a ON a.id = k.akun_id
      WHERE k.induk_id IN (${induk.map(() => "?").join(",")}) AND (k.dihapus = 1 OR k.tersembunyi = 0 OR k.akun_id = ? OR ? = 1) ORDER BY k.id LIMIT 500`)
      .bind(akun.id, ...induk.map((x) => x.id), akun.id, adm(akun)).all()).results : [];
    const b = bentuk(akun);
    return { baris: induk.map((x) => ({ ...x, balasan: balasan.filter((y) => y.induk_id === x.id).map(b) })), total: c.results[0].n, per: DISKUSI_PER, suka: s.results[0].n, saya: !!s.results[0].saya };
  });
}

export async function diskusiSuka(env, akun, jenis, id, suka) {
  gerbangMasuk(akun);
  return jalan(async () => {
    const r = await env.DB.batch([
      suka ? env.DB.prepare("INSERT OR IGNORE INTO diskusi_suka (jenis, sasaran_id, akun_id) VALUES (?, ?, ?)").bind(jenis, id, akun.id)
        : env.DB.prepare("DELETE FROM diskusi_suka WHERE jenis = ? AND sasaran_id = ? AND akun_id = ?").bind(jenis, id, akun.id),
      jejak(env, akun, suka ? "tambah" : "hapus", "diskusi_suka", `${jenis}:${id}`, "suka diskusi"),
      env.DB.prepare("SELECT COUNT(*) AS n FROM diskusi_suka WHERE jenis = ? AND sasaran_id = ?").bind(jenis, id),
    ]);
    return { suka: r[2].results[0].n, saya: suka };
  });
}

// null = induk tidak ada, tersembunyi, dihapus, sasaran lain, atau sudah berupa balasan.
export async function diskusiTulis(env, akun, jenis, id, isi, induk) {
  gerbangMasuk(akun);
  return jalan(async () => {
    const [r] = await env.DB.batch([
      induk == null
        ? env.DB.prepare("INSERT INTO diskusi_komentar (jenis, sasaran_id, akun_id, isi) VALUES (?, ?, ?, ?)").bind(jenis, id, akun.id, isi)
        : env.DB.prepare("INSERT INTO diskusi_komentar (jenis, sasaran_id, akun_id, induk_id, isi) SELECT ?1, ?2, ?3, ?4, ?5 WHERE EXISTS (SELECT 1 FROM diskusi_komentar WHERE id = ?4 AND jenis = ?1 AND sasaran_id = ?2 AND induk_id IS NULL AND tersembunyi = 0 AND dihapus = 0)").bind(jenis, id, akun.id, induk, isi),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'kirim', 'diskusi_komentar', CAST(last_insert_rowid() AS TEXT), ? WHERE changes() > 0")
        .bind(akun.id, akun.peran, JSON.stringify({ ringkas: `komentar ${jenis} ${id}`.slice(0, 300) })),
    ]);
    return r.meta.changes ? { id: r.meta.last_row_id } : null;
  });
}

// "ok" | "lewat" (lebih dari 15 menit, tersembunyi, atau sedang dilaporkan) | null (bukan miliknya, tidak ada, sudah dihapus).
export async function diskusiSunting(env, akun, id, isi) {
  gerbangMasuk(akun);
  return jalan(async () => {
    const [u] = await env.DB.batch([
      env.DB.prepare(`UPDATE diskusi_komentar SET isi = ?, diubah = ? WHERE id = ? AND akun_id = ? AND dihapus = 0 AND tersembunyi = 0 AND dibuat >= ? AND NOT ${DILAPORKAN("diskusi_komentar.id")}`).bind(isi, kini(), id, akun.id, kini() - DISKUSI_SUNTING),
      jejak(env, akun, "ubah", "diskusi_komentar", id, "sunting komentar"),
    ]);
    if (u.meta.changes) return "ok";
    return (await env.DB.prepare("SELECT 1 AS x FROM diskusi_komentar WHERE id = ? AND akun_id = ? AND dihapus = 0").bind(id, akun.id).first()) ? "lewat" : null;
  });
}

export async function diskusiHapus(env, akun, id) {
  gerbangMasuk(akun);
  return jalan(async () => {
    const [u] = await env.DB.batch([
      // yang sedang dilaporkan atau disembunyikan tetap menyimpan isi supaya admin bisa meninjaunya
      env.DB.prepare(`UPDATE diskusi_komentar SET dihapus = 1, isi = CASE WHEN tersembunyi <> 0 OR ${DILAPORKAN("diskusi_komentar.id")} THEN isi ELSE 'dihapus' END WHERE id = ? AND akun_id = ? AND dihapus = 0`).bind(id, akun.id),
      jejak(env, akun, "hapus", "diskusi_komentar", id, "hapus komentar sendiri"),
    ]);
    return u.meta.changes === 1;
  });
}

export async function diskusiSukaKomentar(env, akun, id, suka) {
  gerbangMasuk(akun);
  return jalan(async () => {
    if (!(await env.DB.prepare("SELECT 1 AS x FROM diskusi_komentar WHERE id = ? AND tersembunyi = 0 AND dihapus = 0").bind(id).first())) return null;
    const r = await env.DB.batch([
      suka ? env.DB.prepare("INSERT OR IGNORE INTO diskusi_suka_komentar (komentar_id, akun_id) VALUES (?, ?)").bind(id, akun.id)
        : env.DB.prepare("DELETE FROM diskusi_suka_komentar WHERE komentar_id = ? AND akun_id = ?").bind(id, akun.id),
      jejak(env, akun, suka ? "tambah" : "hapus", "diskusi_suka_komentar", id, "suka komentar"),
      env.DB.prepare("SELECT COUNT(*) AS n FROM diskusi_suka_komentar WHERE komentar_id = ?").bind(id),
    ]);
    return { suka: r[2].results[0].n, saya: suka };
  });
}

// Satu laporan per akun; tiga akun berbeda menyembunyikan sementara. null = tidak ada atau milik sendiri.
export async function diskusiLapor(env, akun, id, alasan) {
  gerbangMasuk(akun);
  return jalan(async () => {
    if (!(await env.DB.prepare("SELECT 1 AS x FROM diskusi_komentar WHERE id = ? AND akun_id <> ? AND dihapus = 0 AND tersembunyi <> 1").bind(id, akun.id).first())) return null;
    await env.DB.batch([
      env.DB.prepare("INSERT OR IGNORE INTO diskusi_lapor (komentar_id, akun_id, alasan) VALUES (?, ?, ?)").bind(id, akun.id, alasan),
      jejak(env, akun, "kirim", "diskusi_lapor", id, "lapor komentar"),
      env.DB.prepare("UPDATE diskusi_komentar SET tersembunyi = 2 WHERE id = ? AND tersembunyi = 0 AND (SELECT COUNT(*) FROM diskusi_lapor WHERE komentar_id = ? AND selesai = 0) >= 3").bind(id, id),
      jejak(env, akun, "ubah", "diskusi_komentar", id, "disembunyikan sementara: tiga laporan"),
    ]);
    return true;
  });
}

// Diskusi ramai tujuh hari terakhir dan komentar terbaru.
export async function diskusiRingkas(env, akun) {
  gerbangMasuk(akun);
  const sejak = kini() - 7 * 86400;
  return jalan(async () => {
    const [r, t] = await env.DB.batch([
      env.DB.prepare(`SELECT jenis, sasaran_id AS id, SUM(k) AS komentar, SUM(s) AS suka FROM (
          SELECT jenis, sasaran_id, 1 AS k, 0 AS s FROM diskusi_komentar WHERE dibuat >= ?1 AND tersembunyi = 0 AND dihapus = 0
          UNION ALL SELECT jenis, sasaran_id, 0, 1 FROM diskusi_suka WHERE dibuat >= ?1)
        GROUP BY jenis, sasaran_id ORDER BY SUM(k) * 2 + SUM(s) DESC, jenis, sasaran_id LIMIT 8`).bind(sejak),
      env.DB.prepare("SELECT k.id, k.jenis, k.sasaran_id, substr(k.isi, 1, 200) AS isi, k.dibuat, k.akun_id, a.nama FROM diskusi_komentar k JOIN akun a ON a.id = k.akun_id WHERE k.tersembunyi = 0 AND k.dihapus = 0 ORDER BY k.id DESC LIMIT 10"),
    ]);
    return { ramai: r.results, terbaru: t.results };
  });
}

const ANTRE = `((k.dihapus = 0 AND k.tersembunyi <> 0) OR ${DILAPORKAN("k.id")})`;
export async function diskusiAntrean(env, akun, hal) {
  gerbangAdm(akun);
  return jalan(async () => {
    const [b, c] = await env.DB.batch([
      env.DB.prepare(`SELECT k.id, k.jenis, k.sasaran_id, k.isi, k.tersembunyi, k.dihapus, k.alasan, k.dibuat, a.nama,
          (SELECT COUNT(*) FROM diskusi_lapor l WHERE l.komentar_id = k.id AND l.selesai = 0) AS laporan,
          (SELECT l.alasan FROM diskusi_lapor l WHERE l.komentar_id = k.id ORDER BY l.dibuat DESC, l.akun_id DESC LIMIT 1) AS alasan_lapor
        FROM diskusi_komentar k JOIN akun a ON a.id = k.akun_id WHERE ${ANTRE} ORDER BY (k.tersembunyi = 1), laporan DESC, k.id DESC LIMIT ? OFFSET ?`).bind(PER_ADM, (hal - 1) * PER_ADM),
      env.DB.prepare(`SELECT COUNT(*) AS n FROM diskusi_komentar k WHERE ${ANTRE}`),
    ]);
    return { baris: b.results, total: c.results[0].n, per: PER_ADM };
  });
}

// Putus sekali: UPDATE hanya bila keadaan berubah. Menampilkan lagi menutup laporan yang ada.
export async function diskusiTinjau(env, akun, id, sembunyi, alasan) {
  gerbangAdm(akun);
  return jalan(async () => {
    if (!sembunyi && (await env.DB.prepare("SELECT 1 AS x FROM diskusi_komentar WHERE id = ? AND akun_id = ?").bind(id, akun.id).first())) throw tolak("diskusi: tidak boleh meloloskan komentar sendiri");
    const [u] = await env.DB.batch([
      sembunyi ? env.DB.prepare(`UPDATE diskusi_komentar AS k SET tersembunyi = 1, alasan = ? WHERE k.id = ? AND k.tersembunyi <> 1 AND (k.dihapus = 0 OR ${DILAPORKAN("k.id")})`).bind(alasan, id)
        : env.DB.prepare(`UPDATE diskusi_komentar AS k SET tersembunyi = 0, alasan = NULL WHERE k.id = ? AND ${ANTRE}`).bind(id),
      jejak(env, akun, "tinjau", "diskusi_komentar", id, sembunyi ? "sembunyikan komentar: " + alasan : "tampilkan komentar"),
      env.DB.prepare("UPDATE diskusi_lapor SET selesai = 1 WHERE komentar_id = ? AND selesai = 0").bind(id),
    ]);
    return u.meta.changes === 1;
  });
}
