// Spek isian kelompok kebijakan (public/inti/isian/kebijakan.js) atas data asli public/data dan fungsi murni halaman.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { bedaIsian, gabungIsian, periksaIsian, SPEK, uraiIsian } from "../public/inti/isian/spek.js";
import daftarSpek from "../public/inti/isian/kebijakan.js";
import { kelompokkan } from "../public/inti/insentif_cek.js";
import { cocokkanPendana } from "../public/inti/cocok_pendana.js";
import { cocokSkema } from "../public/saya_cocok.js";
import { bangun as bangunKebijakan, muat as muatKebijakan } from "../scripts/pipa/kebijakan_info.mjs";

const data = (n) => JSON.parse(readFileSync(new URL(`../public/data/${n}.json`, import.meta.url)));
const SUMBER = "https://sumber.example.org/berita";
const meta = { id: "isian-7", sumber_url: SUMBER, tanggal: "2026-12-25", bukti: "klaim", gambar: [] };
const CONTOH = {
  regulasi: { jenis: "permen", nomor: "99", tahun: 2026, judul: "Aturan uji", instansi_penerbit: "Kementerian Uji", status: "berlaku", topik: ["surya"], ringkasan: "Ringkasan." },
  pendanaan: { jenis_entri: "skema", nama: "Skema uji", pemberi: "Lembaga Uji", jenis: "hibah", sektor: ["surya"], sasaran: ["swasta"], nilai: 1000, mata_uang: "USD" },
  pendana_profil: { nama: "Pendana uji", jenis_pendana: "swasta", instrumen: ["hibah"], teknologi: ["surya"], wilayah: ["nasional"] },
  insentif: { jenis: "fiskal", instrumen: "Insentif uji", nomor_aturan: "PMK 1/2026", status_berlaku: "berlaku", teknologi: ["PLTS"], syarat_ringkas: "Ringkas." },
  insentif_fiskal: { jenis_insentif: "ppn", instrumen: "PPN uji", nomor_aturan: "PMK 2/2026", judul_resmi: "PPN uji", status_berlaku: "berlaku", teknologi: ["panas bumi"], tanggal_berlaku: "1 Januari 2026" },
  hibah_riset: { nama: "Pendana riset uji", sektor: ["surya"] },
  kebijakan_proses: { nama: "RUU uji", instansi: "DPR RI", tahap: "usul", tanggal: "2026-12-01" },
  kebijakan_masukan: { tanggal: "2026-12-01", judul: "Masukan uji" },
  kalender_rilis: { nama: "Terbitan uji", penerbit: "Lembaga Uji", edisi: 2024, perkiraan: 2025 },
  libur: { tanggal: "2028-01-01", nama: "Tahun Baru 2028", singkat: "Tahun Baru", jenis: "libur_nasional" },
};
const berkasSpek = (s) => Object.fromEntries([s, ...(s.ikut || [])].map((b) => [b.berkas, data(b.berkas)]));
const ambil = (d, jalur) => jalur.reduce((o, k) => o[k], d);
const terbit = (jenis, x) => ({ id: 7, jenis, cara: "baru", sasaran: null, ...meta, isi: CONTOH[jenis], ...x });

test("setiap spek punya contoh dan contohnya sah", () => {
  assert.deepEqual(daftarSpek.map((s) => s.kode).sort(), Object.keys(CONTOH).sort());
  for (const [k, isi] of Object.entries(CONTOH)) assert.deepEqual(periksaIsian(k, isi, "baru"), { isi, galat: [] }, k);
});

test("semua baris asli: kunci unik, urai sah, tanpa perubahan berarti tidak ada beda, ubah penuh mempertahankan isi", () => {
  for (const s of daftarSpek) {
    const berkas = berkasSpek(s), baris = ambil(berkas[s.berkas], s.jalur);
    assert.equal(new Set(baris.map((b) => String(b[s.kunci]))).size, baris.length, s.kode + " kunci ganda");
    for (const b of baris) {
      const id = b[s.kunci], lama = uraiIsian(s.kode, id, berkas), r = periksaIsian(s.kode, lama, "ubah");
      assert.deepEqual(r.galat, [], `${s.kode} ${id}`);
      assert.deepEqual(bedaIsian(lama, r.isi), {}, `${s.kode} ${id}`);
      const h = s.ubah(b, lama, meta);
      // kolom metadata sumber boleh berubah; instansi milik pelacak, bukan baris kebijakan_proses
      for (const k of Object.keys(b)) if (!["sumber", "sumber_isian", "sumber_url", "tanggal", "tanggal_periksa", "url", "asal_bidang", "nilai_usd", "lewat"].includes(k)) assert.deepEqual(h[k], typeof b[k] === "string" && h[k] !== b[k] ? b[k].replace(/\s+/g, " ").trim() : b[k], `${s.kode} ${id} ${k}`);
      if (lama.tanggal) assert.equal(lama.tanggal, b.tanggal);
    }
  }
});

