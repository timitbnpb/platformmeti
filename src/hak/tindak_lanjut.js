// src/hak/tindak_lanjut.js: pintu D1 untuk tindak lanjut program kerja, rapor bulanan, percontohan, draf berita, dan tanya pakar (0088). Rute di src/tindak_lanjut.js.
import { ADM_HAK, gerbangAdm, gerbangMasuk, jejakAdm, mk, salah, tanpaTabel, terjemah, tolak } from "./inti.js";

const DALAM = ["pengurus", ...ADM_HAK];
const baru = async (fn) => tanpaTabel(async () => { try { return await fn(); } catch (e) { throw terjemah(e); } });
const semua = async (env, sql, ...v) => (await env.DB.prepare(sql).bind(...v).all()).results;

export async function akunSurel(env, akun, surel) {
  gerbangMasuk(akun);
  return (await env.DB.prepare("SELECT id FROM akun WHERE lower(surel) = lower(?)").bind(surel).first())?.id ?? null;
}

/* ---------- tugas tindak lanjut (9, 43) ---------- */
/** Dipanggil sebelum membuat baris proker: tabel wajib ada, dan tugas yang sama dari sumber yang sama tidak dibuat dua kali. */
export async function tugasAda(env, akun, d) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => !!(await env.DB.prepare(`SELECT 1 AS x FROM proker_tl t JOIN proker p ON p.id = t.proker_id
    WHERE p.status <> 'batal' AND p.unit = ? AND p.judul = ? AND t.sumber_jenis = ? AND t.sumber_id IS ?`).bind(d.unit, d.judul, d.sumber_jenis, d.sumber_id ?? null).first()));
}
export async function tugasPasang(env, akun, prokerId, d) {
  gerbangMasuk(akun);
  return baru(() => env.DB.prepare("INSERT INTO proker_tl (proker_id, sumber_jenis, sumber_id, pj, pj_akun) VALUES (?, ?, ?, ?, ?)")
    .bind(prokerId, d.sumber_jenis, d.sumber_id ?? null, d.pj, d.pj_akun ?? null).run());
}
// Pengurus dan admin melihat semua; pimpinan unitnya; penanggung jawab tugasnya sendiri.
export async function tugasDaftar(env, akun, pimpin, { sumber_jenis = null, sumber_id = null, saya = false } = {}) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => (await semua(env, `SELECT p.id, p.unit, p.judul, p.selesai AS tenggat, p.status, p.kemajuan, t.pj, t.sumber_jenis, t.sumber_id, (t.pj_akun = ?1) AS saya
    FROM proker_tl t JOIN proker p ON p.id = t.proker_id
    WHERE (?2 = 1 OR t.pj_akun = ?1 OR p.unit IN (SELECT value FROM json_each(?3))) AND (?4 IS NULL OR t.sumber_jenis = ?4) AND (?5 IS NULL OR t.sumber_id = ?5) AND (?6 = 0 OR t.pj_akun = ?1)
    ORDER BY p.selesai IS NULL, p.selesai, p.id LIMIT 500`,
    akun.id, DALAM.includes(akun.peran) ? 1 : 0, JSON.stringify([...pimpin]), sumber_jenis, sumber_id, saya ? 1 : 0)).map((r) => ({ ...r, saya: !!r.saya })));
}

