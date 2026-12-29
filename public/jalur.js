/* /rantai-global?tab=jalur (P22): peta alur dagang Indonesia per barang, arah, dan tahun. Data olahan /data/jalur_dagang.json
   (scripts/pipa/rantai_dunia.mjs), teks /data/teks_jalur.json. Peta MapLibre; bila gagal dimuat, tabel tetap memuat angkanya. */
import { muatTeks, tt, num, tgl, seksi, tabel, catatan as catatanHtml, sumber as sumberHtml, garisSvg as garisHtml, saatBahasa } from "/info_kerangka.js";
import { D, namaNegara, negaraSel as negaraHtml, namaOrg as orgHtml, urlGet, urlSet } from "/rg3_umum.js";
import { esc, nanti, galatHtml } from "/inti/umum.js";
import { pilihHtml } from "/inti/komponen.js";
import { pasangPilih } from "/inti/pilih.js";
import { muatMapLibre } from "/inti/maplibre.js";

/* barang -> segmen pemasok (global/pemasok_*.json) dan tahap rantai nikel (baterai_ev.json) */
const SEGMEN = { sel: ["sel"], modul: ["modul"], inverter: ["inverter-string", "inverter-sentral", "mikroinverter"], baterai: ["bess"], turbin: ["bayu"], trafo: ["jaringan"], polisilikon: ["polisilikon"], kaca: ["kaca"] };
const TAHAP = { nikel: true, feronikel: true, baterai: true };
const S = { barang: "modul", arah: "impor", tahun: "", negara: "" };
let J, EV, peta, el;

const juta = (v) => num(v / 1e6, 1);
const namaN = (iso) => (iso === "x490" ? tt("j.x490") : namaNegara(iso));
export const pilihan = (j, s) => {
  const b = j.barang.find((x) => x.k === s.barang) || j.barang[0];
  const arah = b.data[s.arah] ? s.arah : Object.keys(b.data)[0];
  const tahun = Object.keys(b.data[arah]).sort();
  return { b, arah, semua: tahun, tahun: tahun.includes(String(s.tahun)) ? String(s.tahun) : tahun.at(-1) };
};

function perusahaan(iso) {
  const out = new Map();
  for (const d of [D.surya, D.lain]) for (const r of d?.baris || []) {
    if (String(r.negara_iso2).toLowerCase() === iso && r.segmen?.some((x) => SEGMEN[S.barang]?.includes(x))) out.set(r.nama, orgHtml(r.organisasi_id || r.id, r.nama));
  }
  if (TAHAP[S.barang]) for (const t of EV?.tahap || []) for (const r of t.pemain || []) if (r.negara === iso) out.set(r.nama, orgHtml(r.org_id, r.nama));
  return [...out.values()];
}

/* isi sudah lewat namaOrg() yang meng-escape */
const liHtml = (l) => l.map((x) => "<li>" + x + "</li>").join("");
function daftarPerusahaan() {
  const w = el.querySelector("#jl-pers");
  if (!S.negara) { w.innerHTML = catatanHtml(tt("j.pers_pilih")); return; }
  const l = perusahaan(S.negara);
  w.innerHTML = `<h3>${esc(tt("j.pers", { n: namaN(S.negara) }))}</h3>${l.length ? `<ul>${liHtml(l)}</ul>${catatanHtml(tt("j.pers_cakupan"))}` : catatanHtml(tt("j.pers_kosong"))}`;
}
function pilihNegara(iso) { S.negara = iso; nanti(daftarPerusahaan); }

