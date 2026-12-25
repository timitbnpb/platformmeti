/* /banding?tab=asean#as-banding: banding 2 sampai 4 negara (URL ?banding=ID,VN), Indonesia disorot, tahun dan sumber per sel.
   Data berat (negara_pembanding.json) baru dimuat saat bagian mendekati layar. Teks: /data/teks_asean_banding.json. */
import { nanti, esc, hantuHtml, galatHtml } from "/inti/umum.js";
import { bahasaData } from "/i18n.js";
import { muatTeks, tt, L, num, tgl, tautan, url, seksi, catatan } from "/info_kerangka.js";
import { pilihan, sel, deret, WAJIB, MAKS } from "/asean_banding_hitung.js";

let data = null, kini = [], akar = null;
const namaHtml = (iso) => { const n = data.negara.baris.find((b) => b.iso2 === iso); return esc(bahasaData() === "en" ? n.nama_en : n.nama); };
const benderaHtml = (iso) => `<img class="jm-bd" src="/img/bendera/${esc(iso.toLowerCase())}.svg" width="20" height="15" alt="" loading="lazy" data-galat="hapus">`;
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
const sumberSelHtml = (s) => (s && url(s.url) ? `${tautan(s.url, s.nama || host(s.url))}${s.tanggal ? `, ${esc(tt("diperiksa", { t: tgl(s.tanggal) }))}` : ""}` : "");
const ketSelHtml = (th, s, extra) => [th ? esc(th) : "", extra, sumberSelHtml(s)].filter(Boolean).join(", ");
const kecilHtml = (th, s, extra = "") => `<small>${ketSelHtml(th, s, extra)}</small>`;

const ANGKA = [["ebt", "MW", 0], ["surya", "MW", 0], ["bayu", "MW", 0], ["hidro", "MW", 0], ["panas", "MW", 0], ["pangsaKap", "%", 1], ["bauranEbt", "%", 1], ["batubara", "%", 1], ["investasi", "", 0]];
const DAFTAR = ["target", "skema", "kandungan", "lelang", "pabrik", "dagang"];
const angkaHtml = (c, satuan, d) => (c ? `<b>${esc(num(c.v, d))} ${esc(satuan || tt("usd_juta"))}</b>${c.est ? ` <span class="jm-pil jm-pil-warn">EST</span>` : ""}${kecilHtml(c.th, c.sumber)}` : "-");
const nilaiHtml = (x) => (x.v != null ? `${esc(typeof x.v === "number" ? num(x.v, x.v % 1 ? 2 : 0) : x.v)} ${esc(x.satuan || "")}` : "");
function butirHtml(k, x) {
  if (k === "dagang") return `<li><b>${esc(tt("jenis." + x.jenis))}</b> <span class="jm-pil jm-pil-${x.status === "final" ? "ok" : "warn"}">${esc(tt("st." + (x.status || "lain")))}</span>${kecilHtml(x.th && tgl(x.th), x.sumber)}</li>`;
  const extra = k === "pabrik" ? esc(tt("pabrik." + x.status)) : "";
  return `<li><b>${esc(x.teks)}</b>${x.v != null ? ` <span>${nilaiHtml(x)}</span>` : ""}${kecilHtml(x.th, x.sumber, extra)}</li>`;
}
const daftarHtml = (k, l) => (l.length ? `<ul>${l.map((x) => butirHtml(k, x)).join("")}</ul>` : "-");

function tabelHtml() {
  const S = kini.map((iso) => sel(data, iso)), kelasHtml = (iso) => (iso === WAJIB ? ' class="jm-asb-id"' : "");
  const barisHtml = (k, isiHtml) => `<tr><td data-label="${esc(tt("indikator"))}"><b>${esc(tt("b." + k))}</b></td>${kini.map((iso, i) => `<td${kelasHtml(iso)} data-label="${namaHtml(iso)}">${isiHtml(S[i])}</td>`).join("")}</tr>`;
  return `<div class="jm-gulir"><table class="jm-tabel jm-asb-tabel" data-urut="tidak" aria-label="${esc(tt("judul_tabel"))}"><thead><tr><th>${esc(tt("indikator"))}</th>${kini.map((iso) => `<th${kelasHtml(iso)}>${benderaHtml(iso)} ${namaHtml(iso)}</th>`).join("")}</tr></thead><tbody>${ANGKA.map(([k, u, d]) => barisHtml(k, (s) => angkaHtml(s[k], u, d))).join("")}${DAFTAR.map((k) => barisHtml(k, (s) => daftarHtml(k, s[k]))).join("")}</tbody></table></div>`;
}

const chipHtml = (b) => `<button type="button" class="jm-asb-chip" data-n="${esc(b.iso2)}">${benderaHtml(b.iso2)}<span>${namaHtml(b.iso2)}</span></button>`;
function chrome() {
  for (const b of akar.querySelectorAll("button[data-n]")) {
    const on = kini.includes(b.dataset.n);
    b.setAttribute("aria-pressed", String(on));
    b.disabled = b.dataset.n === WAJIB || (!on && kini.length >= MAKS) || (on && kini.length <= 2);
  }
}
let G = null; // grafik.js, dimuat bersama data
const TEK = [["surya", "surya"], ["bayu_darat", "bayu"], ["air", "hidro"], ["panas_bumi", "panas"]];
const teksNegara = (iso) => { const n = data.negara.baris.find((b) => b.iso2 === iso); return bahasaData() === "en" ? n.nama_en : n.nama; };
const gw = (v) => num(v, v < 1 ? 2 : 1);

