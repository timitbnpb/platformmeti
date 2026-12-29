// REKOMENDASI-150 nomor 10, 41, 43-46: tagihan di dasbor, pencarian Mandarin, tur sesudah masuk, unggah foto daftar, draf formulir, urutan /saya.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, minta } from "./_bantu.mjs";
import worker from "../src/worker.js";
import { sha, acak } from "../src/util.js";
import { norm, jerami, cari, sorot } from "../public/inti/cari_rumus.js";
import { ringkasAnggota, urutanSeksi } from "../public/saya_cocok.js";
import { susunDraf, simpanDraf, bacaDraf, hapusDraf, kirimFoto } from "../public/inti/daftar_draf.js";

const baca = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");
const CTX = { waitUntil() {} };
const R2 = new Map();
let E, tutup, cookie, akunId;

before(async () => {
  const BERKAS = { put: async (k, b) => { R2.set(k, b); }, get: async () => null, delete: async (k) => { R2.delete(k); } };
  ({ env: E, tutup } = await buatEnv({ tambahan: { BERKAS } }));
  const r = await E.DB.prepare("INSERT INTO akun (surel, nama, peran, status, garam, sandi, iterasi) VALUES ('a@uji.test','A','anggota','aktif', ?, ?, 100000)").bind("a".repeat(32), "a".repeat(64)).run();
  akunId = r.meta.last_row_id;
  const t = acak(32);
  await E.DB.prepare("INSERT INTO sesi (id_hash, akun_id, sampai) VALUES (?,?,?)").bind(await sha(t), akunId, Math.floor(Date.now() / 1000) + 3600).run();
  cookie = "sesi=" + t;
});
after(async () => { await tutup?.(); });

test("41: kueri Mandarin menemukan, kueri yang tak ada tetap kosong; Latin beraksen dan kunci lama tidak berubah", () => {
  assert.equal(norm("Cirata 光伏电站"), "cirata 光伏电站");
  assert.equal(norm("PLTS光伏"), "plts 光伏");
  assert.equal(norm("  Café-Énergie (PT) 2030 "), "cafe energie pt 2030");
  const item = (j) => ({ g: "p", judul: j, j: norm(j), h: jerami(j) });
  const ix = ["地热发电项目", "Cirata 光伏电站", "PLTP Kamojang"].map(item);
  const temu = (q) => (cari(ix, q, 9).get("p") || []).map((x) => x.judul);
  assert.deepEqual(temu("地热").sort(), ["PLTP Kamojang", "地热发电项目"], "padanan Mandarin juga menemukan data berbahasa Indonesia");
  assert.deepEqual(temu("光伏"), ["Cirata 光伏电站"]);
  assert.deepEqual(temu("电站"), ["Cirata 光伏电站"], "potongan di tengah");
  assert.deepEqual(temu("核电"), []);
  assert.deepEqual(temu("光伏 kamojang"), []);
  assert.equal(sorot("地热发电", "发电"), "<mark>地热发电</mark>");
  // salinan di tautan.js dan direktori.js
  const salin = (f, awal) => new Function("return " + baca(f).split("\n").find((l) => l.trim().startsWith(awal)).trim().slice(awal.length).replace(/;( \/\/.*)?$/, ""))();
  const tautan = salin("public/inti/tautan.js", "const norm = "), direktori = salin("public/direktori.js", "const nrm = ");
  for (const s of ["光伏", "PT Énergi 地热", "Cirata 光伏电站"]) assert.equal(tautan(s), norm(s));
  assert.equal(direktori("光伏 (PT)"), "光伏 pt");
  assert.equal(direktori("PT. Surya-Abadi"), "pt surya abadi");
});

test("10: anggota dengan tagihan terbuka tidak pernah melihat lunas (bentuk dari GET /api/iuran-tagihan nyata)", async () => {
  await E.DB.prepare("INSERT INTO iuran_tagihan (nomor, anggota_id, akun_id, tahun, kategori, nominal, jatuh_tempo, status) VALUES ('T-1', 'm-uji', ?, 2027, 'individu', 500000, '2027-01-31', 'terbuka')").bind(akunId).run();
  const res = await worker.fetch(minta("/api/iuran-tagihan", { cookie }), E, CTX);
  assert.equal(res.status, 200);
  const { tagihan } = await res.json();
  const iuran = { kta: null, boleh: false, riwayat: [{ status: "lunas", dibuat: 1 }] };
  const a = ringkasAnggota({ iuran, tagihan, hariIni: "2026-12-29" }).iuran;
  assert.deepEqual(a, { st: "tagihan", tahun: 2027, nominal: 500000, jatuhTempo: "2027-01-31", lain: 0 });
  assert.equal(ringkasAnggota({ tagihan, hariIni: "2026-12-29" }).iuran.st, "tagihan", "tanpa data perpanjangan pun kartu tampil");
  assert.equal(ringkasAnggota({ iuran, tagihan: [{ status: "menunggu", tahun: 2027, nominal: 1 }], hariIni: "2026-12-29" }).iuran.st, "menunggu");
  assert.equal(ringkasAnggota({ iuran, tagihan: null, hariIni: "2026-12-29" }).iuran, undefined, "tagihan tak terbaca: jangan bilang lunas");
  assert.equal(ringkasAnggota({ iuran, tagihan: [{ status: "lunas" }], hariIni: "2026-12-29" }).iuran.st, "lunas");
  assert.equal((await worker.fetch(minta("/api/iuran-tagihan"), E, CTX)).status, 401, "tamu ditolak");
});

