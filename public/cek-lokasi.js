/* /cek-lokasi: penyaring lokasi per titik. Klik peta atau isi koordinat; semua dihitung di peramban dari berkas statis
   (geo/provinsi, geo/kab, geo/gardu, geo/transmisi, data/geo/*.geojson, img/risiko/bahaya_multi.png, potensi_atlas, lokasi_hijau, radar_kabupaten, proyek).
   Geometri: inti/geo_titik.js; skor: cek_lokasi_hitung.js (Hipotesis, rumus di /metode#cek-lokasi).
   INP: peta, kolom, dan penanda berubah seketika; hitung berat (titik-dalam-poligon, jarak ke 2.700 saluran) menyusul lewat nanti(). */
import { muatTeks, tt } from "/info_kerangka.js";
import { t, angka, bahasa } from "/i18n.js";
import { esc, nanti, ikon, hantuHtml, galatHtml, rupiah } from "/inti/umum.js";
import { khUbin } from "/inti/kh.js";
import { exHtml, pilihHtml, sumberHtml } from "/inti/komponen.js";
import { hlHtml } from "/inti/aksi_ex.js";
import { buktiHtml } from "/inti/bukti.js";
import { muatMapLibre } from "/inti/maplibre.js";
import { rapikanPeta, pasangBatas, geoProvinsi, BATAS_ID } from "/inti/peta_indonesia.js";
import { pilTek } from "/inti/ikon_tek.js";
import { pasangPilih } from "/inti/pilih.js";
import { batang } from "/grafik.js";
import { jarakKm, jarakGarisKm, fiturMemuat, dalamGeometri, terdekat, terdekatN, dalamKotak, titikSah } from "/inti/geo_titik.js";
import { BOBOT, LAHAN, TEKNOLOGI, skorSumberTek, skorLokasi, indeksBahaya, kelasBahaya, kelasSkor, kmSambung, tautanHitung, titikAwal } from "/cek_lokasi_hitung.js";
import { bacaProyek } from "/inti/proyek_saya.js";
import { hitungInterkoneksi } from "/inti/interkoneksi_rumus.js";

const $ = (id) => document.getElementById(id);
const N = (n, d = 0) => angka(n, { desimal: d });
const ambil = (u) => fetch(u, { credentials: "same-origin" }).then((r) => { if (!r.ok) throw new Error(u); return r.json(); });
const lambang = (kode, u = 28) => `<img src="/img/provinsi/${esc(kode)}.png" width="${u}" height="${u}" alt="" loading="lazy" decoding="async">`;
const KOM = Object.keys(BOBOT);
const IK_KOM = { sumber: "tek-surya", jaringan: "petir", lahan: "peta", bahaya: "peringatan", bpp: "tag" };
const KELAS_PIL = { tinggi: "jm-pil-ok", sedang: "jm-pil-info", rendah: "jm-pil-warn" };
const JUMLAH_PROYEK = 5, KM_PROYEK_MAKS = 150;
const LAPIS_LAHAN = [["hutan", "/data/geo/lahan_hutan.geojson"], ["konsesi", "/data/geo/lahan_konsesi.geojson"], ["mangrove", "/data/geo/lahan_mangrove.geojson"], ["gambut", "/data/geo/risiko_gambut.geojson"], ["adat", "/data/geo/risiko_adat.geojson"]];
const BAHAYA_GAMBAR = { url: "/img/risiko/bahaya_multi.png", barat: 95, utara: 6.1, timur: 141.1, selatan: -11.1 };

const isi = $("clIsi");
isi.innerHTML = hantuHtml(6);
let ATLAS, LH, RADAR; /* batas provinsi (terberat) menyusul saat titik dipilih atau peta terpasang: geoProvinsi() */
try {
  [ATLAS, LH, RADAR] = await Promise.all([ambil("/data/potensi_atlas.json"), ambil("/data/lokasi_hijau.json"), ambil("/data/radar_kabupaten.json")]);
} catch (e) {
  isi.innerHTML = galatHtml(navigator.onLine ? "layanan" : "jaringan");
  isi.querySelector("[data-aksi=ulang]")?.addEventListener("click", () => location.reload());
  throw e;
}
const NAMA_PROV = new Map(LH.provinsi.map((p) => [p.kode, p.nama]));
const LH_PROV = new Map(LH.provinsi.map((p) => [p.kode, p]));
const ATLAS_PROV = new Map(ATLAS.baris.map((b) => [b.kode, b]));
const BPP_SEMUA = LH.provinsi.map((p) => p.bpp?.rp_kwh).filter((x) => x != null);
const KABUPATEN = RADAR.baris;

/* muat lambat, sekali per sesi */
const cache = new Map();
const muat = (kunci, fn) => { if (!cache.has(kunci)) cache.set(kunci, fn().catch(() => { cache.delete(kunci); return null; })); return cache.get(kunci); };
const muatGardu = () => muat("gardu", () => ambil("/geo/gardu.json"));
const muatSaluran = () => muat("saluran", () => ambil("/geo/transmisi.json"));
const muatLahan = (id, u) => muat("lahan:" + id, () => ambil(u));
const muatProyek = () => muat("proyek", () => ambil("/data/proyek.json"));
const muatTitik = () => muat("titik", () => ambil("/data/radar_titik.json")); /* angin 100 m per kabupaten/kota */
const muatWkp = () => muat("wkp", () => ambil("/data/wkp.json"));
const muatBahaya = () => muat("bahaya", () => new Promise((ok, gagal) => {
  const g = new Image();
  g.onload = () => { const c = document.createElement("canvas"); c.width = g.naturalWidth; c.height = g.naturalHeight; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(g, 0, 0); ok({ x, w: c.width, h: c.height }); };
  g.onerror = () => gagal(new Error("bahaya"));
  g.src = BAHAYA_GAMBAR.url;
}));

