/* /admin tab Klub pembeli (G45-1106; ALUR gelombang 4 §10): admin dan super menyetujui, menolak (alasan wajib), atau mencabut keanggotaan klub.
   Layar ini tidak memuat kontak; nama pendaftar datang dari server. Alasan tampil sebagai teks (esc).
   INP: saringan status berubah seketika; tabel digambar lewat nanti(). */
import { t, tanggal, tanggalDariUnix } from "/i18n.js";
import { api, esc, ikon, nanti, galatTeks, hantuHtml, pesanHtml } from "/inti/umum.js";
import { kepalaTab, ubinKepala, keadaan } from "/admin_umum.js";
import { pasangTabel } from "/admin_tabel.js";
import { siapTautan, naikkan, tautOrg } from "/inti/tautan.js";

const STATUS = ["menunggu", "aktif", "ditolak", "keluar"];
const PIL = { menunggu: "jm-pil-warn", aktif: "jm-pil-ok", ditolak: "jm-pil-bad", keluar: "jm-pil-mati" };
if (!document.querySelector('link[href="/klub.css"]')) document.head.insertAdjacentHTML("beforeend", '<link rel="stylesheet" href="/klub.css">');

export function panelKlub(panel) {
  const S = { status: "menunggu", baris: [], hitung: {}, pilih: null };
  panel.innerHTML = `${kepalaTab("petir", "akb.ey", "akb.j", "akb.d")}
    <div class="sy-seg klb-seg" role="group" aria-label="${esc(t("akb.saring"))}">${STATUS.map((s) => `<button type="button" data-akb-st="${esc(s)}" aria-pressed="${esc(s === S.status)}">${esc(t("klb.st." + s))}</button>`).join("")}</div>
    <div id="akbPesan" aria-live="polite"></div><div id="akbDaftar" aria-live="polite"></div><dialog class="jm-dlg klb-dlg" id="akbDlg" aria-labelledby="akbDlgJ"></dialog>`;
  const $ = (i) => panel.querySelector("#" + i), dlg = $("akbDlg");
  const kabari = (jenis, teks) => { $("akbPesan").innerHTML = teks ? pesanHtml(jenis, teks) : ""; };
  const tgl = (u) => (u ? `<span class="jm-nowrap">${esc(tanggal(tanggalDariUnix(u)))}</span>` : "-");

  async function muat() {
    $("akbDaftar").innerHTML = hantuHtml(4);
    const st = S.status;
    try {
      const [d, tunggu, aktif] = await Promise.all([api("/api/admin/klub?status=" + st), st === "menunggu" ? null : api("/api/admin/klub?status=menunggu"), st === "aktif" ? null : api("/api/admin/klub?status=aktif"), siapTautan("org").catch(() => {})]);
      if (st !== S.status) return;
      S.baris = d.baris || [];
      S.hitung = { menunggu: (tunggu || d).baris?.length || 0, aktif: (aktif || d).baris?.length || 0 };
    } catch (e) { $("akbDaftar").innerHTML = keadaan(e.kode || "umum"); return; }
    nanti(gambar);
  }
  function gambar() {
    ubinKepala(panel, [{ ikon: "jam", nilai: S.hitung.menunggu, label: t("klb.st.menunggu") }, { ikon: "centang", nilai: S.hitung.aktif, label: t("klb.st.aktif") }]);
    const wadah = document.createElement("div"); $("akbDaftar").replaceChildren(wadah);
    const tblHtml = (aksi, r, ik, kelas = "") => `<button type="button" class="jm-tbl jm-tbl-kecil ${esc(kelas)}" data-akb="${esc(aksi)}" data-id="${esc(r.id)}">${ikon(ik, 16)}<span>${esc(t("akb.a." + aksi))}</span></button>`;
    pasangTabel(wadah, { baris: S.baris, per: 10, kosong: "akb.kosong", satuan: "klb.u_org", awal: { k: "dibuat", arah: -1 }, kolom: [
      { k: "organisasi_id", judul: t("akb.k.org"), tampil: (r) => tautOrg(r.organisasi_id) },
      { k: "pendaftar", judul: t("akb.k.pendaftar"), tampil: (r) => `<span class="klb-nama">${esc(r.pendaftar || "-")}</span>` },
      { k: "tampil_nama", judul: t("akb.k.nama"), nilai: (r) => (r.tampil_nama ? 1 : 0), tampil: (r) => esc(t(r.tampil_nama ? "klb.nama_ya" : "klb.nama_tidak")) },
      { k: "status", judul: t("akb.k.status"), tampil: (r) => `<span class="jm-pil ${PIL[r.status] || ""}">${esc(t("klb.st." + r.status))}</span>${r.syarat_versi === 0 ? `<small>${esc(t("klb.syarat_v0"))}</small>` : ""}${r.alasan ? `<small class="klb-alasan">${esc(t("klb.alasan", { alasan: r.alasan }))}</small>` : ""}` },
      { k: "dibuat", judul: t("akb.k.dibuat"), nilai: (r) => r.dibuat || 0, tampil: (r) => tgl(r.dibuat) },
      { k: "aksi", judul: t("akb.k.aksi"), urut: false, tampil: (r) => (r.status === "menunggu" ? `<div class="jm-sel-aksi">${tblHtml("setujui", r, "centang", "jm-tbl-utama")}${tblHtml("tolak", r, "silang", "jm-tbl-bahaya")}</div>` : r.status === "aktif" ? `<div class="jm-sel-aksi">${tblHtml("cabut", r, "blokir", "jm-tbl-bahaya")}</div>` : "-") }] });
    naikkan(wadah);
  }
  async function jalankan(id, aksi, badan = {}) {
    await api(`/api/admin/klub/${encodeURIComponent(id)}/${aksi}`, { metode: "POST", badan });
    await muat();
  }
  function bukaDlg(r, aksi) {
    S.pilih = { id: r.id, aksi };
    const wajib = aksi === "tolak";
    dlg.innerHTML = `<form class="jm-form" novalidate><h2 id="akbDlgJ">${esc(t("akb.dlg." + aksi + "_j"))}</h2><p class="jm-bantu">${esc(t("akb.dlg." + aksi + "_d"))}</p>
      <div class="jm-medan"><label for="akbAlasan">${esc(t(wajib ? "akb.f.alasan" : "akb.f.alasan_ops"))}</label><textarea class="jm-isian" id="akbAlasan" rows="3" maxlength="300"${wajib ? " required" : ""} autofocus aria-describedby="akbAlasanB"></textarea><small class="jm-bantu" id="akbAlasanB">${esc(t("akb.f.alasan_b"))}</small></div>
      <div id="akbDlgPesan" aria-live="polite"></div>
      <div class="jm-aksi"><button type="submit" class="jm-tbl jm-tbl-bahaya">${esc(t("akb.a." + aksi))}</button><button type="button" class="jm-tbl" data-aksi="tutup">${esc(t("jm.batal"))}</button></div></form>`;
    dlg.showModal();
  }
  panel.addEventListener("click", async (e) => {
    if (e.target.closest("[data-aksi=tutup]")) return dlg.close();
    if (e.target.closest("[data-aksi=ulang]")) return muat();
    const s = e.target.closest("[data-akb-st]");
    if (s) { S.status = s.dataset.akbSt; for (const b of s.parentElement.children) b.setAttribute("aria-pressed", String(b === s)); kabari("ok", ""); muat(); return; }
    const b = e.target.closest("[data-akb]"); if (!b) return;
    const r = S.baris.find((x) => String(x.id) === b.dataset.id); if (!r) return;
    if (b.dataset.akb !== "setujui") return bukaDlg(r, b.dataset.akb);
    b.disabled = true;
    try { await jalankan(r.id, "setujui"); nanti(() => kabari("ok", t("akb.ok.setujui"))); }
    catch (er) { b.disabled = false; kabari("galat", er.status === 409 ? t("akb.g.berubah") : galatTeks(er.kode || "umum")); }
  });
  dlg.addEventListener("submit", async (e) => {
    e.preventDefault();
    const alasan = dlg.querySelector("#akbAlasan").value.trim(), pesan = dlg.querySelector("#akbDlgPesan"), kirim = e.target.querySelector("button[type=submit]"), { id, aksi } = S.pilih;
    if (aksi === "tolak" && alasan.length < 3) { pesan.innerHTML = pesanHtml("galat", t("akb.g.alasan")); dlg.querySelector("#akbAlasan").focus(); return; }
    kirim.disabled = true;
    try { await jalankan(id, aksi, alasan ? { alasan } : {}); dlg.close(); nanti(() => kabari("ok", t("akb.ok." + aksi))); }
    catch (er) { kirim.disabled = false; pesan.innerHTML = pesanHtml("galat", er.status === 409 ? t("akb.g.berubah") : er.status === 422 ? t("akb.g.alasan") : galatTeks(er.kode || "umum")); }
  });
  muat();
}
