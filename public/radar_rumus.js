/* Rumus murni radar kabupaten dan dedieselisasi (tanpa DOM): dipakai pipa (scripts/pipa/*.mjs), halaman /radar, dan uji.
   Semua bobot dan asumsi di sini adalah HIPOTESIS terbuka, bukan prakiraan pasar. */
import { KURS_USD_IDR } from "./inti/kurs.js";
import { kwpPanel } from "./inti/alat_rumus.js";
import { tautanHitung } from "./cek_lokasi_hitung.js";

export const TEK = ["surya", "bayu", "hidro", "panas-bumi", "bioenergi"];
export const BOBOT_SEMUA = { pvout: 0.2, celah: 0.2, bpp: 0.2, harga: 0.1, akses: 0.1, pasar: 0.1, amdal: 0.05, perda: 0.05 };
export const BOBOT_TEK = { sumber: 0.4, bpp: 0.2, harga: 0.1, akses: 0.1, pasar: 0.1, amdal: 0.05, perda: 0.05 };
export const MIN_KOMPONEN = 3;
export const MIN_SEMUA = 5; /* semua teknologi: delapan komponen, minimal lima agar skor tak melambung dari data yang tinggal separuh */
export const MIN_TEK = 4;

/** Normalisasi min-maks 0..1 dari daftar angka (null dilewati). Semua sama: 0.5. */
export function minmaks(nilai) {
  const v = nilai.filter((x) => Number.isFinite(x)), lo = Math.min(...v), hi = Math.max(...v);
  return nilai.map((x) => (!Number.isFinite(x) ? null : hi === lo ? 0.5 : (x - lo) / (hi - lo)));
}

/** pn = norma provinsi {pvout, bpp, harga, akses, celah:{semua, surya, ...}}; kn = norma kabupaten {pvout, angin, pasar, amdal, perda} atau null. PVOUT kabupaten menggantikan PVOUT provinsi bila ada; sumber surya memakai PVOUT, sumber bayu memakai angin, masing-masing dirata-rata dengan celah potensi. Hasil: {id: 0..1 | null}. */
export function komponen(tek, pn, kn) {
  const k = kn || {};
  const pv = k.pvout ?? pn.pvout ?? null;
  const dasar = { bpp: pn.bpp ?? null, harga: pn.harga ?? null, akses: pn.akses ?? null, pasar: k.pasar ?? null, amdal: k.amdal ?? null, perda: k.perda ?? null };
  if (tek === "semua") return { pvout: pv, celah: pn.celah?.semua ?? null, ...dasar };
  const c = pn.celah?.[tek] ?? null;
  const alam = tek === "surya" ? pv : tek === "bayu" ? (k.angin ?? null) : null;
  const ada = [alam, c].filter((x) => x !== null);
  const sumber = ada.length ? ada.reduce((a, b) => a + b, 0) / ada.length : null;
  return { sumber, ...dasar };
}

/** Pasang radar_titik.json (hanya tab Radar) ke baris radar_kabupaten.json. */
export function gabungTitik(d, T) {
  return { ...d, baris: d.baris.map((b) => { const [lt, bj, angin, na] = T.titik[b.kode] || []; return { ...b, titik: lt == null ? null : [lt, bj], angin: angin ?? null, kab_norma: na == null ? b.kab_norma : { ...b.kab_norma, angin: na } }; }) };
}
/** Nilai mentah di balik tiap komponen, untuk rincian: {id: {kab: bool, v: [[format, nilai]]}}. pm = mentah provinsi. Komponen berskor selalu punya isi. */
export function buktiKomponen(tek, pm, b) {
  const isi = (fmt, x) => (x === null || x === undefined ? [] : [[fmt, x]]);
  const pv = b.pvout ?? pm.pvout, alam = tek === "surya" ? isi("pvout", pv) : tek === "bayu" ? isi("angin", b.angin) : [];
  const prov = (id) => ({ kab: false, v: isi(id, pm[id]) }), kab = (id, x) => ({ kab: true, v: isi(id, x) });
  return {
    pvout: { kab: b.pvout != null, v: isi("pvout", pv) },
    celah: { kab: false, v: isi("celah", pm.celah?.semua) },
    sumber: { kab: alam.length > 0 && (tek !== "surya" || b.pvout != null), v: [...alam, ...isi("celah", pm.celah?.[tek])] },
    bpp: prov("bpp"), harga: prov("harga"), akses: prov("akses"),
    pasar: kab("pasar", b.kab?.proyek_mw), amdal: kab("amdal", b.kab?.amdal_n), perda: kab("perda", b.kab?.perda_n),
  };
}

