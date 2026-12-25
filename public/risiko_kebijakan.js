/* /risiko: peta panas isu kebijakan per teknologi. Data /data/{isu,regulasi,proyek}.json dimuat saat bagian mendekati layar.
   INP: sel menyala seketika, daftar isu menyusul lewat nanti(). */
import { t } from "/i18n.js";
import { esc, ikon, nanti, hantuHtml, galatHtml } from "/inti/umum.js";
import { muatData } from "/analisis.js";
import { muatTeks, tt, num, seksi, catatan, sumber, labelPil } from "/info_kerangka.js";
import { panas, isuSel, tingkat, KOLOM } from "/risiko_kebijakan_hitung.js";

const HASH = "#isu-kebijakan";
let siap = null;
const muat = () => (siap ??= Promise.all([muatData("isu.json"), muatData("regulasi.json"), muatData("proyek.json"), muatTeks("risiko_kebijakan")])
  .catch((e) => { siap = null; throw e; }));

export function pasangPanasKebijakan(induk) {
  const el = document.createElement("div");
  induk.append(el);
  const bangun = () => gambar(el);
  if (location.hash === HASH) { bangun().then(() => el.scrollIntoView()); return; }
  el.innerHTML = hantuHtml(4);
  const o = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); bangun(); } }, { rootMargin: "400px" });
  o.observe(el);
}

async function gambar(el) {
  let isu, reg, pj;
  try { [isu, reg, pj] = await muat(); } catch {
    el.innerHTML = galatHtml("jaringan");
    el.querySelector("[data-aksi=ulang]")?.addEventListener("click", () => gambar(el));
    return;
  }
  const h = panas(isu.baris, reg.baris, pj.baris);
  const nama = (k) => tt("tek." + k);
  const selHtml = (b, k, v, kls) => `<td data-label="${esc(tt("rk.k." + k))}" class="jm-tengah"><button type="button" class="rk-sel rk-h${Number(kls)}" data-tek="${esc(b.tek)}" data-kol="${esc(k)}" aria-pressed="false" aria-label="${esc(`${nama(b.tek)}, ${tt("rk.k." + k)}: ${num(v)}`)}">${esc(v ? num(v) : "-")}</button></td>`;
  const barisHtml = (b) => [`<tr><td data-label="${esc(tt("rk.k.tek"))}"><b>${esc(nama(b.tek))}</b></td>`, ...KOLOM.map((k) => selHtml(b, k, b.n[k], tingkat(b.n[k], h.maks[k]))), selHtml(b, "skor", b.skor, tingkat(b.skor, 100)), `</tr>`].join("");
  const unik = new Set(h.baris.flatMap((b) => b.isu.map((i) => i.id))).size;
  const isi = [`<p>${labelPil("rk.hipotesis")}</p><div class="jm-gulir"><table class="jm-tabel rk-peta" data-urut="tidak" aria-label="${esc(tt("rk.topik"))}"><thead><tr><th scope="col" data-urut="tidak">${esc(tt("rk.k.tek"))}</th>`,
    ...[...KOLOM, "skor"].map((k) => `<th scope="col" data-urut="tidak" class="jm-tengah">${esc(tt("rk.k." + k))}</th>`), `</tr></thead><tbody>`,
    ...h.baris.map(barisHtml),
    `</tbody></table></div><div class="rk-daftar" aria-live="polite"><p class="jm-bantu">${esc(tt("rk.pilih"))}</p></div><details class="rk-cara" data-jendela><summary>${ikon("metode", 16)}<span>${esc(t("bukti.cara"))}</span></summary>`,
    catatan(tt("rk.cara", { a: num(h.maks.isu), b: num(h.maks.reg), c: num(h.maks.proyek), n: num(h.tanpa) })), `</details>`,
    sumber([{ sumber: tt("rk.sumber.isu"), url: "/isu", tanggal: isu.dibangun_pada }, { sumber: tt("rk.sumber.reg"), url: "/regulasi", tanggal: reg.dibangun_pada }, { sumber: tt("rk.sumber.proyek"), url: "/proyek", tanggal: pj.dibangun_pada }])].join("");
  el.innerHTML = seksi({ id: "isu-kebijakan", ik: "peringatan", topik: tt("rk.topik"), judul: tt("rk.judul", { n: unik, m: h.baris.length }), turunan: false, sub: tt("rk.sub"), csv: true, isi });
  const ex = el.querySelector(".jm-ex");
  ex.addEventListener("jm:csv", (e) => { e.detail.baris = [["rk.k.tek", ...[...KOLOM, "skor"].map((k) => "rk.k." + k)].map((k) => tt(k)), ...h.baris.map((b) => [nama(b.tek), ...KOLOM.map((k) => b.n[k]), b.skor])]; });
  ex.addEventListener("click", (e) => {
    const t = e.target.closest(".rk-sel"); if (!t) return;
    for (const b of ex.querySelectorAll(".rk-sel")) b.setAttribute("aria-pressed", String(b === t));
    nanti(() => daftar(ex.querySelector(".rk-daftar"), h.baris.find((b) => b.tek === t.dataset.tek), t.dataset.kol, reg.baris, pj.baris));
  });
}

function daftar(el, b, kol, regulasi, proyek) {
  const reg = new Map(regulasi.map((r) => [r.id, r])), pj = new Map(proyek.map((p) => [p.id, p]));
  const a = isuSel(b, kol);
  const tautHtml = (i) => (kol === "reg" ? i.reg.map((id) => `<a href="/regulasi?id=${encodeURIComponent(id)}">${esc(`${String(reg.get(id).jenis).toUpperCase()} ${reg.get(id).nomor}/${reg.get(id).tahun}`)}</a>`) : kol === "proyek" ? i.proyek.map((id) => `<a href="/p/${encodeURIComponent(id)}">${esc(pj.get(id).nama)}</a>`) : []).join("");
  el.innerHTML = `<h3 class="jm-bantu">${esc(tt("rk.daftar", { tek: tt("tek." + b.tek), kolom: tt("rk.k." + kol), n: num(a.length) }))}</h3>${a.length ? `<ul class="rk-isu">${a.map((i) => `<li><a href="/isu#${encodeURIComponent(i.id)}">${esc(i.judul)}</a>${i[kol]?.length && kol !== "isu" && kol !== "skor" ? `<span>${tautHtml(i)}</span>` : ""}</li>`).join("")}</ul>` : `<p class="jm-bantu">${esc(tt("rk.kosong"))}</p>`}`;
}
