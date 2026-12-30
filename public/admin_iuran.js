/* /admin: iuran. Bagian Rekening dan tarif digambar pengaturanIuran() milik admin_daftar.js. Bagian Pengingat: KTA yang habis dalam 60, 30, 7 hari atau sudah lewat, dengan surat tagihan yang bisa dicetak.
   Bagian Tagihan dan Hak suara ada di admin_iuran_tagihan.js (SURAT-ANGGOTA-UNIT.md P-9). INP: bagian aktif berubah seketika; isinya menyusul lewat nanti(). */
import { t, angka, tanggal, kamusMalas } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml, rupiah } from "/inti/umum.js";
import { kepalaTab, keadaan } from "/admin_umum.js";
import { pasangTabel } from "/admin_tabel.js";

const suratHtml = (r) => `<article><p>${esc(t("ii.s.nomor", { n: r.tagihan }))}</p><p>${esc(t("ii.s.kepada", { nama: r.nama }))}${r.instansi ? "<br>" + esc(r.instansi) : ""}</p><h2>${esc(t("ii.s.judul"))}</h2>
  <p>${esc(t("ii.s.isi", { nomor: r.nomor_kta, tanggal: tanggal(r.berlaku_sampai) }))}</p><p><b>${esc(r.tarif ? t("ii.s.jumlah", { n: rupiah(r.tarif) }) : t("ii.s.jumlah_sekretariat"))}</b></p>
  <p>${esc(t("ii.s.cara", { url: location.origin + "/kta" }))}</p><p>${esc(t("ii.s.ttd"))}</p></article>`;
function cetak(baris) {
  if (!document.querySelector('link[href="/admin_iuran.css"]')) document.head.insertAdjacentHTML("beforeend", '<link rel="stylesheet" href="/admin_iuran.css">');
  document.getElementById("iiSurat")?.remove();
  const d = document.createElement("div");
  d.id = "iiSurat"; d.innerHTML = baris.map((r) => suratHtml(r)).join("");
  document.body.append(d);
  addEventListener("afterprint", () => d.remove(), { once: true });
  setTimeout(() => print(), 200); // beri waktu stylesheet dimuat
}

