// src/hak/arsip.js: satu-satunya pintu D1 untuk arsip dokumen (0091). Rute di src/arsip.js; modul lain hanya mengimpor ../hak.js.
// Hak (G-2): satu klausa LIHAT dipakai daftar, cari, hitungan, rincian, dan berkas. Judul yang tidak boleh dilihat tidak pernah keluar.
import { ADM_HAK, gerbangAdm, gerbangMasuk, jejakAdm, mk, salah, tanpaTabel, terjemah } from "./inti.js";

export const ARSIP_JENIS = ["profil", "sk", "struktur", "logo", "templat", "adart", "surat", "notulen", "laporan", "materi", "data", "foto", "lainnya"];
export const ARSIP_JENIS_RESMI = ["profil", "sk", "struktur", "logo", "templat", "adart"];
export const ARSIP_AKSES = ["semua", "pengurus", "admin", "terbatas"];
export const ARSIP_PER = 20;
export const ARSIP_KOLOM = ["judul", "jenis", "ringkas", "tanggal", "tahun", "acara", "unit", "kode_prov", "akses", "resmi", "kode_resmi", "nomor", "ditandatangani", "sumber", "status"];
const PENGURUS = ["pengurus", ...ADM_HAK];
const BACA = "a.id, a.judul, a.jenis, a.ringkas, a.tanggal, a.tahun, a.acara, a.unit, a.kode_prov, a.akses, a.resmi, a.kode_resmi, a.nomor, a.ditandatangani, a.sumber, a.status, v.versi, v.nama, v.tipe, v.ukuran, a.diubah";
const DARI = "FROM arsip a JOIN arsip_versi v ON v.arsip_id = a.id AND v.berlaku = 1";

// Admin mengelola arsip, jadi melihat semuanya (termasuk yang ditarik).
function lihat(akun) {
  gerbangMasuk(akun);
  if (ADM_HAK.includes(akun.peran)) return { w: "1", v: [] };
  return {
    w: "a.status = 'aktif' AND (a.akses = 'semua' OR (a.akses = 'pengurus' AND ? = 1) OR (a.akses = 'terbatas' AND EXISTS (SELECT 1 FROM arsip_akses x WHERE x.arsip_id = a.id AND x.akun_id = ?)))",
    v: [PENGURUS.includes(akun.peran) ? 1 : 0, akun.id],
  };
}

export async function arsipDaftar(env, akun, f = {}) {
  const h = lihat(akun), syarat = [h.w], nilai = [...h.v];
  for (const [k, kol] of [["jenis", "jenis"], ["tahun", "tahun"], ["acara", "acara"], ["unit", "unit"], ["prov", "kode_prov"], ["akses", "akses"], ["resmi", "resmi"], ["status", "status"]])
    if (f[k] != null && f[k] !== "") { syarat.push(`a.${kol} = ?`); nilai.push(f[k]); }
  if (f.q) { syarat.push("instr(lower(a.judul || ' ' || coalesce(a.ringkas,'') || ' ' || coalesce(a.nomor,'') || ' ' || coalesce(a.acara,'')), lower(?)) > 0"); nilai.push(f.q); }
  const w = syarat.join(" AND "), hal = f.hal || 1;
  return tanpaTabel(async () => {
    const kelompok = ["jenis", "tahun", "acara", "unit", "kode_prov"];
    const [n, b, ...k] = await env.DB.batch([
      env.DB.prepare(`SELECT COUNT(*) AS n ${DARI} WHERE ${w}`).bind(...nilai),
      env.DB.prepare(`SELECT ${BACA} ${DARI} WHERE ${w} ORDER BY coalesce(a.tanggal, '') DESC, a.id DESC LIMIT ${ARSIP_PER} OFFSET ?`).bind(...nilai, (hal - 1) * ARSIP_PER),
      ...kelompok.map((x) => env.DB.prepare(`SELECT a.${x} AS k, COUNT(*) AS n ${DARI} WHERE ${w} AND a.${x} IS NOT NULL GROUP BY a.${x} ORDER BY n DESC, k LIMIT 200`).bind(...nilai)),
    ]);
    return { total: n.results[0].n, per: ARSIP_PER, baris: b.results, hitung: Object.fromEntries(kelompok.map((x, i) => [x, k[i].results])) };
  });
}

// null = tidak ada atau bukan haknya (rute membalas 404). Riwayat versi dan daftar akun hanya untuk admin.
export async function arsipRinci(env, akun, id) {
  const h = lihat(akun);
  return tanpaTabel(async () => {
    const r = await env.DB.prepare(`SELECT ${BACA} ${DARI} WHERE a.id = ? AND ${h.w}`).bind(id, ...h.v).first();
    if (!r || !ADM_HAK.includes(akun.peran)) return r ?? null;
    const [v, x] = await env.DB.batch([
      env.DB.prepare("SELECT versi, nama, tipe, ukuran, sha256, berlaku, catatan, dibuat FROM arsip_versi WHERE arsip_id = ? ORDER BY versi DESC").bind(id),
      env.DB.prepare("SELECT k.id, k.nama, k.surel FROM arsip_akses x JOIN akun k ON k.id = x.akun_id WHERE x.arsip_id = ? ORDER BY k.nama").bind(id),
    ]);
    return { ...r, riwayat: v.results, akun: x.results };
  });
}

