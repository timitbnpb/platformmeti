// sikap.js (G45-703, fitur 85, migrasi 0047): sikap resmi METI per isu. Admin atau super memasukkan (draf), pengurus atau super yang BUKAN pembuat menyetujui dan mencabut (dua kunci, trigger 0047).
// Sikap hanya berpijak pada naskah yang sudah disahkan (Portal otorisasi); respons hanya ringkasan, tanpa berkas. Baca: semua yang masuk, hanya yang naskahnya masih sah.
import * as hak from "./hak.js";
import { teks } from "./portal.js";
import { bacaBody, gagal, json, perlu, PRIVAT } from "./util.js";

const ADM = ["admin", "super"], PENGESAH = ["pengurus", "super"];
const RE_REF = /^sk-\d{1,20}$/, RE_ISU = /^[a-z0-9_-]{1,60}$/;
const salah = () => gagal("masukan_salah", 422);
const hanyaKunci = (b, kunci) => Object.keys(b).every((k) => kunci.includes(k));
const KUNCI = ["isu", "judul", "pernyataan", "naskah_ref", "regulasi_ref", "konsultasi_id", "berlaku_dari", "tinjau_ulang", "menggantikan_ref"];

// Isu harus salah satu id di isu.json (91 butir) atau "lainnya". Potret tak terbaca = pemeriksaan dilewati (jangan memblokir admin karena aset).
async function isuSah(env, req, isu) {
  if (isu === "lainnya") return true;
  try {
    const r = await env.ASSETS.fetch(new Request(new URL("/data/isu.json", req.url)));
    if (!r.ok) return true;
    return (await r.text()).includes(`"id":"${isu}"`);
  } catch { return true; }
}

// Murni (diekspor untuk uji): badan -> nilai bersih atau galat 422. Judul dan pernyataan lewat teks() portal (menolak surel, telepon, kata kunci data pribadi).
export function periksaSikap(b) {
  if (!hanyaKunci(b, [...KUNCI, "ref"])) throw Object.assign(new Error("kunci"), { galat422: true });
  const d = {
    isu: b.isu, judul: teks(b.judul, 200, { wajib: true }), pernyataan: teks(b.pernyataan, 600, { baris: true, wajib: true }), naskah_ref: b.naskah_ref,
    regulasi_ref: b.regulasi_ref ?? null, konsultasi_id: b.konsultasi_id ?? null, berlaku_dari: b.berlaku_dari, tinjau_ulang: b.tinjau_ulang ?? null, menggantikan_ref: b.menggantikan_ref ?? null,
  };
  if (typeof d.isu !== "string" || !RE_ISU.test(d.isu) || d.judul.length < 5 || d.pernyataan.length < 20) throw Object.assign(new Error("isi"), { galat422: true });
  return d;
}
const bersih = (b) => { try { return periksaSikap(b); } catch (e) { if (e.galat422 || e.status === 422) return null; throw e; } };

export const rute = {
  // Daftar: ?isu=<id>&riwayat=1 (memuat dicabut); staf juga ?status=draf|berlaku|diganti|dicabut|semua.
  "GET /api/sikap": async (req, env, ctx, p) => {
    const akun = perlu(p);
    const q = new URL(req.url).searchParams;
    const baris = await hak.sikapDaftar(env, akun, { isu: q.get("isu") || null, status: q.get("status") || null, riwayat: q.get("riwayat") === "1" });
    return json({ baris }, 200, PRIVAT);
  },

  "GET /api/sikap/:ref": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!RE_REF.test(p.params.ref)) return gagal("tidak_ditemukan");
    const s = await hak.sikapBaca(env, akun, p.params.ref, { riwayat: new URL(req.url).searchParams.get("riwayat") === "1" });
    return s ? json(s, 200, PRIVAT) : gagal("tidak_ditemukan");
  },

  // Admin memasukkan sikap (draf) dari naskah yang sudah disahkan.
  "POST /api/admin/sikap": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    const d = bersih(await bacaBody(req, 4096));
    if (!d || !(await isuSah(env, req, d.isu))) return salah();
    const r = await hak.sikapSimpan(env, akun, d);
    return json({ ok: true, ref: r.ref }, 201, PRIVAT);
  },

  // Ubah draf: badan memuat `ref` dan seluruh isian. Yang bukan draf: 409.
  "PATCH /api/admin/sikap": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    const b = await bacaBody(req, 4096);
    if (typeof b.ref !== "string" || !RE_REF.test(b.ref)) return salah();
    const d = bersih(b);
    if (!d || !(await isuSah(env, req, d.isu))) return salah();
    const r = await hak.sikapSimpan(env, akun, d, b.ref);
    return r ? json({ ok: true, ref: r.ref }, 200, PRIVAT) : gagal("konflik");
  },

  // setujui (draf -> berlaku) dan cabut (berlaku -> dicabut, {alasan}): pengurus atau super yang bukan pembuat.
  "POST /api/admin/sikap/:ref/:aksi": async (req, env, ctx, p) => {
    const akun = perlu(p, PENGESAH);
    if (!RE_REF.test(p.params.ref) || !["setujui", "cabut"].includes(p.params.aksi)) return salah();
    const b = await bacaBody(req, 1024);
    if (!hanyaKunci(b, ["alasan", "diubah"])) return salah();
    // setujui wajib membawa stempel `diubah` yang dilihat pengesah (null = draf belum pernah disunting); draf yang disunting sesudahnya ditolak 409
    if (p.params.aksi === "setujui" && !("diubah" in b)) return salah();
    const r = p.params.aksi === "setujui" ? await hak.sikapSetujui(env, akun, p.params.ref, b.diubah) : await hak.sikapCabut(env, akun, p.params.ref, b.alasan);
    return r.ubah ? json({ ok: true }, 200, PRIVAT) : gagal("konflik");
  },
};
