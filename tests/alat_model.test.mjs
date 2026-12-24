// Kontrak /alat-3d (docs/perencanaan/ALAT-3D.md): tiap alat di data/alat.json punya model, data, dan gambar yang cocok, dalam anggaran.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import * as THREE from "../public/vendor/three/three.module.min.js";
import { buatBahan } from "../public/alat-3d/bahan.js";

const PUB = new URL("../public/", import.meta.url).pathname;
const baca = (p) => JSON.parse(readFileSync(PUB + p, "utf8"));
const indeks = baca("data/alat.json").baris;
const id3 = indeks.map((a) => a.id).sort();

const dwibahasa = (o, ket) => assert.ok(o && typeof o.id === "string" && o.id && typeof o.en === "string" && o.en, `${ket}: teks id dan en wajib`);
/** cari semua pasangan {id,en} dan tolak yang timpang */
const periksaBahasa = (x, jalur) => {
  if (Array.isArray(x)) return x.forEach((v, i) => periksaBahasa(v, `${jalur}[${i}]`));
  if (!x || typeof x !== "object") return;
  if ("en" in x) return dwibahasa(x, jalur);
  for (const [k, v] of Object.entries(x)) periksaBahasa(v, `${jalur}.${k}`);
};

test("indeks, berkas data, berkas model, dan gambar memuat alat yang sama", () => {
  const nama = (dir, akhiran) => readdirSync(PUB + dir).filter((f) => f.endsWith(akhiran)).map((f) => f.slice(0, -akhiran.length)).sort();
  assert.ok(id3.length >= 2);
  assert.deepEqual(nama("data/alat", ".json"), id3);
  assert.deepEqual(nama("alat-3d/model", ".js"), id3);
  assert.deepEqual(nama("alat-3d/gambar", ".webp"), id3);
});

