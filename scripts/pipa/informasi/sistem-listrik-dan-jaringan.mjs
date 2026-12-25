/* Data kartu tema sistem-listrik-dan-jaringan: ringkasan turunan RUPTL 2025-2034 dan elektrifikasi 2024 dari berkas repo (bukan salinan tabel utuh).
   Pakai: node scripts/pipa/informasi/sistem-listrik-dan-jaringan.mjs [akar repo] */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const AKAR = resolve(process.argv[2] ?? fileURLToPath(new URL("../../../", import.meta.url)));
const baca = (f) => JSON.parse(readFileSync(resolve(AKAR, f), "utf8"));
const simpan = (nama, meta, data) => { const d = resolve(AKAR, "public/data/informasi"); mkdirSync(d, { recursive: true }); writeFileSync(`${d}/${nama}.json`, JSON.stringify({ meta, ...data }) + "\n"); };
const RUPTL = "https://gatrik.esdm.go.id/gatrik/gatrik-api//storage/migrasi/download_index/files/b967d-ruptl-pln-2025-2034-pub-.pdf";
const r1 = (v) => Math.round(v * 10) / 10, jum = (a) => a.reduce((s, x) => s + (x || 0), 0);

const b = baca("data/kembaran/ruptl_beban.json"), j = baca("data/kembaran/ruptl_jaringan.json");
const T = b.meta.tahun, i34 = T.indexOf(2034);
const sistem = b.sistem.filter((s) => s.skenario === "RE Base" && !s.nama.includes("dengan")).map((s) => ({
  nama: s.nama, fb: Object.fromEntries([2025, 2027, 2030, 2034].map((t) => [t, s.faktor_beban_pct?.[T.indexOf(t)] ?? null])),
  produksi: s.produksi_gwh?.[0] ?? null, penjualan: s.penjualan_gwh?.[0] ?? null, puncak: s.beban_puncak_neto_mw?.[0] ?? null, bruto: s.beban_puncak_bruto_mw?.[0] ?? null,
}));
const SEK = ["rumah_tangga", "bisnis", "publik", "industri"];
const wilayah = Object.entries(b.wilayah).map(([nama, w]) => ({ nama,
  tambah: Object.fromEntries(SEK.map((k) => [k, w.penjualan_gwh[k][i34] - w.penjualan_gwh[k][0]])),
  total: nama === "Indonesia" ? w.penjualan_gwh.total : undefined }));
const provinsi = b.provinsi.filter((p) => p.kode).map((p) => {
  const jr = j.provinsi.find((x) => x.kode === p.kode), dua = (a) => [a?.[0] ?? null, a?.[i34] ?? null];
  return { kode: p.kode, nama: p.nama.join(" "), ekonomi: p.pertumbuhan_ekonomi_pct ? r1(jum(p.pertumbuhan_ekonomi_pct.slice(1)) / 9) : null,
    penjualan: dua(p.penjualan_gwh), puncak: dua(p.beban_puncak_mw), pelanggan: dua(p.pelanggan),
    kms: jr ? jr.kms.total?.at(-1) ?? null : null, mva: jr ? Object.fromEntries(Object.entries(jr.mva).map(([k, v]) => [k, v.at(-1) || 0])) : null };
});
simpan("sistem-listrik-dan-jaringan-ruptl", { sumber: "RUPTL PT PLN (Persero) 2025-2034 (PLN, Kementerian ESDM), diolah", url: RUPTL, lisensi: "Publikasi PLN; hanya ringkasan turunan dengan atribusi", diakses: "2026-12-25", periode: "2025-2034", catatan: "Rencana dan proyeksi, bukan realisasi. Hanya skenario RE Base. Lampiran gabungan Papua tidak dipecah per provinsi. Transmisi dan trafo = total tambahan sepanjang periode." }, { sistem, wilayah, provinsi });

const k = baca("data/strategis/kelistrikan_2024.json").rasio_elektrifikasi.filter((x) => x.rt_jumlah && x.provinsi !== "Indonesia" && !/total|jumlah/i.test(x.provinsi));
const non = k.map((x) => ({ nama: x.provinsi, nonpln: x.rt_non_pln, rumah: x.rt_jumlah })).toSorted((a, z) => z.nonpln / z.rumah - a.nonpln / a.rumah);
simpan("sistem-listrik-dan-jaringan-nonpln", { sumber: "Statistik Ketenagalistrikan 2024 (Kementerian ESDM), diolah", url: "https://gatrik.esdm.go.id/", lisensi: "Publikasi pemerintah; hanya angka ringkas dengan atribusi", diakses: "2026-12-25", periode: "2024", catatan: "Rumah tangga berlistrik bukan dari PLN. Hanya provinsi dengan porsi terbesar; jumlah nasional dari semua provinsi." },
  { nasional: { nonpln: jum(k.map((x) => x.rt_non_pln)), rumah: jum(k.map((x) => x.rt_jumlah)) }, provinsi: non.slice(0, 15) });