/* tren kapasitas terbarukan (garis) dan kapasitas per teknologi (batang), mengikuti negara terpilih; MW sumber ditampilkan dalam GW */
function grafikHtml() {
  const tren = deret(data, kini, "total_ebt"), id = tren.seri.find((s) => s.iso === WAJIB), ada = id.v.map((v, i) => (v == null ? -1 : i)).filter((i) => i >= 0);
  const a = ada[0], z = ada.at(-1), judul = tt("g.tren", { a: gw(id.v[a] / 1000), ta: tren.tahun[a], b: gw(id.v[z] / 1000), tb: tren.tahun[z] });
  const garisHtml = () => G.garis(tren.tahun.map(String), tren.seri.map((s) => ({ nama: teksNegara(s.iso), v: s.v.map((v) => (v == null ? null : v / 1000)), sorot: s.iso === WAJIB })), { d: 1, label: judul });
  const teknologiHtml = () => TEK.map(([k, lbl]) => {
    const d = deret(data, kini, k), rows = d.seri.map((s) => { const i = s.v.findLastIndex((v) => v != null); return i < 0 ? null : { label: teksNegara(s.iso), v: s.v[i] / 1000, th: d.tahun[i], sorot: s.iso === WAJIB }; }).filter(Boolean).sort((x, y) => y.v - x.v);
    if (!rows.length) return "";
    const j = tt("g.tek", { tek: tt("b." + lbl), n: rows[0].label, v: gw(rows[0].v), th: rows[0].th });
    const batangTekHtml = () => G.batang(rows.map((r) => ({ ...r, teks: `${gw(r.v)} GW (${r.th})` })), { label: j });
    return `<div class="arg-t-${esc(k)}"><h3>${esc(j)}</h3>${batangTekHtml()}<p class="jm-bantu">${esc(tt("g.cakupan", { n: rows.length, m: kini.length }))}</p></div>`;
  }).join("");
  const s = data.negara.sumber.find((x) => x.id === "s-irena");
  return `<div class="arg-gr"><div><h3>${esc(judul)}</h3>${garisHtml()}<p class="jm-bantu">${esc(tt("g.satuan"))}</p></div></div><div class="arg-gr">${teknologiHtml()}</div><p class="jm-bantu">${esc(tt("g.sumber"))}: ${sumberSelHtml({ url: s.url, nama: s.penerbit, tanggal: s.tanggal })}</p>`;
}
const isiTabel = () => {
  akar.querySelector("#asb-tabel").replaceChildren(document.createRange().createContextualFragment(tabelHtml()));
  akar.querySelector("#asb-grafik").replaceChildren(document.createRange().createContextualFragment(grafikHtml()));
};

function gambar() {
  akar.replaceChildren(document.createRange().createContextualFragment(seksi({ id: "asb-ex", ik: "asean", topik: tt("topik"), judul: tt("judul", { n: data.negara.baris.length }), turunan: false, sub: tt("sub"),
    isi: `<div class="jm-asb-pilih" role="group" aria-label="${esc(tt("pilih"))}">${data.negara.baris.map((b) => chipHtml(b)).join("")}</div>${catatan(tt("batas"))}<div id="asb-tabel" aria-live="polite"></div><div id="asb-grafik"></div>${catatan(tt("cara"))}${catatan(tt("cara_id"))}<p class="jm-bantu"><a href="/target">${esc(tt("target_id"))}</a></p>` })));
  chrome(); isiTabel();
}

async function muat() {
  akar.innerHTML = hantuHtml(3);
  try {
    const ambil = async (f) => { const r = await fetch(`/data/global/${f}.json`, { credentials: "same-origin" }); if (!r.ok) throw new Error(f); return r.json(); };
    const [negara, lelang, pabrik, dagang] = await Promise.all(["negara_pembanding", "lelang_dunia", "pabrik_dunia", "kebijakan_dagang"].map(ambil).concat(muatTeks("asean_banding")));
    G = await import("/grafik.js");
    data = { negara, lelang, pabrik, dagang };
  } catch { akar.innerHTML = galatHtml("layanan"); return; }
  kini = pilihan(new URLSearchParams(location.search).get("banding"), data.negara.baris.map((b) => b.iso2));
  gambar();
}

export function pasangBanding(el) {
  akar = el;
  akar.addEventListener("click", (e) => {
    if (e.target.closest("[data-aksi=ulang]")) return muat();
    const b = e.target.closest("button[data-n]");
    if (!b || b.disabled) return;
    const iso = b.dataset.n;
    kini = kini.includes(iso) ? kini.filter((k) => k !== iso) : [...kini, iso];
    chrome(); // chrome seketika, tabel menyusul
    const u = new URL(location.href); u.searchParams.set("banding", kini.join(",")); history.replaceState(null, "", u);
    nanti(isiTabel);
  });
  document.addEventListener("jm:bahasa", () => data && gambar());
  if (new URLSearchParams(location.search).has("banding") || !window.IntersectionObserver) return muat();
  const o = new IntersectionObserver((x) => { if (x.some((i) => i.isIntersecting)) { o.disconnect(); muat(); } }, { rootMargin: "600px" });
  o.observe(akar);
}