for (const baris of indeks) {
  const { id } = baris, a = baca(`data/alat/${id}.json`);

  test(`${id}: model sesuai kontrak dan anggaran (60 ribu segitiga, 60 panggilan gambar)`, async () => {
    const { buat } = await import(`../public/alat-3d/model/${id}.js`);
    const { akar, bagian, urai } = buat(THREE, buatBahan(THREE));
    assert.deepEqual(Object.keys(bagian).sort(), a.komponen.map((k) => k.kunci).sort(), "kunci komponen data = kunci bagian model");
    assert.deepEqual(Object.keys(urai).sort(), Object.keys(bagian).sort(), "tiap bagian punya arah urai");
    for (const v of Object.values(urai)) assert.ok(v.length === 3 && v.every(Number.isFinite));
    for (const o of Object.values(bagian)) assert.equal(o.parent, akar, "bagian langsung di bawah akar, tidak bersarang");
    let segitiga = 0, mesh = 0, liar = 0;
    akar.traverse((o) => {
      if (!o.isMesh) return;
      mesh++; segitiga += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
      if (!Object.values(bagian).includes(o.parent)) liar++;
      assert.ok(o.geometry.attributes.position.array.every(Number.isFinite), "NaN di geometri");
    });
    assert.equal(liar, 0, "tiap mesh milik satu bagian");
    assert.ok(mesh > 0 && mesh <= 60, `panggilan gambar ${mesh}`);
    assert.ok(segitiga <= 60_000, `segitiga ${segitiga}`);
    const k = new THREE.Box3().setFromObject(akar), u = k.getSize(new THREE.Vector3()), c = k.getCenter(new THREE.Vector3());
    assert.ok(Math.abs(k.min.y) < 0.02, `alas di y=0, terukur ${k.min.y}`);
    assert.ok(Math.abs(c.x) < u.x * 0.1 && Math.abs(c.z) < u.z * 0.1, "titik asal di tengah alas");
  });

  test(`${id}: skema data, sorot, dan sumber tiap angka`, () => {
    assert.equal(a.id, id);
    assert.deepEqual(baris.nama, a.nama);
    periksaBahasa(a, id); periksaBahasa(baris, id);
    for (const k of ["apa", "guna", "cara", "komponen", "jenis", "pilih", "pasangan", "pembuat", "ukuran", "harga", "standar", "umur", "sumber"]) assert.ok(a[k], `${k} wajib`);
    assert.ok(a.cara.length >= 3 && a.cara.length <= 6, "cara kerja 3 sampai 6 langkah");
    const kunci = new Set(a.komponen.map((k) => k.kunci));
    for (const c of a.cara) assert.ok(c.sorot.length && c.sorot.every((s) => kunci.has(s)), `sorot tak dikenal: ${c.sorot}`);
    for (const [s, x] of Object.entries(a.sumber)) {
      assert.match(x.url, /^https:\/\//, s); assert.ok(x.judul, s); assert.match(x.diakses, /^\d{4}-\d{2}-\d{2}$/, s);
    }
    const dipakai = new Set();
    const rujuk = (ids, ket) => { assert.ok(ids?.length, `${ket}: tanpa sumber`); for (const s of ids) { assert.ok(a.sumber[s], `${ket}: sumber ${s} tak ada`); dipakai.add(s); } };
    for (const f of [...a.ukuran, ...a.harga, ...a.umur]) if (f.nilai) rujuk(f.sumber, f.label.id); else assert.equal(f.nilai, null);
    for (const j of a.jenis) rujuk(j.sumber, j.nama.id);
    for (const s of a.standar) rujuk(s.sumber, s.kode);
    for (const p of a.pembuat) rujuk(p.sumber, p.nama);
    assert.deepEqual(Object.keys(a.sumber).filter((s) => !dipakai.has(s)), [], "sumber tak dipakai");
    for (const p of a.pasangan) { assert.ok(["sebelum", "sesudah"].includes(p.arah)); if (p.id) assert.ok(id3.includes(p.id), `pasangan ${p.id} tak ada`); }
  });

  test(`${id}: pembuat bertaut ke organisasi yang ada`, () => {
    const org = new Set(baca("data/organisasi.json").baris.map((o) => o.id));
    for (const p of a.pembuat) if (p.org_id) assert.ok(org.has(p.org_id), `${p.nama}: ${p.org_id}`);
  });

  test(`${id}: gambar diam WebP paling besar 40 KB`, () => {
    const f = `${PUB}alat-3d/gambar/${id}.webp`;
    assert.ok(statSync(f).size <= 40 * 1024, `${statSync(f).size} B`);
    assert.equal(readFileSync(f).subarray(8, 12).toString(), "WEBP");
  });
}

test("three.js tidak dimuat sebelum diminta: halaman hanya mengimpor mesin secara dinamis", () => {
  const s = readFileSync(PUB + "alat-3d.js", "utf8");
  assert.doesNotMatch(s, /^import[^\n]*(mesin3d|vendor\/three|alat\/model)/m);
  assert.match(s, /await import\("\/alat-3d\/mesin3d\.js"\)/);
  assert.doesNotMatch(readFileSync(PUB + "alat-3d.html", "utf8"), /three/);
});

test("judul sumber setara: judul satu bahasa hanya boleh judul asli tanpa kata penjelas Indonesia", () => {
  const indonesia = /\b(lembar|situs|daftar|sasaran|halaman|produk|siaran|harga|ringkasan|sosialisasi|aturan|keselamatan|asap|teknologi|indeks|menurut|kapasitas|profil|rangkaian|kubikel|produksi|dasar|pemakaian|pertimbangan|kementerian|sistem|turbin|untuk|dan|dari)\b/i;
  for (const id of id3) for (const [s, x] of Object.entries(baca(`data/alat/${id}.json`).sumber)) {
    if (typeof x.judul === "string") assert.doesNotMatch(x.judul, indonesia, `${id} ${s}: jadikan judul {id,en}`);
    else dwibahasa(x.judul, `${id} ${s}`);
  }
});
