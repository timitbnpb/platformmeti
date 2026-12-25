/* Kode dan QR cek keaslian surat keluar (POST /api/persuratan/keluar/:id/kode). Kode tetap per surat; tautannya membuka halaman publik
   yang hanya menampilkan nomor, tanggal, perihal, dan status. Ini bukan tanda tangan elektronik, dan layar mengatakannya. */
import { t } from "/i18n.js";
import { esc, ikon, hantuHtml, pesanHtml } from "/inti/umum.js";
import { kirim, teksGalat, salinHtml, pasangSalin, catatHtml } from "/sekretariat_umum.js";

let nomor = 0;
/* hitam di atas putih di kedua tema: pemindai butuh kontras penuh, jadi warnanya tidak ikut token tema */
async function qrHtml(teks) {
  const qr = (await import("/vendor/qrcode/qrcode.mjs")).default(0, "M");
  qr.addData(teks); qr.make();
  const n = qr.getModuleCount(), m = 3, sisi = n + 2 * m;
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Number(sisi)} ${Number(sisi)}" role="img" aria-label="${esc(t("pst.q.alt"))}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${esc(d)}" fill="#000"/></svg>`;
}
/** s: surat keluar yang sudah bernomor ({ id, nomor }). */
export async function bukaKode(s) {
  const d = document.createElement("dialog"), id = "pstq" + ++nomor;
  d.className = "jm-dlg bo-dlg"; d.setAttribute("aria-labelledby", id);
  d.innerHTML = `<div class="jm-form"><h2 id="${esc(id)}">${esc(t("pst.q.judul"))}</h2><p>${esc(t("pst.q.isi", { nomor: s.nomor || "-" }))}</p><div data-isi>${hantuHtml(3)}</div>
    <div class="jm-aksi"><button type="button" class="jm-tbl" data-tutup autofocus>${esc(t("jm.tutup"))}</button></div></div>`;
  d.addEventListener("click", (e) => { if (e.target.closest("[data-tutup]")) d.close(); });
  d.addEventListener("close", () => d.remove());
  pasangSalin(d);
  document.body.append(d); d.showModal();
  const w = d.querySelector("[data-isi]");
  try {
    const h = await kirim(`/api/persuratan/keluar/${encodeURIComponent(s.id)}/kode`, "POST", {});
    let qr = "";
    try { qr = await qrHtml(h.url); } catch (e) { /* pustaka QR gagal dimuat: tautannya tetap bisa disalin */ }
    w.innerHTML = `<div class="sek-qr"><div data-qr></div><code class="bo-kode" id="${esc(id)}u">${esc(h.url)}</code>
      <div class="sek-aksi">${salinHtml(id + "u", "pst.q.salin")}${qr ? `<a class="jm-tbl" data-unduh download="${esc("qr-surat-" + s.id + ".svg")}">${ikon("unduh", 16)}<span>${esc(t("pst.q.unduh"))}</span></a>` : ""}</div></div>${catatHtml("pst.q.bukan_ttd")}`;
    w.querySelector("[data-qr]").innerHTML = qr;
    const a = w.querySelector("[data-unduh]");
    if (a) { a.href = URL.createObjectURL(new Blob([qr], { type: "image/svg+xml" })); d.addEventListener("close", () => URL.revokeObjectURL(a.href)); }
  } catch (e) { w.innerHTML = pesanHtml("galat", teksGalat(e, "pst.q.g.")); }
}
