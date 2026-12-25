// wilayah_lengkap.js: halaman wilayah lengkap (docs/perencanaan/RUANG-ACARA-WILAYAH.md R-11 sampai R-13). Hak ditentukan di hak/wilayah_lengkap.js.
// :kode di alamat hanya memilih provinsi; wewenang tulis selalu dibaca server dari akun.
import * as hak from "./hak.js";
import { adaMetadata, tipeGambar } from "./agenda.js";
import { NAMA_PROV } from "./meti_wilayah.js";
import { namaAman } from "./pesan.js";
import { bukti, hanyaKunci, pilih, teks } from "./portal.js";
import { ADM, bacaMuatan, balasMuatan } from "./unit.js";
import { acak, bacaBiner, bacaBody, Galat, gagal, json, perlu, PRIVAT } from "./util.js";

const RE_ID = /^\d{1,12}$/, RE_TGL = /^\d{4}-\d{2}-\d{2}$/;
const MAKS_FOTO = 2 * 1024 * 1024, MAKS_PDF = 5 * 1024 * 1024;
const SALAH = () => new Galat("masukan_salah", 422);
const ok = (data = { ok: true }, status = 200) => json(data, status, PRIVAT);
const hasil = (r) => (r.ubah ? ok() : gagal("konflik"));
const tgl = (v) => { if (typeof v !== "string" || !RE_TGL.test(v) || Number.isNaN(Date.parse(v)) || new Date(v).toISOString().slice(0, 10) !== v) throw SALAH(); return v; };
const bil = (v, maks) => { if (v == null || v === "") return null; if (!Number.isInteger(v) || v < 0 || v > maks) throw SALAH(); return v; };
const nomor = (v) => { if (!RE_ID.test(v)) throw new Galat("tidak_ditemukan"); return Number(v); };
const isPdf = (b) => b.length >= 5 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 && b[4] === 0x2d;
const tambah3 = (t) => { const d = new Date(t); d.setUTCFullYear(d.getUTCFullYear() + 3); return d.toISOString().slice(0, 10); }; // masa jabatan 3 tahun (R-11)

// Akun masuk + provinsi dikenal + hak di provinsi itu (tulis) + batas laju tulis. tulis: "kelola", "lapor", atau false (baca).
async function mulai(env, p, tulis = "kelola") {
  const akun = perlu(p), kode = p.params.kode;
  if (kode !== undefined && !NAMA_PROV.has(kode)) throw new Galat("tidak_ditemukan");
  if (tulis && kode !== undefined) await hak.wilayahWajibHak(env, akun, kode, tulis);
  if (tulis && (await hak.catatLaju(env, "koreksi:wl" + akun.id, 3600)) > 200) throw new Galat("laju_terlampaui");
  return { akun, kode };
}
const berkas = (o, tipe, nama, inline) => new Response(o.body, { status: 200, headers: { ...PRIVAT, "content-type": tipe, "content-disposition": `${inline ? "inline" : "attachment"}; filename="${namaAman(nama).replace(/[^A-Za-z0-9._ -]/g, "_")}"`, "content-security-policy": "default-src 'none'; sandbox", "x-content-type-options": "nosniff" } });
// R2 dulu, lalu D1; baris gagal = objek dibuang.
async function simpanBerkas(env, kunci, data, tipe, tulis) {
  await env.BERKAS.put(kunci, data, { httpMetadata: { contentType: tipe } });
  let r;
  try { r = await tulis(); } catch (e) { await env.BERKAS.delete(kunci).catch(() => {}); throw e; }
  if (!r.ubah) { await env.BERKAS.delete(kunci).catch(() => {}); return gagal("konflik"); }
  return ok({ id: r.id }, 201);
}

