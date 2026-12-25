// Layar Potensi Indonesia (E-49): kunci kamus ptn.* lengkap di tiga bahasa (statis dan yang dibentuk dari data), satu lapisan koroplet berpemilih di /peta,
// panel provinsi terpasang di /wilayah, bagian berbasis alam terpasang di /bioenergi, CSS tanpa warna tertanam.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const baca = (f) => readFileSync(new URL("../public/" + f, import.meta.url), "utf8");
const json = (f) => JSON.parse(baca(f));
const BERKAS = ["potensi.html", "potensi.js", "potensi_dunia.js", "potensi_banding.js", "potensi_peta.js", "potensi_prov.js", "bio_alam.js"];
const KAMUS = ["id", "en", "zh"].map((b) => json(`i18n/${b}.json`));
const ada = (f) => existsSync(new URL("../public/data/potensi/" + f, import.meta.url));

test("kunci ptn.* statis ada di kamus id, en, zh", () => {
  const hilang = [];
  for (const f of BERKAS) for (const m of baca(f).matchAll(/["`](ptn\.[a-z0-9_.\-]+)["`]/g)) if (!m[1].endsWith(".") && !KAMUS.every((k) => m[1] in k)) hilang.push(`${f}: ${m[1]}`);
  assert.deepEqual(hilang, []);
});
test("kunci ptn.* yang dibentuk dari nilai data ada di kamus", { skip: !["dunia", "banding", "provinsi", "lapisan"].every((n) => ada(n + ".json")) }, () => {
  const d = json("data/potensi/dunia.json"), b = json("data/potensi/banding.json"), p = json("data/potensi/provinsi.json"), l = json("data/potensi/lapisan.json"), perlu = new Set();
  for (const s of d.sumber_daya) { perlu.add("ptn.klp." + s.kelompok); for (const u of s.ukuran) perlu.add("ptn.jenis." + u.jenis); for (const k of s.klaim) perlu.add("ptn.vonis." + k.nilai); }
  for (const i of b.indikator) { perlu.add("ptn.bd.klp." + i.kelompok); perlu.add("ptn.arah." + i.arah); }
  for (const a of b.agenda) perlu.add("ptn.pihak." + a.pihak);
  for (const x of p.provinsi) { for (const u of [...x.unggulan, ...x.analisis.map((a) => a.sumber_daya)]) perlu.add("ptn.sd." + u); for (const o of x.peluang) perlu.add("ptn.waktu." + o.waktu); }
  for (const x of l.lapisan) { perlu.add("ptn.klp." + x.kelompok); if (!x.nama) perlu.add("ptn.sd." + x.id); }
  assert.deepEqual([...perlu].filter((k) => !KAMUS.every((m) => k in m)), []);
});
test("/peta: tepat satu lapisan potensi, berjenis koroplet, dengan pemilih sumber daya", () => {
  const a = json("data/peta_lapisan.json").lapisan.filter((x) => x.kelompok === "potensi");
  assert.equal(a.length, 1);
  assert.equal(a[0].jenis, "koroplet");
  assert.match(baca("peta_lapis.js"), /pilih: \(k, id\) => potensiKoro/);
  assert.match(baca("peta.js"), /id="pnSd"/);
});
test("panel provinsi terpasang di /wilayah dan bagian berbasis alam di /bioenergi", () => {
  assert.match(baca("wilayah_profil.js"), /pasangDiWilayah/);
  assert.match(baca("bioenergi.js"), /k: "alam"/);
  assert.match(baca("bio_alam.js"), /export async function mulai\(/);
});
test("potensi.css tanpa hex dan tanpa px pada font", () => {
  const c = baca("potensi.css");
  assert.doesNotMatch(c, /#[0-9a-f]{3,8}\b/i);
  assert.doesNotMatch(c, /font[^;{}]*\d+px/);
});
