// src/hak/survei.js: survei anggota tahunan (sisa audit 69, migrasi 0055) di balik pintu D1 hak.js. Modul lain hanya mengimpor ../hak.js.
// Satu jawaban terstruktur per akun per tahun (tahun dari server, WIB), tanpa teks bebas. Jawaban hanya terbaca pemiliknya;
// pengurus, admin, super menerima agregat yang ditekan di SINI (src/anon.js, sel 0 < n < 5 ditekan, komplementer; tahun dengan penjawab < 5 tidak keluar).
import { K_ANON_STAT, tekanBaris } from "../anon.js";
import { gDaftar, salah, tanpaTabel, terjemah } from "./inti.js";

export const SURVEI_TAHUNAN = {
  manfaat: ["jejaring", "advokasi", "data", "pelatihan", "acara", "informasi"],
  prioritas: ["organisasi", "advokasi", "sdm", "pendanaan", "umkm", "esg", "komunikasi", "internasional", "data"],
  tantangan: ["perizinan", "pendanaan", "harga", "jaringan", "sdm", "lahan", "regulasi", "lain"],
};
/** Murni: tahun berjalan menurut WIB. */
export const tahunSurvei = (ms = Date.now()) => new Date(ms + 7 * 3600e3).getUTCFullYear();
const pilihan = (v, daftar) => Array.isArray(v) && v.length >= 1 && v.length <= 3 && new Set(v).size === v.length && v.every((x) => daftar.includes(x));
/** Murni: { kepuasan 1-5, rekomendasi 0-10, tantangan (satu), manfaat (1-3), prioritas (1-3) }, tanpa kunci lain; selain itu 422. */
export function periksaSurveiTahunan(d) {
  if (!d || typeof d !== "object" || Array.isArray(d)) throw salah("jawaban tidak sah");
  const k = Object.keys(d).sort().join(",");
  if (k !== "kepuasan,manfaat,prioritas,rekomendasi,tantangan") throw salah("butir tidak sah");
  if (!Number.isInteger(d.kepuasan) || d.kepuasan < 1 || d.kepuasan > 5 || !Number.isInteger(d.rekomendasi) || d.rekomendasi < 0 || d.rekomendasi > 10
    || !SURVEI_TAHUNAN.tantangan.includes(d.tantangan) || !pilihan(d.manfaat, SURVEI_TAHUNAN.manfaat) || !pilihan(d.prioritas, SURVEI_TAHUNAN.prioritas)) throw salah("nilai butir tidak sah");
  return d;
}

// Jawaban akun ini pada tahun berjalan (atau null). null (bukan objek) = migrasi belum ada.
export async function surveiSaya(env, akun, tahun = tahunSurvei()) {
  gDaftar(akun, "survei_tahunan", "baca");
  return tanpaTabel(async () => {
    const r = await env.DB.prepare("SELECT kepuasan, rekomendasi, tantangan, manfaat, prioritas, diubah FROM survei_tahunan WHERE akun_id = ? AND tahun = ?").bind(akun.id, tahun).first();
    return { tahun, jawaban: r ? { ...r, manfaat: JSON.parse(r.manfaat), prioritas: JSON.parse(r.prioritas) } : null };
  });
}

// Isi atau ubah jawaban tahun BERJALAN (upsert satu baris) + jejak tanpa nilai.
export async function surveiJawab(env, akun, d, tahun = tahunSurvei()) {
  gDaftar(akun, "survei_tahunan", "tambah");
  periksaSurveiTahunan(d);
  return tanpaTabel(async () => {
    try {
      await env.DB.batch([
        env.DB.prepare(`INSERT INTO survei_tahunan (akun_id, tahun, kepuasan, rekomendasi, tantangan, manfaat, prioritas) VALUES (?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT (akun_id, tahun) DO UPDATE SET kepuasan = excluded.kepuasan, rekomendasi = excluded.rekomendasi, tantangan = excluded.tantangan,
          manfaat = excluded.manfaat, prioritas = excluded.prioritas, diubah = unixepoch()`)
          .bind(akun.id, tahun, d.kepuasan, d.rekomendasi, d.tantangan, JSON.stringify(d.manfaat), JSON.stringify(d.prioritas)),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, 'kirim', 'survei_tahunan', ?, ?)")
          .bind(akun.id, akun.peran, String(tahun), JSON.stringify({ ringkas: "jawab survei tahunan " + tahun })),
      ]);
      return { tahun };
    } catch (e) { throw terjemah(e); }
  });
}

// Agregat satu tahun untuk pengurus, admin, super. n < K: hanya { tahun, n: null, tersembunyi: true }. Distribusi per butir lewat tekanBaris.
export async function surveiAgregat(env, akun, tahun = tahunSurvei()) {
  gDaftar(akun, "survei_agregat", "baca");
  if (!Number.isInteger(tahun) || tahun < 2024 || tahun > 2100) throw salah("tahun tidak sah");
  return tanpaTabel(async () => {
    const [n, kep, rek, tan, man, pri] = await env.DB.batch([
      env.DB.prepare("SELECT COUNT(*) AS n FROM survei_tahunan WHERE tahun = ?").bind(tahun),
      env.DB.prepare("SELECT kepuasan AS k, COUNT(*) AS n FROM survei_tahunan WHERE tahun = ? GROUP BY kepuasan").bind(tahun),
      env.DB.prepare("SELECT CASE WHEN rekomendasi >= 9 THEN 'promotor' WHEN rekomendasi >= 7 THEN 'pasif' ELSE 'kritikus' END AS k, COUNT(*) AS n FROM survei_tahunan WHERE tahun = ? GROUP BY k").bind(tahun),
      env.DB.prepare("SELECT tantangan AS k, COUNT(*) AS n FROM survei_tahunan WHERE tahun = ? GROUP BY tantangan").bind(tahun),
      env.DB.prepare("SELECT j.value AS k, COUNT(*) AS n FROM survei_tahunan s, json_each(s.manfaat) j WHERE s.tahun = ? GROUP BY j.value").bind(tahun),
      env.DB.prepare("SELECT j.value AS k, COUNT(*) AS n FROM survei_tahunan s, json_each(s.prioritas) j WHERE s.tahun = ? GROUP BY j.value").bind(tahun),
    ]);
    const total = n.results[0].n;
    if (total < K_ANON_STAT) return { tahun, k: K_ANON_STAT, n: null, tersembunyi: true };
    // Sel lengkap (termasuk 0) dalam urutan tetap, lalu tekan; total distribusi multi-pilih bukan jumlah penjawab, jadi tidak dikeluarkan.
    const sebar = (rs, kunci, totalBoleh = true) => {
      const m = new Map(rs.results.map((x) => [String(x.k), x.n]));
      const h = tekanBaris(kunci.map((k) => ({ kunci: String(k), n: m.get(String(k)) ?? 0 })));
      return totalBoleh ? h : { sel: h.sel };
    };
    return {
      tahun, k: K_ANON_STAT, n: total, tersembunyi: false,
      kepuasan: sebar(kep, [1, 2, 3, 4, 5]),
      rekomendasi: sebar(rek, ["promotor", "pasif", "kritikus"]),
      tantangan: sebar(tan, SURVEI_TAHUNAN.tantangan),
      manfaat: sebar(man, SURVEI_TAHUNAN.manfaat, false),
      prioritas: sebar(pri, SURVEI_TAHUNAN.prioritas, false),
    };
  });
}
