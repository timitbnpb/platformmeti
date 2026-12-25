/* Kartu lanjutan tema sistem-listrik-dan-jaringan: ringkasan turunan RUPTL 2025-2034 (data/kembaran) dan hitungan dari peta OpenStreetMap di repo.
   Pakai: node scripts/pipa/informasi/sistem-listrik-dan-jaringan_lanjut.mjs */
import { readFileSync } from "node:fs";
import { jarakKm } from "../../../public/inti/geo_titik.js";
import { tulis } from "./perbandingan-negara_alat.mjs";

const AKAR = new URL("../../../", import.meta.url);
const baca = (f) => JSON.parse(readFileSync(new URL(f, AKAR), "utf8"));
const jum = (a) => a.reduce((s, x) => s + (x || 0), 0), r1 = (v) => Math.round(v * 10) / 10, r0 = Math.round;
const b = baca("data/kembaran/ruptl_beban.json"), j = baca("data/kembaran/ruptl_jaringan.json");
const T = b.meta.tahun, akhir = T.indexOf(2034);

const KODE = { Indonesia: "ri", Sumatera: "su", "Jawa-Madura-Bali": "jw", Kalimantan: "ka", Sulawesi: "sw", "Maluku, Papua dan Nusa Tenggara": "mp" };
const industri = Object.entries(b.wilayah).map(([nama, w]) => ({ k: KODE[nama], porsi: w.penjualan_gwh.total.map((t, i) => r1((w.penjualan_gwh.industri[i] / t) * 100)) }));
const provinsi = b.provinsi.filter((p) => p.kode);
const pelanggan = provinsi.map((p) => ({ kode: p.kode, mwh: r1((p.penjualan_gwh[0] * 1000) / p.pelanggan[0]), tambahRibu: r1((p.pelanggan[akhir] - p.pelanggan[0]) / 1000), tambahGwh: r0(p.penjualan_gwh[akhir] - p.penjualan_gwh[0]), puncak: p.beban_puncak_mw[0] }));
const pakai = b.sistem.filter((s) => !s.nama.includes("dengan"));
const sistem = pakai.filter((s) => s.skenario === "RE Base").map((s) => ({ nama: s.nama,
  tumbuhPuncak: r1((s.beban_puncak_neto_mw[akhir] / s.beban_puncak_neto_mw[0] - 1) * 100), tumbuhJual: r1((s.penjualan_gwh[akhir] / s.penjualan_gwh[0] - 1) * 100) }));
const jar = j.provinsi.filter((p) => p.kode);
const transmisi = jar.map((p) => ({ kode: p.kode, total: p.kms.total.at(-1) || 0, tahun: p.kms.total.slice(0, -1).map((v) => v || 0), ehv: (p.kms["275"]?.at(-1) || 0) + (p.kms["500"]?.at(-1) || 0) + (p.kms["500 AC/DC"]?.at(-1) || 0) }));

/* Gardu dari OpenStreetMap: panen hanya sampai bujur 119, jadi hanya kawasan di Sumatera dan Jawa yang dibandingkan. */
const tinggi = baca("public/geo/gardu.json").gardu.filter((g) => g.teg_kv >= 150);
const jarakKw = baca("public/data/kawasan_industri.json").baris.filter((k) => k.lat != null && k.lng != null && /^[123]/.test(k.kode ?? ""))
  .map((k) => r1(Math.min(...tinggi.map((g) => jarakKm({ lat: k.lat, lng: k.lng }, { lat: g.lat, lng: g.lng })))));

tulis("sistem-listrik-dan-jaringan-lanjut", { sumber: "RUPTL PT PLN (Persero) 2025-2034 (PLN, Kementerian ESDM), diolah; gardu induk dari OpenStreetMap", url: "https://gatrik.esdm.go.id/gatrik/gatrik-api//storage/migrasi/download_index/files/b967d-ruptl-pln-2025-2034-pub-.pdf", lisensi: "Publikasi PLN: hanya ringkasan turunan dengan atribusi. Titik gardu dan kawasan: OpenStreetMap ODbL 1.0 dan direktori kawasan", periode: "2025-2034 (RUPTL); peta 2026", catatan: "Rencana dan proyeksi, bukan realisasi. Peta OpenStreetMap tidak lengkap; jarak gardu hanya untuk kawasan di Sumatera dan Jawa. Lampiran gabungan Papua tidak dipecah per provinsi." },
  { industri, pelanggan, sistem, transmisi, jarakKw });
