// uang_proyek.json: tiap angka bersumber, rujukan ada, proyek gabungan tidak muncul dua kali, dan hasil bangun sama bila diulang.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { bangun, muat } from "../scripts/pipa/uang_proyek.mjs";
import { MIN_CONTOH } from "../public/inti/uang_rumus.js";

const d = JSON.parse(fs.readFileSync("public/data/uang_proyek.json", "utf8")), M = muat();
const URL_SAH = /^https?:\/\//;

test("hasil bangun ulang sama dengan berkas yang terbit", () => assert.deepEqual(JSON.parse(JSON.stringify(bangun(M, d.dibangun_pada))), d));

test("tiap nilai investasi, harga jual, dan pendanaan punya sumber", () => {
  for (const b of d.baris) {
    if (b.investasi) assert.match(b.sumber || "", URL_SAH, b.id);
    if (b.ppa) assert.match(b.ppa.sumber || "", URL_SAH, b.id);
    for (const p of b.pendana) assert.match(p.url || "", URL_SAH, b.id + " " + p.id);
  }
});

test("biaya per MW hanya untuk lingkup yang jelas", () => {
  assert.ok(d.baris.some((b) => b.usd_per_mw > 0));
  for (const b of d.baris) if (b.usd_per_mw != null) assert.ok(b.mw_lingkup > 0 && b.lingkup !== "tidak-jelas" && ["terhitung", "perlu-periksa"].includes(b.keadaan), b.id);
  for (const r of d.ringkas) assert.equal(r.tengah != null, r.jumlah >= MIN_CONTOH, r.tek);
});

test("id unik, bukan proyek yang sudah digabung, dan profil pendana ada", () => {
  const gabung = new Set(M.proyek.baris.filter((p) => p.gabung_ke).map((p) => p.id)), profil = new Set(M.profil.baris.map((p) => p.id));
  assert.equal(new Set(d.baris.map((b) => b.id)).size, d.jumlah);
  for (const b of d.baris) { assert.ok(!gabung.has(b.id), b.id); for (const p of b.pendana) if (p.profil) assert.ok(profil.has(p.profil)); }
});
