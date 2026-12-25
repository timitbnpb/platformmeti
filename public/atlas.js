/* /atlas: atlas energi bertingkat provinsi -> kabupaten/kota. Data /data/atlas.json (scripts/pipa/atlas.mjs), teks /data/teks_atlas.json.
   Nilai provinsi tidak diwariskan ke kabupaten: ukuran tanpa data kabupaten tampil "belum ada data" di tingkat kabupaten.
   URL: ?u=<ukuran>&prov=<2 angka>&kab=<4 angka>. */
import { mulaiHalaman } from "/inti/kepala.js";
import { esc, ikon, nanti } from "/inti/umum.js";
import { muatTeks, tt, num, tgl, tautan, seksi, catatan, sumber, tabel, saatBahasa } from "/info_kerangka.js";
import { muatData, tampilGalat, ubinHtml } from "/analisis.js";
import { geoProvinsi, jalurPerProvinsi, BATAS_ID } from "/inti/peta_indonesia.js";
import { barisTampil, ringkas, kelasKuantil, kotakPeta, proyeksi, terdekat, provDari } from "/atlas_rumus.js";
import "/inti/tip_grafik.js";

const $ = (id) => document.getElementById(id);
const W = 960;
let D = null, G = null, st = { u: "pvout", prov: null, kab: null };
const BATAS = new Map();
const bacaUrl = () => {
  const q = new URLSearchParams(location.search), prov = D.prov.find((p) => p.kode === q.get("prov"))?.kode ?? null;
  st = { u: D.ukuran.some((u) => u.id === q.get("u")) ? q.get("u") : "pvout", prov, kab: D.kab.find((b) => b.kode === q.get("kab") && b.prov === prov)?.kode ?? null };
};
const hrefSt = (s) => "/atlas?" + new URLSearchParams(Object.entries(s).filter(([, v]) => v));
const uk = () => D.ukuran.find((u) => u.id === st.u);
const nama = (kode) => (kode.length === 2 ? D.prov : D.kab).find((x) => x.kode === kode)?.nama ?? kode;
const nilaiTeks = (v) => (v === null || v === undefined ? tt("kosong") : `${num(v, uk().desimal)}${uk().satuan ? " " + uk().satuan : ""}`);

function pergi(baru) {
  const s = { ...st, ...baru };
  history.pushState(null, "", hrefSt(s));
  st = s;
  nanti(gambar);
}

