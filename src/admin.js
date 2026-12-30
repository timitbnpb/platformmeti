// admin.js: koreksi publik + putusan, statistik agregat, konten beranda, jejak admin (migrasi 0010). Semua D1 lewat hak.js.
import * as hak from "./hak.js";
import { PLAFON_AI } from "./ai_pintu.js";
import { petaHalaman } from "./lalin.js";
import { acak, bacaBiner, bacaBody, bacaPotret, cacheTepi, formTerbatas, gagal, ipHash, json, perlu, PRIVAT, sha } from "./util.js";
import { adaMetadata, disposisi } from "./agenda.js";
import { denganLampiran, namaAman, sniff } from "./pesan.js";
import { adaDataPribadi, bukti, hanyaKunci } from "./portal.js";

const ADM = ["admin", "super"];
const KURASI = ["kurator", "admin", "super"]; // koreksi: sel MATRIKS T
const NONAKTIF = () => json({ galat: "Fitur belum aktif.", kode: "fitur_belum_aktif" }, 503, PRIVAT);
const str = (v, min, max) => typeof v === "string" && v.trim().length >= min && v.trim().length <= max;
const ENTITAS = ["organisasi", "proyek", "regulasi", "orang", "dataset"]; // dataset (0056): entitas_id = nama berkas potret di katalog_data.json
const TERLARANG = /nik|alamat|lahir|agama|kawin|biometrik|sandi|garam/i; // KPV §1 butir 3: data terlarang tak diterima
export const MAKS_DOKUMEN = 5 * 1024 * 1024;
const TIPE_DOKUMEN = { "application/pdf": "pdf", "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };
const KUNCI_KOREKSI = ["entitas", "entitas_id", "kolom", "nilai_usulan", "alasan", "sumber_url", "nilai_tampil"];
// Kolom yang wajar memuat deret angka panjang tidak disaring sebagai data pribadi, tetapi bentuknya diperiksa ketat (bukan jalan nomor telepon).
const ANGKA = "(0|[1-9]\\d{0,2}([.,]\\d{3}){1,3}|[1-9]\\d{0,6})([.,]\\d{1,3})?";
const RE_KAPASITAS = new RegExp(`^${ANGKA} ?(k|M|G|T)?(W|Wp|We|Wth|Wh)$|^${ANGKA} ?(ton|ton sampah|kl|liter)(/(hari|tahun))?$`, "i");
const RE_BESARAN = /^-?(0|[1-9]\d{0,2}([.,]\d{3}){1,4})([.,]\d{1,6})?$/; // angka dataset berpemisah ribuan
const tautanSah = (v) => { try { return !/(^|\.)(wa\.me|whatsapp\.com|t\.me)$/.test(new URL(bukti(v, true)).hostname); } catch { return false; } };
const koordinatSah = (v) => {
  const m = v.match(/^(-?\d{1,2}(?:\.\d{1,10})?) *, *(-?\d{1,3}(?:\.\d{1,10})?)$/);
  return !!m && Math.abs(m[1]) <= 90 && Math.abs(m[2]) <= 180;
};
const PERIKSA_KOLOM = { koordinat: koordinatSah, situs: tautanSah, logo: tautanSah, url_pdf: tautanSah, url_sumber: tautanSah, kapasitas: (v) => RE_KAPASITAS.test(v) };
// Satu saringan nilai usulan untuk semua jalur (multipart dan JSON).
const nilaiSah = (ds, kolom, v) => (!ds && Object.hasOwn(PERIKSA_KOLOM, kolom) ? PERIKSA_KOLOM[kolom](v) : (ds && RE_BESARAN.test(v)) || !adaDataPribadi(v));
const RE_ID = /^[A-Za-z0-9_.:-]{1,80}$/, RE_KOLOM = /^[a-z0-9_]{1,60}$/, RE_BERKAS = /^[a-z0-9_-]+(\/[a-z0-9_.-]+)*\.json$/;

// Kata cari: huruf kecil, spasi dirapatkan, maks 60; dibuang bila mirip surel/telepon (>= 8 digit) atau < 2 huruf.
export function normalisasiCari(v) {
  if (typeof v !== "string") return null;
  const k = v.toLowerCase().replace(/[\s\u0000-\u001F]+/g, " ").trim().slice(0, 60).trim();   // karakter kendali dibuang: \u0001 = penanda "tanpa hasil" (hak/admin.js)
  if (k.length < 2 || k.includes("@") || (k.match(/\d/g) || []).length >= 8 || /^https?:/.test(k)) return null;
  return k;
}
// Jalur halaman: tanpa query/hash, huruf kecil, karakter jalur saja.
const HALAMAN = new Set(["/", "/banding", "/berita", "/cari", "/direktori", "/insight", "/kalender", "/kelayakan", "/investasi", "/cek-lokasi", "/peta", "/metode", "/peluang", "/proyek", "/pustaka", "/rantai", "/regulasi", "/strategi", "/tentang", "/kredit-foto", "/wilayah", "/masuk"]);
export function normalisasiHalaman(v) {
  if (typeof v !== "string") return null;
  const k = v.toLowerCase().split(/[?#]/)[0].replace(/(.)\/$/, "$1").replace(/\.html$/, "");
  return HALAMAN.has(k) || /^\/[op]\/[a-z0-9_-]{1,80}$/.test(k) || /^\/wilayah\/\d{2}$/.test(k) ? k : null;
}

export const rute = {
  // Akun masuk, 5/jam. Multipart: nilai benar, alasan, sumber https, dan dokumen bukti. JSON hanya untuk catatan "kebutuhan_data" (hasil cari kosong).
  "POST /api/koreksi": async (req, env, ctx, p) => {
    const akun = perlu(p);
    const multi = /^multipart\/form-data/i.test(req.headers.get("content-type") || "");
    let b, berkas = null;
    if (multi) {
      if ((await hak.catatLaju(env, "koreksi:kxu" + akun.id, 3600)) > 20) return gagal("laju_terlampaui"); // sebelum badan sampai 5 MB dibaca; batas kiriman sah tetap 5 di bawah
      const fd = await formTerbatas(req, MAKS_DOKUMEN + 65536);
      berkas = fd.get("dokumen"); fd.delete("dokumen");
      b = Object.fromEntries([...fd].map(([k, v]) => [k, typeof v === "string" ? v.replace(/\r\n/g, "\n") : v]));
    } else b = await bacaBody(req, 8192);
    hanyaKunci(b, KUNCI_KOREKSI);
    const ds = b.entitas === "dataset";
    if (!multi && !(ds && b.kolom === "kebutuhan_data")) return gagal("masukan_salah", 422);
    // dataset: nama berkas berjalur (cari/berita.json) dan nilai yang tampil di layar (wajib); entitas lain tidak menerima nilai_tampil.
    if (ds ? !(typeof b.entitas_id === "string" && b.entitas_id.length <= 80 && RE_BERKAS.test(b.entitas_id) && str(b.nilai_tampil, 1, 500)) : b.nilai_tampil !== undefined) return gagal("masukan_salah", 422);
    if (!ENTITAS.includes(b.entitas) || !(ds || RE_ID.test(String(b.entitas_id ?? ""))) || !RE_KOLOM.test(String(b.kolom ?? "")) || TERLARANG.test(b.kolom)
      || !str(b.nilai_usulan, 1, 2000) || !str(b.alasan, 1, 1000)) return gagal("masukan_salah", 422);
    if (adaDataPribadi(b.alasan) || !nilaiSah(ds, b.kolom, b.nilai_usulan.trim())) return gagal("masukan_salah", 422);
    let dok = null, sumber = null;
    if (multi) {
      sumber = bukti(b.sumber_url, true);
      if (!berkas || typeof berkas === "string" || !berkas.size) return gagal("masukan_salah", 422);
      if (berkas.size > MAKS_DOKUMEN) return gagal("terlalu_besar");
      const data = new Uint8Array(await berkas.arrayBuffer()), tipe = sniff(data);
      if (!TIPE_DOKUMEN[tipe]) return gagal("masukan_salah", 415);
      if (tipe !== "application/pdf" && adaMetadata(data, TIPE_DOKUMEN[tipe])) return gagal("masukan_salah", 422); // EXIF/GPS tidak boleh tersimpan
      dok = { data, tipe, nama: namaAman(berkas.name) };
    }
    if ((await hak.catatLaju(env, "koreksi:kx" + akun.id, 3600)) > 5) return gagal("laju_terlampaui");
    if (ds && !((await bacaPotret(env, req, "katalog_data"))?.berkas ?? []).some((x) => x?.berkas === b.entitas_id)) return gagal("tidak_ditemukan"); // sesudah laju: katalog ~450 KB
    const kunci = "koreksi/" + acak(16);
    const r = await denganLampiran(env, dok, kunci, (meta) => hak.koreksiBaru(env, akun, { entitas: b.entitas, entitas_id: b.entitas_id, kolom: b.kolom, nilai_usulan: b.nilai_usulan.trim(), alasan: b.alasan.trim(), sumber_url: sumber,
      nilai_tampil: ds ? b.nilai_tampil.trim() : null }, meta && { ...meta, kunci }));
    return r ? json({ id: r.id }, 201, PRIVAT) : NONAKTIF();
  },

  "GET /api/koreksi/saya": async (req, env, ctx, p) => {
    const r = await hak.koreksiDaftar.saya(env, perlu(p));
    return r ? json({ baris: r }, 200, PRIVAT) : NONAKTIF();
  },

  // Dokumen bukti: hanya pengusul dan peninjau; selain itu 404.
  "GET /api/koreksi/:id/dokumen": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!/^\d{1,12}$/.test(p.params.id)) return gagal("tidak_ditemukan");
    const d = await hak.koreksiDaftar.dokumen(env, akun, p.params.id);
    const o = d && env.BERKAS ? await env.BERKAS.get(d.kunci) : null;
    if (!o) return gagal("tidak_ditemukan");
    return new Response(o.body, { status: 200, headers: { ...PRIVAT, "content-type": d.tipe, "content-disposition": d.tipe.startsWith("image/") ? "inline" : disposisi(d.nama), "content-security-policy": "default-src 'none'; sandbox", "x-content-type-options": "nosniff" } });
  },

  "GET /api/koreksi/terbit/:entitas/:id": async (req, env, ctx, p) => {
    const akun = perlu(p), { entitas, id } = p.params;
    if (!ENTITAS.includes(entitas) || entitas === "dataset" || !RE_ID.test(id)) return gagal("tidak_ditemukan");
    const r = await hak.koreksiDaftar.terbit(env, akun, entitas, id);
    return r ? json({ baris: r }, 200, PRIVAT) : NONAKTIF();
  },

  "GET /api/admin/koreksi": async (req, env, ctx, p) => {
    const akun = perlu(p, KURASI);
    const q = new URL(req.url).searchParams, status = q.get("status") || "baru";
    if (!["baru", "setuju", "tolak"].includes(status)) return gagal("masukan_salah", 422);
    const r = await hak.koreksiDaftar(env, akun, status, q.get("hal") ?? 1);
    return r ? json(r, 200, PRIVAT) : NONAKTIF();
  },

  "POST /api/admin/koreksi/:id": async (req, env, ctx, p) => {
    const akun = perlu(p, KURASI);
    const b = await bacaBody(req, 2048);
    if (!["setuju", "tolak"].includes(b.aksi) || (b.catatan != null && !str(String(b.catatan), 0, 500))) return gagal("masukan_salah", 422);
    if (!/^\d{1,12}$/.test(p.params.id)) return gagal("tidak_ditemukan");
    const r = await hak.koreksiPutus(env, akun, p.params.id, b.aksi, b.catatan ? String(b.catatan).trim() : null);
    if (!r) return NONAKTIF();
    if (r.sendiri) return gagal("dilarang"); // usulan sendiri diputus orang lain
    return r.ubah ? json({ ok: true }, 200, PRIVAT) : gagal("konflik"); // tak ada / sudah diputus
  },

  // Putusan antrean pencocokan proyek (proyek_terpadu.antrean_tinjau): gabung = `a` dilebur ke `b`, beda = bukan proyek yang sama. Sumber wajib (D5).
  "POST /api/admin/pasangan-proyek": async (req, env, ctx, p) => {
    const akun = perlu(p, KURASI);
    const b = await bacaBody(req, 2048);
    hanyaKunci(b, ["a", "b", "aksi", "sumber_url", "catatan"]);
    if (!["gabung_ke", "beda"].includes(b.aksi) || b.a === b.b || ![b.a, b.b].every((x) => typeof x === "string" && RE_ID.test(x)) || (b.catatan != null && !str(b.catatan, 0, 500))) return gagal("masukan_salah", 422);
    const catatan = b.catatan?.trim() || null;
    if (catatan && adaDataPribadi(catatan)) return gagal("masukan_salah", 422);
    const r = await hak.koreksiPutus.pasangan(env, akun, { a: b.a, b: b.b, aksi: b.aksi, sumber_url: bukti(b.sumber_url, true), catatan });
    if (!r) return NONAKTIF();
    return r.ubah ? json({ ok: true }, 201, PRIVAT) : gagal("konflik"); // pasangan ini sudah diputus
  },

  "GET /api/admin/statistik": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    const r = await hak.statistikAdmin(env, akun, new URL(req.url).searchParams.get("hari") ?? 30);
    if (!r) return NONAKTIF();
    const ai = await hak.aiRingkas(env, akun);   // null = tabel AI belum ada: statistik lain tetap tampil
    return json({ ...r, ai: ai && { ...ai, hari_ini: await hak.bacaLaju(env, "ringkasan-ai:ai-semua", 86400), plafon: PLAFON_AI } }, 200, PRIVAT);
  },

  // Lalu lintas orang vs AI (0020): GET /api/admin/lalin?r=24j|7h|30h|semua; r=kini hanya "sedang membaca" untuk penyegaran berkala
  "GET /api/admin/lalin": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    const r = new URL(req.url).searchParams.get("r") ?? "7h";
    if (!["kini", "24j", "7h", "30h", "semua"].includes(r)) return gagal("masukan_salah", 422);
    const d = r === "kini" ? await hak.lalinKini(env, akun) : await hak.lalinAdmin(env, akun, r);
    return d ? json(d, 200, PRIVAT) : NONAKTIF();
  },

  // Halaman tak terpakai (sisa audit 98): GET /api/admin/lalin/tak-terpakai?hari=30|90 -> kunjungan orang per halaman public/*.html, urut naik.
  "GET /api/admin/lalin/tak-terpakai": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    const h = new URL(req.url).searchParams.get("hari") ?? "30";
    if (!["30", "90"].includes(h)) return gagal("masukan_salah", 422);
    const d = await hak.lalinTakTerpakai(env, akun, Number(h), petaHalaman());
    return d ? json(d, 200, PRIVAT) : NONAKTIF();
  },

  // sendBeacon: tidak bisa memasang x-pb, jadi router memeriksa asal sendiri untuk jalur ini.
  // 204 untuk kunci yang tak lolos normalisasi; 422 badan/jenis salah; 429 bila melewati batas laju.
  "POST /api/statistik": async (req, env) => {
    const teks = new TextDecoder().decode(await bacaBiner(req, 512));   // bertahap: chunked pun dihentikan di 512 byte
    let b; try { b = JSON.parse(teks); } catch { return gagal("masukan_salah", 422); }
    if (!b || !["halaman", "cari"].includes(b.jenis)) return gagal("masukan_salah", 422);
    const kunci = b.jenis === "cari" ? normalisasiCari(b.kunci) : normalisasiHalaman(b.kunci);
    if (!kunci) return new Response(null, { status: 204 });
    const ip = await ipHash(env, req);
    if ((await hak.sistem.catatLaju(env, "cari:st" + ip, 60)) > 120) return gagal("laju_terlampaui");
    // unik harian: kunci laju = hash(ip|kata) pada jendela sehari; hit pertama = koneksi baru. Hash tak masuk statistik_harian.
    const unik = b.jenis === "cari" && (await hak.sistem.catatLaju(env, "cari:u" + (await sha(ip + "|" + kunci)).slice(0, 24), 86400)) === 1;
    await hak.statistikHit(env, b.jenis, kunci, unik, b.jenis === "cari" && b.kosong === 1);
    return new Response(null, { status: 204 });
  },

  // Publik, cache tepi 5 menit; tabel belum ada = semua null (beranda memakai bawaannya).
  "GET /api/konten-beranda": (req, env, ctx) => cacheTepi(req, ctx, async () => {
    const o = (await hak.kontenBaca(env)) ?? { sorotan: null, berita_pilihan: null, agenda: null, program: null };
    return json(o, 200);
  }, 300),

  "PUT /api/admin/konten-beranda": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    const b = await bacaBody(req, 24000);
    if (typeof b.kunci !== "string" || b.isi === undefined || b.isi === null || typeof b.isi !== "object") return gagal("masukan_salah", 422);
    return (await hak.kontenSimpan(env, akun, b.kunci, b.isi)) ? json({ ok: true }, 200, PRIVAT) : NONAKTIF();
  },

  // Beranda admin: semua hitungan antrean dalam satu panggilan (COUNT terindeks).
  "GET /api/admin/ringkas": async (req, env, ctx, p) => { const akun = perlu(p, ADM), u = new URL(req.url).searchParams; return json(await hak.ringkasAdmin(env, akun, Date.now(), { dari: u.get("dari") ?? undefined, sampai: u.get("sampai") ?? undefined }), 200, PRIVAT); },

  // Kartu Persiapan di Hari ini: ya atau tidak per langkah hari pertama, tanpa satu pun data pribadi. Tabel belum ada = belum beres.
  // ponytail: tiga daftar dibaca utuh hanya untuk tahu ada isinya; ganti dengan COUNT di hak bila basisnya besar.
  "GET /api/admin/persiapan": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    const [atur, anggota, pengurus, undangan, kta, tagihan] = await Promise.all([hak.pengaturanDaftarBaca(env), hak.basisAda(env),
      hak.akunDaftarAdmin(env, akun, { peran: "pengurus" }), hak.massalDaftar(env, akun), hak.ktaDaftar(env, akun), hak.tagihanDaftar(env, akun)]);
    return json({ rekening: !!atur.rekening_nomor, anggota, akun: !!pengurus.akun?.length, kirim: !!undangan?.some((u) => u.status !== "belum dikirim"), kta: !!kta?.length, tagihan: !!tagihan?.baris?.length }, 200, PRIVAT);
  },

  // Kotak masuk kurasi terpadu (0034): butir D1 yang menunggu + penugasan. Butir statis dibaca klien dari JSON publik.
  "GET /api/admin/kotak": async (req, env, ctx, p) => json(await (new URL(req.url).searchParams.get("hitung") === "1" ? hak.kotakHitung : hak.kotakAdmin)(env, perlu(p, ADM)), 200, PRIVAT),
  "PUT /api/admin/kotak/tugas": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), b = await bacaBody(req, 1024);
    if (typeof b.jenis !== "string" || typeof b.butir !== "string") return gagal("masukan_salah", 422);
    const r = await hak.kotakAmbil(env, akun, b.jenis, b.butir);
    return r?.ubah ? json({ ok: true }, 200, PRIVAT) : gagal("konflik");
  },
  "DELETE /api/admin/kotak/tugas": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), q = new URL(req.url).searchParams;
    const r = await hak.kotakLepas(env, akun, q.get("jenis") ?? "", q.get("butir") ?? "");
    return r?.ubah ? json({ ok: true }, 200, PRIVAT) : gagal("tidak_ditemukan");
  },

  // Keamanan akun (0025): sesi aktif semua akun, cabut per sesi, riwayat gagal masuk 30 hari, matriks hak (hanya baca).
  "GET /api/admin/keamanan/sesi": async (req, env, ctx, p) => json({ baris: await hak.sesiAdminDaftar(env, perlu(p, ADM), p.sesi.idHash) }, 200, PRIVAT),
  "DELETE /api/admin/keamanan/sesi/:sid": async (req, env, ctx, p) => {
    const r = await hak.sesiAdminCabut(env, perlu(p, ADM), p.sesi.idHash, p.params.sid);
    return r.dicabut ? json({ ok: true }, 200, PRIVAT) : gagal("tidak_ditemukan");
  },
  "GET /api/admin/keamanan/gagal": async (req, env, ctx, p) => json(await hak.gagalMasukDaftar(env, perlu(p, ADM)), 200, PRIVAT),
  "GET /api/admin/keamanan/matriks": async (req, env, ctx, p) => json(hak.matriksHak(perlu(p, ADM)), 200, PRIVAT),
};
