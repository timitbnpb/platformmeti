/* Pilihan tampilan Daftar atau Kartu, satu komponen untuk semua halaman (dipakai /tentang dan /berita).
   Tanpa impor supaya logikanya bisa diuji node:test; t dan ikon diserahkan pemanggil. Gaya: /inti/tampilan.css. */
export const TAMPILAN = ["daftar", "kartu"];
export const tampilanSah = (v, bawaan = "kartu") => (TAMPILAN.includes(v) ? v : bawaan);
const gudang = () => { try { return globalThis.localStorage || null; } catch { return null; } };
/** Pilihan tersimpan per halaman (kunci = nama halaman); penyimpanan mati atau isinya rusak = bawaan. */
export function bacaTampilan(kunci, bawaan = "kartu", g = gudang()) {
  try { return tampilanSah(g?.getItem("jm.tampil." + kunci), bawaan); } catch { return tampilanSah(bawaan); }
}
export function simpanTampilan(kunci, nilai, g = gudang()) {
  try { g?.setItem("jm.tampil." + kunci, tampilanSah(nilai)); } catch { /* mode privat atau kuota penuh: pilihan hanya berlaku di kunjungan ini */ }
}
/** Pasang dua tombol di wadah. Tombol berganti seketika; saatUbah(nilai) milik pemanggil (gambar daftar lewat nanti()). Mengembalikan pembaca nilai. */
export function pasangTampilan(wadah, { kunci, bawaan = "kartu", t, ikon, saatUbah }) {
  let nilai = bacaTampilan(kunci, bawaan);
  const tulis = () => {
    wadah.className = "jm-seg jm-tampil";
    wadah.setAttribute("role", "group");
    wadah.setAttribute("aria-label", t("jm.tampil.grup"));
    wadah.innerHTML = TAMPILAN.map((v) => `<button type="button">${ikon(v, 18)}<span></span></button>`).join("");
    [...wadah.children].forEach((b, i) => {
      b.dataset.tampil = TAMPILAN[i];
      b.setAttribute("aria-pressed", String(TAMPILAN[i] === nilai));
      b.lastElementChild.textContent = t("jm.tampil." + TAMPILAN[i]);
    });
  };
  tulis();
  wadah.addEventListener("click", (e) => {
    const b = e.target.closest("[data-tampil]");
    if (!b || b.dataset.tampil === nilai) return;
    nilai = b.dataset.tampil;
    for (const x of wadah.querySelectorAll("[data-tampil]")) x.setAttribute("aria-pressed", String(x === b));
    simpanTampilan(kunci, nilai);
    saatUbah(nilai);
  });
  document.addEventListener("jm:bahasa", tulis);
  return () => nilai;
}
