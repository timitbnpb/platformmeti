// pengurus.js: jabatan menurut SK, komitmen, usul kursi, nonaktif dan berhenti, pemeriksaan basis anggota
// (0087, SURAT-ANGGOTA-UNIT.md §7). D1 hanya lewat hak.js.
import * as hak from "./hak.js";
import { bentukBasis } from "./direktori.js";
import { ADM, angka, MASUK, periksa, pilih, RE_ID, salahMedan, tanggal, teks } from "./unit.js";
import { bacaBody, gagal, json, perlu, PRIVAT } from "./util.js";

export const TEKS_KOMITMEN = "Saya bersedia menjalankan tugas jabatan ini sesuai AD/ART, hadir dalam rapat, melaporkan pekerjaan, menjaga kerahasiaan, dan menyatakan bila ada benturan kepentingan.";
const MAKS = 999999999999;
const hariIni = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const laju = async (env, akun) => (await hak.catatLaju(env, "koreksi:pg" + akun.id, 3600)) > 300;
const ok = (ada, data = { ok: true }, status = 200) => (ada ? json(data, status, PRIVAT) : gagal("konflik"));
const tulis = (peran, fn, maks = 8192) => async (req, env, ctx, p) => {
  const akun = perlu(p, peran);
  if (p.params.id !== undefined && !RE_ID.test(p.params.id)) return gagal("tidak_ditemukan");
  if (await laju(env, akun)) return gagal("laju_terlampaui");
  return fn({ env, akun, id: Number(p.params.id), b: await bacaBody(req, maks) });
};

/* ---------- butir 16: data ganda, kosong, meragukan ---------- */
const normal = (s) => String(s ?? "").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const KOSONG = ["jenis", "status", "instansi", "surel", "telepon"];
/** Murni. Masukan baris basis (bentukBasis); keluaran id saja, datanya sudah ada di GET /api/admin/anggota-basis. */
export function periksaBasis(baris) {
  const aktif = baris.filter((b) => b.tanda !== "hapus" && !b.ganda_dari);
  const ganda = [];
  for (const [dasar, kunci] of [["no_anggota", (b) => normal(b.no_anggota)], ["surel", (b) => String(b.surel ?? "").trim().toLowerCase()],
    ["telepon", (b) => String(b.telepon ?? "").replace(/\D/g, "").replace(/^62/, "0")], ["nama", (b) => normal(b.nama) && normal(b.nama) + "|" + b.jenis]]) {
    const kel = new Map();
    for (const b of aktif) { const k = kunci(b); if (k) kel.set(k, [...(kel.get(k) ?? []), b.id]); }
    for (const id of kel.values()) if (id.length > 1) ganda.push({ dasar, id });
  }
  const kosong = aktif.map((b) => ({ id: b.id, medan: KOSONG.filter((k) => !b[k]) })).filter((x) => x.medan.length);
  const meragukan = aktif.filter((b) => b.tanda || b.status === "tidak-ditemukan").map((b) => ({ id: b.id, alasan: b.tanda || b.status }));
  return { jumlah: aktif.length, ganda, kosong, meragukan };
}

const JABATAN = { unit: teks(2, 80), jabatan: teks(2, 120), akun_id: angka(1, MAKS), nama: teks(2, 160), mulai: tanggal, selesai: tanggal, urut: angka(0, 9999) };

