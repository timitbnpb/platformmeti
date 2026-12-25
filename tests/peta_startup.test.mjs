// Peta startup (LEMBAR-LENGKAP §7): pemetaan sektor/tahap, tanpa kembar, jumlah peta = jumlah matriks, sumber wajib, tautan /o/ hidup.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { bangun, bacaSumber, KE_SEKTOR, KE_TAHAP } from "../scripts/pipa/peta_startup.mjs";
import { SEKTOR, TAHAP, BAWAAN, saring, matriks, petaHitung, ringkas, dariUrl, keUrl } from "../public/inti/peta_startup_saring.js";

const akar = new URL("../", import.meta.url);
const baca = (p) => JSON.parse(readFileSync(new URL(p, akar), "utf8"));
const D = baca("public/data/peta_startup.json");

test("berkas terbitan sama dengan hasil pembangun", () => {
  assert.deepEqual(D, JSON.parse(JSON.stringify(bangun(bacaSumber()))), "jalankan node scripts/pipa/peta_startup.mjs");
});

test("pemetaan: tabel hanya menunjuk sektor dan tahap yang ada; yang tak terpetakan dihitung, tidak dimuat", () => {
  for (const v of Object.values(KE_SEKTOR)) assert.ok(SEKTOR.includes(v), v);
  for (const v of Object.values(KE_TAHAP)) assert.ok(TAHAP.includes(v), v);
  const org = (id, kepakaran, peran_rantai, extra) => ({ id, nama: id, kategori: { kode: "swasta" }, kepakaran, peran_rantai, sumber: [{ id: "x", url: "https://example.org/" + id }], ...extra });
  const d = bangun({
    masukan: { startup: [], kembar: [{ dipertahankan: "a", digabung: ["a2"] }] },
    org: { baris: [org("a", ["surya"], ["EPC"]), org("a2", ["bayu"], ["IPP"]), org("b", ["gas"], ["EPC"]), org("c", ["surya"], ["lembaga"]), org("d", [], []), org("e", ["surya"], ["EPC"], { sumber: [] }), org("f", ["surya"], ["EPC"], { kategori: { kode: "pemda" } })] },
    proyek: { baris: [] }, pusat: { adm1: {}, adm2: [] },
  });
  assert.deepEqual(d.baris.map((x) => [x.id, x.sk, x.th]), [["a", ["surya", "angin"], ["pengembang", "epc"]]]);
  assert.deepEqual(d.tak, { sektor: 1, tahap: 1, keduanya: 1, sumber: 1 });
  assert.deepEqual(d.alih, { a2: "a" });
});

test("tanpa kembar: id dan nama unik, id yang digabung tidak muncul", () => {
  const unik = (a, apa) => assert.deepEqual(a.filter((x, i) => a.indexOf(x) !== i), [], apa);
  unik(D.baris.map((r) => r.id), "id");
  unik(D.baris.map((r) => r.n.toLowerCase().replace(/^pt\.? /, "")), "nama");
  unik(D.baris.filter((r) => r.st && r.w).map((r) => new URL(r.w).hostname.replace(/^www\./, "")), "situs startup");
  for (const id of Object.keys(D.alih)) assert.ok(!D.baris.some((r) => r.id === id), id);
  assert.equal(D.alih.su_6936d259, "p_236f2f34ab");
  assert.equal(D.alih.p_343e7bc555, "su_1ffaaeb0");
});

