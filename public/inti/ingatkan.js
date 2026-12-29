/* "Ingatkan saya" dan pengaturan pengingat (RUANG-ACARA-WILAYAH.md R-9, R-10). Dipakai /kalender dan /acara/<kode>.
   bukaIngat({ kode, nama }): satu dialog berisi (bila ada kode) tambah ke Google Calendar dan berkas ICS, lalu saluran pengingat, langganan kalender, dan pengingat terakhir.
   Saluran yang belum disediakan server (tidak ada di `tersedia`) tetap tampil dengan tanda "Belum aktif"; pilihan disimpan tetapi tidak pernah disebut terkirim.
   INP: sakelar berubah seketika (kotak centang bawaan), simpan menyusul lewat fetch. Teks ikut berganti saat jm:bahasa. */
import { t, tanggal, tanggalDariUnix } from "/i18n.js";
import { api, esc, ikon, hantuHtml, galatTeks, pesanHtml } from "/inti/umum.js";

const SALURAN = [["situs", "lonceng"], ["surel", "surel"], ["wa", "whatsapp"]];
let nomor = 0;

/** Tombol pemicu. kode kosong = pengaturan saja. */
export const tombolIngatHtml = (kode = "", kelas = "jm-tbl") => `<button type="button" class="${esc(kelas)}" data-ingat="${esc(kode)}">${ikon("lonceng", 18)}<span>${esc(t(kode ? "ing.tombol" : "ing.atur"))}</span></button>`;

