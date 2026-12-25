#!/usr/bin/env node
// Pustaka laporan lembaga: data/pustaka/laporan/*.json (hasil baca, tiap angka bernomor halaman) -> public/data/pustaka_laporan.json (daftar)
// + public/data/laporan/<id>.json (angka dan temuan, dimuat saat dokumen dibuka). PDF tidak disimpan atau disajikan: hanya tautan ke penerbitnya.
//   node scripts/pipa/pustaka_laporan.mjs [--tanggal=YYYY-MM-DD]     |     --selftest
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const baca = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), "utf8"));
const TOPIK = { "transisi-berkeadilan": "transisi-adil", transisi: "transisi-adil", "data-statistik": "riset-data" };
/* satu ejaan per lembaga, juga di dalam nama gabungan */
const NAMA = [
  [/International Renewable Energy Agency(?: \(IRENA\))?|IRENA(?! \()/g, "International Renewable Energy Agency (IRENA)"], [/International Labour Organization(?: \(ILO\))?/g, "International Labour Organization (ILO)"],
  [/Climate Policy Initiative \(CPI\)/g, "Climate Policy Initiative"], [/CPI Indonesia \(Climate Policy Initiative\)/g, "Climate Policy Initiative"],
  [/ASEAN Centre for Energy(?: \(ACE\))?/g, "ASEAN Centre for Energy (ACE)"], [/^ERIA\b|Economic Research Institute for ASEAN and East Asia(?: \(ERIA\))?/g, "Economic Research Institute for ASEAN and East Asia (ERIA)"],
  [/LPEM FEB Universitas Indonesia|LPEM FEB UI/g, "LPEM FEB UI"], [/Institute for Essential Services Reform(?: \(IESR\))?|\bIESR\b/g, "Institute for Essential Services Reform (IESR)"], [/^World Bank Group/g, "World Bank"], [/^World Bank, ESMAP$/g, "World Bank"],
  [/Ditjen EBTKE Kementerian ESDM|Direktorat Jenderal EBTKE,? Kementerian ESDM/g, "Ditjen EBTKE, Kementerian ESDM"], [/Ditjen Ketenagalistrikan ESDM|Direktorat Jenderal Ketenagalistrikan, Kementerian ESDM/g, "Ditjen Ketenagalistrikan, Kementerian ESDM"],
  [/^Kementerian Energi dan Sumber Daya Mineral$/g, "Kementerian ESDM"], [/^ODI Europe$|^ODI \(Overseas Development Institute\)$/g, "ODI"], [/^Boston Consulting Group, Center for Energy Impact$/g, "Boston Consulting Group"],
  [/United Nations Economic and Social Commission for Asia and the Pacific \(ESCAP\)|UN Economic and Social Commission for Asia and the Pacific \(ESCAP\)|^UN ESCAP/g, "UN ESCAP"], [/^WRI Indonesia$|^World Resources Institute \(WRI\)$/g, "World Resources Institute (WRI)"],
  [/^CELIOS \(Center of Economic and Law Studies\)$/g, "CELIOS"], [/^Sekretariat JETP Indonesia \(.*\)$/g, "Sekretariat JETP Indonesia"], [/^Stockholm Environment Institute \(SEI\), disusun bersama/g, "Stockholm Environment Institute (SEI) dan"],
];
export const namaPenerbit = (s) => NAMA.reduce((x, [r, b]) => x.replace(r, b), String(s));
export const kunciJudul = (s) => String(s).toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "");
const tiga = (x) => x && ["id", "en", "zh"].every((k) => typeof x[k] === "string" && x[k].trim());
const RUSAK = /[–—·]|\bEBT\b|\p{Extended_Pictographic}/u;

