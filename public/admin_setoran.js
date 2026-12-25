/* /admin: antrean dokumen setoran pengguna. Unduh untuk diperiksa, setujui (boleh membetulkan judul, jenis, topik) atau tolak dengan alasan. Hak ditegakkan server. */
import { t, tanggal, tanggalDariUnix } from "/i18n.js";
import { esc, api, nanti, hantuHtml, kosongHtml, galatHtml, ikon, galatTeks, pesanHtml } from "/inti/umum.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";
import { pilihHtml } from "/inti/komponen.js";
import { PROV } from "/inti/prov_singkat.js";

const JENIS = ["laporan", "data", "peta", "regulasi", "kajian", "presentasi", "lainnya"];
const TEK = ["surya", "bayu", "hidro", "panas-bumi", "bioenergi", "biomassa-sampah", "penyimpanan", "hidrogen", "nuklir"];
const PIL = { menunggu: "jm-pil-warn", disetujui: "jm-pil-ok", ditolak: "jm-pil-bad", ditarik: "" };
const opsiHtml = (daftar, awalan, nilai) => daftar.map((k) => `<option value="${esc(k)}"${k === nilai ? " selected" : ""}>${esc(t(awalan + k))}</option>`).join("");

// Teks biasa (belum di-escape): siapa yang bisa melihat bila disetujui, dan provinsinya bila ada.
const cakupan = (r) => [t("sd.bagi." + r.berbagi), PROV[r.prov]?.[0]].filter(Boolean).join(", ");

