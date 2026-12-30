// kabar_langsung.js: Worker mengambil sendiri berita energi, siaran pers kementerian, peraturan baru, dan kurs, tiap jam (docs/perencanaan/PENYEDERHANAAN.md S-14).
// Hasilnya disimpan di R2 dan digabung saat disajikan (src/isian_saji.js); berkas public/data tidak pernah ditulis. Tidak bergantung pada GitHub.
// Yang disimpan hanya judul, tautan, media, dan tanggal, bukan isi artikel. robots.txt dihormati; 403 dan 429 berarti berhenti sehari. Sumber yang gagal tidak menghapus isi lama.
// Paket gratis memberi 10 ms CPU per jalan, jadi tiap jam hanya PER_JALAN sumber yang paling lama tidak dicek.
import { bukanAntara, kepakaranDari, norm, RELEVAN, relevan, robotsBolehkan, urai, uraiMeti, uraiResmi, urlKanon } from "./panen_murni.js";
import { beritaRelevan } from "../public/inti/berita_saring.js";
import { json, perlu, PRIVAT } from "./util.js";

const KUNCI = "langsung/kabar.json", JAM = 3600e3, HARI = 24 * JAM;
export const PER_JALAN = 2, MAKS_BERITA = 300, MAKS_RESMI = 200, MAKS_METI = 30;
const UA = "METI-Network-research/0.1 (+https://direktori.metiires.or.id)";
const rss = (k, nama, url, domain) => ({ k, nama, url, domain, jenis: "berita", tiap: 3 });
const GATRIK = "https://gatrik.esdm.go.id/gatrik/gatrik-api/api/";
/* aturan = 1: daftar peraturan, ditampilkan sebagai "belum masuk basis" sampai orang memindahkannya. saring = 1: sumbernya memuat semua bidang, jadi hanya yang menyebut energi. */
export const SUMBER = [
  rss("dunia-energi", "Dunia Energi", "https://www.dunia-energi.com/feed/", "dunia-energi.com"), rss("ruang-energi", "Ruang Energi", "https://ruangenergi.com/feed/", "ruangenergi.com"),
  rss("katadata", "Katadata", "https://katadata.co.id/rss", "katadata.co.id"), rss("cnbc", "CNBC Indonesia", "https://www.cnbcindonesia.com/rss", "cnbcindonesia.com"),
  rss("cnn", "CNN Indonesia", "https://www.cnnindonesia.com/ekonomi/rss", "cnnindonesia.com"), rss("detik", "Detik Finance", "https://finance.detik.com/rss", "detik.com"), rss("republika", "Republika", "https://www.republika.co.id/rss/ekonomi", "republika.co.id"),
  { k: "meti", nama: "Situs METI", url: "https://api.metiires.or.id/api/news", domain: "metiires.or.id", jenis: "meti", tiap: 6 },
  { k: "ebtke", nama: "Ditjen EBTKE", url: "https://ebtke.esdm.go.id/api/api/artikel?draw=1&start=0&length=12", domain: "esdm.go.id", jenis: "resmi", urai: "ebtke", tiap: 8 },
  { k: "gatrik", nama: "Ditjen Ketenagalistrikan", url: GATRIK + "siaran-pers?draw=1&start=0&length=8", domain: "esdm.go.id", jenis: "resmi", urai: "gatrik_siaran", tiap: 12 },
  { k: "jdih-esdm", nama: "JDIH Kementerian ESDM", url: "https://jdih.esdm.go.id/dokumen/peraturan", domain: "esdm.go.id", jenis: "resmi", urai: "jdih_esdm", aturan: 1, tiap: 12 },
  { k: "permen", nama: "peraturan.go.id, peraturan menteri", url: "https://peraturan.go.id/permen", domain: "peraturan.go.id", jenis: "resmi", urai: "peraturan_go_id", aturan: 1, saring: 1, tiap: 24 },
  { k: "perpres", nama: "peraturan.go.id, peraturan presiden", url: "https://peraturan.go.id/perpres", domain: "peraturan.go.id", jenis: "resmi", urai: "peraturan_go_id", aturan: 1, saring: 1, tiap: 24 },
  { k: "kurs", nama: "Bank Sentral Eropa lewat Frankfurter", url: "https://api.frankfurter.dev/v1/latest?base=USD&symbols=IDR", domain: "frankfurter.dev", jenis: "kurs", tiap: 12 },
];

