/* GM-17: tata letak poster (poster_hitung.js) dengan data lembar fakta nyata. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { refTopik, bungkus, susunPoster, tombolPosterHtml, LEBAR, TINGGI } from "../public/inti/poster_hitung.js";
import { butirLembar } from "../public/inti/lembar_teks.js";

const d = JSON.parse(readFileSync(new URL("../public/data/lembar_fakta.json", import.meta.url), "utf8"));
const ukur = (s, px) => s.length * px * 0.56;
const f = { angka: (n) => String(n), tanggal: (s) => s, satuan: (s) => s };

test("bungkus: tidak ada huruf hilang, tiap baris muat, kata raksasa dipecah", () => {
  const u = (s) => s.length * 10;
  const b = bungkus("Daerah Istimewa Yogyakarta " + "x".repeat(25), 100, u);
  assert.ok(b.every((x) => u(x) <= 100));
  assert.equal(b.join("").replace(/ /g, ""), "DaerahIstimewaYogyakarta" + "x".repeat(25));
  assert.deepEqual(bungkus("", 100, u), []);
  assert.deepEqual(bungkus(null, 100, u), []);
});

test("semua lembar nyata muat di kanvas, sumber dan tanggal tiap angka ikut tercetak", () => {
  for (const l of d.lembar) {
    const isi = butirLembar(l, "id", f).map((x) => ({ label: x.label, nilai: x.nilai, catatan: [`${x.sumber}, ${x.tanggal}`, x.est ? x.cara : ""] }));
    const { kartu, skala } = susunPoster(isi, ukur);
    assert.equal(kartu.length, l.angka.length, l.ref);
    assert.ok(skala > 0.6, `${l.ref}: huruf terlalu kecil (${skala})`);
    kartu.forEach((k, i) => {
      assert.ok(k.x >= 0 && k.x + k.w <= LEBAR && k.y + k.h <= TINGGI - 100 + 0.01, `${l.ref}/${i}`);
      const teks = k.baris.map((z) => z.teks).join(" ").replace(/\s/g, "");
      for (const s of [isi[i].label, isi[i].nilai, isi[i].catatan[0]]) assert.ok(teks.includes(s.replace(/\s/g, "")), `${l.ref}: ${s}`);
    });
  }
});

test("rujukan topik hanya ke lembar yang ada; masukan asing ditolak", () => {
  const ada = new Set(d.lembar.map((l) => l.ref));
  for (const t of ["surya", "bayu", "hidro", "panas-bumi", "bioenergi", "sampah-energi"]) assert.ok(ada.has(refTopik(t)), t);
  for (const t of ["karbon", "nuklir", "toString", "", undefined]) assert.equal(refTopik(t), null);
  assert.doesNotMatch(tombolPosterHtml('11"><img'), /<img/);
});
