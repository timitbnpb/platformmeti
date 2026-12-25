// Penggabung baris riset: tidak menggandakan saat diulang, menolak baris tanpa sumber, dan hitungan ringkas ikut benar.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gabungPenyedia, gabungPaten, gabungLowongan, gabungEmisi } from "../scripts/pipa/riset_gabung.mjs";

const baca = (f) => JSON.parse(readFileSync(new URL("../" + f, import.meta.url), "utf8"));
const T = "2026-12-25", U = "https://contoh.go.id/a";

test("penyedia: kembar nama, kembar organisasi, dan tanpa sumber ditolak; ringkasan dihitung ulang", () => {
  const b = (id, nama, org, url = U) => ({ id, nama, organisasi_id: org, sumber: [{ url }], teknologi: ["hidro"], kategori_layanan: ["EPC"] });
  const d = { baris: [b("a", "Satu", "o1")] };
  assert.equal(gabungPenyedia(d, { tanggal: T, baris: [b("b", "SATU", null), b("c", "Dua", "o1"), b("d", "Tiga", null, "x"), b("e", "Empat", null)] }), 1);
  assert.deepEqual([d.jumlah, d.terhubung, d.kandidat_baru, d.per_teknologi.hidro], [2, 1, 1, 2]);
});
test("lowongan lewat tenggat dan tautan bukan https tidak dipasang", () => {
  const d = { lowongan: [] }, b = (url, tenggat) => ({ judul: "x", url, tenggat });
  assert.equal(gabungLowongan(d, { tanggal: T, baris: [b(U + 1, "2026-12-24"), b("http://a.id/x", null), b(U + 2, null), b(U + 3, T)] }), 2);
});
test("data terbit memuat hasil riset dan penggabungan ulang tidak menambah baris", () => {
  for (const [f, r, fn] of [["penyedia_teknologi", "penyedia_tambahan", gabungPenyedia], ["paten", "paten", gabungPaten], ["emisi_provinsi", "emisi_provinsi", gabungEmisi]])
    assert.equal(fn(baca(`public/data/${f}.json`), baca(`data/riset_lengkap/${r}.json`)), 0, f);
  const e = baca("public/data/emisi_provinsi.json");
  assert.equal(new Set(e.provinsi.map((p) => p.kode)).size, 34);
  assert.equal(e.provinsi_sumber.sifat, "estimasi");
});
