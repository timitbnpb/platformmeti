// isian.js: isian data berskema (0092, docs/perencanaan/SISTEM-ISIAN.md). Akun masuk mengusulkan, admin memutus. Skema dan pemeriksaan isi di public/inti/isian/spek.js. D1 hanya lewat hak.js.
import * as hak from "./hak.js";
import { adaMetadata, tipeGambar } from "./agenda.js";
import { bacaGabung, lupaVersi } from "./isian_saji.js";
import { adaPribadi, bedaIsian, periksaIsian, SPEK, tautanSah, uraiIsian } from "../public/inti/isian/spek.js";
import { acak, bacaBiner, bacaBody, Galat, gagal, json, perlu, PRIVAT } from "./util.js";

const ADM = ["admin", "super"];
const MAKS_BERKAS = 5 * 1024 * 1024, MAKS_MASSAL = 200;
const RE_ID = /^\d{1,12}$/, RE_KUNCI = /^[0-9a-f]{32}\.(jpg|png|webp)$/;
const CT = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };
const KONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;
const lajuLewat = async (env, akun) => (await hak.catatLaju(env, "koreksi:is" + akun.id, 3600)) > (ADM.includes(akun.peran) ? 600 : 60);
// rinci: [{ medan, kode, baris? }]; layar menampilkannya per medan
const salah = (rinci) => json({ galat: "Isian belum sah.", kode: "isian_salah", rinci }, 422, PRIVAT);
const PENUH = (n) => json({ galat: `Batas ${n} sudah tercapai.`, kode: "is_penuh" }, 409, PRIVAT);
const teksBebas = (v, min, maks) => {
  const s = typeof v === "string" ? v.replace(/\r\n?/g, "\n").trim() : v == null ? "" : null;
  return s === null || s.length < min || s.length > maks || KONTROL.test(s) || adaPribadi(s) ? undefined : s || null;
};

/** Nilai yang sekarang tampil untuk satu entri; berkas data dibaca sekali per permintaan. null = entri tidak ada. */
function pembaca(env, req) {
  const janji = new Map();
  return async (kode, id) => {
    const s = SPEK.get(kode), nama = [s.berkas, ...(s.ikut || []).map((b) => b.berkas)];
    const isi = await Promise.all(nama.map((n) => { if (!janji.has(n)) janji.set(n, bacaGabung(env, req, n)); return janji.get(n); }));
    if (!isi[0]) throw new Galat("layanan");
    return uraiIsian(kode, id, Object.fromEntries(nama.map((n, i) => [n, isi[i]])));
  };
}
/** Satu usulan dari klien menjadi { d } siap simpan atau { rinci }. Pembetulan hanya menyimpan medan yang berbeda dari nilai yang tampil. */
async function periksa(b, baca, admin) {
  if (!b || typeof b !== "object" || Array.isArray(b)) return { rinci: [{ medan: "", kode: "jenis" }] };
  const cara = b.cara ?? "baru", { isi, galat } = periksaIsian(b.jenis, b.isi, cara), rinci = [...galat];
  if (!["baru", "ubah"].includes(cara)) rinci.push({ medan: "cara", kode: "opsi" });
  const sumber_url = tautanSah(b.sumber_url), catatan = teksBebas(b.catatan, 0, 1000);
  if (!sumber_url) rinci.push({ medan: "sumber_url", kode: b.sumber_url ? "tautan" : "wajib" });
  if (catatan === undefined) rinci.push({ medan: "catatan", kode: "pribadi" });
  if (b.bukti != null && !(admin && hak.ISIAN_BUKTI.includes(b.bukti))) rinci.push({ medan: "bukti", kode: "opsi" });
  const sasaran = cara === "ubah" ? b.sasaran : null;
  if (cara === "ubah" ? typeof sasaran !== "string" || !sasaran || sasaran.length > 120 : b.sasaran) rinci.push({ medan: "sasaran", kode: cara === "ubah" ? "wajib" : "asing" });
  if (rinci.length) return { rinci };
  const d = { jenis: b.jenis, cara, sasaran, isi, sumber_url, catatan, bukti: b.bukti ?? "klaim" };
  if (cara === "baru") return { d };
  const lama = await baca(b.jenis, sasaran);
  if (!lama) return { rinci: [{ medan: "sasaran", kode: "tidak_ada" }] };
  d.isi = bedaIsian(lama, isi);
  return Object.keys(d.isi).length ? { d } : { rinci: [{ medan: "", kode: "sama" }] };
}
const kunciSaja = (b, boleh) => { if (Object.keys(b).some((k) => !boleh.includes(k))) throw new Galat("masukan_salah"); };

