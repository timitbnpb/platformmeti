// Langkah terbit (scripts/mesin/bangun.mjs): bentuk, keutuhan rujukan, dan BATAS UKURAN. Batas hanya boleh turun.
import { test, before, after } from "node:test";
import { runInNewContext } from "node:vm";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, readFileSync, existsSync, readdirSync, cpSync, writeFileSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { bangun, HAL_ANALISIS, KOLOM_BERAT, KOLOM_BERAT_REGULASI, kunciDipakai } from "../scripts/mesin/bangun.mjs";

const BATAS = { jsKB: 600, kamusKB: 170, medianJsKB: 200, medianKamusKB: 50, cssKB: 420 };
let dir, h;
before(async () => { dir = mkdtempSync(join(tmpdir(), "meti-bangun-")); h = await bangun({ tujuan: dir, diam: true }); });
after(() => rmSync(dir, { recursive: true, force: true }));
const halaman = () => readdirSync(dir).filter((f) => f.endsWith(".html") && f !== "offline.html");
const median = (v) => v.sort((a, b) => a - b)[v.length >> 1];

test("tiap rujukan skrip, gaya, preload, dan kamus di HTML ada berkasnya dan bersidik", () => {
  for (const f of halaman()) {
    const s = readFileSync(join(dir, f), "utf8");
    const u = [...s.matchAll(/(?:src|href)="(\/[^"?#]+\.(?:js|css|json))"/g)].map((m) => m[1]).concat([...JSON.parse(s.match(/data-kamus="([^"]+)"/)[1].replaceAll("&quot;", '"')).id]);
    assert.ok(u.length > 5, f);
    for (const x of u) { assert.ok(existsSync(join(dir, x)), `${f}: ${x}`); if (!/^\/(vendor|data)\//.test(x)) assert.match(x, /^\/a\//, `${f}: ${x} tidak bersidik`); }
  }
});
test("kamus modul yang dimuat saat dibuka: berkasnya ada, bersidik, dan tidak mengulang kamus halamannya", () => {
  const s = readFileSync(join(dir, "admin.html"), "utf8"), baca = (n) => JSON.parse(s.match(new RegExp(`${n}="([^"]+)"`))[1].replaceAll("&quot;", '"')), json = (u) => JSON.parse(readFileSync(join(dir, u), "utf8"));
  const malas = baca("data-kamus-malas"), hal = Object.assign({}, ...baca("data-kamus").id.map(json));
  // tiap modul malas membawa satu kunci penanda miliknya: kamusnya memang berisi teks modul itu
  const PENANDA = { "/admin_iklan.js": "aik.b.letak", "/admin_isian.js": "is.o.status.konstruksi", "/admin_impor_chat.js": "is.o.status.konstruksi", "/admin_unit.js": "uad.b.pimpinan", "/admin_acara.js": "aac.muat_ket", "/admin_anggota_muat.js": "akg.m.peta", "/admin_anggota_kelola.js": "akg.c.j", "/admin_iuran_tagihan.js": "itg.buat", "/admin_mitra_pengurus.js": "amf.j", "/admin_pengetahuan_mitra.js": "apm.nk.izin.d", "/admin_pengurus_jabatan.js": "apj.baru_d", "/admin_anggota_putusan.js": "apt.baru_d", "/admin_kotak_aman.js": "aka.buka_awas", "/persuratan.js": "pst.k.perihal", "/admin_arsip.js": "aar.bantu", "/admin_koreksi_proyek.js": "kor.proyek.ket", "/inti/menu_ket.js": "ps.k.surya", "/inti/lonceng.js": "lc.j.lain" };
  assert.deepEqual(Object.keys(malas), Object.keys(PENANDA));
  for (const [modul, u] of Object.entries(malas)) for (const b of ["id", "en", "zh"]) {
    const k = json(u[b]);
    assert.match(u[b], /^\/a\/k_/); assert.ok(k[PENANDA[modul]], u[b]);
    assert.deepEqual(Object.keys(k).filter((x) => x in hal), []);
  }
});
test("modul berstatus tunggal: i18n, kepala, dan umum hanya ada di satu keluaran", () => {
  for (const m of ["public/i18n.js", "public/inti/kepala.js", "public/inti/umum.js"]) assert.equal([...h.luaran.values()].filter((v) => v.inputs[m]).length, 1, m);
});
test("halaman luring tetap memakai berkas asli yang disimpan service worker", () => {
  assert.doesNotMatch(readFileSync(join(dir, "offline.html"), "utf8"), /\/a\//);
  assert.doesNotMatch(readFileSync(join(dir, "offline.js"), "utf8"), /\/a\/|\bfrom\s*["']|\bimport\s*["'(]/);   // satu berkas utuh, tanpa pecahan
});
test("kamus halaman memuat kunci skrip klasik yang disisipkan (direktori.js)", () => {
  const s = readFileSync(join(dir, "direktori.html"), "utf8"), peta = JSON.parse(s.match(/data-kamus="([^"]+)"/)[1].replaceAll("&quot;", '"')).id;
  const ada = Object.assign({}, ...peta.map((u) => JSON.parse(readFileSync(join(dir, u), "utf8"))));
  for (const k of ["dir.til.sistem_data", "jm.pag.u.pakar", "so.ey"]) assert.ok(k in ada, k);
});
test("tiap modul sumber ikut digabung: modul mentah membawa salinan i18n dan umum kedua", () => {
  const masuk = new Set(h.masukan) /* termasuk modul yang isinya disisipkan esbuild ke pengimpornya (konstanta kurs) */, pub = new URL("../public/", import.meta.url);
  const semua = readdirSync(pub, { recursive: true }).filter((f) => /\.js$/.test(f) && !/^(vendor|data)\//.test(f)).filter((f) => /^\s*(import|export)\s/m.test(readFileSync(new URL(f, pub), "utf8")));
  const LUAR_HALAMAN = new Set(["offline.js", "inti/anon.js", "inti/rekon_rumus.js", "inti/samar.js"]) /* tiga terakhir hanya dipakai Worker dan pipeline */;
  assert.deepEqual(semua.filter((f) => !masuk.has("public/" + f) && !LUAR_HALAMAN.has(f)), []);
});
test("tidak ada komentar sumber di .js dan .css yang tayang, dan nama global tetap", () => {
  const semua = readdirSync(dir, { recursive: true }).filter((f) => /\.(js|css)$/.test(f) && !/^vendor\//.test(f));
  assert.ok(semua.length > 500);
  assert.deepEqual(semua.filter((f) => /^[ \t]*(\/\/|\/\*)/m.test(readFileSync(join(dir, f), "utf8"))), []);
  const pub = new URL("../public/", import.meta.url), asli = readFileSync(new URL("direktori.js", pub), "utf8"), jadi = readFileSync(join(dir, "direktori.js"), "utf8");
  for (const [, nama] of asli.matchAll(/^(?:async )?function (\w+)/gm)) assert.match(jadi, new RegExp(`function ${nama}\\(`), nama);
});
test("batas ukuran per halaman (byte sebelum dikompres)", () => {
  for (const r of h.ringkas) {
    assert.ok(r.js <= BATAS.jsKB * 1024, `${r.hal}: skrip ${r.js >> 10} KB > ${BATAS.jsKB}`);
    assert.ok(r.kamus <= BATAS.kamusKB * 1024, `${r.hal}: kamus ${r.kamus >> 10} KB > ${BATAS.kamusKB}`);
    const css = [...readFileSync(join(dir, r.hal), "utf8").matchAll(/rel="stylesheet" href="([^"]+)"/g)].reduce((n, m) => n + readFileSync(join(dir, m[1])).length, 0);
    assert.ok(css <= BATAS.cssKB * 1024, `${r.hal}: gaya ${css >> 10} KB > ${BATAS.cssKB}`);
  }
  assert.ok(median(h.ringkas.map((r) => r.js)) <= BATAS.medianJsKB * 1024);
  assert.ok(median(h.ringkas.map((r) => r.kamus)) <= BATAS.medianKamusKB * 1024);
});
test("kunciDipakai: kunci utuh, awalan yang disambung, dan kode kerangka modul", () => {
  const semua = new Set(["a.b", "a.b.j", "a.c.x", "a.c.y", "a.d", "md.tab", "md.tab.isu"]), awalan = new Map([["a", [...semua].filter((k) => k[0] === "a")], ["md", ["md.tab", "md.tab.isu"]]]);
  const k = (s) => [...kunciDipakai(s, semua, awalan)].sort();
  assert.deepEqual(k('t("a.d")'), ["a.d"]);
  assert.deepEqual(k("t(`a.c.${x}`)"), ["a.c.x", "a.c.y"]);
  assert.deepEqual(k('t("a.c." + x)'), ["a.c.x", "a.c.y"]);
  assert.deepEqual(k('const m = ["a.b"]'), ["a.b", "a.b.j"]);
  assert.deepEqual(k('halamanModul({ kode: "md" })'), ["md.tab", "md.tab.isu"]);
  assert.deepEqual(k('data-i18n-attr="aria-label:a.d;title:a.b"'), ["a.b", "a.b.j", "a.d"]);
});

test("halaman yang menanam kartu Ruang Analisis terdaftar di HAL_ANALISIS, supaya teks paketnya ikut", () => {
  const pub = new URL("../public/", import.meta.url), KE = { "o.js": "/o", "p.js": "/p", "data.js": "/data", "pengetahuan.js": "/pengetahuan", "ruang-analisis.js": "/ruang-analisis", "wilayah_profil.js": "/wilayah" };
  const pakai = readdirSync(pub).filter((f) => f.endsWith(".js") && /tanamAnalisis|\/inti\/analisis_kartu\.js|["']\/analisis\/(?!alat\.js|kartu\.css)/.test(readFileSync(new URL(f, pub), "utf8")));
  for (const f of pakai) assert.ok(HAL_ANALISIS.has(KE[f]), f);
});

test("organisasi.ringkas.json: baris sama, kolom berat hilang, di bawah 80 KB gzip", () => {
  const baca = (f) => JSON.parse(readFileSync(join(dir, "data", f), "utf8")), utuh = baca("organisasi.json"), r = baca("organisasi.ringkas.json");
  assert.deepEqual(r.baris.map((o) => o.id), utuh.baris.map((o) => o.id));
  assert.deepEqual(r.baris.flatMap((o) => Object.keys(o).filter((k) => KOLOM_BERAT.includes(k))), []);
  assert.ok(gzipSync(JSON.stringify(r)).length < 80 * 1024);
});

/* Modul yang meminta ?ringkas, dengan kolom yang dibaca dari baris organisasi. Modul baru wajib diperiksa dulu (beserta modul yang menerima barisnya) lalu dicatat di sini. Modul topik memakai organisasi_ringkas.json (potong_data.mjs). */
const RINGKAS = {
  "kiriman.js beranda.js diikuti.js portal.js berita.js siaran-pers-rinci.js video_detail.js": "id, nama, singkatan, proyek_ids",
  "rapor.js bidang.js": "id, nama, logo, jumlah",
  "sektor.js saya.js hitung/mesin.js": "kategori, kepakaran, peran_rantai, lokasi, situs, proyek_ids, logo",
  "pelacak.js proyek.js": "nama, nama_lain, logo, kategori, kepakaran, peran_rantai, internasional",
  "inti/tautan.js": "indeks nama: nama, singkatan, nama_lain, logo, kategori (graf hubungan tetap utuh karena membaca pengurus)",
};
test("hanya modul yang sudah diperiksa yang meminta ?ringkas, dan barisnya tidak dibaca kolom beratnya", () => {
  const pub = new URL("../public/", import.meta.url), baca = (f) => readFileSync(new URL(f, pub), "utf8");
  const peminta = readdirSync(pub, { recursive: true }).filter((f) => /\.js$/.test(f) && !/^(vendor|data)\//.test(f) && f !== "tema.js" && /\?ringkas/.test(baca(f)));
  const daftar = Object.keys(RINGKAS).flatMap((k) => k.split(" "));
  assert.deepEqual(peminta.sort(), daftar.sort());
  const berat = new RegExp(`\\b(o|org|orgs)\\??\\.(${KOLOM_BERAT.join("|")})\\b`);
  for (const f of daftar) if (f !== "inti/tautan.js") assert.doesNotMatch(baca(f), berat, f);
});

test("regulasi.ringkas.json: baris sama, kolom berat hilang, dan hanya halaman yang tidak membaca ringkasan yang memintanya", async () => {
  const baca = (f) => JSON.parse(readFileSync(join(dir, "data", f), "utf8")), utuh = baca("regulasi.json"), r = baca("regulasi.ringkas.json");
  assert.deepEqual(r.baris.map((o) => o.id), utuh.baris.map((o) => o.id));
  assert.deepEqual(r.baris.flatMap((o) => Object.keys(o).filter((k) => KOLOM_BERAT_REGULASI.includes(k))), []);
  const tema = readFileSync(new URL("../public/tema.js", import.meta.url), "utf8");
  const PETA = { "/data/regulasi.json": "r1", "/data/regulasi.ringkas.json": "r2", "/data/organisasi.ringkas.json": "o1" };
  const minta = async (pathname, u, { peta = PETA, vp = "{}" } = {}) => {
    const semua = [], window = { fetch: async (x) => { semua.push(x); return { ok: !!peta, json: async () => peta }; } };
    runInNewContext(tema, { window, addEventListener() {}, location: { pathname }, localStorage: { getItem: () => null, removeItem() {} }, document: { documentElement: { dataset: { v: "x", vp } }, head: { insertAdjacentHTML() {} } } });
    await window.fetch(u);
    return semua;
  };
  const akhir = async (...a) => (await minta(...a)).at(-1);
  for (const p of ["/regulasi", "/transisi-pltu", "/direktori", "/admin", "/isi-data"]) assert.equal(await akhir(p, "/data/regulasi.json"), "/data/regulasi.json?v=r1", p);
  for (const p of ["/", "/proyek", "/p/pj_1", "/direktori-anggota"]) assert.equal(await akhir(p, "/data/regulasi.json"), "/data/regulasi.ringkas.json?v=r2", p);
  assert.deepEqual(await minta("/proyek", "/data/organisasi.json?ringkas"), ["/data/versi.json?v=x", "/data/organisasi.ringkas.json?v=o1"]);
  // berkas publik memakai sidik yang ditanam (tanpa mengambil peta); di luar peta atau peta gagal = tanpa sidik; alamat lain tidak disentuh
  assert.deepEqual(await minta("/", "/data/beranda.json", { vp: '{"/data/beranda.json":"b1"}' }), ["/data/beranda.json?v=b1"]);
  assert.equal(await akhir("/", "/data/baru.json"), "/data/baru.json");
  assert.equal(await akhir("/", "/data/organisasi.ringkas.json", { peta: null }), "/data/organisasi.ringkas.json");
  assert.deepEqual(await minta("/", "/api/saya"), ["/api/saya"]);
});

test("versi data per berkas: mengubah satu berkas hanya mengubah sidik berkas itu", async () => {
  const sumber = realpathSync(mkdtempSync(join(tmpdir(), "meti-sumber-"))), tujuan = realpathSync(mkdtempSync(join(tmpdir(), "meti-bangun2-")));
  try {
    cpSync("public", sumber, { recursive: true });
    const f = join(sumber, "data/beranda.json");
    writeFileSync(f, readFileSync(f, "utf8") + "\n");
    await bangun({ sumber, tujuan, diam: true });
    const peta = (d) => JSON.parse(readFileSync(join(d, "data/versi.json"), "utf8")), lama = peta(dir), baru = peta(tujuan);
    assert.deepEqual(Object.keys(baru), Object.keys(lama));
    assert.ok(Object.keys(lama).length > 1000);
    assert.deepEqual(Object.keys(baru).filter((k) => baru[k] !== lama[k]), ["/data/beranda.json"]);
    assert.match(readFileSync(join(tujuan, "index.html"), "utf8"), new RegExp(`data-vp="[^"]*${baru["/data/beranda.json"]}`));
    for (const v of Object.values(baru)) assert.match(v, /^[0-9a-f]{10}$/); // bentuk yang diterima src/worker.js
  } finally { rmSync(sumber, { recursive: true, force: true }); rmSync(tujuan, { recursive: true, force: true }); }
});

test("penanda pelepas tinggi cadangan di <html> tidak dipakai gaya lain", () => {
  // 29 Des 2026: namanya sama dengan kotak info di inti/siap.css, sehingga seluruh halaman ikut diberi jarak dan garis tepi
  const kelas = /documentElement\.classList\.add\("([\w-]+)"\)/.exec(readFileSync("public/tema.js", "utf8"))[1];
  assert.ok(readFileSync("scripts/mesin/bangun.mjs", "utf8").includes(`html:not(.${kelas})`), "tema.js dan bangun.mjs harus memakai nama yang sama");
  const bentrok = readdirSync("public", { recursive: true }).filter((f) => f.endsWith(".css") && new RegExp(`\\.${kelas}(?![\\w-])`).test(readFileSync(`public/${f}`, "utf8")));
  assert.deepEqual(bentrok, []);
});