test("tiap baris bersumber, bersektor, bertahap; tahun startup 2010 ke atas atau kosong; logo ada di repo", () => {
  for (const r of D.baris) {
    assert.ok(r.sb.length && r.sb.every(([n, u]) => n && /^https?:\/\//.test(u)), r.n + ": sumber");
    assert.ok(r.sk.length && r.th.length, r.n);
    if (r.st) assert.ok(r.t === null || r.t >= 2010, r.n + ": tahun " + r.t);
    if (r.lg) assert.ok(existsSync(new URL("public" + r.lg, akar)), r.lg);
  }
});

test("tautan /o/ menunjuk organisasi yang ada", () => {
  const ada = new Set(baca("public/data/organisasi.json").baris.map((o) => o.id));
  assert.deepEqual(D.baris.filter((r) => r.o && !ada.has(r.o)).map((r) => r.o), []);
});

test("jumlah peta = jumlah matriks untuk saringan yang sama", () => {
  const ids = (a) => [...new Set(a.map((r) => r.id))].sort();
  for (const semua of [false, true]) for (const mode of ["kantor", "kerja"]) for (const tambah of [{}, { sk: "surya" }, { th: "epc" }, { pv: "31" }, { pv: "51", sk: "surya" }, { q: "energ" }]) {
    const f = { ...BAWAAN, semua, mode, ...tambah }, a = saring(D.baris, f);
    const sel = ids(matriks(a, f).sel.flat(2)), h = petaHitung(a, mode), peta = ids([...[...h.prov.values()].flat(), ...h.tanpa]);
    assert.deepEqual(peta, sel, JSON.stringify(f));
    assert.equal(sel.length, ringkas(a).n);
    if (mode === "kantor") assert.equal([...h.prov.values()].reduce((n, x) => n + x.length, 0) + h.tanpa.length, a.length, "satu kantor per perusahaan");
  }
});

test("ringkasan menghitung sektor teramai dan tahap paling kosong", () => {
  const r = ringkas([{ sk: ["surya"], th: ["epc"] }, { sk: ["surya", "angin"], th: ["om"] }]);
  assert.deepEqual([r.n, r.sektor, r.tahap], [2, ["surya", 2], ["bahan", 0]]);
});

test("saringan bolak-balik lewat URL tanpa membuang parameter lain", () => {
  const f = { ...BAWAAN, semua: true, sk: "angin", th: "om", pv: "31", q: "ab c", mode: "kerja", lihat: "peta" };
  const u = keUrl(f, "?tab=startup");
  assert.ok(u.includes("tab=startup"));
  assert.deepEqual(dariUrl(u), f);
  assert.equal(keUrl(BAWAAN, ""), "");
  assert.deepEqual(dariUrl("?sektor=xx&prov=abc&lihat=z"), BAWAAN);
});

test("tiap sektor dan tahap berlabel di tiga bahasa", () => {
  for (const b of ["id", "en", "zh"]) {
    const k = baca(`public/i18n/${b}.json`);
    for (const x of [...SEKTOR.map((s) => "ps.st.sk." + s), ...TAHAP.map((s) => "ps.st.th." + s)]) assert.ok(k[x], b + " " + x);
  }
});

test("'pemasok' saja bukan bahan: tahap dipetakan per id atau dihitung tak terpetakan", () => {
  assert.equal(KE_TAHAP.pemasok, undefined);
  const r = (n) => D.baris.find((x) => x.n.includes(n));
  assert.equal(r("Ampotech"), undefined);
  assert.deepEqual(r("Seraphim").th, ["alat"]);
  assert.deepEqual(r("GE Vernova").th, ["alat"]);
});

test("logo yang nyaris tak terlihat di putih diberi kotak gelap", async () => {
  const sharp = (await import("sharp")).default, lewat = [];
  for (const r of D.baris.filter((x) => x.lg && !x.lgg)) {
    const data = await sharp(new URL("public" + r.lg, akar).pathname).ensureAlpha().raw().toBuffer();
    let isi = 0, tampak = 0;
    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3] / 255;
      if (a < 0.1) continue;
      const [x, y, z] = [0, 1, 2].map((j) => { const c = (data[i + j] * a) / 255 + 1 - a; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
      isi++;
      if (1.05 / (0.2126 * x + 0.7152 * y + 0.0722 * z + 0.05) >= 1.5) tampak++;
    }
    // hanya logo berlatar bening: kotak penuh membawa latarnya sendiri
    if (isi < 0.9 * (data.length / 4) && tampak < 0.18 * isi) lewat.push(`${r.n} ${r.lg}`);
  }
  assert.deepEqual(lewat, [], "tambahkan ke LOGO_TERANG di scripts/pipa/peta_startup.mjs");
});
