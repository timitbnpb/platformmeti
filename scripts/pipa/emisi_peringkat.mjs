// Peringkat emisi pembangkit per provinsi: rangkum public/data/wilayah/<kode>.json (emisi Climate TRACE) ke satu berkas kecil.
// Provinsi tanpa data tidak diberi nol; kodenya masuk tanpa_data. Jalankan: node scripts/pipa/emisi_peringkat.mjs
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

export function rangkum(daftar) {
  const baris = [], tanpa = [];
  for (const d of daftar) {
    const e = d.emisi;
    if (e && Number.isFinite(e.total_tco2e) && e.total_tco2e >= 0) baris.push({ kode: String(d.kode), nama: d.nama, total_tco2e: e.total_tco2e, jumlah: e.jumlah });
    else tanpa.push(String(d.kode));
  }
  baris.sort((a, b) => b.total_tco2e - a.total_tco2e || a.kode.localeCompare(b.kode));
  const meta = daftar.find((d) => d.emisi)?.emisi ?? {};
  return { sumber: meta.sumber, url: meta.url, lisensi: meta.lisensi, tahun: meta.tahun, tanggal: meta.tanggal, jumlah_provinsi: daftar.length, tanpa_data: tanpa.sort(), baris };
}

const AKAR = fileURLToPath(new URL("../../public/data/", import.meta.url));
export const baca = () => readdirSync(AKAR + "wilayah").filter((f) => /^\d+\.json$/.test(f)).sort().map((f) => JSON.parse(readFileSync(AKAR + "wilayah/" + f, "utf8")));

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  writeFileSync(AKAR + "emisi_peringkat.json", JSON.stringify(rangkum(baca())) + "\n");
}
