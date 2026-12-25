// proker.js: program kerja unit (0082, SURAT-ANGGOTA-UNIT.md). Tanpa anggaran. Pimpinan unit memperbarui programnya; pengesahan hanya admin. D1 hanya lewat hak.js.
import * as hak from "./hak.js";
import { disposisi, adaMetadata } from "./agenda.js";
import { PROKER_STATUS, UNIT_KODE } from "../public/inti/unit.js";
import { acak, bacaBiner, bacaBody, gagal, json, perlu, PRIVAT, tipeBerkas } from "./util.js";
import { ADM, angka, bacaMuatan, balasMuatan, lajuLewat, MASUK, periksa, periksaBaris, pilih, RE_ID, salahMedan, tanggal, tautan, teks } from "./unit.js";

const MAKS_BERKAS = 15 * 1024 * 1024;
const CT = { pdf: "application/pdf", jpg: "image/jpeg", png: "image/png", webp: "image/webp" };
const MEDAN = { unit: pilih(UNIT_KODE), judul: teks(3, 200), target: teks(1, 1000, true), ukuran: teks(1, 500, true), mulai: tanggal, selesai: tanggal,
  status: pilih(PROKER_STATUS), kemajuan: angka(0, 100), catatan: teks(1, 1000, true) };
const TAK_KOSONG = ["unit", "judul", "status", "kemajuan"];
const MUAT = (({ unit, judul, target, ukuran, mulai, selesai }) => ({ unit, judul, target, ukuran, mulai, selesai }))(MEDAN);
const urut = (d) => (d.mulai && d.selesai && d.selesai < d.mulai ? ["selesai"] : []);
const kunciGanda = (x) => x.unit + "|" + x.judul.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
const pimpinan = async (env, p, himpunan = MASUK) => { const akun = perlu(p, himpunan); return [akun, await hak.unitPimpin(env, akun)]; };
const nomor = (s) => (RE_ID.test(s) ? Number(s) : null);
const namaBersih = (s) => (s || "").replace(/[\u0000-\u001f\u007f/\\]/g, " ").trim().slice(0, 160);

async function simpan(req, env, p, id) {
  const [akun, pimpin] = await pimpinan(env, p);
  if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
  const { d, medan } = periksa(MEDAN, await bacaBody(req, 16384), { wajib: id == null ? ["unit", "judul"] : [], takKosong: TAK_KOSONG });
  medan.push(...urut(d));
  if (medan.length || !Object.keys(d).length) return salahMedan(medan);
  const r = await hak.prokerSimpan(env, akun, pimpin, id, d);
  return r ? json(r, id == null ? 201 : 200, PRIVAT) : gagal("tidak_ditemukan");
}