/** Murni, diekspor untuk uji. ubah = PATCH (hanya kunci yang dikirim). */
export function periksaJabatan(b, ubah = false) {
  hanyaKunci(b, ["nama", "akun_id", "jabatan", "bidang", "mulai", "selesai", "sk_id", "tampil"]);
  const d = {}, ada = (k) => !ubah || k in b;
  if (ada("nama")) d.nama = teks(b.nama, 120, { wajib: true });
  if (ada("jabatan")) d.jabatan = teks(b.jabatan, 120, { wajib: true });
  if ("bidang" in b) d.bidang = teks(b.bidang, 120);
  if (ada("mulai")) d.mulai = tgl(b.mulai);
  if (b.selesai != null) d.selesai = tgl(b.selesai); else if (!ubah) d.selesai = tambah3(d.mulai);
  for (const k of ["akun_id", "sk_id"]) if (k in b) { if (b[k] !== null && !(Number.isInteger(b[k]) && b[k] > 0)) throw SALAH(); d[k] = b[k]; }
  if ("tampil" in b) { if (typeof b.tampil !== "boolean") throw SALAH(); d.tampil = b.tampil ? 1 : 0; }
  return d;
}
export function periksaLaporan(b) {
  hanyaKunci(b, ["judul", "tanggal", "tempat", "ringkasan", "hasil", "hadir", "tindak_lanjut"]);
  const d = { judul: teks(b.judul, 200, { wajib: true }), tanggal: tgl(b.tanggal), tempat: teks(b.tempat, 160, { wajib: true }),
    ringkasan: teks(b.ringkasan, 2000, { wajib: true, baris: true }), hasil: teks(b.hasil, 2000, { baris: true }), hadir: bil(b.hadir, 100000), tindak_lanjut: teks(b.tindak_lanjut, 1000, { baris: true }) };
  if (d.judul.length < 3 || d.tempat.length < 2 || d.ringkasan.length < 10) throw SALAH();
  return d;
}
/** ubah = PATCH. Tahap dijawab perlu jawaban, selesai perlu hasil (CHECK di 0085 menegakkannya juga). */
export function periksaIsu(b, ubah = false) {
  hanyaKunci(b, ["judul", "uraian", "pihak", "tahap", "tanggal", "tgl_audiensi", "jawaban", "hasil"]);
  const d = {}, ada = (k) => !ubah || k in b;
  if (ada("judul")) d.judul = teks(b.judul, 200, { wajib: true });
  if (ada("uraian")) d.uraian = teks(b.uraian, 2000, { wajib: true, baris: true });
  if (ada("tanggal")) d.tanggal = tgl(b.tanggal);
  if (ada("tahap")) d.tahap = pilih(b.tahap ?? "usulan", hak.ISU_TAHAP);
  if ("pihak" in b) d.pihak = teks(b.pihak, 160);
  if ("tgl_audiensi" in b) d.tgl_audiensi = b.tgl_audiensi == null || b.tgl_audiensi === "" ? null : tgl(b.tgl_audiensi);
  for (const k of ["jawaban", "hasil"]) if (k in b) d[k] = teks(b[k], 2000, { baris: true });
  if ((d.judul != null && d.judul.length < 3) || (d.uraian != null && d.uraian.length < 10) || (d.pihak != null && d.pihak.length < 2)) throw SALAH();
  if (!ubah && ((["dijawab", "selesai"].includes(d.tahap) && !d.jawaban) || (d.tahap === "selesai" && !d.hasil))) throw SALAH();
  return d;
}

