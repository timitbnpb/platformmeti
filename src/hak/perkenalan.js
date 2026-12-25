// src/hak/perkenalan.js: fungsi domain perkenalan di balik pintu D1 hak.js. Dipecah dari hak.js (butir 41) tanpa mengubah perilaku; modul lain hanya mengimpor ../hak.js.
import { KUOTA_PERKENALAN_AKTIF, KUOTA_PERKENALAN_BULAN, MASA_PERKENALAN, PK_HIDUP, RE_ID, gDaftar, gerbangAdm, gerbangMasuk, kini, mk, salah, tanpaTabel, terjemah, tolak } from "./inti.js";
import { RE_ID_ORG } from "./ikuti.js";
import { idSetara } from "./klaim.js";
import { jejakOrgA, orgBerhak } from "./org.js";

/* ========================= Gelombang 4, fitur 68 (migrasi 0046): permintaan perkenalan lewat sekretariat ========================= */
// Platform tidak pernah membagikan kontak: tabel hanya mencatat status. Tidak ada kolom, respons, atau jejak yang memuat surel, telepon, atau isi `pesan` (jejak hanya status dan id).
// Pemohon dan target saling tahu NAMA saja (dari akun atau potret publik). Alasan penolakan target tidak ada (tidak dikumpulkan); pemohon hanya melihat status.
export const TUJUAN_PERKENALAN = ["kerja_sama", "pendanaan", "pasokan", "riset", "lain"];
export const JAWAB_VIA = ["telepon", "surel", "tatap_muka", "platform"];
// Penanda baris yang ditolak otomatis karena sasaran opt-out: pemohon melihatnya sebagai "baru" dan menghitungnya aktif 30 hari (sama dengan yang lain).
const ALASAN_OTOMATIS_PK = "otomatis: sasaran tidak tersedia";
const SEKRETARIAT = ["pengurus", "admin", "super"];
const KONTAK_PK = (s) => /[^\s@]+@[^\s@]+\.[^\s@]+/.test(s) || /\d{8,}/.test(s.replace(/(?<=\d)[\s.\-()+](?=\d)/g, ""));

