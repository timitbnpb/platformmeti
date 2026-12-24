// halaman_lembaga.js: halaman buatan organisasi dan METI Wilayah (migrasi 0062). Draf -> menunggu -> disetujui (terbit) | ditolak; admin bisa mencabut.
// Isi = daftar blok berbentuk tetap (tanpa HTML). Berkas di R2 BERKAS kunci halaman/<acak>, jenis dari byte awal, keluar hanya lewat rute berautentikasi.
import * as hak from "./hak.js";
import { adaMetadata, tipeGambar } from "./agenda.js";
import { namaAman, sniff } from "./pesan.js";
import { hanyaKunci, pilih, tahun, teks, url } from "./portal.js";
import { acak, bacaBiner, bacaBody, Galat, gagal, json, perlu, PRIVAT } from "./util.js";

const ADM = ["admin", "super"];
const NONAKTIF = () => json({ galat: "Fitur belum aktif.", kode: "fitur_belum_aktif" }, 503, PRIVAT);
const SALAH = () => new Galat("masukan_salah", 422);
const MAKS_ISI = 40 * 1024, MAKS_BERKAS = 5 * 1024 * 1024;
export const HOST_TAUTAN = { linkedin: ["linkedin.com", "www.linkedin.com", "id.linkedin.com"], youtube: ["youtube.com", "www.youtube.com", "youtu.be"], instagram: ["instagram.com", "www.instagram.com"] };
const lajuLewat = async (env, akun, n) => (await hak.catatLaju(env, "koreksi:hl" + akun.id, 3600)) > n;

const obyek = (v, kunci) => { if (!v || typeof v !== "object" || Array.isArray(v)) throw SALAH(); hanyaKunci(v, kunci); return v; };
const daftar = (v, maks, min = 1) => { if (!Array.isArray(v) || v.length < min || v.length > maks) throw SALAH(); return v; };
const idBerkas = (v, wajib = false) => { if (v == null && !wajib) return null; if (!Number.isInteger(v) || v < 1) throw SALAH(); return v; };
const izin = (gambar, v) => { if (gambar != null && v !== true) throw SALAH(); return gambar == null ? undefined : true; }; // foto wajib pernyataan izin
const videoSah = (u) => {
  const x = new URL(u);
  if (!HOST_TAUTAN.youtube.includes(x.hostname)) return false;
  const id = x.hostname === "youtu.be" ? x.pathname.slice(1) : x.pathname === "/watch" ? x.searchParams.get("v") : "";
  return /^[A-Za-z0-9_-]{11}$/.test(id ?? "");
};

// Angka berpemisah ribuan ("1.500.000.000") bukan nomor telepon atau NIK, jadi tidak lewat penolak data pribadi di teks().
const nilaiAngka = (v) => (typeof v === "string" && v.length <= 24 && /^[1-9]\d{0,2}([.,]\d{3})+([.,]\d{1,2})?$/.test(v.trim()) ? v.trim() : teks(v, 24, { wajib: true }));

