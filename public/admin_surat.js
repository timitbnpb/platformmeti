/* /admin: laporan pesan kotak masuk. Admin hanya melihat pesan yang dilaporkan beserta lima pesan di sekitarnya. Hak ditegakkan di server (admin, super). */
import { t, angka, tanggal, tanggalDariUnix } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml, kosongHtml, galatHtml, galatTeks, pesanHtml } from "/inti/umum.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";
import { pilihHtml } from "/inti/komponen.js";

const STATUS = ["baru", "ditindak", "diabaikan"];
const PIL = { baru: "jm-pil-warn", ditindak: "jm-pil-ok", diabaikan: "" };
const tglHtml = (u) => esc(tanggal(tanggalDariUnix(u)));

export function panelSurat(el) {
  const S = { status: "baru", hal: 1, d: null, id: 0 };
  el.innerHTML = `<header class="jm-adm-bhd"><div><h3>${esc(t("srt.adm.j"))}</h3><p class="jm-bantu">${esc(t("srt.adm.bantu"))}</p></div></header>
    <div class="jm-tab jm-tab-rata" role="tablist" aria-label="${esc(t("srt.adm.status"))}">${STATUS.map((s) => `<button type="button" role="tab" data-status="${esc(s)}" aria-selected="${s === S.status ? "true" : "false"}"><span>${esc(t("srt.adm.st." + s))}</span></button>`).join("")}</div>
    <div data-host></div><dialog class="jm-dlg" aria-labelledby="srtAdmJ"></dialog>`;
  const host = el.querySelector("[data-host]"), dlg = el.querySelector("dialog");
  async function muat() {
    host.innerHTML = hantuHtml(4);
    try { S.d = await api(`/api/admin/surat?status=${S.status}&hal=${S.hal}`); } catch (e) { host.innerHTML = galatHtml(e.kode); return; }
    nanti(gambar);
  }
  function gambar() {
    const { baris, total, per } = S.d;
    if (!baris.length) { host.innerHTML = kosongHtml("srt.adm.kosong"); return; }
    host.innerHTML = `<div class="jm-gulir"><table class="jm-tabel" data-urut="tidak"><thead><tr>${["alasan", "pelapor", "terlapor", "tgl", "aksi"].map((k) => `<th scope="col">${esc(t("srt.adm.c." + k))}</th>`).join("")}</tr></thead><tbody>${baris.map((r) => `<tr>
      <td data-l="${esc(t("srt.adm.c.alasan"))}"><span><b>${esc(r.alasan)}</b><small>${esc(r.cuplikan)}</small></span></td><td data-l="${esc(t("srt.adm.c.pelapor"))}">${esc(r.pelapor || "-")}</td><td data-l="${esc(t("srt.adm.c.terlapor"))}">${esc(r.terlapor || "-")}</td>
      <td class="jm-nowrap" data-l="${esc(t("srt.adm.c.tgl"))}">${tglHtml(r.dibuat)}</td><td data-l="${esc(t("srt.adm.c.aksi"))}"><button type="button" class="jm-tbl jm-tbl-kecil" data-periksa="${Number(r.id)}">${ikon("cari", 14)}<span>${esc(t("srt.adm.periksa"))}</span></button></td></tr>`).join("")}</tbody></table></div>${paginasiHtml({ hal: S.hal, total, per })}`;
  }
  async function periksa(id) {
    S.id = id;
    dlg.innerHTML = hantuHtml(4); dlg.showModal();
    let d;
    try { d = await api("/api/admin/surat/" + Number(id)); } catch (e) { dlg.innerHTML = `${galatHtml(e.kode)}<button type="button" class="jm-tbl" data-aksi="tutup">${esc(t("jm.batal"))}</button>`; return; }
    dlg.innerHTML = `<form class="jm-form" novalidate><h2 id="srtAdmJ">${esc(t("srt.adm.periksa_j"))}</h2><p>${esc(d.laporan.alasan)}</p>
      <ol>${d.pesan.map((m) => `<li><small>${esc(m.nama || "-")}, ${tglHtml(m.waktu)}${m.dilaporkan ? ` <span class="jm-pil jm-pil-bad">${esc(t("srt.adm.dilaporkan"))}</span>` : ""}</small><p>${esc(m.isi)}</p>${m.lampiran ? `<a href="/api/admin/surat/${Number(id)}/berkas/${Number(m.id)}" target="_blank" rel="noopener">${esc(m.lampiran.nama)}</a>` : ""}</li>`).join("")}</ol>
      ${d.laporan.status === "baru" ? `<label class="jm-medan"><span><input type="checkbox" name="tutup"> ${esc(t("srt.adm.tutup"))}</span></label>
      ${pilihHtml({ id: "srtHari", ikon: "blokir", label: t("srt.adm.henti"), nilai: 0, opsi: [0, 1, 7, 30, 90].map((n) => [n, n ? t("srt.adm.hari", { n: angka(n) }) : t("srt.adm.tanpa_henti")]) })}
      <div data-st aria-live="polite"></div><div class="jm-aksi"><button type="submit" class="jm-tbl jm-tbl-utama" value="tindak">${esc(t("srt.adm.tindak"))}</button><button type="submit" class="jm-tbl" value="abaikan">${esc(t("srt.adm.abaikan"))}</button><button type="button" class="jm-tbl" data-aksi="tutup">${esc(t("jm.batal"))}</button></div>`
      : `<div class="jm-aksi"><button type="button" class="jm-tbl" data-aksi="tutup">${esc(t("jm.batal"))}</button></div>`}</form>`;
  }
  dlg.addEventListener("submit", async (e) => {
    e.preventDefault();
    const aksi = e.submitter.value, f = e.target, st = f.querySelector("[data-st]");
    const tutup = aksi === "tindak" && f.tutup.checked, hari = aksi === "tindak" ? Number(f.querySelector("#srtHari").value) : 0;
    if (aksi === "tindak" && !tutup && !hari) { st.innerHTML = pesanHtml("galat", t("srt.adm.pilih_tindakan")); return; }
    e.submitter.disabled = true;
    try { await api("/api/admin/surat/" + Number(S.id), { metode: "POST", badan: { aksi, tutup, hari } }); dlg.close(); muat(); }
    catch (g) { e.submitter.disabled = false; st.innerHTML = pesanHtml("galat", galatTeks(g.kode)); }
  });
  el.addEventListener("click", (e) => {
    const s = e.target.closest("[data-status]");
    if (s) { S.status = s.dataset.status; S.hal = 1; for (const b of s.parentElement.children) b.setAttribute("aria-selected", String(b === s)); return void nanti(muat); }
    const h = e.target.closest(".jm-pag-b[data-hal]");
    if (h) { S.hal = +h.dataset.hal; sorotHalaman(h, S.hal); return void nanti(muat); }
    const p = e.target.closest("[data-periksa]");
    if (p) return void periksa(p.dataset.periksa);
    if (e.target.closest("[data-aksi=tutup]")) return void dlg.close();
    if (e.target.closest("[data-aksi=ulang]")) muat();
  });
  muat();
}
