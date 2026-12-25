/* Tombol "Buat draf berita" (RANCANGAN-INDUK-100 butir 89) untuk laporan wilayah yang disetujui dan risalah yang sah. Hanya admin; server menegakkannya.
   Draf belum terbit dan berisi tanda "tulis ulang sebelum terbit"; sesudah dibuat, admin dibawa ke penyunting berita di /admin?tab=metiberita.
   Satu pendengar klik di dokumen: halaman cukup menaruh tombolDrafHtml(). */
import { t } from "/i18n.js";
import { api, esc, ikon, galatTeks, pesanHtml } from "/inti/umum.js";

/** sumber: wilayah_laporan | risalah. */
export const tombolDrafHtml = (sumber, id) => `<button type="button" class="jm-tbl jm-tbl-kecil" data-draf-berita="${esc(sumber)}" data-id="${Number(id)}">${ikon("berita", 14)}<span>${esc(t("bdr.buat"))}</span></button>`;

document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-draf-berita]");
  if (!b || b.disabled) return;
  b.disabled = true; b.setAttribute("aria-busy", "true"); // chrome urgent: tombol terkunci seketika
  b.parentElement.querySelector(".bdr-pesan")?.remove();
  try {
    const r = await api("/api/admin/berita-draf", { metode: "POST", badan: { sumber: b.dataset.drafBerita, id: Number(b.dataset.id) } });
    location.assign("/admin?tab=metiberita&ref=" + encodeURIComponent(r.ref));
  } catch (x) {
    b.disabled = false; b.removeAttribute("aria-busy");
    b.insertAdjacentHTML("afterend", `<span class="bdr-pesan">${pesanHtml("galat", x.status === 404 ? t("bdr.g.belum") : galatTeks(x.kode || "umum"))}</span>`);
  }
});
