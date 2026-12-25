// Batas 514 kabupaten/kota untuk layar, dari geoBoundaries gbOpen IDN ADM2 (BPS dan OCHA, 2020; CC BY 3.0 IGO).
// Pakai: unduh geoBoundaries-IDN-ADM2_simplified.geojson dari https://www.geoboundaries.org/api/current/gbOpen/IDN/ADM2/ lalu
//   node scripts/pipa/batas_kabupaten.mjs <berkas.geojson>
// Hasil: public/geo/kab/<provinsi>.json (cek lokasi) dan public/geo/kabupaten_jalur.json (jalur SVG peta radar).
// Garis dipecah di simpul pertemuan lalu disederhanakan per ruas, jadi dua kabupaten bertetangga memakai garis yang persis sama.
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { BATAS_ID } from "../../public/inti/peta_indonesia.js";

export const SUMBER = { judul: "geoBoundaries gbOpen IDN ADM2: batas BPS dan OCHA 2020", url: "https://www.geoboundaries.org/api/current/gbOpen/IDN/ADM2/", lisensi: "CC BY 3.0 IGO", tahun: 2020 };
const akar = new URL("../../", import.meta.url);
/** "KABUPATEN ACEH BARAT" dan "Aceh Barat" menjadi kunci yang sama; "KOTA ..." tetap berbeda dari kabupaten senama. */
export const kunci = (s) => s.toLowerCase().replace(/^(kabupaten administrasi|kota administrasi|kabupaten)\s+/, "").replace(/[^a-z]/g, "");

