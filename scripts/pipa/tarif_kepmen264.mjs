#!/usr/bin/env node
// public/data/tarif_kepmen264.json: harga patokan pembelian tenaga listrik pembangkit hibrida dan faktor lokasi (F)
// menurut Keputusan Menteri ESDM 264.K/EK.01/MEM.E/2026 (ditetapkan 24 Juni 2026), Lampiran I dan II. K-5 PENGETAHUAN-MITRA.
// Angka disalin sebagai data peraturan dan dicocokkan tiga kali: teks hasil baca naskah, GAMBAR halaman 4 sampai 7 PDF salinan
// (dibaca baris demi baris 25 Des 2026), dan tabel ulasan hukum terbuka (pembanding). Ketiganya sama untuk 29 baris harga dan 18 baris F.
// Naskahnya belum ditemukan di JDIH ESDM pada 25 Des 2026, jadi tautan resmi yang dicatat adalah peraturan induknya.
// Tanpa jaringan. Jalankan: node scripts/pipa/tarif_kepmen264.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const TGL = "2026-12-25";
const S = "kepmen264";
export const SUMBER = [
  { id: S, judul: "Keputusan Menteri ESDM Nomor 264.K/EK.01/MEM.E/2026 tentang Pedoman Pelaksanaan Pembelian Tenaga Listrik dari Pembangkit Listrik Tenaga Hibrida (salinan sesuai aslinya, Biro Hukum, 7 halaman)", penerbit: "Kementerian ESDM", tahun: 2026, tanggal: "2026-06-24", url: null, lisensi: "Peraturan perundang-undangan; angka disalin sebagai data peraturan" },
  { id: "permen19", judul: "Peraturan Menteri ESDM Nomor 19 Tahun 2025 tentang Pembangkit Listrik Tenaga Hibrida (peraturan induk)", penerbit: "JDIH Kementerian ESDM", tahun: 2025, url: "https://jdih.esdm.go.id/dokumen/view?id=2656", lisensi: "Peraturan perundang-undangan" },
  { id: "pembanding", judul: "Indonesia issues hybrid power tariff framework (ulasan hukum, tabel harga dan faktor lokasi; pembanding salinan)", penerbit: "Ashurst Perkins Coie", tahun: 2026, url: "https://www.ashurstperkinscoie.com/en/insights/2026/jul/indonesia-issues-hybrid-power-tariff-framework/", lisensi: "Hanya dipakai untuk mencocokkan angka" },
];

