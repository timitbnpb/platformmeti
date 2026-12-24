// Mutu daftar proyek (E-37): salah urai RUPTL, proyek kembar, dan koreksi data/proyek_koreksi.json tidak boleh kembali.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const J = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const T = J("public/data/proyek_terpadu.json").baris, sah = T.filter((r) => !r.ragu);
const R = J("public/data/ruptl.json").baris, K = J("data/proyek_koreksi.json").baris;

test("PLTM di atas 10 MW ditolak", () => {
  assert.deepEqual(sah.filter((r) => /^PLTM\b/.test(r.nama) && r.mw > 10).map((r) => r.nama), []);
  assert.deepEqual(R.filter((r) => /^PLTM\b/.test(r.nama) && !/tersebar/.test(r.nama) && r.kapasitas_mw > 10).map((r) => r.nama), []);
});

test("nama tidak berkata ulang, berkurung liar, atau memuat teks halaman", () => {
  const rusak = (n) => /\b([\p{L}]{3,})\s+\1\b/iu.test(n) || n.split("(").length !== n.split(")").length || / \. |sebagai berikut|(^|\s)solated|(^|\s)uota\b/i.test(n);
  assert.deepEqual([...sah, ...R].map((r) => r.nama).filter(rusak), []);
});

test("tidak ada kembar nama dan kapasitas per provinsi", () => {
  const inti = (n) => n.toLowerCase().replace(/\(.*?\)|\b(plt\w*|hydroelectric|hydro|geothermal|solar|wind|floating|terapung|farm|power|plant|project|dam|bendungan)\b/g, "").replace(/[^a-z0-9#]/g, "");
  const ada = new Map();
  for (const r of sah) if (r.prov_kode && r.mw) { const k = `${r.prov_kode}|${r.tek}|${Math.round(r.mw)}|${inti(r.nama)}`; ada.set(k, [...(ada.get(k) || []), r.nama]); }
  // dua baris BESS Smoothing dan PLTB Banten berasal dari baris RUPTL terpisah (provinsi sama, tahun atau nomor baris berbeda)
  assert.deepEqual([...ada.values()].filter((v) => v.length > 1 && !/^(BESS Smoothing|PLTB Banten)$/.test(v[0])), []);
});

test("id yang digabung tidak muncul lagi di daftar terpadu", () => {
  const ids = new Set(T.map((r) => r.id));
  assert.deepEqual(K.filter((k) => k.medan === "gabung_ke" && (ids.has(k.id) || !ids.has(k.nilai))).map((k) => k.id), []);
});

test("titik PLTB perkiraan tidak jatuh di pulau lain", () => {
  for (const r of T.filter((x) => /^(Bantaeng|Bitung|Lombok|Mandalika|Majene) wind/.test(x.nama))) assert.ok(!["51", "81"].includes(r.prov_kode), r.nama);
});

test("baris RUPTL yang dulu tergabung (hlm 607, 622, 735, 980, 1016, 1039)", () => {
  const ada = (nama, mw, hlm) => assert.ok(R.some((r) => r.nama === nama && r.kapasitas_mw === mw && r.halaman === hlm), `${nama} ${mw} MW hlm ${hlm}`);
  ada("PLTM Riorita", 2.67, 1039);
  assert.ok(!R.some((r) => [601.3, 210, 164.8, 105].includes(r.kapasitas_mw) && /^PLTM\b/.test(r.nama)));
  assert.ok(!R.some((r) => r.halaman === 980 && r.kapasitas_mw === 40 && /Luwuk/.test(r.nama)));
});

test("status terpadu tidak lebih mundur daripada psel.json, gambut tidak dinilai di Jawa dan Bali", () => {
  const urut = ["rencana", "perizinan", "izin", "konstruksi", "beroperasi"], per = new Map(T.map((r) => [r.id, r]));
  for (const p of J("public/data/psel.json").baris) {
    const r = per.get(p.proyek_id);
    if (r && urut.includes(p.status) && urut.includes(r.status)) assert.ok(urut.indexOf(r.status) >= urut.indexOf(p.status), p.nama);
  }
  assert.deepEqual(J("public/data/risiko_proyek.json").baris.filter((r) => /^(3[1-6]|51)$/.test(r.prov_kode) && r.komponen.gambut).map((r) => r.nama), []);
});
