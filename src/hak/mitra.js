// src/hak/mitra.js: satu-satunya pintu D1 untuk register mitra, hubungannya, dan permintaan kerja sama masuk (0090, PENGETAHUAN-MITRA K-10, K-11, K-12). Rute di src/mitra.js.
// K-10: selain admin hanya menerima mitra terbit beserta hubungan bertampil publik (berjenis dan terbukti atau disahkan; dijaga CHECK 0090).
// K-12: hubungan internal (penjajakan yang belum diumumkan) hanya untuk pengurus dan admin. Logo hanya tersaji bila izinnya tercatat.
// Isi permintaan masuk (nama, surel, telepon, pesan, catatan) tidak pernah masuk jejak.
import { ADM_HAK, gerbangAdm, gerbangMasuk, ip16, jejakAdm, salah, tanpaTabel, terjemah } from "./inti.js";
import { muatanUnitBaru } from "./unit.js";

export const MITRA_JENIS = ["nota_kesepahaman", "kerja_sama_acara", "sponsor", "dukungan", "anggota_lembaga"];
export const MITRA_BENTUK_MASUK = [...MITRA_JENIS, "lainnya"];
export const MITRA_STATUS = ["draf", "terbit", "arsip"];
export const MITRA_HUBUNGAN_STATUS = ["penjajakan", "berjalan", "selesai", "berhenti"];
export const MITRA_MASUK_STATUS = ["baru", "ditinjau", "dijawab", "ditolak", "selesai"];
export const MITRA_BATAS_HARI = 7; // K-11: batas jawab bawaan; admin boleh mengubahnya per permintaan
export const MITRA_KOLOM = {
  mitra: ["nama", "negara", "situs", "ringkas", "logo_izin", "status"],
  hubungan: ["mitra_id", "jenis", "lingkup", "bentuk", "tujuan", "kegiatan", "mulai", "status", "bukti_url", "bukti_catatan", "bukti_periksa", "sah", "tampil"],
};
const DALAM = ["pengurus", ...ADM_HAK];
const TERBUKA = "('baru','ditinjau')";
const MITRA = "m.id, m.nama, m.negara, m.situs, m.ringkas, (m.logo_kunci IS NOT NULL AND m.logo_izin IS NOT NULL) AS ada_logo";
const HUB = "h.id, h.mitra_id, h.jenis, h.lingkup, h.bentuk, h.tujuan, h.kegiatan, h.mulai, h.status, h.bukti_url, h.bukti_periksa, h.tampil";
export const kunciMitra = (nama) => String(nama).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
const jejak = (env, akun, aksi, tabel, id, ringkas) => env.DB.prepare(`INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, ?, ?, ${id == null ? "CAST(last_insert_rowid() AS TEXT)" : "?"}, ? WHERE changes() > 0`)
  .bind(...[akun.id, akun.peran, aksi, tabel, id == null ? undefined : String(id), JSON.stringify({ ringkas })].filter((x) => x !== undefined));

/* ---------- baca ---------- */
// { mitra: [{ ..., hubungan: [...] }] }. Mitra tanpa hubungan yang boleh dilihat tidak ikut.
export async function mitraTerbit(env, akun) {
  gerbangMasuk(akun);
  const tampil = DALAM.includes(akun.peran) ? "1" : "h.tampil = 'publik'";
  return tanpaTabel(async () => {
    const [m, h] = await env.DB.batch([
      env.DB.prepare(`SELECT ${MITRA} FROM mitra m WHERE m.status = 'terbit' AND EXISTS (SELECT 1 FROM mitra_hubungan h WHERE h.mitra_id = m.id AND ${tampil}) ORDER BY m.nama`),
      env.DB.prepare(`SELECT ${HUB} FROM mitra_hubungan h JOIN mitra m ON m.id = h.mitra_id WHERE m.status = 'terbit' AND ${tampil} ORDER BY coalesce(h.mulai, '') DESC, h.id`),
    ]);
    return { mitra: m.results.map((x) => ({ ...x, ada_logo: !!x.ada_logo, hubungan: h.results.filter((y) => y.mitra_id === x.id).map(({ mitra_id, ...y }) => y) })) };
  });
}
// Kunci R2 logo mitra terbit yang izinnya tercatat; null = tidak ada.
export async function mitraLogo(env, akun, id) {
  gerbangMasuk(akun);
  return tanpaTabel(() => env.DB.prepare("SELECT logo_kunci AS kunci FROM mitra WHERE id = ? AND status = 'terbit' AND logo_kunci IS NOT NULL AND logo_izin IS NOT NULL").bind(id).first("kunci"));
}

