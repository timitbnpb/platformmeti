// src/hak/surat.js: kontak langsung antar-akun dan kotak masuk (migrasi 0063). D1 hanya lewat hak.js. Hasil null = migrasi belum diterapkan (rute membalas 503).
// Peserta: pembuat, tujuan_akun, atau pengelola aktif tujuan_org. Bukan peserta = seolah tidak ada. Tanpa surel atau telepon di hasil apa pun. Jejak tanpa isi pesan.
import { HALAMAN_ADM, gerbangAdm, gerbangMasuk, kini, tanpaTabel, terjemah, tolak } from "./inti.js";
import { ORG_HAK_SQL } from "./org.js";
import { idSetara } from "./klaim.js";

export const SURAT_TERIMA = ["semua", "sekretariat", "tidak"];
export const SURAT_STATUS_LAPOR = ["baru", "ditindak", "diabaikan"];
const PER = 20;
const bacaLampiran = (s) => { try { return s ? JSON.parse(s) : null; } catch { return null; } };
const tampilLampiran = (s) => { const l = bacaLampiran(s); return l ? { nama: l.nama, tipe: l.tipe, ukuran: l.ukuran } : null; };
const jejak = (env, akun, aksi, tabel, id, ringkas) =>
  env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, ?, ?, ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, aksi, tabel, String(id), JSON.stringify({ ringkas }));
// jejak sesudah sisip: id baris dari last_insert_rowid()
const jejakSisip = (env, akun, aksi, tabel, ringkas) =>
  env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, ?, ?, CAST(last_insert_rowid() AS TEXT), ? WHERE changes() > 0").bind(akun.id, akun.peran, aksi, tabel, JSON.stringify({ ringkas }));

// Percakapan yang boleh dilihat akun ini. Bind: [akun, akun, akun, akun].
const PESERTA = `(c.pembuat = ? OR c.tujuan_akun = ? OR c.tujuan_org IN (SELECT organisasi_id FROM (${ORG_HAK_SQL})))`;
const bindPeserta = (a) => [a.id, a.id, a.id, a.id];
const SISI = "CASE WHEN c.pembuat = ? THEN 'pembuat' ELSE 'tujuan' END"; // bind: akun

const ambil = (env, akun, id) => env.DB.prepare(`SELECT c.*, ${SISI} AS sisi, a.nama AS nama_pembuat, b.nama AS nama_tujuan,
  COALESCE(k.arsip, 0) AS arsip FROM surat_percakapan c LEFT JOIN akun a ON a.id = c.pembuat LEFT JOIN akun b ON b.id = c.tujuan_akun
  LEFT JOIN surat_keadaan k ON k.percakapan_id = c.id AND k.akun_id = ? WHERE c.id = ? AND ${PESERTA}`).bind(akun.id, akun.id, Number(id), ...bindPeserta(akun)).first();

// Pihak yang memblokir melihat 'diblokir'. Pihak lain tidak diberi tahu: pembuat melihat 'ditolak', penerima melihat 'berhenti' (tanpa tombol terima).
const statusLihat = (c) => (c.status === "diblokir" && c.pemutus !== c.sisi ? (c.sisi === "pembuat" ? "ditolak" : "berhenti") : c.status);
const bentuk = (c) => ({ id: c.id, status: statusLihat(c), sisi: c.sisi, arsip: c.arsip, diubah: c.diubah,
  organisasi_id: c.tujuan_org, lawan: c.sisi === "pembuat" ? c.nama_tujuan : c.nama_pembuat });

