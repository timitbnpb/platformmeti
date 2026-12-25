// src/hak/tulisan.js: media tulisan (MEDIA-TULISAN.md, migrasi 0076) di balik pintu D1 hak.js.
// Hak: semua yang masuk menulis dan mengubah miliknya; draf orang lain tak terbaca siapa pun; STAF membaca kiriman dan menyunting yang dikembalikan;
// TERBIT menerbitkan, menolak, menarik, mengoreksi. Tidak seorang pun memutus tulisannya sendiri (juga ditegakkan trigger).
import { catatLaju, gerbangMasuk, mk, salah, tanpaTabel, terjemah, tolak } from "./inti.js";

export const TULISAN_STAF = ["kurator", "admin", "pengurus", "super"];
export const TULISAN_TERBIT = ["kurator", "pengurus", "super"];
export const BATAS_MENUNGGU = 5;
const BATAS_SIMPAN = 20, JENDELA_SIMPAN = 600, PER = 12;
const AKSI_PUTUS = { terbit: ["dikirim", "terbit"], perbaikan: ["dikirim", "perbaikan"], tolak: ["dikirim", "ditolak"], tarik: ["terbit", "ditarik"] };

const gerbang = (akun, himpunan) => { gerbangMasuk(akun); if (himpunan && !himpunan.includes(akun.peran)) throw tolak("tulisan: bukan redaksi"); };
const konflik = (pesan) => mk("konflik", 409, pesan);
const jalan = (fn) => tanpaTabel(async () => { try { return await fn(); } catch (e) { throw terjemah(e); } });
// jejak hanya bila pernyataan tepat sebelumnya mengubah baris
const jejak = (env, akun, aksi, id, ringkas) => env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, ?, 'tulisan', ?, ? WHERE changes() > 0")
  .bind(akun.id, akun.peran, aksi, String(id), JSON.stringify({ ringkas }));
// nama dari akun; lembaga hanya bila pemiliknya menampilkan bagian pekerjaan di profil
const PENULIS = "a.nama AS penulis, CASE WHEN json_extract(p.privasi, '$.pekerjaan') IS NOT 'admin' THEN p.instansi END AS lembaga";
const DARI = "FROM tulisan t JOIN akun a ON a.id = t.oleh LEFT JOIN profil p ON p.akun_id = t.oleh";
const KARTU = `t.id, t.slug, t.judul, t.ringkasan, t.rubrik, t.topik, t.prov, t.terbit_pada, t.oleh AS penulis_id, ${PENULIS}, json_extract(t.isi, '$') AS isi`;
const sumberDari = (env, id) => env.DB.prepare("SELECT judul, penerbit, url, tanggal FROM tulisan_sumber WHERE tulisan_id = ? ORDER BY id").bind(id);
const tambahSumber = (env, id, sumber) => sumber.map((s) => env.DB.prepare("INSERT INTO tulisan_sumber (tulisan_id, judul, penerbit, url, tanggal) VALUES (?, ?, ?, ?, ?)")
  .bind(id, s.judul, s.penerbit, s.url, s.tanggal));
const nilai = (d) => [d.judul, d.ringkasan, d.rubrik, JSON.stringify(d.isi), d.topik, d.prov, d.kepentingan, d.bantuan_ai ? 1 : 0];

export async function tulisanTerbit(env, akun, { rubrik = null, topik = null, prov = null, penulis = null, q = null, halaman = 1 } = {}) {
  gerbang(akun);
  const di = ["t.status = 'terbit'"], b = [];
  for (const [kolom, v] of [["t.rubrik", rubrik], ["t.topik", topik], ["t.prov", prov], ["t.oleh", penulis]]) if (v !== null) { di.push(`${kolom} = ?`); b.push(v); }
  if (q !== null) { di.push("(instr(lower(t.judul), lower(?)) > 0 OR instr(lower(t.ringkasan), lower(?)) > 0)"); b.push(q, q); }
  // halaman depan tanpa saringan: tiga terbaru per rubrik, di luar tujuh teratas (utama + terbaru)
  const depan = di.length === 1 && halaman === 1;
  const W = di.join(" AND ");
  return jalan(async () => {
    const [n, r] = await env.DB.batch([
      env.DB.prepare(`SELECT count(*) AS n FROM tulisan t WHERE ${W}`).bind(...b),
      env.DB.prepare(`SELECT ${KARTU} ${DARI} WHERE ${W} ORDER BY t.terbit_pada DESC, t.id DESC LIMIT ${PER} OFFSET ?`).bind(...b, (halaman - 1) * PER),
    ]);
    const kelompok = depan && n.results[0].n > 7 ? (await env.DB.prepare(
      `SELECT ${KARTU} ${DARI} WHERE t.id IN (SELECT id FROM (SELECT id, row_number() OVER (PARTITION BY rubrik ORDER BY terbit_pada DESC, id DESC) AS urut FROM tulisan
       WHERE status = 'terbit' AND id NOT IN (SELECT id FROM tulisan WHERE status = 'terbit' ORDER BY terbit_pada DESC, id DESC LIMIT 7)) WHERE urut <= 3) ORDER BY t.terbit_pada DESC, t.id DESC`).all()).results : [];
    return { jumlah: n.results[0].n, halaman, per: PER, baris: r.results, kelompok };
  });
}

