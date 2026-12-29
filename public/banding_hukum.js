/* Banding dua peraturan (G45-802 sampai 804), subtab "Bandingkan" di Pustaka hukum. Tautan berbagi: #hbd=<id lama>:<id baru>.
   Teks pasal adalah data luar: hanya masuk lewat textContent dan createTextNode, tidak pernah lewat innerHTML.
   INP: tombol berubah seketika; pasal digambar bergiliran dalam irisan 8 ms, jadi dokumen berpasal ratusan tidak membekukan layar.
   data-no-ist: bunyi peraturan tidak disisipi tautan kamus (inti/istilah.js), yang juga memakan ratusan ms pada dokumen besar.
   Hanya teks di katalog hukum/ yang dibandingkan (keputusan Q-17 bawaan: draf konsultasi tidak ikut). */
import { t, angka } from "/i18n.js";
import { esc, ikon, api, nanti, hantuHtml, kosongHtml, galatHtml } from "/inti/umum.js";
import { pilihHtml, exHtml } from "/inti/komponen.js";
import { bedaTeks, pasangPasal, pasalHilang, statusPasal, ringkasDokumen, urutPasal } from "/inti/beda_teks.js";

const IRIS_MS = 8;
const PIL = { tambah: "jm-pil-ok", ubah: "jm-pil-warn", cabut: "jm-pil-bad", tetap: "" };
const S = { a: "", b: "", mode: "dua", gilir: 0, pasangan: [], nama: ["", ""], kini: -1 };
let K = null, akar = null;   // K = { kat, nama } dari hukum_isi.js
const el = (id) => document.getElementById(id);
const jeda = () => (globalThis.scheduler?.yield ? scheduler.yield() : new Promise((ok) => setTimeout(ok)));
const hashBd = (a, b) => `#hbd=${encodeURIComponent(a)}:${encodeURIComponent(b)}`;

function bentuk() {
  const opsi = (kosong) => [["", t(kosong), "buku"], ...K.kat.dok.map((d) => [d.id, `${K.nama(d)}: ${d.judul}`, "palu"])];
  const segHtml = (v, kunci) => `<button type="button" data-mode="${esc(v)}" aria-pressed="${esc(S.mode === v)}">${esc(t(kunci))}</button>`;
  akar.innerHTML = `<div class="hk-panel">${exHtml({ id: "ex-banding", ikon: "banding", topik: t("hbd.ey"), judulHtml: esc(t("hbd.j")), subHtml: esc(t("hbd.sub")),
    isiHtml: `<div class="hbd-pilih jm-cetak-sembunyi"><div class="hbd-medan"><span class="hbd-lbl">${esc(t("hbd.lama"))}</span>${pilihHtml({ id: "hbdA", ikon: "buku", label: t("hbd.lama"), opsi: opsi("hbd.pilih_lama"), nilai: S.a })}</div>
      <button type="button" class="jm-tbl" id="hbdTukar">${ikon("balik", 16)}<span>${esc(t("hbd.tukar"))}</span></button>
      <div class="hbd-medan"><span class="hbd-lbl">${esc(t("hbd.baru"))}</span>${pilihHtml({ id: "hbdB", ikon: "buku", label: t("hbd.baru"), opsi: opsi("hbd.pilih_baru"), nilai: S.b })}</div></div>
      <div id="hbdKep" class="hk-bd hbd-kep" hidden><h3 id="hbdJudul"></h3><p class="hk-sub" id="hbdCatatan"></p><ul class="hbd-ringkas" id="hbdRingkas" aria-live="polite"></ul>
        <div class="hbd-alat jm-cetak-sembunyi"><div class="jm-seg" role="group" aria-label="${esc(t("hbd.mode"))}" id="hbdMode">${segHtml("dua", "hbd.mode.dua")}${segHtml("gabung", "hbd.mode.gabung")}</div>
          <button type="button" class="jm-tbl" id="hbdHanya" aria-pressed="false">${ikon("jenis", 16)}<span>${esc(t("hbd.hanya"))}</span></button>
          <button type="button" class="jm-tbl" id="hbdLoncat">${ikon("panah-kanan", 16)}<span>${esc(t("hbd.loncat"))}</span></button>
          <button type="button" class="jm-tbl" id="hbdCetak" data-jm-aksi="pdf">${ikon("pdf", 16)}<span>${esc(t("hbd.cetak"))}</span></button></div>
        <p class="hk-bd-leg"><ins><span aria-hidden="true">+</span> ${esc(t("rgb.leg.tambah"))}</ins><del><span aria-hidden="true">-</span> ${esc(t("rgb.leg.hapus"))}</del></p></div>
      <div id="hbdIsi" class="hk-bd hbd-isi" data-no-ist data-mode="${esc(S.mode)}">${kosongHtml("hbd.mulai")}</div>` })}</div>`;
}