const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
async function gambarPeta(baris) {
  const wadah = el.querySelector("#jl-peta");
  try { await muatMapLibre(); } catch { wadah.textContent = tt("j.peta_gagal"); return; }
  if (!wadah.isConnected) return;
  const gelap = (document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")) === "dark";
  peta?.remove();
  peta = new maplibregl.Map({ container: wadah, style: "https://tiles.openfreemap.org/styles/" + (gelap ? "dark" : "positron"), center: [90, 15], zoom: 1, dragRotate: false, pitchWithRotate: false, attributionControl: false, cooperativeGestures: true });
  peta.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-right");
  peta.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
  const id = J.titik.id, maks = Math.max(...baris.map((r) => r.usd), 1);
  const garis = baris.filter((r) => J.titik[r.iso]).map((r) => ({ type: "Feature", properties: { iso: r.iso, w: 1 + 9 * (r.usd / maks) }, geometry: { type: "LineString", coordinates: S.arah === "impor" ? [J.titik[r.iso], id] : [id, J.titik[r.iso]] } }));
  const kotak = new maplibregl.LngLatBounds(id, id); for (const f of garis) for (const p of f.geometry.coordinates) kotak.extend(p);
  peta.fitBounds(kotak, { padding: 30, duration: 0, maxZoom: 3.5 });
  peta.on("load", () => {
    peta.addSource("jalur", { type: "geojson", data: { type: "FeatureCollection", features: garis } });
    peta.addLayer({ id: "jalur", type: "line", source: "jalur", layout: { "line-cap": "round" }, paint: { "line-color": css("--accent") || "green", "line-width": ["get", "w"], "line-opacity": 0.7 } });
    peta.addSource("ujung", { type: "geojson", data: { type: "FeatureCollection", features: [...garis.map((f) => ({ type: "Feature", properties: f.properties, geometry: { type: "Point", coordinates: J.titik[f.properties.iso] } })), { type: "Feature", properties: {}, geometry: { type: "Point", coordinates: id } }] } });
    peta.addLayer({ id: "ujung", type: "circle", source: "ujung", paint: { "circle-radius": 5, "circle-color": css("--brand") || "green", "circle-stroke-width": 1.5, "circle-stroke-color": css("--card") || "white" } });
    for (const l of ["jalur", "ujung"]) {
      peta.on("click", l, (e) => { const i = e.features[0].properties.iso; if (i) pilihNegara(i); });
      peta.on("mouseenter", l, () => { peta.getCanvas().style.cursor = "pointer"; });
      peta.on("mouseleave", l, () => { peta.getCanvas().style.cursor = ""; });
    }
  });
}

function hasil() {
  const { b, arah, semua, tahun } = pilihan(J, S), t = b.data[arah][tahun], lalu = b.data[arah][tahun - 1];
  Object.assign(S, { barang: b.k, arah, tahun });
  const baris = t.m.map(([iso, usd]) => ({ iso, usd }));
  const ubah = lalu ? `${t.usd >= lalu.usd ? "+" : ""}${num((t.usd / lalu.usd - 1) * 100, 1)}%` : tt("j.belum");
  const w = el.querySelector("#jl-hasil");
  w.innerHTML = seksi({ id: "ex-jalur", ik: "kapal", topik: tt("j.topik"), turunan: false, csv: true, sub: tt("j.sub"),
    judul: tt("j.judul", { arah: tt("j.arah." + arah), barang: tt("j.b." + b.k), tahun, total: juta(t.usd) }),
    isi: `<dl class="jl-angka"><div><dt>${esc(tt("j.total"))}</dt><dd>${esc(tt("j.juta", { n: juta(t.usd) }))}</dd></div><div><dt>${esc(tt("j.ubah", { t: tahun - 1 }))}</dt><dd>${esc(ubah)}</dd></div><div><dt>${esc(tt("j.mitra1"))}</dt><dd>${esc(baris[0] ? namaN(baris[0].iso) : tt("j.belum"))}</dd></div></dl>
      <div class="jl-peta" id="jl-peta" role="region" aria-label="${esc(tt("j.peta"))}"></div>${catatanHtml(tt("j.skematis"))}${baris.some((r) => r.iso === "id") ? catatanHtml(tt("j.reimpor")) : ""}
      <div class="jl-dua"><div id="jl-tabel"></div><div id="jl-pers" aria-live="polite"></div></div>
      ${semua.length > 1 ? `<p class="jm-bantu">${esc(tt("j.tren"))}</p>${garisHtml({ titik: semua.map((y) => ({ x: +y, y: b.data[arah][y].usd / 1e6, teks: `${y}: US$ ${juta(b.data[arah][y].usd)}` })), label: tt("j.tren"), lebar: Math.min(el.clientWidth || 640, 900) - 40, tinggi: 200 })}` : ""}
      ${catatanHtml(`HS ${b.hs.join(", ")}. ${tt("j.n." + b.k)}`)}${catatanHtml(tt("j.atribusi", { t: tgl(J.dibangun_pada) }))}${sumberHtml(J.sumber.map((s) => ({ sumber: s.judul, url: s.url, tanggal: s.tanggal })))}` });
  tabel(w.querySelector("#jl-tabel"), {
    label: tt("j.topik"), per: 13,
    baris: [...baris, ...(t.lain ? [{ iso: "", usd: t.lain }] : [])],
    kolom: [
      { k: "negara", label: tt("j.negara"), v: (r) => (r.iso ? namaN(r.iso) : tt("j.lain")), f: (r) => (r.iso ? `<button type="button" data-negara="${esc(r.iso)}">${r.iso === "x490" ? esc(namaN(r.iso)) : negaraHtml(r.iso)}</button>` : esc(tt("j.lain"))) },
      { k: "nilai", label: tt("j.nilai"), num: true, v: (r) => r.usd / 1e6, f: (r) => esc(juta(r.usd)) },
      { k: "pangsa", label: tt("j.pangsa"), num: true, v: (r) => (r.usd / t.usd) * 100, f: (r) => `${esc(num((r.usd / t.usd) * 100, 1))}%` },
    ],
  });
  if (!baris.some((r) => r.iso === S.negara)) S.negara = "";
  daftarPerusahaan();
  gambarPeta(baris);
}

function kerangka() {
  const { b, arah, semua, tahun } = pilihan(J, S);
  el.querySelector("#jl-saring").innerHTML = pilihHtml({ id: "jl-barang", ikon: "daftar2", label: tt("j.barang"), nilai: b.k, opsi: J.barang.map((x) => [x.k, tt("j.b." + x.k)]) })
    + pilihHtml({ id: "jl-arah", ikon: "kapal", label: tt("j.arah"), nilai: arah, opsi: Object.keys(b.data).map((a) => [a, tt("j.arah." + a)]) })
    + pilihHtml({ id: "jl-tahun", ikon: "kalender", label: tt("j.tahun"), nilai: tahun, opsi: semua.toReversed().map((y) => [y, y]) });
  pasangPilih();
}

export async function mulai(panel) {
  el = panel;
  const ambil = async (f) => { const r = await fetch("/data/" + f); if (!r.ok) throw new Error(f); return r.json(); };
  try { [J, EV] = await Promise.all([ambil("jalur_dagang.json"), ambil("baterai_ev.json").catch(() => null), muatTeks("jalur")]); } catch { el.innerHTML = galatHtml("layanan", true); return; }
  for (const k of ["barang", "arah", "tahun"]) S[k] = urlGet("j" + k) || S[k];
  el.innerHTML = `<div class="jm-saring" id="jl-saring"></div><div id="jl-hasil"></div>`;
  el.addEventListener("change", (e) => {
    const k = e.target.id?.replace("jl-", ""); if (!(k in S)) return;
    S[k] = e.target.value;
    nanti(() => { if (k !== "tahun") kerangka(); hasil(); urlSet({ jbarang: S.barang, jarah: S.arah, jtahun: S.tahun }); });
  });
  el.addEventListener("click", (e) => { const n = e.target.closest("[data-negara]"); if (n) pilihNegara(n.dataset.negara); });
  const gambar = () => { kerangka(); hasil(); };
  gambar();
  saatBahasa(gambar);
}
