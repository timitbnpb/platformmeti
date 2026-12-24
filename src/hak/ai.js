// hak/ai.js: tulis ai_log (migrations/0057). Tabel belum ada = diam (null), fitur AI tetap jalan.
import { tanpaTabel } from "./inti.js";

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
