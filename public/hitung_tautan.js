/* Tautan dari halaman teknologi ke alat /hitung yang cocok. Satu baris <script> per halaman; daftar dan teksnya di sini dan di _umum.json. */
import { bahasaData } from "/i18n.js";
import { esc, ikon } from "/inti/umum.js";

const PETA = {
  "/surya": ["plts-rumah", "plts-usaha", "plts-darat", "plts-terapung", "pompa-surya"],
  "/hidro": ["pltmh"],
  "/angin": ["pltb"],
  "/panas-bumi": ["pltp"],
  "/bioenergi": ["biogas", "biomassa"],
  "/sampah-energi": ["sampah"],
  "/baterai-ev": ["baterai", "kendaraan"],
  "/hidrogen": ["hidrogen"],
  "/investasi": ["pendanaan", "karbon"],
  "/desa-energi": ["desa-mandiri"],
};

const ALAT = { "/surya": "surya", "/angin": "angin", "/hidro": "air", "/panas-bumi": "panas-bumi", "/bioenergi": "bio", "/baterai-ev": "penyimpanan", "/hidrogen": "hidrogen" };
const kelompok = ALAT[location.pathname.replace(/\.html$/, "")];
const daftar = PETA[location.pathname.replace(/\.html$/, "")];
const kepala = document.querySelector(".jm-kh");
if (daftar && kepala) fetch("/data/hitung/_umum.json").then((r) => (r.ok ? r.json() : null)).then((umum) => {
  if (!umum) return;
  const nav = document.createElement("nav");
  nav.className = "jm-aksi";
  /* kunci disusun dengan join: awalan alat di sini membuat bangun.mjs ikut membawa 51 KB kamus /alat */
  const gambar = () => {
    const t = umum[bahasaData()] ?? umum.id;
    nav.setAttribute("aria-label", t["tautan.judul"]);
    nav.innerHTML = `<b>${esc(t["tautan.judul"])}</b> ` + daftar.map((id) => `<a class="jm-tbl" href="/hitung#${esc(id)}">${ikon("kalkulator", 16)} ${esc(t[["alat", id, "nama"].join(".")])}</a>`).join(" ") + (kelompok ? ` <a class="jm-tbl" href="/alat-3d?kelompok=${esc(kelompok)}">${ikon("denah", 16)} ${esc(t["tautan.alat"])}</a>` : "");
  };
  gambar();
  kepala.after(nav);
  document.addEventListener("jm:bahasa", gambar);
}).catch(() => {});