// ke = { jenis: "akun"|"org"|"orang", ref }. Hasil { akun, org, nama } atau null (tidak ada; rute tidak membedakannya dari "tidak menerima").
async function sasaran(env, akun, ke) {
  if (ke.jenis === "org") {
    const ada = await env.DB.prepare("SELECT 1 AS x FROM org_anggota g JOIN akun a ON a.id = g.akun_id AND a.status = 'aktif' WHERE g.organisasi_id = ?1 AND g.status = 'aktif' AND g.peran_org IN ('pemilik','pengelola') UNION SELECT 1 FROM org_klaim k JOIN akun a ON a.id = k.akun_id AND a.status = 'aktif' WHERE k.organisasi_id = ?1 AND k.status = 'setuju' AND NOT EXISTS (SELECT 1 FROM org_anggota x WHERE x.organisasi_id = k.organisasi_id AND x.akun_id = k.akun_id)").bind(ke.ref).first();
    return ada ? { org: ke.ref, nama: null } : null;
  }
  let id = ke.ref;
  if (ke.jenis === "orang") id = (await env.DB.prepare("SELECT akun_id FROM orang_klaim WHERE orang_id IN (SELECT value FROM json_each(?)) AND status = 'setuju'").bind(idSetara(ke.ref)).first())?.akun_id;
  if (!id) return null;
  const a = await env.DB.prepare("SELECT id, nama FROM akun WHERE id = ? AND status = 'aktif'").bind(Number(id)).first();
  return a ? { akun: a.id, nama: a.nama } : null;
}

// { bisa: 'ada'|'langsung'|'sekretariat'|'tidak'|'diri', id?, nama?, s? }
async function periksaTujuan(env, akun, ke) {
  const s = await sasaran(env, akun, ke);
  if (!s) return { bisa: "tidak" };
  if (s.akun === akun.id) return { bisa: "diri" };
  if (s.org && (await env.DB.prepare(`SELECT 1 AS x FROM (${ORG_HAK_SQL}) WHERE organisasi_id = ?`).bind(akun.id, akun.id, s.org).first())) return { bisa: "diri" };
  const lama = s.org
    ? await env.DB.prepare("SELECT id, status FROM surat_percakapan WHERE pembuat = ? AND tujuan_org = ?").bind(akun.id, s.org).first()
    : await env.DB.prepare("SELECT id, status FROM surat_percakapan WHERE (pembuat = ?1 AND tujuan_akun = ?2) OR (pembuat = ?2 AND tujuan_akun = ?1)").bind(akun.id, s.akun).first();
  if (lama) return { bisa: "ada", id: lama.id, nama: s.nama, s };
  const terima = s.akun ? (await env.DB.prepare("SELECT terima FROM surat_pilihan WHERE akun_id = ?").bind(s.akun).first())?.terima ?? "semua" : "semua";
  return terima === "tidak" ? { bisa: "tidak" } : { bisa: terima === "semua" ? "langsung" : "sekretariat", nama: s.nama, s };
}

export async function suratTujuan(env, akun, ke) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => { const { s, ...r } = await periksaTujuan(env, akun, ke); return r; });
}

export async function suratHenti(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => ({ sampai: (await env.DB.prepare("SELECT sampai FROM surat_henti WHERE akun_id = ? AND sampai > ?").bind(akun.id, kini()).first())?.sampai ?? null }));
}

export async function suratPilihan(env, akun, terima) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    if (terima === undefined) return { terima: (await env.DB.prepare("SELECT terima FROM surat_pilihan WHERE akun_id = ?").bind(akun.id).first())?.terima ?? "semua" };
    await env.DB.batch([
      env.DB.prepare("INSERT INTO surat_pilihan (akun_id, terima) VALUES (?, ?) ON CONFLICT (akun_id) DO UPDATE SET terima = excluded.terima, diubah = unixepoch()").bind(akun.id, terima),
      jejak(env, akun, "ubah", "surat_pilihan", akun.id, "pilihan terima " + terima),
    ]);
    return { terima };
  });
}

