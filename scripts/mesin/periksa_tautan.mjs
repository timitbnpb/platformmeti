/* Pemeriksa tautan sumber luar di public/data, mingguan (.github/workflows/tautan.yml). Laporan saja: situs luar mati tidak menggagalkan job.
   K21: UA jujur METI, robots, jeda >= 2 dtk per host, host yang membalas 403/429 dihentikan.
   Tiap minggu paling banyak PER_HOST URL per host; sisanya giliran minggu berikutnya.
   Pakai: node scripts/mesin/periksa_tautan.mjs [--keluar tautan-luar.json] [--minggu N] */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { UA, bolehRobots } from "../pipa/_panen_sopan.mjs";

export const PER_HOST = 200, JEDA = 2000;
const SENDIRI = /(^|\.)(metiires\.or\.id|timitbnpb\.workers\.dev|localhost|example\.(com|org))$/;

// Semua URL http(s) luar di dalam nilai JSON apa pun -> Map(url -> berkas pertama).
export function kumpulkan(nilai, berkas, peta = new Map()) {
  if (typeof nilai === "string") {
    for (let u of nilai.match(/https?:\/\/[^\s"'<>\\`]+/g) || []) {
      u = u.replace(/[.,;:\]]+$/, "");
      while (u.endsWith(")") && u.split(")").length > u.split("(").length) u = u.slice(0, -1);
      let x; try { x = new URL(u); } catch { continue; }
      const h = x.hostname; // URL sudah menormalkan IPv4 desimal/heksa ke bentuk bertitik; IPv6 berkurung
      if (x.username || x.password || h.endsWith(".") || h.startsWith("[") || /^[\d.]+$/.test(h)) continue;
      if (h.includes(".") && !SENDIRI.test(h) && !u.includes("{") && !peta.has(u)) peta.set(u, berkas);
    }
  } else if (nilai && typeof nilai === "object") for (const v of Object.values(nilai)) kumpulkan(v, berkas, peta);
  return peta;
}
export const nomorMinggu = (d) => Math.floor((d.getTime() / 86400000 + 3) / 7); // ganti tiap Senin
// Map(host -> URL giliran minggu ini). Host kecil diperiksa tiap minggu; host besar bergilir per porsi.
export function bagi(urls, minggu, perHost = PER_HOST) {
  const host = new Map();
  for (const u of [...urls].sort()) { const h = new URL(u).host; if (!host.has(h)) host.set(h, []); host.get(h).push(u); }
  for (const [h, d] of host) { const porsi = Math.ceil(d.length / perHost); host.set(h, d.filter((_, i) => i % porsi === minggu % porsi)); }
  return host;
}
export const tunggu = (kini, terakhir, jeda = JEDA) => Math.max(0, terakhir + jeda - kini);

// Satu host, berurutan. ambil(url) -> {status, teks()}; jam dan tidur disuntikkan agar teruji tanpa jaringan.
export async function periksaHost(urls, { ambil, tidur, kini = Date.now, sampai = Infinity }) {
  const hasil = [];
  let terakhir = -Infinity, henti = null;
  const minta = async (u) => { const t = tunggu(kini(), terakhir); if (t) await tidur(t); terakhir = kini(); return ambil(u); };
  let robots = "";
  try {
    const r = await minta(new URL("/robots.txt", urls[0]).href);
    if (r.status === 403 || r.status === 429) henti = r.status;
    else if (r.status === 200) robots = await r.teks();
  } catch { /* robots tak terbaca: URL-nya sendiri yang akan melapor */ }
  for (const url of urls) {
    if (henti) { hasil.push({ url, hasil: "dilewati", status: henti }); continue; }
    if (kini() > sampai) { hasil.push({ url, hasil: "waktu_habis" }); continue; }
    if (!bolehRobots(robots, new URL(url).pathname)) { hasil.push({ url, hasil: "robots" }); continue; }
    try {
      const { status, tujuan } = await minta(url);
      if (status >= 300 && status < 400) { hasil.push({ url, status, hasil: "dialihkan", tujuan }); continue; } // tidak diikuti: host tujuan belum dicek robots/jedanya
      if (status === 403 || status === 429) henti = status;
      hasil.push({ url, status, hasil: henti ? "ditolak" : status < 400 ? "hidup" : "mati" });
    } catch (e) { hasil.push({ url, hasil: "gagal", sebab: String(e.cause?.code || e.name) }); }
  }
  return hasil;
}

export async function ambilNyata(url) {
  const robots = url.endsWith("/robots.txt"); // hanya robots.txt yang boleh mengikuti pengalihan
  const r = await fetch(url, { headers: { "user-agent": UA }, redirect: robots ? "follow" : "manual", signal: AbortSignal.timeout(20000) });
  if (!robots) await r.body?.cancel();
  return { status: r.status, tujuan: r.headers?.get("location") ?? undefined, teks: () => r.text() };
}

async function main() {
  const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
  const data = fileURLToPath(new URL("../../public/data/", import.meta.url));
  const semua = new Map();
  for (const f of readdirSync(data, { recursive: true }).filter((x) => x.endsWith(".json")).sort()) kumpulkan(JSON.parse(readFileSync(data + f, "utf8")), f, semua);
  const minggu = Number(arg("--minggu") ?? nomorMinggu(new Date()));
  const antre = [...bagi(semua.keys(), minggu).values()].sort((a, b) => b.length - a.length);
  const total = antre.reduce((n, d) => n + d.length, 0), sampai = Date.now() + 45 * 60000;
  console.log(`minggu ${minggu}: ${total} dari ${semua.size} URL, ${antre.length} host`);
  const hasil = [];
  const tidur = (ms) => new Promise((r) => setTimeout(r, ms));
  await Promise.all(Array.from({ length: 16 }, async () => {
    for (let d; (d = antre.shift());) for (const h of await periksaHost(d, { ambil: ambilNyata, tidur, sampai })) hasil.push({ ...h, berkas: semua.get(h.url) });
  }));
  const ringkas = {};
  for (const h of hasil) ringkas[h.hasil] = (ringkas[h.hasil] || 0) + 1;
  writeFileSync(arg("--keluar") || "tautan-luar.json", JSON.stringify({ minggu, total_url: semua.size, diperiksa: total, ringkas, masalah: hasil.filter((h) => h.hasil !== "hidup") }, null, 1));
  console.log(JSON.stringify(ringkas));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