/* ---------- hitung per aspek (murni terhadap data yang dimuat) ---------- */
async function provinsiDi(p) {
  const g = await geoProvinsi(); if (!g) throw new Error("batas provinsi");
  return g.features.find((x) => dalamGeometri(p.lng, p.lat, x.geometry))?.properties.kode ?? null;
}
/* kabupaten dari batas BPS 2020 yang disederhanakan (geo/kab/<provinsi>.json); di tepi pantai atau perbatasan bisa kosong, pengguna memilih sendiri */
async function kabupatenDi(p, kode) {
  const g = await muat("kab:" + kode, () => ambil(`/geo/kab/${kode}.json`));
  return g?.kab.find((k) => dalamGeometri(p.lng, p.lat, { type: "MultiPolygon", coordinates: k.poli }))?.kode ?? "";
}
async function jaringanDi(p) {
  const [g, s] = await Promise.all([muatGardu(), muatSaluran()]);
  if (!g || !s) return { galat: true };
  const tercakup = (g.meta.cakupan_bbox || []).some((b) => dalamKotak(p.lat, p.lng, b));
  const gd = terdekat(g.gardu, (x) => jarakKm(p, x));
  const sl = terdekat(s.garis, (x) => jarakGarisKm(p, x.koordinat));
  return { tercakup, gardu: gd, saluran: sl, km: kmSambung({ gardu: gd }) };
}
async function lahanDi(p) {
  const hasil = await Promise.all(LAPIS_LAHAN.map(async ([id, u]) => [id, await muatLahan(id, u)]));
  if (hasil.some(([, k]) => !k)) return { galat: true };
  const kelas = new Set(), konsesi = [];
  for (const [id, k] of hasil) {
    for (const f of fiturMemuat(k, p.lng, p.lat)) {
      const j = f.properties.j || f.properties.k || id;
      kelas.add(j);
      if (id === "konsesi") konsesi.push({ nama: f.properties.n, jenis: j, ha: f.properties.ha });
    }
  }
  return { kelas: [...kelas].filter((k) => k in LAHAN), konsesi };
}
async function bahayaDi(p) {
  const m = await muatBahaya();
  if (!m) return { galat: true };
  const { barat, utara, timur, selatan } = BAHAYA_GAMBAR;
  const px = Math.round(((p.lng - barat) / (timur - barat)) * m.w), py = Math.round(((utara - p.lat) / (utara - selatan)) * m.h);
  if (px < 1 || py < 1 || px >= m.w - 1 || py >= m.h - 1) return { indeks: null };
  const d = m.x.getImageData(px - 1, py - 1, 3, 3).data; // 3x3: piksel ~4 km, ambil yang tertinggi
  let maks = null;
  for (let i = 0; i < d.length; i += 4) { const v = indeksBahaya(d[i], d[i + 1], d[i + 2], d[i + 3]); if (v != null && (maks == null || v > maks)) maks = v; }
  return { indeks: maks };
}
async function proyekDi(p) {
  const d = await muatProyek();
  if (!d) return { galat: true };
  const bertitik = d.baris.filter((b) => b.lokasi?.lat != null && b.lokasi.presisi && b.lokasi.presisi !== "provinsi");
  const dekat = terdekatN(bertitik, (b) => jarakKm(p, b.lokasi), JUMLAH_PROYEK).filter((x) => x.km <= KM_PROYEK_MAKS);
  return { daftar: dekat, dicari: bertitik.length, tanggal: d.dibangun_pada };
}

/* ---------- kerangka ---------- */
const hip = () => buktiHtml("hipotesis");
const est = () => buktiHtml("est");
const ex = (o) => exHtml({ tingkat: "h2", ...o });
let peta = null, petaSiap = false;
const S = { lat: null, lng: null, kab: "", jalan: 0, tek: "surya", dariProv: "" };
let H = null; /* hasil muatan titik ini, dipakai ulang saat teknologi atau kabupaten diganti */

khUbin("clUbin", [
  { ikon: "wilayah", nilai: N(LH.provinsi.length), label: t("cl.u1") },
  { ikon: "tek-surya", nilai: N(ATLAS.baris.length), label: t("cl.u2") },
  { ikon: "peta", nilai: N(LAPIS_LAHAN.length), label: t("cl.u3") },
  { ikon: "proyek", nilai: N(KABUPATEN.length), label: t("cl.u4") },
]);