// Mulai percakapan. Hasil { id, pid } | { bisa: 'tidak'|'sekretariat'|'diri' } | { lama: id }.
export async function suratMulai(env, akun, ke, { isi, lampiran = null }) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const t = await periksaTujuan(env, akun, ke);
    if (t.bisa === "ada") return { lama: t.id };
    if (t.bisa !== "langsung") return { bisa: t.bisa };
    try {
      // satu batch: tidak pernah ada percakapan tanpa pesan (yang akan mengunci pasangan itu selamanya)
      const tuju = [t.s.akun ?? null, t.s.org ?? null];
      const [c, , p] = await env.DB.batch([
        env.DB.prepare("INSERT INTO surat_percakapan (pembuat, tujuan_akun, tujuan_org) VALUES (?, ?, ?)").bind(akun.id, ...tuju),
        jejakSisip(env, akun, "kirim", "surat_percakapan", "percakapan baru"),
        env.DB.prepare("INSERT INTO surat_pesan (percakapan_id, akun_id, sisi, isi, lampiran) SELECT id, pembuat, 'pembuat', ?, ? FROM surat_percakapan WHERE pembuat = ? AND tujuan_akun IS ? AND tujuan_org IS ?").bind(isi, lampiran && JSON.stringify(lampiran), akun.id, ...tuju),
        jejakSisip(env, akun, "tambah", "surat_pesan", "pesan, " + isi.length + " karakter"),
      ]);
      return { id: c.meta.last_row_id, pid: p.meta.last_row_id };
    } catch (e) { throw terjemah(e); }
  });
}

// Pesan lanjutan. { pid } | { tidakAda } | { menunggu } | { tertutup }. Sebelum diterima: pengirim hanya boleh satu pesan (dijaga di INSERT).
export async function suratBalas(env, akun, id, { isi, lampiran = null }) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const c = await ambil(env, akun, id);
    if (!c) return { tidakAda: true };
    if (c.status === "permintaan") return { menunggu: true };
    if (c.status !== "aktif") return { tertutup: true };
    const [p] = await env.DB.batch([
      env.DB.prepare("INSERT INTO surat_pesan (percakapan_id, akun_id, sisi, isi, lampiran) SELECT id, ?, ?, ?, ? FROM surat_percakapan WHERE id = ? AND status = 'aktif'").bind(akun.id, c.sisi, isi, lampiran && JSON.stringify(lampiran), c.id),
      jejakSisip(env, akun, "tambah", "surat_pesan", "pesan, " + isi.length + " karakter"),
    ]);
    if (!p.meta.changes) return { tertutup: true };
    await env.DB.batch([
      env.DB.prepare("UPDATE surat_percakapan SET diubah = unixepoch() WHERE id = ?").bind(c.id),
      env.DB.prepare("UPDATE surat_keadaan SET arsip = 0 WHERE percakapan_id = ?").bind(c.id), // pesan baru keluar lagi dari arsip
    ]);
    return { pid: p.meta.last_row_id };
  });
}

// Belum dibaca = ada pesan dari sisi lain sesudah penanda saya.
const BARU = `EXISTS (SELECT 1 FROM surat_pesan m WHERE m.percakapan_id = c.id AND m.sisi <> ${SISI} AND m.id > COALESCE(k.dibaca, 0))`;
const KOTAK = {
  masuk: "COALESCE(k.arsip,0) = 0 AND NOT (c.status = 'permintaan' AND c.pembuat <> ?)",
  permintaan: "COALESCE(k.arsip,0) = 0 AND c.status = 'permintaan' AND c.pembuat <> ?",
  arsip: "COALESCE(k.arsip,0) = 1 AND ? IS NOT NULL",
};
export const SURAT_KOTAK = Object.keys(KOTAK);

// Untuk lonceng (kabar.js): aturan peserta dan "belum dibaca" sama dengan suratBelum. ?1 = akun, ?2 = sejak. k = surat_keadaan akun itu.
export const SURAT_LONCENG = `SELECT c.id, m.id AS pid, m.waktu FROM surat_percakapan c JOIN surat_pesan m ON m.percakapan_id = c.id
  LEFT JOIN surat_keadaan k ON k.percakapan_id = c.id AND k.akun_id = ?1 WHERE ${PESERTA.replaceAll("?", "?1")} AND m.sisi <> ${SISI.replaceAll("?", "?1")} AND m.id > COALESCE(k.dibaca, 0) AND COALESCE(k.arsip,0) = 0
  AND (c.status IN ('aktif','ditutup') OR (c.status = 'ditolak' AND c.pembuat = ?1) OR (c.status = 'permintaan' AND c.pembuat <> ?1)) AND m.waktu >= ?2`;