async function batasKab(prov) {
  if (!D.batas.includes(prov)) return null;
  if (!BATAS.has(prov)) BATAS.set(prov, await fetch(`/data/atlas/${prov}.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null));
  return BATAS.get(prov);
}

async function svgHtml(baris) {
  G ??= await geoProvinsi();
  if (!G) return "";
  const geo = st.prov ? { features: G.features.filter((f) => f.properties.kode === st.prov) } : G;
  const kotak = st.prov ? kotakPeta(geo.features[0].geometry, baris.filter((r) => r.lat !== null).map((r) => [r.lng, r.lat])) : BATAS_ID;
  const H = Math.round((W * (kotak[1][1] - kotak[0][1])) / (kotak[1][0] - kotak[0][0]));
  const kelas = kelasKuantil(baris.map((r) => r.v));
  const clsHtml = (r) => (r && r.v !== null ? "inf-k" + kelas(r.v) : "inf-kx");
  const per = new Map(baris.map((r) => [r.kode, r]));
  const atrHtml = (r) => `data-kode="${esc(r.kode)}" data-tip="${esc(`${r.nama}: ${nilaiTeks(r.v)}`)}" tabindex="0" role="button" aria-label="${esc(`${r.nama}: ${nilaiTeks(r.v)}`)}"`;
  const titikKe = proyeksi(W, H, kotak);
  const titikHtml = (r) => { if (r.lat === null) return ""; const [x, y] = titikKe(r.lng, r.lat); return `<circle class="atl-titik ${clsHtml(r)}${st.kab === r.kode ? " on" : ""}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${st.prov ? 9 : 3.5}" ${atrHtml(r)}/>`; };
  const bentuk = jalurPerProvinsi(geo, W, H, kotak);
  const kabGeo = st.prov ? await batasKab(st.prov) : null;
  let bentukIsi;
  if (!st.prov) {
    const tingkatProv = uk().tingkat.includes("prov");
    bentukIsi = bentuk.map(({ kode, d }) => (tingkatProv ? `<path class="inf-pv ${clsHtml(per.get(kode))}" d="${esc(d)}" ${atrHtml(per.get(kode))}/>` : `<path class="inf-pv inf-kx" d="${esc(d)}" data-kode="${esc(kode)}" data-tip="${esc(nama(kode))}" tabindex="0" role="button" aria-label="${esc(nama(kode))}"/>`)).join("") + (tingkatProv ? "" : baris.map(titikHtml).join(""));
  } else if (kabGeo) {
    // eps 0: penipisan per cincin membuat celah di garis bersama. Kab/kota tanpa batas (pemekaran) tetap titik.
    const jalur = jalurPerProvinsi(kabGeo, W, H, kotak, 0).filter((x) => per.has(x.kode) && x.d), berbatas = new Set(jalur.map((x) => x.kode));
    bentukIsi = jalur.map(({ kode, d }) => `<path class="inf-pv ${clsHtml(per.get(kode))}${st.kab === kode ? " on" : ""}" d="${esc(d)}" ${atrHtml(per.get(kode))}/>`).join("") + baris.filter((r) => !berbatas.has(r.kode)).map(titikHtml).join("");
  } else {
    bentukIsi = bentuk.map(({ d }) => `<path class="atl-batas" d="${esc(d)}"/>`).join("") + baris.map(titikHtml).join("");
  }
  const nilai = baris.map((r) => r.v).filter((v) => v !== null);
  const legenda = [0, 1, 2, 3, 4].map((k) => { const a = nilai.filter((v) => kelas(v) === k); return a.length ? `<span class="inf-lg"><i class="inf-k${esc(k)}"></i>${esc(`${num(Math.min(...a), uk().desimal)} - ${num(Math.max(...a), uk().desimal)}`)}</span>` : ""; }).join("");
  const isiPetaHtml = () => bentukIsi, legendaPetaHtml = () => legenda;
  return `<div class="inf-peta${st.prov ? "" : " atl-nas"}"><svg viewBox="0 0 ${W} ${H}" role="group" aria-label="${esc(tt("peta.label"))}" focusable="false">${isiPetaHtml()}</svg><div class="inf-legenda">${legendaPetaHtml()}<span class="inf-lg"><i class="inf-kx"></i>${esc(tt("kosong"))}</span></div></div>`;
}

let urutGambar = 0;
async function gambar() {
  const giliran = ++urutGambar;
  const u = uk(), baris = barisTampil(D, st), r = ringkas(D, st);
  const tempat = st.kab ? nama(st.kab) : st.prov ? nama(st.prov) : tt("indonesia");
  const namaU = tt("u." + u.id), src = D.sumber[u.id];
  document.querySelectorAll("[data-k]").forEach((e) => { e.textContent = tt(e.dataset.k); });
  document.title = tt("judul.halaman");
  $("atl-jejak").setAttribute("aria-label", tt("jejak"));
  $("ukuran").innerHTML = D.ukuran.map((x) => `<option value="${esc(x.id)}"${x.id === st.u ? " selected" : ""}>${esc(tt("u." + x.id))}</option>`).join("");
  $("atl-jejak").innerHTML = [`<a href="${esc(hrefSt({ u: st.u }))}" data-ke="">${esc(tt("indonesia"))}</a>`, st.prov ? `<a href="${esc(hrefSt({ u: st.u, prov: st.prov }))}" data-ke="${esc(st.prov)}">${esc(nama(st.prov))}</a>` : "", st.kab ? `<span>${esc(nama(st.kab))}</span><a href="/wilayah?kab=${esc(st.kab)}">${esc(tt("profil"))}</a>` : st.prov ? `<a href="/wilayah?prov=${esc(st.prov)}">${esc(tt("profil"))}</a>` : ""].filter(Boolean).join(` ${ikon("panah-kanan", 14)} `);
  $("ubin").innerHTML = ubinHtml([{ ikon: "analisis", nilai: r.v === null ? tt("kosong") : num(r.v, u.desimal), satuan: r.v === null ? "" : u.satuan, label: tt("angka." + r.jenis, { ukuran: namaU, tempat, n: r.n }), href: "#h-tabel" }]);

  const tingkat = tt(!st.prov && u.tingkat.includes("prov") ? "t.prov" : "t.kab");
  const terisi = baris.filter((x) => x.v !== null);
  const puncak = terisi.toSorted((a, z) => z.v - a.v)[0];
  const prov = D.prov.find((p) => p.kode === st.prov);
  let judul = puncak ? tt("judul.puncak", { top: puncak.nama, ukuran: namaU, nilai: nilaiTeks(puncak.v) }) : tt("judul.kosong", { ukuran: namaU, tempat });
  // ukuran khusus provinsi: judul memakai nilai provinsi. Proyek: cakupan kabupaten terlalu sebagian untuk disebut "tertinggi".
  if (prov && !st.kab && !u.tingkat.includes("kab") && r.v !== null) judul = tt("judul.prov", { ukuran: namaU, tempat, nilai: nilaiTeks(r.v) });
  if (prov?.v.proyek && (u.id === "proyek" || u.id === "mw_proyek")) judul = tt("judul.cakupan", { n: prov.proyek_berkab, total: prov.v.proyek, tempat: prov.nama });
  const sumberDaftar = [{ sumber: src.judul, url: src.url, tanggal: src.tanggal }, { sumber: tt("batas.sumber"), url: "https://www.geoboundaries.org/", tanggal: D.batas_tanggal }];
  const petaHtml = await svgHtml(baris);
  if (giliran !== urutGambar) return;
  const adaTitik = petaHtml.includes('class="atl-titik');
  const ket = [st.prov && !u.tingkat.includes("kab") ? tt("ket.hanya_prov") : "", tt("ket." + u.id), adaTitik ? tt(D.batas.includes(st.prov) ? "ket.sebagian" : "ket.titik") : ""].filter(Boolean).join(" ");
  $("isi").innerHTML = seksi({ id: "peta", ik: "peta", topik: namaU, judul, turunan: false, sub: tt("sub", { tempat, tingkat, n: terisi.length, total: baris.length }), isi: petaHtml + catatan(ket) + catatan(tt(D.batas.length ? "atribusi_batas" : "atribusi") + (src.lisensi ? ` ${namaU}: ${src.judul}, ${src.lisensi}.` : ` ${namaU}: ${src.judul}.`)) + sumber(sumberDaftar) })
    + seksi({ id: "h-tabel", ik: "tabel", topik: tt("tabel.topik"), judul: tt("tabel.judul", { ukuran: namaU, tempat }), turunan: false, sub: tt("tabel.sub", { tingkat, tanggal: tgl(src.tanggal) }), isi: `<div id="atl-tabel"></div>`, csv: true });
  const kolom = [
    { k: "nama", label: tt("t.wilayah"), v: (x) => x.nama, f: (x) => tautan(hrefSt(x.kode.length === 2 ? { u: st.u, prov: x.kode } : { u: st.u, prov: provDari(D, x.kode), kab: x.kode }), x.nama) },
    ...(!st.prov && tingkat === tt("t.kab") ? [{ k: "prov", label: tt("tabel.provinsi"), v: (x) => nama(provDari(D, x.kode)) }] : []),
    { k: "v", label: u.satuan ? `${tt("t.nilai")} (${u.satuan})` : tt("t.nilai"), num: true, v: (x) => x.v, f: (x) => (x.v === null ? `<span class="atl-kosong">${esc(tt("kosong"))}</span>` : esc(num(x.v, u.desimal))) },
  ];
  tabel($("atl-tabel"), { kolom, baris, urut: { k: "v", arah: -1 }, per: 15, label: namaU });
  // CSV: seluruh baris berikut kode, satuan, sumber, dan tanggal periksa
  $("h-tabel").addEventListener("jm:csv", (e) => {
    e.detail.baris = [["kode", tt("t.wilayah"), tt("tabel.provinsi"), namaU, tt("csv.satuan"), tt("csv.sumber"), "sumber_url", "tanggal_periksa"],
      ...baris.toSorted((a, z) => (z.v ?? -Infinity) - (a.v ?? -Infinity)).map((x) => { const s = x.asal?.[u.id] ?? src; return [x.kode, x.nama, nama(provDari(D, x.kode)), x.v ?? tt("kosong"), u.satuan, x.v === null ? "" : s.judul, x.v === null ? "" : new URL(s.url, location.origin).href, x.v === null ? "" : s.tanggal]; })];
  });
}

function pasang() {
  $("kendali").addEventListener("submit", (e) => e.preventDefault());
  $("ukuran").addEventListener("change", (e) => pergi({ u: e.target.value }));
  $("atl-cari").addEventListener("change", (e) => {
    const kode = [...$("daftar-wil").options].find((o) => o.value.toLowerCase() === e.target.value.trim().toLowerCase())?.dataset.kode;
    if (!kode) return;
    e.target.value = "";
    pergi({ prov: provDari(D, kode), kab: kode.length === 4 ? kode : null });
  });
  const keWil = (kode) => pergi({ prov: kode ? provDari(D, kode) : null, kab: kode.length === 4 ? kode : null });
  const klikPeta = (e) => {
    let p = e.target.closest("#peta [data-kode]"), kode = p?.dataset.kode;
    const svg = e.detail ? e.target.closest("#peta .inf-peta svg") : null; // detail 0 = papan ketik: elemen terfokus sudah tepat
    if (svg && st.prov) { // titik kecil di layar sempit: ambil yang terdekat dalam 12 px (target 24 px)
      const titik = [...svg.querySelectorAll(".atl-titik")].map((el) => { const k = el.getBoundingClientRect(); return { el, x: k.x + k.width / 2, y: k.y + k.height / 2 }; });
      const t = terdekat(titik, e.clientX, e.clientY, 12);
      if (t) { p = t.el; kode = p.dataset.kode; }
    } else if (svg && kode?.length === 4 && matchMedia("(max-width:600px)").matches) kode = provDari(D, kode); // 514 titik tak bisa disentuh satu-satu
    if (!p) return false;
    p.classList.add("on");
    keWil(kode);
    return true;
  };
  $("isi").addEventListener("click", (e) => {
    if (klikPeta(e)) return;
    const a = e.target.closest('#h-tabel td a[href^="/atlas?"]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    const q = new URL(a.href).searchParams;
    keWil(q.get("kab") ?? q.get("prov"));
  });
  $("isi").addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && klikPeta(e)) e.preventDefault(); });
  $("atl-jejak").addEventListener("click", (e) => { const a = e.target.closest("a[data-ke]"); if (!a || e.metaKey || e.ctrlKey) return; e.preventDefault(); keWil(a.dataset.ke); });
  addEventListener("popstate", () => { bacaUrl(); gambar(); });
  saatBahasa(() => gambar());
}

async function mulai() {
  await mulaiHalaman();
  try { [D] = await Promise.all([muatData("atlas.json"), muatTeks("atlas")]); } catch (e) { tampilGalat($("isi"), () => location.reload()); return; }
  $("daftar-wil").innerHTML = D.prov.map((p) => `<option value="${esc(p.nama)}" data-kode="${esc(p.kode)}"></option>`).join("") + D.kab.map((b) => `<option value="${esc(`${b.nama}, ${D.prov.find((p) => p.kode === b.prov)?.nama ?? b.prov}`)}" data-kode="${esc(b.kode)}"></option>`).join("");
  bacaUrl();
  pasang();
  await gambar();
}
mulai();