/* ---------- rapor bulanan (44) ---------- */
// Hanya program yang sudah disahkan (usulan dan batal tidak dinilai), jadi aman untuk semua yang masuk: keluarnya judul dan hitungan.
export async function raporBahan(env, akun, unit = null) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const [p, h] = await env.DB.batch([
      env.DB.prepare("SELECT p.id, p.unit, p.judul, p.selesai, p.status, p.waktu, (SELECT COUNT(*) FROM proker_bukti b WHERE b.proker_id = p.id) AS bukti FROM proker p WHERE ?1 IS NULL OR p.unit = ?1 ORDER BY p.unit, p.id LIMIT 2000").bind(unit),
      env.DB.prepare("SELECT h.proker_id, h.ke, h.waktu FROM proker_riwayat h JOIN proker p ON p.id = h.proker_id WHERE ?1 IS NULL OR p.unit = ?1 ORDER BY h.id").bind(unit),
    ]);
    const riwayat = new Map();
    for (const r of h.results) riwayat.set(r.proker_id, [...(riwayat.get(r.proker_id) ?? []), r]);
    return p.results.map((r) => ({ ...r, riwayat: riwayat.get(r.id) ?? [] }));
  });
}

/* ---------- percontohan (46) ---------- */
const TERAKHIR = "(SELECT status FROM percontohan_riwayat r WHERE r.percontohan_id = c.id ORDER BY r.id DESC LIMIT 1) AS status";
const lihatCoba = (akun, pimpin) => ["(?1 = 1 OR c.akun_id = ?2 OR c.unit IN (SELECT value FROM json_each(?3)))", DALAM.includes(akun.peran) ? 1 : 0, akun.id, JSON.stringify([...pimpin])];

export async function percontohanDaftar(env, akun, pimpin, unit = null) {
  gerbangMasuk(akun);
  const [w, ...v] = lihatCoba(akun, pimpin);
  return tanpaTabel(async () => (await semua(env, `SELECT c.id, c.unit, c.judul, c.lokasi, c.dibuat, ${TERAKHIR}, (c.akun_id = ?2) AS milik FROM percontohan c WHERE ${w} AND (?4 IS NULL OR c.unit = ?4) ORDER BY c.id DESC LIMIT 300`, ...v, unit))
    .map((r) => ({ ...r, milik: !!r.milik, boleh: ADM_HAK.includes(akun.peran) || pimpin.has(r.unit) })));
}
export async function percontohanSatu(env, akun, pimpin, id) {
  gerbangMasuk(akun);
  const [w, ...v] = lihatCoba(akun, pimpin);
  return tanpaTabel(async () => {
    const r = await env.DB.prepare(`SELECT c.id, c.unit, c.judul, c.uraian, c.lokasi, c.dibuat, ${TERAKHIR}, (c.akun_id = ?2) AS milik FROM percontohan c WHERE ${w} AND c.id = ?4`).bind(...v, id).first();
    if (!r) return null;
    const riwayat = await semua(env, "SELECT status, alasan, waktu FROM percontohan_riwayat WHERE percontohan_id = ? ORDER BY id", id);
    return { ...r, milik: !!r.milik, boleh: ADM_HAK.includes(akun.peran) || pimpin.has(r.unit), riwayat };
  });
}
export async function percontohanBuat(env, akun, d) {
  gerbangMasuk(akun);
  return baru(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare("INSERT INTO percontohan (unit, judul, uraian, lokasi, akun_id) VALUES (?, ?, ?, ?, ?)").bind(d.unit, d.judul, d.uraian, d.lokasi ?? null, akun.id),
      env.DB.prepare("INSERT INTO percontohan_riwayat (percontohan_id, status, oleh) VALUES (last_insert_rowid(), 'diterima', ?)").bind(akun.id),
    ]);
    return { id: r.meta.last_row_id };
  });
}
// null = tidak ada atau tidak terlihat. Urutan status dijaga trigger (409).
export async function percontohanStatus(env, akun, pimpin, id, { status, alasan = null }) {
  const c = await percontohanSatu(env, akun, pimpin, id);
  if (!c) return null;
  if (!c.boleh) throw tolak("percontohan: hanya pimpinan unit atau admin");
  return baru(async () => {
    await env.DB.batch([
      env.DB.prepare("INSERT INTO percontohan_riwayat (percontohan_id, status, alasan, oleh) VALUES (?, ?, ?, ?)").bind(id, status, alasan, akun.id),
      jejakAdm(env, akun, "ubah", "percontohan", id, "status " + status),
    ]);
    return { id, status };
  });
}

