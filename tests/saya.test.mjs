// saya.test.mjs: dasbor "METI untuk saya" (G3). Logika cocok murni diuji terhadap potret data NYATA di public/data;
// rute lewat worker.fetch utuh dengan D1 lokal nyata (ikuti + profil -> kelengkapan, lonceng turun setelah /lihat).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv } from "./_bantu.mjs";
import worker from "../src/worker.js";
import { sha, acak } from "../src/util.js";
import * as C from "../public/saya_cocok.js";

const data = (n) => JSON.parse(readFileSync(new URL(`../public/data/${n}.json`, import.meta.url), "utf8"));
const ORG = data("organisasi").baris, SKEMA = data("pendanaan").pendanaan, PROYEK = data("proyek").baris, KAL = data("kalender").baris;
const TOPIK = data("topik/indeks").topik.map((x) => x.id);
const swasta = ORG.find((o) => o.kategori.kode === "swasta" && o.kepakaran?.includes("surya"));

test("data nyata: tiap topik di KEPAKARAN_TOPIK ada di indeks topik; tiap kategori organisasi punya sasaran", () => {
  for (const [k, v] of Object.entries(C.KEPAKARAN_TOPIK)) assert.ok(TOPIK.includes(v), `${k} -> ${v}`);
  for (const k of new Set(ORG.map((o) => o.kategori.kode))) assert.ok(k in C.SASARAN_KATEGORI, "kategori tanpa pemetaan sasaran: " + k);
});

test("cocokSkema: sasaran (3) + sektor (1 per sama), alasan ikut, urut skor; tanpa organisasi dan sektor kosong", () => {
  const r = C.cocokSkema(SKEMA, { org: swasta, profil: {} });
  assert.ok(r.length > 0);
  for (let i = 1; i < r.length; i++) assert.ok(r[i - 1].skor >= r[i].skor);
  for (const x of r) assert.ok(x.skor === (x.sasaran.length ? 3 : 0) + x.sektor.length && x.skor > 0);
  assert.ok(r.some((x) => x.sasaran.length && x.sektor.includes("surya")), "ada skema cocok sasaran dan sektor surya");
  assert.deepEqual(C.cocokSkema(SKEMA, { org: undefined, profil: {} }), []);
  const hanyaSektor = C.cocokSkema(SKEMA, { org: undefined, profil: { keahlian: ["Surya", "bebas teks"] } });
  assert.ok(hanyaSektor.length && hanyaSektor.every((x) => x.sasaran.length === 0 && x.sektor.includes("surya")), "keahlian slug dikenal memberi sektor, teks bebas diabaikan");
  assert.ok(!C.cocokSkema([{ jenis_entri: "skema", nama: "x", status: "selesai", sasaran: ["swasta"], sektor: ["surya"] }], { org: swasta, profil: {} }).length, "skema selesai tidak ikut");
});

test("cocokKerja: teknologi (2) di atas provinsi (1); tak cocok dibuang", () => {
  const b = [{ id: 1, teknologi: "bayu", kode_prov: "11" }, { id: 2, teknologi: "surya", kode_prov: "12" }, { id: 3, teknologi: "hidro", kode_prov: "99" }, { id: 4, teknologi: "surya", kode_prov: "11" }];
  assert.deepEqual(C.cocokKerja(b, { kodeProv: "11", sektor: ["surya"] }).map((r) => r.x.id), [4, 2, 1]);
  assert.deepEqual(C.cocokKerja(b, { kodeProv: null, sektor: [] }), []);
});

test("acaraTerdekat: hanya hari ini ke depan, terdekat dulu; diskusiTerbuka: diikuti dulu, lewat tenggat dibuang", () => {
  const a = C.acaraTerdekat(KAL, "2026-11-08", ["l_41bf1f0b41"]);
  assert.ok(a.every((r) => r.x.tanggal >= "2026-11-08"));
  for (let i = 1; i < a.length; i++) assert.ok(a[i - 1].x.tanggal <= a[i].x.tanggal);
  assert.equal(C.acaraTerdekat(KAL, "2999-01-01").length, 0);
  const k = [
    { id: "a", status: "terbit", tenggat: "2026-12-01", n_komentar: 1, n_usulan: 0 }, { id: "b", status: "terbit", tenggat: "2026-11-01", n_komentar: 9, n_usulan: 0 },
    { id: "c", status: "terbit", tenggat: null, n_komentar: 0, n_usulan: 0, diikuti: true }, { id: "d", status: "draf", tenggat: "2027-01-01", n_komentar: 0, n_usulan: 0 },
    { id: "e", status: "terbit", tenggat: "2026-11-20", n_komentar: 0, n_usulan: 0 }];
  assert.deepEqual(C.diskusiTerbuka(k, "2026-11-08").map((d) => d.id), ["c", "e", "a"]);
});

