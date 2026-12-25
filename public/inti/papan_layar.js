// Tampilan "Papan saya" di /ruang-analisis: urutkan (tombol dan seret), ukuran kartu, papan bernama, catatan, bagikan, cetak A4.
import { t, angka } from "/i18n.js";
import { esc, ikon, nanti, debounce } from "/inti/umum.js";
import { pilihHtml } from "/inti/komponen.js";
import { kabar } from "/inti/aksi_ex.js";
import { kartuAnalisis } from "/inti/analisis_kartu.js";
import * as P from "/inti/papan.js";
import { sumberAnalisis } from "/inti/papan_sumber.js";

const LEBAR = [1, 2, 3];
const namaPapan = (p) => p.nama || t("ra.papan");
const tombolHtml = (aksi, ik, teks) => `<button type="button" class="jm-tbl jm-tbl-kecil" data-papan="${esc(aksi)}">${ikon(ik, 16)}<span>${esc(teks)}</span></button>`;
const ikonTombolHtml = (aksi, ik, teks, mati = false) => `<button type="button" class="ra-ik" data-papan="${esc(aksi)}" title="${esc(teks)}" aria-label="${esc(teks)}"${mati ? " disabled" : ""}>${ikon(ik, 16)}</button>`;

const selHtml = (id, lebar, i, n) => `<div class="ra-butir" data-id="${esc(id)}" data-lebar="${esc(lebar)}">
  <div class="ra-alat"><span class="ra-seret" draggable="true" title="${esc(t("ra.seret"))}" aria-hidden="true">${ikon("daftar", 16)}</span>
  ${ikonTombolHtml("naik", "panah-kiri", t("ra.naik"), i === 0)}${ikonTombolHtml("turun", "panah-kanan", t("ra.turun"), i === n - 1)}
  <button type="button" class="ra-chip" data-papan="lebar">${esc(t("ra.lebar." + lebar))}</button></div>
  <div class="ra-sel"></div><p class="ra-sumber"></p></div>`;