export const rute = {
  // ?unit=&status=&dari=YYYY-MM-DD&sampai=
  "GET /api/proker": async (req, env, ctx, p) => {
    const [akun, pimpin] = await pimpinan(env, p), q = new URL(req.url).searchParams;
    const { d, medan } = periksa({ unit: MEDAN.unit, status: MEDAN.status, dari: tanggal, sampai: tanggal }, Object.fromEntries([...q].filter(([, v]) => v)));
    if (medan.length) return salahMedan(medan);
    return json({ baris: await hak.prokerDaftar(env, akun, pimpin, d), pimpin: [...pimpin], admin: ADM.includes(akun.peran) }, 200, PRIVAT);
  },
  "GET /api/proker/:id": async (req, env, ctx, p) => {
    const [akun, pimpin] = await pimpinan(env, p), id = nomor(p.params.id);
    const r = id && (await hak.prokerSatu(env, akun, pimpin, id));
    if (!r) return gagal("tidak_ditemukan");
    return json({ ...r, bukti: r.bukti?.map((b) => ({ ...b, unduh: b.jenis === "berkas" ? `/api/proker/bukti/${b.id}` : null })) }, 200, PRIVAT);
  },
  "POST /api/proker": (req, env, ctx, p) => simpan(req, env, p, null),
  "PUT /api/proker/:id": (req, env, ctx, p) => (nomor(p.params.id) ? simpan(req, env, p, nomor(p.params.id)) : gagal("tidak_ditemukan")),
  // bukti tautan: { url, nama, tanggal?, keterangan? }
  "POST /api/proker/:id/bukti": async (req, env, ctx, p) => {
    const [akun, pimpin] = await pimpinan(env, p), id = nomor(p.params.id);
    if (!id) return gagal("tidak_ditemukan");
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const { d, medan } = periksa({ url: tautan, nama: teks(1, 160), tanggal, keterangan: teks(1, 500, true) }, await bacaBody(req, 8192), { wajib: ["url", "nama"] });
    if (medan.length) return salahMedan(medan);
    const r = await hak.prokerBuktiTambah(env, akun, pimpin, id, { ...d, jenis: "tautan" });
    return r ? json(r, 201, PRIVAT) : gagal("tidak_ditemukan");
  },
  // Badan mentah: PDF, atau JPEG, PNG, WebP tanpa EXIF; paling besar 15 MB. ?nama=&tanggal=&keterangan=
  "POST /api/proker/:id/berkas": async (req, env, ctx, p) => {
    const [akun, pimpin] = await pimpinan(env, p), id = nomor(p.params.id);
    if (!id) return gagal("tidak_ditemukan");
    if (!env.BERKAS) return gagal("layanan");
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    if (!(await hak.prokerBolehTulis(env, akun, pimpin, id))) return gagal("tidak_ditemukan");
    const q = new URL(req.url).searchParams;
    const { d, medan } = periksa({ nama: teks(1, 160), tanggal, keterangan: teks(1, 500, true) }, { nama: namaBersih(q.get("nama")) || "bukti", tanggal: q.get("tanggal"), keterangan: q.get("keterangan") });
    if (medan.length) return salahMedan(medan);
    const badan = await bacaBiner(req, MAKS_BERKAS);
    const tipe = tipeBerkas(badan)?.[1];
    if (!tipe) return gagal("masukan_salah", 415);
    if (tipe !== "pdf" && adaMetadata(badan, tipe)) return gagal("masukan_salah");
    const kunci = `proker/${acak(16)}.${tipe}`;
    await env.BERKAS.put(kunci, badan, { httpMetadata: { contentType: CT[tipe] } });
    let r;
    try { r = await hak.prokerBuktiTambah(env, akun, pimpin, id, { ...d, jenis: "berkas", kunci }); }
    catch (e) { await env.BERKAS.delete(kunci).catch(() => {}); throw e; }
    if (!r) { await env.BERKAS.delete(kunci).catch(() => {}); return gagal("tidak_ditemukan"); }
    return json(r, 201, PRIVAT);
  },
  "GET /api/proker/bukti/:id": async (req, env, ctx, p) => {
    const [akun, pimpin] = await pimpinan(env, p), id = nomor(p.params.id);
    const r = id && env.BERKAS && (await hak.prokerBerkas(env, akun, pimpin, id)), o = r && (await env.BERKAS.get(r.kunci));
    if (!o) return gagal("tidak_ditemukan");
    const tipe = r.kunci.split(".").pop();
    return new Response(o.body, { headers: { ...PRIVAT, "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; sandbox", "content-type": CT[tipe], "content-disposition": disposisi(r.nama.replace(/\.[a-z0-9]{1,5}$/i, "") + "." + tipe) } });
  },
  "DELETE /api/proker/bukti/:id": async (req, env, ctx, p) => {
    const [akun, pimpin] = await pimpinan(env, p), id = nomor(p.params.id);
    if (!id) return gagal("tidak_ditemukan");
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const r = await hak.prokerBuktiHapus(env, akun, pimpin, id);
    if (!r) return gagal("tidak_ditemukan");
    if (r.kunci && env.BERKAS) await env.BERKAS.delete(r.kunci).catch(() => {});
    return json({ ok: true }, 200, PRIVAT);
  },

  /* muat massal: status selalu "usulan"; baris yang unit dan judulnya sudah ada dilewati */
  "GET /api/admin/muat/proker": async (req, env, ctx, p) => json({ baris: await hak.muatanDaftar(env, perlu(p, ADM), "proker") }, 200, PRIVAT),
  "POST /api/admin/muat/proker": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), isi = await bacaMuatan(req);
    if (!isi) return salahMedan(["baris"]);
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const ada = (await hak.prokerKunci(env, akun)).map(kunciGanda);
    const hasil = periksaBaris(isi.b.baris, MUAT, { wajib: ["unit", "judul"] }, kunciGanda, ada, urut);
    return balasMuatan(isi.b, hasil, (sah) => hak.prokerMuat(env, akun, isi.m, sah));
  },
  "POST /api/admin/muat/proker/:id/batal": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), id = nomor(p.params.id);
    if (!id) return gagal("tidak_ditemukan");
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    // program yang sudah punya bukti atau riwayat berarti sudah disentuh (diubah terisi), jadi tidak ikut
    return json(await hak.muatanUnitBatal(env, akun, "proker", id, [["proker", "AND NOT EXISTS (SELECT 1 FROM proker_bukti b WHERE b.proker_id = proker.id)"]]), 200, PRIVAT);
  },
};