function rangka() {
  const cara = sumberHtml(`${esc(t("cl.cara"))} <a href="/metode#cek-lokasi">${esc(t("cl.cara.tautan"))}</a>`, t("cl.cara.label"));
  isi.innerHTML = [
    ex({ id: "clPilih", ikon: "sasaran", topik: t("cl.ey.pilih"), judulHtml: hlHtml("cl.t.pilih", t("cl.t.pilih.hl")), subHtml: esc(t("cl.s.pilih")), aksiHtml: cara,
      isiHtml: `<form class="cl-form" id="clForm" novalidate>
          <label class="cl-kolom">${ikon("sasaran", 18)}<span class="sr">${esc(t("cl.f.lat"))}</span><input id="clLat" name="lat" inputmode="decimal" autocomplete="off" placeholder="${esc(t("cl.f.lat"))}" aria-label="${esc(t("cl.f.lat"))}"></label>
          <label class="cl-kolom">${ikon("sasaran", 18)}<span class="sr">${esc(t("cl.f.lng"))}</span><input id="clLng" name="lng" inputmode="decimal" autocomplete="off" placeholder="${esc(t("cl.f.lng"))}" aria-label="${esc(t("cl.f.lng"))}"></label>
          <button type="submit" class="jm-tbl jm-tbl-utama cl-cek">${ikon("cari", 16)}<span>${esc(t("cl.f.cek"))}</span></button>
          <p class="cl-bantu" id="clGalatForm" role="alert" hidden>${esc(t("cl.f.salah"))}</p>
        </form>
        <div class="cl-tek"><p class="cl-fl">${esc(t("cl.tek"))}</p>${pilihHtml({ id: "clTek", ikon: "tek-surya", label: t("cl.tek"), nilai: S.tek, opsi: TEKNOLOGI.map((k) => [k, t("pj.tek." + k), "tek:" + k]) })}</div>
        <div class="cl-peta" id="clPetaW"><div id="clKanvas" class="cl-kanvas" role="application" aria-label="${esc(t("cl.peta.label"))}"></div></div>
        <p class="cl-bantu">${ikon("info", 14)}<span>${esc(t("cl.peta.ajak"))}</span></p>` }),
    `<div id="clHasil" class="cl-hasil" aria-live="polite"><div class="cl-kosong">${ikon("sasaran", 28)}<p>${esc(t("cl.kosong"))}</p></div></div>`,
    ex({ jendela: true, id: "clMetode", ikon: "metode", topik: t("cl.ey.metode"), judulHtml: hlHtml("cl.t.metode", String(KOM.length)) + " " + hip(), subHtml: esc(t("cl.s.metode")),
      isiHtml: `<ul class="cl-kom">${KOM.map((k) => `<li class="cl-k cl-tk-${k}"><span class="cl-k-ik">${ikon(IK_KOM[k], 20)}</span><div><h3>${esc(t("cl.kom." + k))}</h3><p>${esc(t("cl.rumus." + k))}</p></div><span class="jm-pil cl-bobot">${esc(t("cl.bobot", { n: BOBOT[k] }))}</span></li>`).join("")}</ul>
        <div class="cl-celah"><h3>${ikon("peringatan", 18)}<span>${esc(t("cl.celah"))}</span></h3><ul>${[1, 2, 3, 4, 5].map((i) => `<li>${ikon("info", 14)}<span>${esc(t("cl.celah." + i))}</span></li>`).join("")}</ul></div>` }),
  ].join("");
  $("clForm").addEventListener("submit", (e) => { e.preventDefault(); kirimForm(); });
  $("clTek").addEventListener("change", () => { S.tek = $("clTek").value; tulisUrl(); nanti(gambarTek); });
  pasangPilih();
}
{ const k = new URLSearchParams(location.search).get("tek"); if (TEKNOLOGI.includes(k)) S.tek = k; }
rangka();

/* ---------- masukan ---------- */
function kirimForm() {
  const p = titikSah($("clLat").value.replace(",", "."), $("clLng").value.replace(",", "."));
  $("clGalatForm").hidden = !!p;
  if (p) { S.dariProv = ""; setTitik(p.lat, p.lng, { geser: true }); }
}
function setTitik(lat, lng, { geser = false } = {}) {
  S.lat = lat; S.lng = lng; S.kab = "";
  $("clLat").value = String(lat); $("clLng").value = String(lng);
  $("clGalatForm").hidden = true;
  H = null;
  tulisUrl();
  perbaruiPenanda(geser);
  $("clHasil").innerHTML = hantuHtml(4);
  const jalan = ++S.jalan;
  nanti(() => hitung(jalan));
}

const tulisUrl = () => {
  const q = new URLSearchParams(S.lat == null ? {} : { lat: S.lat, lng: S.lng });
  if (S.tek !== "surya") q.set("tek", S.tek);
  try { history.replaceState(null, "", "?" + q + location.hash); } catch (e) { /* abaikan */ }
};

/* ---------- hasil ---------- */
const kartu = (id, ikonNama, judul, isiHtml, taut = "", bukti = "") =>
  `<article class="cl-kartu cl-tk-${id}"><header><span class="cl-k-ik">${ikon(ikonNama, 20)}</span><h3>${esc(judul)}</h3>${bukti}</header>${isiHtml}${taut ? `<footer>${taut}</footer>` : ""}</article>`;
const tautan = (href, ik, kunci) => `<a class="jm-tbl jm-tbl-kecil" href="${esc(href)}">${ikon(ik, 14)}<span>${esc(t(kunci))}</span></a>`;
const baris = (a, b) => `<div class="cl-b"><dt>${esc(a)}</dt><dd>${b}</dd></div>`;
const kosongKartu = (kunci) => `<p class="cl-bantu">${ikon("info", 14)}<span>${esc(t(kunci))}</span></p>`;
const galatKartu = () => kosongKartu("cl.galat.data");
const PIL_BAHAYA = { rendah: "jm-pil-ok", sedang: "jm-pil-info", tinggi: "jm-pil-warn" };

