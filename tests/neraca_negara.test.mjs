// Neraca potensi (/potensi) dan pelajaran negara (/jalan-uruguay): berkas terbit sama dengan hasil pemecah, lolos skema, dan data salah ditolak.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as neraca from "../scripts/pipa/neraca.mjs";
import * as negara from "../scripts/pipa/pelajaran_negara.mjs";

const json = (f) => JSON.parse(readFileSync(new URL("../" + f, import.meta.url), "utf8"));
const rusak = (x, ubah) => { const y = structuredClone(x); ubah(y); return y; };

test("neraca: terbit sama dengan pemecah, lolos skema, sisa berupa rentang", () => {
  const h = neraca.bangun(json("data/potensi_neraca/neraca_potensi.json"));
  assert.deepEqual(json("public/data/potensi/neraca.json"), h.utama);
  assert.deepEqual(json("public/data/potensi/neraca_provinsi.json"), h.provinsi);
  assert.deepEqual(neraca.periksa(h), []);
  const surya = h.utama.nasional.find((e) => e.id === "surya").sisa_belum_ada_proyek;
  assert.deepEqual([surya.nilai, surya.batas_atas.nilai], [1622, 13920]);
});

test("neraca: data salah ditolak", () => {
  const h = neraca.bangun(json("data/potensi_neraca/neraca_potensi.json"));
  const kasus = {
    "sisa tunggal": (y) => { delete y.utama.nasional[0].sisa_belum_ada_proyek.batas_atas; },
    "tanpa EST": (y) => { delete y.utama.nasional[0].sisa_belum_ada_proyek.est; },
    "tanpa sumber": (y) => { delete y.utama.nasional[0].terpasang.sumber; },
    "sumber hantu": (y) => { y.utama.nasional[0].terpasang.sumber = "s999"; },
    "kosong tanpa alasan": (y) => { y.utama.nasional[0].terpasang = { nilai: null }; },
    "prioritas kurang": (y) => { y.utama.prioritas.garap_dulu.pop(); },
    "garis panjang": (y) => { y.utama.judul.id = "a \u2014 b"; },
    "catatan internal": (y) => { y.utama.judul.id = "lewat inti/x.js"; },
    "rumus notasi": (y) => { y.utama.nasional[0].selisih_ke_potensi.rumus = "ceil(x)"; },
    "kriteria satu bahasa": (y) => { y.utama.prioritas.kriteria.biaya = "1,5 - LCOE/BPP"; },
    "skenario internal": (y) => { y.utama.prioritas.uji_kepekaan.skenario[0].nama = "dasar"; },
    "provinsi hilang": (y) => { y.provinsi.baris.pop(); },
  };
  for (const [nama, ubah] of Object.entries(kasus)) assert.notDeepEqual(neraca.periksa(rusak(h, ubah)), [], nama);
});

test("pelajaran negara: terbit sama dengan pemecah dan lolos skema", () => {
  const h = negara.bangun(json("data/negara/pelajaran_negara.json"));
  assert.deepEqual(json("public/data/uruguay/negara.json"), h.ringkas);
  assert.deepEqual(json("public/data/uruguay/negara_rinci.json"), h.rinci);
  assert.deepEqual(negara.periksa(h), []);
});

test("pelajaran negara: data salah ditolak", () => {
  const h = negara.bangun(json("data/negara/pelajaran_negara.json"));
  const kasus = {
    "negara hilang": (y) => { y.ringkas.negara.pop(); },
    "porsi 120 persen": (y) => { y.ringkas.negara[0].porsi_listrik.nilai[0][1] = 120; },
    "porsi tanpa sumber": (y) => { y.ringkas.negara[0].porsi_listrik.sumber = []; },
    "tanpa tidak bisa ditiru": (y) => { y.rinci.negara.uruguay.tidak_bisa_ditiru = []; },
    "langkah tanpa sumber": (y) => { y.rinci.negara.uruguay.langkah[0].sumber = []; },
    "Kosta Rika tanpa catatan": (y) => { delete y.ringkas.negara.find((n) => n.id === "kosta-rika").catatan; },
    "bukan analisis": (y) => { y.ringkas.pelajaran[0].tanda = "fakta"; },
    "catatan riset": (y) => { y.ringkas.catatan.id = "Tidak saya periksa."; },
    "rujukan berkas": (y) => { y.ringkas.catatan.id = "public/data/x.json"; },
  };
  for (const [nama, ubah] of Object.entries(kasus)) assert.notDeepEqual(negara.periksa(rusak(h, ubah)), [], nama);
});

test("kunci jru.ng.* dan ptn.nr.* dipakai modul ada di id, en, zh (termasuk yang dibentuk dari data)", () => {
  const K = ["id", "en", "zh"].map((b) => json(`public/i18n/${b}.json`));
  const perlu = new Set();
  for (const f of ["public/potensi_neraca.js", "public/jalan_uruguay_negara.js"])
    for (const m of readFileSync(new URL("../" + f, import.meta.url), "utf8").matchAll(/["](ptn\.[a-z0-9_.-]+|jru\.[a-z0-9_.-]+)["]/g)) if (!m[1].endsWith(".")) perlu.add(m[1]);
  for (const n of json("public/data/uruguay/negara.json").negara) for (const s of Object.keys(n.bauran_terbaru)) perlu.add("jru.ng.s." + s);
  const N = json("public/data/potensi/neraca.json");
  for (const k of Object.keys(N.prioritas.bobot)) perlu.add("ptn.nr.kr." + k);
  for (const u of ["sisa", "selisih", "proyek", "terpasang"]) perlu.add("ptn.nr.u." + u);
  for (const k of ["terpasang", "konstruksi", "izin", "rencana"]) perlu.add("ptn.nr.k." + k);
  assert.deepEqual([...perlu].filter((k) => !K.every((m) => m[k])), []);
});
