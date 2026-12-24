// Hitungan garis waktu berlajur dan balapan kapasitas, dengan data nyata + masukan salah.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SERI_BALAP, deretKapasitas, urutanTahun, rentang, posisiTahun, susunLajur } from "../public/sejarah_hitung.js";

const J = (f) => JSON.parse(readFileSync(new URL("../public/data/" + f, import.meta.url), "utf8"));
const s = J("sejarah.json"), tren = J("kapasitas_tren.json"), teks = J("teks_sejarah.json");
const d = deretKapasitas(tren.baris);

test("deret: sama dengan sejarah.json, tahun tanpa data null dan bukan nol", () => {
  assert.deepEqual(d.tahun, s.kapasitas.tahun);
  for (const k of SERI_BALAP) d.seri[k].forEach((v, i) => assert.equal(v ?? 0, s.kapasitas.seri[k][i], `${k} ${d.tahun[i]}`));
  assert.equal(d.seri.bayu[0], null);
});
test("urutan dihitung per tahun; tanpa data di bawah tanpa peringkat", () => {
  const awal = urutanTahun(d, 2000), akhir = urutanTahun(d, 2025);
  assert.deepEqual(awal.at(-1), { id: "bayu", mw: null, peringkat: null });
  assert.equal(awal[0].id, "hidro");
  assert.ok(akhir.every((r, i) => r.peringkat === i + 1 && (i === 0 || akhir[i - 1].mw >= r.mw)));
  assert.ok(urutanTahun(d, 1990).every((r) => r.mw === null && r.peringkat === null));
});
test("masukan salah ditolak", () => {
  const b = { taksonomi: "surya", tahun: 2020, kapasitas_mw: 5 };
  const x = deretKapasitas([b, { ...b, kapasitas_mw: null }, { ...b, kapasitas_mw: -1 }, { ...b, kapasitas_mw: "9" }, { ...b, taksonomi: "batu-bara" }, { ...b, tahun: "2021" }]);
  assert.deepEqual([x.tahun, x.seri.surya, x.seri.hidro], [[2020], [5], [null]]);
  assert.deepEqual(deretKapasitas([]).tahun, []);
  assert.throws(() => deretKapasitas(null), TypeError);
});
test("lajur: semua peristiwa tertempat, tidak bertabrakan, dekade memperbesar", () => {
  const r = rentang(s.peristiwa), { lebar, lajur } = susunLajur(s.peristiwa, s.kategori, r, 14);
  assert.equal(lajur.reduce((n, l) => n + l.titik.length, 0), s.peristiwa.length);
  for (const l of lajur) for (const p of l.titik) {
    assert.ok(p.x - 22 >= 0 && p.x + 22 <= lebar, p.e.id);
    assert.ok(!l.titik.some((q) => q !== p && q.r === p.r && Math.abs(q.x - p.x) < 44), "tabrakan " + p.e.id);
  }
  assert.deepEqual(rentang(s.peristiwa, 2010), [2010, 2020]);
  const dk = susunLajur(s.peristiwa, ["regulasi"], [2010, 2020], 80).lajur[0].titik;
  assert.ok(dk.length && dk.every((p) => p.e.kat === "regulasi" && p.e.tahun >= 2010 && p.e.tahun < 2020));
  assert.ok(posisiTahun({ t: "2012-07", tahun: 2012 }) === 2012.5);
  assert.deepEqual(rentang([]), [0, 0]);
});
test("kunci teks modul baru ada, id dan en setara", () => {
  assert.deepEqual(Object.keys(teks.id).sort(), Object.keys(teks.en).sort());
  for (const f of ["sejarah_lajur.js", "sejarah_balap.js"]) {
    const js = readFileSync(new URL("../public/" + f, import.meta.url), "utf8");
    assert.ok(!/\sstyle=|[–—]/.test(js), f);
    for (const m of js.matchAll(/"((?:balap|lajur)\.\w+|satuan\.mw|tutup)"/g)) if (!(m[1] === "tutup" && f === "sejarah_balap.js")) assert.ok(m[1] in teks.id, `${f}: ${m[1]}`);
  }
});
