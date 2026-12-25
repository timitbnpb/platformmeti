// Salinan bahan data/rekomendasi/<no>.json -> public/data/informasi/rek-<no>-<nama>.json
// Pakai: node scripts/pipa/informasi/rek_warga.mjs
import fs from "node:fs";

const AKAR = new URL("../../../", import.meta.url);
for (const no of [14, 23, 24, 25, 26, 28, 30, 31, 33, 34, 35, 37, 40]) {
  const x = JSON.parse(fs.readFileSync(new URL(`data/rekomendasi/${no}.json`, AKAR), "utf8"));
  const meta = {
    sumber: x.sumber.map((s) => s.nama).join("; "), url: x.sumber[0].url, lisensi: [...new Set(x.sumber.map((s) => s.lisensi))].join("; "),
    diakses: x.sumber[0].tanggal_ambil, periode: x.periode, catatan: x.catatan,
  };
  fs.writeFileSync(new URL(`public/data/informasi/rek-${no}-${x.nama}.json`, AKAR), JSON.stringify({ meta, baris: x.baris }) + "\n");
}
