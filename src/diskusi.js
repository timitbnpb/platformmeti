// diskusi.js: diskusi artikel (0064): suka, komentar, balasan, lapor, moderasi. Rute tipis: validasi, batas laju, lalu hak.js.
import * as hak from "./hak.js";
import { hanyaKunci, pilih, teks } from "./portal.js";
import { bacaGabung } from "./isian_saji.js";
import { bacaBody, Galat, gagal, json, perlu, PRIVAT } from "./util.js";

const ADM = ["admin", "super"];
export const DISKUSI_JENIS = ["berita", "siaran", "isu", "regulasi", "proyek"];
const SALAH = () => new Galat("masukan_salah", 422);
const RE_SASARAN = /^[A-Za-z0-9_.-]{1,100}$/;
const POTRET = { berita: "berita", siaran: "siaran_pers", isu: "isu", regulasi: "regulasi", proyek: "proyek" };
// Sasaran harus ada di data publik. Dipanggil hanya saat menulis, sesudah batas laju. Data tak terbaca = cukup pola id.
// ponytail: berkas sampai ~600 KB diurai per tulisan; simpan Set id per isolat bila CPU jadi masalah.
const adaSasaran = async (env, req, akun, jenis, id) => {
  if ((await bacaGabung(env, req, POTRET[jenis]))?.baris?.some((x) => x.id === id) ?? true) return true;
  // siaran terbitan admin tidak ada di berkas statis (public/siaran_umum.js butirAdmin)
  return jenis === "siaran" && (await hak.baca(env, akun, "berita_meti", { where: { ref: id } }).catch(() => [])).some((r) => Number(r.terbit) === 1);
};
const laju = async (env, kunci, akun) => (await hak.catatLaju(env, "koreksi:" + kunci + akun.id, 3600));
const jenisSah = (v) => pilih(v, DISKUSI_JENIS);
const sasaranSah = (v) => { if (typeof v !== "string" || !RE_SASARAN.test(v)) throw SALAH(); return v; };
const isiSah = (v) => { const s = teks(v, 2000, { baris: true, wajib: true }); if (s.length < 2) throw SALAH(); return s; };
const halSah = (v) => Math.min(Math.max(Math.trunc(Number(v)) || 1, 1), 10000);
const nomor = (v) => (/^\d{1,12}$/.test(v) ? Number(v) : null);
const ok = (d, status = 200) => json(d, status, PRIVAT);
const tidakAda = () => gagal("tidak_ditemukan");

async function badan(req, kunci) {
  const b = await bacaBody(req, 8192);
  hanyaKunci(b, kunci);
  return b;
}
const boolSah = (v) => { if (typeof v !== "boolean") throw SALAH(); return v; };

export const rute = {
  "GET /api/diskusi/hitung": async (req, env, ctx, p) => {
    const akun = perlu(p), q = new URL(req.url).searchParams;
    const ids = [...new Set((q.get("id") ?? "").split(","))];
    if (ids.length > 50) throw SALAH();
    return ok({ hitung: await hak.diskusiHitung(env, akun, jenisSah(q.get("jenis")), ids.map(sasaranSah)) });
  },
  "GET /api/diskusi/ringkas": async (req, env, ctx, p) => ok(await hak.diskusiRingkas(env, perlu(p))),
  "GET /api/diskusi": async (req, env, ctx, p) => {
    const akun = perlu(p), q = new URL(req.url).searchParams;
    return ok(await hak.diskusiBaca(env, akun, jenisSah(q.get("jenis")), sasaranSah(q.get("id")), pilih(q.get("urut") || "baru", ["baru", "suka"]), halSah(q.get("hal"))));
  },
  "POST /api/diskusi/suka": async (req, env, ctx, p) => {
    const akun = perlu(p), b = await badan(req, ["jenis", "id", "suka"]);
    const jenis = jenisSah(b.jenis), id = sasaranSah(b.id), suka = boolSah(b.suka);
    if ((await laju(env, "dk", akun)) > 300) return gagal("laju_terlampaui");
    if (suka && !(await adaSasaran(env, req, akun, jenis, id))) return tidakAda();
    return ok(await hak.diskusiSuka(env, akun, jenis, id, suka));
  },
  "POST /api/diskusi/komentar": async (req, env, ctx, p) => {
    const akun = perlu(p), b = await badan(req, ["jenis", "id", "isi", "induk"]);
    const jenis = jenisSah(b.jenis), id = sasaranSah(b.id), isi = isiSah(b.isi);
    if (b.induk != null && !(Number.isInteger(b.induk) && b.induk > 0)) throw SALAH();
    if ((await laju(env, "ds", akun)) > 20) return gagal("laju_terlampaui");
    if (b.induk == null && !(await adaSasaran(env, req, akun, jenis, id))) return tidakAda(); // balasan: induknya sudah membuktikan sasaran
    const r = await hak.diskusiTulis(env, akun, jenis, id, isi, b.induk ?? null);
    return r ? ok(r, 201) : tidakAda();
  },
  "PUT /api/diskusi/komentar/:id": async (req, env, ctx, p) => {
    const akun = perlu(p), id = nomor(p.params.id);
    const isi = isiSah((await badan(req, ["isi"])).isi);
    if ((await laju(env, "du", akun)) > 60) return gagal("laju_terlampaui");
    const r = id && (await hak.diskusiSunting(env, akun, id, isi));
    return r === "ok" ? ok({ ok: true }) : r === "lewat" ? gagal("konflik") : tidakAda();
  },
  "DELETE /api/diskusi/komentar/:id": async (req, env, ctx, p) => {
    const akun = perlu(p), id = nomor(p.params.id);
    return id && (await hak.diskusiHapus(env, akun, id)) ? ok({ ok: true }) : tidakAda();
  },
  "POST /api/diskusi/komentar/:id/suka": async (req, env, ctx, p) => {
    const akun = perlu(p), id = nomor(p.params.id);
    const suka = boolSah((await badan(req, ["suka"])).suka);
    if ((await laju(env, "dk", akun)) > 300) return gagal("laju_terlampaui");
    const r = id && (await hak.diskusiSukaKomentar(env, akun, id, suka));
    return r ? ok(r) : tidakAda();
  },
  "POST /api/diskusi/komentar/:id/lapor": async (req, env, ctx, p) => {
    const akun = perlu(p), id = nomor(p.params.id);
    const alasan = teks((await badan(req, ["alasan"])).alasan, 300, { wajib: true });
    if (alasan.length < 5) throw SALAH();
    if ((await laju(env, "dl", akun)) > 20) return gagal("laju_terlampaui");
    return id && (await hak.diskusiLapor(env, akun, id, alasan)) ? ok({ ok: true }) : tidakAda();
  },
  "GET /api/admin/diskusi": async (req, env, ctx, p) =>
    ok(await hak.diskusiAntrean(env, perlu(p, ADM), halSah(new URL(req.url).searchParams.get("hal")))),
  // {sembunyi: boolean, alasan}: alasan wajib saat menyembunyikan. Sudah diputus = 409.
  "POST /api/admin/diskusi/:id": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), id = nomor(p.params.id), b = await badan(req, ["sembunyi", "alasan"]);
    const sembunyi = boolSah(b.sembunyi), alasan = teks(b.alasan, 500);
    if (sembunyi && (!alasan || alasan.length < 3)) throw SALAH();
    if (!id) return tidakAda();
    return (await hak.diskusiTinjau(env, akun, id, sembunyi, alasan)) ? ok({ ok: true }) : gagal("konflik");
  },
};
