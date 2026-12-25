// Simpul riset untuk /jejaring: peneliti dan karyanya, dirampingkan dari pakar_riset.json dan riset.json (1,7 MB terlalu berat untuk dimuat di halaman).
// Karya hanya dimuat bila penulisnya ada di daftar peneliti (nama sama persis). Jalankan: node scripts/pipa/jejaring_riset.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const D = new URL("../../public/data/", import.meta.url), J = (f) => JSON.parse(readFileSync(new URL(f, D), "utf8"));
/* nama kampus OpenAlex -> awal nama lembaga di direktori */
const KAMPUS = { "Bandung Institute of Technology": "Institut Teknologi Bandung", "University of Indonesia": "Pusat Penelitian Energi Universitas Indonesia", "Universitas Gadjah Mada": "Pusat Studi Energi Universitas Gadjah Mada", "Institut Teknologi Sepuluh Nopember": "Institut Teknologi Sepuluh Nopember", "Diponegoro University": "Universitas Diponegoro" };

export function bangun(pakar, riset, org, maks = 220) {
  const k = (s) => s.toLowerCase().trim(), nama = new Map(pakar.map((p) => [k(p.nama), p.id]));
  const lembaga = (n) => (KAMPUS[n] ? org.filter((o) => o.nama.startsWith(KAMPUS[n])).toSorted((a, b) => a.nama.length - b.nama.length)[0]?.id ?? null : null);
  const karya = riset.map((r) => ({ r, p: [...new Set(r.penulis.map((n) => nama.get(k(n))).filter(Boolean))] })).filter((x) => x.p.length)
    .toSorted((a, b) => b.p.length - a.p.length || b.r.sitasi - a.r.sitasi).slice(0, maks);
  const punya = new Set(karya.flatMap((x) => x.p));
  return {
    pakar: pakar.filter((p) => p.sektor.length || punya.has(p.id)).map((p) => ({ id: p.id, nama: p.nama, kampus: p.kampus, prov: p.prov ?? null, tek: p.sektor, org: lembaga(p.kampus), url: p.sumber_url })),
    riset: karya.map(({ r, p }) => ({ id: r.id, judul: r.judul, tahun: r.tahun, tek: r.sektor.slice(0, 2), pakar: p, url: r.doi ? "https://doi.org/" + r.doi : r.sumber_url })),
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const h = bangun(J("pakar_riset.json"), J("riset.json"), J("organisasi.json").baris);
  writeFileSync(new URL("jejaring_riset.json", D), JSON.stringify({ lapis: "publik", sumber: "OpenAlex", ...h }) + "\n");
  console.log(`jejaring_riset: ${h.pakar.length} peneliti, ${h.riset.length} karya, ${h.pakar.filter((p) => p.org).length} berlembaga di direktori`);
}