/* ---------- permintaan kerja sama masuk ---------- */
// d sudah divalidasi rute. akun boleh null. Batas jawab = sekarang + MITRA_BATAS_HARI.
export async function mitraAjakanBaru(env, d, ipHash = null, akun = null) {
  return tanpaTabel(async () => {
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare(`INSERT INTO mitra_masuk (lembaga, nama, jabatan, surel, telepon, negara, bentuk, pesan, setuju, akun_id, ip_hash, batas_jawab) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, unixepoch() + ${MITRA_BATAS_HARI * 86400})`)
          .bind(d.lembaga, d.nama, d.jabatan, d.surel, d.telepon, d.negara, d.bentuk, d.pesan, akun?.id ?? null, ip16(ipHash)),
        env.DB.prepare("INSERT INTO mitra_masuk_riwayat (masuk_id, status, batas_jawab, oleh) SELECT id, status, batas_jawab, akun_id FROM mitra_masuk WHERE id = last_insert_rowid()"),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ip_hash) SELECT ?, ?, 'kirim', 'mitra_masuk', CAST(MAX(masuk_id) AS TEXT), ? FROM mitra_masuk_riwayat").bind(akun?.id ?? null, akun?.peran ?? "publik", ip16(ipHash)),
      ]);
      return r.meta.changes > 0;
    } catch (e) { throw terjemah(e); }
  });
}

/* ---------- admin ---------- */
export async function mitraAdmin(env, akun) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const [m, h, s, p] = await env.DB.batch([
      env.DB.prepare("SELECT id, nama, negara, situs, ringkas, logo_izin, logo_kunci IS NOT NULL AS ada_logo, status, muatan_id, dibuat, diubah FROM mitra ORDER BY nama"),
      env.DB.prepare("SELECT id, mitra_id, jenis, lingkup, bentuk, tujuan, kegiatan, mulai, status, bukti_url, bukti_catatan, bukti_periksa, sah, tampil, muatan_id, diubah FROM mitra_hubungan ORDER BY mitra_id, id"),
      // ponytail: 500 permintaan terbaru, paginasi server bila melewatinya
      env.DB.prepare(`SELECT s.id, s.lembaga, s.nama, s.jabatan, s.surel, s.telepon, s.negara, s.bentuk, s.pesan, s.status, s.penanggung_jawab, k.nama AS penanggung_nama, s.batas_jawab, s.catatan, s.dibuat, s.diubah,
        (s.status IN ${TERBUKA} AND s.batas_jawab < unixepoch()) AS lewat FROM mitra_masuk s LEFT JOIN akun k ON k.id = s.penanggung_jawab ORDER BY lewat DESC, s.status NOT IN ${TERBUKA}, s.batas_jawab LIMIT 500`),
      env.DB.prepare("SELECT id, nama FROM akun WHERE peran IN ('admin','super','pengurus') AND status <> 'nonaktif' ORDER BY nama LIMIT 300"),
    ]);
    const masuk = s.results.map((x) => ({ ...x, lewat: !!x.lewat }));
    return { mitra: m.results.map((x) => ({ ...x, ada_logo: !!x.ada_logo })), hubungan: h.results, masuk, perlu_tindakan: masuk.filter((x) => x.lewat).length, penanggung: p.results, batas_hari: MITRA_BATAS_HARI };
  });
}

// id null = baris baru. d = kolom MITRA_KOLOM[tabel] yang sudah divalidasi rute. { id } | null.
export async function mitraSimpan(env, akun, tabel, id, d) {
  gerbangAdm(akun);
  const kol = Object.keys(d);
  if (!MITRA_KOLOM[tabel] || !kol.length || kol.some((k) => !MITRA_KOLOM[tabel].includes(k))) throw salah("kolom tidak sah");
  const t = tabel === "mitra" ? "mitra" : "mitra_hubungan";
  const isi = tabel === "mitra" && d.nama != null ? { ...d, kunci: kunciMitra(d.nama) } : d, k2 = Object.keys(isi);
  return tanpaTabel(async () => {
    try {
      const [r] = await env.DB.batch([
        id == null
          ? env.DB.prepare(`INSERT INTO ${t} (${k2.join(", ")}, oleh) VALUES (${k2.map(() => "?").join(", ")}, ?)`).bind(...k2.map((k) => isi[k]), akun.id)
          : env.DB.prepare(`UPDATE ${t} SET ${k2.map((k) => k + " = ?").join(", ")}, diubah = unixepoch() WHERE id = ?`).bind(...k2.map((k) => isi[k]), id),
        jejak(env, akun, id == null ? "tambah" : "ubah", t, id, "ubah " + kol.join(",")),
      ]);
      return r.meta.changes ? { id: id ?? r.meta.last_row_id } : null;
    } catch (e) { throw terjemah(e); }
  });
}

