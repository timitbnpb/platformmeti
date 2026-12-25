/* Tab Ringkasan mingguan di /sekretariat: teks siap salin untuk grup pengurus. Server menyusunnya dari data; surat rahasia, nama orang, dan perihal surat tidak ikut.
   Tidak ada yang disimpan: tiap buka dihitung ulang untuk rentang yang dipilih. Hanya admin dan super. */
import { t, tanggal } from "/i18n.js";
import { esc, nanti, hantuHtml } from "/inti/umum.js";
import { exHtml, pilihHtml } from "/inti/komponen.js";
import { kirim, gagalHtml, salinHtml, pasangSalin, catatHtml, tanpaData } from "/sekretariat_umum.js";

export function pasang(el) {
  let hari = "7", d = null;
  const w = () => el.querySelector("[data-isi]");
  const rangka = () => {
    el.innerHTML = exHtml({ ikon: "whatsapp", topik: t("sek.tab.ringkasan"), judulHtml: esc(t("sek.r.judul")), subHtml: esc(t("sek.r.sub")),
      isiHtml: `${catatHtml("sek.r.catat")}<div class="sek-alat">${pilihHtml({ id: "sekRHari", ikon: "kalender", label: t("sek.r.rentang"), opsi: ["7", "14", "30"].map((n) => [n, t("sek.r.hari", { n })]), nilai: hari })}</div><div data-isi class="sek-susun">${hantuHtml(4)}</div>` });
  };
  const lukis = () => { if (d) w().innerHTML = `${tanpaData(d.teks) ? catatHtml("sek.tanpa_data") : ""}<p class="jm-bantu">${esc(t("sek.r.periode", { dari: tanggal(d.dari), sampai: tanggal(d.sampai) }))}</p><pre class="sek-pra" id="sekRTeks" tabindex="0">${esc(d.teks)}</pre><div class="sek-aksi">${salinHtml("sekRTeks", "sek.r.salin")}</div>`; };
  async function muat() {
    try { d = await kirim("/api/sekretariat/ringkasan?hari=" + encodeURIComponent(hari)); } catch (e) { d = null; if (w()) w().innerHTML = gagalHtml(e); return; }
    if (el.isConnected && w()) lukis();
  }
  pasangSalin(el);
  el.addEventListener("change", (e) => { if (e.target.id === "sekRHari") { hari = e.target.value; nanti(() => { w().innerHTML = hantuHtml(4); muat(); }); } });
  el.addEventListener("click", (e) => { if (e.target.closest("[data-aksi=ulang]")) { w().innerHTML = hantuHtml(4); muat(); } });
  document.addEventListener("jm:bahasa", () => { if (el.isConnected) nanti(() => { rangka(); lukis(); }); });
  rangka();
  return muat();
}
