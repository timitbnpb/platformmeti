// Lonceng kepala dan tab di pencarian global: hitungan dibaca, angka 99+, tab hanya bagi yang berhak, dan berkas lonceng tetap dimuat malas.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { rapikanDibaca, belumDibaca, jumlahBelum, teksLencana } from "../public/inti/pesan_umum.js";
import { tabAdmin } from "../public/inti/tab_admin.js";

const b = (jenis, jumlah) => ({ kunci: `${jenis}:${jumlah}`, jenis, jumlah });

test("dibaca tersembunyi; hitungan berubah (juga kembali ke angka lama) muncul lagi", () => {
  let dibaca = ["koreksi:3"];
  assert.deepEqual(belumDibaca([b("koreksi", 3), b("pesan", 2)], dibaca), [b("pesan", 2)]);
  assert.equal(jumlahBelum([b("koreksi", 4)], dibaca), 4);
  dibaca = rapikanDibaca([b("koreksi", 4)], dibaca);
  assert.equal(jumlahBelum([b("koreksi", 3)], dibaca), 3);
  assert.equal(teksLencana(99), "99"); assert.equal(teksLencana(100), "99+");
});

test("tab admin di pencarian: yang tak berhak tidak mendapat apa pun; kurator tanpa Akun dan Jejak", () => {
  const g4 = { perkenalan: ["admin"], macet: ["kurator"], keanggotaan: ["admin"] };
  for (const p of ["anggota", "pengurus", "wilayah", undefined]) assert.deepEqual(tabAdmin(p, g4), [], String(p));
  const kurator = tabAdmin("kurator", g4).map((x) => x[0]);
  for (const k of ["akun", "jejak", "pesan", "keamanan"]) assert.ok(!kurator.includes(k), k);
  assert.ok(tabAdmin("admin", g4).some((x) => x[0] === "akun"));
});

test("lonceng dimuat malas: kepala.js hanya lewat import() dan tambahannya di bawah 2 KB gzip", () => {
  const kepala = readFileSync("public/inti/kepala.js", "utf8");
  assert.match(kepala, /import\("\/inti\/lonceng\.js"\)/);
  assert.doesNotMatch(kepala, /from "\/inti\/lonceng/);
  // muat pertama hanya menanggung tombol dan pemuatnya
  const tambahan = kepala.split("\n").filter((l) => /lonceng|lc\.judul|lcN/i.test(l)).join("\n");
  assert.ok(gzipSync(tambahan).length < 2048);
});

test("catatCari: kata yang baru saja dicatat (kotak global lalu /cari?q=) tidak dikirim dua kali", async () => {
  const kirim = [], simpan = new Map();
  Object.defineProperty(globalThis, "navigator", { value: { sendBeacon: (u) => kirim.push(u) }, configurable: true });
  globalThis.window = {}; globalThis.sessionStorage = { getItem: (k) => simpan.get(k) ?? null, setItem: (k, v) => simpan.set(k, v) };
  const { catatCari } = await import("../public/inti/statistik.js");
  for (const q of ["Surya Atap", "surya  atap ", "panas bumi", "surya atap"]) catatCari(q);
  assert.equal(kirim.length, 3);
});
