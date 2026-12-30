import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SET, kelompok, saring, urutTerbaru, sumberPemerintah, matriks, kodeTek, TEK, perTriwulan, perBulan, perdaProvinsi, sumbuCacah, topikStatus, topikTahun } from "../public/keb_pantau_hitung.js";

const J = (f) => JSON.parse(readFileSync(new URL("../public/data/" + f, import.meta.url), "utf8"));

test("sumber pemerintah: hanya https domain go.id", () => {
  assert.ok(sumberPemerintah("https://www.esdm.go.id/x"));
  for (const u of ["https://metiires.or.id/n", "https://www.cnbcindonesia.com/x", "https://go.id.contoh.com/", "http://www.dpr.go.id/", "javascript:alert(1)", "", null]) assert.ok(!sumberPemerintah(u), String(u));
});

test("tiap set dari data nyata: baris pemerintah saja, terbaru dulu, bertanggal periksa, rumah", () => {
  for (const [k, s] of Object.entries(SET)) {
    const h = s.olah(J(s.berkas));
    assert.ok(h.baris.every((r) => sumberPemerintah(r.sumber) && r.judul && (r.ke === null || r.ke.startsWith("/")) && r.tek.every((x) => TEK.includes(x))), k);
    const t = h.baris.map((r) => r.tanggal || "");
    assert.deepEqual(t, t.toSorted().reverse(), k);
    assert.match(h.periksa, /^\d{4}-\d{2}-\d{2}/, k);
  }
  assert.ok(SET.regulasi.olah(J("regulasi.json")).baris.length > 400);
  const t = SET.lelang.olah(J("lelang.json"));
  assert.equal(t.baris.length + t.keluar, J("lelang.json").putaran.reduce((n, p) => n + p.riwayat.length, 0));
});

test("tab: kelompok tanpa baris pemerintah tidak dirender, muncul lagi bila datanya ada, gagal muat tetap tampil", () => {
  const data = Object.fromEntries(Object.entries(SET).map(([k, s]) => [k, J(s.berkas)]));
  assert.deepEqual(kelompok(data), { isi: Object.keys(SET), kosong: [] }, "lelang masuk sejak pengumuman ESDM 15 Desember 2026");
  // lelang yang semua sumbernya media: kelompoknya tidak dirender
  const media = { ...data.lelang, sumber: data.lelang.sumber.map((s) => ({ ...s, url: sumberPemerintah(s.url) ? "https://media.example/" + s.id : s.url })) };
  assert.deepEqual(kelompok({ ...data, lelang: media }), { isi: ["regulasi", "amdal", "dpr", "esdm"], kosong: ["lelang"] });
  const lelang = { ...media, sumber: [...media.sumber, { id: "s-x", url: "https://lpse.esdm.go.id/x" }], putaran: [...media.putaran, { id: "x", nama: "x", penyelenggara: {}, riwayat: [{ tanggal: "2026-01-01", sumber_id: "s-x" }] }] };
  assert.ok(kelompok({ ...data, lelang }).isi.includes("lelang"));
  assert.ok(kelompok({ ...data, lelang: null }).isi.includes("lelang"));
  for (const l of ["id", "en"]) assert.match(J("teks_kebijakan.json")[l]["pn.tanpa"], /\{daftar\}/);
});

test("info_kerangka: jalur internal aman jadi tautan tab sama; skema lain tetap ditolak", async () => {
  const baca = (f) => readFileSync(new URL("../public/" + f, import.meta.url), "utf8");
  assert.ok(baca("analisis.js").includes('target="_blank" rel="noopener noreferrer">${teks}</a>'), "bentuk tautan sumberBaris yang ditulis ulang sumber()");
  // impor jalur web diganti tiruan supaya modul bisa dijalankan di Node
  const tiruan = `const esc = (s) => String(s); const sumberLipat = (a) => a.map((s) => /^https?:/.test(s.url || "") ? '<a href="' + s.url + '" target="_blank" rel="noopener noreferrer">' + s.sumber + '</a>' : s.sumber).join("");\n`;
  const { url, tautan, sumber } = await import("data:text/javascript," + encodeURIComponent(tiruan + baca("info_kerangka.js").replace(/^(import .*|export \{ estPil \};)$/gm, "")));
  assert.equal(tautan("/isu", "Isu"), '<a href="/isu">Isu</a>');
  assert.equal(sumber([{ sumber: "a", url: "/target" }]), '<a href="/target">a</a>');
  assert.match(sumber([{ sumber: "b", url: "https://a.go.id/" }]), /target="_blank"/);
  for (const u of ["//jahat.com", "/\\jahat.com", "/\t/jahat.com", "javascript:alert(1)", "data:text/html,x", "http://a.com", "isu", "", null]) assert.equal(url(u), null, String(u));
});

test("saring: teknologi dan teks; masukan salah tidak meloloskan apa pun", () => {
  const { baris } = SET.amdal.olah(J("amdal.json"));
  const s = saring(baris, { tek: "surya" });
  assert.ok(s.length && s.every((r) => r.tek.includes("surya")));
  assert.equal(saring(baris, { q: "zzzz-tidak-ada" }).length, 0);
  assert.equal(saring(baris, { tek: "batubara" }).length, 0);
  assert.equal(saring(baris).length, baris.length);
  assert.deepEqual(urutTerbaru([{ tanggal: null }, { tanggal: "2025" }, { tanggal: "2026-01-01" }]).map((r) => r.tanggal), ["2026-01-01", "2025", null]);
  assert.equal(kodeTek("pltp"), "panas-bumi");
  assert.equal(kodeTek("pltu"), null);
});

