/* Langkah terbit (E: "bawa semua yang bikin cepat"): public/ -> dist/. Sumber tetap tanpa framework dan bisa dijalankan langsung;
   yang berubah hanya bentuk kirimnya. Dijalankan wrangler (wrangler.jsonc build.command) sebelum deploy dan dev.
   1. Modul tiap halaman digabung (esbuild, pecahan bersama), komentar dibuang, nama bersidik di /a/ sehingga boleh disimpan selamanya.
   2. Kamus dipotong per halaman: kunci bersama satu berkas, sisanya hanya kunci yang disebut modul halaman itu.
   3. HTML memuat awal (preload) semua modul dan kamusnya, jadi tidak ada antrean berjenjang.
   4. Berkas lain yang tersalin (.js dan .css di luar vendor/) diperkecil di tempat, tanpa komentar.
   Kunci kamus yang luput dari analisis tetap tampil: i18n.js memuat kamus penuh sebagai cadangan. */
import { build, transform } from "esbuild";
import { createHash } from "node:crypto";
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, readdirSync, existsSync, statSync, constants } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { SEKTOR_HAL } from "../../public/inti/sektor_hal.js";
import { SISIP } from "../../public/inti/analisis_halaman.js";

const AKAR = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const BAHASA = ["id", "en", "zh"];
/** Modul yang dirujuk kerangka bersama tetapi hanya dimuat di halaman tertentu: teksnya tidak dibawa halaman lain. */
const HANYA = new Map([["/inti/risiko_sektor.js", new Set(["/risiko", ...Object.keys(SEKTOR_HAL)])],
  ["/inti/tab_admin.js", new Set(["/admin", "/otorisasi"])], ["/admin_umum.js", new Set(["/admin", "/otorisasi"])], ["/inti/surel_minta.js", new Set(["/admin", "/saya", "/profil-saya"])]]);   // pemanggil lain memuat kamus utuh dulu: kamusPenuh() di i18n.js
/** Paket Ruang Analisis (/analisis/*.js) hanya dimuat halaman yang menanam kartunya; penjaga daftar ini di tests/bangun.test.mjs. */
export const HAL_ANALISIS = new Set([...Object.keys(SISIP), "/ruang-analisis", "/data", "/pengetahuan", "/o", "/p"]);
const hanya = (s) => HANYA.get(s) ?? (s.startsWith("/analisis/") && s !== "/analisis/alat.js" ? HAL_ANALISIS : null);
/** Modul yang baru dimuat saat tabnya dibuka dan teksnya besar: kamusnya berkas sendiri, diambil kamusMalas() di i18n.js. Halaman => modul. */
const KAMUS_MALAS = new Map([["/admin.html", ["/admin_iklan.js", "/admin_isian.js", "/admin_impor_chat.js", "/admin_unit.js", "/admin_acara.js", "/admin_anggota_muat.js", "/admin_anggota_kelola.js", "/admin_iuran_tagihan.js", "/admin_mitra_pengurus.js", "/admin_pengetahuan_mitra.js", "/admin_pengurus_jabatan.js", "/admin_anggota_putusan.js", "/admin_kotak_aman.js", "/persuratan.js", "/admin_arsip.js", "/admin_koreksi_proyek.js"]]]);
/** Keterangan menu dan nama kabar lonceng dipakai semua halaman tetapi baru dibaca saat menu didekati atau ada kabar. */
const malasHal = (hal) => [...(KAMUS_MALAS.get(hal) ?? []), "/inti/menu_ket.js", "/inti/lonceng.js"];
const LUAR = new Set(["/sw.js", "/offline.js"]);      // halaman luring memakai berkas asli yang disimpan service worker
/** Kolom berat organisasi yang tidak ikut /data/organisasi.ringkas.json (diminta halaman lewat ?ringkas, lihat public/tema.js). */
export const KOLOM_BERAT = ["sumber", "sumber_isian", "profil", "pengurus", "deskripsi", "relasi", "teknis"];
/** Sama untuk /data/regulasi.ringkas.json (dipilih per halaman oleh public/tema.js). */
export const KOLOM_BERAT_REGULASI = ["ringkasan", "sumber_isian"];
const sidik = (s) => createHash("sha256").update(s).digest("hex").slice(0, 10);
const jelajah = (d, f, h = []) => { for (const x of readdirSync(d, { withFileTypes: true })) { const p = join(d, x.name); x.isDirectory() ? jelajah(p, f, h) : f.test(x.name) && h.push(p); } return h; };