// Satu pintu untuk unduh, pratinjau, dan tautan tetap. Selalu versi berlaku; admin boleh meminta versi lama.
export async function arsipBerkas(env, akun, { id = null, kode = null, versi = null }) {
  const h = lihat(akun);
  const lama = versi != null && ADM_HAK.includes(akun.peran);
  const kunci = kode != null ? "a.kode_resmi = ? AND a.resmi = 1 AND a.status = 'aktif'" : "a.id = ?";
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT v.kunci, v.nama, v.tipe FROM arsip a JOIN arsip_versi v ON v.arsip_id = a.id AND ${lama ? "v.versi = ?" : "v.berlaku = 1"} WHERE ${kunci} AND ${h.w}`)
    .bind(...(lama ? [versi] : []), kode ?? id, ...h.v).first()) ?? null);
}

export async function arsipResmi(env, akun) {
  const h = lihat(akun);
  return tanpaTabel(async () => {
    const [b, m] = await env.DB.batch([
      env.DB.prepare(`SELECT ${BACA} ${DARI} WHERE a.resmi = 1 AND a.status = 'aktif' AND ${h.w} ORDER BY a.jenis, a.judul`).bind(...h.v),
      env.DB.prepare("SELECT jenis FROM arsip_minta WHERE akun_id = ? AND status = 'baru'").bind(akun.id),
    ]);
    return { jenis: ARSIP_JENIS_RESMI, baris: b.results, diminta: m.results.map((x) => x.jenis) };
  });
}

// [{ sha256, arsip_id, judul, versi }] yang sudah tersimpan.
export async function arsipSidik(env, akun, daftar) {
  gerbangAdm(akun);
  return tanpaTabel(async () => (await env.DB.prepare("SELECT v.sha256, v.arsip_id, a.judul, v.versi FROM arsip_versi v JOIN arsip a ON a.id = v.arsip_id WHERE v.sha256 IN (SELECT value FROM json_each(?))")
    .bind(JSON.stringify(daftar)).all()).results);
}

// Nama dan judul versi berlaku dari dokumen aktif, untuk menandai yang hampir sama (admin).
export async function arsipNama(env, akun) {
  gerbangAdm(akun);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT a.id, a.judul, v.nama, a.tanggal, v.ukuran ${DARI} WHERE a.status = 'aktif' ORDER BY a.id DESC LIMIT 3000`).all()).results);
}

async function akunDariSurel(env, surel) {
  const r = (await env.DB.prepare("SELECT id FROM akun WHERE lower(surel) IN (SELECT value FROM json_each(?))").bind(JSON.stringify(surel)).all()).results;
  if (r.length !== surel.length) throw salah("ada surel yang tidak punya akun");
  return r.map((x) => x.id);
}
const sisipAkses = (env, idSql, id, ids) => env.DB.prepare(`INSERT OR IGNORE INTO arsip_akses (arsip_id, akun_id) SELECT ${idSql}, value FROM json_each(?)`).bind(...id, JSON.stringify(ids));
const KOLOM_VERSI = ["kunci", "nama", "tipe", "ukuran", "sha256", "catatan"];

// d = kolom arsip yang sudah divalidasi rute; v = berkas; surel = akun untuk akses terbatas.
export async function arsipBuat(env, akun, d, v, surel = []) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const kol = ARSIP_KOLOM.filter((k) => d[k] !== undefined);
    const ids = surel.length ? await akunDariSurel(env, surel) : [];
    const dariSha = "(SELECT arsip_id FROM arsip_versi WHERE sha256 = ?)";
    try {
      await env.DB.batch([
        env.DB.prepare(`INSERT INTO arsip (${kol.join(", ")}, oleh) VALUES (${kol.map(() => "?").join(", ")}, ?)`).bind(...kol.map((k) => d[k]), akun.id),
        env.DB.prepare(`INSERT INTO arsip_versi (arsip_id, versi, ${KOLOM_VERSI.join(", ")}, oleh) VALUES (last_insert_rowid(), 1, ?, ?, ?, ?, ?, ?, ?)`).bind(...KOLOM_VERSI.map((k) => v[k] ?? null), akun.id),
        sisipAkses(env, dariSha, [v.sha256], ids),
      ]);
    } catch (e) { throw terjemah(e); }
    const id = await env.DB.prepare("SELECT arsip_id FROM arsip_versi WHERE sha256 = ?").bind(v.sha256).first("arsip_id");
    await jejakAdm(env, akun, "tambah", "arsip", id, "unggah arsip").run();
    return { id };
  });
}

