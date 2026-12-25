/* Meja redaksi media (tab Redaksi /otorisasi): antrean, baca, bandingkan versi, putusan, koreksi. Hak ditegakkan server dan trigger 0076.
   INP: saring dan sorot berubah seketika; ambil data menyusul lewat nanti(). */
import { t } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml, galatHtml, galatTeks, pesanHtml } from "/inti/umum.js";
import { bedaTeks } from "/inti/beda_teks.js";
import { isiHtml, keNaskah } from "/tulisan_isi.js";
import { tgl } from "/media_umum.js";

const STATUS = ["dikirim", "perbaikan", "terbit", "ditolak", "ditarik"];
const TERBIT = ["kurator", "pengurus", "super"];
const teksVersi = (v) => `${v.judul}\n\n${v.ringkasan}\n\n${keNaskah(v.isi)}\n\n${v.sumber.map((s) => `${s.judul} ${s.url}`).join("\n")}`;

export function panelRedaksi(panel, saya) {
  let status = "dikirim", pilih = null;
  panel.innerHTML = `<div class="med-lebar"><div class="med-aksi" role="group" aria-label="${esc(t("med.red.saring"))}">${STATUS.map((s) => `<button type="button" class="jm-tbl jm-tbl-kecil" data-status="${esc(s)}" aria-pressed="${esc(s === status)}">${esc(t("med.s." + s))}</button>`).join("")}</div>
    <div id="rdPesan" aria-live="polite"></div><div id="rdDaftar"></div><div id="rdDetail" class="med-lebar"></div></div>`;
  const $ = (i) => panel.querySelector("#" + i);
  const kabar = (jenis, teks) => { $("rdPesan").innerHTML = teks ? pesanHtml(jenis, teks) : ""; };

  async function muat() {
    const s = status;
    try {
      const { baris } = await api("/api/redaksi/tulisan?status=" + s);
      if (s !== status) return;
      $("rdDaftar").innerHTML = baris.length ? `<ul class="med-daftar">${baris.map((b) => `<li><span><b>${esc(b.judul)}</b><br><small>${esc(t("med.r." + b.rubrik))}, ${esc(b.penulis)}, ${esc(tgl(b.diubah))}</small></span><button type="button" class="jm-tbl jm-tbl-kecil" data-buka="${esc(b.id)}">${esc(t("med.red.buka"))}</button></li>`).join("")}</ul>`
        : `<div class="jm-kosong">${ikon("centang", 32)}<p>${esc(t("med.red.kosong"))}</p></div>`;
    } catch (e) { $("rdDaftar").innerHTML = galatHtml(e.kode || "umum"); }
  }
  async function buka(id) {
    try { pilih = await api("/api/redaksi/tulisan/" + id); } catch (e) { $("rdDetail").innerHTML = galatHtml(e.kode || "umum"); return; }
    nanti(() => { detail(); $("rdDetail").scrollIntoView({ block: "nearest" }); });
  }
  const tombol = (a, k, ik) => `<button type="button" class="jm-tbl${esc(a === "terbit" ? " jm-tbl-utama" : "")}" data-aksi="${esc(a)}">${ikon(ik, 16)}${esc(t(k))}</button>`;
  function detail() {
    const { tulisan: x, sumber, catatan, versi } = pilih;
    const putus = TERBIT.includes(saya.peran), sendiri = x.oleh === saya.id;
    const aksiHtml = () => sendiri ? "" : x.status === "dikirim" ? tombol("perbaikan", "med.red.perbaikan", "ubah") + (putus ? tombol("terbit", "med.red.terbit", "centang") + tombol("tolak", "med.red.tolak", "silang") : "")
      : x.status === "terbit" && putus ? tombol("koreksi", "med.red.koreksi", "tambah") + tombol("tarik", "med.red.tarik", "blokir")
        : x.status === "perbaikan" ? `<a class="jm-tbl" href="/media/tulis?redaksi=${esc(x.id)}">${ikon("ubah", 16)}${esc(t("med.red.sunting"))}</a>` : "";
    const kiriman = versi.filter((v) => v.status === "dikirim"), lama = kiriman.at(-2), baru = kiriman.at(-1);
    $("rdDetail").innerHTML = `<article class="med-kotak med-lebar"><p class="med-meta"><span class="jm-pil">${esc(t("med.s." + x.status))}</span><span>${esc(t("med.r." + x.rubrik))}</span><span>${esc(x.penulis)}${x.lembaga ? `, ${esc(x.lembaga)}` : ""}</span></p>
      <h3>${esc(x.judul)}</h3><p>${esc(x.ringkasan)}</p><div class="med-isi">${isiHtml(x.isi)}</div>
      <h3>${esc(t("med.sumber_daftar"))}</h3>${sumber.length ? `<ol>${sumber.map((s) => `<li><a href="${esc(s.url)}" rel="noopener noreferrer" target="_blank">${esc(s.judul)}</a>, ${esc(s.penerbit)}, ${esc(s.tanggal || "")}</li>`).join("")}</ol>` : `<p>${esc(t("med.sumber_tak_ada"))}</p>`}
      <p><b>${esc(t("med.kepentingan"))}:</b> ${esc(x.kepentingan || "-")}${x.bantuan_ai ? ` ${esc(t("med.ai_dipakai"))}` : ""}</p>
      ${catatan.length ? `<h3>${esc(t("med.t.catatan"))}</h3><ul>${catatan.map((c) => `<li><b>${esc(t("med.cj." + c.jenis))}</b>, ${esc(tgl(c.waktu))}: ${esc(c.isi)}</li>`).join("")}</ul>` : ""}
      ${lama ? `<details><summary>${esc(t("med.red.beda", { a: lama.versi, b: baru.versi }))}</summary><p class="med-beda">${bedaTeks(teksVersi(lama), teksVersi(baru)).map((o) => (o.j === "sama" ? esc(o.s) : o.j === "tambah" ? `<ins>${esc(o.s)}</ins>` : `<del>${esc(o.s)}</del>`)).join(" ")}</p></details>` : ""}
      ${sendiri ? `<p class="med-bantu">${esc(t("med.red.sendiri"))}</p>` : aksiHtml() ? `<label class="jm-medan"><span class="jm-label">${esc(t("med.red.alasan"))}</span><textarea class="jm-isian" id="rdAlasan" maxlength="1000" rows="3"></textarea></label><div class="med-aksi">${aksiHtml()}</div>` : ""}</article>`;
    if (x.isi.some((b) => b.t === "grafik")) import("/media_grafik.js").then((m) => m.gambarGrafik($("rdDetail")));
  }
  async function putus(aksi) {
    const x = pilih.tulisan, alasan = $("rdAlasan")?.value.trim() || "";
    if (aksi !== "terbit" && alasan.length < 5) { kabar("galat", t("med.red.wajib")); $("rdAlasan")?.focus(); return; }
    kabar("ok", "");
    for (const b of panel.querySelectorAll("[data-aksi]")) b.disabled = true;
    try {
      if (aksi === "koreksi") await api(`/api/redaksi/tulisan/${x.id}/koreksi`, { metode: "POST", badan: { isi: alasan } });
      else await api(`/api/redaksi/tulisan/${x.id}/putus`, { metode: "POST", badan: aksi === "terbit" ? { aksi, versi: x.versi } : { aksi, versi: x.versi, alasan } });
      kabar("ok", t("med.red.ok"));
      $("rdDetail").replaceChildren(); pilih = null;
      muat();
    } catch (e) {
      for (const b of panel.querySelectorAll("[data-aksi]")) b.disabled = false;
      kabar("galat", e.status === 409 ? t("med.red.berubah") : galatTeks(e.kode || "umum"));
    }
  }
  panel.firstElementChild.addEventListener("click", (e) => {
    const s = e.target.closest("[data-status]"), b = e.target.closest("[data-buka]"), a = e.target.closest("[data-aksi]");
    if (s) {
      status = s.dataset.status;
      for (const x of panel.querySelectorAll("[data-status]")) x.setAttribute("aria-pressed", String(x === s));
      $("rdDaftar").innerHTML = hantuHtml(3); $("rdDetail").replaceChildren(); kabar("ok", ""); nanti(muat);
    } else if (b) { $("rdDetail").innerHTML = hantuHtml(4); nanti(() => buka(b.dataset.buka)); }
    else if (a?.dataset.aksi === "ulang") nanti(muat);
    else if (a) putus(a.dataset.aksi);
  });
  $("rdDaftar").innerHTML = hantuHtml(3);
  nanti(muat);
}