/** Skor 0..100: komponen tanpa data dikeluarkan dan bobot dihitung ulang (pola indeks kesiapan). Kurang dari min komponen: null. */
export function skor(komp, bobot, min = MIN_KOMPONEN) {
  const ada = Object.keys(bobot).filter((id) => Number.isFinite(komp[id]));
  if (ada.length < min) return { skor: null, bobot: {} };
  const total = ada.reduce((s, id) => s + bobot[id], 0), eff = {};
  let nilai = 0;
  for (const id of ada) { eff[id] = bobot[id] / total; nilai += komp[id] * eff[id]; }
  return { skor: Math.round(nilai * 1000) / 10, bobot: eff };
}
export const skorTek = (tek, pn, kn) => skor(komponen(tek, pn, kn), tek === "semua" ? BOBOT_SEMUA : BOBOT_TEK, tek === "semua" ? MIN_SEMUA : MIN_TEK);

/* ---------- dedieselisasi (HIPOTESIS terbuka) ---------- */
export const ASUMSI = {
  sfc_l_kwh: 0.28, // konsumsi spesifik PLTD, kisaran 0,25 sampai 0,32 liter per kWh
  kurs: KURS_USD_IDR, // Rp per USD
  efisiensi_sistem: 0.88, // rugi baterai dan pengendali saja (Hipotesis); rugi inverter, kabel, dan debu sudah ada di PVOUT
  biaya_sen_usd_kwh: { rendah: 14, dasar: 18, tinggi: 24 }, // biaya PLTS + baterai di pulau terisolasi
  pangsa: [0.25, 0.5, 0.75],
};
/** pltdGwh: produksi PLTD tahunan (GWh); s: pangsa yang diganti 0..1; hargaL: Rp per liter; skenario: kunci biaya_sen_usd_kwh; pvout: kWh per kWp per tahun. */
export function hemat({ pltdGwh, s, hargaL, skenario = "dasar", pvout = null, asumsi = ASUMSI }) {
  const kwh = pltdGwh * 1e6 * s;
  const liter = kwh * asumsi.sfc_l_kwh;
  const bbm = liter * hargaL; // Rp
  const biaya = kwh * (asumsi.biaya_sen_usd_kwh[skenario] / 100) * asumsi.kurs; // Rp
  return { kwh, liter, bbm_miliar: bbm / 1e9, biaya_miliar: biaya / 1e9, bersih_miliar: (bbm - biaya) / 1e9, mwp: pvout ? kwpPanel(kwh / 365, pvout, asumsi.efisiensi_sistem) / 1000 : null };
}

/** Harga solar (Rp/liter) saat nilai solar yang dihemat sama dengan biaya PLTS + baterai: di bawahnya penggantian rugi. */
export const hargaImpas = (skenario = "dasar", asumsi = ASUMSI) => ((asumsi.biaya_sen_usd_kwh[skenario] / 100) * asumsi.kurs) / asumsi.sfc_l_kwh;

/** Tingkat skor tetap (HIPOTESIS): tinggi 55 ke atas, sedang 35 ke atas, selebihnya rendah. */
export const tingkatSkor = (x) => (x === null || x === undefined ? null : x >= 55 ? "t" : x >= 35 ? "s" : "r");
export const tingkatPrioritas = (x) => (x === null || x === undefined ? null : x >= 66 ? "t" : x >= 40 ? "s" : "r");

/** Tautan dari satu kabupaten/kota ke /cek-lokasi (titik pusatnya) dan alat /hitung (provinsi terisi). Skor "semua": PLTS dan PLTB. */
export function tautanKab(b, tek) {
  const q = b.titik ? new URLSearchParams({ lat: b.titik[0], lng: b.titik[1], ...(tek === "semua" || tek === "surya" ? {} : { tek }) }) : null;
  return { periksa: q ? "/cek-lokasi?" + q : null, hitung: (tek === "semua" ? ["surya", "bayu"] : [tek]).map((k) => ({ tek: k, href: tautanHitung({ prov: b.prov, pvout: b.pvout, tek: k })[0].href })) };
}
/** Rancangan desa mandiri dengan provinsi terisi; produksi PLTD provinsi tidak dibawa (bukan kebutuhan satu desa). */
export const tautanDesa = (kode) => `/hitung#desa-mandiri?${new URLSearchParams({ prov: kode })}`;