const BLOK = {
  sampul(b) {
    obyek(b, ["jenis", "gambar", "slogan", "izin"]);
    const gambar = idBerkas(b.gambar), slogan = teks(b.slogan, 160);
    if (!gambar && !slogan) throw SALAH();
    return { gambar, slogan, izin: izin(gambar, b.izin) };
  },
  teks(b) {
    obyek(b, ["jenis", "judul", "paragraf"]);
    return { judul: teks(b.judul, 120, { wajib: true }), paragraf: teks(b.paragraf, 2000, { baris: true, wajib: true }) };
  },
  angka(b) {
    obyek(b, ["jenis", "judul", "butir"]);
    return { judul: teks(b.judul, 120), butir: daftar(b.butir, 8).map((x) => { obyek(x, ["label", "nilai", "satuan", "tahun", "sumber"]); return {
      label: teks(x.label, 80, { wajib: true }), nilai: nilaiAngka(x.nilai), satuan: teks(x.satuan, 24), tahun: tahun(x.tahun, true), sumber: teks(x.sumber, 160, { wajib: true }) }; }) };
  },
  layanan(b) {
    obyek(b, ["jenis", "judul", "butir"]);
    return { judul: teks(b.judul, 120, { wajib: true }), butir: daftar(b.butir, 12).map((x) => { obyek(x, ["nama", "uraian", "gambar", "izin"]); const gambar = idBerkas(x.gambar); return {
      nama: teks(x.nama, 100, { wajib: true }), uraian: teks(x.uraian, 400, { baris: true, wajib: true }), gambar, izin: izin(gambar, x.izin) }; }) };
  },
  galeri(b) {
    obyek(b, ["jenis", "judul", "butir"]);
    return { judul: teks(b.judul, 120, { wajib: true }), butir: daftar(b.butir, 12).map((x) => { obyek(x, ["gambar", "keterangan", "izin"]); const gambar = idBerkas(x.gambar, true); return {
      gambar, keterangan: teks(x.keterangan, 200, { wajib: true }), izin: izin(gambar, x.izin) }; }) };
  },
  dokumen(b) {
    obyek(b, ["jenis", "judul", "butir"]);
    return { judul: teks(b.judul, 120, { wajib: true }), butir: daftar(b.butir, 10).map((x) => { obyek(x, ["berkas", "nama"]); return { berkas: idBerkas(x.berkas, true), nama: teks(x.nama, 120, { wajib: true }) }; }) };
  },
  tautan(b) {
    obyek(b, ["jenis", "butir"]);
    return { butir: daftar(b.butir, 8).map((x) => {
      obyek(x, ["jenis", "url"]);
      const jenis = pilih(x.jenis, ["situs", "linkedin", "youtube", "instagram"]), u = url(x.url, 300, { wajib: true });
      if (jenis !== "situs" && !HOST_TAUTAN[jenis].includes(new URL(u).hostname)) throw SALAH();
      return { jenis, url: u };
    }) };
  },
  video(b) {
    obyek(b, ["jenis", "judul", "url"]);
    const u = url(b.url, 200, { wajib: true });
    if (!videoSah(u)) throw SALAH();
    return { judul: teks(b.judul, 120, { wajib: true }), url: u };
  },
  kontak(b) {
    obyek(b, ["jenis", "alamat", "situs"]);
    const alamat = teks(b.alamat, 250, { wajib: true });
    return { alamat, situs: url(b.situs, 300) };
  },
};
export const JENIS_BLOK = Object.keys(BLOK);

/** Murni (diekspor untuk uji): badan -> { blok } bersih, atau 422 dengan nomor blok yang salah. */
export function periksaHalaman(blok) {
  const hasil = daftar(blok, 20, 0).map((b, i) => {
    try {
      if (!b || !Object.hasOwn(BLOK, b.jenis)) throw SALAH();
      return { jenis: b.jenis, ...BLOK[b.jenis](b) };
    } catch (e) { e.blok = i + 1; throw e; }
  });
  const isi = { blok: hasil };
  if (new TextEncoder().encode(JSON.stringify(isi)).length > MAKS_ISI) throw new Galat("terlalu_besar");
  return isi;
}

// jalur /:jenis/:ref yang tidak sah = 404
const halaman = (p) => (hak.halamanLembagaSah(p.params.jenis, p.params.ref) ? [p.params.jenis, p.params.ref] : null);
const balas = (r, status = 200) => (r === null ? NONAKTIF() : r === undefined ? gagal("tidak_ditemukan") : json(r, status, PRIVAT));

