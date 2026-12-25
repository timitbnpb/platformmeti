/* Penggambar kode grafik (daftar putih GRAFIK di tulisan_isi.js) dari potret data situs; dipakai halaman baca dan pratinjau. */
import { t, bahasaData } from "/i18n.js";
import { esc } from "/inti/umum.js";
import { garis } from "/grafik.js";
import { GRAFIK } from "/tulisan_isi.js";

const tahunUrut = (baris) => [...new Set(baris.map((b) => b.tahun))].sort((a, b) => a - b);
const seri = (baris, th, kunci, kode, nama, nilai) => kode.map((k) => ({ nama: nama(k), v: th.map((y) => baris.find((b) => b[kunci] === k && b.tahun === y)?.[nilai] ?? null) }));
export const TARGET = "ken-2030"; // PP 40/2025
const GAMBAR = {
  "kapasitas-tren": (d) => {
    const th = tahunUrut(d.baris);
    const s = seri(d.baris, th, "teknologi", ["air", "panas_bumi", "surya", "bayu"], (k) => t("med.g." + k), "kapasitas_mw");
    return { judul: t("med.g.kapasitas"), grafik: () => garis(th.map(String), s, { label: t("med.g.kapasitas") }), sumber: d.sumber };
  },
  "bauran-bulanan": (d) => {
    const th = tahunUrut(d.baris);
    const s = seri(d.baris, th, "sumber_listrik", ["Coal", "Gas", "Hydro", "Solar", "Bioenergy"], (k) => t("med.g." + k), "porsi_persen");
    return { judul: t("med.g.bauran"), grafik: () => garis(th.map(String), s, { d: 1, label: t("med.g.bauran") }), sumber: d.sumber };
  },
  "target-realisasi": (d) => {
    const x = d.target.find((y) => y.id === TARGET); // id tetap: target yang berlaku, bukan sekadar yang pertama berseri
    const th = Array.from({ length: x.tahun - x.seri[0].t + 1 }, (_, i) => x.seri[0].t + i), judul = x.nama[bahasaData()] || x.nama.id;
    const s = [{ nama: t("med.g.realisasi"), v: th.map((y) => x.seri.find((p) => p.t === y)?.v ?? null), sorot: true }, { nama: t("med.g.target"), v: th.map((y) => (y === x.tahun ? x.nilai : null)) }];
    return { judul, grafik: () => garis(th.map(String), s, { d: 1, label: judul }), catatan: x.catatan?.[bahasaData()] || x.catatan?.id, sumber: [{ judul: x.dokumen, url: x.url }, x.sumberRealisasi] };
  },
};
export async function gambarGrafik(akar) {
  if (!document.querySelector('link[href="/grafik.css"]')) document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href: "/grafik.css" }));
  for (const f of akar.querySelectorAll("figure[data-grafik]")) {
    try {
      const d = await (await fetch(GRAFIK[f.dataset.grafik])).json();
      const g = GAMBAR[f.dataset.grafik](d);
      const sah = (Array.isArray(g.sumber) ? g.sumber : []).filter((s) => /^https:\/\//.test(s.url));
      const sumber = [...new Map(sah.map((s) => [s.penerbit || s.judul, s])).values()].slice(0, 3);
      f.innerHTML = `<p><b>${esc(g.judul)}</b></p>${g.grafik()}<figcaption>${esc(t("med.sumber"))}: ${sumber.map((s) => `<a href="${esc(s.url)}" rel="noopener">${esc(s.penerbit || s.judul)}</a>`).join(", ")}${g.catatan ? `. ${esc(g.catatan)}` : ""}</figcaption>`;
    } catch { f.textContent = t("med.g.gagal"); }
  }
}