// Lampiran I. dasar "tabel": harga = patokan x F. dasar "bpp_diesel": harga tertinggi = BPP pembangkitan tenaga diesel setempat (tanpa F).
// tingkat: [batas atas kapasitas (termasuk; null = tanpa batas), patokan tertinggi sen USD/kWh]
const JENIS = [
  { id: "pv_bess", no: 1, hal: 4, satuan: "MWp", id_: "PLTS dengan baterai", en: "Solar PV with battery storage", tingkat: [[1, 49.63], [3, 49.35], [5, 48.76], [10, 47.87], [null, 47.23]] },
  { id: "air_pv", no: 2, hal: 4, satuan: "MW", id_: "PLTA dengan PLTS", en: "Hydropower with solar PV", tingkat: [[5, 10.40], [null, 10.03]] },
  { id: "pv_h2_bess", no: 3, hal: 4, satuan: "MW", id_: "PLTS dengan pembangkit hidrogen dan baterai", en: "Solar PV with hydrogen plant and battery storage", bpp: true },
  { id: "pv_bio", no: 4, hal: 5, satuan: "MW", id_: "PLTS dengan PLT biomassa", en: "Solar PV with biomass plant", tingkat: [[1, 20.23], [5, 19.31], [null, 18.57]] },
  { id: "bio_pv_bess", no: 5, hal: 5, satuan: "MW", id_: "PLT biomassa dengan PLTS dan baterai", en: "Biomass plant with solar PV and battery storage", tingkat: [[5, 24.43], [null, 20.25]] },
  { id: "bayu_pv_bess", no: 6, hal: 5, satuan: "MW", id_: "PLTB dengan PLTS dan baterai", en: "Wind with solar PV and battery storage", tingkat: [[5, 31.00], [null, 29.00]] },
  { id: "pv_bess_diesel_70", no: 7, hal: 5, satuan: "MWp", id_: "PLTS dan baterai dengan PLTD, bauran energi terbarukan di atas 70 sampai 95 persen", en: "Solar PV and battery with diesel, renewable share above 70 up to 95 percent", tingkat: [[1, 38.27], [3, 36.29], [5, 36.15], [10, 35.64], [null, 35.42]] },
  { id: "pv_bess_diesel_50", no: 8, hal: 6, satuan: "MWp", id_: "PLTS dan baterai dengan PLTD, bauran energi terbarukan di atas 50 sampai 70 persen", en: "Solar PV and battery with diesel, renewable share above 50 up to 70 percent", tingkat: [[1, 35.89], [3, 34.31], [5, 33.59], [10, 31.62], [null, 31.61]] },
  { id: "pv_bess_diesel_30", no: 9, hal: 6, satuan: "MWp", id_: "PLTS dan baterai dengan PLTD, bauran energi terbarukan di atas 30 sampai 50 persen", en: "Solar PV and battery with diesel, renewable share above 30 up to 50 percent", tingkat: [[1, 29.61], [3, 26.61], [5, 25.74], [10, 24.97], [null, 22.91]] },
  { id: "diesel_h2_bess", no: 10, hal: 6, satuan: "MW", id_: "PLTD dengan pembangkit hidrogen dan baterai", en: "Diesel with hydrogen plant and battery storage", bpp: true },
];

// Lampiran II (halaman 7), urut seperti naskah. induk = wilayah nomor yang memuat anak barisnya.
const FAKTOR = [
  ["jamali", 1, null, 1.00, "Jawa, Madura, dan Bali", "Java, Madura and Bali"],
  ["jamali_pulau", 1, "jamali", 1.10, "Jawa, Madura, dan Bali: pulau kecil", "Java, Madura and Bali: small islands"],
  ["sumatera", 2, null, 1.10, "Sumatera", "Sumatra"],
  ["kepri", 2, "sumatera", 1.20, "Sumatera: Kepulauan Riau", "Sumatra: Riau Islands"],
  ["mentawai", 2, "sumatera", 1.20, "Sumatera: Mentawai", "Sumatra: Mentawai"],
  ["babel", 2, "sumatera", 1.10, "Sumatera: Bangka Belitung", "Sumatra: Bangka Belitung"],
  ["sumatera_pulau", 2, "sumatera", 1.15, "Sumatera: pulau kecil", "Sumatra: small islands"],
  ["kalimantan", 3, null, 1.10, "Kalimantan", "Kalimantan"],
  ["kalimantan_pulau", 3, "kalimantan", 1.15, "Kalimantan: pulau kecil", "Kalimantan: small islands"],
  ["sulawesi", 4, null, 1.10, "Sulawesi", "Sulawesi"],
  ["sulawesi_pulau", 4, "sulawesi", 1.15, "Sulawesi: pulau kecil", "Sulawesi: small islands"],
  ["nusra", 5, null, 1.20, "Nusa Tenggara", "Nusa Tenggara"],
  ["nusra_pulau", 5, "nusra", 1.25, "Nusa Tenggara: pulau kecil", "Nusa Tenggara: small islands"],
  ["malut", 6, null, 1.25, "Maluku Utara", "North Maluku"],
  ["malut_pulau", 6, "malut", 1.30, "Maluku Utara: pulau kecil", "North Maluku: small islands"],
  ["maluku", 7, null, 1.25, "Maluku", "Maluku"],
  ["maluku_pulau", 7, "maluku", 1.30, "Maluku: pulau kecil", "Maluku: small islands"],
  ["papua", 8, null, 1.50, "Seluruh Papua", "All of Papua"],
];

