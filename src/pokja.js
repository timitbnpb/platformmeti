// pokja.js (0070): kelompok kerja. D1 hanya lewat hak.js.
import * as hak from "./hak.js";
import { adaMetadata, disposisi } from "./agenda.js";
import { hanyaKunci, pilih, teks } from "./portal.js";
import { CT_SETORAN, tipeSetoran } from "./setoran.js";
import { acak, bacaBody, formTerbatas, Galat, gagal, json, perlu, PRIVAT } from "./util.js";

const ADM = ["admin", "super"], RE_ID = /^\d{1,12}$/;
export const MAKS_DOK_POKJA = 10 * 1024 * 1024;
const NONAKTIF = () => json({ galat: "Fitur belum aktif.", kode: "fitur_belum_aktif" }, 503, PRIVAT);
const SALAH = () => new Galat("masukan_salah", 422);
const id = (v) => { if (!RE_ID.test(v)) throw new Galat("tidak_ditemukan", 404); return Number(v); };
const lajuLewat = async (env, akun) => (await hak.catatLaju(env, "koreksi:pj" + akun.id, 3600)) > 120;
const tanggalSah = (v) => { if (typeof v !== "string" || !/^\d{4}-\d\d-\d\d$/.test(v) || Number.isNaN(Date.parse(v)) || new Date(v).toISOString().slice(0, 10) !== v) throw SALAH(); return v; };
// jawaban seragam untuk hasil hak: null = tabel belum ada
const jawab = (r, status = 200) => (!r ? NONAKTIF() : r.tidakAda ? gagal("tidak_ditemukan") : r.dilarang ? gagal("dilarang") : r.beku || r.ubah === 0 ? gagal("konflik", 409) : json(r, status, PRIVAT));

async function simpanPokja(req, env, p, pid) {
  const akun = perlu(p, ADM), b = await bacaBody(req, 8192);
  hanyaKunci(b, ["nama", "uraian", "bidang", "aktif"]);
  const d = { nama: teks(b.nama, 120, { wajib: true }), uraian: teks(b.uraian, 1500, { baris: true, wajib: true }), bidang: pilih(b.bidang, hak.POKJA_BIDANG), aktif: b.aktif !== false };
  if (d.nama.length < 3 || d.uraian.length < 5) throw SALAH();
  return jawab(await hak.pokjaSimpan(env, akun, pid, d), pid == null ? 201 : 200);
}
async function simpanRapat(req, env, p, rid) {
  const akun = perlu(p), pid = id(p.params.id), b = await bacaBody(req, 65536);
  hanyaKunci(b, ["tanggal", "hadir", "isi", "keputusan"]);
  const d = { tanggal: tanggalSah(b.tanggal), hadir: teks(b.hadir, 2000, { baris: true, wajib: true }), isi: teks(b.isi, 8000, { baris: true, wajib: true }), keputusan: teks(b.keputusan, 3000, { baris: true }) || null };
  if (d.hadir.length < 2 || d.isi.length < 5) throw SALAH();
  if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
  return jawab(await hak.pokjaRapatSimpan(env, akun, pid, rid, d), rid == null ? 201 : 200);
}