export const rute = {
  "GET /api/isian/saya": async (req, env, ctx, p) => json({ baris: await hak.isianSaya(env, perlu(p)) }, 200, PRIVAT),

  // Alamat gambar di data yang tampil. Alamat acak dan isi tidak pernah berubah; dibaca sebagai gambar saja.
  "GET /api/isian/berkas/:kunci": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!RE_KUNCI.test(p.params.kunci) || !env.BERKAS) return gagal("tidak_ditemukan");
    const r = await hak.isianBerkasBaca(env, akun, "isian/" + p.params.kunci), o = r && (await env.BERKAS.get(r.kunci));
    if (!o) return gagal("tidak_ditemukan");
    return new Response(o.body, { headers: { ...PRIVAT, ...(r.terbit && { "cache-control": "private, max-age=3600" }), "content-type": CT[r.tipe], "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; sandbox" } });
  },

  // { jenis, cara, sasaran?, isi, sumber_url, catatan? }; admin juga terbit: true dan bukti
  "POST /api/isian": async (req, env, ctx, p) => {
    const akun = perlu(p), admin = ADM.includes(akun.peran);
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const b = await bacaBody(req);
    kunciSaja(b, ["jenis", "cara", "sasaran", "isi", "sumber_url", "catatan", "terbit", "bukti"]);
    if (b.terbit && !admin) return gagal("dilarang");
    const { d, rinci } = await periksa(b, pembaca(env, req), admin);
    if (rinci) return salah(rinci);
    const r = await hak.isianBuat(env, akun, [d], { terbit: b.terbit === true });
    if (r.penuh) return PENUH("30 usulan menunggu");
    if (b.terbit) lupaVersi(env);
    return json({ id: r.id, status: b.terbit ? "terbit" : "menunggu" }, 201, PRIVAT);
  },

  // { jenis, baris: [{ cara?, sasaran?, isi, sumber_url, catatan?, bukti? }], terbit? }: semua sah atau tidak ada yang tersimpan
  "POST /api/isian/massal": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const b = await bacaBody(req, 1024 * 1024);
    kunciSaja(b, ["jenis", "baris", "terbit"]);
    if (!Array.isArray(b.baris) || !b.baris.length || b.baris.length > MAKS_MASSAL) return gagal("masukan_salah");
    const baca = pembaca(env, req), daftar = [], rinci = [];
    for (const [i, x] of b.baris.entries()) {
      const r = await periksa({ ...x, jenis: b.jenis }, baca, true);
      if (r.rinci) rinci.push(...r.rinci.map((g) => ({ baris: i + 1, ...g }))); else daftar.push(r.d);
    }
    if (rinci.length) return salah(rinci.slice(0, 1000));
    const r = await hak.isianBuat(env, akun, daftar, { terbit: b.terbit === true });
    if (b.terbit) lupaVersi(env);
    return json({ jumlah: r.jumlah, status: b.terbit ? "terbit" : "menunggu" }, 201, PRIVAT);
  },

  // Badan = bita gambar (JPEG, PNG, WebP) paling besar 5 MB, hanya selagi menunggu
  "POST /api/isian/:id/berkas": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!RE_ID.test(p.params.id)) return gagal("tidak_ditemukan");
    if (!env.BERKAS) return gagal("layanan");
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const id = Number(p.params.id), milik = await hak.isianSatu(env, akun, id);
    if (!milik) return gagal("tidak_ditemukan");
    if (milik.status !== "menunggu") return gagal("konflik");
    if (milik.berkas.length >= hak.ISIAN_MAKS_BERKAS) return PENUH("4 berkas");
    const badan = await bacaBiner(req, MAKS_BERKAS), tipe = tipeGambar(badan)?.[1];
    if (!tipe) return gagal("masukan_salah", 415);
    if (adaMetadata(badan, tipe)) return gagal("masukan_salah"); // EXIF atau GPS tidak boleh tersimpan
    const kunci = `isian/${acak(16)}.${tipe}`;
    await env.BERKAS.put(kunci, badan, { httpMetadata: { contentType: CT[tipe] } });
    let r;
    try { r = await hak.isianBerkasTambah(env, akun, id, { kunci, tipe, ukuran: badan.length, lebar: null, tinggi: null }); } // ponytail: ukuran piksel belum dibaca; isi bila layar perlu memesan tempat gambar
    catch (e) { await env.BERKAS.delete(kunci).catch(() => {}); throw e; }
    if (!r.revisi) { await env.BERKAS.delete(kunci).catch(() => {}); return r?.penuh ? PENUH("4 berkas") : gagal("konflik"); }
    return json({ url: hak.urlBerkas(kunci), revisi: r.revisi }, 201, PRIVAT);
  },

  "POST /api/isian/:id/tarik": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!RE_ID.test(p.params.id)) return gagal("tidak_ditemukan");
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    return (await hak.isianTarik(env, akun, Number(p.params.id))) ? json({ ok: true }, 200, PRIVAT) : gagal("tidak_ditemukan");
  },

  "GET /api/admin/isian": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), s = new URL(req.url).searchParams, jenis = s.get("jenis") || "";
    if (jenis && !SPEK.has(jenis)) return gagal("masukan_salah");
    return json(await hak.isianAntrean(env, akun, { status: s.get("status") || "menunggu", jenis, hal: Math.min(10000, Math.max(1, parseInt(s.get("hal"), 10) || 1)) }), 200, PRIVAT);
  },

  // { aksi: "terbit", revisi, isi?, bukti? } | { aksi: "tolak" | "tarik", alasan }
  "POST /api/admin/isian/:id": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    if (!RE_ID.test(p.params.id)) return gagal("tidak_ditemukan");
    const b = await bacaBody(req), id = Number(p.params.id);
    kunciSaja(b, ["aksi", "alasan", "isi", "bukti", "revisi"]);
    if (!["terbit", "tolak", "tarik"].includes(b.aksi)) return gagal("masukan_salah");
    const lama = await hak.isianSatu(env, akun, id);
    if (!lama) return gagal("tidak_ditemukan");
    const d = { aksi: b.aksi };
    if (b.aksi === "terbit") {
      // Wajib revisi yang dilihat admin: gambar yang masuk sesudah ditinjau tidak boleh ikut terbit.
      if (!Number.isInteger(b.revisi)) return salah([{ medan: "revisi", kode: "wajib" }]);
      if (lama.status === "menunggu" && b.revisi !== lama.revisi) return json({ galat: "Usulan ini berubah sejak ditinjau. Muat ulang lalu tinjau lagi.", kode: "usulan_berubah" }, 409, PRIVAT);
      d.revisi = b.revisi;
      if (b.isi != null) {
        const r = await periksa({ ...lama, sasaran: lama.sasaran ?? undefined, isi: b.isi, bukti: b.bukti }, pembaca(env, req), true);
        if (r.rinci) return salah(r.rinci);
        d.isi = r.d.isi;
      }
      if (b.bukti != null && !hak.ISIAN_BUKTI.includes(b.bukti)) return salah([{ medan: "bukti", kode: "opsi" }]);
      d.bukti = b.bukti ?? null;
    } else {
      d.alasan = teksBebas(b.alasan, 5, 500);
      if (!d.alasan) return salah([{ medan: "alasan", kode: b.alasan ? "pendek" : "wajib" }]);
    }
    if (!(await hak.isianPutus(env, akun, id, d))) return gagal("konflik");
    lupaVersi(env);
    return json({ ok: true }, 200, PRIVAT);
  },
};