// d = { jenis: orang|organisasi, ref, nama (dari potret publik, dihitung rute), tujuan, rujukan?, pesan }.
// Hasil { id } | { tolak: 'tidak_tersedia' | 'kuota_aktif' | 'kuota_bulan' }. 'tidak_tersedia' seragam untuk diri sendiri dan opt-out (tidak membocorkan pilihan target).
export async function perkenalanBuat(env, akun, d, kini_ = kini()) {
  gDaftar(akun, "perkenalan", "tambah");
  if (!["orang", "organisasi"].includes(d?.jenis) || !RE_ID_ORG.test(String(d.ref)) || !TUJUAN_PERKENALAN.includes(d.tujuan)) throw salah("perkenalan tidak sah");
  if (typeof d.nama !== "string" || d.nama.length < 1 || d.nama.length > 120) throw salah("nama sasaran tidak sah");
  if (d.rujukan != null && !RE_ID_ORG.test(String(d.rujukan))) throw salah("rujukan tidak sah");
  if (typeof d.pesan !== "string" || d.pesan.length < 20 || d.pesan.length > 500 || KONTAK_PK(d.pesan)) throw salah("pesan tidak sah");
  return tanpaTabel(async () => {
    // sasaran punya akun? orang: klaim profil yang disetujui; organisasi: pemilik aktif pertama
    const t = d.jenis === "orang"
      ? await env.DB.prepare("SELECT akun_id FROM orang_klaim WHERE orang_id IN (SELECT value FROM json_each(?)) AND status = 'setuju'").bind(idSetara(d.ref)).first()
      : await env.DB.prepare("SELECT akun_id FROM org_anggota WHERE organisasi_id = ? AND peran_org = 'pemilik' AND status = 'aktif' ORDER BY id LIMIT 1").bind(d.ref).first();
    const targetAkun = t?.akun_id ?? null;
    if (targetAkun === akun.id || (d.jenis === "organisasi" && (await orgBerhak(env, akun.id, d.ref)))) return { tolak: "tidak_tersedia" };
    // Kuota dihitung LEBIH DULU dan sama untuk semua sasaran; permintaan ke sasaran yang opt-out dicatat lalu ditolak otomatis (respons sama), jadi pilihan sasaran tidak dapat ditebak.
    const [a, b] = await env.DB.batch([
      env.DB.prepare(`SELECT COUNT(*) AS n FROM perkenalan WHERE dari_akun = ? AND (status IN ${PK_HIDUP} OR (status = 'ditolak' AND alasan = '${ALASAN_OTOMATIS_PK}' AND dibuat > ${kini_ - MASA_PERKENALAN}))`).bind(akun.id),
      env.DB.prepare("SELECT COUNT(*) AS n FROM perkenalan WHERE dari_akun = ? AND dibuat > ?").bind(akun.id, kini_ - 30 * 86400),
    ]);
    if (a.results[0].n >= KUOTA_PERKENALAN_AKTIF) return { tolak: "kuota_aktif" };
    if (b.results[0].n >= KUOTA_PERKENALAN_BULAN) return { tolak: "kuota_bulan" };
    // satu permintaan hidup per pasangan: yang ditolak otomatis ikut menahan pasangan itu 30 hari (kembaran indeks unik; galat sama dengan permintaan ganda biasa)
    if (await env.DB.prepare(`SELECT 1 AS x FROM perkenalan WHERE dari_akun = ? AND ke_jenis = ? AND ke_ref = ? AND status = 'ditolak' AND alasan = '${ALASAN_OTOMATIS_PK}' AND dibuat > ?`).bind(akun.id, d.jenis, d.ref, kini_ - MASA_PERKENALAN).first()) return { tolak: "tidak_tersedia" };
    const optOut = targetAkun != null && (await env.DB.prepare("SELECT terima FROM perkenalan_pilihan WHERE akun_id = ?").bind(targetAkun).first())?.terima === 0;
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("INSERT INTO perkenalan (dari_akun, ke_jenis, ke_ref, ke_nama, tujuan, rujukan, pesan, target_akun, dibuat, diubah) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
          .bind(akun.id, d.jenis, d.ref, d.nama, d.tujuan, d.rujukan ?? null, d.pesan, targetAkun, kini_, kini_),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, 'kirim', 'perkenalan', CAST(last_insert_rowid() AS TEXT), ?)")
          .bind(akun.id, akun.peran, JSON.stringify({ ringkas: `minta perkenalan ke ${d.jenis}, tujuan ${d.tujuan}` })),
        ...(optOut ? [env.DB.prepare("UPDATE perkenalan SET status = 'ditolak', alasan = ?, diputus_oleh = ?, diputus_pada = ?, diubah = ? WHERE id = (SELECT MAX(id) FROM perkenalan WHERE dari_akun = ?) AND status = 'baru'").bind(ALASAN_OTOMATIS_PK, akun.id, kini_, kini_, akun.id)] : []),
      ]);
      return { id: r.meta.last_row_id };
    } catch (e) {
      const m = String(e?.message) + String(e?.cause?.message);
      if (/UNIQUE|kuota/i.test(m)) return { tolak: /kuota/i.test(m) ? "kuota_aktif" : "tidak_tersedia" };
      throw terjemah(e);
    }
  });
}

// Yang dilihat pemohon: tanpa kontak; alasan hanya bila sekretariat menolak. ditolak_target tampil apa adanya (alasan target tidak ada).
export async function perkenalanSaya(env, akun, kini_ = kini()) {
  gDaftar(akun, "perkenalan", "baca");
  return tanpaTabel(async () => {
    const [l, a, b] = await env.DB.batch([
      env.DB.prepare(`SELECT id, ke_jenis, ke_ref, ke_nama, tujuan, rujukan, pesan, CASE WHEN alasan = '${ALASAN_OTOMATIS_PK}' THEN 'baru' ELSE status END AS status,
        CASE WHEN status = 'ditolak' AND alasan <> '${ALASAN_OTOMATIS_PK}' THEN alasan END AS alasan, dibuat, diubah FROM perkenalan WHERE dari_akun = ? ORDER BY id DESC LIMIT 50`).bind(akun.id),
      env.DB.prepare(`SELECT COUNT(*) AS n FROM perkenalan WHERE dari_akun = ? AND (status IN ${PK_HIDUP} OR (status = 'ditolak' AND alasan = '${ALASAN_OTOMATIS_PK}' AND dibuat > ${kini_ - MASA_PERKENALAN}))`).bind(akun.id),
      env.DB.prepare("SELECT COUNT(*) AS n FROM perkenalan WHERE dari_akun = ? AND dibuat > ?").bind(akun.id, kini_ - 30 * 86400),
    ]);
    return { baris: l.results, kuota: { aktif: a.results[0].n, maks_aktif: KUOTA_PERKENALAN_AKTIF, bulan: b.results[0].n, maks_bulan: KUOTA_PERKENALAN_BULAN } };
  });
}

