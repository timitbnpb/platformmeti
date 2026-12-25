// src/hak/setoran.js: satu-satunya pintu D1 untuk dokumen setoran pengguna (0061). Rute di src/setoran.js.
import { ADM_HAK, gerbangLingkup, gerbangMasuk, salah, tanpaTabel, terjemah, tolak } from "./inti.js";

export const SETORAN_JENIS = ["laporan", "data", "peta", "regulasi", "kajian", "presentasi", "lainnya"];
export const SETORAN_STATUS = ["menunggu", "disetujui", "ditolak", "ditarik"];
export const SETORAN_MAKS_MENUNGGU = 10;
export const SETORAN_PER = 10;
const LIHAT_METI = ["pengurus", ...ADM_HAK]; // sama dengan akses 'pengurus' di pustaka unggahan
const KOLOM = ["judul", "jenis", "topik", "prov", "tahun", "penerbit", "tautan", "uraian", "kunci", "tipe", "ukuran", "hak", "berbagi", "tampil_nama"];
const LIHAT = "s.id, s.judul, s.jenis, s.topik, s.prov, s.tahun, s.penerbit, s.tautan, s.uraian, s.tipe, s.ukuran, s.berbagi";
const jejak = (env, akun, aksi, id, ringkas) => env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, ?, 'setoran', ?, ? WHERE changes() > 0")
  .bind(akun.id, akun.peran, aksi, id, JSON.stringify({ ringkas }));

// d sudah divalidasi rute. { id } | { penuh: true }. Batas menunggu dijaga dalam satu pernyataan.
export async function setoranBuat(env, akun, d) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare(`INSERT INTO setoran (akun_id, ${KOLOM.join(", ")}) SELECT ?, ${KOLOM.map(() => "?").join(", ")} WHERE (SELECT COUNT(*) FROM setoran WHERE akun_id = ? AND status = 'menunggu') < ${SETORAN_MAKS_MENUNGGU}`)
          .bind(akun.id, ...KOLOM.map((k) => d[k] ?? null), akun.id),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'kirim', 'setoran', CAST(last_insert_rowid() AS TEXT), ? WHERE changes() > 0").bind(akun.id, akun.peran, JSON.stringify({ ringkas: "setor dokumen" })),
      ]);
      return r.meta.changes ? { id: r.meta.last_row_id } : { penuh: true };
    } catch (e) { throw terjemah(e); }
  });
}

