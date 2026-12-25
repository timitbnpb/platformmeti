// tindak_lanjut.js: rute butir 9, 43, 44, 46, 89, 94 (RANCANGAN-INDUK-100; SURAT-ANGGOTA-UNIT.md §8). D1 hanya lewat hak.js.
import * as hak from "./hak.js";
import { UNIT_KODE } from "../public/inti/unit.js";
import { bacaBody, gagal, json, perlu, PRIVAT, RE_EMAIL } from "./util.js";
import { ADM, lajuLewat, MASUK, periksa, pilih, RE_ID, salahMedan, tanggal, teks } from "./unit.js";

export const TANDA_DRAF = "[Draf otomatis, tulis ulang sebelum terbit]";
const SUMBER = ["notulen", "rapat", "acara", "mou", "lain"];
const JENIS_SASARAN = ["berita", "siaran", "isu", "regulasi", "proyek"];
const surel = (v) => (v == null || v === "" ? null : typeof v === "string" && v.length <= 200 && RE_EMAIL.test(v) ? v : undefined);
const kode = (maks) => (v) => (v == null || v === "" ? null : typeof v === "string" && v.length <= maks && /^[A-Za-z0-9_.:-]+$/.test(v) ? v : undefined);
const idSah = (p) => (RE_ID.test(p.params.id) ? Number(p.params.id) : null);
const hariIni = (kini = Date.now()) => new Date(kini + 7 * 3600e3).toISOString().slice(0, 10);
const tidakAda = () => gagal("tidak_ditemukan");

/** Baca badan, periksa medan, batasi laju. [akun, d] atau Response galat. */
async function masukan(req, env, p, spek, wajib, peran = MASUK) {
  const akun = perlu(p, peran);
  if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
  const { d, medan } = periksa(spek, await bacaBody(req, 16384), { wajib });
  return medan.length ? salahMedan(medan) : [akun, d];
}

/** Murni (butir 44). program: baris proker + riwayat [{ke, waktu}] + bukti. Bulan tanpa data: ada_data false, angka null (bukan nol). */
export function hitungRapor(program, bulan, kini = Date.now()) {
  const hari = (detik) => hariIni(detik * 1000);
  const [t, b] = bulan.split("-").map(Number);
  const awal = bulan + "-01", akhir = new Date(Date.UTC(t, b, 0)).toISOString().slice(0, 10), sekarang = hariIni(kini);
  const unit = new Map();
  if (awal <= sekarang) for (const p of program) {
    const riwayat = p.riwayat.filter((r) => hari(r.waktu) <= akhir);
    const status = riwayat.at(-1)?.ke ?? (!p.riwayat.length && hari(p.waktu) <= akhir ? p.status : null);
    if (!status || status === "usulan" || status === "batal") continue;
    const tuntas = status === "selesai" && riwayat.some((r, i) => r.ke === "selesai" && riwayat[i - 1]?.ke !== "selesai" && hari(r.waktu) >= awal);
    // bulan berjalan: tenggat hari ini belum terlambat; bulan tertutup: tenggat sampai hari terakhir
    const telat = status !== "selesai" && p.selesai != null && (akhir < sekarang ? p.selesai <= akhir : p.selesai < sekarang);
    const berisi = tuntas || telat || (p.selesai >= awal && p.selesai <= akhir) || riwayat.some((r) => hari(r.waktu) >= awal);
    if (!berisi) continue;
    const u = unit.get(p.unit) ?? unit.set(p.unit, { unit: p.unit, selesai: [], terlambat: [], tanpa_bukti: [] }).get(p.unit);
    const butir = { id: p.id, judul: p.judul, tenggat: p.selesai };
    if (tuntas) u.selesai.push(butir);
    if (tuntas && !p.bukti) u.tanpa_bukti.push(butir);
    if (telat) u.terlambat.push(butir);
  }
  return { bulan, ada_data: unit.size > 0, unit: [...unit.values()] };
}

