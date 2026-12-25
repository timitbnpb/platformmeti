// /atlas: data terbangun (38 provinsi, 514 kab/kota), kosong tetap kosong, nilai provinsi tidak diwariskan ke kabupaten.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { bangun, periksa, masukan, cariKab, hitungProyek, cocokBatas, sederhanakan, berkasBatas, fiturProv, ANGGARAN } from "../scripts/pipa/atlas.mjs";
import { barisTampil, ringkas, kelasKuantil, kotakPeta, terdekat, provDari } from "../public/atlas_rumus.js";

const J = (f) => JSON.parse(readFileSync(new URL("../public/" + f, import.meta.url), "utf8"));
const D = J("data/atlas.json");
const salin = () => structuredClone(D);

test("38 provinsi dan 514 kab/kota lengkap; tiap ukuran punya sumber, url, dan tanggal", () => {
  periksa(D);
  assert.equal(D.prov.length, 38);
  assert.equal(D.kab.length, 514);
  for (const u of D.ukuran) { const s = D.sumber[u.id]; assert.ok(s.judul && s.url && /^\d{4}-\d\d-\d\d$/.test(s.tanggal), u.id); }
  for (const p of D.prov) for (const k of ["mw", "pb"]) if (p.v[k] !== null) assert.ok(p.asal[k].url && p.asal[k].tanggal, p.kode + " " + k);
  assert.deepEqual(D.kab.filter((b) => b.lat === null), []);
});

test("provinsi kurang dan nilai warisan provinsi DITOLAK", () => {
  const a = salin(); a.prov.pop();
  assert.throws(() => periksa(a), /tidak lengkap/);
  const b = salin(); b.kab[0].v.mw = b.prov[0].v.mw;
  assert.throws(() => periksa(b), /nilai warisan/);
  const c = salin(); for (const k of c.kab.filter((x) => x.prov === "32")) k.v.pvout = c.prov.find((p) => p.kode === "32").v.pvout;
  assert.throws(() => periksa(c), /nilai warisan/);
});

test("kabupaten tanpa data tetap null (tampil belum ada data), bukan nol atau nilai provinsi", () => {
  for (const u of D.ukuran) {
    for (const r of barisTampil(D, { u: u.id, prov: "32" })) assert.equal(r.v, D.kab.find((b) => b.kode === r.kode).v[u.id] ?? null);
  }
  assert.ok(barisTampil(D, { u: "mw", prov: "32" }).every((r) => r.v === null));
  assert.ok(D.kab.some((b) => b.v.proyek === null) && !D.kab.some((b) => b.v.proyek === 0));
  assert.deepEqual(ringkas(D, { u: "mw", kab: "3204", prov: "32" }).v, null);
  assert.equal(ringkas(D, { u: "mw", prov: "32" }).v, D.prov.find((p) => p.kode === "32").v.mw);
  assert.equal(barisTampil(D, { u: "angin" }).length, 514);
  assert.equal(barisTampil(D, { u: "mw" }).length, 38);
  assert.equal(ringkas(D, { u: "angin", prov: "32" }).jenis, "median");
});

test("data terbangun sama dengan hitungan ulang dari sumber repo (nilai titik per kabupaten)", () => {
  const { keluar } = bangun({ ...masukan(), tanggal: D.dibangun_pada });
  assert.deepEqual(D.kab.map((b) => [b.kode, b.v.pvout, b.v.angin]), keluar.kab.map((b) => [b.kode, b.v.pvout, b.v.angin]));
});

