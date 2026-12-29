/* /banding?tab=dunia10, bagian negara mitra: grafik komitmen IATI lalu satu lipatan per negara (kerangka, pendanaan, proyek, perusahaan, celah).
   Data /data/mitra_negara.json (scripts/pipa/mitra_negara.mjs); teks /data/teks_mitra_negara.json. */
import { muatTeks, tt, num, tgl, seksi, catatan as catatanHtml } from "/info_kerangka.js";
import { bahasaData } from "/i18n.js";
import { esc, galatHtml } from "/inti/umum.js";
import { batangHtml, pasangBar } from "/analisis.js";

/** Celah yang bisa dihitung dari data (EST); urutan tetap. */
export const celah = (n) => [
  !n.iati && !n.pinjaman_tiongkok && "mt.c.dana",
  n.pinjaman_tiongkok && !n.pinjaman_tiongkok.ebt && "mt.c.ebt",
  !n.proyek.n && "mt.c.proyek",
  !n.perusahaan.n && "mt.c.firma",
].filter(Boolean);

const negara = (k) => new Intl.DisplayNames([bahasaData()], { type: "region" }).of(k);
const namaHtml = (n) => `<img class="jm-bd" src="/img/bendera/${esc(n.iso2.toLowerCase())}.svg" width="20" height="15" alt="" loading="lazy" data-galat="hapus"> ${esc(negara(n.iso2))}`;
const juta = (usd) => num(usd / 1e6, usd < 1e8 ? 1 : 0);

function danaHtml(n) {
  const a = n.iati, c = n.pinjaman_tiongkok, l = [];
  if (a) l.push(`<a href="/investasi#pembiayaan">${esc(tt("mt.iati", { v: juta(a.usd), n: num(a.n), a: a.dari, b: a.sampai }))}</a>`);
  if (c) l.push(esc(tt("mt.cn", { v: num(c.usd_juta), n: num(c.n), a: c.dari, b: c.sampai, e: num(c.ebt) })));
  return l.join("<br>") || "-";
}
function negaraHtml(n) {
  const barisHtml = (k, isiHtml) => `<dt>${esc(tt("mt.k." + k))}</dt><dd>` + isiHtml + "</dd>";
  const firmaHtml = n.perusahaan.contoh.map((f) => (f.id ? `<a href="/o/${encodeURIComponent(f.id)}">${esc(f.nama)}</a>` : esc(f.nama))).join(", ");
  return `<details><summary>${namaHtml(n)}</summary><dl>${
    barisHtml("kerangka", n.kerangka.map((x) => `${esc(tgl(x.tanggal))}: <a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x[bahasaData()] || x.id)}</a>`).join("<br>"))}${
    barisHtml("dana", danaHtml(n))}${
    barisHtml("proyek", n.proyek.n ? `${esc(tt("mt.proyek", { n: num(n.proyek.n), mw: num(n.proyek.mw) }))} <span class="jm-pil jm-pil-warn">EST</span><br>${esc(n.proyek.nama.join(", "))}` : "-")}${
    barisHtml("firma", n.perusahaan.n ? `${esc(tt("mt.firma", { n: num(n.perusahaan.n) }))}: ${firmaHtml}` : "-")}${
    barisHtml("celah", celah(n).map((k) => esc(tt(k))).join(" ") || esc(tt("mt.c.tidak")))}</dl></details>`;
}

export async function pasangMitra(el) {
  let d;
  try {
    const [r] = await Promise.all([fetch("/data/mitra_negara.json"), muatTeks("mitra_negara")]);
    if (!r.ok) throw new Error("mitra");
    d = await r.json();
  } catch { el.innerHTML = galatHtml("layanan", true); return; }
  const urut = d.negara.filter((n) => n.iati).sort((a, b) => b.iati.usd - a.iati.usd);
  const judul = tt("mt.judul", { a: negara(urut[0].iso2), v: juta(urut[0].iati.usd) });
  el.innerHTML = seksi({ id: "ex-mitra", ik: "globe", topik: tt("mt.topik"), judul, turunan: false, sub: tt("mt.sub"),
    isi: `${batangHtml(urut.map((n) => ({ label: negara(n.iso2), bagian: [{ nilai: n.iati.usd / 1e6, kelas: "jm-an-id" }], teks: juta(n.iati.usd) })), { label: judul })}${d.negara.map((n) => negaraHtml(n)).join("")}${catatanHtml(tt("mt.cara", { t: tgl(d.dibangun_pada) }))}` });
  pasangBar(el);
}