function kartuWilayah(kode) {
  const kab = KABUPATEN.filter((k) => k.prov === kode);
  const sel = pilihHtml({ id: "clKab", ikon: "wilayah", nilai: S.kab, label: t("cl.kab.pilih"), opsi: [["", t("cl.kab.tanpa"), "wilayah"], ...kab.map((k) => [k.kode, k.nama, "wilayah"])] });
  return kartu("wilayah", "wilayah", t("cl.kom.wilayah"),
    `<div class="cl-wil">${lambang(kode, 40)}<div><strong>${esc(NAMA_PROV.get(kode))}</strong><small>${esc(t("cl.kode_bps", { kode }))}</small></div></div>
     <div class="cl-kab"><p class="cl-fl">${esc(t("cl.kab.pilih"))}</p>${sel}<div id="clKabHasil" class="cl-kab-hasil"></div></div>`,
    tautan("/wilayah/" + kode, "wilayah", "cl.taut.wilayah") + tautan("/investasi?prov=" + kode + "#peluang", "kompas", "cl.taut.peluang"));
}
/* PVOUT titik pusat kabupaten/kota terdekat di provinsi itu (angka yang sama dengan /radar dan /atlas); tanpa berkasnya: titik ibu kota provinsi. */
const atlasKab = () => muat("atlaskab", async () => { await muatTeks("wilayah"); return ambil("/data/global/potensi_atlas.json"); });
function atlasTerdekat(a, p, kode) {
  const d = (b) => (b.titik.lat - p.lat) ** 2 + ((b.titik.lng - p.lng) * Math.cos((p.lat * Math.PI) / 180)) ** 2;
  const k = (a?.baris ?? []).filter((b) => b.kode_provinsi === kode && b.surya).sort((x, y) => d(x) - d(y))[0];
  return k ? { ...k.surya, kab: k.nama } : ATLAS_PROV.get(kode);
}
/* angin di titik pusat kabupaten terpilih; tanpa pilihan: pusat kabupaten terdekat di provinsi itu */
function anginDi(kode) {
  const T = H.titik?.titik;
  if (!T) return null;
  const jauh = (k) => (T[k][0] - H.p.lat) ** 2 + ((T[k][1] - H.p.lng) * Math.cos((H.p.lat * Math.PI) / 180)) ** 2;
  const k = T[S.kab] ? S.kab : KABUPATEN.map((x) => x.kode).filter((x) => x.startsWith(kode) && T[x]).sort((a, b) => jauh(a) - jauh(b))[0];
  return T[k]?.[2] == null ? null : { ms: T[k][2], norma: T[k][3], kab: KABUPATEN.find((x) => x.kode === k)?.nama ?? "" };
}
const potensiSemua = (tek) => LH.provinsi.map((p) => p.potensi_mw?.[tek]).filter((x) => x != null);
/* sumber daya untuk teknologi terpilih: skor (null = tidak ada data) dan nilai tampil */
function sumberTek() {
  const { kode, atlas } = H, angin = anginDi(kode), potensi = LH_PROV.get(kode)?.potensi_mw?.[S.tek] ?? null;
  const skor = skorSumberTek(S.tek, { pvout: atlas?.pvout_kwh_per_kwp_tahun, anginNorma: angin?.norma, potensi, potensiSemua: potensiSemua(S.tek) });
  let wkp = null;
  if (S.tek === "panas-bumi" && H.wkp) { const d = terdekat(H.wkp.baris.filter((w) => w.lat != null), (w) => jarakKm(H.p, w)); if (d) wkp = { nama: d.item.nama, km: d.km, presisi: d.item.presisi }; }
  return { skor, atlas, angin, potensi, wkp };
}
const tanpaData = () => `<i>${esc(t("cl.tanpa"))}</i>`;
function kartuSumber(x) {
  const { atlas: a, angin, potensi, wkp } = x, anginHtml = () => (angin ? `${angka(angin.ms, { desimal: 1 })} m/s (${esc(angin.kab)})` : tanpaData());
  const judul = t("cl.kom.sumber") + ": " + t("pj.tek." + S.tek);
  const taut = tautan({ surya: "/surya?tab=dasar", bayu: "/angin", hidro: "/hidro", "panas-bumi": "/panas-bumi", bioenergi: "/bioenergi" }[S.tek], "topik", "cl.taut.topik") + tautan("/investasi#biaya", "kalkulator", "cl.taut.biaya");
  let isiHtml;
  if (S.tek === "surya") isiHtml = a ? `<p class="cl-angka"><b>${N(a.pvout_kwh_per_kwp_tahun)}</b><span>${esc(t("cl.sat.pvout"))}</span></p>
     <dl class="cl-d">${baris(t("cl.f.ghi"), N(a.ghi_kwh_per_m2_tahun) + " kWh/m2")}${baris(t("cl.f.sudut"), N(a.sudut_optimal_derajat) + " derajat")}${baris(t("cl.f.angin"), anginHtml())}</dl>
     <p class="cl-bantu">${ikon("info", 14)}<span>${esc(a.kab ? tt("wil.cek.atlas", { kab: a.kab }) : t("cl.catatan.atlas"))}</span></p>` : kosongKartu("cl.tanpa_data");
  else if (S.tek === "bayu") isiHtml = angin ? `<p class="cl-angka"><b>${angka(angin.ms, { desimal: 1 })}</b><span>m/s</span></p>
     <p class="cl-bantu">${ikon("info", 14)}<span>${esc(t("cl.catatan.angin", { kab: angin.kab }))}</span></p>` : kosongKartu("cl.tanpa_data");
  else isiHtml = (potensi != null ? `<p class="cl-angka"><b>${angka(potensi, { desimal: 0 })}</b><span>${esc(t("cl.sat.potensi"))}</span></p>
     <p class="cl-bantu">${ikon("info", 14)}<span>${esc(t("cl.catatan.potensi"))}</span></p>` : kosongKartu("cl.tanpa_data"))
    + (S.tek === "panas-bumi" ? `<dl class="cl-d">${baris(t("cl.f.wkp"), wkp ? `<b>${angka(wkp.km, { desimal: 1 })} km</b> ${esc(wkp.nama)}` : tanpaData())}</dl>` : "");
  return kartu("sumber", { surya: "tek-surya", bayu: "angin" }[S.tek] ?? S.tek, judul, isiHtml, taut, buktiHtml("kajian"));
}
function kartuJaringan(j) {
  if (j.galat) return kartu("jaringan", "petir", t("cl.kom.jaringan"), galatKartu());
  const bagian = [];
  if (j.gardu) bagian.push(baris(t("cl.f.gardu"), `<b>${N(j.gardu.km, 1)} km</b> ${esc(j.gardu.item.nama || t("cl.f.tanpa_nama"))} (${N(j.gardu.item.teg_kv)} kV)`));
  if (j.saluran) bagian.push(baris(t("cl.f.saluran"), `<b>${N(j.saluran.km, 1)} km</b> ${esc(j.saluran.item.nama || t("cl.f.tanpa_nama"))} (${N(j.saluran.item.teg_kv)} kV)`));
  return kartu("jaringan", "petir", t("cl.kom.jaringan"),
    `${j.tercakup ? "" : `<p class="cl-peringatan">${ikon("peringatan", 14)}<span>${esc(t("cl.jaringan.luar"))}</span></p>`}<dl class="cl-d">${bagian.join("")}</dl>
     ${j.saluran ? `<p class="cl-bantu">${ikon("info", 14)}<span>${esc(t("cl.jaringan.perlu_gardu"))}</span></p>` : ""}
     <p class="cl-bantu">${ikon("info", 14)}<span>${esc(t("cl.catatan.osm"))}</span></p>`,
    tautan("/peta", "peta", "cl.taut.peta") + tautan("/keandalan", "jam", "cl.taut.keandalan"), buktiHtml("kajian"));
}
function kartuLahan(l) {
  if (l.galat) return kartu("lahan", "peta", t("cl.kom.lahan"), galatKartu());
  const pil = l.kelas.map((k) => `<li><span class="cl-lahan cl-lahan-${LAHAN[k] >= 100 ? "tutup" : "pengurang"}">${ikon(LAHAN[k] >= 100 ? "blokir" : "peringatan", 14)}<span>${esc(t("cl.lahan." + k))}</span><b>-${N(LAHAN[k])}</b></span></li>`).join("");
  return kartu("lahan", "peta", t("cl.kom.lahan"),
    l.kelas.length ? `<ul class="cl-pil">${pil}</ul>${l.konsesi.length ? `<p class="cl-bantu">${esc(t("cl.lahan.konsesi", { nama: l.konsesi.slice(0, 2).map((k) => k.nama).join(", ") }))}</p>` : ""}` : `<p class="cl-bersih">${ikon("centang", 16)}<span>${esc(t("cl.lahan.bersih"))}</span></p>`,
    `${tautan("/risiko", "peringatan", "cl.taut.risiko")}${tautan("/cek-lokasi#kawasan-hijau", "denah", "cl.taut.hijau")}`, hip());
}
function kartuBahaya(b) {
  if (b.galat) return kartu("bahaya", "peringatan", t("cl.kom.bahaya"), galatKartu());
  const kelas = kelasBahaya(b.indeks);
  return kartu("bahaya", "peringatan", t("cl.kom.bahaya"),
    kelas ? `<p class="cl-angka"><b>${N(b.indeks * 100)}</b><span>${esc(t("cl.sat.indeks"))}</span></p><p><span class="jm-pil ${PIL_BAHAYA[kelas]}">${esc(t("cl.bahaya." + kelas))}</span></p>` : kosongKartu("cl.bahaya.tanpa"),
    tautan("/risiko", "peringatan", "cl.taut.risiko"), buktiHtml("kajian"));
}
function kartuBpp(kode) {
  const p = LH_PROV.get(kode), r = RADAR.provinsi?.[kode]?.mentah;
  if (!p?.bpp) return kartu("bpp", "tag", t("cl.kom.bpp"), kosongKartu("cl.tanpa_data"), tautan("/investasi#biaya", "kalkulator", "cl.taut.biaya"));
  return kartu("bpp", "tag", t("cl.kom.bpp"),
    `<p class="cl-angka"><b>${N(p.bpp.rp_kwh)}</b><span>Rp/kWh</span></p>
     <dl class="cl-d">${baris(t("cl.f.sistem"), esc((p.bpp.sistem || []).join(", ") || "-"))}${baris(t("cl.f.tahun"), esc(p.bpp.tahun))}${r?.harga != null ? baris(t("cl.f.faktor"), N(r.harga, 1)) : ""}</dl>
     <p class="cl-bantu">${ikon("info", 14)}<span>${esc(t("cl.catatan.bpp"))}</span></p>`,
    tautan("/investasi#biaya", "kalkulator", "cl.taut.biaya") + tautan("/panduan#istilah-bpp", "kamus", "cl.taut.istilah_bpp") + tautan("/perizinan", "lencana", "cl.taut.izin"), buktiHtml("resmi"));
}
function kartuProyek(p) {
  if (p.galat) return kartu("proyek", "proyek", t("cl.kom.proyek"), galatKartu());
  const baris2 = p.daftar.map(({ item: b, km }) => {
    const mw = b.kapasitas?.[0]?.nilai;
    return `<li><a class="cl-pj" href="/p/${esc(b.id)}">${pilTek(b.teknologi)}<span class="cl-pj-n"><b>${esc(b.nama)}</b><small>${mw != null ? N(mw) + " MW, " : ""}${esc(t("cl.presisi." + b.lokasi.presisi))}</small></span><span class="jm-pil">${N(km, 1)} km</span></a></li>`;
  }).join("");
  return kartu("proyek", "proyek", t("cl.kom.proyek"),
    p.daftar.length ? `<ul class="cl-pjs">${baris2}</ul>` : kosongKartu("cl.proyek.tanpa"),
    tautan("/proyek", "proyek", "cl.taut.proyek") + tautan("/proyek#terpadu", "petir", "cl.taut.pelacak"), est());
}