test("proyekBaru: hanya provinsi/teknologi yang diikuti, id terbaru dulu", () => {
  const prov = PROYEK.find((p) => p.lokasi?.provinsi)?.lokasi.provinsi;
  const r = C.proyekBaru(PROYEK, { provNama: [prov.toUpperCase()], teknologi: [] });
  assert.ok(r.length && r.every((x) => x.prov && x.x.lokasi.provinsi === prov));
  const no = (x) => Number(x.x.id.replace(/\D/g, ""));
  for (let i = 1; i < r.length; i++) assert.ok(no(r[i - 1]) >= no(r[i]));
  assert.deepEqual(C.proyekBaru(PROYEK, {}), []);
});

test("saranOrganisasi tidak memuat diri sendiri atau yang diikuti; saranTopik hanya topik ada dan belum diikuti", () => {
  const ikut = new Set(["organisasi|" + ORG.find((o) => o.id !== swasta.id && o.kategori.kode === "swasta").id]);
  const s = C.saranOrganisasi(ORG, swasta, ikut);
  assert.ok(s.length && s.length <= 6);
  assert.ok(s.every((r) => r.x.id !== swasta.id && !ikut.has("organisasi|" + r.x.id) && r.skor >= 2));
  assert.deepEqual(C.saranOrganisasi(ORG, undefined, new Set()), []);
  assert.deepEqual(C.saranTopik(["surya", "bayu", "tak-dikenal"], TOPIK, new Set(["topik|surya"])), ["bayu"]);
});

test("kelengkapan: delapan butir, riwayat dihitung dari pengalaman atau pendidikan", () => {
  assert.equal(C.kelengkapan({}).length, 8);
  assert.ok(C.kelengkapan({}).every((c) => c[1] === false));
  const lengkap = C.kelengkapan({ foto: 1, jabatan: "x", instansi: "y", organisasi_id: "o", kota: "Bandung", bio: "b", keahlian: ["surya"], tautan: { situs: "https://x.id" }, riwayat: { pengalaman: [{}] } });
  assert.ok(lengkap.every((c) => c[1]));
});

/* ---------- rute: worker utuh + D1 lokal ---------- */
let E, tutup;
const sesi = {};
const ASSETS = { fetch: async (req) => {
  const n = new URL(req.url).pathname;
  if (n === "/saya" || n === "/saya.html") return new Response("<!doctype html><title>saya</title>", { headers: { "content-type": "text/html" } });
  return new Response("x", { status: 404 });
} };
async function masuk(nama) {
  const r = await E.DB.prepare("INSERT INTO akun (surel, nama, peran, status, garam, sandi, iterasi) VALUES (?,?, 'anggota', 'aktif', ?, ?, 100000)").bind(`${nama}@uji.test`, nama, "a".repeat(32), "a".repeat(64)).run();
  const token = acak(32);
  await E.DB.prepare("INSERT INTO sesi (id_hash, akun_id, sampai) VALUES (?,?,?)").bind(await sha(token), r.meta.last_row_id, Math.floor(Date.now() / 1000) + 3600).run();
  sesi[nama] = "sesi=" + token;
}
const minta = async (jalur, { metode = "GET", json, nama, manual } = {}) => {
  const h = { origin: "https://uji.test", "cf-connecting-ip": "203.0.113.9" };
  if (nama) h.cookie = sesi[nama];
  if (metode !== "GET") h["x-pb"] = "1";
  if (json) h["content-type"] = "application/json";
  const r = await worker.fetch(new Request("https://uji.test" + jalur, { method: metode, headers: h, body: json ? JSON.stringify(json) : undefined, redirect: manual ? "manual" : "follow" }), E, { waitUntil() {} });
  return { status: r.status, lokasi: r.headers.get("location"), j: await r.clone().json().catch(() => ({})) };
};
before(async () => { ({ env: E, tutup } = await buatEnv({ tambahan: { ASSETS } })); await masuk("sari"); });
after(async () => { await tutup?.(); });

test("/saya: tamu dialihkan ke masuk dengan tujuan /saya; anggota mendapat halaman", async () => {
  const g = await minta("/saya", { manual: true });
  assert.equal(g.status, 302);
  assert.equal(g.lokasi, "/masuk?ke=" + encodeURIComponent("/saya"));
  assert.equal((await minta("/saya", { nama: "sari" })).status, 200);
});

