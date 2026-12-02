/* Agregat survei anggota tahunan untuk pengurus, admin, dan super (GET /api/survei-tahunan/agregat; kontrak LAPORAN-BACKEND gelombang 4, "Sisa audit" butir 69).
   BELUM DIPASANG di halaman mana pun: /otorisasi sedang dipegang agent lain. Cara memasang (induk), di tab pengurus:
     import("/survei_agregat.js").then((m) => m.pasangSurveiAgregat(el));
   Supresi dikerjakan server (k = 5, komplementer); layar tidak pernah menghitung ulang sel yang ditekan. Peran lain menerima 403 dan kartu tidak digambar.
   Daftar pertanyaan masih draf (menunggu persetujuan pemilik), jadi kartunya berlabel. */
import { t, ada, angka } from "/i18n.js";
import { api, esc, ikon, hantuHtml, galatHtml } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";

const BUTIR = [["kepuasan", "svt.kp."], ["rekomendasi", "svt.rk."], ["tantangan", "svt.tt."], ["manfaat", "svt.mf."], ["prioritas", "bid.n."]];
const lab = (awal, k) => (ada(awal + k) ? t(awal + k) : k);

function tabelHtml([butir, awal], d) {
  const x = d[butir];
  if (!x) return "";
  const barisHtml = () => x.sel.map((s) => `<tr><td data-l="${esc(t("svt.ag.c.jawaban"))}">${esc(lab(awal, s.kunci))}</td><td class="jm-num" data-l="${esc(t("svt.ag.c.n"))}">${s.tekan ? `<span class="jm-pil jm-pil-mati">${esc(t("svt.ag.tekan"))}</span>` : esc(angka(s.n))}</td></tr>`).join("");
  const kakiHtml = () => typeof x.total === "number" ? `<tfoot><tr><th scope="row">${esc(t("svt.ag.total"))}</th><td class="jm-num">${esc(angka(x.total))}</td></tr></tfoot>` : "";
  return `<section class="sva-butir"><h3>${esc(t("svt.q." + butir))}</h3><div class="jm-gulir"><table class="jm-tabel"><thead><tr><th scope="col">${esc(t("svt.ag.c.jawaban"))}</th><th scope="col" class="jm-num">${esc(t("svt.ag.c.n"))}</th></tr></thead><tbody>${barisHtml()}</tbody>${kakiHtml()}</table></div></section>`;
}

export async function pasangSurveiAgregat(el, { tahun } = {}) {
  if (!document.querySelector('link[href="/survei_agregat.css"]')) document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href: "/survei_agregat.css" }));
  const bungkus = (subHtml, isiHtml) => exHtml({ id: "survei-agregat", ikon: "survei", topik: t("svt.ag.topik"), judulHtml: esc(t("svt.ag.j")), subHtml, isiHtml });
  const drafHtml = () => `<p class="jm-bantu"><span class="jm-pil jm-pil-warn">${esc(t("svt.draf"))}</span> ${esc(t("svt.draf_ket"))}</p>`;
  el.innerHTML = bungkus("", hantuHtml(4));
  let d;
  try { d = await api("/api/survei-tahunan/agregat" + (tahun ? "?tahun=" + encodeURIComponent(tahun) : "")); }
  catch (e) { el.innerHTML = e.status === 403 || e.kode === "fitur_belum_aktif" ? "" : bungkus("", galatHtml(e.kode || "umum")); return; }
  if (d.tersembunyi) { el.innerHTML = bungkus(esc(t("svt.ag.th", { th: d.tahun })), `<div class="jm-kosong">${ikon("kunci", 32)}<p>${esc(t("svt.ag.sembunyi", { k: angka(d.k) }))}</p></div>${drafHtml()}`); return; }
  el.innerHTML = bungkus(esc(t("svt.ag.sub", { th: d.tahun, n: angka(d.n) })), `${drafHtml()}<div class="sva-kisi">${BUTIR.map((b) => tabelHtml(b, d)).join("")}</div><p class="jm-bantu">${esc(t("svt.ag.catatan", { k: angka(d.k) }))}</p>`);
}
