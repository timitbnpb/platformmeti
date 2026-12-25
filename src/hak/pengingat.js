// src/hak/pengingat.js: pintu D1 pengingat acara (0084, R-9 dan R-10). Rute di src/pengingat.js. Idempoten: UNIQUE + INSERT OR IGNORE; klaim WhatsApp = UPDATE ... RETURNING.
import { gerbangMasuk, sistem, tanpaTabel, terjemah } from "./inti.js";

const GESER = "CASE r.zona WHEN 'WIT' THEN 32400 WHEN 'WITA' THEN 28800 ELSE 25200 END";
// tanpa jam = 09.00 setempat, dan tanpa pengingat 2 jam
const MULAI = `(unixepoch(substr(r.mulai, 1, 10) || ' ' || CASE WHEN length(r.mulai) > 10 THEN substr(r.mulai, 12, 5) ELSE '09:00' END) - ${GESER})`;
const AKTIF = "r.status IN ('dikonfirmasi','berlangsung')";
const HADIR = (syarat) => `SELECT u.akun_id, r.id AS ruang_id FROM acara_ruang r JOIN acara_undangan u ON u.ruang_id = r.id AND u.jawaban = 'hadir' AND u.ditahan = 0 AND u.akun_id IS NOT NULL WHERE ${AKTIF} AND ${syarat}
  UNION SELECT d.akun_id, r.id FROM acara_ruang r JOIN event_daftar d ON d.event_id = 'ruang-' || r.kode AND d.status = 'terdaftar' WHERE ${AKTIF} AND ${syarat}`;
// ?1 = sekarang (detik)
const SIAPA = {
  h7: HADIR(`?1 >= ${MULAI} - 604800 AND ?1 < ${MULAI} - 86400`),
  h1: HADIR(`?1 >= ${MULAI} - 86400 AND ?1 < ${MULAI} - 7200`),
  j2: HADIR(`length(r.mulai) > 10 AND ?1 >= ${MULAI} - 7200 AND ?1 < ${MULAI}`),
  // 3 hari sebelum batas jawab sampai akhir hari batas, untuk yang belum menjawab
  jawab: `SELECT u.akun_id, r.id AS ruang_id FROM acara_ruang r JOIN acara_undangan u ON u.ruang_id = r.id AND u.jawaban = 'belum' AND u.ditahan = 0 AND u.akun_id IS NOT NULL
    WHERE ${AKTIF} AND r.batas_jawab IS NOT NULL AND ?1 >= unixepoch(r.batas_jawab) - ${GESER} - 259200 AND ?1 < unixepoch(r.batas_jawab) - ${GESER} + 86400`,
};
const SETUJU = { situs: "COALESCE(p.situs, 1) = 1", surel: "p.surel = 1", wa: "p.wa = 1 AND p.wa_nomor IS NOT NULL" };