/** Gambar papan ke wadah. K = katalog analisis. Mengembalikan { bintang() } untuk peristiwa jm:papan. */
export function papanSaya(wadah, K, { pameran }) {
  let kol = P.muat(), janji = [];
  const kenal = new Map(K.map((a) => [a.id, a]));
  const ini = () => P.aktif(kol);
  const isi = () => ini().isi.filter((id) => kenal.has(id));
  const kisi = () => wadah.querySelector(".ra-papan");
  const simpan = () => { if (!P.simpan(kol)) kabar(t("ra.gagal_simpan")); };

  function gambar() {
    const p = ini(), ids = isi();
    wadah.innerHTML = `<div class="ra-bilah ra-papan-bilah">${pilihHtml({ id: "raPapan", ikon: "bintang", label: t("ra.pilih_papan"), opsi: kol.daftar.map((x) => [x.id, namaPapan(x)]), nilai: p.id })}
      <span class="ra-aksi">${tombolHtml("baru", "tambah", t("ra.papan_baru"))}${kol.daftar.length > 1 || p.nama || p.catatan || p.isi.length ? tombolHtml("hapus", "tutup", t("ra.papan_hapus")) : ""}</span></div>
      <div class="ra-isian"><label><span>${esc(t("ra.nama_papan"))}</span><input type="text" id="raNama" maxlength="60" value="${esc(p.nama)}" placeholder="${esc(t("ra.papan"))}"></label>
      <label><span>${esc(t("ra.catatan"))}</span><textarea id="raCatatan" maxlength="500" rows="2">${esc(p.catatan)}</textarea></label></div>
      <p class="jm-bantu ra-ket">${esc(t("ra.simpan_di_perangkat"))}</p>
      <div class="ra-cetak-kop"><h2>${esc(namaPapan(p))}</h2><p>${esc(p.catatan)}</p></div>
      ${ids.length ? `<div class="ra-aksi">${tombolHtml("pameran", "presentasi", t("ra.pameran"))}${tombolHtml("bagi", "bagikan", t("ra.bagi_papan"))}${tombolHtml("cetak", "pdf", t("ra.cetak"))}</div>
      <div class="ra-papan">${ids.map((id, i) => selHtml(id, LEBAR.includes(p.lebar[id]) ? p.lebar[id] : 1, i, ids.length)).join("")}</div>`
    : `<div class="jm-kosong" role="status">${ikon("bintang", 32)}<p>${esc(t("ra.papan_kosong"))}</p><button type="button" class="jm-tbl" data-aksi="reset">${esc(t("ra.semua"))}</button></div>`}`;
    janji = [...wadah.querySelectorAll(".ra-butir")].map((el) => isiKartu(el));
  }
  function isiKartu(el) {
    const id = el.dataset.id;
    return Promise.all([kartuAnalisis(id, el.querySelector(".ra-sel"), { ringkas: true }),
      sumberAnalisis(kenal.get(id)).then((s) => { el.querySelector(".ra-sumber").textContent = `${t("jm.sumber")}: ${s}`; })]);
  }
  /* simpan urutan baru lalu pindahkan simpul yang sama (grafik tidak digambar ulang) */
  function geser(id, ke) {
    const p = ini(), ids = P.pindah(isi(), id, ke), k = kisi();
    p.isi = [...ids, ...p.isi.filter((x) => !kenal.has(x))];
    simpan();
    ids.forEach((x, i) => {
      const el = k.querySelector(`[data-id="${CSS.escape(x)}"]`);
      if (k.children[i] !== el) k.insertBefore(el, k.children[i] || null);
    });
    tandaiUjung();
    wadah.querySelector("#raStatus")?.remove();
    wadah.insertAdjacentHTML("beforeend", `<p class="sr" id="raStatus" role="status">${esc(t("ra.posisi", { n: angka(ids.indexOf(id) + 1), total: angka(ids.length) }))}</p>`);
  }
  function tandaiUjung() {
    const a = [...kisi().children];
    a.forEach((el, i) => { el.querySelector('[data-papan="naik"]').disabled = i === 0; el.querySelector('[data-papan="turun"]').disabled = i === a.length - 1; });
  }

  wadah.onclick = async (e) => {
    const b = e.target.closest("[data-papan]");
    if (!b) return;
    const aksi = b.dataset.papan, el = b.closest(".ra-butir"), id = el?.dataset.id;
    if (aksi === "naik" || aksi === "turun") {
      geser(id, isi().indexOf(id) + (aksi === "naik" ? -1 : 1));
      (b.disabled ? el.querySelector('[data-papan="naik"]:not(:disabled),[data-papan="turun"]:not(:disabled)') : b)?.focus();
    } else if (aksi === "lebar") {
      const l = LEBAR[(LEBAR.indexOf(+el.dataset.lebar) + 1) % LEBAR.length];
      el.dataset.lebar = l; b.textContent = t("ra.lebar." + l); ini().lebar[id] = l; simpan();
    } else if (aksi === "baru") {
      P.tambah(kol, [], t("ra.papan_ke", { n: angka(kol.daftar.length + 1) })); simpan(); gambar(); umumkan();
    } else if (aksi === "hapus") {
      if (!confirm(t("ra.papan_hapus_tanya", { nama: namaPapan(ini()) }))) return;
      P.hapus(kol, kol.aktif); simpan(); nanti(() => { gambar(); umumkan(); });
    } else if (aksi === "bagi") {
      try { await navigator.clipboard.writeText(`${location.origin}/ruang-analisis?${P.kueriBagi(isi())}`); kabar(t("ra.tautan_disalin")); }
      catch { kabar(t("ra.gagal")); }
    } else if (aksi === "pameran") {
      pameran(isi(), namaPapan(ini()));
    } else if (aksi === "cetak") {
      await Promise.allSettled(janji);
      document.body.classList.add("ra-cetak");
      addEventListener("afterprint", () => document.body.classList.remove("ra-cetak"), { once: true });
      print();
    }
  };
  wadah.onchange = (e) => {
    if (e.target.id !== "raPapan") return;
    kol.aktif = e.target.value; simpan(); nanti(() => { gambar(); umumkan(); });
  };
  const catat = debounce(() => {
    const p = ini(), nama = wadah.querySelector("#raNama"), cat = wadah.querySelector("#raCatatan");
    if (!nama) return;
    p.nama = nama.value.trim(); p.catatan = cat.value; simpan();
    wadah.querySelector("#raPapan").selectedOptions[0].textContent = namaPapan(p);
    wadah.querySelector(".ra-cetak-kop h2").textContent = namaPapan(p);
    wadah.querySelector(".ra-cetak-kop p").textContent = p.catatan;
  }, 200);
  wadah.oninput = (e) => { if (e.target.id === "raNama" || e.target.id === "raCatatan") catat(); };

  /* seret lewat pegangan (tetikus); layar sentuh dan papan ketik memakai tombol naik dan turun */
  let diseret = null;
  wadah.ondragstart = (e) => {
    const h = e.target.closest?.(".ra-seret");
    if (!h) return;
    diseret = h.closest(".ra-butir");
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", diseret.dataset.id);
    e.dataTransfer.setDragImage(diseret, 16, 16);
  };
  const sasaran = (e) => (diseret ? e.target.closest(".ra-butir") : null);
  const lepasTanda = () => wadah.querySelector(".ra-tuju")?.classList.remove("ra-tuju");
  wadah.ondragover = (e) => { const s = sasaran(e); if (!s) return; e.preventDefault(); if (!s.classList.contains("ra-tuju")) { lepasTanda(); if (s !== diseret) s.classList.add("ra-tuju"); } };
  wadah.ondrop = (e) => { const s = sasaran(e); if (!s) return; e.preventDefault(); lepasTanda(); if (s !== diseret) geser(diseret.dataset.id, isi().indexOf(s.dataset.id)); };
  wadah.ondragend = () => { diseret = null; lepasTanda(); };

  const umumkan = () => document.dispatchEvent(new CustomEvent("jm:papan", { detail: {} }));
  gambar();
  return {
    /* bintang dilepas dari kartu: cabut selnya saja */
    bintang({ id, ada }) {
      if (id === undefined) return;
      kol = P.muat();
      if (ada) return;
      if (!isi().length) return gambar();
      wadah.querySelector(`.ra-butir[data-id="${CSS.escape(id)}"]`)?.remove();
      if (kisi()) tandaiUjung();
    },
    lepas() { wadah.onclick = wadah.onchange = wadah.oninput = wadah.ondragstart = wadah.ondragover = wadah.ondrop = wadah.ondragend = null; },
  };
}