/* ---------- penaksir biaya interkoneksi (F65-308; rumus di /inti/interkoneksi_rumus.js). Jarak dari hitungan titik ini; biaya satuan isian pengguna. ---------- */
function hitungInter() {
  const n = (id) => { const v = $(id).value; return v === "" ? NaN : +v; }, gd = $("clIkGardu").value === "" ? 0 : +$("clIkGardu").value;
  const h = hitungInterkoneksi({ km: n("clIkKm"), perKm: n("clIkPerKm"), gardu: gd });
  $("clIkO-saluran").textContent = h.saluran == null ? "-" : rupiah(h.saluran);
  $("clIkO-total").textContent = h.total == null ? "-" : rupiah(h.total);
  $("clIkIsi").hidden = h.total != null;
  const k = $("clIkTanpaGardu"); if (k) k.hidden = h.total == null || $("clIkGardu").value !== "";
}
function kartuInter(j) {
  const km = !j.galat && Number.isFinite(j.km) ? Math.round(j.km * 10) / 10 : null;
  const f = (id, k, attr = "") => `<label class="cl-ik-f"><span>${esc(t("cl.ik.f." + k))}</span><input id="${id}" type="number" inputmode="decimal" min="0" step="any" ${attr}></label>`;
  return ex({ id: "clInter", ikon: "kalkulator", topik: t("cl.ik.ey"), judulHtml: esc(t("cl.ik.j")) + " " + est(), subHtml: esc(t("cl.ik.sub")),
    isiHtml: `<div class="cl-ik"><div class="cl-ik-in">${f("clIkKm", "km", km == null ? "" : `value="${km}"`)}
        <p class="cl-bantu">${ikon("info", 14)}<span>${esc(t(km == null ? "cl.ik.km_kosong" : "cl.ik.km_ket", { km: km == null ? "" : N(km, 1) }))}</span></p>
        ${f("clIkPerKm", "perkm")}${f("clIkGardu", "gardu")}</div>
      <div><dl class="cl-ik-h"><div><dt>${esc(t("cl.ik.o.saluran"))}</dt><dd><b id="clIkO-saluran">-</b></dd></div><div><dt>${esc(t("cl.ik.o.total"))}</dt><dd><b id="clIkO-total">-</b><small id="clIkTanpaGardu" class="jm-bantu" hidden>${esc(t("cl.ik.o.tanpa_gardu"))}</small></dd></div></dl>
        <p id="clIkIsi" class="cl-bantu" role="status">${ikon("info", 14)}<span>${esc(t("cl.ik.isi"))}</span></p></div></div>
      <p class="cl-bantu">${ikon("peringatan", 14)}<span>${esc(t("cl.ik.batas"))}</span></p>
      <div class="cl-aksi">${tautan("/metode#biaya-interkoneksi", "metode", "cl.cara.tautan")}</div>` });
}