/** Kunci kamus yang mungkin dipakai sebuah sumber: kunci utuh, atau semua kunci berawalan potongan yang disambung saat jalan. */
export function kunciDipakai(teks, semua, awalan) {
  const hasil = new Set();
  for (const m of teks.matchAll(/["'`:;]([a-z][\w-]*(?:\.[\w-]*)+)(["'`]\s*\+)?/gi)) {
    const k = m[1], a = k.slice(0, k.indexOf("."));
    if (!awalan.has(a)) continue;
    if (semua.has(k) && !m[2] && !teks.startsWith("${", m.index + m[0].length)) { hasil.add(k); tambahAwalan(k + ".", a, awalan, hasil); }   // "mak.a1" juga membawa mak.a1.j
    else tambahAwalan(k, a, awalan, hasil);
  }
  for (const m of teks.matchAll(/\b(?:kode|awalan)\s*:\s*["'`]([a-z]\w*)["'`]/gi)) if (awalan.has(m[1])) tambahAwalan(m[1] + ".", m[1], awalan, hasil);   // kerangka modul: `${kode}.tab.${k}`
  return hasil;
}
const tambahAwalan = (k, a, awalan, hasil) => { for (const x of awalan.get(a)) if (x.startsWith(k)) hasil.add(x); };

export async function bangun({ sumber = join(AKAR, "public"), tujuan = join(AKAR, "dist"), diam = false } = {}) {
  const mulai = performance.now(), jalur = (p) => "/" + p.slice(sumber.length + 1).replaceAll("\\", "/");
  rmSync(tujuan, { recursive: true, force: true });
  cpSync(sumber, tujuan, { recursive: true, mode: constants.COPYFILE_FICLONE });
  mkdirSync(join(tujuan, "a"), { recursive: true });
  // batas provinsi: 4 desimal (11 m) sudah lebih halus dari garis di layar; berkas sumber tetap utuh untuk pipa
  const batas = join(tujuan, "geo/provinsi.json");
  if (existsSync(batas)) writeFileSync(batas, JSON.stringify(JSON.parse(readFileSync(batas, "utf8"), (k, v) => (typeof v === "number" ? Math.round(v * 1e4) / 1e4 : v))));
  const tulis = (nama, isi) => { writeFileSync(join(tujuan, "a", nama), isi); return "/a/" + nama; };

  const jsSemua = jelajah(sumber, /\.js$/).filter((p) => !/^\/(vendor|data)\//.test(jalur(p)));
  const cssSemua = jelajah(sumber, /\.css$/).filter((p) => !/^\/vendor\//.test(jalur(p)));
  const htmlSemua = jelajah(sumber, /\.html$/).filter((p) => jalur(p) !== "/offline.html");

  // gaya: diperkecil, bersidik
  const petaCss = new Map(await Promise.all(cssSemua.map(async (p) => {
    const { code } = await transform(readFileSync(p, "utf8"), { loader: "css", minify: true, target: ["chrome120", "safari17", "firefox121"] });
    return [jalur(p), tulis(jalur(p).slice(1, -4).replaceAll("/", "_") + "." + sidik(code) + ".css", code)];
  })));
  const gantiCss = (s) => s.replace(/(\/[\w/-]+\.css)(\?v=\d+)?/g, (m, j) => petaCss.get(j) ?? m);

  // skrip klasik yang disisipkan saat jalan (muat("/x.js") di direktori_awal.js): dirampingkan tanpa ganti nama global, bersidik
  const sisip = new Map();
  for (const p of jsSemua) for (const [, j] of readFileSync(p, "utf8").matchAll(/\bmuat\("(\/[\w/-]+\.js)"\)/g)) if (!sisip.has(j) && existsSync(join(sumber, j))) {
    const { code } = await transform(gantiCss(readFileSync(join(sumber, j), "utf8")), { minifyWhitespace: true, minifySyntax: true, legalComments: "none" });
    sisip.set(j, tulis("s_" + j.slice(1, -3).replaceAll("/", "_") + "-" + sidik(code) + ".js", code));
  }
  const gantiSisip = (s) => { for (const [j, u] of sisip) s = s.replaceAll(`"${j}"`, `"${u}"`); return s; };

  // pintu masuk: skrip di HTML, dan modul yang alamatnya baru diketahui saat jalan (import(MOD[k]))
  const teksJs = new Map(jsSemua.map((p) => [jalur(p), readFileSync(p, "utf8")]));
  const html = htmlSemua.map((p) => ({ p, isi: readFileSync(p, "utf8") }));
  const pintuHtml = new Set(html.flatMap(({ isi }) => [...isi.matchAll(/<script type="module" src="([^"?]+)"/g)].map((m) => m[1])));
  const pintu = new Set(pintuHtml);
  for (const [, s] of teksJs) for (const m of s.matchAll(/(\bimport\s*\(?\s*|\bfrom\s*)?["'`](\/[\w/-]+\.js)(\?[^"'`]*)?["'`]/g)) if (teksJs.has(m[2]) && (!m[1] || m[3])) pintu.add(m[2]);
  // import(`/direktori/${m}.js`): semua berkas yang cocok polanya
  const berawalan = (s) => [...s.matchAll(/["'](\/[\w/-]+[_/-])["']\s*\+\s*[\w.]+\s*\+\s*["']\.js/g)].flatMap(([, w]) => [...teksJs.keys()].filter((j) => j.startsWith(w) && /^[\w-]+\.js$/.test(j.slice(w.length))));   // "/gsj_" + d.k + ".js"
  const berpola = (s) => [...berawalan(s), ...[...s.matchAll(/import\(`(\/[^`?]*\$\{[^`?]*\.js)[^`]*`\)/g)].flatMap(([, pola]) => {
    const re = new RegExp("^" + pola.split(/\$\{[^}]*\}/).map((x) => x.replace(/[.*+?^$()|[\]\\]/g, "\\$&")).join("[\\w-]+") + "$");
    return [...teksJs.keys()].filter((j) => re.test(j));
  })];
  for (const s of teksJs.values()) for (const j of berpola(s)) pintu.add(j);
  for (const j of sisip.keys()) for (const m of teksJs.get(j).matchAll(/import\(\s*["'`](\/[\w/-]+\.js)["'`]/g)) if (teksJs.has(m[1])) pintu.add(m[1]);   // skrip klasik tidak ikut digabung, jadi impornya harus ada sendiri
  for (const x of [...LUAR, ...sisip.keys()]) pintu.delete(x);
  pintu.delete("/tema.js");

  /* Pintu yang dibuka dari dalam halaman berkepala menyebut kepala situs lebih dulu. Kepala sudah pasti termuat di sana, jadi tidak ada unduhan tambahan;
     gunanya esbuild melihat semua modul kepala selalu dipakai bersama lalu menyatukannya dalam satu pecahan, bukan puluhan pecahan kecil. */
  const KEPALA = "/inti/kepala.js", telusur = (awal, pola, h = new Set()) => { const antre = [...awal]; while (antre.length) { const j = antre.pop(); if (h.has(j) || !teksJs.has(j)) continue; h.add(j); for (const m of teksJs.get(j).matchAll(pola)) antre.push(m[1]); } return h; };
  const STATIS = /\b(?:from|import)\s*["'](\/[\w/-]+\.js)["']/g, SEBUT = /["'`](\/[\w/-]+\.js)(?:\?[^"'`]*)?["'`]/g;
  const isiKepala = telusur([KEPALA], STATIS), tanpaKepala = telusur([...pintuHtml].filter((j) => !telusur([j], STATIS).has(KEPALA)), SEBUT);
  const berkepala = new Set([...pintu].filter((j) => !pintuHtml.has(j) && !isiKepala.has(j) && !tanpaKepala.has(j)));
  const hasil = await build({
    entryPoints: [...pintu].map((j) => ({ in: join(sumber, j), out: j.slice(1, -3) })),
    outdir: tujuan, allowOverwrite: true, bundle: true, splitting: true, format: "esm", minify: true, metafile: true, write: true, legalComments: "none",
    target: ["chrome120", "safari17", "firefox121"], chunkNames: "a/[name]-[hash]", publicPath: "/", logLevel: "error", absWorkingDir: AKAR,
    plugins: [{ name: "akar-situs", setup(b) {
      b.onResolve({ filter: /^\// }, (a) => (a.kind === "entry-point" ? null : /\?/.test(a.path) || /^\/vendor\//.test(a.path) ? { path: a.path, external: true } : { path: join(sumber, a.path) }));
      b.onLoad({ filter: /\.js$/ }, (a) => ({ contents: (berkepala.has(jalur(a.path)) ? `import "${KEPALA}";` : "") + gantiSisip(gantiCss(teksJs.get(jalur(a.path)) ?? readFileSync(a.path, "utf8"))), loader: "js" }));
    } }],
  });
  // halaman luring: satu berkas utuh, sebab service worker tidak menyimpan pecahan /a/*
  await build({ entryPoints: [join(sumber, "offline.js")], outfile: join(tujuan, "offline.js"), allowOverwrite: true, bundle: true, format: "esm", minify: true, legalComments: "none", target: ["chrome120", "safari17", "firefox121"], logLevel: "error", absWorkingDir: AKAR,
    plugins: [{ name: "akar-situs", setup(b) { b.onResolve({ filter: /^\// }, (a) => (a.kind === "entry-point" ? null : { path: join(sumber, a.path) })); } }] });
  const keluar = hasil.metafile.outputs, akarRel = (o) => "/" + resolve(AKAR, o).slice(tujuan.length + 1);
  const luaran = new Map(Object.entries(keluar).map(([o, v]) => [akarRel(o), { ...v, imports: v.imports.filter((i) => !i.external).map((i) => ({ ...i, path: i.path.startsWith("/") ? i.path : akarRel(i.path) })) }]));
  const pintuKe = new Map([...luaran].filter(([, v]) => v.entryPoint).map(([o, v]) => ["/" + resolve(AKAR, v.entryPoint).slice(sumber.length + 1), o]));
  const jangkau = (o, dinamis, h = new Set()) => { if (h.has(o) || !luaran.has(o)) return h; h.add(o); for (const i of luaran.get(o).imports) if (dinamis || i.kind === "import-statement") jangkau(i.path, dinamis, h); return h; };

  // pintu yang hanya dipakai HTML ikut bersidik
  const jsHtml = new Map();
  for (const j of pintuHtml) { const isi = readFileSync(join(tujuan, j)); jsHtml.set(j, tulis("h_" + j.slice(1, -3).replaceAll("/", "_") + "-" + sidik(isi) + ".js", isi)); }
  const klasik = new Map();   // skrip biasa di <head> (tema.js, direktori_awal.js)
  for (const { isi } of html) for (const [, j] of isi.matchAll(/<script src="(\/[\w/-]+\.js)"/g)) if (!klasik.has(j) && !j.startsWith("/vendor/")) {
    const { code } = await transform(readFileSync(join(sumber, j), "utf8"), { minify: true });
    klasik.set(j, tulis("s_" + j.slice(1, -3).replaceAll("/", "_") + "-" + sidik(code) + ".js", code));
  }

  // kamus per halaman
  const kamus = Object.fromEntries(BAHASA.map((b) => [b, JSON.parse(readFileSync(join(sumber, "i18n", b + ".json"), "utf8"))]));
  const semua = new Set(Object.keys(kamus.id)), awalan = new Map();
  for (const k of semua) { const a = k.split(".")[0]; if (!awalan.has(a)) awalan.set(a, []); awalan.get(a).push(k); }
  const kunciSumber = new Map([...teksJs].map(([j, s]) => [j, kunciDipakai(s, semua, awalan)]));
  const lanjutan = (j) => [...berpola(teksJs.get(j) || ""), ...[...(teksJs.get(j) || "").matchAll(/["'`](\/[\w/-]+\.js)(?:\?[^"'`]*)?["'`]/g)].map((m) => m[1])].filter((x) => pintu.has(x) || sisip.has(x));
  // label palet cari ada di data, bukan di kode; judul alat hanya dibutuhkan sejak awal di /cari
  const kunciCari = (f) => { const p = join(sumber, `data/cari/${f}.json`); return existsSync(p) ? [...readFileSync(p, "utf8").matchAll(/"k":"([^"]+)"/g)].map((m) => m[1]).filter((k) => semua.has(k)) : []; };
  const kunciPalet = kunciCari("halaman"), kunciAlat = kunciCari("alat");
  const kunciModul = (p, awal, k, malas) => {
    const lihat = new Set(malas), tutup = malas.map((j) => pintuKe.get(j)), antre = [...awal];
    while (antre.length) {   // modul halaman, impor dinamisnya, dan modul yang alamatnya disebut di dalamnya
      const j = antre.pop(); if (lihat.has(j)) continue; lihat.add(j);
      if (sisip.has(j)) { for (const x of kunciSumber.get(j) || []) k.add(x); antre.push(...lanjutan(j)); }   // skrip klasik tidak ada di keluaran esbuild
      for (const o of jangkau(pintuKe.get(j), true, new Set(tutup))) if (!tutup.includes(o)) for (const masukan of Object.keys(luaran.get(o).inputs)) { const s = "/" + resolve(AKAR, masukan).slice(sumber.length + 1); if (hanya(s)?.has(jalur(p).replace(/\.html$/, "")) === false) continue; for (const x of kunciSumber.get(s) || []) k.add(x); antre.push(...lanjutan(s)); }
    }
    return k;
  };
  const kunciHal = html.map(({ p, isi }) => [p, kunciModul(p, [...isi.matchAll(/<script type="module" src="([^"?]+)"/g)].map((m) => m[1]), new Set([...kunciDipakai(isi, semua, awalan), ...kunciPalet, ...(jalur(p) === "/cari.html" ? kunciAlat : [])]), malasHal(jalur(p)))]);
  const penuh = kunciHal.filter(([, k]) => k.size), inti = new Set([...penuh[0][1]].filter((k) => penuh.every(([, h]) => h.has(k))));
  const potong = (b, ks) => JSON.stringify(Object.fromEntries([...ks].sort().filter((k) => k in kamus[b]).map((k) => [k, kamus[b][k]])));
  const berkas = (nama, ks) => Object.fromEntries(BAHASA.map((b) => { const s = potong(b, ks); return [b, tulis(`k_${nama}.${b}.${sidik(s)}.json`, s)]; }));
  const kamusInti = berkas("inti", inti), kamusHal = new Map(kunciHal.map(([p, k]) => [p, berkas(jalur(p).slice(1, -5).replaceAll("/", "_"), [...k].filter((x) => !inti.has(x)))]));
  const kamusMalas = new Map(kunciHal.filter(([, k]) => k.size).map(([p, k]) => [p, Object.fromEntries(malasHal(jalur(p)).map((j) => [j, berkas(j.slice(1, -3).replaceAll("/", "_"), [...kunciModul(p, [j], new Set(), [])].filter((x) => !inti.has(x) && !k.has(x)))]))]));

  const org = JSON.parse(readFileSync(join(sumber, "data/organisasi.json"), "utf8"));
  writeFileSync(join(tujuan, "data/organisasi.ringkas.json"), JSON.stringify({ ...org, baris: org.baris.map((o) => Object.fromEntries(Object.entries(o).filter(([k]) => !KOLOM_BERAT.includes(k)))) }));
  const reg = JSON.parse(readFileSync(join(sumber, "data/regulasi.json"), "utf8"));
  writeFileSync(join(tujuan, "data/regulasi.ringkas.json"), JSON.stringify({ ...reg, baris: reg.baris.map((r) => Object.fromEntries(Object.entries(r).filter(([k]) => !KOLOM_BERAT_REGULASI.includes(k)))) }));

  /* versi data per berkas (REKOMENDASI-150 90): satu berkas berubah hanya sidik berkas itu, jadi peramban tidak mengunduh ulang sisanya.
     Peta ada di /data/ (di balik masuk, sebab nama berkas memuat id); hanya sidik berkas data publik yang ditanam di HTML untuk tamu.
     ponytail: satu peta untuk ~2.000 berkas (puluhan KB gzip, sekali per perubahan data); pecah per folder bila memberatkan. */
  const petaV = Object.fromEntries([...jelajah(join(tujuan, "data"), /json$/), ...jelajah(join(tujuan, "geo"), /json$/)]
    .map((p) => ["/" + p.slice(tujuan.length + 1).replaceAll("\\", "/"), sidik(readFileSync(p))]).sort());
  const petaTeks = JSON.stringify(petaV), versi = sidik(petaTeks);
  writeFileSync(join(tujuan, "data/versi.json"), petaTeks);
  const versiPublik = JSON.stringify(Object.fromEntries(["beranda", "beranda_peta", "angka_kunci", "keanggotaan"].map((n) => `/data/${n}.json`).filter((j) => j in petaV).map((j) => [j, petaV[j]]))).replaceAll('"', "&quot;");

  // tinggi akhir wadah yang isinya datang belakangan (dicatat tests/e2e-browser/geser.spec.mjs): tempatnya disiapkan supaya isi halaman tidak meloncat
  const tinggi = JSON.parse(readFileSync(join(AKAR, "data/tinggi_wadah.json"), "utf8")), MEDIA = { hp: "(max-width:639px)", lebar: "(min-width:1024px)" };
  const gayaTinggi = (n) => Object.entries(tinggi[n] || {}).map(([l, w]) => `@media ${MEDIA[l]}{${Object.entries(w).map(([s, t]) => `html:not(.jm-tinggi-lepas) ${s === "kepala" ? `body:not(:has(#remah)){padding-top:calc(var(--top) + ${t}px)}` : s === "kaki" ? "#kaki{visibility:hidden}" : `${s}{min-height:${t}px}`}`).join("")}}`).join("");
  const ringkas = [];
  for (const { p, isi } of html) {
    const nama = jalur(p).slice(1, -5), gt = gayaTinggi(nama), tautTinggi = gt ? `<link rel="stylesheet" href="${tulis(`t_${nama}-${sidik(gt)}.css`, gt)}">` : "";
    const kh = kamusHal.get(p), modul = [...isi.matchAll(/<script type="module" src="([^"?]+)"/g)].map((m) => m[1]);
    const awal = new Set(modul.flatMap((j) => [...jangkau(pintuKe.get(j), false)].slice(1)));
    const muat = [...awal].map((o) => `<link rel="modulepreload" href="${o}">`).join("") + (modul.length ? [kamusInti.id, kh.id].map((u) => `<link rel="preload" as="fetch" href="${u}" crossorigin>`).join("") : "");
    const peta = JSON.stringify(Object.fromEntries(BAHASA.map((b) => [b, [kamusInti[b], kh[b]]]))).replaceAll('"', "&quot;");
    const malas = kamusMalas.has(p) ? ` data-kamus-malas="${JSON.stringify(kamusMalas.get(p)).replaceAll('"', "&quot;")}"` : "";
    const jadi = gantiSisip(gantiCss(isi)).replace(/<link rel="modulepreload"[^>]*>\n?/g, "").replace(/(<script src=")([^"]+)"/g, (m, a, j) => (klasik.has(j) ? a + klasik.get(j) + '"' : m)).replace(/(<script type="module" src=")([^"?]+)"/g, (m, a, j) => (jsHtml.has(j) ? a + jsHtml.get(j) + '"' : m))
      .replace(/<html\b/, `<html data-v="${versi}" data-vp="${versiPublik}" data-kamus="${peta}"${malas}`).replace("</head>", tautTinggi + muat + "</head>").replace(/<!--(?!\[)[\s\S]*?-->/g, "");
    writeFileSync(join(tujuan, jalur(p)), jadi);
    ringkas.push({ hal: jalur(p), berkas: awal.size + modul.length, js: [...awal, ...modul.map((j) => pintuKe.get(j))].reduce((n, o) => n + statSync(join(tujuan, o)).size, 0), kamus: statSync(join(tujuan, kh.id)).size + statSync(join(tujuan, kamusInti.id)).size });
  }
  /* Salinan yang bukan hasil esbuild (skrip klasik, sw.js, gaya asli) masih membawa komentar sumber dan terbaca lewat view source.
     Hanya spasi dan komentar yang dibuang: jalur dan nama global tetap. a/ sudah diperkecil dan namanya bersidik, vendor/ apa adanya. */
  await Promise.all(jelajah(tujuan, /\.(js|css)$/).filter((p) => !/^(a|vendor)\//.test(p.slice(tujuan.length + 1).replaceAll("\\", "/"))).map(async (p) => {
    const { code } = await transform(readFileSync(p, "utf8"), { loader: p.endsWith(".css") ? "css" : "js", minifyWhitespace: true, legalComments: "none", charset: "utf8" });
    writeFileSync(p, code);
  }));
  if (!diam) console.log(`bangun: ${html.length} halaman, ${luaran.size} modul, versi data ${versi}, ${Math.round(performance.now() - mulai)} ms`);
  return { ringkas, versi, pintu, luaran, masukan: Object.keys(hasil.metafile.inputs), inti: inti.size };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { ringkas, inti } = await bangun();
  if (process.argv.includes("--rinci")) { console.log("kunci bersama", inti); console.table(ringkas.sort((a, b) => b.js + b.kamus - a.js - a.kamus).slice(0, 25)); const t = (f) => { const v = ringkas.map(f).sort((a, b) => a - b); return v[v.length >> 1]; }; console.log("median berkas", t((x) => x.berkas), "js KB", t((x) => x.js) >> 10, "kamus KB", t((x) => x.kamus) >> 10); }
}