export const rute = {
  "GET /api/pokja": async (req, env, ctx, p) => {
    const r = await hak.pokjaDaftar(env, perlu(p));
    return r ? json({ baris: r }, 200, PRIVAT) : NONAKTIF();
  },
  "GET /api/pokja/:id": async (req, env, ctx, p) => jawab(await hak.pokjaRuang(env, perlu(p), id(p.params.id))),
  "POST /api/pokja/:id/gabung": async (req, env, ctx, p) => {
    const akun = perlu(p), pid = id(p.params.id);
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    return jawab(await hak.pokjaGabung(env, akun, pid), 201);
  },
  "POST /api/pokja/:id/anggota/:akun": async (req, env, ctx, p) => {
    const akun = perlu(p), pid = id(p.params.id), sasaran = id(p.params.akun), b = await bacaBody(req, 256);
    hanyaKunci(b, ["aksi"]);
    return jawab(await hak.pokjaAtur(env, akun, pid, sasaran, pilih(b.aksi, ["setujui", "tolak", "keluarkan", ...hak.POKJA_PERAN])));
  },
  // multipart: judul + berkas
  "POST /api/pokja/:id/dokumen": async (req, env, ctx, p) => {
    const akun = perlu(p), pid = id(p.params.id);
    if (!env.BERKAS) return gagal("layanan");
    if (Number(req.headers.get("content-length")) > MAKS_DOK_POKJA + 65536) throw new Galat("terlalu_besar");
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const u = await hak.pokjaBolehUnggah(env, akun, pid); // hak dicek sebelum badan dibaca atau R2 ditulis
    if (!u) return gagal("tidak_ditemukan");
    if (!/^multipart\/form-data/i.test(req.headers.get("content-type") || "")) return gagal("masukan_salah", 415);
    if ((await hak.catatLaju(env, "koreksi:pjd" + akun.id, 3600)) > 30) return gagal("laju_terlampaui");
    const f = Object.fromEntries(await formTerbatas(req, MAKS_DOK_POKJA + 65536));
    hanyaKunci(f, ["judul", "berkas"]);
    const judul = teks(f.judul, 160, { wajib: true }), berkas = f.berkas;
    if (judul.length < 3 || !berkas || typeof berkas === "string" || !berkas.size) throw SALAH();
    if (berkas.size > MAKS_DOK_POKJA) throw new Galat("terlalu_besar");
    const badan = new Uint8Array(await berkas.arrayBuffer()), tipe = tipeSetoran(badan, berkas.name || "");
    if (!tipe) return gagal("masukan_salah", 415);
    if (["png", "jpg", "webp"].includes(tipe) && adaMetadata(badan, tipe)) throw SALAH();
    const kunci = `pokja/${acak(16)}.${tipe}`;
    await env.BERKAS.put(kunci, badan, { httpMetadata: { contentType: CT_SETORAN[tipe] } });
    let r;
    try { r = await hak.pokjaDokBuat(env, akun, pid, { judul, kunci, tipe, ukuran: badan.length }); }
    catch (e) { await env.BERKAS.delete(kunci).catch(() => {}); throw e; }
    if (!r || r.tidakAda || r.penuh) await env.BERKAS.delete(kunci).catch(() => {});
    return r?.penuh ? gagal("jatah_penuh") : jawab(r, 201);
  },
  "GET /api/pokja/:id/dokumen/:dok": async (req, env, ctx, p) => {
    const r = await hak.pokjaDokBerkas(env, perlu(p), id(p.params.id), id(p.params.dok));
    const o = r && env.BERKAS && (await env.BERKAS.get(r.kunci));
    if (!o) return gagal("tidak_ditemukan");
    return new Response(o.body, { headers: { ...PRIVAT, "content-type": CT_SETORAN[r.tipe], "content-disposition": disposisi(`${r.judul}.${r.tipe}`), "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; sandbox" } });
  },
  "POST /api/pokja/:id/rapat": async (req, env, ctx, p) => simpanRapat(req, env, p, null),
  "POST /api/pokja/:id/rapat/:rapat": async (req, env, ctx, p) => simpanRapat(req, env, p, id(p.params.rapat)),
  "POST /api/pokja/:id/rapat/:rapat/sahkan": async (req, env, ctx, p) => jawab(await hak.pokjaRapatSahkan(env, perlu(p), id(p.params.id), id(p.params.rapat))),
  "GET /api/admin/pokja": async (req, env, ctx, p) => {
    const r = await hak.pokjaAdmin(env, perlu(p, ADM));
    return r ? json({ baris: r }, 200, PRIVAT) : NONAKTIF();
  },
  "POST /api/admin/pokja": async (req, env, ctx, p) => simpanPokja(req, env, p, null),
  "POST /api/admin/pokja/:id": async (req, env, ctx, p) => simpanPokja(req, env, p, id(p.params.id)),
};