const id = (p) => p[0] + "," + p[1];
/** Douglas-Peucker tanpa rekursi; ujung selalu dipertahankan. */
function rapat(a, eps) {
  const simpan = new Uint8Array(a.length); simpan[0] = simpan[a.length - 1] = 1;
  const tumpuk = [[0, a.length - 1]];
  while (tumpuk.length) {
    const [i, j] = tumpuk.pop(), [x1, y1] = a[i], dx = a[j][0] - x1, dy = a[j][1] - y1, L = dx * dx + dy * dy;
    let jauh = eps * eps, k = -1;
    for (let m = i + 1; m < j; m++) {
      const u = L ? Math.max(0, Math.min(1, ((a[m][0] - x1) * dx + (a[m][1] - y1) * dy) / L)) : 0;
      const d = (a[m][0] - x1 - u * dx) ** 2 + (a[m][1] - y1 - u * dy) ** 2;
      if (d > jauh) { jauh = d; k = m; }
    }
    if (k > 0) { simpan[k] = 1; tumpuk.push([i, k], [k, j]); }
  }
  return a.filter((_, i) => simpan[i]);
}
const luas = (c) => Math.abs(c.reduce((s, p, i) => { const q = c[(i + 1) % c.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);

/** petak: [{kode, poli: [[cincin...]...]}] dengan cincin tertutup. Mengembalikan bentuk sama yang disederhanakan. */
export function sederhanakan(petak, eps, minLuas) {
  const tetangga = new Map();
  const tambah = (a, b) => { let s = tetangga.get(a); if (!s) tetangga.set(a, s = new Set()); s.add(b); };
  const tiap = (fn) => petak.map((p) => ({ kode: p.kode, poli: p.poli.map((c) => c.map(fn).filter(Boolean)).filter((c) => c.length) }));
  tiap((c) => { for (let i = 0; i < c.length - 1; i++) { const a = id(c[i]), b = id(c[i + 1]); tambah(a, b); tambah(b, a); } return c; });
  const ruas = (a) => { // arah baku, supaya kedua sisi menghasilkan titik yang sama
    const balik = id(a[0]) > id(a.at(-1)) || (id(a[0]) === id(a.at(-1)) && id(a[1]) > id(a.at(-2)));
    const h = rapat(balik ? a.toReversed() : a, eps); return balik ? h.reverse() : h;
  };
  const hasil = tiap((c) => {
    const buka = c.slice(0, -1); let s = buka.findIndex((p) => tetangga.get(id(p)).size > 2);
    if (s < 0) s = buka.reduce((m, p, i) => (id(p) < id(buka[m]) ? i : m), 0); // pulau tanpa simpul: mulai dari titik terkecil
    const putar = [...buka.slice(s), ...buka.slice(0, s), buka[s]], keluar = []; let awal = 0;
    for (let i = 1; i < putar.length; i++) if (i === putar.length - 1 || tetangga.get(id(putar[i])).size > 2) { keluar.push(...ruas(putar.slice(awal, i + 1)).slice(0, -1)); awal = i; }
    return keluar.length > 2 ? [...keluar, keluar[0]] : null;
  });
  // pulau kecil dibuang, tetapi tiap kabupaten menyisakan cincin terluasnya
  return hasil.map((p) => { const u = p.poli.map((c) => [luas(c[0]), c]).sort((a, b) => b[0] - a[0]); return { kode: p.kode, poli: u.filter(([l], i) => i === 0 || l >= minLuas).map(([, c]) => c) }; });
}

/** Tepi luar gabungan petak: ruas yang hanya dimiliki satu petak, dirangkai kembali menjadi cincin tertutup. */
export function tepi(petak) {
  const n = new Map(), sambung = new Map(), k = (a, b) => (id(a) < id(b) ? id(a) + "|" + id(b) : id(b) + "|" + id(a));
  const ruas = petak.flatMap((p) => p.poli.flatMap((c) => c.flatMap((r) => r.slice(1).map((q, i) => [r[i], q]))));
  for (const [a, b] of ruas) n.set(k(a, b), (n.get(k(a, b)) || 0) + 1);
  for (const [a, b] of ruas) if (n.get(k(a, b)) === 1) for (const [p, q] of [[a, b], [b, a]]) { if (!sambung.has(id(p))) sambung.set(id(p), []); sambung.get(id(p)).push(q); }
  const lepas = (p, q) => { const s = sambung.get(id(p)), i = s.findIndex((x) => id(x) === id(q)); s.splice(i, 1); }, keluar = [];
  for (const [a, b] of ruas) {
    if (n.get(k(a, b)) !== 1 || !sambung.get(id(a)).some((x) => id(x) === id(b))) continue;
    const c = [a]; let p = a, q = b;
    for (;;) { lepas(p, q); lepas(q, p); c.push(q); if (id(q) === id(a)) break; const l = sambung.get(id(q)); if (!l.length) break; p = q; q = l[0]; }
    keluar.push([c]);
  }
  return keluar;
}

export function petakDari(geojson, daftar) {
  const kode = new Map(daftar.map(([k, , nama]) => [kunci(nama), k])), petak = [], lain = [];
  for (const f of geojson.features) {
    const k = kode.get(kunci(f.properties.shapeName)), g = f.geometry;
    if (!k) { lain.push(f.properties.shapeName); continue; }
    petak.push({ kode: k, poli: g.type === "Polygon" ? [g.coordinates] : g.coordinates });
  }
  return { petak: petak.sort((a, b) => (a.kode < b.kode ? -1 : 1)), lain };
}

export const W = 1000, H = 379;
const [[x0, y0], [x1, y1]] = BATAS_ID;
const jalur = (p) => p.poli.map((c) => c.map((r) => r.slice(0, -1).map(([x, y], i) => (i ? "L" : "M") + (((x - x0) / (x1 - x0)) * W).toFixed(1) + " " + (((y1 - y) / (y1 - y0)) * H).toFixed(1)).join("") + "Z").join("")).join("");

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const daftar = fs.readFileSync(new URL("data/radar/kabkota.csv", akar), "utf8").trim().split("\n").map((b) => b.split(","));
  const { petak, lain } = petakDari(JSON.parse(fs.readFileSync(process.argv[2], "utf8")), daftar);
  if (petak.length !== daftar.length) throw new Error(`cocok ${petak.length} dari ${daftar.length} kabupaten/kota`);
  const prov = new Map(JSON.parse(fs.readFileSync(new URL("public/data/radar_kabupaten.json", akar), "utf8")).baris.map((b) => [b.kode, b.prov])), rinci = sederhanakan(petak, 0.004, 0.00005), b = (n) => Math.round(n * 1e3) / 1e3;
  fs.mkdirSync(new URL("public/geo/kab/", akar), { recursive: true });
  for (const p of new Set(prov.values())) {
    const kab = rinci.filter((x) => prov.get(x.kode) === p).map((x) => ({ kode: x.kode, poli: x.poli.map((c) => c.map((r) => r.map((t) => t.map(b)))) }));
    fs.writeFileSync(new URL(`public/geo/kab/${p}.json`, akar), JSON.stringify({ sumber: SUMBER, kab }) + "\n");
  }
  const kasar = sederhanakan(petak, 0.025, 0.002);
  fs.writeFileSync(new URL("public/geo/kabupaten_jalur.json", akar), JSON.stringify({ w: W, h: H, sumber: SUMBER, jalur: Object.fromEntries(kasar.map((p) => [p.kode, jalur(p)])), provinsi: Object.fromEntries([...new Set(prov.values())].map((p) => [p, jalur({ poli: tepi(kasar.filter((x) => prov.get(x.kode) === p)) })])), kecil: kasar.filter((p) => p.poli.reduce((s, c) => s + luas(c[0]), 0) < 0.02).map((p) => p.kode) }) + "\n");
  console.log(`${petak.length} kabupaten/kota; bukan kabupaten: ${lain.join(", ")}`);
}