export async function tulisanBacaTerbit(env, akun, slug) {
  gerbang(akun);
  return jalan(async () => {
    const t = await env.DB.prepare(`SELECT ${KARTU}, t.kepentingan, t.bantuan_ai, t.versi ${DARI} WHERE t.slug = ? AND t.status = 'terbit'`).bind(slug).first();
    if (!t) return { ada: false };
    const [s, k, l] = await env.DB.batch([
      sumberDari(env, t.id),
      env.DB.prepare("SELECT isi, waktu FROM tulisan_catatan WHERE tulisan_id = ? AND jenis = 'koreksi' ORDER BY id").bind(t.id),
      env.DB.prepare(`SELECT ${KARTU} ${DARI} WHERE t.status = 'terbit' AND t.id <> ? AND (t.rubrik = ? OR t.topik = ?) ORDER BY (t.topik IS ?) DESC, t.terbit_pada DESC LIMIT 3`).bind(t.id, t.rubrik, t.topik, t.topik),
    ]);
    return { ada: true, tulisan: t, sumber: s.results, koreksi: k.results, terkait: l.results };
  });
}

export async function tulisanSaya(env, akun) {
  gerbang(akun);
  return jalan(async () => (await env.DB.prepare("SELECT id, slug, judul, rubrik, status, versi, alasan, terbit_pada, diubah FROM tulisan WHERE oleh = ? ORDER BY diubah DESC, id DESC LIMIT 100").bind(akun.id).all()).results);
}

export async function tulisanAntrean(env, akun, status) {
  gerbang(akun, TULISAN_STAF);
  if (!["dikirim", "perbaikan", "terbit", "ditolak", "ditarik"].includes(status)) throw salah("status tidak sah");
  return jalan(async () => (await env.DB.prepare(`SELECT t.id, t.slug, t.judul, t.rubrik, t.status, t.versi, t.oleh AS penulis_id, ${PENULIS}, t.diubah, t.terbit_pada ${DARI} WHERE t.status = ? ORDER BY t.diubah, t.id LIMIT 200`).bind(status).all()).results);
}

// Satu tulisan utuh. redaksi = false: hanya milik sendiri. redaksi = true: STAF, bukan draf. Selain itu "tidak ada" (tanpa membocorkan keberadaan).
export async function tulisanBuka(env, akun, id, redaksi = false) {
  gerbang(akun, redaksi ? TULISAN_STAF : null);
  return jalan(async () => {
    const t = await env.DB.prepare(`SELECT t.*, ${PENULIS} ${DARI} WHERE t.id = ? AND ${redaksi ? "t.status <> 'draf' AND ? > 0" : "t.oleh = ?"}`).bind(id, akun.id).first();
    if (!t) return { ada: false };
    const [s, c, v] = await env.DB.batch([
      sumberDari(env, id),
      env.DB.prepare("SELECT jenis, isi, waktu FROM tulisan_catatan WHERE tulisan_id = ? ORDER BY id").bind(id),
      env.DB.prepare("SELECT versi, status, judul, ringkasan, rubrik, isi, kepentingan, sumber, waktu FROM tulisan_versi WHERE tulisan_id = ? ORDER BY id").bind(id),
    ]);
    return { ada: true, tulisan: t, sumber: s.results, catatan: c.results, versi: v.results };
  });
}

async function lajuSimpan(env, akun) {
  if ((await catatLaju(env, "koreksi:tl" + akun.id, JENDELA_SIMPAN)) > BATAS_SIMPAN) throw mk("laju_terlampaui", 429, "simpan draf terlalu sering");
}