// Yang dilihat target (akun sasaran): hanya sesudah sekretariat menanyakan. Memuat NAMA pemohon (dari akun), tujuan, pesan; tanpa surel atau akun_id.
export async function perkenalanMasuk(env, akun) {
  gDaftar(akun, "perkenalan", "baca");
  return tanpaTabel(async () => (await env.DB.prepare(
    `SELECT p.id, a.nama AS dari_nama, p.ke_nama, p.tujuan, p.rujukan, p.pesan, p.status, p.dibuat, p.diubah FROM perkenalan p JOIN akun a ON a.id = p.dari_akun
     WHERE p.target_akun = ? AND p.status IN ('menunggu_target','disetujui_target','ditolak_target','diteruskan','selesai') ORDER BY p.id DESC LIMIT 50`).bind(akun.id).all()).results);
}

// Target menjawab ya atau tidak. { ubah } (0 = bukan sasaran atau bukan lagi menunggu).
export async function perkenalanJawab(env, akun, id, ya) {
  gDaftar(akun, "perkenalan", "ubah");
  if (!RE_ID.test(String(id)) || typeof ya !== "boolean") throw salah("jawaban tidak sah");
  return tanpaTabel(async () => {
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("UPDATE perkenalan SET status = ?, jawab_via = 'platform', diputus_oleh = ?, diputus_pada = unixepoch(), diubah = unixepoch() WHERE id = ? AND target_akun = ? AND status = 'menunggu_target'")
          .bind(ya ? "disetujui_target" : "ditolak_target", akun.id, Number(id), akun.id),
        jejakOrgA(env, akun, "ubah", "perkenalan", id, ya ? "target setuju" : "target menolak"),
      ]);
      return { ubah: r.meta.changes };
    } catch (e) { throw terjemah(e); }
  });
}

// Pemohon menarik (status belum akhir). { ubah }.
export async function perkenalanTarik(env, akun, id) {
  gDaftar(akun, "perkenalan", "ubah");
  if (!RE_ID.test(String(id))) throw salah("id tidak sah");
  return tanpaTabel(async () => {
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare(`UPDATE perkenalan SET status = 'ditarik', diubah = unixepoch() WHERE id = ? AND dari_akun = ? AND status IN ${PK_HIDUP}`).bind(Number(id), akun.id),
        jejakOrgA(env, akun, "cabut", "perkenalan", id, "tarik perkenalan"),
      ]);
      return { ubah: r.meta.changes };
    } catch (e) { throw terjemah(e); }
  });
}

// Opt-out: terima = false menolak semua perkenalan baru ke akun ini, berlaku seketika. Tanpa baris = bawaan menerima.
export async function perkenalanPilihan(env, akun, terima) {
  if (terima === undefined) gDaftar(akun, "perkenalan_pilihan", "baca"); else gerbangMasuk(akun); // sel semua peran = T daftar (milik sendiri)
  return tanpaTabel(async () => {
    if (terima === undefined) return { terima: ((await env.DB.prepare("SELECT terima FROM perkenalan_pilihan WHERE akun_id = ?").bind(akun.id).first())?.terima ?? 1) === 1 };
    if (typeof terima !== "boolean") throw salah("pilihan tidak sah");
    await env.DB.batch([
      env.DB.prepare("INSERT INTO perkenalan_pilihan (akun_id, terima, diubah) VALUES (?, ?, unixepoch()) ON CONFLICT (akun_id) DO UPDATE SET terima = excluded.terima, diubah = unixepoch()").bind(akun.id, terima ? 1 : 0),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, 'ubah', 'perkenalan_pilihan', ?, ?)").bind(akun.id, akun.peran, String(akun.id), JSON.stringify({ ringkas: terima ? "terima perkenalan" : "tolak perkenalan" })),
    ]);
    return { terima };
  });
}