/** Cron. saluran = yang penyedianya aktif. Hasil { antre } atau null bila 0084 belum diterapkan. */
async function pengingatAcara(env, saluran, kini = Date.now()) {
  const sekarang = Math.floor(kini / 1000);
  return tanpaTabel(async () => {
    const r = await env.DB.batch(Object.entries(SIAPA).flatMap(([jenis, siapa]) => saluran.map((s) => env.DB.prepare(
      `INSERT OR IGNORE INTO pengingat (akun_id, sumber_id, jenis, saluran, status, kirim_pada)
       SELECT x.akun_id, x.ruang_id, '${jenis}', '${s}', '${s === "situs" ? "terkirim" : "antre"}', ?1 FROM (${siapa}) x
       JOIN akun a ON a.id = x.akun_id AND a.status = 'aktif' LEFT JOIN pengingat_atur p ON p.akun_id = x.akun_id WHERE ${SETUJU[s]}`).bind(sekarang))));
    return { antre: r.reduce((n, x) => n + x.meta.changes, 0) };
  }, true);
}
/** Bot WhatsApp: klaim lalu kembalikan. Diklaim = terkirim (paling banyak sekali). Yang antre lebih dari 6 jam dibiarkan basi. */
async function pengingatWaAmbil(env, kini = Date.now()) {
  const sekarang = Math.floor(kini / 1000);
  return tanpaTabel(async () => {
    const k = (await env.DB.prepare(`UPDATE pengingat SET status = 'terkirim', terkirim_pada = ?1 WHERE status = 'antre' AND id IN (
      SELECT g.id FROM pengingat g JOIN acara_ruang r ON r.id = g.sumber_id AND ${AKTIF} JOIN pengingat_atur p ON p.akun_id = g.akun_id AND p.wa = 1 AND p.wa_nomor IS NOT NULL
      JOIN akun a ON a.id = g.akun_id AND a.status = 'aktif'
      WHERE g.saluran = 'wa' AND g.status = 'antre' AND g.kirim_pada > ?1 - 21600 AND g.kirim_pada <= ?1 AND (g.jenis = 'jawab' OR ${MULAI} > ?1) ORDER BY g.id LIMIT 50) RETURNING id`).bind(sekarang).all()).results;
    if (!k.length) return [];
    return (await env.DB.prepare(`SELECT g.id, g.jenis, p.wa_nomor, r.kode, r.nama, r.mulai, r.zona, r.tempat, r.batas_jawab FROM pengingat g JOIN acara_ruang r ON r.id = g.sumber_id
      JOIN pengingat_atur p ON p.akun_id = g.akun_id WHERE g.id IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(k.map((x) => x.id))).all()).results;
  });
}
// acara yang dihadiri atau didaftari satu akun, untuk kalender pribadi
const acaraAkun = async (env, akunId) => (await env.DB.prepare(`SELECT r.id, r.kode, r.nama, r.mulai, r.selesai, r.zona, r.tempat FROM acara_ruang r
  WHERE r.mulai IS NOT NULL AND r.status IN ('dikonfirmasi','berlangsung','selesai') AND (
    EXISTS (SELECT 1 FROM acara_undangan u WHERE u.ruang_id = r.id AND u.akun_id = ?1 AND u.jawaban = 'hadir' AND u.ditahan = 0)
    OR EXISTS (SELECT 1 FROM event_daftar d WHERE d.event_id = 'ruang-' || r.kode AND d.akun_id = ?1 AND d.status = 'terdaftar')) ORDER BY r.mulai DESC LIMIT 200`).bind(akunId).all()).results;
// pemegang tautan rahasia; akun nonaktif atau tautan diganti = null
async function pengingatIcs(env, hash) {
  return tanpaTabel(async () => {
    const id = await env.DB.prepare("SELECT p.akun_id FROM pengingat_atur p JOIN akun a ON a.id = p.akun_id AND a.status = 'aktif' WHERE p.ics_hash = ?").bind(hash).first("akun_id");
    return id ? acaraAkun(env, id) : null;
  });
}
Object.assign(sistem, { pengingatAcara, pengingatWaAmbil, pengingatIcs });

const BAWAAN = { situs: 1, surel: 0, wa: 0, wa_nomor: null, ics_hash: null };
export async function pengingatSaya(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const [a, k] = await env.DB.batch([
      env.DB.prepare("SELECT * FROM pengingat_atur WHERE akun_id = ?").bind(akun.id),
      env.DB.prepare(`SELECT g.jenis, g.kirim_pada, r.kode, r.nama, r.mulai, r.zona FROM pengingat g JOIN acara_ruang r ON r.id = g.sumber_id
        WHERE g.akun_id = ? AND g.saluran = 'situs' ORDER BY g.kirim_pada DESC, g.id DESC LIMIT 30`).bind(akun.id),
    ]);
    const { ics_hash, akun_id, ...atur } = { ...BAWAAN, ...a.results[0] };
    return { atur: { ...atur, langganan: !!ics_hash }, kabar: k.results };
  });
}
/** Simpan sebagian pilihan milik sendiri (juga ics_hash). */
export async function pengingatAtur(env, akun, d) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const k = Object.keys(BAWAAN).filter((x) => d[x] !== undefined);
    try {
      await env.DB.prepare(`INSERT INTO pengingat_atur (akun_id, ${k.join(", ")}) VALUES (?, ${k.map(() => "?").join(", ")})
        ON CONFLICT (akun_id) DO UPDATE SET ${k.map((x) => `${x} = excluded.${x}`).join(", ")}`).bind(akun.id, ...k.map((x) => d[x])).run();
    } catch (e) { throw terjemah(e); }
    return { ok: true };
  });
}
// lonceng: pengingat situs sejak `dari`
export async function pengingatKabar(env, akun, dari) {
  gerbangMasuk(akun);
  const r = (await tanpaTabel(async () => (await env.DB.prepare(`SELECT g.id, g.kirim_pada AS w, r.kode FROM pengingat g JOIN acara_ruang r ON r.id = g.sumber_id AND r.status <> 'batal'
    WHERE g.akun_id = ? AND g.saluran = 'situs' AND g.kirim_pada >= ? ORDER BY g.kirim_pada DESC LIMIT 10`).bind(akun.id, dari).all()).results, true)) ?? [];
  return r.map((x) => ({ kunci: "acara_ingat:" + x.id, jenis: "acara_ingat", jumlah: 1, tautan: "/acara/" + x.kode, waktu: x.w }));
}