// d sudah divalidasi rute; slug dibuat server.
export async function tulisanBuat(env, akun, d, slug) {
  gerbang(akun);
  return jalan(async () => {
    await lajuSimpan(env, akun);
    const induk = "(SELECT id FROM tulisan WHERE slug = ?)"; // slug unik, buatan server
    const hasil = await env.DB.batch([
      env.DB.prepare("INSERT INTO tulisan (judul, ringkasan, rubrik, isi, topik, prov, kepentingan, bantuan_ai, slug, oleh) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").bind(...nilai(d), slug, akun.id),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, 'tambah', 'tulisan', CAST(last_insert_rowid() AS TEXT), ?)").bind(akun.id, akun.peran, JSON.stringify({ ringkas: "draf tulisan" })),
      ...d.sumber.map((s) => env.DB.prepare(`INSERT INTO tulisan_sumber (tulisan_id, judul, penerbit, url, tanggal) VALUES (${induk}, ?, ?, ?, ?)`).bind(slug, s.judul, s.penerbit, s.url, s.tanggal)),
    ]);
    return { id: hasil[0].meta.last_row_id, slug };
  });
}

// Penulis: draf atau perbaikan miliknya. Redaksi: tulisan orang lain yang dikembalikan (perbaikan); penyuntingnya tercatat dan tak boleh menerbitkan.
export async function tulisanSimpan(env, akun, id, d, revisi, redaksi = false) {
  gerbang(akun, redaksi ? TULISAN_STAF : null);
  return jalan(async () => {
    const t = await env.DB.prepare("SELECT oleh, status FROM tulisan WHERE id = ?").bind(id).first(); // oleh tak pernah berubah (trigger)
    if (!t || (redaksi ? t.status === "draf" : t.oleh !== akun.id)) return { ada: false };
    if (redaksi && t.oleh === akun.id) throw tolak("tulisan sendiri diubah lewat jalur penulis");
    const status = redaksi ? ["perbaikan"] : ["draf", "perbaikan"];
    if (!status.includes(t.status)) throw konflik("tulisan beku");
    if (!redaksi) await lajuSimpan(env, akun);
    const [u] = await env.DB.batch([
      env.DB.prepare(`UPDATE tulisan SET judul = ?, ringkasan = ?, rubrik = ?, isi = ?, topik = ?, prov = ?, kepentingan = ?, bantuan_ai = ?, penyunting = COALESCE(?, penyunting), revisi = ?, diubah = unixepoch() WHERE id = ? AND status IN (${status.map(() => "?").join(",")}) RETURNING id`)
        .bind(...nilai(d), redaksi ? akun.id : null, revisi + 1, id, ...status), // revisi basi: trigger tulisan_revisi membatalkan batch (409)
      jejak(env, akun, "ubah", id, redaksi ? "sunting redaksi" : "simpan draf"),
      env.DB.prepare("DELETE FROM tulisan_sumber WHERE tulisan_id = ?").bind(id), // status berubah di sela = trigger membatalkan seluruh batch
      ...tambahSumber(env, id, d.sumber),
    ]);
    if (!u.results.length) throw konflik("status berubah");
    return { ada: true, revisi: revisi + 1 };
  });
}

// periksaKirim(tulisan, jumlahSumber) melempar bila isi belum layak kirim (aturan teks ada di rute).
export async function tulisanKirim(env, akun, id, periksaKirim) {
  gerbang(akun);
  return jalan(async () => {
    const t = await env.DB.prepare("SELECT rubrik, isi, kepentingan, status, (SELECT count(*) FROM tulisan_sumber WHERE tulisan_id = tulisan.id) AS n_sumber FROM tulisan WHERE id = ? AND oleh = ?").bind(id, akun.id).first();
    if (!t) return { ada: false };
    if (!["draf", "perbaikan"].includes(t.status)) throw konflik("bukan draf");
    periksaKirim(t, t.n_sumber);
    const menunggu = (await env.DB.prepare("SELECT count(*) AS n FROM tulisan WHERE oleh = ? AND status = 'dikirim'").bind(akun.id).first()).n;
    if (menunggu >= BATAS_MENUNGGU) throw mk("laju_terlampaui", 429, "5 kiriman menunggu");
    const [u] = await env.DB.batch([
      env.DB.prepare("UPDATE tulisan SET status = 'dikirim', versi = versi + 1, alasan = NULL, diputus_oleh = NULL, diubah = unixepoch() WHERE id = ? AND status IN ('draf','perbaikan') RETURNING versi").bind(id),
      jejak(env, akun, "kirim", id, "kirim ke redaksi"),
    ]);
    if (!u.results.length) throw konflik("sudah dikirim");
    return { ada: true, versi: u.results[0].versi };
  });
}

