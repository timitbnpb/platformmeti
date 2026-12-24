/* Daftar periksa buku pengetahuan: centang tersimpan di peramban ini saja, tenggat dihitung dari satu tanggal yang diisi pembaca. Data: /data/pengetahuan/periksa/<buku>.json. */
import { t, tanggal, bahasa } from "/i18n.js";
import { esc, ikon } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { geserHari } from "/inti/geser_hari.js";

const L = (o) => o?.[bahasa()] || o?.id || "", KUNCI = "meti_periksa:", DATA = new Map();
const baca = (id) => { try { const o = JSON.parse(localStorage.getItem(KUNCI + id)); return { tgl: /^\d{4}-\d\d-\d\d$/.test(o?.tgl) ? o.tgl : "", ya: Array.isArray(o?.ya) ? o.ya : [] }; } catch { return { tgl: "", ya: [] }; } };
const tulis = (id, o) => { try { o.tgl || o.ya.length ? localStorage.setItem(KUNCI + id, JSON.stringify(o)) : localStorage.removeItem(KUNCI + id); } catch { /* penyimpanan penuh atau diblokir: centang tetap jalan sampai halaman ditutup */ } };

const tenggat = (d, b, tgl) => {
  if (b.hari == null) return "";
  const x = geserHari(tgl, b.hari, d.acuan?.arah);
  return x ? tanggal(x) : t("pgt.dp.hari_" + (d.acuan?.arah === "mundur" ? "mundur" : "maju"), { n: b.hari });
};
const selesai = (d, o) => t("pgt.dp.maju", { a: d.butir.filter((b) => o.ya.includes(b.k)).length, b: d.butir.length });

export function periksaHtml(d) {
  DATA.set(d.id, d);
  const o = baca(d.id);
  const butirHtml = (b) => `<li><label class="pg-dp-b"><input type="checkbox" data-dp="${esc(d.id)}" value="${esc(b.k)}"${o.ya.includes(b.k) ? " checked" : ""}><span><b>${esc(L(b.teks))}</b>${b.ket ? `<small>${esc(L(b.ket))}</small>` : ""}</span></label><span class="pg-dp-t">${b.hari == null ? "" : `<b data-dp-t="${esc(b.k)}">${esc(tenggat(d, b, o.tgl))}</b>`}<small>${esc(t("pgt.dp." + (b.dasar === "aturan" ? "aturan" : "saran")))}</small></span></li>`;
  const sumber = d.sumber.map((s) => `<a href="${esc(/^(https:\/\/|\/(?!\/))/.test(s.url) ? s.url : "")}"${s.url.startsWith("/") ? "" : ' target="_blank" rel="noopener noreferrer"'}>${esc(s.nama)}</a>`);
  return exHtml({ id: "dp-" + d.id, ikon: "centang", tingkat: "h3", judulHtml: esc(L(d.judul)), subHtml: esc(L(d.ringkas)),
    isiHtml: `<div class="pg-dp-atas">${d.acuan ? `<label class="pg-dp-tgl"><span>${esc(L(d.acuan.label))}</span><input type="date" data-dp-tgl="${esc(d.id)}" value="${esc(o.tgl)}"></label>` : ""}<output class="pg-dp-n" data-dp-n="${esc(d.id)}">${esc(selesai(d, o))}</output><button type="button" class="jm-tbl jm-tbl-kecil" data-dp-ulang="${esc(d.id)}">${ikon("balik", 16)}<span>${esc(t("pgt.dp.ulang"))}</span></button></div>
    <ul class="pg-dp">${d.butir.map((b) => butirHtml(b)).join("")}</ul><p class="pg-dg-kaki">${sumber.length ? `${esc(t("jm.sumber"))}: ${sumber.join(", ")}.` : ""} ${d.catatan ? esc(L(d.catatan)) : ""}</p>` });
}

/** Satu pendengar untuk semua daftar di dalam el; panggil sekali. */
export function pasangPeriksa(el) {
  const segarkan = (id, o) => {
    const d = DATA.get(id), w = document.getElementById("dp-" + id);
    tulis(id, o);
    w.querySelector("[data-dp-n]").textContent = selesai(d, o);
    for (const x of w.querySelectorAll("[data-dp-t]")) x.textContent = tenggat(d, d.butir.find((b) => b.k === x.dataset.dpT), o.tgl);
  };
  el.addEventListener("change", (e) => {
    const c = e.target, id = c.dataset.dp || c.dataset.dpTgl;
    if (!DATA.has(id)) return;
    const w = document.getElementById("dp-" + id);
    segarkan(id, { tgl: w.querySelector("[data-dp-tgl]")?.value || "", ya: [...w.querySelectorAll("[data-dp]:checked")].map((x) => x.value) });
  });
  el.addEventListener("click", (e) => {
    const id = e.target.closest("[data-dp-ulang]")?.dataset.dpUlang;
    if (!DATA.has(id)) return;
    const w = document.getElementById("dp-" + id), g = w.querySelector("[data-dp-tgl]");
    for (const x of w.querySelectorAll("[data-dp]")) x.checked = false;
    if (g) g.value = "";
    segarkan(id, { tgl: "", ya: [] });
  });
}