test("matriks: tiap sel menunjuk aturan yang ada di basis regulasi dengan topik teknologinya", () => {
  const reg = J("regulasi.json").baris, m = matriks(J("kebijakan_info.json").program, reg);
  const ids = new Set(reg.map((r) => r.id));
  assert.ok(m.tek.includes("surya") && m.tek.includes("panas-bumi"));
  assert.ok(m.baris.every((b) => Object.values(b.sel).flat().every((x) => ids.has(x.id))));
  assert.ok(m.baris.find((b) => b.kode === "panas-bumi").sel["panas-bumi"].length >= 3);
  assert.deepEqual(matriks([{ kode: "x", nama: "x", dasar: [{ nama: "tanpa url" }] }], reg), { tek: [], baris: [{ kode: "x", nama: "x", sel: {} }] });
});

test("teks kebijakan: kunci id dan en sama", () => {
  const t = J("teks_kebijakan.json");
  assert.deepEqual(Object.keys(t.id).sort(), Object.keys(t.en).sort());
  for (const k of Object.keys(SET)) assert.ok(t.id["pn.set." + k], k);
});

test("triwulan AMDAL: total per triwulan sama dengan data sejak 2022, triwulan berjalan ditandai", () => {
  const mentah = J("amdal.json"), h = SET.amdal.olah(mentah);
  const tw = perTriwulan(h.baris, h.periksa);
  for (const x of tw) {
    const n = mentah.baris.filter((r) => r.tanggal_mulai?.startsWith(String(x.th)) && Math.ceil(Number(r.tanggal_mulai.slice(5, 7)) / 3) === x.q).length;
    assert.equal(x.n, n, `${x.th}Q${x.q}`);
  }
  assert.equal(tw.reduce((s, x) => s + x.n, 0), mentah.baris.filter((r) => r.tanggal_mulai >= "2022").length);
  assert.deepEqual([tw[0].th, tw[0].q], [2022, 1]);
  assert.equal(tw.filter((x) => x.berjalan).length, 1);
  assert.deepEqual(perTriwulan(h.baris, "salah"), []);
  assert.equal(perTriwulan([{ mulai: null, tek: [] }, { mulai: "2023-13-01", tek: [] }], "2022-02-01")[0].n, 0);
});

test("per bulan: hanya di dalam rentang data, tanpa tanggal dihitung terpisah", () => {
  const r = [{ tanggal: "2026-01-05" }, { tanggal: "2026-03-01" }, { tanggal: null }, { tanggal: "2025" }];
  assert.deepEqual(perBulan(r), { bulan: [{ bulan: "2026-01", n: 1 }, { bulan: "2026-02", n: 0 }, { bulan: "2026-03", n: 1 }], tanpa: 2 });
  assert.deepEqual(perBulan([{ tanggal: "x" }]), { bulan: [], tanpa: 1 });
  assert.deepEqual(perBulan([], 12, r).bulan.map((x) => x.n), [0, 0, 0]);
  const b = SET.regulasi.olah(J("regulasi.json")).baris, m = perBulan(b).bulan;
  assert.equal(m.length, 12);
  assert.equal(m.reduce((s, x) => s + x.n, 0), b.filter((x) => x.tanggal >= m[0].bulan).length);
});

test("grafik regulasi: angka sama dengan hasil saringan; perda 38 provinsi", () => {
  const reg = J("regulasi.json").baris, saringan = (t, th) => reg.filter((r) => (r.topik || []).includes(t) && (!th || r.tahun === th)).length;
  for (const x of topikStatus(reg)) {
    assert.equal(x.total, saringan(x.topik));
    assert.equal(x.berlaku + x.diubah + x.dicabut + x.lain, x.total);
  }
  const p = topikTahun(reg);
  assert.equal(p.baris.length, 8);
  assert.equal(p.tahun[0], 2017);
  for (const b of p.baris) p.tahun.forEach((th, i) => assert.equal(b.sel[i], saringan(b.topik, th), `${b.topik} ${th}`));
  assert.deepEqual(topikTahun([{ tahun: null, topik: ["surya"] }]), { tahun: [], baris: [] });
  const w = J("wilayah.json").baris, d = perdaProvinsi(w);
  assert.equal(d.length, 38);
  assert.equal(d.reduce((s, x) => s + x.n, 0), w.reduce((s, x) => s + x.perda.length, 0));
  assert.deepEqual(perdaProvinsi([{ kode: "x", nama: "x" }]), [{ kode: "x", nama: "x", n: 0 }]);
});

test("/regulasi: sumbu perda berlangkah bulat, coba lagi, sorotan topik, urutan CSS", () => {
  const maks = perdaProvinsi(J("wilayah.json").baris)[0].n;
  for (const m of [maks, 0, 1, 9, 10, 17]) assert.ok(sumbuCacah(m) >= m && sumbuCacah(m) > 0 && Number.isInteger(sumbuCacah(m) / 4), String(m));
  assert.equal(sumbuCacah(9), 12);
  const baca = (f) => readFileSync(new URL("../public/" + f, import.meta.url), "utf8"), js = baca("regulasi.js"), html = baca("regulasi.html");
  assert.match(js, /sumbu: sumbuCacah\(ada\[0\]\.n\)/);
  assert.match(js, /#g-perda \[data-aksi=ulang\]"\)\) \{ gambarPerda\(\)/);
  assert.match(js, /function gambarIsi\(\) \{\n  sorotTopik\(\);/);
  assert.match(js, /b\.dataset\.id === S\.topik/);
  // analisis.css menimpa .jm-kh: harus dimuat sebelum jm.css, kh.css, publik.css
  for (const c of ["/inti/jm.css", "/inti/kh.css", "/publik.css"]) assert.ok(html.indexOf('"/analisis.css"') < html.indexOf(`"${c}"`), c);
});