const kosong = () => ({ v: 1, diperbarui: null, versi_berita: null, versi_meti: null, sumber: {}, robots: {}, berita: [], resmi: [], meti: [], kurs: null });
const diDomain = (url, domain) => { try { const u = new URL(url); return u.protocol === "https:" && (u.hostname === domain || u.hostname.endsWith("." + domain)); } catch { return false; } };
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
/** Sama dengan id berita pemanen (scripts/panen/berita.mjs), jadi berita yang kelak masuk arsip memakai alamat yang sama. */
const idBerita = async (judul) => hex(await crypto.subtle.digest("SHA-1", new TextEncoder().encode(norm(judul)))).slice(0, 10);

async function barisBerita(teks, s, kini) {
  const hari = new Date(kini).toISOString().slice(0, 10), out = [];
  for (const a of urai(teks, { media: s.nama })) {
    const t = Date.parse(a.terbit), x = { ...a, bahasa: "id" };
    if (!diDomain(a.url, s.domain) || t > kini + HARI || t < kini - 60 * HARI || !bukanAntara(x) || !relevan(x) || !beritaRelevan(x)) continue;
    const kepakaran = kepakaranDari(a.judul);
    out.push({ id: await idBerita(a.judul), judul: a.judul.slice(0, 300), url: a.url, media: s.nama, terbit: a.terbit, bahasa: "id", ...(kepakaran.length ? { kepakaran } : {}), sumber_panen: "rss-langsung", tanggal_ambil: hari });
  }
  return out;
}
const barisResmi = (teks, s, kini) => uraiResmi[s.urai](teks).filter((x) => x.judul && diDomain(x.url, s.domain) && (!s.saring || RELEVAN.test(x.judul)))
  .map(({ id, judul, tanggal, url, jenis, nomor, tahun, nilai }) => ({ id, sumber: s.k, judul: judul.slice(0, 400), tanggal: tanggal ?? null, url, ...(nilai ? { nilai } : {}), ...(s.aturan ? { aturan: 1, jenis: jenis ?? null, nomor: nomor ?? null, tahun: tahun ?? null } : {}), masuk: new Date(kini).toISOString() }));

/** Tambah baris yang belum ada di depan; yang lama tidak diubah. Mengembalikan daftar yang sama bila tidak ada yang baru. */
export function tambahBaru(lama, baru, maks, urut) {
  const ada = new Set(lama.flatMap((b) => [b.id, urlKanon(b.url)])), pilih = [];
  for (const b of baru) { const u = urlKanon(b.url); if (ada.has(b.id) || ada.has(u)) continue; ada.add(b.id); ada.add(u); pilih.push(b); }
  if (!pilih.length) return lama;
  return [...pilih, ...lama].sort((a, b) => (urut(a) < urut(b) ? 1 : urut(a) > urut(b) ? -1 : 0)).slice(0, maks);
}

const minta = (ambil, url, header = {}) => ambil(url, { headers: { "user-agent": UA, accept: "application/rss+xml, application/json, text/html;q=0.8, */*;q=0.5", ...header }, redirect: "follow", signal: AbortSignal.timeout(12_000) });
async function robots(st, s, kini, ambil) {
  const u = new URL(s.url), lama = st.robots[u.origin];
  if (lama && kini - lama.cek < HARI && s.k in lama.boleh) return lama.boleh[s.k];
  const r = await minta(ambil, u.origin + "/robots.txt");
  if (r.status >= 500) throw new Error("robots " + r.status);
  const t = r.ok ? (await r.text()).slice(0, 60_000) : "", aturan = /<html/i.test(t) ? "" : t;   // 404 atau halaman HTML: situs tidak punya robots.txt
  st.robots[u.origin] = { cek: kini, boleh: Object.fromEntries(SUMBER.filter((x) => new URL(x.url).origin === u.origin).map((x) => { const p = new URL(x.url); return [x.k, robotsBolehkan(aturan, p.pathname + p.search)]; })) };
  return st.robots[u.origin].boleh[s.k];
}

