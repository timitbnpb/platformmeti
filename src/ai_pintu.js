// ai_pintu.js: SATU pintu untuk env.AI.run (E-17: Llama di Workers AI). Plafon harian bersama, catatan pemakaian tanpa isi,
// dan galat apa pun = null supaya pemanggil turun ke jawaban kata kunci. Gagasan dari sistem-pabrik/src/log-ai.js.
import * as hak from "./hak.js";
import { sha } from "./util.js";

// Semua panggilan (teks dan embedding) per hari. ponytail: angka kalibrasi, naikkan bila kuota akun memadai.
export const PLAFON_AI = 1000;

/** o = { fitur, model, masukan, tanya?, periksa?(mentah) -> { nilai, sah, dibuang } }. Hasil: mentah (atau nilai dari periksa), null bila AI tak tersedia. */
export async function aiJalan(env, { fitur, model, masukan, tanya, periksa }) {
  if (typeof env.AI?.run !== "function") return null;
  try { if ((await hak.catatLaju(env, "ringkasan-ai:ai-semua", 86400)) > PLAFON_AI) return null; }
  catch (e) { console.error("ai plafon", e?.message); return null; }   // plafon tak terbaca = AI tidak dipanggil
  const mulai = Date.now();
  let mentah = null, ok = false, cek = {};
  try { mentah = await env.AI.run(model, masukan); ok = true; if (periksa) cek = periksa(mentah); }
  catch (e) { console.error("ai", fitur, e?.message); }
  try {
    const t = tanya == null ? null : String(tanya);
    await hak.aiCatat(env, { fitur, model, ms: Date.now() - mulai, ok, sidik: t == null ? null : (await sha(t.toLowerCase().replace(/\s+/g, " ").trim())).slice(0, 16), panjang: t?.length, sah: cek.sah, dibuang: cek.dibuang });
  } catch (e) { console.error("ai catat", e?.message); }
  return !ok ? null : periksa ? cek.nilai ?? null : mentah;
}

export function uraiJson(r) {
  const x = r?.response ?? r; if (x && typeof x === "object") return x;
  if (typeof x !== "string") return null;
  const a = x.indexOf("{"), b = x.lastIndexOf("}"); if (a < 0 || b < a) return null;
  try { return JSON.parse(x.slice(a, b + 1)); } catch { return null; }
}
