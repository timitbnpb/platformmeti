// adart.js: AD/ART digital, catatan pasal, dan kewajiban organisasi (0082, SURAT-ANGGOTA-UNIT.md). Isinya hanya di D1. D1 hanya lewat hak.js.
import * as hak from "./hak.js";
import { aturanSah, KEWAJIBAN_KODE } from "../public/inti/unit.js";
import { bacaBody, gagal, json, perlu, PRIVAT } from "./util.js";
import { ADM, angka, bacaMuatan, balasMuatan, lajuLewat, MASUK, periksa, periksaBaris, pilih, RE_ID, salahMedan, tanggal, teks } from "./unit.js";

const nomor = (s) => (RE_ID.test(s) ? Number(s) : null);
const id = angka(1, 999999999999);
const bersih = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
const daftarId = (v) => (Array.isArray(v) && v.length <= 40 && v.every((x) => Number.isInteger(x) && x > 0) ? v : undefined);
const aturan = (v) => (v == null ? {} : aturanSah(v) ? v : undefined);
const MEDAN = {
  versi: { judul: teks(3, 200), tahun: angka(1999, 2100), status: pilih(["draf", "berlaku", "lama"]), keterangan: teks(1, 1000, true) },
  pasal: { versi_id: id, bagian: pilih(["AD", "ART"]), bab: teks(1, 160), pasal: angka(1, 300), judul: teks(1, 200), isi: teks(1, 12000, true), urut: angka(0, 100000) },
  catatan: { versi_id: id, judul: teks(3, 200), uraian: teks(3, 3000, true), pasal: daftarId, status: pilih(["terbuka", "selesai"]), putusan: teks(1, 2000, true) },
  kewajiban: { kode: pilih(KEWAJIBAN_KODE), judul: teks(3, 200), dasar: teks(1, 300), aturan, tanggal, selesai: tanggal, status: pilih(["terbuka", "selesai", "batal"]), bukti: teks(1, 600) },
};
const WAJIB = { versi: ["judul"], pasal: ["versi_id", "bagian", "pasal", "isi"], catatan: ["versi_id", "judul", "uraian"], kewajiban: ["kode", "judul"] };
const TAK_KOSONG = { versi: ["judul", "status"], pasal: ["versi_id", "bagian", "pasal", "isi", "urut"], catatan: ["versi_id", "judul", "uraian", "pasal", "status"], kewajiban: ["kode", "judul", "aturan", "status"] };

// :id = "baru" menambah; medan yang tidak dikirim tidak berubah.
const simpan = (jenis) => async (req, env, ctx, p) => {
  const akun = perlu(p, ADM), baru = p.params.id === "baru", no = nomor(p.params.id);
  if (!baru && !no) return gagal("tidak_ditemukan");
  if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
  const { d, medan } = periksa(MEDAN[jenis], await bacaBody(req, 32768), { wajib: baru ? WAJIB[jenis] : [], takKosong: TAK_KOSONG[jenis] });
  if (medan.length || !Object.keys(d).length) return salahMedan(medan);
  const r = await hak.adartSimpan(env, akun, jenis, baru ? null : no, d);
  return r ? json(r, baru ? 201 : 200, PRIVAT) : gagal("tidak_ditemukan");
};

/* muat massal: tiap jenis punya daftar, pratinjau/simpan, dan batalkan */
const muatan = (jenis, tambahan, proses) => ({
  [`GET /api/admin/muat/${jenis}`]: async (req, env, ctx, p) => json({ baris: await hak.muatanDaftar(env, perlu(p, ADM), jenis) }, 200, PRIVAT),
  [`POST /api/admin/muat/${jenis}`]: async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), isi = await bacaMuatan(req, tambahan);
    if (!isi) return salahMedan(["baris"]);
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    return proses(env, akun, isi);
  },
  [`POST /api/admin/muat/${jenis}/:id/batal`]: async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), no = nomor(p.params.id);
    if (!no) return gagal("tidak_ditemukan");
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    return json(await hak.muatanUnitBatal(env, akun, jenis, no, hak.ADART_BATAL[jenis]), 200, PRIVAT);
  },
});
const tanpa = (spek, ...k) => Object.fromEntries(Object.entries(spek).filter(([x]) => !k.includes(x)));
const RE_RUJUK = /^(AD|ART) ?(\d{1,3})$/;
const rujukan = (v) => (v == null ? [] : Array.isArray(v) && v.length <= 40 && v.every((x) => typeof x === "string" && RE_RUJUK.test(x)) ? v : undefined);

