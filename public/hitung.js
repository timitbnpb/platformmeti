/* /hitung: galeri dan pandu dua pertanyaan. Kode dan data tiap alat baru dimuat saat alatnya dibuka (/hitung/mesin.js).
   Deep link /hitung#<id> dan /hitung#<id>?<isian>. */
import { mulaiHalaman } from "/inti/kepala.js";
import { bahasaData, t } from "/i18n.js";
import { esc, ikon, hantuHtml, nanti } from "/inti/umum.js";
import { tampilGalat } from "/analisis.js";
import { urutkan } from "/hitung/nalar.js";
import { PADANAN } from "/alat/padanan.js";

/* Satu-satunya daftar alat (galeri dan pandu). Kartu tampil bila public/hitung/alat/<id>.js sudah ada. */
const ALAT = [
  { id: "plts-rumah", ikon: "tek-surya", kelompok: "atap", untuk: ["rumah"], tujuan: ["tagihan-turun"] },
  { id: "plts-usaha", ikon: "pabrik", kelompok: "atap", untuk: ["usaha", "pabrik"], tujuan: ["tagihan-turun", "emisi-turun"] },
  { id: "plts-darat", ikon: "panel-surya", kelompok: "pembangkit", untuk: ["pengembang", "investor"], tujuan: ["jual-listrik", "emisi-turun"] },
  { id: "plts-terapung", ikon: "air-energi", kelompok: "pembangkit", untuk: ["pengembang", "investor", "pemda"], tujuan: ["jual-listrik"] },
  { id: "pompa-surya", ikon: "panel-surya", kelompok: "pakai", untuk: ["desa", "usaha", "rumah"], tujuan: ["tanpa-pln", "tagihan-turun"] },
  { id: "pltmh", ikon: "hidro", kelompok: "pembangkit", untuk: ["desa", "pengembang", "pemda"], tujuan: ["tanpa-pln", "jual-listrik"] },
  { id: "pltb", ikon: "angin", kelompok: "pembangkit", untuk: ["pengembang", "investor"], tujuan: ["jual-listrik", "emisi-turun"] },
  { id: "pltp", ikon: "panas-bumi", kelompok: "pembangkit", untuk: ["pengembang", "investor", "pemda"], tujuan: ["jual-listrik", "rencana-daerah"] },
  { id: "biogas", ikon: "bioenergi", kelompok: "bio", untuk: ["desa", "usaha", "pabrik"], tujuan: ["olah-limbah", "tagihan-turun"] },
  { id: "biomassa", ikon: "tek-bio", kelompok: "bio", untuk: ["pabrik", "pengembang"], tujuan: ["jual-listrik", "olah-limbah"] },
  { id: "sampah", ikon: "sampah-energi", kelompok: "bio", untuk: ["pemda", "pengembang", "investor"], tujuan: ["olah-limbah", "jual-listrik"] },
  { id: "desa-mandiri", ikon: "desa", kelompok: "sistem", untuk: ["desa", "pemda"], tujuan: ["tanpa-pln"] },
  { id: "baterai", ikon: "baterai", kelompok: "sistem", untuk: ["pabrik", "usaha", "pengembang"], tujuan: ["tagihan-turun", "tanpa-pln"] },
  { id: "bauran-daerah", ikon: "wilayah", kelompok: "sistem", untuk: ["pemda"], tujuan: ["rencana-daerah", "emisi-turun"] },
  { id: "kendaraan", ikon: "mobil", kelompok: "pakai", untuk: ["usaha", "rumah", "pemda"], tujuan: ["tagihan-turun", "emisi-turun"] },
  { id: "panas-industri", ikon: "industri", kelompok: "pakai", untuk: ["pabrik", "usaha"], tujuan: ["tagihan-turun", "emisi-turun"] },
  { id: "hemat-energi", ikon: "beliung", kelompok: "pakai", untuk: ["rumah", "usaha", "pabrik"], tujuan: ["tagihan-turun", "emisi-turun"] },
  { id: "hidrogen", ikon: "hidrogen", kelompok: "pakai", untuk: ["pabrik", "pengembang", "investor"], tujuan: ["emisi-turun", "jual-listrik"] },
  { id: "pendanaan", ikon: "kartu", kelompok: "uang", untuk: ["investor", "pengembang", "pemda", "pabrik", "usaha"], tujuan: ["jual-listrik", "tagihan-turun"] },
  { id: "karbon", ikon: "karbon", kelompok: "uang", untuk: ["pengembang", "investor", "pabrik", "pemda"], tujuan: ["emisi-turun"] },
  { id: "sroi", ikon: "suka", kelompok: "uang", untuk: ["desa", "pemda", "investor", "pengembang", "usaha"], tujuan: ["tanpa-pln", "olah-limbah", "rencana-daerah", "emisi-turun"] },
  { id: "tarif", ikon: "palu", kelompok: "uang", untuk: ["pengembang", "investor", "pemda"], tujuan: ["jual-listrik"] },
];
const SIAPA = ["rumah", "usaha", "pabrik", "desa", "pengembang", "pemda", "investor"];
const TUJUAN = ["tagihan-turun", "tanpa-pln", "jual-listrik", "olah-limbah", "emisi-turun", "rencana-daerah"];