export function bangun() {
  const jenis = JENIS.map((j) => ({ id: j.id, no: j.no, nama: { id: j.id_, en: j.en }, satuan_kapasitas: j.satuan, dasar: j.bpp ? "bpp_diesel" : "tabel", halaman: j.hal }));
  const baris = JENIS.filter((j) => !j.bpp).flatMap((j) => j.tingkat.map(([maks, patokan], i) => ({
    id: `${j.id}_${i + 1}`, jenis: j.id, no: i + 1, kapasitas_di_atas: i ? j.tingkat[i - 1][0] : 0, kapasitas_sampai: maks, satuan_kapasitas: j.satuan,
    patokan_tertinggi_sen_usd_kwh: patokan, halaman: j.hal, sumber_id: S, tanggal: TGL, tingkat_bukti: "resmi",
  })));
  const faktor = FAKTOR.map(([id, no, induk, f, nid, nen]) => ({ id, no, induk, wilayah: { id: nid, en: nen }, f, halaman: 7, sumber_id: S, tanggal: TGL, tingkat_bukti: "resmi" }));
  return {
    lapis: "publik", dibangun_pada: TGL,
    peraturan: {
      nomor: "264.K/EK.01/MEM.E/2026", jenis: "Keputusan Menteri ESDM", tentang: "Pedoman Pelaksanaan Pembelian Tenaga Listrik dari Pembangkit Listrik Tenaga Hibrida",
      ditetapkan: "2026-06-24", dasar: "Peraturan Menteri ESDM Nomor 19 Tahun 2025", halaman: 7,
      rasio_terendah: 0.8, satuan: "sen USD/kWh",
      rumus: { id: "Harga patokan tertinggi = angka Lampiran I x faktor lokasi F (Lampiran II). Harga patokan terendah = 0,8 x harga patokan tertinggi. Untuk hibrida dengan pembangkit hidrogen, harga patokan tertinggi adalah biaya pokok penyediaan pembangkitan tenaga diesel setempat.", en: "Ceiling benchmark price = Appendix I figure x location factor F (Appendix II). Floor benchmark price = 0.8 x ceiling. For hybrids with a hydrogen plant, the ceiling is the local diesel generation cost of supply." },
      sifat: { id: "Harga patokan tertinggi dan terendah menurut peraturan: acuan bagi PLN dan dapat dipakai pemegang wilayah usaha lain. Bukan harga kontrak.", en: "Regulatory ceiling and floor benchmark prices: a reference for PLN that other business-area holders may use. Not a contract price." },
    },
    jumlah: baris.length, jenis, baris, faktor, sumber: SUMBER,
    meta: {
      diperbarui: TGL, atribusi: "Keputusan Menteri ESDM 264.K/EK.01/MEM.E/2026, Lampiran I dan II",
      periksa: { tanggal: TGL, cara: "Tiap baris dibaca dari gambar halaman 4 sampai 7 PDF salinan, lalu dicocokkan dengan teks naskah dan tabel pembanding terbuka.", baris_harga: baris.length, baris_faktor: faktor.length, beda: 0 },
      celah: [
        "Naskah belum ditemukan di JDIH ESDM pada 25 Des 2026. Angka berasal dari salinan sesuai aslinya; tautan resmi yang dicatat adalah peraturan induk.",
        "Keputusan tidak mendefinisikan pulau kecil; pilihannya ditentukan pengguna.",
        "Biaya pokok penyediaan pembangkitan diesel setempat tidak dimuat di keputusan ini; diisi pengguna dari angka PLN yang berlaku.",
      ],
    },
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const d = bangun();
  writeFileSync(new URL("../../public/data/tarif_kepmen264.json", import.meta.url), JSON.stringify(d) + "\n");
  console.log("tarif_kepmen264.json", d.baris.length, "baris harga,", d.faktor.length, "baris faktor");
}