// Sekretariat (pengurus, admin, super): antrean belum selesai, paling lama dulu. Hanya nama pemohon dan nama sasaran; tanpa akun lain, tanpa surel.
export async function perkenalanAntrean(env, akun) {
  gDaftar(akun, "perkenalan", "baca");
  gerbangAdm(akun, SEKRETARIAT);
  return tanpaTabel(async () => (await env.DB.prepare(
    `SELECT p.id, a.nama AS dari_nama, p.ke_jenis, p.ke_ref, p.ke_nama, p.tujuan, p.rujukan, p.pesan, p.status, (p.target_akun IS NOT NULL) AS target_ada_akun, p.jawab_via, p.dibuat, p.diubah
     FROM perkenalan p JOIN akun a ON a.id = p.dari_akun WHERE p.status IN ${PK_HIDUP} ORDER BY p.diubah ASC, p.id ASC LIMIT 200`).all()).results.map((x) => ({ ...x, target_ada_akun: !!x.target_ada_akun })));
}

const ALUR_PK = { tinjau: ["baru", "ditinjau"], teruskan: ["disetujui_target", "diteruskan"], selesai: ["diteruskan", "selesai"] };
// aksi: tinjau | tanya | tolak | teruskan | selesai. d: { alasan } untuk tolak; { ya, jawab_via } untuk tanya pada sasaran tanpa akun. { ubah } 0 = status tidak cocok (rute 409).
export async function perkenalanPutus(env, akun, id, aksi, d = {}) {
  gDaftar(akun, "perkenalan", "ubah");
  gerbangAdm(akun, SEKRETARIAT);
  if (!RE_ID.test(String(id)) || !["tinjau", "tanya", "tolak", "teruskan", "selesai"].includes(aksi)) throw salah("aksi tidak sah");
  return tanpaTabel(async () => {
    const p = await env.DB.prepare("SELECT id, status, target_akun, dari_akun FROM perkenalan WHERE id = ?").bind(Number(id)).first();
    if (!p) throw mk("tidak_ditemukan", 404, "perkenalan tidak ada");
    if (p.dari_akun === akun.id || p.target_akun === akun.id) throw tolak("perkenalan: pemohon atau sasaran tidak memutus perkenalannya sendiri");
    let sql, bind;
    const dasar = "diputus_oleh = ?, diputus_pada = unixepoch(), diubah = unixepoch()";
    if (ALUR_PK[aksi]) { sql = `UPDATE perkenalan SET status = ?, ${dasar} WHERE id = ? AND status = ?`; bind = [ALUR_PK[aksi][1], akun.id, p.id, ALUR_PK[aksi][0]]; }
    else if (aksi === "tolak") {
      const alasan = typeof d.alasan === "string" ? d.alasan.trim() : "";
      if (alasan.length < 3 || alasan.length > 500 || KONTAK_PK(alasan)) throw salah("alasan wajib");
      sql = `UPDATE perkenalan SET status = 'ditolak', alasan = ?, ${dasar} WHERE id = ? AND status IN ('baru','ditinjau','menunggu_target')`; bind = [alasan, akun.id, p.id];
    } else if (p.target_akun != null) { // tanya: sasaran punya akun -> tunggu jawabannya di platform
      if (d.ya !== undefined) throw salah("sasaran punya akun: ia menjawab sendiri");
      sql = `UPDATE perkenalan SET status = 'menunggu_target', ${dasar} WHERE id = ? AND status = 'ditinjau'`; bind = [akun.id, p.id];
    } else { // tanya: sasaran tanpa akun -> sekretariat mencatat jawaban yang diperoleh di luar platform (kanal saja, tanpa isi percakapan)
      if (typeof d.ya !== "boolean" || !["telepon", "surel", "tatap_muka"].includes(d.jawab_via)) throw salah("catat jawaban: ya dan jawab_via wajib");
      sql = `UPDATE perkenalan SET status = ?, jawab_via = ?, ${dasar} WHERE id = ? AND status = 'ditinjau'`; bind = [d.ya ? "disetujui_target" : "ditolak_target", d.jawab_via, akun.id, p.id];
    }
    try {
      const [r] = await env.DB.batch([env.DB.prepare(sql).bind(...bind), jejakOrgA(env, akun, "tinjau", "perkenalan", id, `perkenalan ${aksi}`)]);
      return { ubah: r.meta.changes };
    } catch (e) { throw terjemah(e); }
  });
}
