/* Lipatan grafik dari proyek_terpadu: data baru diambil saat dibuka. Teks dwibahasa di /data/teks_portofolio.json. */
import { bahasaData } from "/i18n.js";
import { esc, hantuHtml } from "/inti/umum.js";

const ambil = (n) => fetch(`/data/${n}.json`).then((r) => { if (!r.ok) throw new Error(n); return r.json(); });

/** Pasang <details> di `wadah`; gambar(tt, ...data) mengembalikan HTML. `sesudah(el)` dipanggil tiap kali isinya digambar. */
export async function lipatan(wadah, kunciRingkas, berkas, gambar, sesudah) {
  let teks;
  try { teks = await ambil("teks_portofolio"); } catch { return; }
  const tt = (k, p = {}) => String((teks[bahasaData()] || teks.id)[k] ?? teks.id[k] ?? k).replace(/\{(\w+)\}/g, (m, n) => p[n] ?? m);
  const d = document.createElement("details");
  d.className = "jm-ex";
  let data = null;
  const kepala = () => `<summary class="jm-ex-hd"><div class="jm-ex-teks"><h3 class="jm-ex-j">${esc(tt(kunciRingkas))}</h3></div></summary>`;
  d.innerHTML = kepala() + `<div class="jm-ex-bd"></div>`;
  wadah.append(d);
  const isi = () => { const el = d.querySelector(".jm-ex-bd"); el.innerHTML = gambar(tt, ...data); sesudah?.(el); };
  d.addEventListener("toggle", async () => {
    if (!d.open || data) return;
    const el = d.querySelector(".jm-ex-bd");
    el.innerHTML = hantuHtml(3);
    try { data = await Promise.all(berkas.map(ambil)); isi(); } catch { data = null; el.innerHTML = `<p class="jm-bantu" role="alert">${esc(tt("gagal"))}</p>`; }
  });
  document.addEventListener("jm:bahasa", () => { d.querySelector("summary").outerHTML = kepala(); if (data) isi(); });
}
