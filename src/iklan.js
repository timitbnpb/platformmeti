// iklan.js: iklan yang dikelola admin (0093, KEPUTUSAN-METI E-68). D1 hanya lewat hak.js; gambar di R2 (iklan/<32 hex>.<ext>).
// Akun masuk hanya menerima iklan aktif. Tautan keluar selalu lewat /api/iklan/:id/buka yang mengalihkan HANYA ke alamat https yang tersimpan (bukan dari permintaan).
// Tayang dan klik dihitung agregat per hari, tanpa identitas; perayap dan alat otomatis tidak dihitung. Angkanya hanya keluar di rute admin.
import * as hak from "./hak.js";
import { adaMetadata, tglSah, tipeGambar } from "./agenda.js";
import { manusia } from "./baca_artikel.js";
import { tglWIB } from "./lalin.js";
import { tautanSah } from "../public/inti/isian/spek.js";
import { acak, bacaBiner, bacaBody, cachePrivat, gagal, hapusCachePrivat, json, KATALOG, perlu, PRIVAT } from "./util.js";

const ADM = ["admin", "super"];
const MAKS_GAMBAR = 2 * 1024 * 1024, BATAS_HITUNG = 240; // tayang dan klik yang dihitung per jam per akun
const RE_ID = /^\d{1,12}$/;
const CT = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };
const KONTROL = /[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/;
const AMAN = { "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; sandbox" };
const salah = (medan) => json({ galat: KATALOG.masukan_salah[1], kode: "masukan_salah", medan }, 422, PRIVAT);
const hariIni = () => tglWIB(Date.now());
const kunciCache = (tgl) => "https://cache.internal/iklan/" + tgl;
const lajuLewat = async (env, akun, awalan, batas) => (await hak.catatLaju(env, "koreksi:" + awalan + akun.id, 3600)) > batas;

// Pemeriksa medan: nilai bersih atau undefined (tidak sah).
const teks = (min, maks) => (v) => { const s = typeof v === "string" ? v.trim() : ""; return s.length >= min && s.length <= maks && !KONTROL.test(s) ? s : undefined; };
const pilih = (opsi) => (v) => (opsi.includes(v) ? v : undefined);
const tanggal = (v) => (tglSah(v) ? v : undefined);
const MEDAN = { judul: teks(2, 120), pemasang: teks(2, 160), alt: teks(2, 200), tautan: (v) => { const u = tautanSah(v, 500); return u && !/\s/.test(u) ? u : undefined; },
  letak: pilih(hak.IKLAN_LETAK), mulai: tanggal, selesai: tanggal, status: pilih(hak.IKLAN_STATUS) };
const WAJIB_BARU = ["judul", "pemasang", "alt", "tautan", "letak", "mulai", "selesai"];

export const rute = {
  /* akun masuk: hanya iklan aktif, tanpa tautan tujuan dan tanpa angka */
  "GET /api/iklan": async (req, env, ctx, p) => {
    const akun = perlu(p), tgl = hariIni();
    return cachePrivat(ctx, kunciCache(tgl), 120, async () => ({ iklan: (await hak.iklanAktif(env, akun, tgl)).map((x) => ({ ...x, gambar: `/api/iklan/gambar/${x.id}`, buka: `/api/iklan/${x.id}/buka` })) }));
  },
  "GET /api/iklan/gambar/:id": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!RE_ID.test(p.params.id) || !env.BERKAS) return gagal("tidak_ditemukan");
    const kunci = await hak.iklanGambar(env, akun, Number(p.params.id), hariIni()), o = kunci && (await env.BERKAS.get(kunci));
    return o ? new Response(o.body, { headers: { ...AMAN, "cache-control": "private, max-age=300", "content-type": CT[kunci.split(".").pop()] } }) : gagal("tidak_ditemukan");
  },
  // Klik iklan: alihkan ke tautan yang tersimpan milik iklan aktif. Alamat tidak pernah diambil dari permintaan.
  "GET /api/iklan/:id/buka": async (req, env, ctx, p) => {
    const akun = perlu(p), tgl = hariIni();
    if (!RE_ID.test(p.params.id)) return gagal("tidak_ditemukan");
    const id = Number(p.params.id), ke = await hak.iklanTujuan(env, akun, id, tgl);
    if (!ke) return gagal("tidak_ditemukan");
    if (manusia(req) && !(await lajuLewat(env, akun, "ik", BATAS_HITUNG))) await hak.iklanHitung(env, akun, [id], "klik", tgl);
    return new Response(null, { status: 302, headers: { ...PRIVAT, location: ke, "referrer-policy": "no-referrer" } });
  },
  // { id: [..] }: iklan yang benar-benar terlihat di layar pembaca. Balasan selalu sama, tidak membocorkan mana yang dihitung.
  "POST /api/iklan/tayang": async (req, env, ctx, p) => {
    const akun = perlu(p), b = await bacaBody(req, 512);
    const ids = Array.isArray(b.id) ? [...new Set(b.id)] : null;
    if (!ids || !ids.length || ids.length > 10 || ids.some((x) => !Number.isInteger(x) || x < 1 || x > 999999999999)) return salah(["id"]);
    if (manusia(req) && !(await lajuLewat(env, akun, "it", BATAS_HITUNG))) await hak.iklanHitung(env, akun, ids, "tayang", hariIni());
    return json({ ok: true }, 200, PRIVAT);
  },

  /* admin */
  "GET /api/admin/iklan": async (req, env, ctx, p) => json({ iklan: await hak.iklanAdmin(env, perlu(p, ADM)), hari: hariIni() }, 200, PRIVAT),
  // Medan yang tidak dikirim tidak berubah; :id = baru menambah (selalu draf sampai gambarnya terpasang).
  "PUT /api/admin/iklan/:id": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), baru = p.params.id === "baru";
    if (!baru && !RE_ID.test(p.params.id)) return gagal("tidak_ditemukan");
    if (await lajuLewat(env, akun, "ia", BATAS_HITUNG)) return gagal("laju_terlampaui");
    const b = await bacaBody(req, 8192), d = {}, medan = Object.keys(b).filter((k) => !Object.hasOwn(MEDAN, k)).map((k) => k.slice(0, 40));
    for (const [k, f] of Object.entries(MEDAN)) {
      if (!(k in b) && !(baru && WAJIB_BARU.includes(k))) continue;
      if ((d[k] = f(b[k])) === undefined) medan.push(k);
    }
    if (d.mulai && d.selesai && d.selesai < d.mulai) medan.push("selesai");
    if (baru && d.status === "tayang") medan.push("status"); // belum bergambar
    if (medan.length || !Object.keys(d).length) return salah(medan);
    const r = await hak.iklanSimpan(env, akun, baru ? null : Number(p.params.id), d);
    if (!r) return gagal("tidak_ditemukan");
    await hapusCachePrivat(kunciCache(hariIni()));
    return json(r, baru ? 201 : 200, PRIVAT);
  },
  // Badan mentah: JPEG, PNG, atau WebP paling besar 2 MB, tanpa metadata. Gambar lama digantikan.
  "POST /api/admin/iklan/:id/gambar": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    if (!RE_ID.test(p.params.id)) return gagal("tidak_ditemukan");
    if (!env.BERKAS) return gagal("layanan");
    if (await lajuLewat(env, akun, "ia", BATAS_HITUNG)) return gagal("laju_terlampaui");
    const badan = await bacaBiner(req, MAKS_GAMBAR), tipe = tipeGambar(badan)?.[1];
    if (!tipe) return gagal("masukan_salah", 415);
    if (adaMetadata(badan, tipe)) return gagal("masukan_salah"); // EXIF atau GPS tidak boleh tersimpan
    const kunci = `iklan/${acak(16)}.${tipe}`;
    await env.BERKAS.put(kunci, badan, { httpMetadata: { contentType: CT[tipe] } });
    let r;
    try { r = await hak.iklanGambarPasang(env, akun, Number(p.params.id), kunci); }
    catch (e) { await env.BERKAS.delete(kunci).catch(() => {}); throw e; }
    if (!r) { await env.BERKAS.delete(kunci).catch(() => {}); return gagal("tidak_ditemukan"); }
    if (r.lama) await env.BERKAS.delete(r.lama).catch(() => {});
    await hapusCachePrivat(kunciCache(hariIni()));
    return json({ ok: true }, 201, PRIVAT);
  },
};