test("pencocokan proyek: nama Inggris, Kota vs Kabupaten, titik persis dalam poligon; yang tak cocok tidak ditebak", () => {
  const kab = [{ kode: "3201", nama: "Kabupaten Bogor", prov: "32" }, { kode: "3271", nama: "Kota Bogor", prov: "32" }, { kode: "3277", nama: "Kota Cimahi", prov: "32" }, { kode: "1804", nama: "Kabupaten Lampung Barat", prov: "18" }];
  assert.equal(cariKab("Bogor", kab.slice(0, 3)), "3201");
  assert.equal(cariKab("Kota Bogor", kab.slice(0, 3)), "3271");
  assert.equal(cariKab("Cimahi", kab.slice(0, 3)), "3277");
  assert.equal(cariKab("West Lampung", kab), "1804");
  assert.equal(cariKab("Ubrug", kab), null);
  const p = (lok, mw) => ({ teknologi: "surya", lokasi: { provinsi: "Jawa Barat", ...lok }, kapasitas: [{ nilai: mw, satuan: "MW" }] });
  const batas = [{ properties: { kode: "3201", prov: "32" }, geometry: { type: "Polygon", coordinates: [[[106, -7], [107, -7], [107, -6], [106, -6], [106, -7]]] } }];
  const h = hitungProyek([p({ kabupaten_kota: [{ nilai: "Bogor" }, { nilai: "Cimahi" }] }, 10), p({ presisi: "titik_persis", lat: -6.5, lng: 106.5 }, 5), p({ presisi: "provinsi", lat: -6.5, lng: 106.5 }, 7)], [{ kode: "32", nama: "Jawa Barat" }], kab, batas);
  assert.deepEqual(h.K.get("3201"), { proyek: 2, mw_proyek: 5 });
  assert.deepEqual(h.K.get("3277"), { proyek: 1, mw_proyek: null });
  assert.deepEqual(h.P.get("32"), { proyek: 3, mw_proyek: 22 });
  assert.equal(h.tanpaKab, 1);
  assert.equal(h.berKab.get("32"), 2);
});

test("batas ADM2: dicocokkan lewat nama dan titik, disederhanakan; nama asing dilaporkan", () => {
  const poli = (x) => ({ type: "Polygon", coordinates: [[[x, 0], [x + 0.001, 0], [x + 1, 0], [x + 1, 1], [x, 1], [x, 0]]] });
  const geo = { features: [{ properties: { shapeName: "Aceh Barat" }, geometry: poli(96) }] };
  const r = cocokBatas(geo, [{ kode: "1105", nama: "Kabupaten Aceh Barat", lat: 0.5, lng: 96.5 }, { kode: "1106", nama: "Kabupaten Aceh Besar", lat: 0.5, lng: 98 }]);
  assert.deepEqual(r.fitur.map((f) => f.properties.kode), ["1105"]);
  assert.deepEqual(r.tak, ["1106 Kabupaten Aceh Besar"]);
  assert.equal(sederhanakan(r.fitur[0].geometry).coordinates[0][0].length, 5);
});

test("kisi menjaga garis bersama, kisi dikasarkan sampai muat, yang tak muat DITOLAK", () => {
  // dua wilayah berbagi garis bergerigi; arah jelajahnya berlawanan
  const garis = Array.from({ length: 400 }, (_, i) => [1 + Math.sin(i * 7) * 0.02, i / 400]);
  const f = (kode, c) => ({ type: "Feature", properties: { kode }, geometry: { type: "Polygon", coordinates: [c] } });
  const fitur = [f("1101", [[0, 0], ...garis, [0, 1], [0, 0]]), f("1102", [[2, 1], ...garis.toReversed(), [2, 0], [2, 1]])];
  const halus = berkasBatas(fitur), kasar = berkasBatas(fitur, 900);
  assert.ok(kasar.kisi > halus.kisi && gzipSync(kasar.teks).length <= 900);
  for (const { teks } of [halus, kasar]) {
    const [a, b] = JSON.parse(teks).features.map((x) => x.geometry.coordinates[0][0]);
    const bersama = (c) => c.filter(([x]) => x > 0.5 && x < 1.5).map(String);
    assert.deepEqual(bersama(a), bersama(b).reverse());
  }
  assert.throws(() => berkasBatas(fitur, 10), /anggaran/);
});