export async function suratDaftar(env, akun, kotak, hal = 1) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const h = Math.min(Math.max(parseInt(hal, 10) || 1, 1), 10000);
    const dari = `FROM surat_percakapan c LEFT JOIN surat_keadaan k ON k.percakapan_id = c.id AND k.akun_id = ? LEFT JOIN akun a ON a.id = c.pembuat LEFT JOIN akun b ON b.id = c.tujuan_akun WHERE ${PESERTA} AND ${KOTAK[kotak]}`;
    const bind = [akun.id, ...bindPeserta(akun), akun.id];
    const [b, n] = await env.DB.batch([
      env.DB.prepare(`SELECT c.*, ${SISI} AS sisi, a.nama AS nama_pembuat, b.nama AS nama_tujuan, COALESCE(k.arsip,0) AS arsip, ${BARU} AS baru,
        (SELECT substr(isi, 1, 120) FROM surat_pesan WHERE percakapan_id = c.id ORDER BY id DESC LIMIT 1) AS terakhir ${dari} ORDER BY c.diubah DESC, c.id DESC LIMIT ${PER} OFFSET ?`).bind(akun.id, akun.id, ...bind, (h - 1) * PER),
      env.DB.prepare(`SELECT COUNT(*) AS n ${dari}`).bind(...bind),
    ]);
    return { baris: b.results.map((c) => ({ ...bentuk(c), baru: !!c.baru, terakhir: c.terakhir })), total: n.results[0].n, per: PER };
  });
}

export async function suratBelum(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const r = await env.DB.prepare(`SELECT COALESCE(SUM(c.status = 'aktif' OR c.status = 'ditutup' OR (c.status = 'ditolak' AND c.pembuat = ?)),0) AS belum,
      COALESCE(SUM(c.status = 'permintaan' AND c.pembuat <> ?),0) AS permintaan FROM surat_percakapan c
      LEFT JOIN surat_keadaan k ON k.percakapan_id = c.id AND k.akun_id = ? WHERE ${PESERTA} AND COALESCE(k.arsip,0) = 0 AND ${BARU}`)
      .bind(akun.id, akun.id, akun.id, ...bindPeserta(akun), akun.id).first();
    return { belum: r.belum + r.permintaan, permintaan: r.permintaan };
  });
}

const PESAN_SQL = "SELECT m.id, m.sisi, m.akun_id, m.isi, m.lampiran, m.waktu, a.nama FROM surat_pesan m LEFT JOIN akun a ON a.id = m.akun_id";

// Buka percakapan dan tandai dibaca.
export async function suratBuka(env, akun, id) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const c = await ambil(env, akun, id);
    if (!c) return { percakapan: null };
    // ponytail: 200 pesan terakhir saja; pesan lebih lama perlu paginasi bila ada percakapan sepanjang itu.
    const m = (await env.DB.prepare(`SELECT * FROM (${PESAN_SQL} WHERE m.percakapan_id = ? ORDER BY m.id DESC LIMIT 200) ORDER BY id`).bind(c.id).all()).results;
    if (m.length) await env.DB.prepare("INSERT INTO surat_keadaan (percakapan_id, akun_id, dibaca) VALUES (?1, ?2, ?3) ON CONFLICT (percakapan_id, akun_id) DO UPDATE SET dibaca = ?3 WHERE dibaca < ?3").bind(c.id, akun.id, m.at(-1).id).run();
    return { percakapan: bentuk(c), pesan: m.map((x) => ({ id: x.id, milik: x.sisi === c.sisi, nama: x.nama, isi: x.isi, waktu: x.waktu, lampiran: tampilLampiran(x.lampiran) })) };
  });
}

export async function suratArsip(env, akun, id, arsip) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const c = await ambil(env, akun, id);
    if (!c) return { tidakAda: true };
    await env.DB.batch([
      env.DB.prepare("INSERT INTO surat_keadaan (percakapan_id, akun_id, arsip) VALUES (?1, ?2, ?3) ON CONFLICT (percakapan_id, akun_id) DO UPDATE SET arsip = ?3").bind(c.id, akun.id, arsip ? 1 : 0),
      jejak(env, akun, "ubah", "surat_keadaan", c.id, arsip ? "arsip" : "keluar arsip"),
    ]);
    return { ok: true };
  });
}

