// Gerbang jendela: "Cara hitung" selalu dibuka di jendela bersama (public/inti/jendela.js), tidak pernah melebar di dalam kartu.
// Merah bila ada <details> yang ringkasannya berlabel cara hitung tanpa penanda data-jendela, atau seksi exHtml yang
// topiknya cara hitung tanpa jendela: true. Pemeriksaan teks kode. Halaman /metode dikecualikan: memang halaman metode.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const CARA = /^cara (meng)?hitung/i;
const kamus = JSON.parse(readFileSync("public/i18n/id.json", "utf8"));
// kamus halaman (tt() dari public/data/teks_*.json) ikut; kalimat panjang yang hanya diawali "Cara menghitung" bukan label
const teksHalaman = readdirSync("public/data").filter((f) => /^teks_.*\.json$/.test(f)).flatMap((f) => Object.entries(JSON.parse(readFileSync("public/data/" + f, "utf8")).id || {}));
const KUNCI = new Set([...Object.entries(kamus), ...teksHalaman].filter(([, v]) => typeof v === "string" && v.length < 60 && CARA.test(v)).map(([k]) => k));
const KECUALI = new Set(["metode.js", "metode.html"]);
const jalan = (d, h = []) => { for (const n of readdirSync("public/" + d, { withFileTypes: true })) { const p = d + n.name; if (n.isDirectory()) { if (!/^(data|vendor|i18n|geo|img)\/$/.test(p + "/")) jalan(p + "/", h); } else if (/\.(js|html)$/.test(n.name) && !KECUALI.has(p)) h.push(p); } return h; };
const berkas = jalan("").map((f) => [f, readFileSync("public/" + f, "utf8")]);

const berlabelCara = (s, kunci) => [...s.matchAll(/\bt{1,2}\(\s*["'`]([\w.-]+)["'`]/g), ...s.matchAll(/data-i18n="([\w.-]+)"/g)].some((m) => kunci.has(m[1])) || CARA.test(s.replace(/\$\{[^}]*\}|<[^>]+>/g, "").trim());
export const detailsTanpaJendela = (s, kunci = KUNCI) => [...s.matchAll(/<details\b([^>]*)>\s*<summary\b[^>]*>([\s\S]*?)<\/summary>/g)].filter(([, atribut, ringkas]) => !/\bdata-jendela\b/.test(atribut) && berlabelCara(ringkas, kunci)).map((m) => m[0].slice(0, 90));
const kurung = (s, i) => { let d = 0; for (let j = i; j < s.length; j++) { if (s[j] === "(") d++; else if (s[j] === ")" && !--d) return s.slice(i, j + 1); } return s.slice(i); };
export const seksiTanpaJendela = (s, kunci = KUNCI) => [...s.matchAll(/\b(?:exHtml|ex)\(\{/g)].map((m) => kurung(s, m.index + m[0].length - 2)).filter((x) => { const t = /\btopik:\s*t{1,2}\(\s*["'`]([\w.-]+)["'`]/.exec(x); return t && kunci.has(t[1]) && !/\bjendela\b/.test(x); }).map((x) => x.slice(0, 90));

test("kamus punya label cara hitung yang dijaga", () => assert.ok(KUNCI.size >= 20, `hanya ${KUNCI.size} kunci`));

test("<details> berlabel cara hitung wajib bertanda data-jendela", () => {
  assert.deepEqual(berkas.flatMap(([f, s]) => detailsTanpaJendela(s).map((x) => `${f}: ${x}`)), [], "tambahkan data-jendela: isinya dibuka di jendela bersama, bukan melebar di tempat");
});

test("seksi exHtml bertopik cara hitung wajib jendela: true", () => {
  assert.deepEqual(berkas.flatMap(([f, s]) => seksiTanpaJendela(s).map((x) => `${f}: ${x}`)), [], "tambahkan jendela: true pada exHtml");
});

test("pemeriksa memang menolak", () => {
  const k = new Set(["x.cara"]);
  assert.equal(detailsTanpaJendela('<details class="a"><summary>${ikon("metode", 16)}${esc(t("x.cara"))}</summary><p></p></details>', k).length, 1);
  assert.equal(detailsTanpaJendela("<details><summary>Cara menghitung</summary></details>", k).length, 1);
  assert.equal(detailsTanpaJendela('<details class="a" data-jendela><summary>${esc(t("x.cara"))}</summary></details>', k).length, 0);
  assert.equal(detailsTanpaJendela('<details><summary>${esc(t("x.lain"))}</summary></details>', k).length, 0);
  assert.equal(seksiTanpaJendela('exHtml({ id: "a", topik: t("x.cara"), isiHtml: f(1) })', k).length, 1);
  assert.equal(seksiTanpaJendela('exHtml({ jendela: true, id: "a", topik: t("x.cara"), isiHtml: f(1) })', k).length, 0);
});
