/* /admin: pengingat iuran. KTA yang habis dalam 60, 30, 7 hari atau sudah lewat, dengan surat tagihan yang bisa dicetak. */
import { t, angka, tanggal } from "/i18n.js";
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

export function panelIuran(panel) {
  let baris = [];
  panel.innerHTML = `${kepalaTab("kalender", "ii.a.ey", "ii.a.j", "ii.a.d")}<div class="bo-saring"><button type="button" class="jm-tbl jm-tbl-utama" data-ii="semua">${ikon("unduh", 16)}<span>${esc(t("ii.a.cetak_semua"))}</span></button></div><div id="iiTabel">${hantuHtml(4)}</div>`;
  panel.onclick = (e) => {
    const b = e.target.closest("[data-ii]");
    if (b && baris.length) cetak(b.dataset.ii === "semua" ? baris : baris.filter((r) => r.kta_id === Number(b.dataset.ii)));
  };
  nanti(async () => {
    const el = panel.querySelector("#iiTabel");
    try { baris = (await api("/api/admin/iuran-ingat")).baris; } catch (e) { el.innerHTML = keadaan(e.kode); return; }
    pasangTabel(el, { baris, per: 15, kosong: "ii.a.kosong", kolom: [
      { k: "nama", judul: t("ii.k.nama") }, { k: "nomor_kta", judul: t("ii.k.kta") },
      { k: "hari", judul: t("ii.k.habis"), tampil: (r) => `${esc(tanggal(r.berlaku_sampai))} <span class="jm-pil ${r.hari <= 7 ? "jm-pil-bad" : "jm-pil-warn"}">${esc(t(r.hari < 0 ? "ii.lewat" : "ii.akan", { n: angka(Math.abs(r.hari)) }))}</span>` },
      { k: "tarif", judul: t("ii.k.jumlah"), num: true, tampil: (r) => (r.tarif ? esc(rupiah(r.tarif)) : "-") },
      { k: "tagihan", judul: t("ii.k.surat"), urut: false, tampil: (r) => `<button type="button" class="jm-tbl jm-tbl-kecil" data-ii="${Number(r.kta_id)}">${ikon("unduh", 16)}<span>${esc(r.tagihan)}</span></button>` },
    ] });
  });
}