/* Muat massal: satu berkas memuat beberapa jenis baris. Tiap baris { jenis, kode_prov, ... }. Melempar bila tidak sah. */
const TAHUN_BKT = /^\d{4}-\d{4}$/;
export function periksaMuat(x) {
  if (!x || typeof x !== "object" || Array.isArray(x) || !NAMA_PROV.has(x.kode_prov)) throw SALAH();
  const { jenis, kode_prov, ...b } = x, dasar = { jenis, kode_prov };
  if (jenis === "pengurus") { hanyaKunci(b, ["nama", "jabatan", "bidang", "mulai", "selesai", "tampil"]); const d = periksaJabatan(b); if (d.selesai <= d.mulai) throw SALAH(); return { ...dasar, bidang: null, tampil: 1, ...d }; } // tampil: false = dicatat tetapi belum ditayangkan (misalnya SK belum terbit)
  if (jenis === "kegiatan") return { ...dasar, ...periksaLaporan(b) };
  if (jenis === "isu") return { ...dasar, pihak: null, tgl_audiensi: null, jawaban: null, hasil: null, ...periksaIsu(b) };
  if (jenis === "dokumen") {
    hanyaKunci(b, ["jenis_dok", "judul", "tanggal"]);
    const d = { jenis_dok: pilih(b.jenis_dok, hak.WILAYAH_DOKUMEN), judul: teks(b.judul, 200, { wajib: true }), tanggal: b.tanggal ? tgl(b.tanggal) : null };
    if (d.judul.length < 3) throw SALAH();
    return { ...dasar, ...d };
  }
  if (jenis === "angka") return { ...dasar, ...periksaAngka(b) };
  if (jenis !== "wilayah") throw SALAH();
  hanyaKunci(b, ["status", "sekretariat", "sk_nomor", "sk_tanggal", "masa_bakti", "tgl_pelantikan", "bidang", "sumber", "status_per"]);
  const d = { ...dasar };
  if (b.status != null) d.status = pilih(b.status, hak.STATUS_MW);
  for (const [k, maks] of [["sekretariat", 300], ["sk_nomor", 120], ["masa_bakti", 40], ["sumber", 300]]) if (b[k] != null) d[k] = teks(b[k], maks, { wajib: true });
  for (const k of ["sk_tanggal", "tgl_pelantikan", "status_per"]) if (b[k] != null) d[k] = tgl(b[k]);
  if (b.bidang != null) { if (!Array.isArray(b.bidang) || !b.bidang.length || b.bidang.length > 12) throw SALAH(); d.bidang = b.bidang.map((v) => teks(v, 120, { wajib: true })); }
  if (d.masa_bakti && !TAHUN_BKT.test(d.masa_bakti)) throw SALAH();
  if (Object.keys(d).length < 3) throw SALAH();
  return d;
}
function periksaAngka(b) {
  hanyaKunci(b, ["nama", "nilai", "satuan", "tahun", "sumber_url"]);
  const d = { nama: teks(b.nama, 160, { wajib: true }), satuan: teks(b.satuan, 40, { wajib: true }), nilai: b.nilai, tahun: b.tahun, sumber_url: bukti(b.sumber_url, true) };
  if (d.nama.length < 2 || typeof d.nilai !== "number" || !Number.isFinite(d.nilai) || !Number.isInteger(d.tahun) || d.tahun < 2000 || d.tahun > 2100) throw SALAH();
  return d;
}
const alasanWajib = async (req) => { const b = await bacaBody(req, 2048); hanyaKunci(b, ["alasan"]); return teks(b.alasan, 500, { wajib: true }); };

