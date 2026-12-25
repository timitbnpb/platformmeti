// tulisan.js: rute media tulisan (MEDIA-TULISAN.md). Semua wajib masuk (D19). Validasi bentuk di sini, hak di src/hak/tulisan.js, alur di trigger 0076.
import * as hak from "./hak.js";
import { NAMA_PROV } from "./meti_wilayah.js";
import { acak, bacaBody, Galat, gagal, json, NAMA_TEKNOLOGI, perlu, PRIVAT } from "./util.js";
import { bersihIsi, menitBaca, RUBRIK, RUBRIK_WAJIB_SUMBER, tautanSah, teksPolos, teksSah } from "../public/tulisan_isi.js";

const RE_ID = /^\d{1,12}$/, RE_SLUG = /^[a-z0-9-]{3,100}$/;
const KUNCI = ["judul", "ringkasan", "rubrik", "isi", "topik", "prov", "kepentingan", "bantuan_ai", "sumber"];
const salah = () => gagal("masukan_salah", 422);
const hanyaKunci = (b, kunci) => Object.keys(b).every((k) => kunci.includes(k));
const tidakAda = () => gagal("tidak_ditemukan");

function periksaSumber(s) {
  if (!s || typeof s !== "object" || !hanyaKunci(s, ["judul", "penerbit", "url", "tanggal"])) return null;
  const o = { judul: teksSah(s.judul, 3, 200), penerbit: teksSah(s.penerbit, 2, 120), url: tautanSah(s.url) && s.url.startsWith("https://") ? s.url : null, tanggal: null };
  if (/^\d{4}-\d{2}-\d{2}$/.test(s.tanggal) && new Date(s.tanggal + "T00:00:00Z").toJSON()?.startsWith(s.tanggal)) o.tanggal = s.tanggal;
  return Object.values(o).includes(null) ? null : o;
}

// Badan simpan (buat, ubah, sunting) = seluruh isian; null = tidak sah.
export function periksaTulisan(b) {
  if (!hanyaKunci(b, KUNCI) || !RUBRIK.includes(b.rubrik) || typeof b.bantuan_ai !== "boolean") return null;
  const kosong = (v) => v === undefined || v === null || v === "";
  const sumber = Array.isArray(b.sumber) && b.sumber.length <= 30 ? b.sumber.map(periksaSumber) : null;
  const d = {
    judul: teksSah(b.judul, 10, 140), ringkasan: teksSah(b.ringkasan, 40, 300), rubrik: b.rubrik, isi: bersihIsi(b.isi), bantuan_ai: b.bantuan_ai,
    topik: kosong(b.topik) ? null : Object.hasOwn(NAMA_TEKNOLOGI, b.topik) ? b.topik : false,
    prov: kosong(b.prov) ? null : NAMA_PROV.has(b.prov) ? b.prov : false,
    kepentingan: kosong(b.kepentingan) ? null : teksSah(b.kepentingan, 3, 600, true) ?? false,
    sumber,
  };
  if (!d.judul || !d.ringkasan || !d.isi || !sumber || sumber.includes(null) || [d.topik, d.prov, d.kepentingan].includes(false)) return null;
  return new TextEncoder().encode(JSON.stringify(d.isi)).length > 61440 ? null : d;
}

// Syarat kirim di luar bentuk: kepentingan terisi; kabar, analisis, penjelasan (dan opini yang memuat angka) bersumber.
function periksaKirim(t, nSumber) {
  if (!t.kepentingan) throw new Galat("masukan_salah", 422);
  const butuh = RUBRIK_WAJIB_SUMBER.includes(t.rubrik) || (t.rubrik === "opini" && /\d/.test(teksPolos(JSON.parse(t.isi))));
  if (butuh && !nSumber) throw new Galat("sumber_wajib");
}

const slugDari = (judul) => (judul.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 80).replace(/^-+|-+$/g, "") || "tulisan") + "-" + acak(4);
// kartu tanpa isi penuh: waktu baca dan gambar utama (blok gambar pertama)
const kartu = ({ isi, ...b }) => { const i = JSON.parse(isi); return { ...b, menit: menitBaca(i), gambar: i.find((x) => x.t === "gambar") ?? null }; };
const utuh = (r) => ({ ...r, tulisan: { ...r.tulisan, isi: JSON.parse(r.tulisan.isi) }, versi: r.versi.map((v) => ({ ...v, isi: JSON.parse(v.isi), sumber: JSON.parse(v.sumber) })) });

async function buka(env, p, redaksi) {
  const akun = perlu(p, redaksi ? hak.TULISAN_STAF : undefined);
  if (!RE_ID.test(p.params.id)) return tidakAda();
  const r = await hak.tulisanBuka(env, akun, Number(p.params.id), redaksi);
  return r.ada ? json(utuh(r), 200, PRIVAT) : tidakAda();
}
async function ubah(req, env, p, redaksi) {
  const akun = perlu(p, redaksi ? hak.TULISAN_STAF : undefined);
  if (!RE_ID.test(p.params.id)) return tidakAda();
  const { revisi, ...b } = await bacaBody(req, 98304); // revisi yang dibaca klien; basi = 409
  const d = periksaTulisan(b);
  if (!d || !Number.isInteger(revisi) || revisi < 0) return salah();
  const r = await hak.tulisanSimpan(env, akun, Number(p.params.id), d, revisi, redaksi);
  return r.ada ? json({ ok: true, revisi: r.revisi }, 200, PRIVAT) : tidakAda();
}