// terima | tolak | blokir. terima: penerima (atas permintaan/ditolak) atau pihak yang dulu memblokir. tolak: penerima atas permintaan. blokir: peserta mana pun (pengirim hanya bila sudah aktif).
export async function suratSikap(env, akun, id, aksi) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const c = await ambil(env, akun, id);
    if (!c) return { tidakAda: true };
    const t = c.sisi === "tujuan";
    const boleh = aksi === "terima" ? (t && ["permintaan", "ditolak"].includes(c.status)) || (c.status === "diblokir" && c.pemutus === c.sisi)
      : aksi === "tolak" ? t && c.status === "permintaan"
      : c.status === "aktif" || (t && ["permintaan", "ditolak"].includes(c.status));
    if (!boleh) return { konflik: true };
    const status = aksi === "terima" ? "aktif" : aksi === "tolak" ? "ditolak" : "diblokir";
    const [u] = await env.DB.batch([
      env.DB.prepare("UPDATE surat_percakapan SET status = ?, pemutus = ?, diubah = unixepoch() WHERE id = ? AND status = ?").bind(status, c.sisi, c.id, c.status),
      jejak(env, akun, "ubah", "surat_percakapan", c.id, "sikap " + aksi),
    ]);
    if (!u.meta.changes) return { konflik: true };
    await suratArsip(env, akun, c.id, aksi !== "terima"); // terima atau buka blokir: kembali dari arsip
    return { ok: true, status };
  });
}

// Lampiran: hanya peserta. { kunci, nama, tipe } atau { lampiran: null }.
export async function suratLampiran(env, akun, id, pid) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const r = await env.DB.prepare(`SELECT m.lampiran FROM surat_pesan m JOIN surat_percakapan c ON c.id = m.percakapan_id WHERE m.id = ? AND c.id = ? AND ${PESERTA}`)
      .bind(Number(pid), Number(id), ...bindPeserta(akun)).first();
    return { lampiran: bacaLampiran(r?.lampiran) };
  });
}

// Lapor satu pesan dari sisi lawan. { id } | { tidakAda } | { ganda }.
export async function suratLapor(env, akun, id, pid, alasan) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const c = await ambil(env, akun, id);
    if (!c || !(await env.DB.prepare("SELECT 1 AS x FROM surat_pesan WHERE id = ? AND percakapan_id = ? AND sisi <> ?").bind(Number(pid), c.id, c.sisi).first())) return { tidakAda: true };
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("INSERT INTO surat_lapor (pesan_id, percakapan_id, pelapor, alasan) VALUES (?, ?, ?, ?)").bind(Number(pid), c.id, akun.id, alasan),
        jejakSisip(env, akun, "kirim", "surat_lapor", "laporan pesan"),
      ]);
      return { id: r.meta.last_row_id };
    } catch (e) {
      if (/UNIQUE/i.test(String(e?.message) + String(e?.cause?.message))) return { ganda: true };
      throw terjemah(e);
    }
  });
}

export async function suratLaporDaftar(env, akun, status, hal = 1) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const h = Math.min(Math.max(parseInt(hal, 10) || 1, 1), 10000);
    const [b, n] = await env.DB.batch([
      env.DB.prepare("SELECT l.id, l.alasan, l.status, l.dibuat, a.nama AS pelapor, p.nama AS terlapor, substr(m.isi,1,160) AS cuplikan FROM surat_lapor l JOIN surat_pesan m ON m.id = l.pesan_id LEFT JOIN akun a ON a.id = l.pelapor LEFT JOIN akun p ON p.id = m.akun_id WHERE l.status = ? ORDER BY l.id DESC LIMIT ? OFFSET ?").bind(status, HALAMAN_ADM, (h - 1) * HALAMAN_ADM),
      env.DB.prepare("SELECT COUNT(*) AS n FROM surat_lapor WHERE status = ?").bind(status),
    ]);
    return { baris: b.results, total: n.results[0].n, per: HALAMAN_ADM };
  });
}