function kartuHitung(kode, a, j) {
  const daftar = tautanHitung({ prov: kode, pvout: a?.pvout_kwh_per_kwp_tahun, km: j.tercakup ? j.km : null, tek: S.tek });
  return ex({ id: "clHitung", ikon: "kalkulator", topik: t("cl.hitung.ey"), judulHtml: esc(t("cl.hitung.j")), subHtml: esc(t("cl.hitung.sub")),
    isiHtml: '<div class="cl-aksi">' + daftar.map((x) => tautan(x.href, "kalkulator", "cl.hitung." + x.alat)).join("") + "</div>" });
}
function kartuSkor(r, kode) {
  const kurang = KOM.filter((k) => !r.kom[k]).map((k) => t("cl.kom." + k));
  const celahHtml = () => (kurang.length ? `<p class="cl-peringatan">${ikon("peringatan", 14)}<span>${esc(t("cl.skor.tanpa", { daftar: kurang.join(", ") }))}</span></p>` : "");
  if (r.skor == null) return ex({ id: "clSkor", ikon: "kalkulator", topik: t("cl.ey.skor"), judulHtml: esc(t("cl.t.skor0")) + " " + hip(), subHtml: esc(t("cl.s.skor0")), isiHtml: celahHtml() });
  const rows = KOM.filter((k) => r.kom[k]).map((k) => ({ label: t("cl.kom." + k), v: Math.max(0.5, r.kom[k].skor), teks: N(r.kom[k].skor), sorot: false }));
  rows.reduce((m, x) => (x.v < m.v ? x : m), rows[0]).sorot = true; // sorot = komponen terlemah
  const kelas = kelasSkor(r.skor);
  const gf = batang(rows, { maks: 100, label: t("cl.grafik.label") });
  return ex({ id: "clSkor", ikon: "kalkulator", topik: t("cl.ey.skor"), judulHtml: hlHtml("cl.t.skor", N(r.skor), { kelas: t("cl.skor." + kelas) }) + " " + hip(), subHtml: esc(t("cl.s.skor", { p: N(r.dasar) })),
    isiHtml: `<div class="cl-skor"><span class="jm-pil cl-skor-p ${KELAS_PIL[kelas]}"><b>${N(r.skor)}</b><span>${esc(t("cl.skor." + kelas))}</span></span><div class="cl-grafik">${gf}</div></div>
      ${celahHtml()}<p class="cl-bantu">${ikon("info", 14)}<span>${esc(t("cl.skor.peringatan"))}</span></p>
      <div class="cl-aksi">${tautan("/cek-lokasi#kawasan-hijau", "denah", "cl.taut.hijau")}${tautan("/radar", "berlian", "cl.taut.radar")}${tautan("/investasi?prov=" + kode + "#peluang", "kompas", "cl.taut.peluang")}${tautan("/metode#cek-lokasi", "metode", "cl.cara.tautan")}</div>` });
}