export function periksa(r) {
  const g = [];
  for (const k of ["id", "judul", "penerbit", "jenis_lembaga", "tanggal", "bahasa", "halaman"]) if (!r[k]) g.push("kosong " + k);
  if (!/^[a-z0-9-]{3,90}$/.test(r.id || "")) g.push("id");
  if (!/^\d{4}(-\d{2})?(-\d{2})?$/.test(r.tanggal || "")) g.push("tanggal");
  for (const u of [r.url_pdf, r.url_hal]) if (u && !/^https?:\/\//.test(u)) g.push("url");
  if (!tiga(r.ringkas)) g.push("ringkas tiga bahasa");
  for (const x of r.angka || []) if (!tiga(x.label) || !Number.isInteger(x.hlm) || !x.nilai) g.push("angka " + x.nilai);
  for (const x of r.temuan || []) if (!tiga(x.teks) || !Number.isInteger(x.hlm)) g.push("temuan");
  if (RUSAK.test([r.ringkas?.id, ...(r.angka || []).map((x) => x.label?.id), ...(r.temuan || []).map((x) => x.teks?.id)].join(" "))) g.push("teks Indonesia memuat tanda atau istilah terlarang");
  return g;
}

/** Gabung semua kelompok; judul yang sudah ada di pustaka atau kembar antarkelompok dibuang (yang relevansinya lebih tinggi menang). */
export function gabung(daftar, judulAda) {
  const lihat = new Set(judulAda.map(kunciJudul)), hasil = [], buang = [];
  for (const r of daftar.toSorted((a, b) => (b.relevansi || 0) - (a.relevansi || 0) || a.id.localeCompare(b.id))) {
    const k = kunciJudul(r.judul);
    if (lihat.has(k)) { buang.push(r.id); continue; }
    lihat.add(k); hasil.push(r);
  }
  return { hasil, buang };
}

function jalankan(tanggal) {
  const dir = path.join(ROOT, "data/pustaka/laporan"), semua = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).flatMap((f) => baca("data/pustaka/laporan/" + f).laporan);
  const { hasil, buang } = gabung(semua, [...baca("public/data/pustaka.json").baris, ...baca("public/data/pustaka_ulasan.json").dokumen].map((d) => d.judul));
  const salah = hasil.flatMap((r) => periksa(r).map((g) => `${r.id}: ${g}`));
  if (new Set(hasil.map((r) => r.id)).size !== hasil.length) salah.push("id kembar");
  if (salah.length) { console.error("GAGAL:\n" + salah.join("\n")); process.exit(1); }
  const grafik = new Map();
  for (const f of fs.readdirSync(path.join(ROOT, "public/data")).filter((x) => /^ruang_analisis_laporan.*\.json$/.test(x))) for (const a of baca("public/data/" + f).baris) if (a.laporan) grafik.set(a.laporan, [...(grafik.get(a.laporan) || []), { id: a.id, judul: a.judul }]);
  const keluar = path.join(ROOT, "public/data/laporan");
  fs.rmSync(keluar, { recursive: true, force: true }); fs.mkdirSync(keluar, { recursive: true });
  const dokumen = hasil.map((r) => {
    const rinci = { angka: (r.angka || []).map((x) => ({ nilai: String(x.nilai), satuan: x.satuan || null, label: x.label, tahun: x.tahun ?? null, jenis: x.jenis || "data", hlm: x.hlm })), temuan: (r.temuan || []).map((x) => ({ teks: x.teks, hlm: x.hlm })), grafik: grafik.get(r.id) || [], catatan: r.catatan && tiga(r.catatan) ? r.catatan : null };
    fs.writeFileSync(path.join(keluar, r.id + ".json"), JSON.stringify(rinci));
    return { id: r.id, judul: r.judul, jenis: "kajian", penerbit: namaPenerbit(r.penerbit), lembaga: r.jenis_lembaga, tanggal: r.tanggal, bahasa: r.bahasa, wilayah: r.wilayah || null, kepakaran: [...new Set((r.topik || []).map((x) => TOPIK[x] || x))], ringkasan: r.ringkas,
      halaman: r.halaman, format: "pdf", url: [r.url_pdf, r.url_hal].find((u) => /^https:/.test(u || "")) || null, laman: r.url_hal || null, relevansi: r.relevansi || null, lapis: "publik", rahasia: false };
  });
  fs.writeFileSync(path.join(ROOT, "public/data/pustaka_laporan.json"), JSON.stringify({ lapis: "publik", dibangun_pada: tanggal, jumlah: dokumen.length, dokumen }));
  console.log(`laporan ${dokumen.length}, penerbit ${new Set(dokumen.map((d) => d.penerbit)).size}, kembar dibuang ${buang.length}${buang.length ? ": " + buang.join(", ") : ""}`);
}

function selftest() {
  const x = { id: "a-1", judul: "Laporan A 2025", penerbit: "P", jenis_lembaga: "think-tank", tanggal: "2025", bahasa: "id", halaman: 3, ringkas: { id: "a", en: "a", zh: "a" }, relevansi: 2 };
  assert.deepEqual(periksa(x), []);
  assert.equal(periksa({ ...x, angka: [{ nilai: "3", label: x.ringkas }] }).length, 1);
  assert.equal(periksa({ ...x, ringkas: { id: "a — b", en: "a", zh: "a" } }).length, 1);
  const { hasil, buang } = gabung([x, { ...x, id: "b-1", judul: "Laporan a, 2025", relevansi: 5 }, { ...x, id: "c", judul: "Sudah Ada" }], ["sudah ada"]);
  assert.deepEqual([hasil.map((r) => r.id), buang.toSorted()], [["b-1"], ["a-1", "c"]]);
  assert.equal(namaPenerbit("IRENA dan International Labour Organization (ILO)"), namaPenerbit("International Renewable Energy Agency (IRENA) dan International Labour Organization (ILO)"));
  assert.equal(namaPenerbit(namaPenerbit("SEI dan IESR")), namaPenerbit("SEI dan IESR"));
  assert.equal(namaPenerbit(namaPenerbit("ERIA bersama X")), namaPenerbit("ERIA bersama X"));
  console.log("selftest ok");
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { if (process.argv.includes("--selftest")) selftest(); else jalankan(process.argv.find((a) => a.startsWith("--tanggal="))?.slice(10) || new Date().toISOString().slice(0, 10)); }