// Admin hanya melihat pesan yang dilaporkan dan 5 pesan terdekat di percakapan itu, tidak pernah seluruh percakapan.
const SEKITAR = "SELECT * FROM (SELECT m.id, m.akun_id, m.isi, m.lampiran, m.waktu, a.nama FROM surat_pesan m LEFT JOIN akun a ON a.id = m.akun_id WHERE m.percakapan_id = ?1 ORDER BY abs(m.id - ?2) LIMIT 6) ORDER BY id";

export async function suratLaporBuka(env, akun, id) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const l = await env.DB.prepare("SELECT l.id, l.pesan_id, l.percakapan_id, l.alasan, l.status, l.dibuat, a.nama AS pelapor, c.status AS percakapan_status FROM surat_lapor l JOIN surat_percakapan c ON c.id = l.percakapan_id LEFT JOIN akun a ON a.id = l.pelapor WHERE l.id = ?").bind(Number(id)).first();
    if (!l) return { laporan: null };
    const m = (await env.DB.prepare(SEKITAR).bind(l.percakapan_id, l.pesan_id).all()).results;
    return { laporan: l, pesan: m.map((x) => ({ id: x.id, nama: x.nama, isi: x.isi, waktu: x.waktu, dilaporkan: x.id === l.pesan_id, lampiran: tampilLampiran(x.lampiran) })) };
  });
}

export async function suratLaporLampiran(env, akun, id, pid) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const l = await env.DB.prepare("SELECT pesan_id, percakapan_id FROM surat_lapor WHERE id = ?").bind(Number(id)).first();
    const x = l && (await env.DB.prepare(SEKITAR).bind(l.percakapan_id, l.pesan_id).all()).results.find((m) => m.id === Number(pid));
    return { lampiran: bacaLampiran(x?.lampiran) };
  });
}

// Putus sekali. aksi 'abaikan' atau 'tindak' (tutup percakapan dan atau hentikan hak kirim terlapor selama hari).
export async function suratLaporPutus(env, akun, id, { aksi, tutup = false, hari = 0 }) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const l = await env.DB.prepare("SELECT l.id, l.pelapor, l.percakapan_id, m.akun_id AS terlapor FROM surat_lapor l JOIN surat_pesan m ON m.id = l.pesan_id WHERE l.id = ?").bind(Number(id)).first();
    if (!l) return { tidakAda: true };
    if (l.pelapor === akun.id || l.terlapor === akun.id) throw tolak("tidak boleh memutus laporan sendiri");
    // Satu batch: akibatnya (dijaga "laporan masih baru") dan putusannya jalan semua atau tidak sama sekali.
    const BARU_SAJA = "EXISTS (SELECT 1 FROM surat_lapor WHERE id = ? AND status = 'baru')";
    const q = [];
    if (tutup) q.push(env.DB.prepare(`UPDATE surat_percakapan SET status = 'ditutup', diubah = unixepoch() WHERE id = ? AND ${BARU_SAJA}`).bind(l.percakapan_id, l.id), jejak(env, akun, "cabut", "surat_percakapan", l.percakapan_id, "ditutup admin"));
    if (hari && l.terlapor) q.push(env.DB.prepare(`INSERT INTO surat_henti (akun_id, sampai, oleh) SELECT ?1, ?2, ?3 WHERE EXISTS (SELECT 1 FROM surat_lapor WHERE id = ?4 AND status = 'baru') ON CONFLICT (akun_id) DO UPDATE SET sampai = max(sampai, ?2), oleh = ?3`).bind(l.terlapor, kini() + hari * 86400, akun.id, l.id), jejak(env, akun, "cabut", "surat_henti", l.terlapor, "hak kirim dihentikan " + hari + " hari"));
    q.push(env.DB.prepare("UPDATE surat_lapor SET status = ?, diputus_oleh = ?, diputus_pada = unixepoch() WHERE id = ? AND status = 'baru'").bind(aksi === "tindak" ? "ditindak" : "diabaikan", akun.id, l.id),
      jejak(env, akun, "tinjau", "surat_lapor", l.id, `laporan ${aksi}${tutup ? ", tutup" : ""}${hari ? ", henti " + hari + " hari" : ""}`));
    if (!(await env.DB.batch(q)).at(-2).meta.changes) return { konflik: true };
    return { ok: true };
  });
}