// Versi baru menjadi berlaku; versi lama tetap tersimpan (G-3).
export async function arsipVersiBaru(env, akun, id, v) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    if (!(await env.DB.prepare("SELECT 1 FROM arsip WHERE id = ?").bind(id).first())) return null;
    try {
      await env.DB.batch([
        env.DB.prepare("UPDATE arsip_versi SET berlaku = 0 WHERE arsip_id = ?").bind(id),
        env.DB.prepare(`INSERT INTO arsip_versi (arsip_id, versi, ${KOLOM_VERSI.join(", ")}, oleh) SELECT ?, MAX(versi) + 1, ?, ?, ?, ?, ?, ?, ? FROM arsip_versi WHERE arsip_id = ?`).bind(id, ...KOLOM_VERSI.map((k) => v[k] ?? null), akun.id, id),
        env.DB.prepare("UPDATE arsip SET diubah = unixepoch() WHERE id = ?").bind(id),
        jejakAdm(env, akun, "ubah", "arsip", id, "versi baru"),
      ]);
    } catch (e) { throw terjemah(e); }
    return { versi: await env.DB.prepare("SELECT versi FROM arsip_versi WHERE arsip_id = ? AND berlaku = 1").bind(id).first("versi") };
  });
}

// Ubah label, akses, resmi, status, atau versi berlaku. ids boleh banyak (label massal). Gagal satu = tak satu pun berubah.
export async function arsipUbah(env, akun, ids, d, { surel = null, berlaku = null } = {}) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const daftar = JSON.stringify(ids), dalam = "(SELECT value FROM json_each(?))";
    const n = await env.DB.prepare(`SELECT COUNT(*) AS n FROM arsip WHERE id IN ${dalam}`).bind(daftar).first("n");
    if (n !== ids.length) throw mk("tidak_ditemukan", 404, "arsip tidak ada");
    const kol = ARSIP_KOLOM.filter((k) => d[k] !== undefined);
    const s = [env.DB.prepare(`UPDATE arsip SET ${kol.map((k) => `${k} = ?, `).join("")}diubah = unixepoch() WHERE id IN ${dalam}`).bind(...kol.map((k) => d[k]), daftar)];
    if (surel) {
      const akunIds = surel.length ? await akunDariSurel(env, surel) : [];
      s.push(env.DB.prepare(`DELETE FROM arsip_akses WHERE arsip_id IN ${dalam}`).bind(daftar), ...ids.map((id) => sisipAkses(env, "?", [id], akunIds)));
    }
    if (berlaku != null) {
      if (!(await env.DB.prepare("SELECT 1 FROM arsip_versi WHERE arsip_id = ? AND versi = ?").bind(ids[0], berlaku).first())) throw salah("versi tidak ada");
      s.push(env.DB.prepare("UPDATE arsip_versi SET berlaku = 0 WHERE arsip_id = ?").bind(ids[0]), env.DB.prepare("UPDATE arsip_versi SET berlaku = 1 WHERE arsip_id = ? AND versi = ?").bind(ids[0], berlaku));
    }
    for (const id of ids) s.push(jejakAdm(env, akun, "ubah", "arsip", id, "ubah " + [...kol, surel && "akun", berlaku != null && "versi berlaku"].filter(Boolean).join(",")));
    try { await env.DB.batch(s); } catch (e) { throw terjemah(e); }
    return { jumlah: ids.length };
  });
}

/* ---------- permintaan berkas yang belum tersedia (G-4) ---------- */
export async function arsipMinta(env, akun, jenis, pesan) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    try {
      const r = await env.DB.prepare("INSERT INTO arsip_minta (jenis, akun_id, pesan) VALUES (?, ?, ?)").bind(jenis, akun.id, pesan).run();
      await jejakAdm(env, akun, "kirim", "arsip_minta", r.meta.last_row_id, "minta berkas " + jenis).run();
      return { id: r.meta.last_row_id };
    } catch (e) { throw terjemah(e); }
  });
}

export async function arsipMintaDaftar(env, akun) {
  gerbangAdm(akun);
  return tanpaTabel(async () => (await env.DB.prepare("SELECT m.id, m.jenis, m.pesan, m.status, m.dibuat, k.nama FROM arsip_minta m JOIN akun k ON k.id = m.akun_id ORDER BY m.status <> 'baru', m.id DESC LIMIT 200").all()).results);
}

export async function arsipMintaPutus(env, akun, id, status) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const r = await env.DB.prepare("UPDATE arsip_minta SET status = ? WHERE id = ? AND status = 'baru'").bind(status, id).run();
    if (!r.meta.changes) return false;
    await jejakAdm(env, akun, "tinjau", "arsip_minta", id, "permintaan " + status).run();
    return true;
  });
}