async function satu(st, s, kini, ambil) {
  const c = (st.sumber[s.k] ??= {});
  c.cek = kini;
  try {
    if (!(await robots(st, s, kini, ambil))) { c.status = "robots"; c.tunda = kini + HARI; return; }
    const r = await minta(ambil, s.url, c.etag ? { "if-none-match": c.etag } : {});
    if (r.status === 304) { c.status = "ok"; c.ok = kini; return; }
    if (!r.ok) { c.status = "http " + r.status; if (r.status === 403 || r.status === 429) c.tunda = kini + HARI; return; }
    if (Number(r.headers.get("content-length")) > 3e6) { c.status = "terlalu besar"; return; }
    const teks = await r.text();
    if (s.jenis === "kurs") {
      const d = JSON.parse(teks), n = Number(d?.rates?.IDR);
      if (!(n > 5000 && n < 50_000) || !/^\d{4}-\d{2}-\d{2}$/.test(d.date)) throw new Error("kurs di luar kewajaran");
      st.kurs = { usd_idr: Math.round(n), tanggal: d.date }; c.n = 1;
    } else if (s.jenis === "meti") {
      const b = uraiMeti(teks).filter((x) => diDomain(x.url_sumber, s.domain)).slice(0, MAKS_METI);
      if (!b.length) { c.status = "kosong"; return; }
      if (JSON.stringify(b) !== JSON.stringify(st.meti)) { st.meti = b; st.versi_meti = new Date(kini).toISOString(); }   // suntingan di situs METI ikut terbaca
      c.n = b.length;
    } else if (s.jenis === "berita") {
      const semua = urai(teks, { media: s.nama }).length;
      if (!semua) { c.status = "kosong"; return; }   // bentuk umpan berubah atau halaman pemeliharaan: isi lama tidak disentuh
      const b = await barisBerita(teks, s, kini), baru = tambahBaru(st.berita, b, MAKS_BERITA, (x) => x.terbit);
      if (baru !== st.berita) { st.berita = baru; st.versi_berita = new Date(kini).toISOString(); }
      c.n = b.length;
    } else {
      if (!uraiResmi[s.urai](teks).length) { c.status = "kosong"; return; }
      const b = barisResmi(teks, s, kini); st.resmi = tambahBaru(st.resmi, b, MAKS_RESMI, (x) => x.tanggal || x.masuk.slice(0, 10)); c.n = b.length;
    }
    const etag = r.headers.get("etag"); if (etag) c.etag = etag; else delete c.etag;
    c.status = "ok"; c.ok = kini; delete c.tunda; st.diperbarui = new Date(kini).toISOString();
  } catch (e) { c.status = "gagal: " + String(e?.message || e).slice(0, 80); }
}

/** Sumber yang sudah waktunya, yang paling lama tidak dicek lebih dulu. */
export const giliran = (st, kini, n = PER_JALAN) => SUMBER.filter((s) => { const c = st.sumber[s.k]; return !c || ((c.tunda ?? 0) <= kini && kini - (c.cek ?? 0) >= s.tiap * JAM - 5 * 60e3); })
  .sort((a, b) => (st.sumber[a.k]?.cek ?? 0) - (st.sumber[b.k]?.cek ?? 0)).slice(0, n);