const $ = (id) => document.getElementById(id);
let umum, ada = new Set(), siapa = "", tujuan = "", terbuka = null, urutan = 0;
const tt = (k, p) => { const s = umum[bahasaData()]?.[k] ?? umum.id[k] ?? k; return p ? s.replace(/\{(\w+)\}/g, (m, n) => p[n] ?? m) : s; };

const tanyaHtml = (nama, daftar, nilai) => `<fieldset class="hit-tanya"><legend>${esc(tt("pandu." + nama))}</legend>${daftar.map((v) => `<button type="button" class="jm-chip" data-${esc(nama)}="${esc(v)}" aria-pressed="${esc(v === nilai)}">${esc(tt(`pandu.${nama}.${v}`))}</button>`).join("")}</fieldset>`;

function kartu() {
  const daftar = urutkan(ALAT.filter((a) => ada.has(a.id)), siapa, tujuan);
  $("hit-kartu").innerHTML = daftar.map((a) => {
    const alasan = a.skor ? tt(a.cocokTujuan && a.cocokSiapa ? "alasan.dua" : a.cocokTujuan ? "alasan.tujuan" : "alasan.siapa", { siapa: siapa && tt("pandu.siapa." + siapa), tujuan: tujuan && tt("pandu.tujuan." + tujuan) }) : "";
    return `<li><a class="jm-petak hit-item${a.skor ? " hit-cocok" : ""}" href="#${esc(a.id)}">${ikon(a.ikon, 28)}<h3>${esc(tt(`alat.${a.id}.nama`))}</h3><p>${esc(tt(`alat.${a.id}.ringkas`))}</p>${alasan ? `<p class="hit-alasan">${esc(alasan)}</p>` : ""}</a></li>`;
  }).join("");
}

function teksHalaman() {
  document.querySelectorAll("[data-k]").forEach((e) => { e.textContent = tt(e.dataset.k); });
  document.title = tt("judul.halaman");
  $("ubin").innerHTML = [["kalkulator", ada.size, "ubin.alat"], ["daftar2", 7, "ubin.tahap"], ["wilayah", 38, "ubin.prov"]]
    .map(([ik, n, k]) => `<a class="jm-kh-ub" href="#hit-kartu"><span class="jm-kpi-ik">${ikon(ik, 20)}</span><p class="jm-kh-angka"><b>${esc(n)}</b></p><p class="jm-kh-lbl">${esc(tt(k))}</p></a>`).join("");
}

function galeri() {
  $("isi").onclick = (e) => {
    const b = e.target.closest("[data-siapa],[data-tujuan]");
    if (!b) return;
    const nama = b.dataset.siapa ? "siapa" : "tujuan", v = b.dataset[nama], baru = b.getAttribute("aria-pressed") !== "true";
    for (const x of b.parentElement.querySelectorAll("button")) x.setAttribute("aria-pressed", baru && x === b);
    if (nama === "siapa") siapa = baru ? v : ""; else tujuan = baru ? v : "";
    nanti(kartu);
  };
  $("isi").oninput = null;
  $("isi").innerHTML = `<section class="hit-pandu">${tanyaHtml("siapa", SIAPA, siapa)}${tanyaHtml("tujuan", TUJUAN, tujuan)}</section><ul class="hit-galeri" id="hit-kartu"></ul><p class="jm-bantu">${esc(tt("perkiraan"))}</p><section id="hit-panduan" aria-labelledby="hit-panduan-j"></section>`;
  kartu();
  panduanGaleri();
}

