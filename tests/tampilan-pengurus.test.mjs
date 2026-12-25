// Logika murni /tentang (kelompok dan saring pengurus) dan pilihan tampilan Daftar atau Kartu (inti/tampilan.js).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { kelompokPengurus, saringPengurus, hitungTingkat, jumlahOrang, terisi } from "../public/tentang_pengurus.js";
import { tampilanSah, bacaTampilan, simpanTampilan } from "../public/inti/tampilan.js";

const P = JSON.parse(readFileSync(new URL("../public/data/pengurus-meti.json", import.meta.url), "utf8"));
const WIL = [{ kode_prov: "12", status: "berdiri", ketua: "Budi Contoh", sekretaris: "", bendahara: "Sari Contoh" }, { kode_prov: "13", status: "rencana", ketua: "Calon Contoh" }, { kode_prov: "14", status: "berdiri", ketua: null }];
const PROV = [{ kode: "12", nama: "Sumatera Utara" }, { kode: "13", nama: "Sumatera Barat" }, { kode: "14", nama: "Riau" }];
const K = kelompokPengurus(P, { wilayah: WIL, provinsi: PROV });

test("kelompok: tiap unit data jadi satu kelompok, tak ada orang hilang", () => {
  const pusat = K.filter((g) => g.tingkat === "pusat");
  const dariData = [...Object.values(P.unit).flat(), ...P.bidang.filter((b) => b.nama).flatMap((b) => b.anggota)].length;
  assert.equal(pusat.flatMap((g) => g.a).length, dariData);
  assert.equal(new Set(K.map((g) => g.id)).size, K.length, "id kelompok unik");
  assert.equal(pusat.filter((g) => g.kunci === "tn.u.bk").length, P.bidang.filter((b) => b.nama).length);
});

test("wilayah: hanya yang berdiri dan bernama, kursi tanpa nama ditandai kosong, tanpa profil", () => {
  const w = K.filter((g) => g.tingkat === "wilayah");
  assert.deepEqual(w.map((g) => g.id), ["w12"]);
  assert.deepEqual(w[0].par, { prov: "Sumatera Utara" });
  assert.deepEqual(w[0].a.map(terisi), [true, false, true]);
  assert.ok(w[0].a[0].tanpa_profil);
  assert.equal(kelompokPengurus(P).some((g) => g.tingkat === "wilayah"), false, "tanpa data API tidak ada kelompok wilayah");
});

test("saring: nama atau jabatan di semua unit, tanpa beda huruf besar; kelompok tanpa hasil dibuang", () => {
  const ketua = saringPengurus(K, { q: "KETUA umum" });
  assert.ok(ketua.some((g) => g.id === "ketum") && ketua.some((g) => g.id === "waketum"));
  assert.ok(ketua.every((g) => g.a.length && g.a.every((o) => /ketua umum/i.test(o.jabatan))));
  const nama = P.unit.ketum[0].nama.split(" ")[0];
  assert.ok(saringPengurus(K, { q: nama }).flatMap((g) => g.a).some((o) => o.nama === P.unit.ketum[0].nama));
  assert.deepEqual(saringPengurus(K, { q: "zzz tidak ada" }), []);
  assert.equal(saringPengurus(K, {}).length, K.length, "tanpa saringan semua kelompok tetap, termasuk yang belum bernama");
});

test("saring tingkat dan hitungan: orang merangkap dihitung sekali", () => {
  assert.ok(saringPengurus(K, { tingkat: "wilayah" }).every((g) => g.tingkat === "wilayah"));
  assert.deepEqual(saringPengurus(K, { tingkat: "wilayah", q: "budi" }).map((g) => g.a.length), [1]);
  const h = hitungTingkat(K);
  assert.equal(h.wilayah, 2);
  assert.equal(h.semua, h.pusat + h.wilayah);
  assert.equal(jumlahOrang([{ a: [{ nama: "A B" }, { nama: "a b" }, { nama: null, kosong: true }] }]), 1);
});

test("pilihan tampilan: hanya daftar atau kartu, diingat per halaman, penyimpanan rusak tidak melempar", () => {
  assert.equal(tampilanSah("daftar"), "daftar");
  assert.equal(tampilanSah("<script>"), "kartu");
  assert.equal(tampilanSah(null, "daftar"), "daftar");
  const m = new Map(), g = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  assert.equal(bacaTampilan("tentang", "kartu", g), "kartu");
  simpanTampilan("tentang", "daftar", g);
  assert.equal(bacaTampilan("tentang", "kartu", g), "daftar");
  assert.equal(bacaTampilan("berita", "kartu", g), "kartu", "halaman lain tidak ikut");
  const rusak = { getItem() { throw new Error("ditolak"); }, setItem() { throw new Error("penuh"); } };
  assert.equal(bacaTampilan("tentang", "kartu", rusak), "kartu");
  assert.doesNotThrow(() => simpanTampilan("tentang", "daftar", rusak));
  assert.equal(bacaTampilan("tentang", "kartu", null), "kartu");
});
