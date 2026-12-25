// src/hak/isian.js: satu-satunya pintu D1 untuk isian data berskema (0092). Rute di src/isian.js, penggabungan ke JSON di src/isian_saji.js.
import { ADM_HAK, gerbangAdm, gerbangMasuk, salah, tanpaTabel, terjemah } from "./inti.js";

export const ISIAN_STATUS = ["menunggu", "terbit", "ditolak", "ditarik"];
export const ISIAN_BUKTI = ["klaim", "media", "kajian", "resmi"];
export const ISIAN_MAKS_BERKAS = 4;
export const ISIAN_PER = 20;
const LIHAT = "i.id, i.jenis, i.cara, i.sasaran, i.isi, i.sumber_url, i.catatan, i.bukti, i.status, i.alasan, i.dibuat, i.diputus, i.revisi, " +
  "(SELECT json_group_array(kunci) FROM (SELECT kunci FROM isian_berkas WHERE isian_id = i.id ORDER BY id)) AS berkas";
/** Kunci R2 "isian/<acak>.<ext>" menjadi alamat rute berkas. */
export const urlBerkas = (kunci) => "/api/isian/berkas/" + kunci.slice("isian/".length);
const urai = ({ berkas, ...r }) => ({ ...r, isi: JSON.parse(r.isi), berkas: JSON.parse(berkas).map(urlBerkas) });
const jejak = (env, akun, aksi, id, ringkas) => env.DB.prepare(`INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, ?, 'isian', ${id == null ? "CAST(last_insert_rowid() AS TEXT)" : "?"}, ? WHERE changes() > 0`)
  .bind(...[akun.id, akun.peran, aksi, id == null ? undefined : String(id), JSON.stringify({ ringkas })].filter((x) => x !== undefined));

// daftar sudah divalidasi rute: [{ jenis, cara, sasaran, isi, sumber_url, catatan, bukti }]. { id (terakhir), jumlah } | { penuh: true }.
// Satu pernyataan untuk 1 sampai 200 baris, jadi nomornya berurutan dan berhasil atau gagal bersama. terbit hanya untuk admin dan super.
export async function isianBuat(env, akun, daftar, { terbit = false } = {}) {
  gerbangMasuk(akun);
  if (terbit || daftar.length > 1) gerbangAdm(akun);
  return tanpaTabel(async () => {
    const n = daftar.length;
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare(`INSERT INTO isian (jenis, cara, sasaran, isi, sumber_url, catatan, bukti, oleh)
          SELECT value ->> '$.jenis', value ->> '$.cara', value ->> '$.sasaran', value -> '$.isi', value ->> '$.sumber_url', value ->> '$.catatan', COALESCE(value ->> '$.bukti', 'klaim'), ? FROM json_each(?) ORDER BY key`)
          .bind(akun.id, JSON.stringify(daftar)),
        ...(terbit ? [env.DB.prepare("UPDATE isian SET status = 'terbit', pemutus = ?, diputus = unixepoch(), diubah = unixepoch(), revisi = revisi + 1 WHERE id > last_insert_rowid() - ? AND id <= last_insert_rowid()").bind(akun.id, n)] : []),
        jejak(env, akun, n > 1 ? "impor" : "kirim", null, `${terbit ? "terbitkan" : "usulkan"} ${n} isian ${daftar[0].jenis}`),
      ]);
      return { id: r.meta.last_row_id, jumlah: n };
    } catch (e) {
      if (/lebih dari 30/.test(e?.message ?? "")) return { penuh: true };
      throw terjemah(e);
    }
  });
}