async function hitung(jalan) {
  const p = { lat: S.lat, lng: S.lng };
  const el = $("clHasil");
  let kode;
  try { kode = await provinsiDi(p); } catch {
    if (jalan !== S.jalan) return;
    el.innerHTML = galatHtml(navigator.onLine ? "layanan" : "jaringan");
    el.querySelector("[data-aksi=ulang]")?.addEventListener("click", () => hitung(jalan));
    return;
  }
  if (jalan !== S.jalan) return;
  if (!kode) { el.innerHTML = `<div class="cl-kosong">${ikon("peringatan", 28)}<p>${esc(t("cl.luar"))}</p></div>`; return; }
  el.innerHTML = [ex({ id: "clHasilDetail", ikon: "lokasi", topik: t("cl.ey.hasil"), judulHtml: hlHtml("cl.t.hasil", `${N(p.lat, 4)}, ${N(p.lng, 4)}`) + " " + est(), subHtml: esc(t("cl.s.hasil", { prov: NAMA_PROV.get(kode) }) + (S.dariProv ? " " + t("cl.dari_prov", { prov: S.dariProv }) : "")), isiHtml: `<div class="cl-grid" id="clGrid">${hantuHtml(3)}</div>` })].join("");
  const [j, l, b, pj, ak, kb, titik, wkp] = await Promise.all([jaringanDi(p), lahanDi(p), bahayaDi(p), proyekDi(p), atlasKab(), kabupatenDi(p, kode), muatTitik(), muatWkp()]);
  if (jalan !== S.jalan) return;
  S.kab = kb;
  H = { p, kode, j, l, b, pj, titik, wkp, atlas: atlasTerdekat(ak, p, kode) };
  const x = sumberTek(), r = skorTitik(x);
  $("clGrid").innerHTML = [kartuWilayah(kode), kartuSumber(x), kartuJaringan(j), kartuLahan(l), kartuBahaya(b), kartuBpp(kode), kartuProyek(pj)].join("");
  el.insertAdjacentHTML("beforeend", kartuHitung(kode, H.atlas, j) + kartuSkor(r, kode) + kartuInter(j) + `<div id="clBanding"></div>` + kartuLaporan());
  pasangBanding();
  $("clInter").addEventListener("input", hitungInter);
  $("clLaporan").addEventListener("click", (e) => { const a = e.target.closest("[data-laporan]"); if (a) laporan(a.dataset.laporan); });
  pasangPilih();
  $("clKab")?.addEventListener("change", () => { S.kab = $("clKab").value; kabHasil(); nanti(gambarTek); });
  kabHasil();
}
function skorTitik(x) {
  const { kode, j, l, b } = H;
  return skorLokasi({ sumber: x.skor, jaringanKm: j.tercakup ? j.km : null, lahan: l.galat ? null : l.kelas, bahaya: b.galat ? null : b.indeks, bpp: LH_PROV.get(kode)?.bpp?.rp_kwh ?? null, bppSemua: BPP_SEMUA });
}
/* ---------- banding sampai empat titik (disimpan di perangkat; modul dimuat sesudah hasil tampil) ---------- */
function pasangBanding() {
  const wadah = $("clBanding");
  import("/cek_lokasi_banding.js").then((m) => wadah.isConnected && m.pasang(wadah, { t, N, esc, ikon, ex, sumberHtml, ambilTitik: () => {
    const x = sumberTek(), r = skorTitik(x), { p, kode, j, pj } = H;
    return { lat: p.lat, lng: p.lng, tek: S.tek, prov: NAMA_PROV.get(kode), skor: r.skor, kom: Object.fromEntries(Object.entries(r.kom).map(([k, v]) => [k, v.skor])),
      gardu_km: j.gardu?.km ?? null, saluran_km: j.saluran?.km ?? null, proyek_km: pj.daftar?.[0]?.km ?? null, tanggal: new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10) };
  } })).catch((e) => console.error(e));
}
/* hanya bagian yang bergantung pada teknologi/kabupaten; isian penaksir biaya tidak disentuh */
function gambarTek() {
  if (!H || !$("clSkor")) return;
  const x = sumberTek();
  $("clGrid").querySelector(".cl-tk-sumber").outerHTML = kartuSumber(x);
  $("clHitung").outerHTML = kartuHitung(H.kode, H.atlas, H.j);
  $("clSkor").outerHTML = kartuSkor(skorTitik(x), H.kode);
}

