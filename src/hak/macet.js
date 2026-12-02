// src/hak/macet.js: fungsi domain macet di balik pintu D1 hak.js. Dipecah dari hak.js (butir 41) tanpa mengubah perilaku; modul lain hanya mengimpor ../hak.js.
import { gDaftar, salah, tanpaTabel, terjemah } from "./inti.js";
import { RE_ID_ORG } from "./ikuti.js";
import { tglSah } from "./kta.js";
import { wibTgl } from "./statistik.js";

/* ========================= Gelombang 4, fitur 71 (migrasi 0050): tinjauan peringatan proyek macet ========================= */
// Skor macet dihitung pipa ke potret public/data/proyek_macet.json (Hipotesis, "diduga"); D1 hanya memegang PUTUSAN kurator atas satu proyek: abaikan (sampai tanggal, alasan wajib), pantau, selesai.
// Semua yang masuk boleh membaca putusan aktif (tanpa alasan); kurator, pengurus, admin, super menulis. Satu baris per proyek; riwayat ada di jejak.
export const PUTUSAN_MACET = ["abaikan", "pantau", "selesai"];
const hariWib = (ms = Date.now()) => wibTgl(ms);

// Putusan yang masih berlaku: abaikan sampai tanggalnya (termasuk hari itu), pantau, selesai. Tanpa alasan dan tanpa akun pemutus (respons bagi semua yang masuk).
export async function macetTinjauDaftar(env, akun, hari = hariWib()) {
  gDaftar(akun, "macet_tinjau", "baca");
  return tanpaTabel(async () => (await env.DB.prepare("SELECT proyek_id, putusan, sampai FROM macet_tinjau WHERE putusan <> 'abaikan' OR sampai >= ? ORDER BY proyek_id LIMIT 1000").bind(hari).all()).results);
}

// Untuk kurator ke atas: semua baris, termasuk abaikan yang sudah lewat tanggal, dengan alasan dan nama pemutus.
export async function macetTinjauAdmin(env, akun, hari = hariWib()) {
  gDaftar(akun, "macet_tinjau", "ubah");
  return tanpaTabel(async () => (await env.DB.prepare(
    "SELECT t.proyek_id, t.putusan, t.alasan, t.sampai, t.diubah, a.nama AS oleh_nama, (t.putusan = 'abaikan' AND t.sampai < ?) AS lewat FROM macet_tinjau t LEFT JOIN akun a ON a.id = t.oleh ORDER BY t.diubah DESC LIMIT 1000").bind(hari).all()).results.map((x) => ({ ...x, lewat: !!x.lewat })));
}

// d = { putusan, alasan?, sampai? }. abaikan wajib alasan (5..300) dan sampai (tanggal nyata, tidak di masa lalu); pantau dan selesai tanpa sampai. Hasil { ok: true }. Upsert + jejak satu batch.
export async function macetTinjauSet(env, akun, proyekId, d, hari = hariWib()) {
  gDaftar(akun, "macet_tinjau", "ubah");
  if (!RE_ID_ORG.test(String(proyekId))) throw salah("proyek tidak sah");
  if (!PUTUSAN_MACET.includes(d?.putusan)) throw salah("putusan tidak sah");
  const alasan = d.alasan == null || d.alasan === "" ? null : String(d.alasan).trim();
  if (alasan !== null && (alasan.length < 5 || alasan.length > 300)) throw salah("alasan 5 sampai 300 karakter");
  let sampai = null;
  if (d.putusan === "abaikan") {
    if (alasan === null) throw salah("abaikan wajib beralasan");
    if (typeof d.sampai !== "string" || !tglSah(d.sampai) || d.sampai < hari) throw salah("abaikan wajib bertanggal sampai (tidak di masa lalu)");
    sampai = d.sampai;
  } else if (d.sampai != null) throw salah("sampai hanya untuk abaikan");
  return tanpaTabel(async () => {
    try {
      await env.DB.batch([
        env.DB.prepare("INSERT INTO macet_tinjau (proyek_id, putusan, alasan, sampai, oleh, diubah) VALUES (?, ?, ?, ?, ?, unixepoch()) ON CONFLICT (proyek_id) DO UPDATE SET putusan = excluded.putusan, alasan = excluded.alasan, sampai = excluded.sampai, oleh = excluded.oleh, diubah = unixepoch()")
          .bind(proyekId, d.putusan, alasan, sampai, akun.id),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, 'tinjau', 'macet_tinjau', ?, ?)").bind(akun.id, akun.peran, proyekId, JSON.stringify({ ringkas: `macet ${d.putusan}${sampai ? " sampai " + sampai : ""}` })),
      ]);
      return { ok: true };
    } catch (e) { throw terjemah(e); }
  });
}