export const rute = {
  "GET /api/halaman/:jenis/:ref": async (req, env, ctx, p) => {
    const akun = perlu(p), h = halaman(p);
    return h ? balas(await hak.halamanLembagaBaca(env, akun, ...h)) : gagal("tidak_ditemukan");
  },

  "GET /api/halaman-kelola/:jenis/:ref": async (req, env, ctx, p) => {
    const akun = perlu(p), h = halaman(p);
    return h ? balas(await hak.halamanLembagaKelola(env, akun, ...h)) : gagal("tidak_ditemukan");
  },

  // Badan { blok: [...] }. Menyimpan selalu menjadikan status draf.
  "PUT /api/halaman-kelola/:jenis/:ref": async (req, env, ctx, p) => {
    const akun = perlu(p), h = halaman(p);
    if (!h) return gagal("tidak_ditemukan");
    const b = await bacaBody(req, MAKS_ISI + 4096);
    hanyaKunci(b, ["blok"]);
    let isi;
    try { isi = periksaHalaman(b.blok); }
    catch (e) { if (e.blok && e.status === 422) return json({ galat: "Masukan tidak sah.", kode: "masukan_salah", blok: e.blok }, 422, PRIVAT); throw e; }
    if (await lajuLewat(env, akun, 240)) return gagal("laju_terlampaui");
    return balas(await hak.halamanLembagaSimpan(env, akun, ...h, isi));
  },

  "POST /api/halaman-kelola/:jenis/:ref/kirim": async (req, env, ctx, p) => {
    const akun = perlu(p), h = halaman(p);
    if (!h) return gagal("tidak_ditemukan");
    if (await lajuLewat(env, akun, 240)) return gagal("laju_terlampaui");
    const r = await hak.halamanLembagaKirim(env, akun, ...h);
    return r && !r.ubah ? gagal("konflik") : balas(r && { ok: true });
  },

  // Badan mentah (gambar tanpa metadata, atau PDF); ?nama=<nama berkas untuk unduhan>.
  "POST /api/halaman-kelola/:jenis/:ref/berkas": async (req, env, ctx, p) => {
    const akun = perlu(p), h = halaman(p);
    if (!h) return gagal("tidak_ditemukan");
    if (!env.BERKAS) return gagal("layanan");
    if (Number(req.headers.get("content-length")) > MAKS_BERKAS) throw new Galat("terlalu_besar");
    if (await lajuLewat(env, akun, 240)) return gagal("laju_terlampaui");
    const boleh = await hak.halamanLembagaBolehUnggah(env, akun, ...h); // hak diperiksa sebelum badan dibaca
    if (!boleh) return balas(boleh);
    if (boleh.penuh) return gagal("konflik");
    const badan = new Uint8Array(await bacaBiner(req, MAKS_BERKAS));
    const gbr = tipeGambar(badan), tipe = gbr?.[0] ?? (sniff(badan) === "application/pdf" ? "application/pdf" : null);
    if (!badan.length || !tipe) return gagal("masukan_salah", 415);
    if (gbr && adaMetadata(badan, gbr[1])) return gagal("masukan_salah"); // EXIF/GPS tidak boleh tersimpan
    const ext = gbr?.[1] ?? "pdf", dasar = namaAman(new URL(req.url).searchParams.get("nama")).replace(/\.[^.]*$/, "").slice(0, 70) || "berkas";
    const kunci = `halaman/${acak(16)}.${ext}`;
    await env.BERKAS.put(kunci, badan, { httpMetadata: { contentType: tipe } });
    let r;
    try { r = await hak.halamanLembagaBerkasBaru(env, akun, ...h, { kunci, tipe, ukuran: badan.length, nama: `${dasar}.${ext}` }); }
    catch (e) { await env.BERKAS.delete(kunci).catch(() => {}); throw e; }
    if (!r) { await env.BERKAS.delete(kunci).catch(() => {}); return NONAKTIF(); }
    return json({ id: r.id, tipe, ukuran: badan.length, nama: `${dasar}.${ext}` }, 201, PRIVAT);
  },

  "GET /api/halaman-berkas/:id": async (req, env, ctx, p) => {
    const akun = perlu(p);
    const b = await hak.halamanLembagaBerkas(env, akun, p.params.id);
    if (b === null) return NONAKTIF();
    const o = b && env.BERKAS && (await env.BERKAS.get(b.kunci));
    if (!o) return gagal("tidak_ditemukan");
    const cara = b.tipe === "application/pdf" ? "attachment" : "inline";
    return new Response(o.body, { status: 200, headers: { ...PRIVAT, "content-type": b.tipe, "content-disposition": `${cara}; filename*=UTF-8''${encodeURIComponent(b.nama)}`, "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; sandbox" } });
  },

  "DELETE /api/halaman-berkas/:id": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (await lajuLewat(env, akun, 240)) return gagal("laju_terlampaui");
    const r = await hak.halamanLembagaBerkasHapus(env, akun, p.params.id);
    if (!r) return balas(r);
    if (r.dipakai) return gagal("konflik");
    await env.BERKAS?.delete(r.kunci).catch(() => {});
    return json({ ok: true }, 200, PRIVAT);
  },

  "GET /api/admin/halaman": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    const q = new URL(req.url).searchParams, status = q.get("status") || "menunggu";
    if (!hak.HALAMAN_LEMBAGA_STATUS.includes(status)) throw SALAH();
    return balas(await hak.halamanLembagaAntrean(env, akun, status, q.get("hal") ?? 1));
  },

  "GET /api/admin/halaman/:id": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    return balas(await hak.halamanLembagaRinci(env, akun, p.params.id));
  },

  // Badan { aksi: "setuju"|"tolak"|"cabut", versi (setuju/tolak), catatan (wajib untuk tolak dan cabut) }.
  "POST /api/admin/halaman/:id": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    if (!/^\d{1,12}$/.test(p.params.id)) return gagal("tidak_ditemukan");
    const b = await bacaBody(req, 2048);
    hanyaKunci(b, ["aksi", "versi", "catatan"]);
    const aksi = pilih(b.aksi, ["setuju", "tolak", "cabut"]);
    const catatan = teks(b.catatan, 500, { wajib: aksi !== "setuju" });
    if (aksi !== "cabut" && !Number.isInteger(b.versi)) throw SALAH();
    const r = await hak.halamanLembagaPutus(env, akun, p.params.id, aksi, { versi: b.versi, catatan });
    return r && !r.ubah ? gagal("konflik") : balas(r && { ok: true });
  },
};