/** dasar dan berkas diganti admin METI Wilayah (/api/wilayah/admin/dokumen); bawaan = rute pusat. */
export function panelSetoran(wadah, { dasar = "/api/admin/setoran", berkas = (id) => `/api/setoran/${id}/berkas` } = {}) {
  // Pendengar dipasang di anak baru, bukan di panel bersama: buka tab berulang tidak menumpuk dialog.
  const el = document.createElement("div");
  wadah.replaceChildren(el);
  const S = { status: "menunggu", hal: 1, d: null };
  el.innerHTML = `<header class="jm-adm-bhd"><div><h3>${esc(t("sd.adm.j"))}</h3><p class="jm-bantu">${esc(t("sd.adm.bantu"))}</p></div></header>
    <div class="jm-bar">${pilihHtml({ id: "sdStatus", ikon: "status", label: t("sd.c.status"), opsi: Object.keys(PIL).map((k) => [k, t("kr.st." + k)]), nilai: S.status })}</div>
    <div id="sdAntre" aria-live="polite"></div>`;
  const host = el.querySelector("#sdAntre");
  async function muat() {
    host.innerHTML = hantuHtml(4);
    const urutan = (S.urutan = (S.urutan || 0) + 1);
    let d;
    try { d = await api(`${dasar}?status=${encodeURIComponent(S.status)}&hal=${Number(S.hal)}`); } catch (e) { if (urutan === S.urutan) host.innerHTML = galatHtml(e.kode || "umum"); return; }
    if (urutan !== S.urutan) return; // balasan lama
    if (!d.baris.length && S.hal > 1) { S.hal -= 1; return muat(); } // halaman terakhir habis diputus
    S.d = d;
    nanti(gambar);
  }
  function gambar() {
    const { baris, total, per } = S.d;
    if (!baris.length) { host.innerHTML = kosongHtml("sd.adm.kosong"); return; }
    host.innerHTML = `<div class="jm-gulir"><table class="jm-tabel" data-urut="tidak"><thead><tr>${["sd.c.judul", "sd.c.penyetor", "sd.c.tanggal", "sd.c.status", "sd.c.aksi"].map((k) => `<th scope="col">${esc(t(k))}</th>`).join("")}</tr></thead><tbody>${baris.map((r) => `<tr>
      <td data-l="${esc(t("sd.c.judul"))}"><span class="jm-ringkas-sel"><b>${esc(r.judul)}</b><small>${esc(t("sd.jns." + r.jenis))}, ${esc(t("pj.tek." + r.topik))}, ${esc(r.penerbit)}, ${Number(r.tahun)}</small><small>${esc(cakupan(r))}</small></span></td>
      <td data-l="${esc(t("sd.c.penyetor"))}">${esc(r.penyetor)}</td><td class="jm-nowrap" data-l="${esc(t("sd.c.tanggal"))}">${esc(tanggal(tanggalDariUnix(r.dibuat)))}</td>
      <td data-l="${esc(t("sd.c.status"))}"><span class="jm-ringkas-sel"><span class="jm-pil ${esc(PIL[r.status])}">${esc(t("kr.st." + r.status))}</span>${r.alasan ? `<small>${esc(r.alasan)}</small>` : ""}</span></td>
      <td data-l="${esc(t("sd.c.aksi"))}">${r.status === "ditarik" ? "-" : `<span class="jm-aksi"><a class="jm-tbl jm-tbl-kecil" href="${esc(berkas(Number(r.id)))}" download>${ikon("unduh", 14)}<span>${esc(t("sd.unduh"))}</span></a>${r.status === "disetujui" ? `<button type="button" class="jm-tbl jm-tbl-kecil" data-cabut="${Number(r.id)}">${ikon("silang", 14)}<span>${esc(t("sd.adm.cabut"))}</span></button>` : ""}${r.status !== "menunggu" ? "" : r.milik_sendiri ? `<small>${esc(t("sd.adm.sendiri"))}</small>` : `<button type="button" class="jm-tbl jm-tbl-kecil jm-tbl-utama" data-tinjau="${Number(r.id)}">${ikon("centang", 14)}<span>${esc(t("sd.adm.tinjau"))}</span></button>`}</span>`}</td></tr>`).join("")}</tbody></table></div>
      ${paginasiHtml({ hal: S.hal, total, per, satuan: "jm.pag.u.dokumen" })}`;
  }
  function tinjau(id) {
    const r = S.d.baris.find((x) => x.id === id);
    if (!r) return;
    document.body.insertAdjacentHTML("beforeend", `<dialog class="jm-dlg" aria-labelledby="sdDlgJ"><form class="jm-form" method="dialog">
      <h3 id="sdDlgJ">${esc(t("sd.adm.tinjau"))}</h3><p class="jm-adm-nama">${esc(r.uraian)}</p><p class="jm-bantu">${esc(cakupan(r))}</p>${r.tautan ? `<p><a href="${esc(r.tautan)}" target="_blank" rel="noopener noreferrer">${esc(t("sd.f.tautan_asal"))}</a></p>` : ""}
      <div class="jm-medan"><label for="sdDJudul">${esc(t("sd.f.judul"))}</label><input class="jm-isian" id="sdDJudul" maxlength="200" value="${esc(r.judul)}"></div>
      <div class="jm-medan"><label for="sdDJenis">${esc(t("sd.f.jenis"))}</label><select data-ikon="jenis" class="jm-pilih" id="sdDJenis">${opsiHtml(JENIS, "sd.jns.", r.jenis)}</select></div>
      <div class="jm-medan"><label for="sdDTopik">${esc(t("sd.f.topik"))}</label><select data-ikon="tag" class="jm-pilih" id="sdDTopik">${opsiHtml(TEK, "pj.tek.", r.topik)}</select></div>
      <div class="jm-medan"><label for="sdDAlasan">${esc(t("sd.adm.alasan"))}</label><input class="jm-isian" id="sdDAlasan" maxlength="500"></div>
      <div id="sdDPesan" aria-live="polite"></div>
      <div class="jm-aksi"><button type="button" class="jm-tbl jm-tbl-utama" data-putus="setuju">${ikon("centang", 16)}<span>${esc(t("sd.adm.setuju"))}</span></button><button type="button" class="jm-tbl" data-putus="tolak">${ikon("silang", 16)}<span>${esc(t("sd.adm.tolak"))}</span></button><button type="submit" class="jm-tbl">${esc(t("sd.adm.batal"))}</button></div></form></dialog>`);
    const d = document.body.lastElementChild, $ = (s) => d.querySelector(s);
    d.addEventListener("close", () => d.remove());
    d.addEventListener("click", async (e) => {
      const b = e.target.closest("[data-putus]");
      if (!b) return;
      const aksi = b.dataset.putus, alasan = $("#sdDAlasan").value.trim();
      if (aksi === "tolak" && !alasan) { $("#sdDPesan").innerHTML = pesanHtml("galat", t("sd.adm.alasan_wajib")); $("#sdDAlasan").focus(); return; }
      b.disabled = true;
      try { await api(`${dasar}/${id}`, { metode: "POST", badan: aksi === "tolak" ? { aksi, alasan } : { aksi, judul: $("#sdDJudul").value, jenis: $("#sdDJenis").value, topik: $("#sdDTopik").value } }); d.close(); muat(); }
      catch (x) { b.disabled = false; $("#sdDPesan").innerHTML = pesanHtml("galat", galatTeks(x.kode)); }
    });
    d.showModal();
  }
  async function cabut(b) {
    const alasan = prompt(t("sd.adm.cabut_tanya"))?.trim();
    if (alasan == null) return;
    if (!alasan) return alert(t("sd.adm.alasan_wajib"));
    b.disabled = true;
    try { await api(`${dasar}/${Number(b.dataset.cabut)}`, { metode: "POST", badan: { aksi: "cabut", alasan } }); await muat(); }
    catch (x) { b.disabled = false; alert(galatTeks(x.kode)); }
  }
  el.addEventListener("change", (e) => { if (e.target.id === "sdStatus") { S.status = e.target.value; S.hal = 1; nanti(muat); } });
  el.addEventListener("click", (e) => {
    const h = e.target.closest(".jm-pag-b[data-hal]");
    if (h) { S.hal = +h.dataset.hal; sorotHalaman(h, S.hal); return void nanti(muat); }
    if (e.target.closest("[data-aksi=ulang]")) return void muat();
    const c = e.target.closest("[data-cabut]");
    if (c) return void cabut(c);
    const b = e.target.closest("[data-tinjau]");
    if (b) tinjau(Number(b.dataset.tinjau));
  });
  muat();
}
