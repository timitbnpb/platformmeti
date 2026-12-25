// Uji rapor triwulanan dan deret angka kunci (rumus murni public/rapor_triwulan_hitung.js) atas data nyata.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BIDANG, rentang, triwulan, triwulanAda, triwulanSebelum, matriksTriwulan, arahUkuran, arahHitungan, selisih, deret, deretAngka, deretSvgHtml, kelompokSiaran } from "../public/rapor_triwulan_hitung.js";
import { dataTriwulan } from "../scripts/pipa/rapor_bulanan.mjs";

const baca = (f) => JSON.parse(readFileSync(new URL("../public/data/" + f, import.meta.url), "utf8"));
const D = dataTriwulan(), idx = baca("rapor/indeks.json");

test("periode: rentang, sebelumnya, daftar; masukan salah ditolak", () => {
  assert.deepEqual([rentang("2026-T3").mulai, rentang("2026-T3").akhir], ["2026-07-01", "2026-09-30"]);
  assert.equal(triwulanSebelum("2026-T1"), "2025-T4");
  assert.deepEqual(triwulanAda("2026-05-02"), ["2026-T2", "2026-T1"]);
  for (const p of ["2026-T5", "2026-10", "", undefined]) assert.throws(() => rentang(p), /periode_tidak_sah/);
});

test("aturan ambang: ukuran 2%, hitungan selisih 1; tanpa dua periode sebanding tidak ada arah", () => {
  assert.deepEqual([arahUkuran(2), arahUkuran(2.1), arahUkuran(-2.1), arahUkuran(NaN)], ["tetap", "naik", "turun", null]);
  assert.deepEqual([arahHitungan(3, 4), arahHitungan(5, 3), arahHitungan(0, 2), arahHitungan(1, null)], ["tetap", "naik", "turun", null]);
  assert.equal(selisih([{ t: 2022, v: 1 }, { t: 2024, v: 2 }]), null);
  assert.equal(selisih([{ t: 2024, v: 2 }]), null);
  assert.equal(selisih(null), null);
});

test("data nyata: enam bidang, peristiwa di dalam triwulan dan tidak sesudah tanggal beku, angka bersumber", () => {
  for (const p of idx.triwulanan) {
    const r = baca(`rapor/${p}.json`);
    assert.deepEqual(r.bidang.map((b) => b.kode), BIDANG);
    for (const b of r.bidang) {
      for (const x of b.peristiwa) {
        assert.ok(x.tanggal >= r.mulai.slice(0, x.tanggal.length) && x.tanggal <= r.akhir && x.tanggal <= r.dibekukan.slice(0, x.tanggal.length), `${p} ${b.kode} ${x.tanggal}`);
        assert.ok(!/antaranews|\u2014/.test(x.url + x.judul));
      }
      if (b.angka) assert.ok(b.angka.sumber.url || b.angka.sumber.judul, `${p} ${b.kode} tanpa sumber`);
      if (b.arah) assert.ok(b.banding && !b.alasan, `${p} ${b.kode} berarah tanpa pembanding`);
      else assert.ok(b.alasan, `${p} ${b.kode} tanpa alasan`);
    }
  }
});

test("triwulan berjalan dan sumber kosong: belum cukup data, bukan nol bertanda arah", () => {
  const jalan = triwulan("2026-T4", D, "2026-11-08");
  assert.equal(jalan.bidang.find((b) => b.kode === "regulasi").alasan, "triwulan_berjalan");
  const kosong = triwulan("2026-T3", {}, "2026-11-08");
  for (const b of kosong.bidang) { assert.equal(b.arah, null); assert.ok(b.alasan); assert.equal(b.peristiwa.length, 0); }
});

test("teks: tiap kode punya kalimat di kamus id dan en", () => {
  const k = baca("teks_rapor.json");
  assert.deepEqual(Object.keys(k.id).sort(), Object.keys(k.en).sort());
  for (const p of idx.triwulanan) for (const b of baca(`rapor/${p}.json`).bidang) {
    for (const kunci of ["tw.bidang." + b.kode, "tw.angka." + b.kode, b.angka && "tw.satuan." + b.angka.satuan, b.arah ? "tw.arah." + b.arah : "tw.alasan." + b.alasan]) if (kunci) assert.ok(k.id[kunci], kunci);
  }
});