test("sumber data dasbor: profil + ikuti + ringkasan + kerja + konsultasi terbaca anggota; lonceng turun sesudah /lihat", async () => {
  assert.equal((await minta("/api/profil/saya", { metode: "PUT", json: { organisasi_id: swasta.id, keahlian: ["surya"], kode_prov: "32", jabatan: "Direktur", instansi: "PT Uji" }, nama: "sari" })).status, 200);
  const p = (await minta("/api/profil/saya", { nama: "sari" })).j;
  const k = C.kelengkapan(p);
  assert.equal(p.organisasi_id, swasta.id);
  assert.deepEqual(k.filter((c) => c[1]).map((c) => c[0]).sort(), ["jabatan", "keahlian", "lokasi", "organisasi"]);
  for (const [jenis, ref] of [["organisasi", swasta.id], ["provinsi", "32"], ["topik", "surya"]]) assert.equal((await minta("/api/ikuti", { metode: "POST", json: { jenis, ref }, nama: "sari" })).status, 201);
  const d = (await minta("/api/ikuti", { nama: "sari" })).j;
  assert.deepEqual(d.baris.map((x) => x.jenis).sort(), ["organisasi", "provinsi", "topik"]);
  for (const j of ["/api/ikuti/ringkasan", "/api/kerja", "/api/konsultasi"]) assert.equal((await minta(j, { nama: "sari" })).status, 200, j);
  assert.equal((await minta("/api/ikuti/lihat", { metode: "POST", json: {}, nama: "sari" })).status, 200);
  assert.equal((await minta("/api/ikuti", { nama: "sari" })).j.baru, 0);
  for (const j of ["/api/ikuti", "/api/ikuti/ringkasan", "/api/kerja", "/api/konsultasi"]) assert.equal((await minta(j)).status, 401, "tamu " + j);
});

test("tanpa KTA dan tanpa riwayat, status iuran tidak disimpulkan", async () => {
  const { ringkasAnggota } = await import("../public/saya_cocok.js");
  assert.equal(ringkasAnggota({ iuran: { kta: null, boleh: false, riwayat: [] }, hariIni: "2026-12-25" }).iuran, undefined);
});

test("tagihanBuka: hanya tagihan yang belum lunas menutup formulir bayar mandiri; yang belum dibayar dan paling dekat jatuh temponya didahulukan", async () => {
  const { tagihanBuka } = await import("../public/inti/tagihan_buka.js");
  assert.equal(tagihanBuka([{ status: "lunas", tahun: 2026 }]), null, "sudah lunas: formulir tetap tampil");
  assert.equal(tagihanBuka(undefined), null, "tagihan tidak terbaca: formulir tetap tampil");
  const x = tagihanBuka([{ status: "menunggu", tahun: 2025, jatuh_tempo: "2025-01-31" }, { status: "terbuka", tahun: 2027, jatuh_tempo: "2027-03-31" }, { status: "terbuka", tahun: 2026, jatuh_tempo: "2026-03-31" }]);
  assert.deepEqual([x.st, x.tahun, x.lain], ["tagihan", 2026, 2]);
});

test("langkahAwal (104): status dari data akun; hilang bila ketiganya selesai; sumber gagal tidak dikarang", () => {
  const kosong = { kta: null, ikut: [{ jenis: "organisasi", ref: "x" }], event: { saya: [{ status: "batal" }] } };
  assert.deepEqual(C.langkahAwal(kosong).map((x) => x[1]), [false, false, false]);
  const penuh = { kta: { status: "aktif" }, ikut: [{ jenis: "provinsi", ref: "31" }], event: { saya: [{ status: "terdaftar" }] } };
  assert.equal(C.langkahAwal(penuh), null);
  assert.deepEqual(C.langkahAwal({ ...penuh, event: { saya: [] } }).map((x) => x[1]), [true, true, false]);
  for (const gagal of [{ kta: undefined }, { ikut: null }, { event: null }]) assert.equal(C.langkahAwal({ ...kosong, ...gagal }), null);
});

test("/saya (111): API gagal dicatat terpisah dan tampil sebagai galat, bukan keadaan kosong", () => {
  const s = readFileSync(new URL("../public/saya.js", import.meta.url), "utf8");
  const potongan = s.slice(s.indexOf("async function catat"), s.indexOf("async function muat()"));
  const S = { gagal: {} }, api = async (j) => { if (j === "/mati") throw { kode: "jaringan" }; if (j === "/belum") throw { kode: "fitur_belum_aktif" }; return { baris: [] }; };
  const catat = new Function("S", "api", potongan + "return catat;")(S, api);
  return (async () => {
    assert.equal(await catat("ikut", "/mati"), null); assert.equal(S.gagal.ikut, "jaringan");
    await catat("kerja", "/belum"); assert.equal(S.gagal.kerja, undefined);
    await catat("ikut", "/hidup"); assert.equal(S.gagal.ikut, undefined);
    for (const k of ["ikut", "kerja", "kons", "profil", "koreksi"]) assert.match(s, new RegExp(`S\\.gagal\\.${k}\\b[^\\n]*galatHtml|galatHtml\\(S\\.gagal\\.${k}\\)|S\\.gagal\\.${k} : `), k);
  })();
});
