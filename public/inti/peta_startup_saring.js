/* Saringan dan hitungan peta startup (murni, tanpa DOM): dipakai /sektor, scripts/pipa/peta_startup.mjs, dan uji. */
export const SEKTOR = ["surya", "angin", "hidro", "panas_bumi", "bioenergi", "sampah", "penyimpanan", "kendaraan_listrik", "efisiensi", "hidrogen", "karbon", "data"];
export const TAHAP = ["bahan", "alat", "pengembang", "epc", "om", "pembiayaan", "penjualan", "akhir_pakai"];
export const BAWAAN = { semua: false, sk: "", th: "", pv: "", kota: "", q: "", mode: "kantor", lihat: "rantai" };

const polos = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
/* provinsi sebuah perusahaan menurut saklar: kantor pusat (paling banyak satu) atau wilayah kerja tercatat (boleh banyak) */
export const provDari = (r, mode) => (mode === "kerja" ? r.wk : r.pv ? [r.pv] : []);

export function saring(baris, f) {
  const q = polos(f.q).trim();
  return baris.filter((r) => (f.semua || r.st) && (!f.sk || r.sk.includes(f.sk)) && (!f.th || r.th.includes(f.th))
    && (!f.pv || provDari(r, f.mode).includes(f.pv)) && (!f.kota || r.ko === f.kota) && (!q || polos(r.n).includes(q)));
}

/** Matriks sektor x tahap; saringan sektor/tahap menyempitkan baris/kolomnya. */
export function matriks(baris, f) {
  const sektor = f.sk ? [f.sk] : SEKTOR, tahap = f.th ? [f.th] : TAHAP;
  return { sektor, tahap, sel: sektor.map((s) => tahap.map((t) => baris.filter((r) => r.sk.includes(s) && r.th.includes(t)))) };
}

/** Per provinsi dan per kota; tanpa = perusahaan yang provinsinya tidak tercatat menurut saklar, tanpaKota = provinsi ada tetapi tanpa titik kota. */
export function petaHitung(baris, mode) {
  const prov = new Map(), kota = new Map(), tanpa = [], tanpaKota = [];
  for (const r of baris) {
    const p = provDari(r, mode);
    if (!p.length) tanpa.push(r);
    for (const k of p) (prov.get(k) || prov.set(k, []).get(k)).push(r);
    if (mode === "kantor") {
      if (r.ll) (kota.get(r.ko) || kota.set(r.ko, { ll: r.ll, baris: [] }).get(r.ko)).baris.push(r);
      else if (p.length) tanpaKota.push(r); // tanpa provinsi sudah terhitung di "tanpa"
    }
  }
  return { prov, kota, tanpa, tanpaKota };
}

/** Ringkasan: jumlah unik, sektor teramai, tahap paling kosong (paling sedikit perusahaan). Seri: urutan daftar. */
export function ringkas(baris) {
  const hit = (daftar, kunci) => daftar.map((k) => [k, baris.filter((r) => r[kunci].includes(k)).length]);
  const sek = hit(SEKTOR, "sk").reduce((a, b) => (b[1] > a[1] ? b : a)), thp = hit(TAHAP, "th").reduce((a, b) => (b[1] < a[1] ? b : a));
  return { n: baris.length, sektor: baris.length ? sek : null, tahap: baris.length ? thp : null };
}

const KUNCI_URL = { semua: "semua", sk: "sektor", th: "tahap", pv: "prov", kota: "kota", q: "cari", mode: "kantor", lihat: "lihat" };
export function dariUrl(cari) {
  const p = new URLSearchParams(cari), f = { ...BAWAAN };
  for (const [k, u] of Object.entries(KUNCI_URL)) { const v = p.get(u); if (v !== null) f[k] = v; }
  f.semua = f.semua === "1" || f.semua === true;
  if (!SEKTOR.includes(f.sk)) f.sk = "";
  if (!TAHAP.includes(f.th)) f.th = "";
  if (!/^\d\d$/.test(f.pv)) f.pv = "";
  if (f.mode !== "kerja") f.mode = "kantor";
  if (f.lihat !== "peta") f.lihat = "rantai";
  return f;
}
/** Tulis saringan ke URL yang ada tanpa membuang parameter lain. */
export function keUrl(f, cari = "") {
  const p = new URLSearchParams(cari);
  for (const [k, u] of Object.entries(KUNCI_URL)) {
    const v = k === "semua" ? (f.semua ? "1" : "") : f[k] === BAWAAN[k] ? "" : f[k];
    if (v) p.set(u, v); else p.delete(u);
  }
  return p.size ? "?" + p : "";
}
