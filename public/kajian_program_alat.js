/* Alat bersama /kajian-program, /kalkulator-dampak, dan /penerapan: teks dwibahasa, angka, uang, rujukan sumber, dan grafik beserta tabel datanya.
   Grafik selalu lewat mesin bersama (inti/analisis_grafik.js); tiap grafik membawa tooltip (inti/tip_grafik.js) dan tabel data yang dilipat. */
import { t, angka, bahasaData } from "/i18n.js";
import { esc, ikon, debounce } from "/inti/umum.js";
import { sumberHtml } from "/inti/komponen.js";
import { buktiAtau } from "/inti/bukti.js";
import { grafikHtml, tabelData } from "/inti/analisis_grafik.js";
import { KURS_USD_IDR } from "/inti/kurs.js";
import "/inti/tip_grafik.js";

/** Teks data {id, en}; bahasa Mandarin memakai cabang Inggris. */
export const L = (o) => (o == null ? "" : typeof o === "object" ? o[bahasaData()] ?? o.id ?? "" : String(o));
export const ada = (v) => v !== null && v !== undefined && v !== "" && Number.isFinite(+v);
/** Angka dengan empat angka penting, tanpa nol ekor; kosong ditulis "belum tersedia", tidak pernah 0. */
export function nf(v, d) {
  if (!ada(v)) return t("kjp.belum");
  const n = +(+v).toPrecision(Math.abs(v) >= 1000 ? 12 : 4);
  return angka(n, { desimal: d ?? (Math.abs(n) >= 1000 ? 0 : Math.min(3, (String(n).split(".")[1] || "").length)) });
}
const SKALA = [[1e12, "triliun"], [1e9, "miliar"], [1e6, "juta"], [1e3, "ribu"]];
/** Angka besar dengan kata skala (1 miliar, 11,75 juta) supaya muat di ubin. */
export function besar(v) {
  if (!ada(v)) return t("kjp.belum");
  const s = SKALA.slice(0, 3).find(([n]) => Math.abs(v) >= n);
  return s ? `${nf(v / s[0])} ${t("kjp.skala." + s[1])}` : nf(v);
}
export const persen = (v, d = 1) => (ada(v) ? `${angka(v * 100, { desimal: d })}%` : t("kjp.belum"));
/** Uang dari nilai USD, tampil dalam USD atau rupiah (kurs inti/kurs.js). */
export function uang(usd, mata = "usd") {
  if (!ada(usd)) return t("kjp.belum");
  const v = mata === "idr" ? usd * KURS_USD_IDR : +usd, a = Math.abs(v), s = SKALA.find(([n]) => a >= n);
  return `${v < 0 ? "-" : ""}${mata === "idr" ? "Rp" : "USD"} ${s ? `${angka(a / s[0], { desimal: a / s[0] < 100 ? 1 : 0 })} ${t("kjp.skala." + s[1])}` : angka(a, { desimal: a === 0 || a >= 100 ? 0 : a < 0.1 ? 3 : 2 })}`;
}
const aman = (u) => (/^https:\/\//.test(u || "") ? u : "");
const satuSumberHtml = (s) => `<a href="${esc(aman(s.url))}" target="_blank" rel="noopener noreferrer">${esc(s.judul)}</a>, ${esc(s.penerbit || "")}${s.tahun ? ", " + esc(s.tahun) : ""}`;
/** Ikon sumber yang membuka daftar rujukan; ids = kunci di peta sumber berkas data. */
export function rujukHtml(ids, sumber) {
  const a = [].concat(ids ?? []).map((k) => sumber?.[k]).filter(Boolean);
  return a.length ? sumberHtml(a.map((x, i) => satuSumberHtml(x, i)).join("; ")) : "";
}
export const daftarSumberHtml = (sumber) => `<ol class="kjp-sumber">${Object.values(sumber || {}).map((s) => `<li>${satuSumberHtml(s)}</li>`).join("")}</ol>`;
const PIL_BUKTI = { asumsi: "warn", hitungan: "warn" };
/** Tingkat bukti: resmi, kajian, dan media memakai label bersama; asumsi dan hitungan memakai pil sendiri. */
export const buktiPilHtml = (k) => buktiAtau(k, `<span class="jm-pil jm-pil-${PIL_BUKTI[k] || "mati"}">${esc(t("kjp.bukti." + (PIL_BUKTI[k] ? k : "lain")))}</span>`, { tag: "span", fokus: true });

export const tabelHtml = (kepala, baris, label = t("kjp.tabel_data")) => `<div class="jm-gulir" tabindex="0" role="region" aria-label="${esc(label)}"><table class="jm-tabel"><thead><tr>${kepala.map((k) => `<th scope="col">${esc(k)}</th>`).join("")}</tr></thead><tbody>${baris.map((r) => `<tr>${r.map((c, i) => `<td${typeof c === "number" ? ' class="jm-num"' : ""} data-label="${esc(kepala[i])}">${esc(typeof c === "number" ? nf(c) : c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;

/** Gambar grafik ke el beserta tabel datanya; digambar ulang saat lebar wadah berubah. o = { judul, satuan, d, ringkas }. */
export async function lukis(el, bentuk, h, o = {}) {
  if (!el) return;
  const satuan = o.satuan || "", [kepala, ...baris] = tabelData(bentuk, h, satuan);
  el.innerHTML = `<div class="an-grafik"></div>${satuan ? `<p class="jm-bantu kjp-satuan">${esc(t("kjp.satuan", { satuan }))}</p>` : ""}<details class="an-cara kjp-data"><summary>${ikon("tabel", 16)}${esc(t("kjp.tabel_data"))}</summary>${tabelHtml(kepala, baris, o.judul)}</details>`;
  const wadah = el.firstElementChild;
  let lebar = 0;
  const gambar = async () => { lebar = wadah.clientWidth || 600; wadah.innerHTML = await grafikHtml(bentuk, h, { lebar, judul: o.judul || "", d: o.d ?? 0, satuan, ringkas: !!o.ringkas }); };
  await gambar();
  new ResizeObserver(debounce(() => { if (wadah.isConnected && wadah.clientWidth && Math.abs(wadah.clientWidth - lebar) > 8) gambar(); }, 150)).observe(wadah);
}
/** Bola Harvey 0 sampai 4 sebagai teks berlabel, untuk dipakai di luar tabel. */
export const bolaHtml = (v, label) => { const a = Math.PI * 2 * (v / 4), x = 10 + 9 * Math.sin(a), y = 10 - 9 * Math.cos(a); return `<svg class="an-bola" viewBox="0 0 20 20" width="20" height="20" role="img" aria-label="${esc(label)}"><title>${esc(label)}</title><circle cx="10" cy="10" r="9" class="an-bola-l"/>${v >= 4 ? '<circle cx="10" cy="10" r="9" class="an-s0"/>' : v > 0 ? `<path class="an-s0" d="M10 10V1A9 9 0 ${v > 2 ? "1" : "0"} 1 ${Number(x.toFixed(1))} ${Number(y.toFixed(1))}Z"/>` : ""}</svg>`; };
