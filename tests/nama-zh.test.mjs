// Lapisan nama Mandarin: penggantian utuh, penggantian di dalam kalimat Han, dan petanya sah.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatPenerjemah } from "../public/inti/nama_zh.js";

const f = buatPenerjemah({ nama: { "Jawa": "爪哇", "Jawa Barat": "西爪哇省", "Riau": "廖内省" }, judul: { "Proyek $& baru": "新项目 $&" } });
test("teks utuh diganti, spasi tepi dan tanda $ dipertahankan", () => {
  assert.equal(f("  Jawa Barat\n"), "  西爪哇省\n");
  assert.equal(f("Proyek $& baru"), "新项目 $&");
});
test("di dalam kalimat hanya bila sudah berhuruf Han; nama terpanjang menang; tidak memotong kata", () => {
  assert.equal(f("太阳能, Jawa Barat, 已公告"), "太阳能, 西爪哇省, 已公告");
  assert.equal(f("Pembangkit di Jawa Barat"), "Pembangkit di Jawa Barat");
  assert.equal(f("Jawa Barat: 499 MW"), "西爪哇省: 499 MW");
  assert.equal(f("Riauan 项目"), "Riauan 项目");
});
test("peta terbit: semua nilai terisi, berbeda dari aslinya, tanpa em dash atau titik tengah", () => {
  const p = JSON.parse(readFileSync(new URL("../public/data/nama_zh.json", import.meta.url), "utf8"));
  assert.ok(Object.keys(p.nama).length > 400 && Object.keys(p.judul).length > 800);
  for (const [k, v] of [...Object.entries(p.nama), ...Object.entries(p.judul)]) { assert.ok(v && v.trim() && v !== k, k); assert.doesNotMatch(v, /[—·•]/, k); }
});
