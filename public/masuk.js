/* /masuk, /aktivasi, /ganti-sandi (JM-B06). Satu skrip, cabang menurut <body data-halaman>. */
import { fotoAttrHtml } from "/inti/foto.js";
import { t, gantiBahasa, bahasa, mulaiBahasa } from "/i18n.js";
import { SOSMED, sosmedHtml, svgSosmed } from "/inti/sosmed.js";
import { tautanAdmin } from "/inti/hubungi_admin.js";
import { api, galatTeks, amanKe, tujuanKe, pesanHtml, nanti, esc, ikon } from "/inti/umum.js";
import { IKON_TEK } from "/inti/ikon_tek.js";
import "/inti/mata_sandi.js";
import "/inti/galat_gambar.js";
import "/inti/sejajar.js";

/* Halaman akun tidak menggambar kepala situs, jadi inti/kepala.js (dan 20-an modul navigasi, cari, dan akun yang ikut terimpor)
   tidak dimuat. Empat baris di bawah setara cabang fokusAkun di mulaiHalaman(): sesi, bahasa, lalu kerangka situs dilepas.
   Kalau cabang itu berubah di inti/kepala.js, samakan di sini (dijaga tests/muat-malas.test.mjs). */
const [saya, status] = await Promise.all([api("/api/saya").catch(() => ({ masuk: false, galat: true })),
  // hanya /masuk: tombol Google digambar bersama isi lain (tidak menggeser halaman); lewat 1,5 detik, halaman tampil tanpa tombol itu
  document.body.dataset.halaman === "masuk" ? fetch("/api/status", { signal: AbortSignal.timeout?.(1500) }).then((r) => r.json()).catch(() => ({})) : {}]);
await mulaiBahasa(saya.bahasa);
document.documentElement.classList.add("jm-fokus-akun");
/* server memastikan tidak ada sesi (habis, dicabut, baru keluar, atau akun akan berganti): KTA offline, cache, dan service worker akun sebelumnya
   dihapus dari perangkat ini (sama dengan mulaiHalaman di inti/kepala.js). Impor malas: hanya bila memang ada yang terpasang. */
if (saya.masuk === false && !saya.galat) navigator.serviceWorker?.getRegistration().then((r) => r && import("/inti/pwa.js").then((m) => m.bersihkanPerangkat())).catch(() => {});
for (const id of ["kepala", "kaki", "pita", "subnav"]) document.getElementById(id)?.remove();
const halaman = document.body.dataset.halaman;
// penanda untuk inti/kepala.js: halaman pertama sesudah masuk (sandi, TOTP, atau Google) memeriksa tur pengenalan sekali, di mana pun mendaratnya
if (halaman === "masuk" && !saya.masuk) try { sessionStorage.setItem("jm-tur-cek", "1"); } catch { /* tanpa penyimpanan: tur tetap tampil di beranda */ }
const params = new URLSearchParams(location.search);
const ke = params.get("ke") ? tujuanKe(params.get("ke"), location.hash) : "/saya"; // tanpa tujuan: halaman pertama setelah masuk = METI untuk saya
const $ = (id) => document.getElementById(id);
const form = $("form");
const pesan = $("pesan");
const kirim = $("kirim");
const MIN = 12, MAKS = 128;