export const rute = {
  // ?versi=<id>. Akun biasa hanya versi berlaku, tanpa catatan.
  "GET /api/adart": async (req, env, ctx, p) => {
    const akun = perlu(p, MASUK), r = await hak.adartBaca(env, akun, nomor(new URL(req.url).searchParams.get("versi") || ""));
    return json({ ...r, boleh: { kelola: ADM.includes(akun.peran), catatan: ["pengurus", ...ADM].includes(akun.peran) } }, 200, PRIVAT);
  },
  "PUT /api/adart/versi/:id": simpan("versi"),
  "PUT /api/adart/pasal/:id": simpan("pasal"),
  "PUT /api/adart/catatan/:id": simpan("catatan"),
  "DELETE /api/adart/pasal/:id": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), no = nomor(p.params.id);
    if (!no) return gagal("tidak_ditemukan");
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    return (await hak.adartPasalHapus(env, akun, no)) ? json({ ok: true }, 200, PRIVAT) : gagal("tidak_ditemukan");
  },
  "GET /api/adart/kewajiban": async (req, env, ctx, p) => json({ baris: await hak.kewajibanDaftar(env, perlu(p, MASUK)), boleh: { kelola: ADM.includes(p.akun.peran) } }, 200, PRIVAT),
  "PUT /api/adart/kewajiban/:id": simpan("kewajiban"),

  // { versi: {judul, tahun?, keterangan?}, baris: [{bagian, bab?, pasal, judul?, isi, urut?}] } membuat versi draf baru
  ...muatan("adart", ["versi"], async (env, akun, { b, m }) => {
    const v = periksa(tanpa(MEDAN.versi, "status"), b.versi ?? {}, { wajib: ["judul"] });
    if (v.medan.length) return salahMedan(v.medan.map((k) => "versi." + k));
    const hasil = periksaBaris(b.baris, tanpa(MEDAN.pasal, "versi_id"), { wajib: ["bagian", "pasal", "isi"] }, (d) => d.bagian + d.pasal);
    return balasMuatan(b, hasil, (sah) => hak.adartMuat(env, akun, m, { tahun: null, keterangan: null, ...v.d }, sah.map((d, i) => ({ ...d, urut: d.urut ?? i }))));
  }),
  // { versi_id, baris: [{judul, uraian, pasal?: ["AD 29", "ART 14"]}] }
  ...muatan("catatan", ["versi_id"], async (env, akun, { b, m }) => {
    const r = Number.isInteger(b.versi_id) && b.versi_id > 0 && (await hak.adartRujukan(env, akun, b.versi_id));
    if (!r?.ada) return salahMedan(["versi_id"]);
    const peta = new Map(r.pasal.map((x) => [`${x.bagian} ${x.pasal}`, x.id]));
    const cari = (s) => peta.get(s.replace(RE_RUJUK, "$1 $2"));
    const hasil = periksaBaris(b.baris, { judul: MEDAN.catatan.judul, uraian: MEDAN.catatan.uraian, pasal: rujukan }, { wajib: ["judul", "uraian"], takKosong: ["pasal"] },
      (d) => bersih(d.judul), r.catatan.map((x) => bersih(x.judul)), (d) => ((d.pasal ?? []).every(cari) ? [] : ["pasal"]));
    return balasMuatan(b, hasil, (sah) => hak.catatanMuat(env, akun, m, sah.map((d) => ({ ...d, versi_id: b.versi_id, pasal: JSON.stringify((d.pasal ?? []).map(cari)) }))));
  }),
  // { baris: [{kode, judul, dasar?, aturan?, tanggal?, selesai?, bukti?}] }
  ...muatan("kewajiban", [], async (env, akun, { b, m }) => {
    const kunci = (d) => d.kode + bersih(d.judul);
    const hasil = periksaBaris(b.baris, tanpa(MEDAN.kewajiban, "status"), { wajib: ["kode", "judul"] }, kunci, (await hak.kewajibanDaftar(env, akun)).map(kunci));
    return balasMuatan(b, hasil, (sah) => hak.kewajibanMuat(env, akun, m, sah.map((d) => ({ ...d, aturan: d.aturan ?? {} }))));
  }),
};
