// galeri_album.js: album foto per acara (docs/perencanaan/ARSIP-GALERI.md). Foto diperkecil dan disidik di peramban; D1 hanya lewat hak.js.
import * as hak from "./hak.js";
import { adaMetadata, tipeGambar } from "./agenda.js";
import { acak, bacaBody, formTerbatas, Galat, gagal, json, perlu, PRIVAT } from "./util.js";
import { shaBiner } from "./arsip.js";

const ADM = ["admin", "super"];
export const MAKS_FOTO = 4 * 1024 * 1024, MAKS_KECIL = 512 * 1024;
const CT = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };
const RE_ID = /^\d{1,12}$/;
const SALAH = () => new Galat("masukan_salah", 422);
const idSah = (p) => { if (!RE_ID.test(p.params.id)) throw new Galat("tidak_ditemukan"); return Number(p.params.id); };

function bersih(v, maks) {
  if (v == null) return null;
  if (typeof v !== "string" || /[\u0000-\u001f\u007f]/.test(v) || v.trim().length > maks) throw SALAH();
  return v.trim() || null;
}
const bulat = (v, min, maks) => { const n = Number(v); if (!Number.isInteger(n) || n < min || n > maks) throw SALAH(); return n; };
const hanya = (o, kunci) => { if (Object.keys(o).some((k) => !kunci.includes(k))) throw SALAH(); };

function periksaAlbum(b) {
  hanya(b, hak.ALBUM_KOLOM);
  const d = {};
  if ("judul" in b) { d.judul = bersih(b.judul, 160); if (!d.judul || d.judul.length < 3) throw SALAH(); }
  if ("acara" in b) d.acara = bersih(b.acara, 160);
  if ("unit" in b) d.unit = bersih(b.unit, 80);
  if ("kode_prov" in b) { d.kode_prov = bersih(b.kode_prov, 2); if (d.kode_prov && !/^\d\d$/.test(d.kode_prov)) throw SALAH(); }
  if ("tanggal" in b) { d.tanggal = bersih(b.tanggal, 10); if (d.tanggal && new Date(d.tanggal + "T00:00:00Z").toJSON()?.slice(0, 10) !== d.tanggal) throw SALAH(); }
  if ("kategori" in b) { if (!hak.ALBUM_KATEGORI.includes(b.kategori)) throw SALAH(); d.kategori = b.kategori; }
  if ("status" in b) { if (!["aktif", "ditarik"].includes(b.status)) throw SALAH(); d.status = b.status; }
  return d;
}

// { badan, tipe } gambar tanpa metadata (G-7: lokasi dibuang di peramban, ditolak di sini bila masih ada).
async function gambar(f, maks) {
  if (!f || typeof f === "string" || !f.size) throw SALAH();
  if (f.size > maks) throw new Galat("terlalu_besar");
  const badan = new Uint8Array(await f.arrayBuffer()), tipe = tipeGambar(badan)?.[1];
  if (!tipe) throw new Galat("masukan_salah", 415);
  if (adaMetadata(badan, tipe)) throw SALAH();
  return { badan, tipe };
}

