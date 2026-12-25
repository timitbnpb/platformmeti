// Lembar lengkap per energi dan potensi belum digarap: bentuk data, sumber wajib, dua belas bagian berurutan, kunci kamus, tautan, beda metode.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { ENERGI, BAGIAN, lembarModel, kunci } from "../public/inti/lembar.js";
import { rumahTopik } from "../public/inti/rumah_tek.js";
import { tujuanAlihTek } from "../src/alih_tek.js";

const baca = (p) => JSON.parse(readFileSync(new URL("../public/data/" + p + ".json", import.meta.url), "utf8"));
const lembar = baca("lembar_energi"), potensi = baca("potensi_belum"), ui = baca("topik/ui");
const kamus = ["id", "en"].map((b) => JSON.parse(readFileSync(new URL(`../public/i18n/${b}.json`, import.meta.url), "utf8")));
const dua = (o, di) => assert.ok(o?.id?.trim() && o?.en?.trim(), `${di}: teks id dan en`);
const sumber = (s, di) => assert.ok(s?.nama && /^https:\/\//.test(s.url) && !/antaranews/i.test(s.url + s.nama), `${di}: sumber https`);
const data = (id) => ({
  lembar, potensi, naskah: baca("topik/" + kunci(id)), dasar: baca("topik/dasar-" + id), terpadu: baca("proyek_terpadu"), inovasi: baca("inovasi"),
  arah: baca("arah"), risiko: baca("risiko_proyek"), macet: baca("proyek_macet"), tkdn: baca("tkdn"), finansial: baca("analisis_finansial"),
});
const semua = ENERGI.map((id) => [id, data(id)]).map(([id, d]) => [id, d, lembarModel(id, d)]);

test("butir lembar: teks dua bahasa, sumber wajib, bukti dikenal, angka bersatuan", () => {
  assert.deepEqual(Object.keys(lembar.energi).sort(), ENERGI.map(kunci).sort());
  for (const [e, bag] of Object.entries(lembar.energi)) for (const [b, arr] of Object.entries(bag)) arr.forEach((x, i) => {
    const di = `${e}.${b}.${i}`;
    dua(x.teks, di); sumber(x.sumber, di);
    assert.ok(kamus[0]["le.bukti." + x.bukti] || x.bukti === "hipotesis", `${di}: bukti ${x.bukti}`);
    if (x.angka) assert.ok(Number.isFinite(x.angka.nilai) && x.angka.satuan && x.angka.satuan_en, `${di}: angka`);
    if (b === "untung_tanggung") assert.ok(["untung", "tanggung"].includes(x.sisi), `${di}: sisi`);
    // angka dari data luar Indonesia menyebut cakupannya di samping angka
    if (x.angka && /OECD|data Amerika Serikat/.test(x.teks.id)) dua(x.cakupan, di + " cakupan");
  });
});

test("potensi: 26 kartu, tiap angka dan contoh bersumber, teks dua bahasa", () => {
  assert.equal(potensi.butir.length, 26);
  assert.equal(new Set(potensi.butir.map((x) => x.id)).size, 26);
  for (const x of potensi.butir) {
    for (const f of [x.nama, x.langkah_pertama, ...x.syarat, ...x.pelaku, ...(x.keterangan ? [x.keterangan] : [])]) dua(f, x.id);
    for (const a of [x.potensi, x.terpakai, ...x.contoh.map((c) => c.hasil)]) if (a?.nilai != null) assert.ok(kamus[0]["le.bukti." + a.bukti], `${x.id}: angka tanpa tanda bukti`);
    for (const a of [x.potensi, x.terpakai]) if (a.nilai == null) dua(a.alasan, x.id); else { sumber(a.sumber, x.id); assert.ok(a.satuan_en, x.id); }
    assert.ok(x.contoh.length, x.id);
    for (const c of x.contoh) { for (const f of [c.negara, c.proyek, c.apa, c.mirip, c.beda]) dua(f, x.id); sumber(c.sumber, x.id); if (c.hasil) assert.ok(c.hasil.satuan_en, x.id); }
    if (x.gagal) { dua(x.gagal.sebab, x.id); sumber(x.gagal.sumber, x.id); }
    assert.ok(kamus[0]["pb.bd.e." + x.energi], x.id + ": " + x.energi);
    assert.ok(x.lembar === null || ENERGI.map(kunci).includes(x.lembar), x.id);
  }
});

test("277 GW lepas pantai dan 155 GW seluruh angin bertanda beda metode, tidak satu deret", () => {
  for (const id of ["angin-lepas-pantai", "angin-dekat-pantai"]) assert.equal(potensi.butir.find((x) => x.id === id).beda_metode, true, id);
  assert.match(kamus[0]["pb.bd.beda_metode"], /277 GW.*155 GW/);
  assert.doesNotMatch(JSON.stringify(baca("arah").potensi), /\b277\b/); // grafik lembar mengambil deretnya dari arah.json saja
});

test("dua belas bagian berurutan di sebelas energi; bagian kosong ditandai", () => {
  assert.equal(ENERGI.length, 11);
  assert.equal(BAGIAN.length, 12);
  for (const [id, , m] of semua) {
    assert.deepEqual(m.map((b) => b.k), BAGIAN, id);
    assert.deepEqual(m.map((b) => b.n), BAGIAN.map((_, i) => i + 1), id);
    for (const b of m) assert.equal(typeof b.ada, "boolean", `${id} ${b.k}`);
  }
  const s = semua.find(([id]) => id === "surya")[2];
  assert.ok(s.every((b) => b.ada), "surya lengkap");
  assert.ok(s[4].agregat.jumlah > 0 && s[4].agregat.jumlah < 1000);
});

test("tiap kunci dinamis yang dipakai lembar ada di kamus id dan en", () => {
  const perlu = [...BAGIAN.map((k) => "le.b." + k), ...["rendah", "normal", "sedang", "waspada", "tinggi", "sangat-tinggi", "kritis"].map((k) => "le.kelas." + k)];
  for (const [, d, m] of semua) {
    for (const s of Object.keys(m[4].agregat?.status || {})) perlu.push("pj.st." + s);
    for (const k of [...Object.keys(m[7].kelas || {}), ...Object.keys(m[7].macet)]) perlu.push("le.kelas." + k);
    assert.ok(d);
  }
  const src = ["topik_lembar.js", "topik_potensi.js"].map((f) => readFileSync(new URL("../public/" + f, import.meta.url), "utf8")).join("");
  for (const m of src.matchAll(/\bt\("((?:le|pb)\.[\w.\-]*[\w\-])"/g)) perlu.push(m[1]);
  for (const k of perlu) for (const kk of kamus) assert.ok(kk[k], `kunci hilang: ${k}`);
});

test("tautan bab menunjuk bab yang ada; tautan halaman punya berkas; alamat lama tetap membuka lembar", () => {
  for (const [id, d, m] of semua) {
    for (const b of m) for (const n of b.bab || []) {
      assert.ok(d.naskah.bab[n] || n === 9 || n === 10, `${id}: bab ${n}`);
      assert.ok(ui.bab[n], `${id}: judul bab ${n}`);
    }
    const u = new URL(rumahTopik(id), "https://x");
    assert.ok(existsSync(new URL(`../public${u.pathname}.html`, import.meta.url)), id);
  }
  for (const h of ["sektor", "risiko", "hitung", "lelang", "rantai-global", "teknologi", "topik"]) assert.ok(existsSync(new URL(`../public/${h}.html`, import.meta.url)), h);
  assert.equal(tujuanAlihTek(new URL("https://x/topik?id=surya&lembar=1")), "/surya?tab=dasar&lembar=1");
  assert.equal(tujuanAlihTek(new URL("https://x/topik?id=surya")), "/surya?tab=dasar");
});

test("potensi dan lembar tercatat di indeks cari dan katalog data", () => {
  const cari = JSON.stringify(baca("cari/topik"));
  assert.ok(cari.includes("/topik#potensi-" + potensi.butir[0].id) && cari.includes("lembar=1"));
  const k = JSON.stringify(baca("katalog_data").berkas);
  assert.ok(k.includes("lembar_energi.json") && k.includes("potensi_belum.json"));
});

test("nama sumber dan teks tidak memuat nama berkas atau catatan kerja", () => {
  const teks = JSON.stringify([lembar, potensi]).replace(/"url":"[^"]*"/g, "");
  assert.doesNotMatch(teks, /data repo|\brepo\b|\.json|\.mjs/i);
});

test("awalan pb.bd tidak menimpa kunci halaman proyek besar", () => {
  assert.equal(kamus[0]["pb.bd.judul"], "Potensi yang belum digarap");
  assert.match(kamus[0]["pb.judul"], /^Proyek besar/);
});

test("angka utama bagian 4 memakai kapasitas terpasang bila naskah punya, bukan potensi", () => {
  for (const id of ["surya", "bayu", "hidro", "panas-bumi", "bioenergi"]) assert.match(semua.find(([x]) => x === id)[2][3].utama.label.id, /terpasang/i, id);
});

test("isi bagian tidak kosong diam-diam dan angka utama bersumber", () => {
  for (const [id, , m] of semua) {
    const [, tek, riset, integ, , biaya, , risiko] = m;
    assert.ok(tek.teks?.id && tek.rujukan.length, `${id}: teknologi`);
    for (const b of [riset.siap || riset.uji || riset.karya ? riset : null, integ.utama ? integ : null, biaya.irr ? biaya : null, risiko.kelas ? risiko : null]) if (b) {
      assert.ok(b.rujukan.length, `${id} ${b.k}: tanpa sumber`);
      for (const r of b.rujukan) assert.ok((r.nama || (kamus[0][r.k] && kamus[1][r.k])) && r.url && r.tahun, `${id} ${b.k}: rujukan`);
    }
  }
  for (const id of ["energi-laut", "nuklir", "penyimpanan"]) assert.equal(semua.find(([x]) => x === id)[2][3].terpasang, false, id);
});

test("angka lembar: tahun bukan angka besar, rentang tidak dijadikan titik tengah", () => {
  for (const bag of Object.values(lembar.energi)) for (const x of Object.values(bag).flat()) {
    if (!x.angka) continue;
    assert.ok(!(x.angka.satuan === "tahun" && x.angka.nilai > 1900), x.teks.id);
    assert.doesNotMatch(x.angka.satuan + x.angka.satuan_en, /tengah|midpoint|modul$/i, x.teks.id);
    if (x.angka.sampai != null) assert.ok(x.angka.sampai > x.angka.nilai, x.teks.id);
  }
});