test("43: penanda tur dipasang halaman masuk dan dipakai sekali oleh kepala halaman", () => {
  assert.match(baca("public/masuk.js"), /halaman === "masuk" && !saya\.masuk\) try \{ sessionStorage\.setItem\("jm-tur-cek"/);
  assert.match(baca("public/inti/kepala.js"), /sessionStorage\.removeItem\("jm-tur-cek"\); import\("\/inti\/tur\.js"\)/);
});

test("44: unggah foto yang ditolak server memberi kode galat dan bisa diulang dengan token lacak yang sama", async () => {
  const token = acak(32);
  await E.DB.prepare("INSERT INTO pendaftaran (jenis, nama, surel, hp, rinci, setuju_pdp, token_hash) VALUES ('individu','Budi','b@uji.test','081234567890','{}', 1, ?)").bind(await sha(token)).run();
  const ambil = async (jalur, o) => {   // klien nyata mengirim Content-Length
    const m = new Response(o.body), isi = new Uint8Array(await m.arrayBuffer());
    return worker.fetch(new Request("https://uji.test" + jalur, { method: "POST", body: isi, headers: { ...o.headers, origin: "https://uji.test", "cf-connecting-ip": "203.0.113.9", "content-type": m.headers.get("content-type"), "content-length": String(isi.length) } }), E, CTX);
  };
  const png = new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4])]);
  assert.equal(await kirimFoto(token, new Blob(["bukan gambar"]), ambil), "masukan_salah");
  assert.equal(await kirimFoto(token, png, async () => { throw new Error("putus"); }), "jaringan");
  assert.equal(await kirimFoto(token, png, ambil), "", "coba lagi berhasil");
  assert.equal(await kirimFoto(token, png, ambil), "tidak_ditemukan", "foto kedua tidak menimpa");
  assert.equal(await kirimFoto(acak(32), png, ambil), "tidak_ditemukan", "token asing ditolak");
});

test("45: draf menyimpan isian dan langkah; tanpa berkas, sandi, persetujuan, atau jebakan bot; hilang sesudah dihapus", () => {
  const data = new Map(), toko = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: (k) => data.delete(k) };
  const el = (id, type, value, extra = {}) => ({ id, type, value, name: id, ...extra });
  const d = susunDraf([el("a", "radio", "individu", { name: "jenis", checked: true }), el("b", "radio", "ngo", { name: "jenis", checked: false }), el("nama", "text", "Budi"), el("alasan", "textarea", "ingin bergabung"),
    el("foto", "file", "C:\\fakepath\\x.png"), el("sandi", "password", "rahasia"), el("setuju", "checkbox", "on", { checked: true }), el("situs_web", "text", "bot"), el("", "checkbox", "surya", { name: "kepakaran", checked: true })], 3);
  simpanDraf(toko, d);
  assert.deepEqual(bacaDraf(toko), { langkah: 3, jenis: "individu", nilai: { nama: "Budi", alasan: "ingin bergabung" }, kepakaran: ["surya"] });
  hapusDraf(toko);
  assert.equal(bacaDraf(toko), null);
  simpanDraf(toko, susunDraf([], 2, "tok-undangan"));
  assert.equal(bacaDraf(toko).undangan, "tok-undangan");
  hapusDraf(toko);
  assert.equal(bacaDraf(toko), null);
  data.set("jm-daftar-draf", "rusak{");
  assert.equal(bacaDraf(toko), null);
  assert.equal(bacaDraf(null), null);
});

test("46: akun yang belum mengikuti apa pun melihat saran paling atas; selainnya urutan lama", () => {
  assert.deepEqual(urutanSeksi(true).slice(0, 2), ["saran", "baru"]);
  assert.deepEqual(urutanSeksi(false), ["anggota", "baru", "ikuti", "untuk", "cocok", "koreksi", "surel", "saran"]);
  assert.deepEqual([...urutanSeksi(true)].sort(), [...urutanSeksi(false)].sort());
});