const MI = "https://metiires.or.id";
// kerangka bersama tiga halaman akun: logo + bahasa, panggung kanan, kaki tipis (teks lewat data-i18n)
document.querySelector(".jm-ig-isi").insertAdjacentHTML("afterbegin", `<a href="${MI}" class="jm-ig-logo" aria-label="METI"><img src="/img/logo-meti-vertikal.png" alt="METI" width="105" height="144"></a>`);
$("atas").innerHTML = `<div class="jm-ig-bahasa" role="group" aria-label="${t("masuk.bahasa")}">${[["id", "Bahasa Indonesia", "id"], ["zh", "中文", "cn"], ["en", "English", "gb"]].map(([b, n, f]) => `<button type="button" data-b="${b}" aria-label="${n}" title="${n}" aria-pressed="${bahasa() === b}"><img src="/img/bendera/${f}.svg" alt="" width="24" height="24"></button>`).join("")}</div>`;
$("atas").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-b]"); if (!b) return;
  for (const x of $("atas").querySelectorAll("button[data-b]")) x.setAttribute("aria-pressed", String(x === b));
  nanti(() => gantiBahasa(b.dataset.b, { masuk: saya.masuk }));
});
/* satu pita per teknologi: [berkas, ikon IKON_TEK, kunci label, kunci lokasi, pencipta, lisensi, kunci judul kredit] (sama dengan img/beranda/KREDIT.md) */
const PITA = [
  ["surya-cirata", "surya", "beranda.tek.surya", "beranda.foto.surya", "indonesiagoid", "beranda.foto.lis.pd"],
  ["bayu-sidrap", "bayu", "beranda.tek.bayu", "beranda.foto.bayu", "USAID Indonesia", "beranda.foto.lis.pd"],
  ["hidro-saguling", "hidro", "beranda.tek.hidro", "beranda.foto.hidro", "NFarras", "CC BY-SA 4.0"],
  ["panas-bumi-sibayak", "panas-bumi", "beranda.tek.panas-bumi", "beranda.foto.panas-bumi", "Kenrick95", "CC BY-SA 3.0"],
  ["bioenergi-sawit", "bioenergi", "beranda.tek.bioenergi", "beranda.foto.bioenergi", "Ojiribeka Chidera", "CC BY-SA 4.0"],
];
const pitaHtml = () => PITA.map(([f, ik, lab, lok, pencipta, lis], i) => {
  const lisensi = lis.startsWith("beranda") ? t(lis) : lis;
  return `<div class="jm-pg-pita"><img ${fotoAttrHtml(`/img/beranda/${f}.webp`, "(min-width:900px) 400px, 240px")} alt="" width="800" height="600" loading="${i ? "lazy" : "eager"}" decoding="async"><span class="jm-pg-pil">${IKON_TEK[ik]}<span>${esc(t(lab))}</span><small>${esc(t(lok))}</small></span><button type="button" class="jm-pg-info" aria-expanded="false" aria-controls="kr-${Number(i)}" aria-label="${esc(t("tn.kredit.judul"))}">i</button><p class="jm-pg-kredit" id="kr-${Number(i)}" hidden>${esc(t("tn.kredit.baris", { judul: t(lok), pencipta, lisensi }))}</p></div>`;
}).join("");
$("panggung").innerHTML = `<div class="jm-pg-pitas">${pitaHtml()}</div>
`;
const spriteHtml = (nama, u = 18) => `<svg viewBox="0 0 24 24" width="${Number(u)}" height="${Number(u)}" aria-hidden="true" focusable="false"><use href="/img/ikon.svg#i-${esc(nama)}"/></svg>`;
/* kontak resmi METI (metiires.or.id, sama dengan KONTAK di inti/kepala.js); telepon tidak ada di sumber resmi */
const KONTAK = [
  ["jm.kaki.kantor", "PSW Tower, Lt.\u00a02, Jl. Pangeran Antasari No.\u00a075, Jakarta Selatan\u00a012150", spriteHtml("lokasi"), "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent("PSW Tower, Jl. Pangeran Antasari No. 75, Jakarta Selatan")],
  ["jm.kaki.surel", "meti.ires@gmail.com", spriteHtml("surel"), "mailto:meti.ires@gmail.com"],
  ["jm.kaki.situs", "www.metiires.or.id", svgSosmed("web", 18), "https://www.metiires.or.id"],
];
const kontakHtml = () => `<ul class="jm-kt">${KONTAK.map(([k, v, ik, u]) => `<li><a href="${esc(u)}"${u.startsWith("http") ? ' target="_blank" rel="noopener noreferrer"' : ""}><span class="jm-kt-ubin">${ik}</span><span><small data-i18n="${esc(k)}">${esc(t(k))}</small><b>${esc(v)}</b></span></a></li>`).join("")}<li class="jm-kt-sos"><small data-i18n="sos.profil.j">${esc(t("sos.profil.j"))}</small><div class="jm-ig-sosial">${sosmedHtml(SOSMED, 18)}</div></li></ul>`;
// satu blok di bawah kartu masuk: kontak dan media sosial, lalu satu baris tautan dan hak cipta
$("kaki-akun").innerHTML = kontakHtml() + `<nav><a href="${MI}/about" target="_blank" rel="noopener noreferrer" data-i18n="masuk.k_tentang">${esc(t("masuk.k_tentang"))}</a><a href="${MI}/policy" target="_blank" rel="noopener noreferrer" data-i18n="masuk.k_privasi">${esc(t("masuk.k_privasi"))}</a><small>&copy; 2026 METI</small></nav>`;

// titik info kredit foto: satu popover terbuka; klik di luar atau Escape menutup
const tutupKredit = () => { for (const b of $("panggung").querySelectorAll(".jm-pg-info[aria-expanded=true]")) { b.setAttribute("aria-expanded", "false"); b.nextElementSibling.hidden = true; b.closest(".jm-pg-pita").classList.remove("buka"); } };
$("panggung").addEventListener("click", (e) => {
  const b = e.target.closest(".jm-pg-info"); const buka = b && b.getAttribute("aria-expanded") !== "true";
  tutupKredit();
  if (buka) { b.setAttribute("aria-expanded", "true"); b.nextElementSibling.hidden = false; b.closest(".jm-pg-pita").classList.add("buka"); }
});
document.addEventListener("click", (e) => { if (!e.target.closest("#panggung")) tutupKredit(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") tutupKredit(); });

/* "Hubungi admin": satu tautan (WhatsApp bila ADMIN_WA terisi, surel bila kosong) untuk tiga halaman akun; ikut berganti bahasa */
const adminHtml = () => { const a = tautanAdmin(t("masuk.admin_judul"), t("masuk.admin_pesan")); return `<a class="jm-tbl jm-tbl-admin" id="admin" href="${esc(a.href)}"${a.ikon === "whatsapp" ? ' target="_blank" rel="noopener noreferrer"' : ""}>${spriteHtml(a.ikon)}<span data-i18n="masuk.admin">${esc(t("masuk.admin"))}</span></a>`; };
document.querySelector(".jm-ig-isi").insertAdjacentHTML("beforeend", adminHtml());
document.addEventListener("jm:bahasa", () => { $("admin").href = tautanAdmin(t("masuk.admin_judul"), t("masuk.admin_pesan")).href; });

// pesan: ikon + teks + tombol tutup; galat di /masuk menyarankan "Lupa sandi?"
const IKX = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>';
// teks = fungsi, supaya pesan yang sedang tampil ikut berganti saat bahasa diganti
let pesanKini = null;
const tampilPesan = (jenis, teks) => {
  pesanKini = [jenis, teks];
  pesan.innerHTML = pesanHtml(jenis, teks());
  const kotak = pesan.firstElementChild;
  if (jenis === "galat" && halaman === "masuk" && $("lupa")) kotak.querySelector("span").insertAdjacentHTML("beforeend", ` <button type="button" class="jm-tautan jm-pesan-lupa" data-lupa>${t("masuk.lupa")}</button>`);
  kotak.insertAdjacentHTML("beforeend", `<button type="button" class="jm-pesan-tutup" aria-label="${t("masuk.tutup_pesan")}">${IKX}</button>`);
};
document.addEventListener("jm:bahasa", () => { if (pesan.firstElementChild && pesanKini) tampilPesan(...pesanKini); });
pesan.addEventListener("click", (e) => {
  if (e.target.closest(".jm-pesan-tutup")) pesan.replaceChildren();
  else if (e.target.closest("[data-lupa]")) { pesan.replaceChildren(); if ($("lupa").getAttribute("aria-expanded") !== "true") $("lupa").click(); $("lupa").scrollIntoView({ block: "center" }); }
});
const sibuk = (ya) => {
  kirim.disabled = ya;
  kirim.setAttribute("aria-busy", String(ya));
  const lab = kirim.querySelector("[data-i18n]") || kirim;
  lab.textContent = ya ? t("jm.memuat") : t(lab.dataset.i18n);
};

// tombol mata di tiap isian sandi (aria-pressed); tombol dibuat di sini, ikon SVG tanpa inline style
const MATA = '<svg class="jm-mata-buka" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg><svg class="jm-mata-tutup" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.9 17.9A10.9 10.9 0 0 1 12 19c-6.5 0-10-7-10-7a18 18 0 0 1 5-5.9M9.9 5.2A9.7 9.7 0 0 1 12 5c6.5 0 10 7 10 7a18 18 0 0 1-2.2 3.2M1 1l22 22"/></svg>';
for (const i of form.querySelectorAll('input[type="password"]')) {
  const b = document.createElement("button");
  b.type = "button"; b.className = "jm-mata"; b.setAttribute("aria-pressed", "false");
  b.setAttribute("aria-label", t("masuk.tampil")); b.innerHTML = MATA;
  b.addEventListener("click", () => {
    const ya = b.getAttribute("aria-pressed") !== "true";
    b.setAttribute("aria-pressed", String(ya));
    i.type = ya ? "text" : "password";
  });
  i.insertAdjacentElement("afterend", b);
}
// label mengambang: kelas .terisi sebagai cadangan CSS (autofill peramban, ganti type lewat tombol mata)
const tandai = (i) => i.closest(".jm-ambang")?.classList.toggle("terisi", i.value !== "");
for (const i of form.querySelectorAll(".jm-ambang .jm-isian")) {
  const t2 = () => tandai(i);
  i.addEventListener("input", t2); i.addEventListener("change", t2); i.addEventListener("animationstart", t2);
  new MutationObserver(t2).observe(i, { attributes: true, attributeFilter: ["type"] });
  t2(); setTimeout(t2, 400); setTimeout(t2, 1200);
}
// "Lupa sandi": panel penjelasan (alur surel belum ada; hubungi Admin)
const lupa = $("lupa");
if (lupa) lupa.addEventListener("click", () => {
  const buka = lupa.getAttribute("aria-expanded") !== "true";
  lupa.setAttribute("aria-expanded", String(buka));
  $("lupa-isi").hidden = !buka;
});

/* Cek sandi baru di klien; server tetap yang berwenang (KPV §4). Mengembalikan kunci galat atau "". */
function cekBaru(baru, ulang, lama) {
  if (baru.length < MIN) return "sandi.pendek";
  if (baru.length > MAKS) return "sandi.panjang";
  if (baru !== ulang) return "sandi.beda";
  if (lama !== undefined && baru === lama) return "sandi.sama_lama";
  return "";
}

async function kirimForm(fn) {
  pesan.replaceChildren();
  sibuk(true);
  try { await fn(); } catch (e) {
    if (e.name !== "AbortError") tampilPesan("galat", () => galatTeks(e.kode || "umum") + (halaman === "aktivasi" && e.kode !== "jaringan" ? " " + t("aktivasi.petunjuk") : ""));
    sibuk(false);
  }
  // sukses: tombol tetap terkunci (navigasi sedang jalan atau formulir sudah disembunyikan)
}

if (halaman === "masuk") {
  // persetujuan kebijakan privasi: diingat per peramban; tombol Masuk dan Google tampak nonaktif sampai dicentang
  const setuju = $("setuju"), KS = "meti_privasi";
  try { setuju.checked ||= localStorage.getItem(KS) === "1"; } catch (e) {} // ||=: centang yang dibuat sebelum skrip ini siap tidak dihapus
  const segarkan = () => {
    for (const b of document.querySelectorAll("#kirim, .jm-tbl-google")) b.setAttribute("aria-disabled", String(!setuju.checked));
    try { setuju.checked ? localStorage.setItem(KS, "1") : localStorage.removeItem(KS); } catch (e) {}
    if (setuju.checked) pesan.replaceChildren();
  };
  setuju.addEventListener("change", segarkan);
  document.addEventListener("click", (e) => { if (!setuju.checked && e.target.closest(".jm-tbl-google")) { e.preventDefault(); tampilPesan("galat", () => t("masuk.setuju_perlu")); } });
  // Masuk dengan Google: tampil hanya bila server menyatakan aktif
  if (status.google) kirim.insertAdjacentHTML("afterend", `<div class="jm-atau" role="separator"><span data-i18n="masuk.atau">${t("masuk.atau")}</span></div><a class="jm-tbl jm-tbl-google" href="/api/masuk/google?ke=${encodeURIComponent(ke)}"><svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true" focusable="false"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg><span data-i18n="masuk.google">${t("masuk.google")}</span></a>`);
  segarkan();
  // baru saja aktivasi di tab ini: surelnya terisi, tinggal sandi
  try { const s = sessionStorage.getItem("jm.surel"); if (s) { sessionStorage.removeItem("jm.surel"); $("surel").value = s; tandai($("surel")); $("sandi").focus(); } } catch (e) { /* diketik sendiri */ }
  // tamu yang dialihkan ke sini: sebut halaman yang dimintanya dan cara mendapat akun
  if (!saya.masuk && params.get("ke")) import("/inti/peta_situs.js").then(({ SEMUA, kodeHal }) => {
    const jalur = new URL(ke, location.origin).pathname, hal = SEMUA.find((x) => x.jalur === jalur) || SEMUA.find((x) => jalur.startsWith(x.jalur + "/"));
    const gambar = () => { $("ke").innerHTML = `<div class="jm-pesan">${ikon("kunci")}<span>${esc(hal ? t("masuk.ke", { nama: t("ps.h." + kodeHal(hal.jalur)) }) : t("masuk.ke_umum"))} <a href="/daftar">${esc(t("masuk.daftar"))}</a></span></div>`; };
    gambar(); document.addEventListener("jm:bahasa", gambar);
  }).catch(() => {});
  if (saya.masuk && params.get("keluar") === "1") { // tombol Keluar gagal di tengah jalan: ulangi sekali, jangan tampilkan "sudah masuk"
    await api("/api/keluar", { metode: "POST" }).catch(() => {});
    location.replace("/masuk?keluar=2");
  } else if (saya.masuk) {
    form.hidden = true;
    $("sudah").hidden = false;
    $("lanjut").href = ke;
  }
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!setuju.checked) return tampilPesan("galat", () => t("masuk.setuju_perlu"));
    const surel = $("surel").value.trim();
    const sandi = $("sandi").value;
    if (!surel || !sandi) return tampilPesan("galat", () => t("masuk.kosong"));
    kirimForm(async () => {
      const d = await api("/api/masuk", { metode: "POST", badan: { surel, sandi } });
      if (d && d.perlu_totp) return langkahDua(d.tiket);
      location.assign(d && d.wajib_ganti ? "/ganti-sandi?ke=" + encodeURIComponent(ke) : ke);
    });
  });
  kirim.disabled = false; // terkunci di HTML sampai penangan submit terpasang: tanpa itu peramban mengirim formulir sendiri

  /* ---------- langkah kedua (TOTP, opt-in): tiket dari /api/masuk, atau dari fragmen #totp= sesudah Google ----------
     Satu isian (bukan enam kotak) dengan autocomplete="one-time-code" dan inputmode="numeric"; petunjuk di ATAS isian.
     Server menjawab 401 seragam untuk kode salah dan tiket habis, jadi "waktu habis" dinilai dari umur tiket di layar (5 menit). */
  const form2 = $("form2"), pesan2 = $("pesan2"), kirim2 = $("kirim2"), cara = $("cara"), kartu = document.querySelector(".jm-ig-isi");
  const L2 = { tiket: "", sejak: 0, pulih: false }, UMUR_TIKET = 5 * 60e3;
  const habis = () => Date.now() - L2.sejak > UMUR_TIKET;
  const isian2 = () => $(L2.pulih ? "pulih" : "kode");
  const sibuk2 = (ya) => { kirim2.disabled = ya; kirim2.setAttribute("aria-busy", String(ya)); kirim2.firstElementChild.textContent = t(ya ? "jm.memuat" : "totp.m.lanjut"); };
  let pesan2Kini = null;
  document.addEventListener("jm:bahasa", () => { if (pesan2.firstElementChild && pesan2Kini) pesan2.innerHTML = pesanHtml("galat", pesan2Kini()); });
  const galat2 = (teks) => { const el = isian2(); pesan2Kini = teks; pesan2.innerHTML = pesanHtml("galat", teks()); el.setAttribute("aria-invalid", "true"); el.focus(); el.select(); };
  const pilihCara = (pulih) => {
    L2.pulih = pulih;
    $("medan-kode").hidden = pulih; $("medan-pulih").hidden = !pulih;
    cara.dataset.i18n = pulih ? "totp.m.ke_kode" : "totp.m.ke_pulih"; cara.textContent = t(cara.dataset.i18n);
    pesan2.replaceChildren();
    for (const id of ["kode", "pulih"]) { $(id).value = ""; $(id).setAttribute("aria-invalid", "false"); }
    isian2().focus();
  };
  function langkahDua(tiket) {
    L2.tiket = tiket; L2.sejak = Date.now();
    kartu.dataset.langkah = "2"; form.hidden = true; form2.hidden = false;
    sibuk2(false); pilihCara(false);
  }
  function langkahSatu(kunciPesan) {
    L2.tiket = "";
    delete kartu.dataset.langkah; form2.hidden = true; form.hidden = false;
    sibuk(false); $("sandi").value = ""; tandai($("sandi"));
    if (kunciPesan) tampilPesan("galat", () => t(kunciPesan)); else pesan.replaceChildren();
    $(($("surel").value ? "sandi" : "surel")).focus();
  }
  cara.addEventListener("click", () => pilihCara(!L2.pulih));
  $("ulang").addEventListener("click", () => langkahSatu());
  form2.addEventListener("input", (e) => { if (e.target.getAttribute("aria-invalid") === "true") { e.target.setAttribute("aria-invalid", "false"); pesan2.replaceChildren(); } });
  form2.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nilai = L2.pulih ? $("pulih").value.trim() : $("kode").value.replace(/\D/g, "");
    if (L2.pulih ? !nilai : nilai.length !== 6) return galat2(() => t(L2.pulih ? "totp.m.g_pulih_kosong" : "totp.m.g_kosong"));
    if (habis()) return langkahSatu("totp.m.g_habis");
    pesan2.replaceChildren(); sibuk2(true);
    try {
      const d = await api("/api/masuk/totp", { metode: "POST", badan: { tiket: L2.tiket, [L2.pulih ? "pemulihan" : "kode"]: nilai } });
      const tujuan = d && d.ke ? amanKe(d.ke) : ke;
      location.assign(d && d.wajib_ganti ? "/ganti-sandi?ke=" + encodeURIComponent(tujuan) : tujuan); // tombol tetap terkunci: navigasi sedang jalan
    } catch (er) {
      sibuk2(false);
      if (er.status === 401 && habis()) return langkahSatu("totp.m.g_habis");
      galat2(() => er.status === 429 ? t("totp.m.g_laju") : er.status === 503 ? t("totp.m.g_layanan") : er.status === 401 || er.status === 422 ? t(L2.pulih ? "totp.m.g_pulih_salah" : "totp.m.g_salah") : galatTeks(er.kode || "umum"));
    }
  });
  // Google: tiket hanya di fragmen (tidak terkirim ke server), langsung dibuang dari bilah alamat dan riwayat
  const tiketG = /^#totp=([0-9a-f]{64})$/.exec(location.hash)?.[1];
  if (location.hash.startsWith("#totp=")) history.replaceState(null, "", location.pathname + location.search);
  if (tiketG && !saya.masuk) langkahDua(tiketG);
  // galat balik dari Google lewat ?galat=
  const galatG = params.get("galat");
  if (params.get("keluar")) tampilPesan("ok", () => t("masuk.sudah_keluar"));
  if (/^google_[a-z_]+$/.test(galatG || "") && t("masuk." + galatG) !== "masuk." + galatG) tampilPesan("galat", () => t("masuk." + galatG));
} else if (halaman === "aktivasi") {
  // token dari ?token= atau #t=; langsung dihapus dari bilah alamat supaya tidak tersimpan di riwayat
  const hash = new URLSearchParams(location.hash.slice(1));
  // disimpan di sessionStorage (hanya tab ini) sampai aktivasi berhasil, supaya muat ulang tidak menghilangkan tautannya
  const KT = "jm.aktivasi";
  let token = hash.get("t") || hash.get("token") || params.get("token") || "";
  try { if (token) sessionStorage.setItem(KT, token); else token = sessionStorage.getItem(KT) || ""; } catch (e) { /* tanpa penyimpanan: perilaku lama */ }
  try { const u = new URL(location.href); u.searchParams.delete("token"); u.hash = ""; history.replaceState(null, "", u); } catch (e) {}
  if (!token) tampilPesan("galat", () => t("aktivasi.tanpa_token"));
  // undangan akun dari admin: tandai tautannya sudah dibuka (jawaban server selalu sama, gagal pun tidak mengganggu)
  else if (/^[0-9a-f]{64}$/.test(token)) api("/api/aktivasi/dibuka", { metode: "POST", badan: { token } }).catch(() => {});
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const baru = $("baru").value;
    const salah = cekBaru(baru, $("ulang").value);
    if (salah) return tampilPesan("galat", () => t(salah));
    kirimForm(async () => {
      const { surel } = await api("/api/aktivasi", { metode: "POST", badan: { token, sandi: baru } });
      try { sessionStorage.removeItem(KT); if (surel) sessionStorage.setItem("jm.surel", surel); } catch (e) { /* abaikan */ }
      $("selesai-surel").textContent = surel || "";
      form.hidden = true;
      $("selesai").hidden = false;
    });
  });
  kirim.disabled = !token;
} else if (halaman === "ganti-sandi") {
  if (!saya.masuk) location.replace("/masuk?ke=" + encodeURIComponent("/ganti-sandi"));
  else form.hidden = false;
  $("lanjut").href = ke;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const lama = $("lama").value;
    const baru = $("baru").value;
    const salah = cekBaru(baru, $("ulang").value, lama);
    if (salah) return tampilPesan("galat", () => t(salah));
    kirimForm(async () => {
      await api("/api/ganti-sandi", { metode: "POST", badan: { lama, baru } });
      form.hidden = true;
      $("selesai").hidden = false;
    });
  });
  kirim.disabled = false;
}
