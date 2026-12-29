// hak/ai.js: tulis ai_log (migrations/0057). Tabel belum ada = diam (null), fitur AI tetap jalan.
import { gerbangAdm, tanpaTabel } from "./inti.js";

export const aiCatat = (env, x) => tanpaTabel(() => env.DB.batch([
  env.DB.prepare("INSERT INTO ai_log (fitur, model, ms, ok, sidik, panjang, sah, dibuang) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(x.fitur, x.model, x.ms, x.ok ? 1 : 0, x.sidik ?? null, x.panjang ?? null, x.sah ?? null, x.dibuang ?? null),
  env.DB.prepare("DELETE FROM ai_log WHERE waktu < unixepoch() - 7776000"),
]), true);

// Nilai jawaban Tanya (migrations/0059). Tabel belum ada = false, situs tetap jalan.
export const aiNilaiCatat = async (env, x) => !!(await tanpaTabel(() => env.DB.batch([
  env.DB.prepare("INSERT INTO ai_nilai (sidik, naik, alasan, mode, alat, jalur) VALUES (?, ?, ?, ?, ?, ?)").bind(x.sidik, x.naik ? 1 : 0, x.alasan, x.mode, x.alat, x.jalur),
  env.DB.prepare("DELETE FROM ai_nilai WHERE waktu < unixepoch() - 31536000"),
]), true));

// Ringkasan 30 hari untuk tab Statistik (REKOMENDASI-150 100): jempol turun per alasan dan halaman, galat model. Tanpa pertanyaan atau akun.
export async function aiRingkas(env, akun) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const turun = (kolom) => env.DB.prepare(`SELECT ${kolom} AS kunci, COUNT(*) AS jumlah FROM ai_nilai WHERE naik = 0 AND waktu >= unixepoch() - 2592000 GROUP BY 1 ORDER BY jumlah DESC, kunci LIMIT 10`);
    const [alasan, halaman, galat] = await env.DB.batch([turun("alasan"), turun("COALESCE(jalur, '-')"),
      env.DB.prepare("SELECT fitur, model, COUNT(*) AS panggil, SUM(ok = 0) AS galat FROM ai_log WHERE waktu >= unixepoch() - 2592000 GROUP BY fitur, model HAVING SUM(ok = 0) > 0 ORDER BY galat DESC, fitur LIMIT 10")]);
    return { alasan: alasan.results, halaman: halaman.results, galat: galat.results };
  }, true);
}
