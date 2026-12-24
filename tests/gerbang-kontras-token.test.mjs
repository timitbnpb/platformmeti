/* Gerbang kontras WCAG 2.x (>= 4,5:1) untuk token public/inti/tema.css, terang dan gelap. Dua lapis:
   1. token teks di atas tiap permukaan dasar;
   2. tiap aturan CSS yang memasang color:var() dan background:var() sekaligus (pasangan yang memang dipakai).
   Yang TIDAK tercakup: teks di atas latar warisan, foto, gradien, dan color-mix. */
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const PUBLIK = fileURLToPath(new URL("../public/", import.meta.url));
const tema = readFileSync(PUBLIK + "inti/tema.css", "utf8");
const dekl = (b) => Object.fromEntries([...b.matchAll(/(--[\w-]+)\s*:\s*(#[0-9A-Fa-f]{6})\b/g)].map((m) => [m[1], m[2]]));
const terang = dekl(tema.match(/^:root\{([\s\S]*?)color-scheme:light;/m)[1]);
const gelap = { ...terang, ...dekl(tema.match(/^:root\[data-theme="dark"\]\{([\s\S]*?)\n\}/m)[1]) };
const TEMA = { terang, gelap };

const lum = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const rasio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const gagal = (tok, teks, latar) => { const r = rasio(tok[teks], tok[latar]); return r < 4.5 ? `${teks} ${tok[teks]} di ${latar} ${tok[latar]} = ${r.toFixed(2)}:1` : null; };

// Aturan yang berisi ikon, logo, atau foto saja: bukan teks (ambang teks 4,5 tidak berlaku). Kunci "berkas|selektor".
const BUKAN_TEKS = {
  "analisis.css|.jm-wp-pkb:hover": "tombol hanya ikon SVG bernama aria-label",
  "beranda_bawah.css|.jm-bb-foto": "kartu foto; teks duduk di atas foto, surface hanya latar sebelum gambar termuat",
  "direktori.css|.ak-brt-t": "kotak gambar kecil atau ikon pengganti",
  'direktori.css|.ak-dkepala .ak-ib[aria-pressed="true"],.ak-dkepala .ak-ib.aktif': "tombol hanya ikon SVG",
  "metode.css|.met-lg": "kotak logo; huruf pengganti memakai warna kelas .met-mN",
  "proyek.css|.jm-pj-logo": "lencana ikon aria-hidden",
  "proyek_tender.css|.td-lg": "kotak logo atau ikon pengganti",
  "topik.css|.jm-tp-tl-titik": "titik linimasa berisi ikon",
  "analisis.css|.jm-wp-uk-ik": "kotak ikon di samping label",
  "direktori.css|.ak-dikon": "ikon dokumen aria-hidden",
  "direktori.css|.ak-lw0": "pin peta pengganti foto (ikon)",
  "event.css|.ev-kartu-p": "kartu poster; teksnya di .ev-pita yang dinilai sendiri",
  "rapor.css|.rp-lg": "kotak logo atau ikon; huruf pengganti memakai .rp-mono",
};

// Semua aturan yang memasang pasangan token; aturan ber-[data-theme="dark"] atau di dalam prefers-color-scheme:dark hanya dinilai gelap,
// dan selektor yang ditimpa versi gelapnya tidak dinilai lagi di gelap.
function pasanganDari(nama, css) {
  const bersih = css.replace(/\/\*[\s\S]*?\*\//g, (k) => k.replace(/[^\n]/g, " "));
  const hasil = [], timpaGelap = new Set();
  const gelapMedia = [...bersih.matchAll(/@media[^{]*prefers-color-scheme:\s*dark[^{]*\{(?:[^{}]*\{[^{}]*\})*\s*\}/g)].map((m) => [m.index, m.index + m[0].length]);
  for (const m of bersih.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    let sel = m[1].trim().replace(/\s+/g, " ");
    const hanyaGelap = /data-theme="?dark/.test(sel) || gelapMedia.some(([a, b]) => m.index >= a && m.index < b);
    const teks = m[2].match(/(?:^|;)\s*color:\s*var\((--[\w-]+)\)/)?.[1];
    const latar = m[2].match(/(?:^|;)\s*background(?:-color)?:\s*var\((--[\w-]+)\)/)?.[1];
    if (hanyaGelap) { sel = sel.replace(/:root(\[data-theme="?dark"?\]|:not\(\[data-theme="?light"?\]\))\s*/g, ""); if (teks) timpaGelap.add(sel); }
    if (terang[teks] && terang[latar]) hasil.push({ nama, sel, teks, latar, hanyaGelap, baris: bersih.slice(0, m.index + m[1].length - m[1].trimStart().length).split("\n").length });
  }
  return hasil.map((p) => ({ ...p, tema: p.hanyaGelap ? ["gelap"] : timpaGelap.has(p.sel) ? ["terang"] : ["terang", "gelap"] }));
}
// Satu baris per pasangan token per tema: angka, jumlah aturan pemakai, dan dua tempat pertama.
function langgar(daftar, kecuali) {
  const rusak = new Map();
  for (const p of daftar) if (!kecuali[`${p.nama}|${p.sel}`]) for (const t of p.tema) {
    const g = gagal(TEMA[t], p.teks, p.latar);
    if (g) rusak.set(`[${t}] ${g}`, [...(rusak.get(`[${t}] ${g}`) || []), `${p.nama}:${p.baris} ${p.sel}`]);
  }
  return [...rusak].map(([g, di]) => `${g} (${di.length} aturan: ${di.slice(0, 2).join("; ")})`);
}

const semua = readdirSync(PUBLIK, { recursive: true }).filter((f) => f.endsWith(".css") && !f.startsWith("vendor/") && f !== "inti/tema.css").sort()
  .flatMap((f) => pasanganDari(f.replace(/^inti\//, ""), readFileSync(PUBLIK + f, "utf8")));

test("kontras: rumus dan pemindai menolak pasangan buruk", () => {
  assert.equal(Math.round(rasio("#000000", "#FFFFFF")), 21);
  const p = pasanganDari("x.css", '.a{color:var(--line);background:var(--paper)}\n.b{color:var(--ink);background:var(--paper)}');
  const r = langgar(p, {});
  assert.equal(r.length, 2, r.join("\n"));
  assert.match(r[0], /^\[terang\] --line .*x\.css:1 \.a\)$/);
  assert.equal(langgar(p, { "x.css|.a": "uji" }).length, 0);
});

test("kontras: token teks di atas permukaan dasar >= 4,5 (terang dan gelap)", () => {
  const salah = [];
  for (const [t, tok] of Object.entries(TEMA)) for (const f of ["--ink", "--ink2", "--head", "--accent", "--ok", "--warn", "--bad", "--info"])
    for (const b of ["--paper", "--surface", "--card", "--soft-biru", "--soft-hijau"]) { const g = gagal(tok, f, b); if (g) salah.push(`[${t}] ${g}`); }
  for (const tok of Object.values(TEMA)) assert.ok(Object.keys(tok).length > 40, "token tema.css tidak terbaca");
  assert.deepEqual(salah, []);
});

test("kontras: pasangan color/background yang dipakai aturan CSS >= 4,5", () => {
  assert.ok(semua.length > 100, `hanya ${semua.length} aturan berpasangan terbaca; pemindai buta?`);
  const basi = Object.keys(BUKAN_TEKS).filter((k) => !semua.some((p) => `${p.nama}|${p.sel}` === k));
  assert.deepEqual(basi, [], "pengecualian tanpa aturan: hapus dari BUKAN_TEKS");
  const salah = langgar(semua, BUKAN_TEKS);
  assert.equal(salah.length, 0, `${salah.length} pasangan token per tema di bawah 4,5:1\n${salah.join("\n")}`);
});
