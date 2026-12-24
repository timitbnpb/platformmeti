// Gerbang muat malas /direktori dan /masuk (tanpa build step, jadi kontrak antar berkas dijaga uji ini):
// 1. direktori.js (inti) dan public/direktori/<modul>.js saling cocok: tiap nama yang diminta modul dari INTI disediakan konteks(),
//    tiap pintu punya rintisan di inti dan dikembalikan modulnya, daftar CSS modul sama dengan berkas yang ada.
// 2. Muatan awal tidak membengkak lagi (ambang ukuran inti), skrip awal diunduh paralel, <img> berdimensi.
// 3. /masuk tidak menarik kepala situs: graf impor statis masuk.js tetap kecil.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PUB = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public");
const baca = (f) => fs.readFileSync(path.join(PUB, f), "utf8");
const INTI = baca("direktori.js");
const DIR = fs.readdirSync(path.join(PUB, "direktori")).sort();
const MODUL_JS = DIR.filter((f) => f.endsWith(".js")).map((f) => f.slice(0, -3));
const MODUL_CSS = DIR.filter((f) => f.endsWith(".css")).map((f) => f.slice(0, -4));

const PINTU = Function("return " + INTI.match(/const MODUL_PINTU = (\{.*?\});/)[1])();
const konteks = INTI.slice(INTI.indexOf("function konteks() {"), INTI.indexOf("const gayaModul"));
const tetap = new Set(konteks.slice(konteks.indexOf("||= {") + 5).split("\n").filter((b) => !/\bget /.test(b)).join(" ").match(/[A-Za-z_$][\w$]*/g));
const hidup = new Set([...konteks.matchAll(/get ([\w$]+)\(\) \{ return \1; \}, set \1\(v\) \{ \1 = v; \}/g)].map((m) => m[1]));

test("tiap modul terdaftar punya berkas, dan tiap berkas modul terdaftar", () => {
  assert.deepEqual(Object.keys(PINTU).sort(), MODUL_JS);
  const css = Function("return " + INTI.match(/const MODUL_CSS = new Set\((\[.*?\])\)/)[1])();
  assert.deepEqual([...css].sort(), MODUL_CSS, "MODUL_CSS di direktori.js harus sama dengan berkas public/direktori/*.css");
  for (const m of MODUL_CSS) assert.ok(PINTU[m], `direktori/${m}.css tanpa modul JS`);
});

test("kontrak INTI: nama yang diminta modul disediakan konteks(), keadaan berubah lewat pengambil dan penyetel", () => {
  for (const m of MODUL_JS) {
    const s = baca(`direktori/${m}.js`);
    assert.match(s, /^export default function pasang\(INTI\) \{$/m, `${m}: bentuk modul`);
    const minta = s.match(/^  const \{([^}]*)\} = INTI;$/m);
    assert.ok(minta, `${m}: baris const {...} = INTI`);
    for (const n of minta[1].split(",").map((x) => x.trim()).filter(Boolean)) {
      assert.ok(tetap.has(n), `${m}: "${n}" diminta dari INTI tetapi tidak ada di konteks() direktori.js`);
      assert.ok(!hidup.has(n), `${m}: "${n}" berubah nilainya di inti, pakai INTI.${n} (jangan di-destructure, nilainya basi)`);
    }
    for (const [, n] of s.matchAll(/\bINTI\.([A-Za-z_$][\w$]*)/g)) assert.ok(hidup.has(n), `${m}: INTI.${n} tanpa get/set di konteks()`);
    const kembali = s.match(/^  return \{([^}]*)\};\n\}\n$/m);
    assert.ok(kembali, `${m}: baris return {pintu}`);
    assert.deepEqual(kembali[1].split(",").map((x) => x.trim()).sort(), [...PINTU[m]].sort(), `${m}: pintu yang dikembalikan`);
  }
});

test("tiap pintu punya rintisan di inti, dan inti tidak lagi memuat badan fungsinya", () => {
  for (const [m, ps] of Object.entries(PINTU)) for (const p of ps) {
    assert.ok(INTI.includes(`  function ${p}(...a) { return malas("${m}", "${p}", a); }`), `rintisan ${p}`);
    assert.equal(INTI.split(new RegExp(`^  (?:(?:async )?function ${p}\\(|const ${p} = )`, "m")).length, 2, `${p} dideklarasikan lebih dari sekali di tingkat atas direktori.js`);
  }
  for (const [, m] of INTI.matchAll(/muatModul\("([\w]+)"\)|\bfor \(const m of (\[[^\]]*\])\) muatModul\(m\)/g)) if (m) assert.ok(PINTU[m], `muatModul("${m}") tanpa modul`);
  const view = Function("return " + INTI.match(/MODUL_VIEW = (\{.*?\});/)[1])();
  for (const [v, m] of Object.entries(view)) assert.ok(PINTU[m], `MODUL_VIEW.${v} menunjuk modul ${m} yang tidak ada`);
});

test("modul bisa dipasang: pasang(INTI) jalan dan mengembalikan fungsi pintunya", async () => {
  const apa = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => "" : k === Symbol.iterator ? [][Symbol.iterator] : apa), apply: () => apa, construct: () => apa });
  const g = globalThis, lama = { document: g.document, location: g.location };
  g.document = apa; g.location ||= { href: "http://x.test/", search: "", hash: "" };
  try {
    for (const m of MODUL_JS) {
      const { default: pasang } = await import(path.join(PUB, "direktori", m + ".js"));
      const x = pasang(new Proxy({}, { get: (_, k) => (typeof k === "string" ? apa : undefined) }));
      for (const p of PINTU[m]) assert.equal(typeof x[p], "function", `${m}.${p}`);
    }
  } finally { g.document = lama.document; if (!lama.location) delete g.location; }
});

