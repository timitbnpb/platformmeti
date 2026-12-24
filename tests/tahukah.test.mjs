// Uji kartu Tahukah Anda: fakta hanya dari angka bersumber; tamu (pengalihan ke masuk) tidak memunculkan apa pun dan tidak melempar.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { susunFakta, kalimatFakta, pasangTahukah } from "../public/inti/tahukah.js";

const baca = (f) => JSON.parse(readFileSync(new URL("../public/data/" + f, import.meta.url), "utf8"));
const data = baca("ringkasan_eksekutif.json"), kamus = baca("teks_tahukah.json");

test("data nyata: tiap angka jadi fakta bersumber; kamus id dan en setara", () => {
  const F = susunFakta(data, kamus.id);
  assert.equal(F.length, data.angka.length);
  for (const f of F) { assert.ok(f.sumber.judul && Number.isFinite(f.nilai), f.kode); assert.equal(f.est, !!data.angka.find((a) => a.kode === f.kode).est); }
  assert.deepEqual(Object.keys(kamus.id).sort(), Object.keys(kamus.en).sort());
});

test("satuan dan batas bawah: EN memakai USD billion, fakta investasi menyebut sedikitnya/at least", () => {
  const f = susunFakta(data, kamus.id).find((x) => x.kode === "investasi");
  const en = kalimatFakta(f, kamus.en, kamus.id, "1"), id = kalimatFakta(f, kamus.id, kamus.id, "1");
  assert.match(en, /at least 1 USD billion/);
  assert.doesNotMatch(en, /miliar/);
  assert.match(id, /sedikitnya 1 USD miliar/);
  const r = baca("teks_ringkasan.json");
  for (const a of data.angka) if (!["MW", "%", "USD/W", "Mt CO2e"].includes(a.satuan)) assert.ok(r.en["satuan." + a.satuan] && r.en["satuan." + a.satuan] !== a.satuan, a.satuan);
  assert.equal(r.en["satuan.USD miliar"], "USD billion");
  assert.match(readFileSync(new URL("../public/ringkasan.js", import.meta.url), "utf8"), /esc\(satuanTeks\(a\.satuan\)\)/);
});

test("judul sumber investasi menyebut jumlah entri proyek bernilai, tanpa skema, batal, atau ditarik", () => {
  const p = baca("pendanaan.json"), a = data.angka.find((x) => x.kode === "investasi");
  const entri = p.pendanaan.filter((x) => x.jenis_entri === "proyek" && !["batal", "ditarik"].includes(x.status) && x.nilai_usd);
  assert.ok(a.sumber.judul.includes(`jumlah nilai ${entri.length} entri proyek bernilai, tanpa yang batal atau ditarik`), a.sumber.judul);
  assert.equal(a.nilai, Math.round(entri.reduce((n, x) => n + x.nilai_usd, 0) / 1e8) / 10);
  assert.ok(entri.length < p.pendanaan.length, "skema dan yang batal harus dikeluarkan");
});

test("masukan salah ditolak: tanpa nilai, tanpa sumber, kode asing, url berbahaya", () => {
  assert.deepEqual(susunFakta(null, kamus.id), []);
  const F = susunFakta({ angka: [{ kode: "proyek", nilai: null, sumber: { judul: "x" } }, { kode: "proyek", nilai: 1 }, { kode: "asing", nilai: 1, sumber: { judul: "x" } }, { kode: "emisi", nilai: 2, sumber: { judul: "x", url: "javascript:alert(1)" } }] }, kamus.id);
  assert.equal(F.length, 1);
  assert.equal(F[0].sumber.url, null);
});

test("tamu: data dialihkan ke halaman masuk, wadah tetap tersembunyi tanpa galat", async (t) => {
  const minta = [];
  t.mock.method(globalThis, "fetch", async (u, o) => { minta.push(o.redirect); return { ok: false, status: 0, type: "opaqueredirect" }; });
  const wadah = { hidden: true, innerHTML: "" };
  await pasangTahukah(wadah);
  assert.equal(wadah.hidden, true);
  assert.equal(wadah.innerHTML, "");
  assert.ok(minta.length && minta.every((r) => r === "manual"));
});