export const rute = {
  // ?rubrik=&topik=&prov=&penulis=&q=&halaman=
  "GET /api/tulisan": async (req, env, ctx, p) => {
    const akun = perlu(p);
    const q = new URL(req.url).searchParams, ambil = (k) => q.get(k) || null;
    const rubrik = ambil("rubrik"), topik = ambil("topik"), prov = ambil("prov"), penulis = ambil("penulis"), cari = ambil("q")?.trim() || null, halaman = ambil("halaman") ?? "1";
    if ((rubrik && !RUBRIK.includes(rubrik)) || (topik && !Object.hasOwn(NAMA_TEKNOLOGI, topik)) || (prov && !NAMA_PROV.has(prov)) || (penulis && !RE_ID.test(penulis)) || !/^[1-9]\d{0,3}$/.test(halaman) || (cari && !teksSah(cari, 2, 80))) return salah();
    const r = await hak.tulisanTerbit(env, akun, { rubrik, topik, prov, penulis: penulis && Number(penulis), q: cari, halaman: Number(halaman) });
    return json({ ...r, baris: r.baris.map(kartu), kelompok: r.kelompok.map(kartu) }, 200, PRIVAT);
  },

  "GET /api/tulisan/:slug": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!RE_SLUG.test(p.params.slug)) return tidakAda();
    const r = await hak.tulisanBacaTerbit(env, akun, p.params.slug);
    if (!r.ada) return tidakAda();
    const isi = JSON.parse(r.tulisan.isi);
    return json({ tulisan: { ...r.tulisan, isi, menit: menitBaca(isi) }, sumber: r.sumber, koreksi: r.koreksi, terkait: r.terkait.map(kartu) }, 200, PRIVAT);
  },

  "GET /api/tulisan-saya": async (req, env, ctx, p) => json({ baris: await hak.tulisanSaya(env, perlu(p)) }, 200, PRIVAT),

  "POST /api/tulisan-saya": async (req, env, ctx, p) => {
    const akun = perlu(p);
    const d = periksaTulisan(await bacaBody(req, 98304));
    if (!d) return salah();
    return json({ ok: true, ...(await hak.tulisanBuat(env, akun, d, slugDari(d.judul))) }, 201, PRIVAT);
  },

  "GET /api/tulisan-saya/:id": async (req, env, ctx, p) => buka(env, p, false),
  "PATCH /api/tulisan-saya/:id": async (req, env, ctx, p) => ubah(req, env, p, false),

  "POST /api/tulisan-saya/:id/kirim": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!RE_ID.test(p.params.id)) return tidakAda();
    await bacaBody(req, 64);
    const r = await hak.tulisanKirim(env, akun, Number(p.params.id), periksaKirim);
    return r.ada ? json({ ok: true, versi: r.versi }, 200, PRIVAT) : tidakAda();
  },

  // ?status=dikirim (bawaan) | perbaikan | terbit | ditolak | ditarik
  "GET /api/redaksi/tulisan": async (req, env, ctx, p) => {
    const akun = perlu(p, hak.TULISAN_STAF);
    return json({ baris: await hak.tulisanAntrean(env, akun, new URL(req.url).searchParams.get("status") ?? "dikirim") }, 200, PRIVAT);
  },

  "GET /api/redaksi/tulisan/:id": async (req, env, ctx, p) => buka(env, p, true),
  "PATCH /api/redaksi/tulisan/:id": async (req, env, ctx, p) => ubah(req, env, p, true),

  // { aksi: terbit|perbaikan|tolak|tarik, versi, alasan } (alasan wajib selain terbit)
  "POST /api/redaksi/tulisan/:id/putus": async (req, env, ctx, p) => {
    const akun = perlu(p, hak.TULISAN_STAF);
    if (!RE_ID.test(p.params.id)) return tidakAda();
    const b = await bacaBody(req, 4096);
    const alasan = b.aksi === "terbit" ? null : teksSah(b.alasan, 5, 1000, true);
    if (!hanyaKunci(b, ["aksi", "versi", "alasan"]) || !["terbit", "perbaikan", "tolak", "tarik"].includes(b.aksi) || !Number.isInteger(b.versi) || (b.aksi !== "terbit" && !alasan)) return salah();
    const r = await hak.tulisanPutus(env, akun, Number(p.params.id), b.aksi, b.versi, alasan);
    return r.ada ? json({ ok: true, status: r.status }, 200, PRIVAT) : tidakAda();
  },

  "POST /api/redaksi/tulisan/:id/koreksi": async (req, env, ctx, p) => {
    const akun = perlu(p, hak.TULISAN_TERBIT);
    if (!RE_ID.test(p.params.id)) return tidakAda();
    const b = await bacaBody(req, 4096);
    const isi = teksSah(b.isi, 5, 1000, true);
    if (!hanyaKunci(b, ["isi"]) || !isi) return salah();
    const r = await hak.tulisanKoreksi(env, akun, Number(p.params.id), isi);
    return r.ada ? json({ ok: true }, 201, PRIVAT) : tidakAda();
  },
};
