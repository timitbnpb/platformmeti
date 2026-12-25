// Spek isian kelompok orang dan lembaga atas data asli public/data: urai lalu ubah, susun untuk tiap jenis, medan terlarang ditolak.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gabungIsian, periksaIsian, SPEK } from "../public/inti/isian/spek.js";
import milik from "../public/inti/isian/orang_lembaga.js";
import { kursiProv, saringAnggota } from "../public/cerita_hitung.js";
import { gabungLapis } from "../src/direktori.js";

const data = (n) => JSON.parse(readFileSync(new URL(`../public/data/${n}.json`, import.meta.url)));
const SUMBER = "https://sumber.example.org/berita";
const META = { id: "isian-7", sumber_url: SUMBER, tanggal: "2026-12-25", bukti: "klaim", gambar: [] };
const barisDi = (s, d) => s.jalur.reduce((o, k) => o[k], d);
const isian = (jenis, cara, isi, lain = {}) => ({ id: 7, jenis, cara, isi, sumber_url: SUMBER, bukti: "klaim", tanggal: "2026-12-25", ...lain });
const CONTOH = {
  organisasi: { nama: "PT Uji Isian", kategori: "swasta", prov: "32", kota: "Bandung", kepakaran: ["surya"] },
  orang: { nama: "Orang Uji", kelompok: "praktisi", jabatan_terkini: "Direktur", organisasi_terkini: "PT Uji" },
  pakar_riset: { nama: "Pakar Uji", kampus: "Kampus Uji", sektor: ["surya"] },
  dpr_energi: { nama: "Anggota Uji", fraksi: "pan", dapil: "Jawa Barat I", prov: "32", jabatan: "anggota" },
  mitra_meti: { nama: "Mitra Uji" }, mitra_anggota: { nama: "Anggota Uji" },
  penyedia_teknologi: { nama: "PT Penyedia Uji", teknologi: ["surya"], kategori_layanan: ["EPC"] },
  tkdn_produk: { kategori: "modul", pabrikan: "PT Uji", produk: "Modul uji", tkdn_persen: 40 },
  harga_komponen: { tahun: 2027, nilai: 0.1 },
};
const contoh = (kode) => CONTOH[kode] ?? { nama: "Pengurus Uji", jabatan: "Jabatan Uji" };

test("urai tiap baris asli lolos pemeriksaan, dan ubah tanpa perubahan mengembalikan baris yang sama", () => {
  for (const s of milik) {
    const d = data(s.berkas), baris = barisDi(s, d);
    assert.ok(baris.length, s.kode);
    const salah = [];
    for (const b of baris) {
      const isi = s.urai(b);
      if (Object.keys(isi).length) salah.push(...periksaIsian(s.kode, isi, "ubah").galat.map((g) => `${b[s.kunci]} ${g.medan} ${g.kode}`));
      assert.strictEqual(s.ubah(b, isi, META), b, s.kode);
    }
    assert.deepEqual(salah, [], s.kode);
  }
});

test("kunci baris unik di tiap deret, jadi pembetulan tidak mengenai baris lain", () => {
  for (const s of milik) {
    const kunci = barisDi(s, data(s.berkas)).map((b) => String(b[s.kunci]));
    // data asli memuat satu id OpenAlex dua kali (dua kampus); dicatat, bukan dibetulkan di sini
    assert.equal(kunci.length - new Set(kunci).size, s.kode === "pakar_riset" ? 1 : 0, s.kode);
  }
});

test("susun lewat gabungIsian menambah satu baris tanpa merusak bentuk berkas", () => {
  for (const s of milik.filter((x) => x.kode !== "harga_komponen")) {
    const d = data(s.berkas), beku = JSON.stringify(d);
    assert.deepEqual(periksaIsian(s.kode, contoh(s.kode), "baru").galat, [], s.kode);
    const h = gabungIsian(s.berkas, d, [isian(s.kode, "baru", contoh(s.kode))]);
    assert.equal(barisDi(s, h).length, barisDi(s, d).length + 1, s.kode);
    assert.equal(Array.isArray(h), Array.isArray(d), s.kode);
    assert.equal(JSON.stringify(d), beku, s.kode + ": data asli tidak berubah");
  }
});

test("baris baru dipakai fungsi halaman: anggota DPR, potret direktori, penyaring penyedia dan TKDN", () => {
  const tambah = (jenis) => { const s = SPEK.get(jenis); return barisDi(s, gabungIsian(s.berkas, data(s.berkas), [isian(jenis, "baru", contoh(jenis))])).at(-1); };
  const a = tambah("dpr_energi"), d = data("dpr_energi");
  assert.equal(kursiProv([a]).get("32"), 1); assert.equal(saringAnggota([a], "pan", "32").length, 1);
  assert.ok(d.fraksi.some((f) => f.id === a.fraksi));
  assert.deepEqual(SPEK.get("dpr_energi").medan[1].opsi, d.fraksi.map((f) => f.id));
  const o = tambah("organisasi");
  assert.equal(o.kategori.label, "Swasta"); assert.equal(o.lokasi.provinsi, "Jawa Barat");
  assert.equal(gabungLapis(data("organisasi").baris, [o]).at(-1).id, "isian-7");
  const p = tambah("penyedia_teknologi");
  assert.ok(p.teknologi.includes("surya") && Array.isArray(p.proyek_rujukan) && p.kategori_layanan.length);
  const t = tambah("tkdn_produk");
  assert.ok(t.aktif && t.pabrikan && t.produk && t.sumber_url === SUMBER);
});