export const rute = {
  // { unit, judul, tenggat, pj, pj_surel?, sumber_jenis, sumber_id?, catatan? }: butir notulen atau tindak lanjut menjadi program kerja (9, 43)
  "POST /api/proker-tugas": async (req, env, ctx, p) => {
    const m = await masukan(req, env, p, { unit: pilih(UNIT_KODE), judul: teks(3, 200), tenggat: tanggal, pj: teks(2, 160), pj_surel: surel, sumber_jenis: pilih(SUMBER), sumber_id: kode(80), catatan: teks(1, 1000, true) },
      ["unit", "judul", "tenggat", "pj", "sumber_jenis"]);
    if (m instanceof Response) return m;
    const [akun, d] = m, pimpin = await hak.unitPimpin(env, akun), admin = ADM.includes(akun.peran);
    if (!admin && !pimpin.has(d.unit)) return gagal("dilarang");
    let pjAkun = null;
    if (d.pj_surel && !(pjAkun = await hak.akunSurel(env, akun, d.pj_surel))) return salahMedan(["pj_surel"]);
    if (await hak.tugasAda(env, akun, d)) return gagal("konflik");
    const r = await hak.prokerSimpan(env, akun, pimpin, null, { unit: d.unit, judul: d.judul, selesai: d.tenggat, catatan: d.catatan ?? null, status: admin ? "disahkan" : "usulan" });
    await hak.tugasPasang(env, akun, r.id, { ...d, pj_akun: pjAkun });
    return json({ id: r.id, status: admin ? "disahkan" : "usulan" }, 201, PRIVAT);
  },
  // ?sumber_jenis=&sumber_id=&saya=1
  "GET /api/proker-tugas": async (req, env, ctx, p) => {
    const akun = perlu(p, MASUK), q = new URL(req.url).searchParams;
    const { d, medan } = periksa({ sumber_jenis: pilih(SUMBER), sumber_id: kode(80), saya: pilih(["1"]) }, Object.fromEntries([...q].filter(([, v]) => v)));
    if (medan.length) return salahMedan(medan);
    const hari = hariIni();
    const baris = await hak.tugasDaftar(env, akun, await hak.unitPimpin(env, akun), { ...d, saya: !!d.saya });
    return json({ baris: baris.map((x) => ({ ...x, terlambat: !["selesai", "batal"].includes(x.status) && x.tenggat != null && x.tenggat < hari })) }, 200, PRIVAT);
  },
  // ?bulan=YYYY-MM&unit= (bawaan bulan berjalan WIB)
  "GET /api/proker-rapor": async (req, env, ctx, p) => {
    const akun = perlu(p, MASUK), q = new URL(req.url).searchParams;
    const bulan = q.get("bulan") || hariIni().slice(0, 7), unit = q.get("unit") || null;
    if (!/^20\d\d-(0[1-9]|1[0-2])$/.test(bulan) || (unit && !UNIT_KODE.includes(unit))) return salahMedan(["bulan"]);
    return json(hitungRapor(await hak.raporBahan(env, akun, unit), bulan), 200, PRIVAT);
  },

  "GET /api/percontohan": async (req, env, ctx, p) => {
    const akun = perlu(p, MASUK), unit = new URL(req.url).searchParams.get("unit") || null;
    if (unit && !UNIT_KODE.includes(unit)) return salahMedan(["unit"]);
    return json({ baris: await hak.percontohanDaftar(env, akun, await hak.unitPimpin(env, akun), unit) }, 200, PRIVAT);
  },
  "GET /api/percontohan/:id": async (req, env, ctx, p) => {
    const akun = perlu(p, MASUK), id = idSah(p);
    const r = id && (await hak.percontohanSatu(env, akun, await hak.unitPimpin(env, akun), id));
    return r ? json(r, 200, PRIVAT) : tidakAda();
  },
  "POST /api/percontohan": async (req, env, ctx, p) => {
    const m = await masukan(req, env, p, { unit: pilih(UNIT_KODE), judul: teks(3, 200), uraian: teks(10, 4000, true), lokasi: teks(2, 160) }, ["unit", "judul", "uraian"]);
    if (m instanceof Response) return m;
    return json(await hak.percontohanBuat(env, m[0], m[1]), 201, PRIVAT);
  },
  // { status, alasan? }: ditolak wajib beralasan
  "POST /api/percontohan/:id/status": async (req, env, ctx, p) => {
    const m = await masukan(req, env, p, { status: pilih(["dinilai", "dicoba", "selesai", "ditolak"]), alasan: teks(3, 1000, true) }, ["status"]);
    if (m instanceof Response) return m;
    const [akun, d] = m, id = idSah(p);
    if (d.status === "ditolak" && !d.alasan) return salahMedan(["alasan"]);
    const r = id && (await hak.percontohanStatus(env, akun, await hak.unitPimpin(env, akun), id, d));
    return r ? json(r, 200, PRIVAT) : tidakAda();
  },

  // { sumber: wilayah_laporan|risalah, id }: draf berita yang belum terbit (89). Sudah ada drafnya: ref yang sama.
  "POST /api/admin/berita-draf": async (req, env, ctx, p) => {
    const m = await masukan(req, env, p, { sumber: pilih(["wilayah_laporan", "risalah"]), id: (v) => (Number.isInteger(v) && v > 0 ? v : undefined) }, ["sumber", "id"], ADM);
    if (m instanceof Response) return m;
    const [akun, d] = m, s = await hak.drafSumber(env, akun, d.sumber, d.id);
    if (!s) return tidakAda();
    if (s.ref) return json({ ref: s.ref, baru: false }, 200, PRIVAT);
    const ref = "bm-" + Date.now() + String(Math.floor(Math.random() * 1000)).padStart(3, "0");
    await hak.tulis(env, akun, "berita_meti", "tambah", { jenis: "liputan_kegiatan", judul: s.judul.length < 5 ? "Kegiatan " + s.judul : s.judul, tanggal: s.tanggal, ringkasan: TANDA_DRAF,
      isi: `${TANDA_DRAF}\n\nTulis berita kegiatan "${s.judul}" (${s.tanggal}). Jangan memuat nama peserta atau isi rapat internal.`, terbit: 0 }, null, { ref });
    await hak.drafTautkan(env, akun, d.sumber, d.id, ref);
    return json({ ref, baru: true }, 201, PRIVAT);
  },

  "GET /api/tanya-pakar": async (req, env, ctx, p) => json(await hak.tanyaSaya(env, perlu(p, MASUK)), 200, PRIVAT),
  "GET /api/tanya-pakar/terjawab": async (req, env, ctx, p) => {
    const akun = perlu(p, MASUK), q = new URL(req.url).searchParams;
    const { d, medan } = periksa({ jenis: pilih(JENIS_SASARAN), sasaran_id: kode(100) }, Object.fromEntries(q), { wajib: ["jenis", "sasaran_id"] });
    return medan.length ? salahMedan(medan) : json({ baris: await hak.tanyaTerjawab(env, akun, d.jenis, d.sasaran_id) }, 200, PRIVAT);
  },
  "POST /api/tanya-pakar": async (req, env, ctx, p) => {
    const m = await masukan(req, env, p, { isi: teks(10, 2000, true), jenis: pilih(JENIS_SASARAN), sasaran_id: kode(100) }, ["isi"]);
    if (m instanceof Response) return m;
    const [akun, d] = m;
    if (!d.jenis !== !d.sasaran_id) return salahMedan(["sasaran_id"]);
    return json(await hak.tanyaBuat(env, akun, d), 201, PRIVAT);
  },
  "POST /api/tanya-pakar/:id/jawab": async (req, env, ctx, p) => {
    const m = await masukan(req, env, p, { isi: teks(10, 6000, true) }, ["isi"]);
    if (m instanceof Response) return m;
    const id = idSah(p), r = id && (await hak.tanyaJawab(env, m[0], id, m[1].isi));
    return r ? json(r, 201, PRIVAT) : tidakAda();
  },
  "GET /api/admin/tanya-pakar": async (req, env, ctx, p) => json({ baris: await hak.tanyaAntrean(env, perlu(p, ADM)) }, 200, PRIVAT),
  // { pakar_surel, batas }
  "POST /api/admin/tanya-pakar/:id/teruskan": async (req, env, ctx, p) => {
    const m = await masukan(req, env, p, { pakar_surel: surel, batas: tanggal }, ["pakar_surel", "batas"], ADM);
    if (m instanceof Response) return m;
    const [akun, d] = m, id = idSah(p);
    if (!d.pakar_surel || !d.batas || d.batas < hariIni()) return salahMedan([d.pakar_surel ? "batas" : "pakar_surel"]);
    const pakar = await hak.akunSurel(env, akun, d.pakar_surel);
    if (!pakar) return salahMedan(["pakar_surel"]);
    const r = id && (await hak.tanyaTeruskan(env, akun, id, pakar, d.batas));
    return r ? json(r, 200, PRIVAT) : tidakAda();
  },
  // { putusan: setuju|tolak, alasan? }
  "POST /api/admin/tanya-pakar/jawab/:id/putus": async (req, env, ctx, p) => {
    const m = await masukan(req, env, p, { putusan: pilih(["setuju", "tolak"]), alasan: teks(3, 500, true) }, ["putusan"], ADM);
    if (m instanceof Response) return m;
    const [akun, d] = m, id = idSah(p);
    if (d.putusan === "tolak" && !d.alasan) return salahMedan(["alasan"]);
    const r = id && (await hak.tanyaPutus(env, akun, id, d.putusan, d.alasan));
    return r ? json(r, 200, PRIVAT) : tidakAda();
  },
};
