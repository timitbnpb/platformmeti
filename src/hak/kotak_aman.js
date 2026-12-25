// src/hak/kotak_aman.js: satu-satunya pintu D1 untuk kotak aman (0089, KEPUTUSAN-METI E-70). Rute dan penyandian di src/kotak_aman.js.
// Hak: pemilik melihat, membuka, dan menghapus berkasnya sendiri. Admin dan super melihat catatan semua berkas dan membukanya dengan alasan tertulis
// (rute mewajibkan masuk dua langkah). Pengurus, kurator, dan wilayah tidak mendapat apa pun selain berkasnya sendiri.
// Pembukaan dicatat SEBELUM isi keluar; bila pencatatan gagal, berkas tidak dibuka.
import { ADM_HAK, gerbangAdm, gerbangMasuk, salah, tanpaTabel, terjemah } from "./inti.js";

export const KA_JENIS = ["ktp", "npwp", "paspor", "rekening", "lainnya"];
export const KA_HARI = [7, 30, 90];
export const KA_MAKS = 10; // berkas aktif per akun
const AKTIF = "k.dihapus IS NULL AND k.hapus_pada > unixepoch()";
const KOLOM = "k.id, k.jenis, k.keperluan, k.tipe, k.ukuran, k.dibuat, k.hapus_pada";
const catat = (env, id, oleh, aksi, alasan = null) =>
  env.DB.prepare("INSERT INTO kotak_aman_akses (berkas_id, oleh, aksi, alasan) SELECT ?, ?, ?, ? WHERE changes() > 0").bind(id, oleh, aksi, alasan);

export async function kotakAmanSaya(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const [b, a] = await env.DB.batch([
      env.DB.prepare(`SELECT ${KOLOM} FROM kotak_aman k WHERE k.akun_id = ? AND ${AKTIF} ORDER BY k.dibuat DESC`).bind(akun.id),
      env.DB.prepare(`SELECT x.berkas_id, x.aksi, x.alasan, x.pada, x.oleh = k.akun_id AS sendiri, o.nama AS oleh_nama FROM kotak_aman_akses x JOIN kotak_aman k ON k.id = x.berkas_id LEFT JOIN akun o ON o.id = x.oleh
        WHERE k.akun_id = ? AND ${AKTIF} ORDER BY x.id DESC LIMIT 200`).bind(akun.id),
    ]);
    return { berkas: b.results, akses: a.results.map((x) => ({ ...x, sendiri: !!x.sendiri })) };
  });
}

export async function kotakAmanAdmin(env, akun, hal = 1) {
  gerbangAdm(akun);
  const PER = 20;
  return tanpaTabel(async () => {
    const [n, b] = await env.DB.batch([
      env.DB.prepare(`SELECT COUNT(*) AS n FROM kotak_aman k WHERE ${AKTIF}`),
      env.DB.prepare(`SELECT ${KOLOM}, p.nama AS pemilik, (SELECT COUNT(*) FROM kotak_aman_akses x WHERE x.berkas_id = k.id AND x.aksi = 'buka' AND x.oleh <> k.akun_id) AS dibuka
        FROM kotak_aman k JOIN akun p ON p.id = k.akun_id WHERE ${AKTIF} ORDER BY k.hapus_pada LIMIT ${PER} OFFSET ?`).bind((hal - 1) * PER),
    ]);
    return { total: n.results[0].n, per: PER, berkas: b.results };
  });
}

// false = kuota penuh. Kuota diperiksa di pernyataan yang sama supaya dua unggahan bersamaan tidak lolos.
export async function kotakAmanBaru(env, akun, id, { jenis, keperluan, tipe, ukuran, hari }) {
  gerbangMasuk(akun);
  if (!KA_JENIS.includes(jenis) || !KA_HARI.includes(hari)) throw salah("berkas tidak sah");
  return tanpaTabel(async () => {
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare(`INSERT INTO kotak_aman (id, akun_id, jenis, keperluan, tipe, ukuran, hapus_pada) SELECT ?1, ?2, ?3, ?4, ?5, ?6, unixepoch() + ?7
          WHERE (SELECT COUNT(*) FROM kotak_aman WHERE akun_id = ?2 AND dihapus IS NULL) < ${KA_MAKS}`).bind(id, akun.id, jenis, keperluan, tipe, ukuran, hari * 86400),
        catat(env, id, akun.id, "simpan"),
      ]);
      return r.meta.changes > 0;
    } catch (e) { throw terjemah(e); }
  });
}

// Catat lalu kembalikan { tipe, akun_id }; null = tidak ada, kedaluwarsa, atau bukan hak akun ini.
export async function kotakAmanBuka(env, akun, id, alasan = null) {
  gerbangMasuk(akun);
  if (alasan != null) gerbangAdm(akun);
  return tanpaTabel(async () => {
    try {
      const [r, b] = await env.DB.batch([
        env.DB.prepare(`INSERT INTO kotak_aman_akses (berkas_id, oleh, aksi, alasan) SELECT k.id, ?2, 'buka', ?3 FROM kotak_aman k WHERE k.id = ?1 AND ${AKTIF} AND (?3 IS NOT NULL OR k.akun_id = ?2)`).bind(id, akun.id, alasan),
        env.DB.prepare("SELECT tipe, akun_id FROM kotak_aman WHERE id = ?").bind(id),
      ]);
      return r.meta.changes ? b.results[0] : null;
    } catch (e) { throw terjemah(e); }
  });
}

// Boleh dihapus akun ini? Pemilik, admin, super.
export async function kotakAmanBolehHapus(env, akun, id) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => !!(await env.DB.prepare("SELECT 1 AS x FROM kotak_aman WHERE id = ?1 AND dihapus IS NULL AND (?3 OR akun_id = ?2)").bind(id, akun.id, ADM_HAK.includes(akun.peran) ? 1 : 0).first()));
}
// Dipanggil sesudah objek R2 terhapus. akun null = penyapu harian. Keperluan ikut dikosongkan; yang tersisa hanya jenis dan catatan akses.
export async function kotakAmanTandaiHapus(env, akun, id) {
  if (akun) gerbangMasuk(akun);
  const adm = !akun || ADM_HAK.includes(akun.peran) ? 1 : 0;
  return tanpaTabel(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare("UPDATE kotak_aman SET dihapus = unixepoch(), keperluan = NULL WHERE id = ?1 AND dihapus IS NULL AND (?3 OR akun_id = ?2)").bind(id, akun?.id ?? null, adm),
      catat(env, id, akun?.id ?? null, akun ? "hapus" : "kedaluwarsa"),
    ]);
    return r.meta.changes > 0;
  });
}
// Berkas lewat batas, atau milik akun yang sudah dinonaktifkan.
export async function kotakAmanLewat(env) {
  const r = await tanpaTabel(() => env.DB.prepare("SELECT k.id FROM kotak_aman k JOIN akun a ON a.id = k.akun_id WHERE k.dihapus IS NULL AND (k.hapus_pada <= unixepoch() OR a.status = 'nonaktif') LIMIT 200").all(), true);
  return r?.results.map((x) => x.id) ?? [];
}
