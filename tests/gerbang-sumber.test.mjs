// Gerbang T7: layar yang menggambar grafik atau tabel dari data wajib menyebut sumber dan tanggal; tiap seksi exHtml yang
// memuat grafik/tabel juga. Ini pemeriksaan teks kode (bukan tampilan): menangkap layar baru yang lupa sama sekali.
// Daftar SISA hanya boleh berkurang. Layar yang sudah diperbaiki harus dikeluarkan dari daftarnya.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const GRAFIK = /\b(?:kolom|batang|dumbbell|garis|treemap|sebar|gantt)\(|<table\b|<svg class="jm-g/;
const SUMBER = /sumberHtml|ikonSumber|\.sumber\b|sumber_url|rujukHtml|_sumber|[Ss]umber\(/;
const TANGGAL = /tanggal|tgl|diperbarui|dibangun_pada|tahun|periode/i;
/* data milik akun atau organisasi sendiri: tidak ada sumber luar yang bisa dikutip */
const DATA_SENDIRI = new Set(["arsip.js", "buat-event.js", "diikuti.js", "iuran_layar.js", "portal.js", "portal_tim.js", "setor-dokumen.js", "meti-wilayah-kelola.js", "wilayah_admin_data.js", "wilayah_admin_panel.js", "pengurus_jabatan.js", "sekretariat_umum.js"]);
const SISA_BERKAS = ["akademi.js", "banding_hukum.js", "baru.js", "buku_ebt.js", "indeks-keyakinan.js", "info_hijau.js", "info_kerangka.js", "jr_ontologi.js", "kredit-foto.js", "pelacak_tabel.js", "rapor_janji.js", "sensus_org.js", "sistem_umum.js", "strategi_ui.js", "survei_agregat.js", "topik_jalan.js"];
const SISA_SEKSI = { "banding.js": 1, "investasi.js": 1, "kiriman.js": 1, "model_keuangan.js": 4, "rekonsiliasi.js": 1 };

export const lengkap = (s) => SUMBER.test(s) && TANGGAL.test(s);
const kurung = (s, i) => { let d = 0; for (let j = i; j < s.length; j++) { if (s[j] === "(") d++; else if (s[j] === ")" && !--d) return s.slice(i, j + 1); } return s.slice(i); };
const layar = readdirSync("public").filter((f) => f.endsWith(".js") && !/^admin|^(grafik|analisis_grafik)\.js$/.test(f)).map((f) => [f, readFileSync("public/" + f, "utf8")]);

test("tiap layar bergrafik atau bertabel menyebut sumber dan tanggal", () => {
  const kurang = layar.filter(([f, s]) => GRAFIK.test(s) && !DATA_SENDIRI.has(f) && !lengkap(s)).map(([f]) => f);
  assert.deepEqual(kurang.filter((f) => !SISA_BERKAS.includes(f)), [], "tambahkan sumber dan tanggal pada layar ini");
  assert.deepEqual(SISA_BERKAS.filter((f) => !kurang.includes(f)), [], "sudah diperbaiki: hapus dari SISA_BERKAS");
});

test("tiap seksi exHtml bergrafik atau bertabel menyebut sumber dan tanggal", () => {
  const n = {};
  for (const [f, s] of layar) for (const m of s.matchAll(/\bexHtml\(/g)) {
    const x = kurung(s, m.index + 6);
    if (GRAFIK.test(x) && !(SUMBER.test(x) && /tanggal|tgl|diperbarui|dibangun|tahun|periode|\b20\d\d\b|\bth\b/i.test(x))) n[f] = (n[f] || 0) + 1;
  }
  assert.deepEqual(Object.entries(n).filter(([f, v]) => v > (SISA_SEKSI[f] || 0)), [], "seksi baru tanpa sumber atau tanggal");
  assert.deepEqual(Object.entries(SISA_SEKSI).filter(([f, v]) => (n[f] || 0) < v), [], "sudah diperbaiki: turunkan SISA_SEKSI");
});

test("pemeriksa memang menolak", () => {
  assert.equal(lengkap('<table class="x">'), false);
  assert.equal(lengkap("sumberHtml(a) <table>"), false);
  assert.equal(lengkap("sumberHtml(a) tanggal_periksa"), true);
});