export async function setoranSaya(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT ${LIHAT}, s.status, s.alasan, s.dibuat FROM setoran s WHERE s.akun_id = ? ORDER BY s.id DESC LIMIT 100`).bind(akun.id).all()).results); // ponytail: 100 terbaru, paginasi server bila ada akun yang melewatinya
}

// Dokumen disetujui untuk Pustaka. Nama penyetor hanya bila ia memilih; 'meti' hanya untuk pengurus dan admin.
export async function setoranTerbit(env, akun, { q = "", jenis = "", topik = "", hal = 1 } = {}) {
  gerbangMasuk(akun);
  const syarat = ["s.status = 'disetujui'"], nilai = [];
  if (!LIHAT_METI.includes(akun.peran)) syarat.push("s.berbagi = 'semua'");
  if (jenis) { syarat.push("s.jenis = ?"); nilai.push(jenis); }
  if (topik) { syarat.push("s.topik = ?"); nilai.push(topik); }
  if (q) { syarat.push("instr(lower(s.judul || ' ' || s.penerbit || ' ' || s.uraian), lower(?)) > 0"); nilai.push(q); }
  const w = syarat.join(" AND ");
  return tanpaTabel(async () => {
    const [n, b] = await env.DB.batch([
      env.DB.prepare(`SELECT COUNT(*) AS n FROM setoran s WHERE ${w}`).bind(...nilai),
      env.DB.prepare(`SELECT ${LIHAT}, CASE WHEN s.tampil_nama = 1 THEN a.nama END AS penyetor FROM setoran s JOIN akun a ON a.id = s.akun_id WHERE ${w} ORDER BY s.id DESC LIMIT ${SETORAN_PER} OFFSET ?`).bind(...nilai, (hal - 1) * SETORAN_PER),
    ]);
    return { total: n.results[0].n, per: SETORAN_PER, baris: b.results };
  });
}

// { kunci, tipe, judul } bila akun boleh mengunduh; false = tidak ada atau bukan haknya (rute membalas 404).
export async function setoranBerkas(env, akun, id, prov = null) {
  gerbangMasuk(akun);
  if (prov !== null) gerbangLingkup(akun, prov);
  return tanpaTabel(async () => {
    const r = await env.DB.prepare("SELECT akun_id, status, prov, berbagi, kunci, tipe, judul FROM setoran WHERE id = ?").bind(id).first();
    if (!r || r.status === "ditarik") return false;
    const boleh = r.akun_id === akun.id || ADM_HAK.includes(akun.peran) || (prov !== null && r.prov === prov) || (r.status === "disetujui" && (r.berbagi === "semua" || LIHAT_METI.includes(akun.peran)));
    return boleh ? r : false;
  });
}

// Penyetor menarik miliknya. { kunci } supaya rute membuang berkasnya; false = bukan miliknya atau tidak bisa ditarik.
export async function setoranTarik(env, akun, id) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const lama = await env.DB.prepare("SELECT kunci FROM setoran WHERE id = ? AND akun_id = ? AND status IN ('menunggu','disetujui','ditolak')").bind(id, akun.id).first();
    if (!lama) return false;
    const [u] = await env.DB.batch([
      env.DB.prepare("UPDATE setoran SET status = 'ditarik' WHERE id = ? AND akun_id = ? AND status IN ('menunggu','disetujui','ditolak')").bind(id, akun.id),
      jejak(env, akun, "cabut", String(id), "tarik setoran"),
    ]);
    return u.meta.changes ? lama : false;
  });
}

export async function setoranAntrean(env, akun, status, hal, prov = null) {
  gerbangLingkup(akun, prov);
  if (!SETORAN_STATUS.includes(status)) throw salah("status tidak sah");
  return tanpaTabel(async () => {
    const [n, b] = await env.DB.batch([
      env.DB.prepare("SELECT COUNT(*) AS n FROM setoran WHERE status = ?1 AND (?2 IS NULL OR prov = ?2)").bind(status, prov),
      env.DB.prepare(`SELECT ${LIHAT}, s.status, s.alasan, s.dibuat, a.nama AS penyetor, s.akun_id = ?1 AS milik_sendiri FROM setoran s JOIN akun a ON a.id = s.akun_id WHERE s.status = ?2 AND (?4 IS NULL OR s.prov = ?4) ORDER BY s.id DESC LIMIT ${SETORAN_PER} OFFSET ?3`).bind(akun.id, status, (hal - 1) * SETORAN_PER, prov),
    ]);
    return { total: n.results[0].n, per: SETORAN_PER, baris: b.results };
  });
}

// Putus sekali. { ok } | { ada: false } | { sudah: true }. Admin tidak memutus setorannya sendiri.
// cabut = menarik persetujuan: hanya dari 'disetujui' menjadi 'ditolak' beralasan (CHECK 0061 tidak memuat 'dicabut'), boleh juga atas miliknya.
export async function setoranPutus(env, akun, id, { status, alasan = null, judul = null, jenis = null, topik = null, cabut = false }, prov = null) {
  gerbangLingkup(akun, prov);
  return tanpaTabel(async () => {
    const r = await env.DB.prepare("SELECT akun_id FROM setoran WHERE id = ?1 AND (?2 IS NULL OR prov = ?2)").bind(id, prov).first();
    if (!r) return { ada: false };
    if (!cabut && r.akun_id === akun.id) throw tolak("admin tidak memutus setorannya sendiri");
    const [u] = await env.DB.batch([
      env.DB.prepare("UPDATE setoran SET status = ?, alasan = ?, judul = COALESCE(?, judul), jenis = COALESCE(?, jenis), topik = COALESCE(?, topik), diputus_oleh = ?, diputus_pada = unixepoch() WHERE id = ? AND status = ? AND (? = 1 OR akun_id <> ?)")
        .bind(status, alasan, judul, jenis, topik, akun.id, id, cabut ? "disetujui" : "menunggu", cabut ? 1 : 0, akun.id),
      jejak(env, akun, cabut ? "cabut" : "tinjau", String(id), cabut ? "cabut setoran" : "setoran " + status),
    ]);
    return u.meta.changes ? { ok: true } : { sudah: true };
  });
}