/* satu baris teks beda: sisi "lama" memuat sama + hapus, "baru" memuat sama + tambah, "gabung" memuat semuanya */
function teksBeda(ops, sisi) {
  const p = document.createElement("p"); p.className = "hk-bd-t";
  for (const o of ops) {
    if (o.j === "sama") { p.append(document.createTextNode(o.s + " ")); continue; }
    if (sisi !== "gabung" && (o.j === "tambah") !== (sisi === "baru")) continue;
    const x = document.createElement(o.j === "tambah" ? "ins" : "del"), tanda = document.createElement("span");
    tanda.textContent = o.j === "tambah" ? "+" : "-"; tanda.className = "hk-bd-tanda"; tanda.setAttribute("aria-hidden", "true");
    x.append(tanda, document.createTextNode(o.s)); p.append(x, document.createTextNode(" "));
  }
  return p;
}
function kolom(sisi, ops, kosong) {
  const k = document.createElement("div"), l = document.createElement("span");
  k.className = "hbd-k"; l.className = "hbd-lbl"; l.textContent = S.nama[sisi === "lama" ? 0 : 1];
  if (ops) k.append(l, teksBeda(ops, sisi));
  else { const p = document.createElement("p"); p.className = "hk-sub"; p.textContent = t(kosong); k.append(l, p); }
  return k;
}
function pasalEl(p, i) {
  const a = document.createElement("article"), h = document.createElement("h3"), pil = document.createElement("span");
  a.className = "hk-seg hbd-p"; a.id = "hbd-p-" + i; a.dataset.st = p.st; a.tabIndex = -1;
  h.textContent = t("rgb.pasal", { n: p.pasal }); pil.className = "jm-pil " + PIL[p.st]; pil.textContent = t("hbd.st." + p.st); h.append(" ", pil);
  a.append(h);
  if (p.st === "tetap") { a.append(teksBeda([{ j: "sama", s: p.baru }], "gabung")); return a; }
  p.ops ??= bedaTeks(p.lama ?? "", p.baru ?? "");
  if (S.mode === "gabung") { a.append(teksBeda(p.ops, "gabung")); return a; }
  const dua = document.createElement("div"); dua.className = "hbd-dua";
  dua.append(kolom("lama", p.lama == null ? null : p.ops, "hbd.tak_lama"), kolom("baru", p.baru == null ? null : p.ops, "hbd.tak_baru"));
  a.append(dua);
  return a;
}

/* gambar semua pasal bergiliran; gilir baru (pasangan lain, ganti mode) membatalkan yang lama */
async function gambar() {
  if (!S.pasangan.length) return;   // pasangan sedang diganti: banding() yang akan menggambar
  const gilir = ++S.gilir, isi = el("hbdIsi");
  isi.dataset.mode = S.mode; isi.setAttribute("aria-busy", "true"); isi.replaceChildren();
  let i = 0;
  while (i < S.pasangan.length) {
    const mulai = performance.now(), potong = document.createDocumentFragment();
    while (i < S.pasangan.length && performance.now() - mulai < IRIS_MS) { potong.append(pasalEl(S.pasangan[i], i)); i++; }
    isi.append(potong);
    await jeda();
    if (gilir !== S.gilir || !isi.isConnected) return;
  }
  isi.removeAttribute("aria-busy");
}