export async function isianSaya(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT ${LIHAT} FROM isian i WHERE i.oleh = ? ORDER BY i.id DESC LIMIT 100`).bind(akun.id).all()).results.map(urai)); // ponytail: 100 terbaru, paginasi server bila ada akun yang melewatinya
}

// Satu isian untuk pemilik atau admin; null = tidak ada atau bukan haknya.
export async function isianSatu(env, akun, id) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const r = await env.DB.prepare(`SELECT ${LIHAT}, i.oleh FROM isian i WHERE i.id = ?`).bind(id).first();
    return r && (r.oleh === akun.id || ADM_HAK.includes(akun.peran)) ? urai(r) : null;
  });
}

// Pengusul menarik miliknya selagi menunggu. false = bukan miliknya atau sudah diputus.
export async function isianTarik(env, akun, id) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const [u] = await env.DB.batch([
      env.DB.prepare("UPDATE isian SET status = 'ditarik', alasan = 'ditarik pengusul', pemutus = ?, diputus = unixepoch(), diubah = unixepoch(), revisi = revisi + 1 WHERE id = ? AND oleh = ? AND status = 'menunggu'").bind(akun.id, id, akun.id),
      jejak(env, akun, "cabut", id, "tarik usulan isian"),
    ]);
    return u.meta.changes > 0;
  });
}

export async function isianAntrean(env, akun, { status, jenis = "", hal = 1 }) {
  gerbangAdm(akun);
  if (!ISIAN_STATUS.includes(status)) throw salah("status tidak sah");
  const w = "i.status = ?" + (jenis ? " AND i.jenis = ?" : ""), v = jenis ? [status, jenis] : [status];
  return tanpaTabel(async () => {
    const [n, b] = await env.DB.batch([
      env.DB.prepare(`SELECT COUNT(*) AS n FROM isian i WHERE ${w}`).bind(...v),
      env.DB.prepare(`SELECT ${LIHAT}, a.nama AS pengusul, i.oleh = ? AS milik_sendiri, p.nama AS pemutus FROM isian i JOIN akun a ON a.id = i.oleh LEFT JOIN akun p ON p.id = i.pemutus WHERE ${w} ORDER BY i.id ${status === "menunggu" ? "ASC" : "DESC"} LIMIT ${ISIAN_PER} OFFSET ?`)
        .bind(akun.id, ...v, (hal - 1) * ISIAN_PER),
    ]);
    return { total: n.results[0].n, per: ISIAN_PER, baris: b.results.map(urai) };
  });
}

// Putus sekali. aksi: terbit | tolak (dari menunggu) | tarik (dari terbit). true = berhasil, false = statusnya sudah lain.
// revisi = yang dilihat admin saat meninjau; usulan yang berubah sesudahnya (gambar baru) tidak ikut terbit.
export async function isianPutus(env, akun, id, { aksi, alasan = null, isi = null, bukti = null, revisi = null }) {
  gerbangAdm(akun);
  const [ke, dari] = { terbit: ["terbit", "menunggu"], tolak: ["ditolak", "menunggu"], tarik: ["ditarik", "terbit"] }[aksi] ?? [];
  if (!ke) throw salah("aksi tidak sah");
  return tanpaTabel(async () => {
    try {
      const [u] = await env.DB.batch([
        env.DB.prepare("UPDATE isian SET status = ?, alasan = ?, isi = COALESCE(?, isi), bukti = COALESCE(?, bukti), pemutus = ?, diputus = unixepoch(), diubah = unixepoch(), revisi = revisi + 1 WHERE id = ? AND status = ? AND revisi = COALESCE(?, revisi)")
          .bind(ke, alasan, isi && JSON.stringify(isi), bukti, akun.id, id, dari, revisi),
        jejak(env, akun, aksi === "tarik" ? "cabut" : "tinjau", id, `${aksi} isian`),
      ]);
      return u.meta.changes > 0;
    } catch (e) { throw terjemah(e); }
  });
}

// d = { kunci, tipe, ukuran, lebar, tinggi } hasil periksa server. { revisi } | { penuh: true } | false (bukan haknya, atau sudah diputus). Tiap gambar menaikkan revisi.
export async function isianBerkasTambah(env, akun, id, d) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    try {
      const [, u] = await env.DB.batch([
        env.DB.prepare("INSERT INTO isian_berkas (isian_id, kunci, tipe, ukuran, lebar, tinggi) SELECT id, ?, ?, ?, ?, ? FROM isian WHERE id = ? AND status = 'menunggu' AND (oleh = ? OR ? = 1)")
          .bind(d.kunci, d.tipe, d.ukuran, d.lebar, d.tinggi, id, akun.id, ADM_HAK.includes(akun.peran) ? 1 : 0),
        env.DB.prepare("UPDATE isian SET revisi = revisi + 1, diubah = unixepoch() WHERE id = ? AND changes() > 0 RETURNING revisi").bind(id),
        jejak(env, akun, "ubah", id, "tambah berkas isian"),
      ]);
      return u.results[0] ?? false;
    } catch (e) {
      if (/lebih dari 4/.test(e?.message ?? "")) return { penuh: true };
      throw terjemah(e);
    }
  });
}

// { kunci, tipe, terbit } bila boleh dilihat: berkas isian terbit untuk semua akun masuk, selain itu pemilik dan admin.
export async function isianBerkasBaca(env, akun, kunci) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const r = await env.DB.prepare("SELECT b.kunci, b.tipe, i.oleh, i.status = 'terbit' AS terbit FROM isian_berkas b JOIN isian i ON i.id = b.isian_id WHERE b.kunci = ?").bind(kunci).first();
    return r && (r.terbit || r.oleh === akun.id || ADM_HAK.includes(akun.peran)) ? r : null;
  });
}

/* Untuk penggabungan (src/isian_saji.js): hanya isian terbit, tanpa pengusul, catatan, atau alasan. Pemanggil sudah lewat gerbang masuk halaman. */
// { <jenis>: "<jumlah terbit>.<jumlah revisi>" }, hanya jenis yang punya isian terbit. Baris tidak pernah dihapus dan revisi hanya naik, jadi penanda tidak pernah berulang.
export async function isianVersi(env) {
  const { results } = await env.DB.prepare("SELECT jenis, SUM(status = 'terbit') AS n, SUM(revisi) AS v FROM isian WHERE status IN ('terbit','ditarik') GROUP BY jenis").all();
  return Object.fromEntries(results.filter((r) => r.n > 0).map((r) => [r.jenis, `${r.n}.${r.v}`]));
}
// Entri baru dulu, lalu pembetulan menurut urutan terbitnya: yang terakhir diterbitkan menang.
export async function isianTerbit(env, jenis) {
  const { results } = await env.DB.prepare(`SELECT i.id, i.jenis, i.cara, i.sasaran, i.isi, i.sumber_url, i.bukti, date(i.diputus, 'unixepoch', '+7 hours') AS tanggal,
    (SELECT json_group_array(kunci) FROM isian_berkas WHERE isian_id = i.id) AS berkas FROM isian i
    WHERE i.status = 'terbit' AND i.jenis IN (${jenis.map(() => "?").join(",")}) ORDER BY i.cara = 'ubah', i.diputus, i.id`).bind(...jenis).all();
  return results.map((r) => { const { berkas, ...x } = urai(r); return { ...x, gambar: berkas }; });
}