async function bacaR2(env) {
  const o = await env.BERKAS.get(KUNCI);
  if (!o) return kosong();
  try { const d = await o.json(); return d?.v === 1 ? { ...kosong(), ...d } : kosong(); } catch { return kosong(); }
}
/** Dipanggil jadwal tiap jam. ambil dan kini bisa diganti uji. */
export async function jalankanKabar(env, { kini = Date.now(), ambil = fetch, n = PER_JALAN } = {}) {
  if (!env.BERKAS) return { dicek: [] };
  const st = await bacaR2(env), pilih = giliran(st, kini, n);
  st.mulai ??= kini;
  for (const s of pilih) await satu(st, s, kini, ambil);
  if (pilih.length) { await env.BERKAS.put(KUNCI, JSON.stringify(st), { httpMetadata: { contentType: "application/json" } }); ingatan.delete(env.BERKAS); }
  /* gagal = tercatat merah di tugas terjadwal, lalu terbaca /api/status dan alarm harian (.github/workflows/pantau.yml) */
  const terakhir = Math.max(st.mulai, ...SUMBER.filter((s) => s.jenis === "berita").map((s) => st.sumber[s.k]?.ok ?? 0));
  if (kini - terakhir > 3 * HARI) throw new Error("tidak ada sumber berita yang menjawab lebih dari 3 hari");
  return { dicek: pilih.map((s) => `${s.k}: ${st.sumber[s.k].status}`), berita: st.berita.length, resmi: st.resmi.length };
}

const ingatan = new WeakMap(); // kunci BERKAS (satu per isolat) -> { sampai, janji }
export function bacaKabar(env) {
  if (!env.BERKAS) return Promise.resolve(null);
  let m = ingatan.get(env.BERKAS);
  if (!m || m.sampai < Date.now()) { m = { sampai: Date.now() + 60_000, janji: bacaR2(env).catch(() => null) }; ingatan.set(env.BERKAS, m); }
  return m.janji;
}
/** Berita langsung yang belum ada di arsip ditaruh di depan; dibangun_pada mengikuti pengambilan terakhir supaya umur data jujur. */
export function gabungBerita(data, kabar) {
  if (!kabar?.berita?.length || !Array.isArray(data?.baris)) return data;
  const baris = tambahBaru(data.baris, kabar.berita, Infinity, (b) => String(b.terbit));
  const hari = (kabar.diperbarui || "").slice(0, 10);
  return { ...data, dibangun_pada: hari > (data.dibangun_pada || "") ? hari : data.dibangun_pada, diperbarui: kabar.diperbarui, jumlah: baris.length, baris };
}

/** Artikel dari situs METI yang belum ada di berkas (id = slug judul, sama dengan scripts/pipa/siaran_pers.mjs). */
export function gabungSiaran(data, kabar) {
  if (!kabar?.meti?.length || !Array.isArray(data?.baris)) return data;
  const ada = new Set(data.baris.flatMap((b) => [b.id, urlKanon(b.url_sumber || "")])), baru = kabar.meti.filter((b) => !ada.has(b.id) && !ada.has(urlKanon(b.url_sumber)));
  return baru.length ? { ...data, dibangun_pada: kabar.versi_meti.slice(0, 10), jumlah: data.baris.length + baru.length, baris: [...baru, ...data.baris].sort((a, b) => String(b.tanggal).localeCompare(String(a.tanggal))) } : data;
}
/** Berkas /data yang ditambah hasil pengambilan langsung saat disajikan (src/isian_saji.js). */
export const LANGSUNG = { berita: ["versi_berita", gabungBerita], siaran_pers: ["versi_meti", gabungSiaran] };

export const rute = {
  "GET /api/kabar-langsung": async (req, env, ctx, p) => {
    const akun = perlu(p), k = (await bacaKabar(env)) ?? kosong(), pengelola = ["pengurus", "admin", "super"].includes(akun.peran);
    return json({ diperbarui: k.diperbarui, kurs: k.kurs, berita: k.berita.length, resmi: k.resmi.slice(0, 80), nama: Object.fromEntries(SUMBER.map((s) => [s.k, s.nama])),
      ...(pengelola && { sumber: SUMBER.map((s) => { const c = k.sumber[s.k] ?? {}; return { k: s.k, nama: s.nama, jenis: s.jenis, tiap: s.tiap, status: c.status ?? null, cek: c.cek ?? null, ok: c.ok ?? null, n: c.n ?? null }; }) }) }, 200, PRIVAT);
  },
};
