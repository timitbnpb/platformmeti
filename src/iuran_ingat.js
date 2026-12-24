// iuran_ingat.js: KTA yang habis dalam 60, 30, 7 hari atau sudah lewat. Surel tidak dikirim dari sini; admin mencetak surat tagihan.
import * as hak from "./hak.js";
import { tarifTahunan } from "./iuran.js";
import { json, perlu, PRIVAT } from "./util.js";

const ADM = ["admin", "super"];
const NONAKTIF = () => json({ galat: "Fitur belum aktif.", kode: "fitur_belum_aktif" }, 503, PRIVAT);
export const tahapIuran = (hari) => (hari < 0 ? "lewat" : hari <= 7 ? "h7" : hari <= 30 ? "h30" : "h60");
// Nomor tagihan tetap per KTA dan tahun jatuh tempo.
export const nomorTagihan = (r) => `TGH-${r.berlaku_sampai.slice(0, 4)}-${String(r.kta_id).padStart(6, "0")}`;

export const rute = {
  "GET /api/iuran-ingat/saya": async (req, env, ctx, p) => {
    const r = await hak.iuranIngatSaya(env, perlu(p));
    if (r === null) return NONAKTIF();
    return json({ ingat: r ? { tahap: tahapIuran(r.hari), hari: r.hari, berlaku_sampai: r.berlaku_sampai, nomor_kta: r.nomor_kta } : null }, 200, PRIVAT);
  },
  "GET /api/admin/iuran-ingat": async (req, env, ctx, p) => {
    const r = await hak.iuranIngatDaftar(env, perlu(p, ADM));
    if (!r) return NONAKTIF();
    const tarif = await tarifTahunan(env, req);
    return json({ baris: r.map((x) => ({ ...x, tahap: tahapIuran(x.hari), tagihan: nomorTagihan(x), tarif: tarif[hak.JENIS_IURAN[x.jenis]] ?? null })) }, 200, PRIVAT);
  },
};