const BAGIAN = [["ingat", "lonceng"], ["bukti", "kartu"], ["tagihan", "transaksi"], ["suara", "survei"], ["atur", "kartu"]];
export function panelIuran(panel, saya) {
  const dariUrl = new URLSearchParams(location.search).get("bagian");
  let kini = BAGIAN.some(([k]) => k === dariUrl) ? dariUrl : "ingat";
  panel.innerHTML = `${kepalaTab("kalender", "ii.a.ey", "ii.a.j", "ii.a.d")}<div data-rek aria-live="polite"></div><div class="jm-tab jm-tab-rata" role="tablist" aria-label="${esc(t("itg.tab"))}">${BAGIAN.map(([k, ik]) => `<button type="button" role="tab" data-itg-bagian="${esc(k)}" aria-selected="${esc(k === kini)}">${ikon(ik, 16)}<span>${esc(t("itg.t." + k))}</span></button>`).join("")}</div><div data-itg-host></div>`;
  const host = panel.querySelector("[data-itg-host]");
  // tanpa rekening, anggota tidak bisa mengunggah bukti transfer (src/iuran.js)
  async function cekRekening() {
    const d = await api("/api/admin/pengaturan-daftar").catch(() => null), el = panel.querySelector("[data-rek]");
    if (!d || d.rekening_nomor || kini === "atur") el.replaceChildren();
    else el.innerHTML = `<div class="jm-pesan jm-pesan-galat" role="status">${ikon("peringatan")}<span>${esc(t("itg.rek_kosong"))} <button type="button" class="jm-tbl jm-tbl-kecil" data-itg-ke="atur">${esc(t("itg.t.atur"))}</button></span></div>`;
  }
  function buka(k) {
    cekRekening();
    for (const b of panel.querySelectorAll("[data-itg-bagian]")) b.setAttribute("aria-selected", String(b.dataset.itgBagian === k)); // chrome urgent
    const isi = document.createElement("div");
    host.replaceChildren(isi);
    if (k === "ingat") { nanti(() => bagianIngat(isi)); return; }
    if (k === "atur") {
      import("/admin_daftar.js").then((m) => { if (isi.isConnected) m.pengaturanIuran(isi); }).catch(() => { if (isi.isConnected) isi.innerHTML = keadaan("jaringan"); });
      return;
    }
    // bukti, tagihan, dan hak suara dimuat saat dibuka, bersama kamusnya
    isi.innerHTML = hantuHtml(4);
    Promise.all([import("/admin_iuran_tagihan.js"), kamusMalas("/admin_iuran_tagihan.js")]).then(([m]) => { if (isi.isConnected) { isi.replaceChildren(); if (k === "bukti") m.panelBukti(isi); else if (k === "tagihan") m.panelTagihan(isi); else m.panelHakSuara(isi, saya); } }, () => { if (isi.isConnected) isi.innerHTML = keadaan("jaringan"); });
  }
  panel.addEventListener("click", (e) => {
    const b = e.target.closest("[data-itg-bagian]"), ke = e.target.closest("[data-itg-ke]");
    if (b && b.getAttribute("aria-selected") !== "true") { kini = b.dataset.itgBagian; buka(kini); }
    else if (ke) { kini = ke.dataset.itgKe; buka(kini); }
    else if (e.target.closest('[data-itg-host] > div > .jm-galat [data-aksi="ulang"]')) buka(kini);
  });
  buka(kini);
}
function bagianIngat(panel) {
  let baris = [];
  panel.innerHTML = `<div class="bo-saring" hidden><button type="button" class="jm-tbl jm-tbl-utama" data-ii="semua">${ikon("unduh", 16)}<span>${esc(t("ii.a.cetak_semua"))}</span></button></div><div id="iiTabel">${hantuHtml(4)}</div>`;
  panel.onclick = (e) => {
    const b = e.target.closest("[data-ii]");
    if (b && baris.length) cetak(b.dataset.ii === "semua" ? baris : baris.filter((r) => r.kta_id === Number(b.dataset.ii)));
  };
  nanti(async () => {
    const el = panel.querySelector("#iiTabel");
    try { baris = (await api("/api/admin/iuran-ingat")).baris; } catch (e) { el.innerHTML = keadaan(e.kode); return; }
    panel.querySelector(".bo-saring").hidden = !baris.length;
    // pengingat dibaca dari masa berlaku KTA: tanpa satu pun KTA, tunjuk prasyaratnya
    if (!baris.length && !(await api("/api/admin/kta").catch(() => null))?.baris?.length) {
      el.innerHTML = `<div class="jm-kosong">${ikon("info", 32)}<p>${esc(t("ii.a.tanpa_kta"))}</p><a class="jm-tbl" href="/admin?tab=kta" data-ke="kta">${ikon("kartu", 16)}<span>${esc(t("adm.kta.tab"))}</span></a></div>`;
      return;
    }
    pasangTabel(el, { baris, per: 15, kosong: "ii.a.kosong", kolom: [
      { k: "nama", judul: t("ii.k.nama") }, { k: "nomor_kta", judul: t("ii.k.kta") },
      { k: "hari", judul: t("ii.k.habis"), tampil: (r) => `${esc(tanggal(r.berlaku_sampai))} <span class="jm-pil ${r.hari <= 7 ? "jm-pil-bad" : "jm-pil-warn"}">${esc(t(r.hari < 0 ? "ii.lewat" : "ii.akan", { n: angka(Math.abs(r.hari)) }))}</span>` },
      { k: "tarif", judul: t("ii.k.jumlah"), num: true, tampil: (r) => (r.tarif ? esc(rupiah(r.tarif)) : "-") },
      { k: "tagihan", judul: t("ii.k.surat"), urut: false, tampil: (r) => `<button type="button" class="jm-tbl jm-tbl-kecil" data-ii="${Number(r.kta_id)}">${ikon("unduh", 16)}<span>${esc(r.tagihan)}</span></button>` },
    ] });
  });
}