async function banding() {
  const gilir = ++S.gilir, isi = el("hbdIsi"), kep = el("hbdKep");
  kep.hidden = true; S.pasangan = []; S.kini = -1; isi.removeAttribute("aria-busy");
  if (!S.a || !S.b) { isi.innerHTML = kosongHtml("hbd.mulai"); return; }
  if (S.a === S.b) { isi.innerHTML = kosongHtml("hbd.sama"); return; }
  isi.innerHTML = hantuHtml(4);
  let lama, baru;
  try { [lama, baru] = await Promise.all([S.a, S.b].map((id) => api("/api/hukum/dok?id=" + encodeURIComponent(id)))); }
  catch (e) { if (gilir === S.gilir) isi.innerHTML = e.status === 503 ? kosongHtml("hk.belum") : e.status === 404 ? kosongHtml("rgb.tak_ada") : galatHtml(e.kode, true); return; }
  if (gilir !== S.gilir) return;
  /* peraturan perubahan hanya memuat pasal yang diubahnya: pasal lain tetap berlaku. Selain itu dua dokumen dibandingkan utuh. */
  const perubahan = K.kat.relasi.some((r) => r.dari === S.b && r.ke === S.a && r.jenis === "mengubah");
  const { pasangan, tetap } = pasangPasal(lama.segmen, baru.segmen);
  S.pasangan = perubahan ? pasangan : [...pasangan, ...pasalHilang(lama.segmen, baru.segmen)].sort((x, y) => urutPasal(x.pasal, y.pasal));
  for (const p of S.pasangan) p.st = statusPasal(p);
  if (!S.pasangan.length) { isi.innerHTML = kosongHtml("rgb.kosong"); return; }
  S.nama = [K.nama(lama.dok), K.nama(baru.dok)];
  const r = ringkasDokumen(S.pasangan, perubahan ? tetap : 0);
  el("hbdJudul").textContent = t("hbd.judul", { lama: S.nama[0], baru: S.nama[1] });
  el("hbdCatatan").textContent = t(perubahan ? "hbd.cat.perubahan" : "hbd.cat.utuh", { lama: S.nama[0], baru: S.nama[1], n: angka(tetap) });
  el("hbdRingkas").replaceChildren(...["ubah", "tambah", "cabut", "tetap"].map((k) => {
    const li = document.createElement("li"), b = document.createElement("b"), s = document.createElement("span");
    li.dataset.st = k; b.textContent = angka(r[k]); s.textContent = t("hbd.r." + k); li.append(b, s);
    return li;
  }));
  el("hbdLoncat").disabled = !(r.ubah + r.tambah + r.cabut);
  kep.hidden = false;
  await gambar();
}

function loncat() {
  const n = S.pasangan.length;
  for (let k = 1; k <= n; k++) {
    const i = (S.kini + k) % n;
    if (S.pasangan[i].st === "tetap") continue;
    const a = el("hbd-p-" + i);
    if (!a) return;   // belum tergambar: giliran berikutnya
    S.kini = i;
    a.focus({ preventScroll: true });
    a.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    return;
  }
}

function pasang() {
  akar.addEventListener("change", (e) => {
    if (e.target.id !== "hbdA" && e.target.id !== "hbdB") return;
    const a = el("hbdA").value, b = el("hbdB").value;
    if (a && b) location.hash = hashBd(a, b); else { S.a = a; S.b = b; nanti(banding); }
  });
  akar.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.id === "hbdTukar") { if (S.a && S.b) location.hash = hashBd(S.b, S.a); else { [S.a, S.b] = [S.b, S.a]; el("hbdA").value = S.a; el("hbdB").value = S.b; } }
    else if (b.dataset.mode && b.dataset.mode !== S.mode) {
      S.mode = b.dataset.mode;
      for (const x of el("hbdMode").children) x.setAttribute("aria-pressed", String(x === b));   // chrome urgent
      nanti(gambar);
    } else if (b.id === "hbdHanya") {
      const ya = b.getAttribute("aria-pressed") !== "true";
      b.setAttribute("aria-pressed", String(ya)); el("hbdIsi").toggleAttribute("data-hanya", ya);   // hanya CSS, tanpa menggambar ulang
    } else if (b.id === "hbdLoncat") loncat();   // Cetak: data-jm-aksi="pdf" ditangani inti/aksi_ex.js (kop, kaki, sisa halaman disembunyikan)
  });
}

/** Dipanggil tab "Bandingkan" tiap kali dibuka atau hash berubah. */
export async function muatBanding(panel, konteks) {
  K = konteks; akar = panel;
  const kat = K.kat.byId, [a = "", b = ""] = (new URLSearchParams(location.hash.replace(/^#h/, "")).get("bd") || "").split(":");
  const baruA = kat.has(a) ? a : "", baruB = kat.has(b) ? b : "", sudah = !!akar.firstElementChild;
  if (sudah && baruA === S.a && baruB === S.b && (S.pasangan.length || !a)) return;
  S.a = baruA; S.b = baruB;
  if (!sudah) { bentuk(); pasang(); } else { el("hbdA").value = S.a; el("hbdB").value = S.b; }
  await banding();
}
