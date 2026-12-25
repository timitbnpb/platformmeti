/* Gerbang: tiap href statis di public/**\/*.{html,js} menuju halaman, aset, atau rute yang benar-benar ada.
   href bersambung ("/p/${id}", "/o/" + id) hanya diperiksa awalannya; jangkar dan query tidak diperiksa. */
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { ekstrakRute } from "./_rute.mjs";
import { NAMA_TEKNOLOGI } from "../src/util.js";

const PUBLIK = fileURLToPath(new URL("../public/", import.meta.url));
const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
const daftar = readdirSync(PUBLIK, { recursive: true }).filter((f) => statSync(PUBLIK + f).isFile());

const objek = (nama) => worker.match(new RegExp(`const ${nama} = \\{([^\\n]*)\\};`))[1];
const ALIH = [...objek("ALIH_GABUNG").matchAll(/"(\/[^"]*)": "([^"]*)"/g)].map((m) => [m[1], m[2]]);
const BIDANG = [...objek("NAMA_BIDANG").matchAll(/(\w+): "/g)].map((m) => m[1]);

// Berkas statis; X.html dilayani di /X (auto-trailing-slash), kecuali yang sengaja 404 oleh worker (LANGSUNG_404).
const ADA = new Set(ALIH.map(([dari]) => dari));
for (const f of daftar) {
  if (!f.endsWith(".html")) { ADA.add("/" + f); continue; }
  const n = f.slice(0, -5);
  ADA.add(n === "index" ? "/" : "/" + n);
  if (n !== "direktori" && n !== "admin") ADA.add("/" + f);
}
// Rute dinamis worker.js. bukti = potongan sumber yang harus tetap ada di worker.js, supaya daftar ini tidak basi diam-diam.
const DINAMIS = [
  { akar: "/o/", re: /^\/o\/[^/]+$/, bukti: "([op])" },
  { akar: "/p/", re: /^\/p\/[^/]+$/, bukti: "([op])" },
  { akar: "/meti-wilayah/", re: /^\/meti-wilayah\/[^/]+(\/kelola)?$/, bukti: "\\/meti-wilayah\\/" },
  { akar: "/wilayah/", re: /^\/wilayah\/(\d{2})?$/, bukti: "\\/wilayah\\/" },
  { akar: "/event/", re: /^\/event\/[a-z0-9-]+$/, bukti: "\\/event\\/" },
  { akar: "/acara/", re: /^\/acara\/[a-z0-9-]{2,60}(\/hadir)?$/, bukti: "\\/acara\\/[a-z0-9-]{2,60}" },
  { akar: "/pustaka/kebijakan/", re: /^\/pustaka\/kebijakan\/[^/]+$/, bukti: "\\/pustaka\\/kebijakan\\/" },
  { akar: "/video/", re: /^\/video\/[\w-]{11}$/, bukti: "\\/video\\/" },
  { akar: "/anggota/", re: /^\/anggota\/\d+$/, bukti: "\\/anggota\\/" },
  { akar: "/teknologi/", re: new RegExp(`^/teknologi/(${Object.keys(NAMA_TEKNOLOGI).join("|")})$`), bukti: "\\/teknologi\\/" },
  { akar: "/bidang/", re: new RegExp(`^/bidang/(${BIDANG.join("|")})$`), bukti: "\\/bidang\\/" },
  { akar: "/program/", re: /^\/program\/[a-z0-9-]+$/, bukti: "\\/program\\/" },
  { akar: "/sistem/", re: /^\/sistem\/[a-z0-9_.-]+$/, bukti: "(sistem|kawasan)" },
  { akar: "/kawasan/", re: /^\/kawasan\/[a-z0-9_.-]+$/, bukti: "(sistem|kawasan)" },
  { akar: "/media/", re: /^\/media\/[a-z0-9-]{3,100}$/, bukti: "\\/media\\/" },
  { akar: "/alat-3d/denah/", re: /^\/alat-3d\/denah\/[a-z0-9-]+$/, bukti: "\\/alat-3d\\/denah\\/" },
  { akar: "/alat-3d/", re: /^\/alat-3d\/[a-z0-9-]+$/, bukti: "\\/alat-3d\\/(" },
  { akar: "/siaran-pers/", re: /^\/siaran-pers\/[^/]+$/, bukti: "siaran-pers\\/" },
  { akar: "/admin/", re: /^\/admin\/.*$/, bukti: "^\\/admin(\\/.*)?$" },
  { akar: "/sematan/", re: /^\/sematan\/.+$/, bukti: '"/sematan/"' },
  { akar: "/og/", re: /^\/og\/.+$/, bukti: '"/og/"' },
  { akar: "/berhenti", re: /^\/berhenti$/, bukti: '"/berhenti"' },
  { akar: "/daftar/lacak", re: /^\/daftar\/lacak$/, bukti: '"/daftar/lacak"' },
];
// Pengecualian: href yang sengaja tidak menuju apa pun. Kunci "berkas|href", nilai = alasan.
const KECUALI = {};

const { rute } = await ekstrakRute();
const API = [...rute.keys()].filter((k) => k.startsWith("GET ")).map((k) => k.slice(4));
const polaApi = API.map((p) => new RegExp("^" + p.replace(/:[a-z_]+/g, "[^/]+") + "$"));

// jalur utuh (awalan=false) atau awalan href bersambung (awalan=true)
function sah(jalur, awalan) {
  if (!awalan) return ADA.has(jalur) || DINAMIS.some((d) => d.re.test(jalur)) || polaApi.some((r) => r.test(jalur));
  return [...ADA].some((a) => a.startsWith(jalur)) || DINAMIS.some((d) => jalur.startsWith(d.akar) || d.akar.startsWith(jalur))
    || API.some((p) => { const tetap = p.split(":")[0]; return tetap.startsWith(jalur) || (p.includes(":") && jalur.startsWith(tetap)); });
}
// href="..", href='..', href=`..`, href: "..", href = ".." (kutip di dalam ${} dilewati)
const HREF = /\bhref\s*[=:]\s*(\\?)(["'`])((?:\$\{(?:[^{}]|\{[^{}]*\})*\}|(?!\2)[^\\\n])*)/g;
function hrefs(berkas, isi) {
  const hasil = [];
  for (const m of isi.matchAll(HREF)) {
    let h = m[3];
    if (berkas.endsWith(".html") && h && !/^([a-z][a-z0-9+.-]*:|\/|#|\?|\$)/i.test(h)) h = "/" + h.replace(/^\.\//, "");
    if (!h.startsWith("/") || h.startsWith("//")) continue;
    const jalur = h.split(/[?#]|\$\{/)[0];
    const awalan = h.slice(jalur.length).startsWith("${") || (jalur.endsWith("/") && jalur !== "/");
    hasil.push({ h, jalur, awalan, baris: isi.slice(0, m.index).split("\n").length });
  }
  return hasil;
}
const mati = (berkas, isi) => hrefs(berkas, isi).filter((x) => !KECUALI[`${berkas}|${x.h}`] && !sah(x.jalur, x.awalan)).map((x) => `${berkas}:${x.baris} ${x.h}`);

test("tautan internal: tautan mati ditolak, yang sah diterima", () => {
  const sahSemua = `<a href="/peta#x"><a href="/o/\${id}"><a href="/bidang/esg"><a href="/peluang"><a href="peta?x=1"><a href="https://a.example"><a href="#x">\nlocation.href = "/masuk?ke=1"`;
  assert.deepEqual(mati("x.html", sahSemua), []);
  const buruk = `<a href="/tidak-ada"><a href="/bidang/ngawur">\n<a href="/hantu/\${id}"><a href="hantu.html"><a href="/direktori.html">`;
  assert.deepEqual(mati("x.html", buruk), ["x.html:1 /tidak-ada", "x.html:1 /bidang/ngawur", "x.html:2 /hantu/${id}", "x.html:2 /hantu.html", "x.html:2 /direktori.html"]);
});

test("tautan internal: daftar rute dinamis dan alih masih sesuai worker.js", () => {
  assert.deepEqual(DINAMIS.filter((d) => !worker.includes(d.bukti)).map((d) => d.akar), []);
  assert.ok(ALIH.length >= 20 && BIDANG.length >= 9 && API.length > 50, `alih ${ALIH.length}, bidang ${BIDANG.length}, api ${API.length}`);
  assert.deepEqual(ALIH.filter(([, ke]) => !sah(ke.split(/[?#]/)[0], false)).map(([a, b]) => `${a} -> ${b}`), [], "tujuan 301 tidak ada");
});

test("tautan internal: semua href statis di public/ punya tujuan", () => {
  const sumber = daftar.filter((f) => /\.(html|js)$/.test(f) && !f.startsWith("vendor/")).sort();
  let n = 0;
  const salah = sumber.flatMap((f) => { const isi = readFileSync(PUBLIK + f, "utf8"); n += hrefs(f, isi).length; return mati(f, isi); });
  assert.ok(sumber.length > 400 && n > 1000, `hanya ${sumber.length} berkas, ${n} href terbaca; pemindai buta?`);
  const basi = Object.keys(KECUALI).filter((k) => !daftar.includes(k.split("|")[0]));
  assert.deepEqual(basi, []);
  assert.equal(salah.length, 0, `${salah.length} tautan mati\n${salah.join("\n")}`);
});