/* Panduan per energi (data/panduan_energi.json): dimuat sesudah galeri tampil, tidak menahan kartu alat */
let energi = null;
async function panduanGaleri() {
  try { energi ??= (await (await fetch("/data/panduan_energi.json")).json()).energi; } catch { return; }
  const el = $("hit-panduan"), b = bahasaData();
  if (el) el.innerHTML = `<h2 id="hit-panduan-j">${esc(t("pe.galeri.judul"))}</h2><p class="jm-bantu">${esc(t("pe.galeri.ket"))}</p><ul class="hit-galeri">${energi.map((e) => `<li><a class="jm-petak hit-item" href="#panduan-${esc(e.id)}">${ikon(e.ikon, 28)}<h3>${esc(e.nama[b] ?? e.nama.id)}</h3><p>${esc(e.ringkas[b] ?? e.ringkas.id)}</p></a></li>`).join("")}</ul>`;
}

/* tautan ke /alat: kalkulator cepat untuk topik alat yang terbuka, atau seluruh Kotak alat */
function cepat() {
  const a = PADANAN[location.hash.slice(1).split("?")[0]]?.[0];
  $("cepat").innerHTML = `<a class="jm-tbl" href="${esc(a ? `/alat?a=${a}` : "/alat")}">${ikon("tablet", 16)} ${esc(tt(a ? "cepat.topik" : "cepat.semua"))}</a>`;
}

async function ikutiHash() {
  const [id, query = ""] = location.hash.slice(1).split("?"), n = ++urutan, hidup = () => n === urutan;
  terbuka = null;
  cepat();
  const pandu = id.startsWith("panduan-") ? id.slice(8) : "";
  $("isi").onclick = $("isi").oninput = $("isi").onkeydown = null;
  if (!pandu && !ada.has(id)) { galeri(); return; }
  $("isi").innerHTML = hantuHtml(6);
  try {
    const { bukaAlat } = pandu ? {} : await import("/hitung/mesin.js"), { bukaPanduan } = pandu ? await import("/hitung/panduan.js") : {};
    if (!hidup()) return;
    terbuka = pandu ? await bukaPanduan($("isi"), pandu, { umum, hidup }) : await bukaAlat($("isi"), id, query, { umum, ada, hidup });
    if (hidup()) $("isi").scrollIntoView({ block: "start" });
  } catch (e) {
    console.error(e);
    if (hidup()) tampilGalat($("isi"), () => ikutiHash());
  }
}

(async () => {
  await mulaiHalaman();
  $("isi").innerHTML = hantuHtml(5);
  try {
    const r = await fetch("/data/hitung/_umum.json");
    if (!r.ok) throw new Error("umum");
    umum = await r.json();
    // ponytail: satu HEAD per alat supaya modul yang menyusul muncul sendiri; ganti daftar tetap bila ke-20 sudah ada
    await Promise.all(ALAT.map(async (a) => { if ((await fetch(`/hitung/alat/${a.id}.js`, { method: "HEAD" })).ok) ada.add(a.id); }));
  } catch { tampilGalat($("isi"), () => location.reload()); return; }
  // /hitung?alat=<id> membuka alat yang sama dengan /hitung#<id>
  const qa = new URLSearchParams(location.search).get("alat");
  if (qa && !location.hash && /^[a-z0-9-]+$/.test(qa)) history.replaceState(null, "", "/hitung#" + qa);
  teksHalaman();
  addEventListener("hashchange", ikutiHash);
  document.addEventListener("jm:bahasa", () => { teksHalaman(); cepat(); if (terbuka) terbuka.bahasaBaru(); else galeri(); });
  ikutiHash();
})();