test("pembetulan mengubah hanya yang diisi", () => {
  const d = data("organisasi"), b = d.baris.find((x) => x.kepakaran?.length && x.lokasi?.kota);
  const h = SPEK.get("organisasi").ubah(b, { kota: "Kota Uji" }, META);
  assert.deepEqual(h.lokasi, { ...b.lokasi, kota: "Kota Uji" }); assert.deepEqual(h.kepakaran, b.kepakaran); assert.deepEqual(h.sumber, b.sumber);
  const o = data("orang").baris[0], n = SPEK.get("orang").ubah(o, { jabatan_terkini: "Jabatan Baru" }, META);
  assert.equal(n.jabatan[0].jabatan, "Jabatan Baru"); assert.equal(n.jabatan.length, o.jabatan.length + 1);
  assert.ok(n.jabatan.slice(1).every((j) => !j.kini));
});

test("pengurus: ganti orang di satu kursi membuang foto dan tautan profil lama", () => {
  const d = data("pengurus-meti"), lama = d.unit.ketum[0];
  const h = gabungIsian("pengurus-meti", d, [isian("pengurus_ketum", "ubah", { nama: "Ketua Baru" }, { sasaran: lama.jabatan })]).unit.ketum[0];
  assert.deepEqual([h.nama, h.jabatan, h.foto, h.orang_id], ["Ketua Baru", lama.jabatan, "", undefined]);
  const foto = gabungIsian("pengurus-meti", d, [isian("pengurus_ketum", "ubah", { nama: "Ketua Baru" }, { sasaran: lama.jabatan, gambar: ["/api/isian/berkas/x"] })]).unit.ketum[0];
  assert.equal(foto.foto, "/api/isian/berkas/x");
});

test("harga: titik ditambah atau diganti berurut tahun; deret baru ditolak", () => {
  const d = data("harga_komponen"), lama = d.deret.find((x) => x.id === "modul").titik;
  const h = gabungIsian("harga_komponen", d, [isian("harga_komponen", "ubah", { tahun: 2010, nilai: 9 }, { sasaran: "modul" }), isian("harga_komponen", "ubah", { tahun: 2027, nilai: 0.1 }, { id: 8, sasaran: "modul" })]);
  const titik = h.deret.find((x) => x.id === "modul").titik;
  assert.ok(Array.isArray(h.deret)); assert.equal(titik.length, lama.length + 1); assert.equal(titik.find((p) => p.x === 2010).y, 9); assert.equal(titik.at(-1).x, 2027);
  assert.deepEqual(periksaIsian("harga_komponen", { tahun: 2027, nilai: 1 }, "baru").galat, [{ medan: "", kode: "jenis_isian" }]);
  assert.deepEqual(periksaIsian("harga_komponen", { nilai: 1 }, "ubah").galat, [{ medan: "tahun", kode: "wajib" }]);
});

test("isian orang menolak kontak, NIK, tanggal lahir, dan medan yang tidak ada", () => {
  const kode = (jenis, ubah) => periksaIsian(jenis, { ...contoh(jenis), ...ubah }, "baru").galat.map((g) => g.kode);
  for (const jenis of ["orang", "pakar_riset", "dpr_energi", "pengurus_ketum"]) {
    for (const medan of ["telepon", "surel", "alamat_rumah", "nik", "tanggal_lahir"]) assert.deepEqual(kode(jenis, { [medan]: "x" }), ["asing"], jenis + " " + medan);
    for (const v of ["a@b.co", "0812 3456 7890", "021 5551234 88", "NIK 3174", "tanggal lahir 1 Mei"]) assert.deepEqual(kode(jenis, { nama: v }), ["pribadi"], jenis + " " + v);
  }
  assert.deepEqual(kode("dpr_energi", { fraksi: "lain" }), ["opsi"]);
  assert.deepEqual(kode("tkdn_produk", { tkdn_persen: 101 }), ["rentang"]);
  assert.deepEqual(kode("organisasi", { situs: "http://a.example.org" }), ["tautan"]);
});

test("tiap medan dan pilihan punya label tiga bahasa (i18n terbit atau berkas titipan)", () => {
  const titipan = process.env.ISIAN_I18N_TITIPAN || "";
  let t = {}; try { t = JSON.parse(readFileSync(titipan)); } catch { /* sudah digabung ke public/i18n */ }
  for (const b of ["id", "en", "zh"]) {
    const K = { ...JSON.parse(readFileSync(new URL(`../public/i18n/${b}.json`, import.meta.url))), ...t[b] };
    for (const s of milik) {
      assert.ok(K["is.j." + s.kode], `${b} is.j.${s.kode}`);
      for (const m of s.medan) { assert.ok(K["is.m." + m.nama], `${b} is.m.${m.nama}`); for (const o of m.opsi || []) assert.ok(K[`is.o.${m.nama}.${o}`], `${b} is.o.${m.nama}.${o}`); }
    }
  }
});