export const rute = {
  "GET /api/galeri/album": async (req, env, ctx, p) => json({ baris: await hak.albumDaftar(env, perlu(p)) }, 200, PRIVAT),
  "GET /api/galeri/album/:id": async (req, env, ctx, p) => {
    const r = await hak.albumRinci(env, perlu(p), idSah(p));
    return r ? json(r, 200, PRIVAT) : gagal("tidak_ditemukan");
  },
  // ?kecil=1 untuk kisi.
  "GET /api/galeri/foto/:id": async (req, env, ctx, p) => {
    const r = await hak.fotoBerkas(env, perlu(p), idSah(p), new URL(req.url).searchParams.get("kecil") === "1");
    const o = r && (await env.BERKAS?.get(r.kunci));
    if (!o) return gagal("tidak_ditemukan");
    return new Response(o.body, { headers: { ...PRIVAT, "content-type": CT[r.kunci.split(".").pop()], "content-disposition": "inline", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; sandbox" } });
  },

  // { alasan }: orang yang terfoto meminta foto diturunkan. Masuk antrean saran (keluhan); admin menyembunyikannya lewat izin tayang di tab Galeri.
  "POST /api/galeri/foto/:id/turunkan": async (req, env, ctx, p) => {
    const akun = perlu(p), id = idSah(p), b = await bacaBody(req, 2048);
    hanya(b, ["alasan"]);
    const alasan = bersih(b.alasan, 500);
    if (!alasan || alasan.length < 5) throw SALAH();
    const f = await hak.fotoBerkas(env, akun, id, true); // hanya foto yang boleh ia lihat
    if (!f) return gagal("tidak_ditemukan");
    if ((await hak.catatLaju(env, "koreksi:sr" + akun.id, 86400)) > 10) return gagal("laju_terlampaui");
    const r = await hak.saranBaru(env, akun, { jenis: "keluhan", topik: "layanan", judul: `Minta foto diturunkan: foto #${id}`, isi: `Foto #${id} di album /galeri#album-${f.album_id}\nAlasan: ${alasan}`, tampil_nama: false });
    return r ? json({ ok: true }, 201, PRIVAT) : gagal("layanan");
  },

  "POST /api/admin/galeri/album": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), d = periksaAlbum(await bacaBody(req, 4096));
    if (!d.judul) throw SALAH();
    return json(await hak.albumSimpan(env, akun, null, d), 201, PRIVAT);
  },
  "PATCH /api/admin/galeri/album/:id": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), id = idSah(p);
    const r = await hak.albumSimpan(env, akun, id, periksaAlbum(await bacaBody(req, 4096)));
    return r ? json(r, 200, PRIVAT) : gagal("tidak_ditemukan");
  },

  // multipart: foto, kecil, sidik (16 heksa), lebar, tinggi, keterangan?, kredit?
  "POST /api/admin/galeri/album/:id/foto": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), albumId = idSah(p);
    if (!env.BERKAS) return gagal("layanan");
    if (!/^multipart\/form-data/i.test(req.headers.get("content-type") || "")) return gagal("masukan_salah", 415);
    const f = Object.fromEntries(await formTerbatas(req, MAKS_FOTO + MAKS_KECIL + 16384));
    hanya(f, ["foto", "kecil", "sidik", "lebar", "tinggi", "keterangan", "kredit"]);
    if (f.sidik && !/^[0-9a-f]{16}$/.test(f.sidik)) throw SALAH();
    const d = { album_id: albumId, sidik_gambar: f.sidik || null, lebar: bulat(f.lebar, 1, 4096), tinggi: bulat(f.tinggi, 1, 4096), keterangan: bersih(f.keterangan, 300), kredit: bersih(f.kredit, 120) };
    const besar = await gambar(f.foto, MAKS_FOTO), kecil = await gambar(f.kecil, MAKS_KECIL);
    d.sha256 = await shaBiner(besar.badan);
    const cek = await hak.fotoPeriksa(env, akun, albumId, d.sha256);
    if (cek.ada === false) return gagal("tidak_ditemukan");
    if (cek.ganda) return json({ galat: "Foto yang sama persis sudah ada.", kode: "foto_ganda", id: cek.ganda.id, album_id: cek.ganda.album_id }, 409, PRIVAT);
    const nama = acak(16);
    d.kunci = `galeri/${nama}.${besar.tipe}`;
    d.kunci_kecil = `galeri/${nama}-k.${kecil.tipe}`;
    const buang = () => Promise.all([d.kunci, d.kunci_kecil].map((k) => env.BERKAS.delete(k).catch(() => {})));
    try {
      await env.BERKAS.put(d.kunci, besar.badan, { httpMetadata: { contentType: CT[besar.tipe] } });
      await env.BERKAS.put(d.kunci_kecil, kecil.badan, { httpMetadata: { contentType: CT[kecil.tipe] } });
      return json(await hak.fotoTambah(env, akun, d), 201, PRIVAT);
    } catch (e) { await buang(); throw e; }
  },

  // { ids, izin?, izin_catatan?, keterangan?, kredit?, urutan?, kembar_dari?: null }
  "POST /api/admin/galeri/foto": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    const { ids, ...b } = await bacaBody(req, 8192);
    if (!Array.isArray(ids) || !ids.length || ids.length > 100 || ids.some((x) => !Number.isInteger(x) || x < 1)) throw SALAH();
    hanya(b, ["izin", "izin_catatan", "keterangan", "kredit", "urutan", "kembar_dari"]);
    const d = {};
    if ("izin" in b) { if (!["belum", "tayang", "ditolak"].includes(b.izin)) throw SALAH(); d.izin = b.izin; }
    if ("izin_catatan" in b) d.izin_catatan = bersih(b.izin_catatan, 300);
    if ("keterangan" in b) d.keterangan = bersih(b.keterangan, 300);
    if ("kredit" in b) d.kredit = bersih(b.kredit, 120);
    if ("urutan" in b) d.urutan = bulat(b.urutan, 0, 9999);
    if ("kembar_dari" in b) { if (b.kembar_dari !== null) throw SALAH(); d.kembar_dari = null; } // admin hanya melepas tanda
    return json(await hak.fotoUbah(env, akun, ids, d), 200, PRIVAT);
  },
  "DELETE /api/admin/galeri/foto/:id": async (req, env, ctx, p) => {
    const r = await hak.fotoHapus(env, perlu(p, ADM), idSah(p));
    if (!r) return gagal("tidak_ditemukan");
    await Promise.all([r.kunci, r.kunci_kecil].map((k) => env.BERKAS?.delete(k).catch(() => {})));
    return json({ ok: true }, 200, PRIVAT);
  },
};