test("baris baru dan pembetulan masuk lewat gabungIsian tanpa menyentuh data asli", () => {
  for (const s of daftarSpek) for (const f of [s, ...(s.ikut || [])]) {
    const asli = data(f.berkas), salinan = structuredClone(asli), n = ambil(asli, f.jalur).length;
    const baru = gabungIsian(f.berkas, asli, [terbit(s.kode)]);
    assert.equal(ambil(baru, f.jalur).length, n + 1, `${s.kode} ${f.berkas}`);
    if (asli.jumlah === n) assert.equal(baru.jumlah, n + 1);
    const satu = ambil(asli, f.jalur)[0], kolom = s.medan.find((m) => m.jenis === "teks" && m.nama !== f.kunci && m.nama in satu);
    if (kolom) {
      const h = gabungIsian(f.berkas, asli, [terbit(s.kode, { cara: "ubah", sasaran: satu[f.kunci], isi: { [kolom.nama]: "Nilai baru" } })]);
      assert.equal(ambil(h, f.jalur)[0][kolom.nama], "Nilai baru", s.kode);
      assert.equal(ambil(h, f.jalur).length, n);
    }
    assert.deepEqual(asli, salinan);
  }
});

test("baris susun lolos fungsi murni halaman", () => {
  const baru = (k) => SPEK.get(k).susun(CONTOH[k], meta);
  assert.equal(kelompokkan([baru("insentif_fiskal")], { panas_bumi: true }).ya.length, 1);
  const profil = baru("pendana_profil");
  assert.equal(cocokkanPendana([profil], { teknologi: "surya", provinsi: "32", status: "rencana", jenis: "hibah", jumlah: 1, mata_uang: "USD" }).length, 1);
  assert.equal(cocokSkema([baru("pendanaan")], { org: { kategori: { kode: "swasta" } } }).length, 1);
  assert.equal(baru("pendanaan").nilai_usd, 1000);
  assert.equal(baru("kalender_rilis").lewat, true);
  assert.equal(baru("hibah_riset").sumber_url, undefined, "tautan bukan OpenAlex tidak dilabeli OpenAlex");
  const masukan = baru("kebijakan_masukan");
  assert.ok(Array.isArray(masukan.mitra) && masukan.url === SUMBER);
  const d = muatKebijakan();
  d.kebijakan_proses = { baris: [...d.kebijakan_proses.baris, baru("kebijakan_proses")] };
  const p = bangunKebijakan(d).pelacak.at(-1);
  assert.equal(p.url, SUMBER); assert.equal(p.tahap, "usul"); assert.ok(p.langkah.includes(p.tahap));
});

test("pelacak ikut berubah: tahap baru membuang catatan resmi lama", () => {
  const sasaran = "ruu-ebet", d = [terbit("kebijakan_proses", { cara: "ubah", sasaran, isi: { tahap: "pengesahan" } })];
  const p = gabungIsian("kebijakan_info", data("kebijakan_info"), d).pelacak[0], k = gabungIsian("kebijakan_proses", data("kebijakan_proses"), d).baris[0];
  assert.equal(p.tahap, "pengesahan"); assert.equal(p.resmi, undefined); assert.equal(p.url, SUMBER);
  assert.equal(k.tahap, "pengesahan"); assert.equal(k.sumber.url, SUMBER); assert.equal(k.instansi, undefined);
});

test("medan asing, opsi salah, data pribadi, dan pasangan tak sah ditolak", () => {
  const galat = (k, x) => periksaIsian(k, { ...CONTOH[k], ...x }, "baru").galat.map((g) => `${g.medan}:${g.kode}`);
  for (const s of daftarSpek) {
    assert.deepEqual(galat(s.kode, { asing: 1 }), ["asing:asing"], s.kode);
    const teks = s.medan.find((m) => m.jenis === "teks");
    assert.deepEqual(galat(s.kode, { [teks.nama]: "a@example.org" }), [`${teks.nama}:pribadi`], s.kode);
  }
  assert.deepEqual(galat("pendanaan", { mata_uang: undefined }), ["mata_uang:wajib"]);
  assert.deepEqual(galat("pendanaan", { nilai_usd: 5 }), ["nilai_usd:asing"]);
  assert.deepEqual(galat("hibah_riset", { total: 5 }), ["total:asing"]);
  assert.deepEqual(galat("pendana_profil", { tiket_min_usd: 10, tiket_maks_usd: 5 }), ["tiket_maks_usd:rentang"]);
  assert.deepEqual(galat("insentif_fiskal", { jenis_insentif: "lain" }), ["jenis_insentif:opsi"]);
  assert.deepEqual(galat("kebijakan_proses", { tahap: "batal" }), ["tahap:opsi"]);
  assert.deepEqual(galat("kalender_rilis", { bulan: 13 }), ["bulan:rentang"]);
  assert.deepEqual(galat("libur", { tanggal: "2028-02-30" }), ["tanggal:tanggal"]);
});