// versi = versi yang dibaca pemutus: kiriman yang sudah berganti tidak ikut terputus. Dua keputusan serentak: hanya satu yang mengubah baris.
export async function tulisanPutus(env, akun, id, aksi, versi, alasan) {
  gerbang(akun, aksi === "perbaikan" ? TULISAN_STAF : TULISAN_TERBIT);
  if (!Object.hasOwn(AKSI_PUTUS, aksi)) throw salah("aksi tidak sah");
  const [dari, ke] = AKSI_PUTUS[aksi];
  return jalan(async () => {
    const t = await env.DB.prepare("SELECT oleh, status, versi, EXISTS (SELECT 1 FROM tulisan_penyunting WHERE tulisan_id = tulisan.id AND oleh = ?) AS sunting FROM tulisan WHERE id = ? AND status <> 'draf'").bind(akun.id, id).first();
    if (!t) return { ada: false };
    if (t.oleh === akun.id) throw tolak("tulisan sendiri");
    if (aksi === "terbit" && t.sunting) throw tolak("penyunting tidak menerbitkan");
    if (t.status !== dari || t.versi !== versi) throw konflik("status atau versi berubah");
    const [u] = await env.DB.batch([
      env.DB.prepare("UPDATE tulisan SET status = ?, alasan = ?, diputus_oleh = ?, terbit_pada = CASE WHEN ? = 'terbit' THEN unixepoch() ELSE terbit_pada END, diubah = unixepoch() WHERE id = ? AND status = ? AND versi = ? RETURNING id")
        .bind(ke, aksi === "terbit" ? null : alasan, akun.id, ke, id, dari, versi),
      jejak(env, akun, aksi === "tarik" ? "cabut" : "tinjau", id, aksi),
    ]);
    if (!u.results.length) throw konflik("sudah diputus");
    return { ada: true, status: ke };
  });
}

export async function tulisanKoreksi(env, akun, id, isi) {
  gerbang(akun, TULISAN_TERBIT);
  return jalan(async () => {
    const t = await env.DB.prepare("SELECT oleh, status FROM tulisan WHERE id = ? AND status <> 'draf'").bind(id).first();
    if (!t) return { ada: false };
    if (t.oleh === akun.id) throw tolak("tulisan sendiri");
    if (t.status !== "terbit") throw konflik("belum terbit");
    await env.DB.batch([
      env.DB.prepare("INSERT INTO tulisan_catatan (tulisan_id, jenis, isi, oleh) VALUES (?, 'koreksi', ?, ?)").bind(id, isi, akun.id),
      jejak(env, akun, "tambah", id, "koreksi"),
    ]);
    return { ada: true };
  });
}

// Lonceng: kabar putusan untuk penulis, dan antrean kiriman untuk redaksi.
export async function tulisanKabar(env, akun, dari) {
  gerbang(akun);
  return (await tanpaTabel(async () => {
    const hasil = await env.DB.batch([
      env.DB.prepare("SELECT 'tulisan_' || status AS jenis, COUNT(*) AS n, MAX(diubah) AS w FROM tulisan WHERE oleh = ?1 AND status IN ('terbit','perbaikan','ditolak','ditarik') AND diubah >= ?2 GROUP BY status").bind(akun.id, dari),
      ...(TULISAN_STAF.includes(akun.peran) ? [env.DB.prepare("SELECT 'tulisan' AS jenis, COUNT(*) AS n, MAX(diubah) AS w FROM tulisan WHERE status = 'dikirim' AND oleh <> ?").bind(akun.id)] : []),
    ]);
    return hasil.flatMap((h) => h.results).filter((r) => r.n > 0)
      .map((r) => ({ kunci: `${r.jenis}:${r.n}`, jenis: r.jenis, jumlah: r.n, tautan: r.jenis === "tulisan" ? "/otorisasi#redaksi" : "/media/tulis", waktu: r.w }));
  }, true)) ?? [];
}
