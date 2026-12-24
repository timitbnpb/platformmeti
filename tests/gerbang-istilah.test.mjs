// Gerbang E-07: istilah layar "energi terbarukan" (bukan "EBT"), sapaan "Anda".
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const PUB = new URL("../public/", import.meta.url);
const baca = (f) => fs.readFileSync(new URL(f, PUB), "utf8");

// Pengecualian: hanya nama hukum dan nama resmi. EBET dan EBTKE tidak perlu didaftar (bukan kata "EBT").
// Judul regulasi, nama acara, atau kutipan yang memang memuat "EBT": tambahkan polanya di sini beserta alasannya.
const NAMA_RESMI = [
  /RUU EBT\b/g, // nama lama rancangan undang-undang
  /"[^"]*\bEBT\b[^"]*"/g, // kutipan dalam tanda petik
];
// Kunci id.json yang seluruh nilainya nama resmi. Kosong sampai ada.
const KUNCI_RESMI = new Set([]);

const EBT = /\bEBT\b/;
const SAPAAN = /\b(kamu|kau|engkau)\b/i;
const AKHIRAN_MU = /\b[a-z]{3,}mu\b/gi;
const BUKAN_SAPAAN = new Set(["bertemu", "temu", "ketemu", "ilmu", "tamu", "semu", "jamu", "ramu"]);

const bersih = (s) => NAMA_RESMI.reduce((a, p) => a.replace(p, ""), s);
const sapaanSalah = (s) => SAPAAN.test(s) || (s.match(AKHIRAN_MU) || []).some((w) => !BUKAN_SAPAAN.has(w.toLowerCase()));

const id = Object.entries(JSON.parse(baca("i18n/id.json"))).filter(([k]) => !KUNCI_RESMI.has(k));
// teks tampil di HTML: isi elemen, judul, dan atribut yang dibaca orang
const html = fs.readdirSync(PUB).filter((f) => f.endsWith(".html")).map((f) => {
  const s = baca(f).replace(/<!--[\s\S]*?-->/g, "");
  const atribut = [...s.matchAll(/\s(?:content|alt|title|placeholder|aria-label)="([^"]*)"/g)].map((m) => m[1]);
  return [f, [s.replace(/<[^>]*>/g, "\n"), ...atribut].join("\n")];
});

const kuadran = Object.entries(JSON.parse(baca("i18n/kuadran.json")).id ?? {}); // kamus halaman yang berdiri sendiri
for (const [nama, daftar] of [["id.json", id], ["kuadran.json", kuadran], ["HTML", html]]) {
  test(`${nama}: tanpa "EBT" di luar nama resmi`, () => {
    assert.deepEqual(daftar.filter(([, v]) => EBT.test(bersih(v))).map(([k]) => k), [], 'pakai "energi terbarukan" ("terbarukan" bila sempit)');
  });
  test(`${nama}: sapaan "Anda"`, () => {
    assert.deepEqual(daftar.filter(([, v]) => sapaanSalah(v)).map(([k]) => k), [], 'ganti "kamu" dan akhiran "-mu" menjadi "Anda"');
  });
}

test("gerbang ini memang menangkap pelanggaran", () => {
  assert.ok(EBT.test(bersih("Bauran EBT")) && !EBT.test(bersih("Ditjen EBTKE dan RUU EBET")));
  assert.ok(sapaanSalah("Akunmu aktif") && sapaanSalah("Kamu sudah masuk") && !sapaanSalah("Forum bertemu ahli ilmu"));
});