/* ---------- draf berita dari laporan yang disetujui (89) ---------- */
// Hanya judul dan tanggal yang diambil: ringkasan, hasil, hadir, dan isi risalah adalah isi internal.
export async function drafSumber(env, akun, jenis, id) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const lama = await env.DB.prepare("SELECT b.ref FROM berita_draf d JOIN berita_meti b ON b.id = d.berita_id WHERE d.sumber_jenis = ? AND d.sumber_id = ?").bind(jenis, id).first();
    if (lama) return { ref: lama.ref };
    const r = jenis === "wilayah_laporan"
      ? await env.DB.prepare("SELECT judul, tanggal FROM wilayah_laporan WHERE id = ? AND status = 'disetujui'").bind(id).first()
      : await env.DB.prepare(`SELECT a.nama AS judul, COALESCE(substr(a.mulai, 1, 10), date(r.sah_pada, 'unixepoch', '+7 hours')) AS tanggal
          FROM acara_risalah r JOIN acara_ruang a ON a.id = r.ruang_id WHERE r.id = ? AND r.status = 'sah'`).bind(id).first();
    return r ?? null;
  });
}
export async function drafTautkan(env, akun, jenis, id, ref) {
  gerbangAdm(akun);
  return baru(() => env.DB.prepare("INSERT INTO berita_draf (sumber_jenis, sumber_id, berita_id, oleh) SELECT ?, ?, id, ? FROM berita_meti WHERE ref = ?").bind(jenis, id, akun.id, ref).run());
}