test("siaran pers: satu bidang saja, di luar kata kunci tidak dipakai", () => {
  assert.equal(kelompokSiaran("Mandatori Biodiesel dan PLTS"), "emisi");
  assert.equal(kelompokSiaran("Waduk PLTA Batang Toru"), "kapasitas");
  assert.equal(kelompokSiaran("Bauran EBT di Sektor Listrik"), "bauran");
  assert.equal(kelompokSiaran("DWP berkunjung"), null);
});

test("deret angka kunci: hanya bila titik terakhir sama dengan angka yang tampil", () => {
  const E = { target: baca("target.json"), harga: baca("harga_komponen.json"), ember: baca("ember_bulanan.json") };
  const angka = baca("ringkasan_eksekutif.json").angka, ambil = (k) => angka.find((a) => a.kode === k);
  for (const [k, d] of [["modul", 2], ["emisi", 1]]) assert.ok(deretAngka(ambil(k), E, d)?.seri.length >= 2, k);
  for (const k of ["kapasitas", "bauran", "investasi", "proyek", "regulasi", "kerja"]) assert.equal(deretAngka(ambil(k), E), null, k); // kapasitas dan bauran: angka utama E-36 (ESDM 2025) tidak punya deret sumber yang sama
  assert.equal(deretAngka({ ...ambil("emisi"), nilai: 1 }, E, 1), null);
  assert.equal(deret("toString", E), null);
  assert.equal(deretSvgHtml([{ v: 1 }], "x"), "");
  assert.match(deretSvgHtml([{ v: 1 }, { v: 2 }], 'a"<b'), /aria-label="ab"/);
});

const bidang = (r, k) => r.bidang.find((b) => b.kode === k);

test("triwulan berjalan: hitungan tanpa angka (layar -), ditandai berjalan, dan tidak jadi pembanding", () => {
  const jalan = triwulan("2026-T4", D, "2026-11-08");
  assert.equal(jalan.berjalan, true);
  assert.equal(triwulan("2026-T3", D, "2026-11-08").berjalan, false);
  for (const k of ["pengadaan", "regulasi"]) assert.deepEqual([bidang(jalan, k).angka, bidang(jalan, k).banding, bidang(jalan, k).arah], [null, null, null], k);
  const lanjut = triwulan("2027-T1", D, "2027-02-01");
  for (const k of ["pengadaan", "regulasi"]) assert.equal(bidang(lanjut, k).banding, null, k);
  const simpan = baca("rapor/2026-T4.json");
  assert.equal(simpan.berjalan, true);
  assert.equal(bidang(simpan, "regulasi").angka, null);
});

test("tanggal sumber terisi dari berkas sumbernya", () => {
  const t3 = triwulan("2026-T3", D, "2026-11-08"), tgl = (k) => bidang(t3, k).angka.sumber.tanggal;
  assert.deepEqual([tgl("bauran"), tgl("kapasitas"), tgl("emisi")], [D.target.meta.diperbarui, D.target.meta.diperbarui, D.ember.meta.diperbarui]);
  for (const p of idx.triwulanan) for (const b of baca(`rapor/${p}.json`).bidang) if (b.angka) assert.ok(b.angka.sumber.tanggal, `${p} ${b.kode} tanpa tanggal`);
});

test("siaran pers: stok minyak bukan emisi, kebutuhan daya pusat data bukan kapasitas", () => {
  assert.equal(kelompokSiaran("Pemerintah Siapkan Storage Minyak hingga 60 Hari dan Bioetanol E20"), null);
  assert.notEqual(kelompokSiaran("Bahlil Sambut Baik Rekomendasi Akademisi Terkait PLTN"), "emisi");
  assert.equal(kelompokSiaran("Pemerintah Tekan Emisi Sektor Energi"), "emisi");
  assert.equal(kelompokSiaran("Pusat Data Butuh Tambahan 20 GW, Bahlil Siapkan Energi Bersih dan Hub Baru"), "bauran");
  assert.equal(kelompokSiaran("Pemerintah Tetapkan Alokasi Biodiesel Tahun 2026"), "emisi");
  assert.equal(kelompokSiaran("Indonesia Pacu PLTS 100 GW"), "kapasitas");
});

