/* Tombol mengambang di semua halaman untuk akun yang masuk. Panelnya dua mode: "Tanya halaman ini" (/inti/tanya_hal.js) dan chat ke admin (migrasi 0016).
   Klik orang membuka Tanya (atau chat bila ada balasan baru); .click() dari halaman lain ("hubungi sekretariat") tetap membuka chat.
   Pembaruan: polling 20 detik HANYA saat panel terbuka dan tab terlihat. INP: panel dan tombol berubah seketika, data menyusul lewat nanti(). */
import { t, tanggalDariUnix, jam } from "/i18n.js";
import { esc, api, nanti } from "/inti/umum.js";
import { MAKS_ISI, gelembungHtml, periksaBerkas, kirimForm, kunciGalat } from "/inti/pesan_umum.js";

const IK_PESAN = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12.5h5"/></svg>';
const IK_TUTUP = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const IK_KEMBALI = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m15 6-6 6 6 6"/></svg>';
const IK_KIRIM = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/></svg>';
const IK_KLIP = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m21 11-9 9a6 6 0 0 1-8.5-8.5l9-9a4 4 0 0 1 5.7 5.7l-9 9a2 2 0 0 1-2.8-2.8l8.3-8.3"/></svg>';
const CEPAT = [["koreksi", "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"], ["keanggotaan", "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"], ["teknis", "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4"], ["umum", "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"]];
const ikCepat = (d) => `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;
const POLING_MS = 20000;
const waktu = (w) => `${tanggalDariUnix(w)} ${jam(w)}`;

export function pasangPesan() {
  if (document.getElementById("psFab")) return;
  if (!document.querySelector('link[href="/pesan.css"]')) document.head.insertAdjacentHTML("beforeend", '<link rel="stylesheet" href="/pesan.css">');
  document.body.insertAdjacentHTML("beforeend", `<button type="button" class="psn-fab" id="psFab" aria-haspopup="dialog" aria-expanded="false" aria-controls="psPn">${IK_PESAN}<span class="psn-fab-l">${esc(t("thal.fab"))}</span><span class="psn-lencana" id="psLencana" hidden></span></button>
    <section class="psn-pn" id="psPn" role="dialog" aria-modal="false" aria-labelledby="psJudul" hidden></section>`);
  const fab = document.getElementById("psFab"), pn = document.getElementById("psPn"), lencana = document.getElementById("psLencana");
  const S = { buka: false, view: "daftar", utas: null, timer: null, n: 0, galat: "" };

  const setBelum = (n) => { S.n = n; lencana.textContent = n > 99 ? "99+" : String(n); lencana.hidden = !n; fab.setAttribute("aria-label", n ? t("thal.fab_belum", { n }) : t("thal.judul")); };
  setBelum(0);
  const muatBelum = () => api("/api/pesan").then((d) => setBelum(d.belum || 0)).catch(() => {});
  muatBelum();

  const kepala = (judul, kembali, sub) => `<div class="psn-kep">${kembali ? `<button type="button" class="psn-ik" data-aksi="kembali" aria-label="${esc(t("ps.kembali"))}">${IK_KEMBALI}</button>` : `<span class="psn-kep-ik">${IK_PESAN}</span>`}<div class="psn-kep-t"><h2 id="psJudul">${esc(judul)}</h2>${sub ? `<p>${esc(sub)}</p>` : ""}</div><button type="button" class="psn-ik" data-aksi="tutup" aria-label="${esc(t("ps.tutup"))}">${IK_TUTUP}</button></div>`;
  const pilStatus = (s) => `<span class="psn-pil psn-pil-${esc(s)}">${esc(t("ps.status." + s))}</span>`;
  const formHtml = (baru) => `<form class="psn-form" id="psForm" novalidate>
      ${baru ? `<input type="hidden" id="psTopik" name="topik" value="umum">` : ""}
      <div class="psn-komposer"><label class="sr" for="psIsi">${esc(t("ps.tulis"))}</label><textarea id="psIsi" name="isi" maxlength="${MAKS_ISI}" placeholder="${esc(t("ps.tulis"))}" required></textarea>
      <div class="psn-baris"><label class="psn-lampir" for="psBerkas" title="${esc(t("ps.lampir"))}">${IK_KLIP}<span class="sr">${esc(t("ps.lampir"))}</span></label><input class="sr" type="file" id="psBerkas" accept="image/png,image/jpeg,image/gif,image/webp,application/pdf"><span class="psn-file" id="psNamaBerkas"></span><span class="psn-sp"></span><span class="psn-hitung" id="psHitung">0/${MAKS_ISI}</span><button type="submit" class="jm-tbl jm-tbl-utama jm-tbl-kecil" id="psKirim">${IK_KIRIM}<span>${esc(t("ps.kirim"))}</span></button></div>
    </div><p class="psn-galat" role="alert" id="psGalat">${esc(S.galat)}</p>
    </form>`;

  const modeHtml = (aktif) => `<div class="psn-chip-baris psn-mode" role="group" aria-label="${esc(t("thal.mode"))}">${["tanya", "pesan"].map((m) => `<button type="button" class="psn-chip" data-mode="${esc(m)}" aria-pressed="${esc(m === aktif)}">${esc(t("thal.m." + m))}</button>`).join("")}</div>`;
  async function gambarTanya() {
    S.view = "tanya";
    pn.innerHTML = `${kepala(t("thal.judul"), false, t("thal.sub"))}${modeHtml("tanya")}<div class="psn-isi" id="psTanya"></div>`;
    const wadah = pn.querySelector("#psTanya");
    try { (await import("/inti/tanya_hal.js")).pasangTanyaHal(wadah); }
    catch { wadah.innerHTML = `<p class="psn-galat">${esc(t("ps.err.umum"))}</p>`; }
  }

  async function gambarDaftar() {
    S.view = "daftar";
    pn.innerHTML = `${kepala(t("ps.judul"), false, t("ps.kep_sub"))}${modeHtml("pesan")}<div class="psn-isi" id="psIsiBox" aria-live="polite"><div id="psDaf"><p class="psn-sub">${esc(t("jm.memuat"))}</p></div><div class="psn-cepat"><span class="psn-cepat-l">${esc(t("ps.baru"))}</span><div class="psn-chip-baris" role="group" aria-label="${esc(t("ps.topik"))}">${CEPAT.map(([k, d]) => `<button type="button" class="psn-chip" data-topik="${k}" aria-pressed="${k === "umum"}">${ikCepat(d)}<span>${esc(t("ps.cepat." + k))}</span></button>`).join("")}</div></div><a class="jm-tbl jm-tbl-kecil" href="/saran">${esc(t("ps.saran"))}</a></div>${formHtml(true)}`;
    await segarDaftar();
  }
  async function segarDaftar() {
    try {
      const d = await api("/api/pesan");
      setBelum(d.belum || 0);
      if (S.view !== "daftar") return;
      const daf = pn.querySelector("#psDaf");
      if (!daf) return;
      daf.innerHTML = d.utas.length
        ? `<ul class="psn-daftar">${d.utas.map((u) => `<li><button type="button" class="psn-utas${u.dibaca_akun ? "" : " belum"}" data-utas="${esc(u.id)}"><span class="psn-utas-a"><b>${esc(t("ps.topik." + u.topik))}</b>${pilStatus(u.status)}</span><span class="psn-utas-t">${esc(u.terakhir_dari === "admin" ? t("ps.admin") + ": " : "")}${esc(u.terakhir || "")}</span><span class="psn-g-meta">${esc(waktu(u.diubah))}</span></button></li>`).join("")}</ul>`
        : `<div class="psn-kosong"><span class="psn-kosong-ik">${IK_PESAN}</span><p>${esc(t("ps.kosong"))}</p></div>`;
    } catch { const daf = pn.querySelector("#psDaf"); if (daf) daf.innerHTML = `<p class="psn-galat">${esc(t("ps.err.umum"))}</p>`; }
  }

  async function gambarUtas(id, awal) {
    S.view = "utas"; S.utas = id; S.galat = "";
    if (awal) pn.innerHTML = `${kepala(t("ps.judul"), true)}<div class="psn-isi"><p class="psn-sub">${esc(t("jm.memuat"))}</p></div>`;
    try {
      const d = await api("/api/pesan/" + encodeURIComponent(id));
      if (S.view !== "utas" || S.utas !== id) return;
      const dibaca = d.utas.dibaca_admin === 1;
      const urut = d.pesan;
      const terakhirAkun = urut.toReversed().find((m) => m.dari === "akun");
      const daftar = urut.map((m) => gelembungHtml(m, {
        nama: m.dari === "admin" ? t("ps.admin") : t("ps.saya"), waktu: waktu(m.waktu),
        status: m === terakhirAkun ? t(dibaca ? "ps.dibaca" : "ps.terkirim") : "",
        url: m.lampiran ? `/api/pesan/${encodeURIComponent(id)}/berkas/${encodeURIComponent(m.id)}` : "",
      })).join("");
      const lama = pn.querySelector(".psn-isi"), dekat = !lama || lama.scrollHeight - lama.scrollTop - lama.clientHeight < 80;
      const teksSimpan = pn.querySelector("#psIsi")?.value || "";
      pn.innerHTML = `${kepala(t("ps.topik." + d.utas.topik), true)}<div class="psn-isi" aria-live="polite"><div class="psn-baris">${pilStatus(d.utas.status)}</div><ul class="psn-pesan">${daftar}</ul></div>${formHtml(false)}${d.utas.status === "selesai" ? `<p class="psn-tutup-info">${esc(t("ps.selesai_info"))}</p>` : ""}`;
      pn.querySelector("#psIsi").value = teksSimpan;
      pn.querySelector("#psHitung").textContent = `${teksSimpan.length}/${MAKS_ISI}`;
      const kotak = pn.querySelector(".psn-isi");
      if (awal || dekat) kotak.scrollTop = kotak.scrollHeight;
      muatBelum();
    } catch (e) { if (awal) pn.innerHTML = `${kepala(t("ps.judul"), true)}<div class="psn-isi"><p class="psn-galat">${esc(t("ps.err.umum"))}</p></div>`; }
  }

  function mulaiPoling() {
    clearInterval(S.timer);
    S.timer = setInterval(() => {
      if (!S.buka || document.hidden) return;
      if (S.view === "daftar") segarDaftar(); else if (S.view === "utas") gambarUtas(S.utas, false);
    }, POLING_MS);
  }
  function tutup() { S.buka = false; clearInterval(S.timer); pn.hidden = true; fab.setAttribute("aria-expanded", "false"); fab.focus(); }
  function bukaPanel(mode) {
    S.buka = true; pn.hidden = false; fab.setAttribute("aria-expanded", "true"); // chrome urgent
    pn.innerHTML = `${kepala(t(mode === "tanya" ? "thal.judul" : "ps.judul"), false)}<div class="psn-isi"><p class="psn-sub">${esc(t("jm.memuat"))}</p></div>`;
    mulaiPoling();
    nanti(() => (mode === "tanya" ? gambarTanya() : gambarDaftar()));
  }
  document.addEventListener("visibilitychange", () => { if (S.buka && !document.hidden) { if (S.view === "daftar") segarDaftar(); else if (S.view === "utas") gambarUtas(S.utas, false); } });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && S.buka) tutup(); });
  fab.addEventListener("click", (e) => (S.buka ? tutup() : bukaPanel(e.isTrusted && !S.n ? "tanya" : "pesan")));
  /* tautan lonceng "/saya#pesan": buka panel pesan, lalu buang jangkarnya supaya lonceng berikutnya berlaku lagi */
  const dariJangkar = () => {
    if (location.hash !== "#pesan") return;
    history.replaceState(null, "", location.pathname + location.search);
    bukaPanel("pesan");
  };
  addEventListener("hashchange", dariJangkar);
  dariJangkar();
  // Di ponsel tombol menyingkir saat menggulir turun supaya tidak menutupi isi; muncul lagi saat naik.
  let y0 = scrollY;
  addEventListener("scroll", () => {
    if (Math.abs(scrollY - y0) < 8) return;
    fab.classList.toggle("psn-fab-turun", scrollY > y0 && scrollY > 80 && !S.buka);
    y0 = scrollY;
  }, { passive: true });

  pn.addEventListener("click", (e) => {
    const b = e.target.closest("[data-aksi],[data-utas],[data-topik],[data-mode]");
    if (!b) return;
    if (b.dataset.mode) { // chrome sinkron, isi menyusul
      for (const c of pn.querySelectorAll("[data-mode]")) c.setAttribute("aria-pressed", String(c === b));
      return void nanti(() => (b.dataset.mode === "tanya" ? gambarTanya() : gambarDaftar()));
    }
    if (b.dataset.topik) { // chrome sinkron: pilih topik, fokus ke kotak tulis
      for (const c of pn.querySelectorAll("[data-topik]")) c.setAttribute("aria-pressed", String(c === b));
      pn.querySelector("#psTopik").value = b.dataset.topik; pn.querySelector("#psIsi").focus(); return;
    }
    if (b.dataset.utas) return void nanti(() => gambarUtas(b.dataset.utas, true));
    if (b.dataset.aksi === "tutup") tutup();
    else if (b.dataset.aksi === "kembali") nanti(gambarDaftar);
  });
  pn.addEventListener("input", (e) => { if (e.target.id === "psIsi") pn.querySelector("#psHitung").textContent = `${e.target.value.length}/${MAKS_ISI}`; });
  pn.addEventListener("change", (e) => {
    if (e.target.id !== "psBerkas") return;
    const f = e.target.files[0], k = periksaBerkas(f);
    pn.querySelector("#psGalat").textContent = k ? t(k) : "";
    if (k) e.target.value = "";
    pn.querySelector("#psNamaBerkas").textContent = k || !f ? "" : f.name;
  });
  pn.addEventListener("submit", async (e) => {
    if (e.target.id !== "psForm") return; // formulir Tanya punya penangannya sendiri
    e.preventDefault();
    const f = e.target, isi = f.elements.isi.value.trim(), berkas = f.elements.berkas?.files[0] || document.getElementById("psBerkas")?.files[0] || null;
    const g = pn.querySelector("#psGalat"), tbl = pn.querySelector("#psKirim");
    if (!isi) return void (g.textContent = t("ps.err.isi"));
    const kb = periksaBerkas(berkas); if (kb) return void (g.textContent = t(kb));
    tbl.disabled = true; tbl.querySelector("span").textContent = t("ps.mengirim"); g.textContent = "";
    const r = await kirimForm("/api/pesan", { isi, topik: f.elements.topik?.value, utas: S.view === "utas" ? S.utas : "", berkas });
    if (!r.ok) { g.textContent = t(kunciGalat(r.status)); tbl.disabled = false; tbl.querySelector("span").textContent = t("ps.kirim"); return; }
    nanti(() => gambarUtas(r.data.utas_id, true));
  });
}