// Pasang logo; ditolak (null) bila izin logo belum tercatat. { lama } = kunci R2 yang digantikan.
export async function mitraLogoPasang(env, akun, id, kunci) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    try {
      const [l, r] = await env.DB.batch([
        env.DB.prepare("SELECT logo_kunci AS lama FROM mitra WHERE id = ?").bind(id),
        env.DB.prepare("UPDATE mitra SET logo_kunci = ?, diubah = unixepoch() WHERE id = ? AND logo_izin IS NOT NULL").bind(kunci, id),
        jejak(env, akun, "ubah", "mitra", id, "pasang logo"),
      ]);
      return r.meta.changes ? { lama: l.results[0]?.lama ?? null } : null;
    } catch (e) { throw terjemah(e); }
  });
}

// d: { status?, penanggung_jawab?, batas_jawab?, catatan? } (undefined = tidak diubah). Tiap perubahan menambah satu baris riwayat. Jejak hanya memuat status.
export async function mitraMasukUbah(env, akun, id, d) {
  gerbangAdm(akun);
  if (d.status !== undefined && !MITRA_MASUK_STATUS.includes(d.status)) throw salah("status tidak sah");
  const ada = (k) => (d[k] === undefined ? 0 : 1);
  return tanpaTabel(async () => {
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare(`UPDATE mitra_masuk SET status = CASE WHEN ?1 THEN ?2 ELSE status END, penanggung_jawab = CASE WHEN ?3 THEN ?4 ELSE penanggung_jawab END,
          batas_jawab = CASE WHEN ?5 THEN ?6 ELSE batas_jawab END, catatan = CASE WHEN ?7 THEN ?8 ELSE catatan END, diubah = unixepoch()
          WHERE id = ?9 AND (?3 = 0 OR ?4 IS NULL OR EXISTS (SELECT 1 FROM akun WHERE id = ?4 AND peran IN ('admin','super','pengurus') AND status <> 'nonaktif'))`)
          .bind(ada("status"), d.status ?? null, ada("penanggung_jawab"), d.penanggung_jawab ?? null, ada("batas_jawab"), d.batas_jawab ?? null, ada("catatan"), d.catatan ?? null, id),
        env.DB.prepare("INSERT INTO mitra_masuk_riwayat (masuk_id, status, penanggung_jawab, batas_jawab, oleh) SELECT id, status, penanggung_jawab, batas_jawab, ?2 FROM mitra_masuk WHERE id = ?1 AND changes() > 0").bind(id, akun.id),
        jejak(env, akun, "tinjau", "mitra_masuk", id, d.status ? `status ${d.status}` : "ubah penanggung jawab atau batas"),
      ]);
      return r.meta.changes > 0;
    } catch (e) { throw terjemah(e); }
  });
}

/* ---------- muat massal (tabel muatan, 0080) ---------- */
// Kunci hubungan yang sudah ada: mitra + jenis + mulai.
export async function mitraKunci(env, akun) {
  gerbangAdm(akun);
  return tanpaTabel(async () => (await env.DB.prepare("SELECT m.kunci, h.jenis, h.mulai FROM mitra_hubungan h JOIN mitra m ON m.id = h.mitra_id").all()).results);
}
// baris: { nama, negara, situs, ...kolom hubungan }. Mitra yang belum ada dibuat terbit; yang sudah ada dipakai. -> id muatan
export async function mitraMuat(env, akun, m, baris) {
  gerbangAdm(akun);
  const isi = JSON.stringify(baris.map((x) => ({ ...x, kunci: kunciMitra(x.nama) })));
  const kol = MITRA_KOLOM.hubungan.filter((k) => k !== "mitra_id");
  return tanpaTabel(async () => {
    try {
      const id = await muatanUnitBaru(env, akun, "mitra", m, baris.length);
      await env.DB.batch([
        env.DB.prepare(`INSERT INTO mitra (nama, kunci, negara, situs, status, muatan_id, oleh)
          SELECT json_extract(value, '$.nama'), json_extract(value, '$.kunci'), json_extract(value, '$.negara'), json_extract(value, '$.situs'), 'terbit', ?2, ?3 FROM json_each(?1)
          WHERE 1 GROUP BY json_extract(value, '$.kunci') ON CONFLICT (kunci) DO NOTHING`).bind(isi, id, akun.id),
        env.DB.prepare(`INSERT INTO mitra_hubungan (mitra_id, ${kol.join(", ")}, muatan_id, oleh)
          SELECT (SELECT id FROM mitra WHERE kunci = json_extract(value, '$.kunci')), ${kol.map((k) => `json_extract(value, '$.${k}')`).join(", ")}, ?2, ?3 FROM json_each(?1)`).bind(isi, id, akun.id),
        jejakAdm(env, akun, "tambah", "muatan", id, `muat mitra, ${baris.length} hubungan`),
      ]);
      return id;
    } catch (e) { throw terjemah(e); }
  });
}
// Urutan penting: hubungan dulu, lalu mitra yang tidak lagi punya hubungan dan belum berlogo.
export const MITRA_BATAL = [["mitra_hubungan"], ["mitra", "AND logo_kunci IS NULL AND NOT EXISTS (SELECT 1 FROM mitra_hubungan h WHERE h.mitra_id = mitra.id)"]];