/* rapor.js dijalankan apa adanya dengan impor diganti tiruan; jawaban organisasi.json ditahan agar urutan selesai terbalik */
test("layar: klik beruntun merender pilihan terakhir; triwulan berjalan ditandai di kepala", async () => {
  const kode = readFileSync(new URL("../public/rapor.js", import.meta.url), "utf8");
  const nama = [...kode.matchAll(/^import \{([^}]*)\} from .*$/gm)].flatMap((m) => m[1].split(",").map((s) => s.trim()));
  const el = {}, buat = () => ({ innerHTML: "", textContent: "", addEventListener() {}, insertAdjacentHTML(_, h) { this.innerHTML = h + this.textContent; } });
  let lepas; const tahan = new Promise((ok) => (lepas = ok));
  const tiru = Object.fromEntries(nama.map((n) => [n, () => ""]));
  Object.assign(tiru, {
    muatData: async (f) => (f === "organisasi.json" ? (await tahan, { baris: [] }) : f.startsWith("rapor/") ? baca(f) : { baris: [] }),
    tt: (k) => k, matriksTriwulan, angka: String, bahasa: () => "id", esc: String, gabungPengembang: () => [], gabungPendana: () => [], saatBahasa() {}, muatTeks: async () => {},
  });
  const dokumen = { getElementById: (id) => (el[id] ||= buat()), addEventListener() {}, title: "" };
  const layar = new Function(...nama, "document", "location", kode.replace(/^import .*$/gm, "").replace(/^mulai\(\);$/m, "return { tampil, S };"))(...nama.map((n) => tiru[n]), dokumen, { origin: "" });
  layar.S.idx = idx;
  const lambat = layar.tampil("bulanan", idx.bulanan[0]);
  await layar.tampil("triwulanan", "2026-T4");
  lepas();
  await lambat;
  assert.equal(layar.S.r.jenis, "triwulanan");
  assert.match(el.rpIsi.innerHTML, /tw\.bidang\.regulasi/);
  assert.match(el.rpIsi.innerHTML, /<b>-<\/b><\/p><p class="rp-tw-k">tw\.alasan\.triwulan_berjalan/);
  assert.match(el.rpJawab.innerHTML, /tw\.berjalan/);
  assert.equal(el.rpIsi.innerHTML.match(/class="rp-mx"/g).length, 24);
});

test("matriks: 24 sel sesuai berkas rapor; triwulan berjalan tidak bernilai nol", () => {
  const berkas = idx.triwulanan.map((p) => baca(`rapor/${p}.json`)), m = matriksTriwulan([...berkas, null]);
  assert.deepEqual(m.periode.map((p) => p.periode), [...idx.triwulanan].sort());
  assert.equal(m.baris.flatMap((b) => b.sel).length, 24);
  for (const b of m.baris) for (const s of b.sel) {
    const asal = berkas.find((r) => r.periode === s.periode).bidang.find((x) => x.kode === b.kode);
    assert.deepEqual([s.arah, s.angka], [asal.arah, asal.angka], `${s.periode} ${b.kode}`);
    if (!s.berjalan) assert.equal(s.jumlah, asal.jumlah_peristiwa);
    else assert.notEqual(s.jumlah, 0);
  }
  const jalan = matriksTriwulan([{ periode: "2026-T4", berjalan: true, bidang: [{ kode: "regulasi", jumlah_peristiwa: 0, arah: null, angka: null }] }]);
  assert.equal(jalan.periode[0].jumlah, null);
  assert.equal(jalan.baris.find((b) => b.kode === "regulasi").sel[0].jumlah, null);
  assert.equal(jalan.baris.find((b) => b.kode === "emisi").sel[0].jumlah, null);
  assert.deepEqual(matriksTriwulan([]).periode, []);
});