export function bukaIngat({ kode = "", nama = "" } = {}) {
  const d = document.createElement("dialog"), id = "ing" + ++nomor;
  d.className = "jm-dlg ing-dlg"; d.setAttribute("aria-labelledby", id);
  let S = null, acara = null, galat = "", tautan = "", pesan = null;

  const pilBelumHtml = () => `<span class="jm-pil jm-pil-warn">${esc(t("ing.belum_aktif"))}</span>`;
  const acaraHtml = () => (!kode ? "" : `<section class="ing-bag"><h3>${esc(nama || t("ing.acara_ini"))}</h3>${acara === null ? hantuHtml(1)
    : acara ? `<p class="jm-bantu">${esc(t("ing.kalender_ket"))}</p><div class="jm-aksi ing-aksi">
        <a class="jm-tbl jm-tbl-utama" href="${esc(acara.google)}" target="_blank" rel="noopener noreferrer">${ikon("kalender-bintang", 18)}<span>${esc(t("ing.google"))}</span></a>
        <a class="jm-tbl" href="${esc(acara.ics)}" download>${ikon("unduh", 18)}<span>${esc(t("ing.ics"))}</span></a></div>`
      : `<p class="jm-bantu">${esc(t("ing.belum_jadwal"))}</p>`}</section>`);
  const saluranHtml = () => `<section class="ing-bag"><h3>${esc(t("ing.saluran"))}</h3><p class="jm-bantu">${esc(t("ing.saluran_ket"))}</p><ul class="ing-saluran">${SALURAN.map(([s, ik]) => {
    const aktif = S.tersedia.includes(s);
    return `<li><label class="jm-cek"><input type="checkbox" data-saluran="${esc(s)}"${S.atur[s] ? " checked" : ""}><span>${ikon(ik, 18)}<b>${esc(t("ing.s." + s))}</b></span></label>${aktif ? "" : pilBelumHtml()}
      <p class="jm-bantu">${esc(t(aktif ? "ing.d." + s : "ing.belum_aktif_ket"))}</p>
      ${s === "wa" ? `<form class="ing-wa" data-wa novalidate><label class="sr" for="${esc(id)}wa">${esc(t("ing.nomor"))}</label><input class="jm-isian" id="${esc(id)}wa" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="${esc(t("ing.nomor_contoh"))}" value="${esc(S.atur.wa_nomor ? "+" + S.atur.wa_nomor : "")}">
        <button type="submit" class="jm-tbl">${ikon("centang", 16)}<span>${esc(t("ing.simpan_nomor"))}</span></button></form>` : ""}</li>`;
  }).join("")}</ul></section>`;
  const langgananHtml = () => `<section class="ing-bag"><h3>${esc(t("ing.langganan"))}</h3><p class="jm-bantu">${esc(t("ing.langganan_ket"))}</p>
    ${tautan ? `<div class="ing-tautan"><input class="jm-isian" type="text" readonly aria-label="${esc(t("ing.tautan"))}" value="${esc(tautan)}"><button type="button" class="jm-tbl" data-aksi="salin">${ikon("salin", 16)}<span>${esc(t("ing.salin"))}</span></button></div><p class="jm-bantu">${esc(t("ing.tautan_sekali"))}</p>` : ""}
    <div class="jm-aksi ing-aksi"><button type="button" class="jm-tbl" data-aksi="langgan">${ikon(S.atur.langganan ? "daur" : "tambah", 16)}<span>${esc(t(S.atur.langganan ? "ing.ganti" : "ing.buat"))}</span></button>
      ${S.atur.langganan ? `<button type="button" class="jm-tbl" data-aksi="matikan">${ikon("silang", 16)}<span>${esc(t("ing.matikan"))}</span></button><span class="jm-pil jm-pil-ok">${esc(t("ing.langganan_aktif"))}</span>` : ""}</div></section>`;
  const kabarHtml = () => `<section class="ing-bag"><h3>${esc(t("ing.kabar"))}</h3>${S.kabar.length ? `<ul class="ing-daftar">${S.kabar.slice(0, 8).map((k) =>
    `<li><a href="${esc(k.kode ? "/acara/" + k.kode : "/event/" + k.slug)}">${esc(k.nama)}</a><small>${esc(t("ing.j." + k.jenis))}, ${esc(tanggal(tanggalDariUnix(k.kirim_pada)))}</small></li>`).join("")}</ul>` : `<p class="jm-bantu">${esc(t("ing.kabar_kosong"))}</p>`}</section>`;
  function gambar() {
    const fokus = d.querySelector(":focus")?.dataset;
    d.innerHTML = `<div class="ing-kepala"><h2 id="${esc(id)}">${esc(t(kode ? "ing.tombol" : "ing.atur"))}</h2><button type="button" class="jm-tbl jm-tbl-kecil" data-aksi="tutup">${esc(t("jm.tutup"))}</button></div>
      ${galat ? `<div class="jm-galat" role="alert">${ikon("peringatan", 32)}<p>${esc(galatTeks(galat))}</p><button type="button" class="jm-tbl" data-aksi="ulang">${esc(t("jm.galat.ulang"))}</button></div>`
        : !S ? hantuHtml(4) : acaraHtml() + saluranHtml() + langgananHtml() + kabarHtml()}
      <div class="bo-status" aria-live="polite">${pesan ? pesanHtml(pesan[0], pesan[1]) : ""}</div>`;
    if (fokus?.saluran) d.querySelector(`[data-saluran="${fokus.saluran}"]`)?.focus();
  }
  async function muat() {
    galat = ""; gambar();
    try {
      const [s, a] = await Promise.all([api("/api/pengingat"), kode ? api(`/api/acara-ruang/${encodeURIComponent(kode)}/kalender`).catch((e) => { if (e.status === 404) return false; throw e; }) : null]);
      S = s; acara = a;
    } catch (e) { galat = e.kode || "jaringan"; }
    if (d.isConnected) gambar();
  }
  const kabari = (jenis, kunci) => { pesan = [jenis, jenis === "galat" ? galatTeks(kunci) : t(kunci)]; gambar(); };
  async function simpan(badan, berhasil) {
    try { await api("/api/pengingat", { metode: "PUT", badan }); S = { ...S, ...(await api("/api/pengingat")) }; kabari("ok", berhasil); }
    catch (e) { S = { ...S, ...(await api("/api/pengingat").catch(() => S)) }; kabari("galat", e.kode || "jaringan"); }
  }
  d.addEventListener("change", (e) => {
    const s = e.target.dataset.saluran; if (!s) return;
    const nyala = e.target.checked;
    // WhatsApp perlu nomor lebih dulu: sakelar dikembalikan dan isian nomor difokuskan
    if (s === "wa" && nyala && !S.atur.wa_nomor) { e.target.checked = false; pesan = ["galat", t("ing.perlu_nomor")]; gambar(); d.querySelector("[data-wa] input")?.focus(); return; }
    S.atur[s] = nyala ? 1 : 0;
    simpan({ [s]: nyala }, nyala && !S.tersedia.includes(s) ? "ing.tersimpan_belum" : "ing.tersimpan");
  });
  d.addEventListener("submit", (e) => {
    if (!e.target.matches("[data-wa]")) return;
    e.preventDefault();
    simpan({ nomor_wa: e.target.querySelector("input").value.trim() || null }, "ing.nomor_tersimpan");
  });
  d.addEventListener("click", async (e) => {
    const a = e.target.closest("[data-aksi]")?.dataset.aksi; if (!a) return;
    if (a === "tutup") return d.close();
    if (a === "ulang") return muat();
    if (a === "salin") return navigator.clipboard?.writeText(tautan).then(() => kabari("ok", "ing.disalin"), () => {});
    try {
      if (a === "langgan") { tautan = (await api("/api/pengingat/langganan", { metode: "POST", badan: {} })).url; S.atur.langganan = true; kabari("ok", "ing.tautan_baru"); }
      if (a === "matikan") { await api("/api/pengingat/langganan", { metode: "DELETE" }); tautan = ""; S.atur.langganan = false; kabari("ok", "ing.dimatikan"); }
    } catch (x) { kabari("galat", x.kode || "jaringan"); }
  });
  const bahasa = () => { if (pesan) pesan = null; gambar(); };
  document.addEventListener("jm:bahasa", bahasa);
  d.addEventListener("close", () => { document.removeEventListener("jm:bahasa", bahasa); d.remove(); });
  document.body.append(d); d.showModal(); muat();
  return d;
}

/** Satu pendengar untuk semua [data-ingat] di dalam akar; nama(kode) memberi judul acaranya. */
export function pasangIngat(akar = document, nama = () => "") {
  akar.addEventListener("click", (e) => { const b = e.target.closest("[data-ingat]"); if (b) bukaIngat({ kode: b.dataset.ingat, nama: nama(b.dataset.ingat) }); });
}