/* ---------- laporan pra-studi (CSV dan cetak; modul dimuat saat tombol ditekan) ---------- */
function kartuLaporan() {
  const tombol = (jenis, ik) => `<button type="button" class="jm-tbl" data-laporan="${esc(jenis)}">${ikon(ik, 16)}<span>${esc(t("cl.lap." + jenis))}</span></button>`;
  return ex({ id: "clLaporan", ikon: "daftar2", topik: t("cl.lap.ey"), judulHtml: esc(t("cl.lap.j")), subHtml: esc(t("cl.lap.sub")),
    isiHtml: `<div class="cl-aksi">${tombol("csv", "csv")}${tombol("cetak", "pdf")}</div><div id="clLapIsi" class="cl-lap"></div>` });
}
async function laporan(jenis) {
  const x = sumberTek();
  const [{ barisLaporan }, { keCsv }, { unduhBlob, cetak }] = await Promise.all([import("/cek_lokasi_laporan.js"), import("/inti/tabel_data.js"), import("/inti/aksi_ex.js")]);
  const rows = barisLaporan({ t, N, tek: S.tek, H, x, r: skorTitik(x), kab: KABUPATEN.find((k) => k.kode === S.kab), prov: NAMA_PROV.get(H.kode), bpp: LH_PROV.get(H.kode)?.bpp,
    tgl: { atlas: ATLAS.meta.diperbarui, angin: H.titik?.sumber?.find((s) => s.id === "angin-kab")?.tanggal, potensi: LH.dibangun_pada, wkp: H.wkp?.meta?.diperbarui, proyek: H.pj.tanggal, hari: new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10), alamat: location.href } });
  if (jenis === "csv") return unduhBlob(new Blob([keCsv(rows, bahasa())], { type: "text/csv;charset=utf-8" }), `meti-pra-studi-${S.tek}-${H.p.lat}_${H.p.lng}.csv`);
  $("clLapIsi").innerHTML = `<table><thead><tr>${rows[0].map((v) => `<th scope="col">${esc(v)}</th>`).join("")}</tr></thead><tbody>${rows.slice(1).map((r) => `<tr>${r.map((v) => `<td>${esc(v)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  cetak($("clLaporan"));
}
function kabHasil() {
  const el = $("clKabHasil"), k = KABUPATEN.find((x) => x.kode === S.kab);
  if (!el) return;
  el.innerHTML = k ? `<span class="jm-pil jm-pil-info">${ikon("berlian", 14)}<span>${esc(t("cl.kab.radar", { skor: N(k.skor, 1) }))}</span></span> <a class="jm-tbl jm-tbl-kecil" href="/radar">${ikon("berlian", 14)}<span>${esc(t("cl.taut.radar"))}</span></a><small class="cl-bantu">${esc(t("cl.kab.catatan"))}</small>` : "";
}

/* ---------- peta ---------- */
const warna = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim() || "gray";
const gelap = () => (document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")) === "dark";
const gaya = () => "https://tiles.openfreemap.org/styles/" + (gelap() ? "dark" : "positron");
const titikGeo = () => ({ type: "FeatureCollection", features: S.lat == null ? [] : [{ type: "Feature", geometry: { type: "Point", coordinates: [S.lng, S.lat] }, properties: {} }] });
function perbaruiPenanda(geser) {
  if (!peta || !petaSiap) return;
  peta.getSource("cl")?.setData(titikGeo());
  if (geser) peta.easeTo({ center: [S.lng, S.lat], zoom: Math.max(peta.getZoom(), 7), duration: 400 });
}
function pasangLapisan() {
  const il = rapikanPeta(peta);
  peta.addSource("cl", { type: "geojson", data: titikGeo() });
  peta.addLayer({ id: "cl-halo", type: "circle", source: "cl", paint: { "circle-radius": 16, "circle-color": warna("--accent"), "circle-opacity": 0.2 } }, il || undefined);
  peta.addLayer({ id: "cl-titik", type: "circle", source: "cl", paint: { "circle-radius": 8, "circle-color": warna("--accent"), "circle-stroke-color": gelap() ? "#0b1726" : "#ffffff", "circle-stroke-width": 3 } }, il || undefined);
  pasangBatas(peta, warna, il, "cl-halo");
}
function bukaPeta() {
  muatMapLibre($("clKanvas")).then(() => {
    peta = new maplibregl.Map({ container: "clKanvas", style: gaya(), bounds: BATAS_ID, minZoom: 2, maxZoom: 14, dragRotate: false, pitchWithRotate: false, attributionControl: false });
    peta.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-left");
    peta.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");
    peta.on("style.load", () => { pasangLapisan(); petaSiap = true; });
    new ResizeObserver(() => peta.resize()).observe($("clKanvas"));
    peta.once("idle", () => { peta.resize(); if (S.lat != null) perbaruiPenanda(true); });
    peta.on("click", (e) => { const p = titikSah(e.lngLat.lat, e.lngLat.lng); if (p) setTitik(p.lat, p.lng); });
    peta.getCanvas().style.cursor = "crosshair";
    new MutationObserver(() => { petaSiap = false; peta.setStyle(gaya()); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  }).catch(() => { $("clKanvas").innerHTML = `<div class="jm-kosong">${ikon("peringatan", 32)}<p>${esc(t("cl.peta.galat"))}</p></div>`; });
}

/* ---------- mulai ---------- */
bukaPeta();
{
  const q = new URLSearchParams(location.search), py = bacaProyek();
  /* ?prov= tanpa koordinat (tautan dari /potensi): titik ibu kota provinsi, sama dengan titik atlas */
  const { p, ibu } = titikAwal(q, py, ATLAS_PROV);
  if (p) setTitik(p.lat, p.lng);
  else if (ibu) { S.dariProv = ibu.provinsi; setTitik(ibu.titik.lat, ibu.titik.lng, { geser: true }); }
}
document.addEventListener("jm:bahasa", () => location.reload());