export const rute = {
  "GET /api/admin/anggota-basis/periksa": async (req, env, ctx, p) => json(periksaBasis((await hak.basisSemua(env, perlu(p, ADM))).map(bentukBasis)), 200, PRIVAT),

  "GET /api/pengurus/bagan": async (req, env, ctx, p) => json({ per: hariIni(), baris: await hak.jabatanBagan(env, perlu(p, MASUK)) }, 200, PRIVAT),
  "GET /api/pengurus/jabatan": async (req, env, ctx, p) => json({ baris: await hak.jabatanDaftar(env, perlu(p, ADM)) }, 200, PRIVAT),
  "GET /api/pengurus/jabatan/saya": async (req, env, ctx, p) => json({ komitmen: TEKS_KOMITMEN, baris: await hak.jabatanSendiri(env, perlu(p, MASUK)) }, 200, PRIVAT),
  // { sk_id, baris: [{ unit, jabatan, mulai, selesai?, akun_id? | nama?, urut? }] }. Tanpa akun_id dan nama = kursi kosong.
  "POST /api/pengurus/jabatan": tulis(ADM, async ({ env, akun, b }) => {
    if (!Number.isInteger(b.sk_id) || b.sk_id < 1 || !Array.isArray(b.baris) || !b.baris.length || b.baris.length > 100 || Object.keys(b).length > 2) return salahMedan(["sk_id", "baris"]);
    const galat = [], sah = [];
    b.baris.forEach((x, i) => {
      const { d, medan } = periksa(JABATAN, x, { wajib: ["unit", "jabatan", "mulai"] });
      if (d.selesai && d.mulai && d.selesai < d.mulai) medan.push("selesai");
      if (medan.length) galat.push({ baris: i + 1, medan }); else sah.push(d);
    });
    if (galat.length) return salahMedan(["baris"], { galat });
    return json({ jumlah: await hak.jabatanTambah(env, akun, b.sk_id, sah) }, 201, PRIVAT);
  }, 65536),
  "PATCH /api/pengurus/jabatan/:id": tulis(ADM, async ({ env, akun, id, b }) => {
    const { d, medan } = periksa({ selesai: tanggal, urut: angka(0, 9999), batal: (v) => (v === true ? 1 : v === false ? 0 : undefined) }, b, { takKosong: ["urut", "batal"] });
    if (medan.length || !Object.keys(d).length) return salahMedan(medan);
    return (await hak.jabatanUbah(env, akun, id, d)) ? json({ ok: true }, 200, PRIVAT) : gagal("tidak_ditemukan");
  }),
  "POST /api/pengurus/jabatan/:id/komitmen": tulis(MASUK, async ({ env, akun, id, b }) => {
    if (b.setuju !== true || Object.keys(b).length > 1) return salahMedan(["setuju"]);
    return ok(await hak.komitmenSetuju(env, akun, id, TEKS_KOMITMEN));
  }),

  "POST /api/pengurus/usul": tulis(MASUK, async ({ env, akun, b }) => {
    const { d, medan } = periksa({ jenis: pilih(["kursi", "komite"]), unit: teks(2, 80), nama: teks(3, 160), alasan: teks(10, 1000, true) }, b, { wajib: ["jenis", "nama", "alasan"] });
    return medan.length ? salahMedan(medan) : json({ id: await hak.usulKursiBuat(env, akun, d) }, 201, PRIVAT);
  }),
  "GET /api/pengurus/usul/saya": async (req, env, ctx, p) => json({ baris: await hak.usulKursiSaya(env, perlu(p, MASUK)) }, 200, PRIVAT),
  "GET /api/pengurus/usul": async (req, env, ctx, p) => json({ baris: await hak.usulKursiSemua(env, perlu(p, ADM)) }, 200, PRIVAT),
  "POST /api/pengurus/usul/:id/tarik": tulis(MASUK, async ({ env, akun, id }) => ok(await hak.usulKursiTarik(env, akun, id))),
  "PATCH /api/pengurus/usul/:id": tulis(ADM, async ({ env, akun, id, b }) => {
    const { d, medan } = periksa({ status: pilih(["ditinjau", "diterima", "ditolak"]), putusan: teks(5, 1000, true) }, b, { wajib: ["status"] });
    if (d.status !== "ditinjau" && !d.putusan) medan.push("putusan");
    return medan.length ? salahMedan(medan) : ok(await hak.usulKursiPutus(env, akun, id, d.status, d.putusan ?? null));
  }),

  "GET /api/admin/anggota-putusan": async (req, env, ctx, p) => json({ baris: await hak.putusanSemua(env, perlu(p, ADM)) }, 200, PRIVAT),
  "POST /api/admin/anggota-putusan": tulis(ADM, async ({ env, akun, b }) => {
    const { d, medan } = periksa({ anggota_id: teks(1, 80), jenis: pilih(["nonaktif", "berhenti"]), alasan: teks(10, 1000, true), batas_keberatan: tanggal }, b, { wajib: ["anggota_id", "jenis", "alasan", "batas_keberatan"] });
    // Tenggat keberatan paling sedikit 7 hari sejak diberitahukan.
    if (d.batas_keberatan && d.batas_keberatan < new Date(Date.parse(hariIni()) + 7 * 86400e3).toISOString().slice(0, 10)) medan.push("batas_keberatan");
    if (medan.length) return salahMedan(medan);
    const id = await hak.putusanBuat(env, akun, d);
    return id ? json({ id }, 201, PRIVAT) : gagal("tidak_ditemukan");
  }),
  "PATCH /api/admin/anggota-putusan/:id": tulis(ADM, async ({ env, akun, id, b }) => {
    const { d, medan } = periksa({ status: pilih(["ditetapkan", "dibatalkan"]), putusan: teks(5, 1000, true) }, b, { wajib: ["status", "putusan"] });
    return medan.length ? salahMedan(medan) : ok(await hak.putusanPutus(env, akun, id, d.status, d.putusan));
  }),
  "GET /api/keanggotaan/keputusan-saya": async (req, env, ctx, p) => {
    const akun = perlu(p, MASUK), [baris, anggota] = await Promise.all([hak.putusanSaya(env, akun), hak.terkaitAnggota(env, akun)]);
    return json({ baris, anggota }, 200, PRIVAT);
  },
  "POST /api/keanggotaan/berhenti": tulis(MASUK, async ({ env, akun, b }) => {
    const { d, medan } = periksa({ alasan: teks(10, 1000, true) }, b, { wajib: ["alasan"] });
    if (medan.length) return salahMedan(medan);
    const id = await hak.berhentiAjukan(env, akun, d.alasan);
    return id ? json({ id }, 201, PRIVAT) : gagal("tidak_ditemukan");
  }),
  "POST /api/keanggotaan/keputusan/:id/keberatan": tulis(MASUK, async ({ env, akun, id, b }) => {
    const { d, medan } = periksa({ keberatan: teks(10, 2000, true) }, b, { wajib: ["keberatan"] });
    return medan.length ? salahMedan(medan) : ok(await hak.keberatanAjukan(env, akun, id, d.keberatan));
  }),
};
