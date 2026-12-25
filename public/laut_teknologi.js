/* /energi-laut, tab Teknologi. Bagian "teknologi": tiap cara menangkap tenaga ombak dengan gambar cara kerja, kesiapan, ukuran, kelebihan,
   kekurangan, dan kecocokannya di Indonesia. Bagian "pemasok": pembuat alat yang tercatat. Kesiapan dan faktor kapasitas ditulis apa adanya. */
import { D, t, angka, ex, esc, ikon, L, nf, rent, ada, larik, pilHtml, lb, rujukHtml, buktiPilHtml, belumHtml, kosongHtml, tabel, lukis, luarHtml, benderaHtml, namaNegara, persen } from "/laut_umum.js";
import { gambarHtml } from "/laut_gambar.js";

const IK_LETAK = { pantai: "wilayah", "pemecah-gelombang": "kawasan", "dekat-pantai": "kapal", "lepas-pantai": "globe" };
/** "1. a 2. b" menjadi daftar langkah; teks tanpa nomor menjadi satu langkah. */
export const langkah = (s) => String(s || "").split(/\s*\d+\.\s+/).map((x) => x.trim()).filter(Boolean);
const fk = (a) => (Array.isArray(a) && ada(a[0]) ? (a[0] === a[1] ? persen(a[0], 0) : t("kjp.rentang", { a: persen(a[0], 0), b: persen(a[1], 0) })) : t("kjp.belum"));

const kartuHtml = (x) => `<article class="elt-tek" id="elt-tek-${esc(x.id)}">
  <div class="elt-tek-g">${gambarHtml(x.id, x.jenis, t("elt.g.label", { nama: L(x.nama) }))}</div>
  <div class="elt-tek-i"><h3>${esc(L(x.nama))} ${rujukHtml(x.sumber_ids)}</h3>
    <p class="pnr-tanda">${pilHtml("elt.letak.", x.letak, IK_LETAK[x.letak])}<span class="pnr-tek">TRL ${esc(ada(x.trl) ? nf(x.trl, 0) : t("kjp.belum"))}</span>${buktiPilHtml(x.tingkat_bukti)}</p>
    <ol class="elt-langkah">${langkah(L(x.cara_kerja)).map((s) => `<li>${esc(s)}</li>`).join("")}</ol>
    <dl class="pnr-butir"><div><dt>${esc(t("elt.k.kapasitas"))}</dt><dd>${esc(rent(x.kapasitas_kw, 0))}${Array.isArray(x.kapasitas_kw) ? " kW" : ""}</dd></div><div><dt>${esc(t("elt.k.fk"))}</dt><dd>${esc(fk(x.faktor_kapasitas))}</dd></div></dl>
    <dl class="pnr-butir elt-butir3"><div><dt>${esc(t("elt.k.lebih"))}</dt><dd>${esc(L(x.kelebihan))}</dd></div><div><dt>${esc(t("elt.k.kurang"))}</dt><dd>${esc(L(x.kekurangan))}</dd></div><div><dt>${esc(t("elt.k.cocok"))}</dt><dd>${esc(L(x.cocok_indonesia))}</dd></div></dl>
  </div></article>`;

function teknologi(el) {
  const a = larik("teknologi");
  if (!a.length) { el.innerHTML = kosongHtml(); return; }
  const matang = a.filter((x) => x.trl >= 9).length, terukur = a.filter((x) => Array.isArray(x.faktor_kapasitas)).length;
  el.innerHTML = ex({ id: "elt-t-trl", ikon: "labu", topik: t("elt.t.ey.trl"), judulHtml: esc(t("elt.t.j.trl", { n: angka(a.length), m: angka(matang), f: angka(terukur) })), subHtml: esc(t("elt.t.s.trl")), isiHtml: `<div id="elt-t-trlg"></div>` })
    + ex({ id: "elt-t-cara", ikon: "metode", topik: t("elt.t.ey.cara"), judulHtml: esc(t("elt.t.j.cara", { n: angka(a.length) })), subHtml: esc(t("elt.t.s.cara")), aksi: false, isiHtml: `<div class="elt-tek-deret">${a.map((x) => kartuHtml(x)).join("")}</div>` });
  lukis(el.querySelector("#elt-t-trlg"), "batang", { baris: [...a].sort((x, y) => (y.trl || 0) - (x.trl || 0)).map((x) => ({ label: L(x.nama), v: x.trl || 0 })), ref: 9 }, { judul: t("elt.t.ey.trl"), satuan: "TRL", d: 0 });
}
function pemasok(el) {
  const a = larik("pemasok");
  if (!a.length) { el.innerHTML = kosongHtml(); return; }
  el.innerHTML = ex({ id: "elt-t-pem", ikon: "pabrik", topik: t("elt.t.ey.pem"), judulHtml: esc(t("elt.t.j.pem", { n: angka(a.length), m: angka(new Set(a.map((x) => x.negara)).size) })), subHtml: esc(t("elt.t.s.pem")), isiHtml: `<div id="elt-t-pemt"></div>` });
  tabel(el.querySelector("#elt-t-pemt"), { satuan: "elt.sat.pemasok", per: 10, urutAwal: 0, menurun: false, kolom: [
    { label: t("elt.c.pemasok"), v: (x) => x.nama, f: (x) => `<b>${luarHtml(x.url, x.nama)}</b> ${rujukHtml(x.sumber_ids)}` },
    { label: t("elt.c.negara"), v: (x) => x.negara, f: (x) => `<span class="rg3-neg">${benderaHtml(x.negara, 18)}<span>${esc(namaNegara(x.negara))}</span></span>` },
    { label: t("elt.c.produk"), v: (x) => L(x.produk), f: (x) => `<span class="rg3-teks">${esc(L(x.produk))}</span>` },
    { label: t("elt.c.tahap"), v: (x) => L(x.tahap), f: (x) => `<span class="rg3-teks">${esc(L(x.tahap))}</span>` },
  ], baris: a });
}
export function mulai(el, k) { if (!D.l) { el.innerHTML = kosongHtml(); return; } (k === "pemasok" ? pemasok : teknologi)(el); }