/* ---------- tanya pakar (94) ---------- */
export async function tanyaBuat(env, akun, d) {
  gerbangMasuk(akun);
  return baru(async () => ({ id: (await env.DB.prepare("INSERT INTO pakar_tanya (penanya, isi, jenis, sasaran_id) VALUES (?, ?, ?, ?)").bind(akun.id, d.isi, d.jenis ?? null, d.sasaran_id ?? null).run()).meta.last_row_id }));
}
const SAH = "FROM pakar_jawab j LEFT JOIN akun a ON a.id = j.pakar WHERE j.putusan = 'setuju' AND j.tanya_id IN (SELECT value FROM json_each(?))";
// Jawaban yang disetujui untuk daftar pertanyaan: satu-satunya bentuk jawaban yang boleh sampai ke penanya dan pembaca.
async function denganJawaban(env, tanya) {
  if (!tanya.length) return tanya;
  const j = await semua(env, `SELECT j.tanya_id, j.isi, j.dibuat, a.nama AS pakar_nama ${SAH}`, JSON.stringify(tanya.map((t) => t.id)));
  return tanya.map((t) => { const x = j.find((y) => y.tanya_id === t.id); return { ...t, jawaban: x ? { isi: x.isi, dibuat: x.dibuat, pakar_nama: x.pakar_nama } : null }; });
}
export async function tanyaSaya(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const saya = await denganJawaban(env, await semua(env, "SELECT id, isi, jenis, sasaran_id, dibuat, (pakar IS NOT NULL) AS diteruskan, batas FROM pakar_tanya WHERE penanya = ? ORDER BY id DESC LIMIT 100", akun.id));
    // pakar hanya menerima pertanyaan yang ditujukan kepadanya, tanpa nama penanya
    const tujuan = await semua(env, "SELECT id, isi, jenis, sasaran_id, batas, diteruskan FROM pakar_tanya WHERE pakar = ? ORDER BY batas, id LIMIT 100", akun.id);
    const milik = tujuan.length ? await semua(env, "SELECT id, tanya_id, isi, dibuat, putusan, alasan FROM pakar_jawab WHERE pakar = ? AND tanya_id IN (SELECT value FROM json_each(?)) ORDER BY id", akun.id, JSON.stringify(tujuan.map((t) => t.id))) : [];
    return { saya: saya.map((t) => ({ ...t, diteruskan: !!t.diteruskan })), untuk_saya: tujuan.map((t) => ({ ...t, jawaban: milik.filter((j) => j.tanya_id === t.id).map(({ tanya_id, ...j }) => j) })) };
  });
}
export async function tanyaTerjawab(env, akun, jenis, sasaranId) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => denganJawaban(env, await semua(env, `SELECT t.id, t.isi, t.dibuat FROM pakar_tanya t WHERE t.jenis = ? AND t.sasaran_id = ?
    AND EXISTS (SELECT 1 FROM pakar_jawab j WHERE j.tanya_id = t.id AND j.putusan = 'setuju') ORDER BY t.id DESC LIMIT 50`, jenis, sasaranId)));
}
export async function tanyaAntrean(env, akun) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const t = await semua(env, `SELECT t.id, t.isi, t.jenis, t.sasaran_id, t.dibuat, t.batas, p.nama AS penanya_nama, k.nama AS pakar_nama FROM pakar_tanya t
      LEFT JOIN akun p ON p.id = t.penanya LEFT JOIN akun k ON k.id = t.pakar ORDER BY t.id DESC LIMIT 200`);
    const j = t.length ? await semua(env, "SELECT id, tanya_id, isi, dibuat, putusan, alasan FROM pakar_jawab WHERE tanya_id IN (SELECT value FROM json_each(?)) ORDER BY id", JSON.stringify(t.map((x) => x.id))) : [];
    return t.map((x) => ({ ...x, jawaban: j.filter((y) => y.tanya_id === x.id).map(({ tanya_id, ...y }) => y) }));
  });
}
export async function tanyaTeruskan(env, akun, id, pakar, batas) {
  gerbangAdm(akun);
  return baru(async () => {
    const t = await env.DB.prepare("SELECT penanya, EXISTS (SELECT 1 FROM pakar_jawab j WHERE j.tanya_id = t.id AND (j.putusan IS NULL OR j.putusan = 'setuju')) AS terjawab FROM pakar_tanya t WHERE id = ?").bind(id).first();
    if (!t) return null;
    if (t.penanya === pakar) throw salah("penanya tidak bisa menjadi pakar pertanyaannya sendiri");
    if (t.terjawab) throw mk("konflik", 409, "sudah ada jawaban yang menunggu atau disetujui");
    await env.DB.batch([
      env.DB.prepare("UPDATE pakar_tanya SET pakar = ?, batas = ?, diteruskan_oleh = ?, diteruskan = unixepoch() WHERE id = ?").bind(pakar, batas, akun.id, id),
      jejakAdm(env, akun, "ubah", "pakar_tanya", id, "diteruskan ke pakar"),
    ]);
    return { id };
  });
}
export async function tanyaJawab(env, akun, id, isi) {
  gerbangMasuk(akun);
  return baru(async () => {
    const r = await env.DB.prepare("INSERT INTO pakar_jawab (tanya_id, pakar, isi) SELECT id, pakar, ? FROM pakar_tanya WHERE id = ? AND pakar = ?").bind(isi, id, akun.id).run();
    return r.meta.changes ? { id: r.meta.last_row_id } : null;
  });
}
export async function tanyaPutus(env, akun, jawabId, putusan, alasan) {
  gerbangAdm(akun);
  return baru(async () => {
    const r = await env.DB.prepare("UPDATE pakar_jawab SET putusan = ?, alasan = ?, diputus_oleh = ?, diputus = unixepoch() WHERE id = ? AND putusan IS NULL").bind(putusan, alasan ?? null, akun.id, jawabId).run();
    if (!r.meta.changes) return null;
    await jejakAdm(env, akun, "tinjau", "pakar_jawab", jawabId, "jawaban " + putusan).run();
    return { id: jawabId, putusan };
  });
}