test("pemekaran tanpa batas tidak mengambil poligon induknya; fitur asing dilaporkan", () => {
  const kotak = { type: "Polygon", coordinates: [[[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]] };
  const r = cocokBatas({ features: [{ properties: { shapeName: "Bima" }, geometry: kotak }, { properties: { shapeName: "Danau" }, geometry: kotak }] },
    [{ kode: "5272", nama: "Kota Bima", lat: 0.5, lng: 0.5 }, { kode: "5206", nama: "Kabupaten Bima", lat: 0.5, lng: 0.5 }]);
  assert.deepEqual(r.fitur.map((x) => x.properties.kode), ["5206"]);
  assert.deepEqual(r.tak, ["5272 Kota Bima"]);
  assert.deepEqual(r.sisa, ["Danau"]);
});

test("berkas batas per provinsi ada dan dalam anggaran gzip; kodenya kab/kota provinsi itu", () => {
  for (const p of D.batas) {
    const teks = readFileSync(new URL(`../public/data/atlas/${p}.json`, import.meta.url));
    assert.ok(gzipSync(teks).length <= ANGGARAN, p);
    for (const f of JSON.parse(teks).features) assert.ok(D.kab.some((b) => b.kode === f.properties.kode && b.prov === p), f.properties.kode);
  }
});

test("kelas warna dan kotak peta; teks ID dan EN setara dan menutup tiap ukuran", () => {
  const k = kelasKuantil([1, 2, 3, 4, 5, null]);
  assert.deepEqual([1, 2, 3, 4, 5].map(k), [0, 1, 2, 3, 4]);
  assert.equal(kelasKuantil([1, 1, 1])(1), 0);
  const [[x0, y0], [x1, y1]] = kotakPeta({ type: "Polygon", coordinates: [[[100, 0], [110, 0], [110, 0.5], [100, 0]]] });
  assert.ok(Math.abs((y1 - y0) / (x1 - x0) - 0.4) < 1e-9 && x0 < 100 && x1 > 110);
  const T = J("data/teks_atlas.json");
  assert.deepEqual(Object.keys(T.id).sort(), Object.keys(T.en).sort());
  for (const u of D.ukuran) assert.ok(T.id["u." + u.id] && T.id["ket." + u.id], u.id);
});

test("semua titik kabupaten di dalam kotak peta provinsinya; sentuhan memilih titik terdekat", () => {
  const G = J("geo/provinsi.json");
  for (const f of G.features) {
    const kab = D.kab.filter((b) => b.prov === f.properties.kode);
    const [[x0, y0], [x1, y1]] = kotakPeta(f.geometry, kab.map((b) => [b.lng, b.lat]));
    for (const b of kab) assert.ok(b.lng > x0 && b.lng < x1 && b.lat > y0 && b.lat < y1, b.kode);
  }
  const t = [{ x: 0, y: 0 }, { x: 10, y: 0 }];
  assert.equal(terdekat(t, 7, 0, 12), t[1]);
  assert.equal(terdekat(t, 30, 0, 12), null);
});

test("Papua: provinsi kab/kota dari data, bukan awalan kode (9171 Kota Sorong = 96)", () => {
  assert.equal(provDari(D, "9171"), "96");
  assert.equal(provDari(D, "91"), "91");
  assert.ok(D.kab.some((b) => b.kode.slice(0, 2) !== b.prov)); // tanpa ini uji di bawah tidak membuktikan apa pun
  // kotak sintetis di sekitar titik tiap kab/kota: tiap provinsi mendapat berkas berisi kab/kotanya sendiri
  const kotak = ({ lng: x, lat: y }) => ({ type: "Polygon", coordinates: [[[x - 0.004, y - 0.004], [x + 0.004, y - 0.004], [x + 0.004, y + 0.004], [x - 0.004, y + 0.004], [x - 0.004, y - 0.004]]] });
  const { keluar, batas } = bangun({ ...masukan(), tanggal: D.dibangun_pada }, { features: D.kab.map((b) => ({ properties: { shapeName: b.nama }, geometry: kotak(b) })) });
  assert.deepEqual(keluar.batas, D.prov.map((p) => p.kode).sort());
  for (const p of keluar.batas) for (const f of fiturProv(batas, p)) assert.equal(D.kab.find((b) => b.kode === f.properties.kode).prov, p, f.properties.kode);
  assert.ok(fiturProv(batas, "96").some((f) => f.properties.kode === "9171"));
  const s = D.kab.find((b) => b.kode === "9171");
  const h = hitungProyek([{ teknologi: "surya", lokasi: { provinsi: D.prov.find((p) => p.kode === "96").nama, presisi: "titik_persis", lat: s.lat, lng: s.lng } }], D.prov, D.kab, batas.fitur);
  assert.equal(h.K.get("9171")?.proyek, 1);
});
