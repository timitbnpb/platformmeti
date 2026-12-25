// jejak.js: pembentuk isi jejak (murni, tanpa D1) + rute baca jejak untuk Admin (JM-B07).
// Penulisan jejak terjadi di hak.js, dalam batch yang SAMA dengan tulisan datanya (DT 3.2, 5.4).
// Aturan isi: (a) kolom rahasia tak pernah masuk dari/ke; (b) entitas berjenis orang hanya nama kolom.
import { boleh, Galat, jejakDaftar } from "./hak.js";
import { json, gagal } from "./util.js";

export { susunJejak } from "./hak.js";

const RE_TABEL = /^[a-z_]{1,40}$/;
const AKSI_JEJAK = ["masuk", "masuk-gagal", "keluar", "tambah", "ubah", "hapus", "hapus-permanen", "aktivasi", "ganti-sandi", "gabung", "tinjau", "kirim", "cabut", "impor"];

export const rute = {
  // GET /api/admin/jejak?tabel&baris&orang&aksi&dari&sampai&cari&hal   (ADM)
  "GET /api/admin/jejak": async (req, env, ctx, p) => {
    const akun = p?.akun;
    if (!akun) return gagal("belum_masuk", 401);
    if (!boleh(akun.peran, "baca", "jejak", undefined, akun).ok) return gagal("dilarang", 403);
    const q = new URL(req.url).searchParams;
    const tabel = q.get("jenis") || q.get("tabel"), baris = q.get("baris");
    if (tabel && !RE_TABEL.test(tabel)) return gagal("masukan_salah", 422);
    if (baris && baris.length > 80) return gagal("masukan_salah", 422);
    const [orang, aksi, dari, sampai, cari] = ["orang", "aksi", "dari", "sampai", "cari"].map((k) => q.get(k)?.trim() || undefined);
    if ((aksi && !AKSI_JEJAK.includes(aksi)) || (orang?.length > 80) || (cari?.length > 80)) return gagal("masukan_salah", 422);
    try {
      const r = await jejakDaftar(env, akun, { tabel, baris, orang, aksi, dari, sampai, cari, hal: q.get("hal") ?? 1 });
      return json({ ...r, jejak: r.baris }, 200, { "cache-control": "private, no-store", vary: "Cookie" });
    } catch (e) {
      if (e instanceof Galat) return gagal(e.kode, e.status);
      throw e;
    }
  },
};