export const rute = {
  "GET /api/meti-wilayah/:kode/lengkap": async (req, env, ctx, p) => {
    const { akun, kode } = await mulai(env, p, false);
    return ok({ kode, nama: NAMA_PROV.get(kode), ...(await hak.wilayahLengkap(env, akun, kode)) });
  },
  "GET /api/meti-wilayah/:kode/kelola": async (req, env, ctx, p) => {
    const { akun, kode } = await mulai(env, p, false);
    return ok({ kode, nama: NAMA_PROV.get(kode), ...(await hak.wilayahLengkap(env, akun, kode, { semuanya: true })) });
  },

  "POST /api/meti-wilayah/:kode/jabatan": async (req, env, ctx, p) => {
    const { akun, kode } = await mulai(env, p);
    const r = await hak.wilayahJabatanSimpan(env, akun, kode, null, periksaJabatan(await bacaBody(req, 2048)));
    return ok({ id: r.id }, 201);
  },
  "PATCH /api/meti-wilayah/:kode/jabatan/:id": async (req, env, ctx, p) => {
    const { akun, kode } = await mulai(env, p);
    return hasil(await hak.wilayahJabatanSimpan(env, akun, kode, nomor(p.params.id), periksaJabatan(await bacaBody(req, 2048), true)));
  },

  "POST /api/meti-wilayah/:kode/laporan": async (req, env, ctx, p) => {
    const { akun, kode } = await mulai(env, p, "lapor");
    return ok(await hak.wilayahLaporanBaru(env, akun, kode, periksaLaporan(await bacaBody(req, 16384))), 201);
  },
  "POST /api/meti-wilayah/:kode/laporan/:id/putus": async (req, env, ctx, p) => {
    const { akun, kode } = await mulai(env, p), b = await bacaBody(req, 2048);
    hanyaKunci(b, ["aksi", "alasan"]);
    const aksi = pilih(b.aksi, ["setuju", "tolak", "tarik"]), alasan = teks(b.alasan, 500, { wajib: aksi !== "setuju" });
    return hasil(await hak.wilayahLaporanPutus(env, akun, kode, nomor(p.params.id), aksi, alasan));
  },

  // Badan biner. ?jenis=foto|dokumen&nama=&izin=1 (izin tayang wajib untuk foto).
  "POST /api/meti-wilayah/laporan/:id/berkas": async (req, env, ctx, p) => {
    const { akun } = await mulai(env, p), id = nomor(p.params.id), s = new URL(req.url).searchParams;
    if (!env.BERKAS) return gagal("layanan");
    if (!(await hak.wilayahLaporanBolehUnggah(env, akun, id))) return gagal("tidak_ditemukan");
    const jenis = pilih(s.get("jenis"), ["foto", "dokumen"]), izin = s.get("izin") === "1";
    if (jenis === "foto" && !izin) return gagal("persetujuan_wajib");
    const data = await bacaBiner(req, jenis === "foto" ? MAKS_FOTO : MAKS_PDF);
    const t = jenis === "foto" ? tipeGambar(data) : isPdf(data) ? ["application/pdf", "pdf"] : null;
    if (!t || (jenis === "foto" && adaMetadata(data, t[1]))) return gagal("masukan_salah"); // EXIF/GPS tidak boleh tersimpan
    const kunci = `wilayah-laporan/${id}/${acak(16)}.${t[1]}`;
    return simpanBerkas(env, kunci, data, t[0], () => hak.wilayahLaporanBerkasTambah(env, akun, id, { jenis, kunci, nama: namaAman(s.get("nama")), tipe: t[0], ukuran: data.length, izin }));
  },
  "GET /api/meti-wilayah/laporan/berkas/:id": async (req, env, ctx, p) => {
    const { akun } = await mulai(env, p, false);
    const x = await hak.wilayahLaporanBerkas(env, akun, nomor(p.params.id));
    const o = x && (await env.BERKAS?.get(x.kunci));
    return o ? berkas(o, x.tipe, x.nama, x.tipe.startsWith("image/")) : gagal("tidak_ditemukan");
  },

  "POST /api/meti-wilayah/:kode/angka": async (req, env, ctx, p) => {
    const { akun, kode } = await mulai(env, p);
    return ok(await hak.wilayahAngkaSimpan(env, akun, kode, periksaAngka(await bacaBody(req, 2048))), 201);
  },
  "POST /api/meti-wilayah/:kode/angka/:id/tarik": async (req, env, ctx, p) => {
    const { akun, kode } = await mulai(env, p);
    return hasil(await hak.wilayahAngkaTarik(env, akun, kode, nomor(p.params.id), await alasanWajib(req)));
  },

  // PDF maks 5 MB. ?jenis=&judul=&tanggal=
  "POST /api/meti-wilayah/:kode/arsip": async (req, env, ctx, p) => {
    const { akun, kode } = await mulai(env, p), s = new URL(req.url).searchParams;
    const jenis = pilih(s.get("jenis"), hak.WILAYAH_DOKUMEN), judul = teks(s.get("judul"), 200, { wajib: true }), tanggal = s.get("tanggal") ? tgl(s.get("tanggal")) : null;
    if (judul.length < 3) throw SALAH();
    await hak.wilayahDokumenBoleh(env, akun, kode, jenis); // sebelum membaca badan besar
    if (!env.BERKAS) return gagal("layanan");
    const data = await bacaBiner(req, MAKS_PDF);
    if (!isPdf(data)) return gagal("masukan_salah");
    const kunci = `wilayah-dok/${kode}/${acak(16)}.pdf`;
    return simpanBerkas(env, kunci, data, "application/pdf", () => hak.wilayahDokumenBaru(env, akun, kode, { jenis, judul, tanggal, kunci, ukuran: data.length }));
  },
  "POST /api/meti-wilayah/:kode/arsip/:id/tarik": async (req, env, ctx, p) => {
    const { akun, kode } = await mulai(env, p);
    return hasil(await hak.wilayahDokumenTarik(env, akun, kode, nomor(p.params.id), await alasanWajib(req)));
  },
  "GET /api/meti-wilayah/arsip/:id": async (req, env, ctx, p) => {
    const { akun } = await mulai(env, p, false);
    const x = await hak.wilayahDokumenBerkas(env, akun, nomor(p.params.id));
    const o = x?.kunci && (await env.BERKAS?.get(x.kunci));
    return o ? berkas(o, "application/pdf", x.judul + ".pdf", false) : gagal("tidak_ditemukan");
  },

  /* isu daerah (butir 56): usulan, audiensi, jawaban, hasil */
  "POST /api/meti-wilayah/:kode/isu": async (req, env, ctx, p) => {
    const { akun, kode } = await mulai(env, p);
    const r = await hak.wilayahIsuSimpan(env, akun, kode, null, periksaIsu(await bacaBody(req, 16384)));
    return ok({ id: r.id }, 201);
  },
  "PATCH /api/meti-wilayah/:kode/isu/:id": async (req, env, ctx, p) => {
    const { akun, kode } = await mulai(env, p);
    return hasil(await hak.wilayahIsuSimpan(env, akun, kode, nomor(p.params.id), periksaIsu(await bacaBody(req, 16384), true)));
  },
  "POST /api/meti-wilayah/:kode/isu/:id/tarik": async (req, env, ctx, p) => {
    const { akun, kode } = await mulai(env, p);
    return hasil(await hak.wilayahIsuTarik(env, akun, kode, nomor(p.params.id), await alasanWajib(req)));
  },

  /* muat massal wilayah (tabel muatan 0080): pratinjau, simpan, batalkan. Hanya admin pusat. */
  "GET /api/admin/muat/wilayah": async (req, env, ctx, p) => json({ baris: await hak.muatanDaftar(env, perlu(p, ADM), "wilayah") }, 200, PRIVAT),
  "POST /api/admin/muat/wilayah": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), isi = await bacaMuatan(req);
    if (!isi) return gagal("masukan_salah", 422);
    if ((await hak.catatLaju(env, "koreksi:wl" + akun.id, 3600)) > 200) return gagal("laju_terlampaui");
    const ada = new Set(await hak.wilayahMuatAda(env, akun)), galat = [], ganda = [], sah = [];
    isi.b.baris.forEach((x, i) => {
      let d;
      try { d = periksaMuat(x); } catch (e) { if (!(e instanceof Galat)) throw e; return galat.push({ baris: i + 1, medan: [x?.jenis ?? "jenis"] }); }
      const k = hak.wilayahMuatKunci(d);
      if (ada.has(k)) return ganda.push(i + 1);
      ada.add(k); sah.push(d);
    });
    return balasMuatan(isi.b, { galat, ganda, sah }, (baris) => hak.wilayahMuat(env, akun, isi.m, baris));
  },
  "POST /api/admin/muat/wilayah/:id/batal": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    return json(await hak.wilayahMuatBatal(env, akun, nomor(p.params.id)), 200, PRIVAT);
  },
};