test("muatan awal: inti tidak membengkak lagi (view baru masuk modul, bukan direktori.js)", () => {
  const kb = (f) => fs.statSync(path.join(PUB, f)).size / 1024;
  assert.ok(kb("direktori.js") <= 330, `direktori.js ${kb("direktori.js").toFixed(0)} KB > 330 KB: pindahkan view ke public/direktori/<modul>.js`);
  assert.ok(kb("direktori.css") <= 285, `direktori.css ${kb("direktori.css").toFixed(0)} KB > 285 KB: gaya view malas masuk public/direktori/<modul>.css`);
});

test("CSS modul ditunggu sebelum view digambar dan disisipkan tepat sesudah direktori.css", () => {
  assert.match(INTI, /Promise\.all\(\[import\(`\/direktori\/\$\{m\}\.js`\), gayaModul\(m\)\]\)/);
  assert.match(INTI, /l\.onload = l\.onerror = ok;/);
  assert.match(INTI, /querySelector\('link\[href\^="\/direktori\.css"\]'\)/);
  assert.match(INTI, /Promise\.all\(\[ambilData\(nama\), mod \? muatModul\(mod\) : null\]\)/, "bukaView menunggu modul bersama datanya");
});

test("skrip awal diunduh paralel: preload di kepala, sisipan async=false, tanpa await berantai", () => {
  const html = baca("direktori.html"), awal = baca("direktori_awal.js");
  for (const f of ["/fungsi_direktori.js", "/direktori.js"]) assert.match(html, new RegExp(`<link rel="preload" href="${f.replace(/[/.]/g, "\\$&")}" as="script">`));
  assert.match(html, /<link rel="modulepreload" href="\/inti\/kepala\.js">/);
  assert.match(awal, /s\.async = false;/);
  assert.match(awal, /await Promise\.all\(\[muat\("\/fungsi_direktori\.js"\), muat\("\/direktori\.js"\)\]\)/);
  assert.doesNotMatch(awal, /await muat\(/);
});

test("<img> di direktori berdimensi dan didekode asinkron (kecuali dokumen cetak)", () => {
  let tanpa = 0;
  for (const f of ["direktori.js", ...MODUL_JS.map((m) => `direktori/${m}.js`)]) {
    for (const [tag] of baca(f).matchAll(/<img (?:[^>$`]|\$\{(?:[^{}]|\{[^{}]*\})*\})*>/g)) {
      if (!/\bwidth=/.test(tag) || !/\bheight=/.test(tag)) { tanpa++; assert.equal(f, "direktori/cetak.js", `${f}: ${tag.slice(0, 80)} tanpa width/height`); continue; }
      assert.match(tag, /decoding="async"/, `${f}: ${tag.slice(0, 80)}`);
    }
  }
  assert.ok(tanpa <= 3, `${tanpa} <img> tanpa dimensi`);
});

test("/masuk: graf impor statis masuk.js kecil dan tidak menarik kepala situs", () => {
  const lihat = new Set(), antre = ["/masuk.js"];
  while (antre.length) {
    const f = antre.pop(); if (lihat.has(f)) continue; lihat.add(f);
    for (const [, p] of baca(f.slice(1)).matchAll(/^import\s+(?:[^"']*?from\s+)?["']([^"']+)["'];?/gm)) antre.push(p);
  }
  assert.ok(!lihat.has("/inti/kepala.js"), "masuk.js tidak boleh mengimpor inti/kepala.js (menarik 20-an modul navigasi)");
  assert.ok(lihat.size <= 12, `masuk.js menarik ${lihat.size} modul: ${[...lihat].join(" ")}`);
  for (const f of lihat) assert.ok(f === "/masuk.js" || f === "/i18n.js" || f.startsWith("/inti/"), `${f} harus publik bagi tamu (regex PUBLIK src/worker.js)`);
  // setara cabang fokusAkun mulaiHalaman(): kelas dan elemen yang dilepas harus sama
  const kepala = baca("inti/kepala.js"), masuk = baca("masuk.js");
  const cabang = kepala.slice(kepala.indexOf("if (fokusAkun) {"), kepala.indexOf("return saya;", kepala.indexOf("if (fokusAkun) {")));
  assert.match(cabang, /classList\.add\("jm-fokus-akun"\)/); assert.match(masuk, /classList\.add\("jm-fokus-akun"\)/);
  const lepas = [...cabang.matchAll(/getElementById\("(\w+)"\)\?\.remove\(\)/g)].map((m) => m[1]);
  assert.deepEqual(["kepala", ...lepas].sort(), Function("return " + masuk.match(/for \(const id of (\[[^\]]*\])\) document\.getElementById\(id\)\?\.remove\(\)/)[1])().sort());
  assert.match(masuk, /await mulaiBahasa\(saya\.bahasa\)/);
});

test("beranda: muatan awal tidak menarik data berat bagian bawah", () => {
  const s = baca("beranda.js"), awal = s.slice(s.indexOf("async function main()"), s.indexOf('document.addEventListener("jm:bahasa"'));
  assert.ok(awal.includes("pasangBawah(R)"), "penjaga: blok muatan awal terbaca");
  assert.doesNotMatch(awal, /gambarDataset/, "dataset digambar pasangBawah saat digulir");
  assert.doesNotMatch(awal, /muat\("regulasi"\)/, "kartu digambar dari ringkas");
  assert.match(awal, /saatDekat\("eko", \[[^\]]*\], gambarEkosistem\)/);
  assert.match(awal, /saatDekat\("jalur", \["ekoJalur"\], gambarJalur\)/);
  assert.doesNotMatch(awal, /gambar(Ekosistem|Jalur)\(/);
  assert.match(s, /new IntersectionObserver\(/);
});
