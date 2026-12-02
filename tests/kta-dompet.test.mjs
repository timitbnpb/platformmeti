// KTA offline (G45-1702): rekaman yang disimpan di perangkat hanya memuat kolom yang diizinkan, token QR-nya adalah token verifikasi
// yang sama dengan src/kta.js (tidak ada rahasia baru), dan pencabutan di server terlihat saat diverifikasi daring walau salinan offline masih "aktif".
// D1 lokal nyata lewat worker.fetch utuh (pola tests/kta.test.mjs); R2 tiruan sederhana.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, minta } from "./_bantu.mjs";
import worker from "../src/worker.js";
import { sha, acak } from "../src/util.js";
import { rekamKta, tokenDari, NAMA_DB } from "../public/kta_dompet.js";

const DASAR = { lapis: "pengurus", baris: [{ id: "m_dddddddd", nama: "Dewi Lestari", jenis: "individu", status: "aktif", instansi: "PT Contoh", surel: "dewi@rahasia.test", telepon: "0812-0000-1111" }] };
let E, tutup;
const sesi = {};
const q = (s, ...b) => E.DB.prepare(s).bind(...b);
async function masuk(nama, peran) {
  const r = await q("INSERT INTO akun (surel, nama, peran, status, garam, sandi, iterasi) VALUES (?,?,?, 'aktif', ?, ?, 100000)", `${nama}@uji.test`, nama, peran, "a".repeat(32), "a".repeat(64)).run();
  const token = acak(32);
  await q("INSERT INTO sesi (id_hash, akun_id, sampai) VALUES (?,?,?)", await sha(token), r.meta.last_row_id, Math.floor(Date.now() / 1000) + 3600).run();
  sesi[nama] = "sesi=" + token;
}
async function panggil(jalur, { metode = "GET", orang = null, badan } = {}) {
  const res = await worker.fetch(minta(jalur, { metode, cookie: orang ? sesi[orang] : undefined, badan }), E, { waitUntil() {} });
  return { status: res.status, j: (res.headers.get("content-type") || "").includes("json") ? await res.json() : null };
}

before(async () => {
  ({ env: E, tutup } = await buatEnv());
  E.BERKAS = { get: async (k) => (k === "potret/pengurus/anggota_meti.json" ? { json: async () => DASAR } : null), put: async () => {}, delete: async () => {} };
  await masuk("dewi", "anggota"); await masuk("adm", "admin");
});
after(async () => { await tutup?.(); });

test("rekaman offline: token QR sama dengan verifikasi server, kolom terbatas, cabut terlihat saat daring", async () => {
  assert.equal((await panggil("/api/kta/klaim", { metode: "POST", orang: "dewi", badan: { anggota_id: "m_dddddddd" } })).status, 201);
  const id = (await q("SELECT id FROM kta WHERE anggota_id = 'm_dddddddd'").first()).id;
  assert.equal((await panggil(`/api/admin/kta/${id}`, { metode: "PATCH", orang: "adm", badan: { aksi: "setujui", jenis: "individu", berlaku_sampai: new Date().getUTCFullYear() + 1 + "-12-31" } })).status, 200);
  const saya = (await panggil("/api/kta/saya", { orang: "dewi" })).j.kta;

  const kini = new Date("2026-12-02T03:00:00Z");
  const r = rekamKta({ ...saya, surel: "bocor@rahasia.test", telepon: "0812" }, { depan: "D", belakang: "B", foto: false, kini });
  assert.deepEqual(Object.keys(r).sort(), ["belakang", "berlaku_sampai", "depan", "disimpan", "foto", "jenis", "nama_cetak", "nomor_kta", "status", "url_verifikasi"]);
  assert.doesNotMatch(JSON.stringify(r), /rahasia|0812|PT Contoh/, "tanpa surel, telepon, instansi");
  assert.equal(r.disimpan, "2026-12-02T03:00:00.000Z"); assert.equal(r.status, "aktif"); assert.equal(r.foto, false);

  // token di salinan offline = token yang diverifikasi src/kta.js; tidak ada token atau rahasia lain
  const token = tokenDari(r.url_verifikasi);
  assert.match(token, /^\d+\.[0-9a-f]{32}$/);
  assert.equal(token, saya.url_verifikasi.split("/kta/v/")[1]);
  const v = await panggil("/api/kta/verifikasi/" + token);
  assert.equal(v.status, 200); assert.equal(v.j.aktif, true); assert.equal(v.j.nama, r.nama_cetak);

  // dicabut di server: salinan offline tidak berubah (masih "aktif" per tanggal simpan), verifikasi daring dengan token yang sama menunjukkan dicabut
  assert.equal((await panggil(`/api/admin/kta/${id}`, { metode: "PATCH", orang: "adm", badan: { aksi: "cabut" } })).status, 200);
  const c = await panggil("/api/kta/verifikasi/" + tokenDari(r.url_verifikasi));
  assert.equal(c.status, 200); assert.equal(c.j.aktif, false); assert.equal(c.j.status, "dicabut");
  assert.equal(r.status, "aktif");
});

test("tokenDari menolak bentuk lain; nama basis data sama di kta_dompet.js dan inti/pwa.js (pembersihan saat keluar)", () => {
  for (const u of [null, "", "https://x.test/kta/v/contoh", "https://x.test/kta/v/1.zz", "https://x.test/api/kta/verifikasi/1." + "a".repeat(32) + "/x"]) assert.equal(tokenDari(u), null);
  const pwa = readFileSync(new URL("../public/inti/pwa.js", import.meta.url), "utf8");
  assert.ok(pwa.includes(`NAMA_DB = "${NAMA_DB}"`), "inti/pwa.js menghapus basis data yang sama");
  assert.match(pwa, /indexedDB\.deleteDatabase\(NAMA_DB\)/);
  // keluar akun: pembersihan dipanggil sebelum /api/keluar
  const kepala = readFileSync(new URL("../public/inti/kepala.js", import.meta.url), "utf8");
  assert.match(kepala, /bersihkanPerangkat\(\)\.catch\(\(\) => \{\}\)\.then\(\(\) => api\("\/api\/keluar"/);
  assert.match(kepala, /saya\?\.masuk === false && !saya\?\.galat\) navigator\.serviceWorker\?\.getRegistration\(\)\.then\(\(r\) => r && bersihkanPerangkat\(\)\)/, "sesi habis atau akun berganti: perangkat dibersihkan");
  // halaman offline menjelaskan bahwa salinan bisa basi
  const off = readFileSync(new URL("../public/offline.html", import.meta.url), "utf8");
  assert.match(off, /id="ofTgl"/); assert.match(off, /data-i18n="pwa\.of\.basi"/);
});
