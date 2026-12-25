/* /jalan-uruguay tab Pelajaran negara: 11 negara berlistrik terbarukan tinggi dibanding Indonesia, pelajaran lintas negara, lalu rincian
   Uruguay lawan Indonesia (modul tiru) yang baru dimuat saat dibuka. Data: /data/uruguay/negara.json dan negara_rinci.json
   (scripts/pipa/pelajaran_negara.mjs). Porsi listrik dan porsi energi final selalu ditulis terpisah. */
import { t, angka } from "/i18n.js";
import { esc, ikon } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { L, rujukHtml, lukis, tabelHtml } from "/kajian_program_alat.js";
import { muatUru, belumHtml } from "/jalan_uruguay_alat.js";

let N = null, U = null;
const srcHtml = (ids, sumber = N.sumber) => rujukHtml(ids, sumber);
const persen = (v) => `${angka(v, { desimal: 1 })}%`;
const terakhir = (d) => d.nilai.at(-1);
const anPilHtml = () => `<span class="jm-pil jm-pil-warn">${esc(t("jru.ng.analisis"))}</span>`;

/* ---------- jawaban, grafik, tabel ---------- */
function ringkasHtml() {
  const v = N.negara.map((n) => terakhir(n.porsi_listrik)[1]), id = terakhir(N.indonesia.porsi_listrik), esdm = N.indonesia.porsi_listrik_esdm;
  return `<p class="jru-jawab"><b>${esc(t("jru.ng.jawab", { n: angka(N.negara.length), a: persen(Math.min(...v)), b: persen(Math.max(...v)), i: persen(id[1]), th: id[0] }))}</b> ${srcHtml(N.indonesia.porsi_listrik.sumber)} ${esc(t("jru.ng.esdm", { p: persen(esdm.persen), th: esdm.tahun }))} ${srcHtml(esdm.sumber)}</p>`;
}
const deretBaris = () => {
  const semua = [...N.negara.map((n) => [n.id, n.porsi_listrik]), ["indonesia", N.indonesia.porsi_listrik]];
  const tahun = [...new Set(semua.flatMap(([, d]) => d.nilai.map((x) => x[0])))].sort((a, b) => a - b), peta = Object.fromEntries(semua.map(([k, d]) => [k, new Map(d.nilai)]));
  return { seri: semua.map(([k]) => ({ k, nama: k === "indonesia" ? t("jru.indonesia") : L(N.negara.find((n) => n.id === k).nama) })), baris: tahun.map((th) => ({ label: String(th), ...Object.fromEntries(semua.map(([k]) => [k, peta[k].get(th) ?? null])) })) };
};
/* dua sumber, dua angka: disebut terang supaya tidak terbaca bertentangan dengan ubin dan tab Cerita */
const bedaHtml = () => { const k = U?.bauran.at(-1); return k ? `<p class="jm-bantu">${esc(t("jru.ng.beda", { p: persen(100 - k.fosil), th: k.tahun }))}</p>` : ""; };
const tabelNegara = () => tabelHtml([t("jru.ng.k.negara"), t("jru.ng.k.listrik"), t("jru.ng.k.tahun"), t("jru.ng.k.energi"), t("jru.ng.k.tahun_energi")],
  [...N.negara, { nama: t("jru.indonesia"), porsi_listrik: N.indonesia.porsi_listrik, porsi_energi_total: N.indonesia.porsi_energi_total }]
    .map((n) => [L(n.nama), persen(terakhir(n.porsi_listrik)[1]), String(terakhir(n.porsi_listrik)[0]), persen(n.porsi_energi_total.persen), String(n.porsi_energi_total.tahun)]), t("jru.ng.j.negara"));

/* ---------- rincian satu negara (dimuat saat dibuka) ---------- */
const kartuHtml = (n) => `<details class="kjp-lipat" data-negara="${esc(n.id)}"><summary><b>${esc(L(n.nama))}</b><span class="pnr-tanda"><span class="pnr-tek">${esc(t("jru.ng.pil", { p: persen(terakhir(n.porsi_listrik)[1]), th: terakhir(n.porsi_listrik)[0] }))}</span>${n.catatan ? `<span class="jm-pil jm-pil-warn">${esc(t("jru.ng.ada_catatan"))}</span>` : ""}</span></summary>
  <div class="kjp-lipat-isi"><p>${esc(L(n.ringkas))} ${srcHtml([...n.porsi_listrik.sumber])}</p>${n.catatan ? `<p class="jm-bantu">${ikon("peringatan", 16)} ${esc(L(n.catatan))}</p>` : ""}
  <p class="jm-bantu">${esc(t("jru.ng.bauran", { th: n.bauran_tahun }))} ${Object.entries(n.bauran_terbaru).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${esc(t("jru.ng.s." + k))} ${esc(persen(v))}`).join(", ")} ${srcHtml(n.bauran_sumber)}</p>${n.id === "uruguay" ? bedaHtml() : ""}<div class="ng-isi"></div></div></details>`;
const butirHtml = (k, a) => `<h4>${esc(t(k))}</h4><ul class="kjp-daftar">${a.map((x) => `<li>${esc(L(x))}</li>`).join("")}</ul>`;
const teksHtml = (k, x) => `<div><dt>${esc(t(k))}</dt><dd>${esc(L(x))}</dd></div>`;
function rinciHtml(x, sumber) {
  return `<h4>${esc(t("jru.ng.langkah", { n: angka(x.langkah.length) }))}</h4><ol class="kjp-tonggak">${x.langkah.map((l) => `<li><time datetime="${esc(l.tahun)}">${esc(l.tahun)}</time><span>${esc(L(l.apa))} ${srcHtml(l.sumber, sumber)}</span></li>`).join("")}</ol>
    <div class="kjp-dua"><div>${butirHtml("jru.ng.ditiru", x.ditiru)}</div><div>${butirHtml("jru.ng.tidak", x.tidak_bisa_ditiru)}</div></div>${butirHtml("jru.ng.lemah", x.masih_lemah)}
    <dl class="pnr-butir">${teksHtml("jru.ng.modal", x.modal_awal)}${teksHtml("jru.ng.aturan", x.aturan_lembaga)}${teksHtml("jru.ng.biaya", x.pembiayaan)}${teksHtml("jru.ng.seimbang", x.cara_menyeimbangkan)}${teksHtml("jru.ng.warga", x.biaya_warga)}</dl><p class="jm-bantu">${esc(t("jru.ng.sumber"))} ${srcHtml(x.sumber, sumber)}</p>`;
}
async function bukaNegara(d) {
  const isi = d.querySelector(".ng-isi");
  if (!d.open || isi.childElementCount) return;
  const R = await muatUru("negara_rinci"), x = R?.negara[d.dataset.negara];
  isi.innerHTML = x ? rinciHtml(x, R.sumber) : belumHtml();
}

/* ---------- pelajaran lintas negara ---------- */
const namaIso = (iso) => L(N.negara.find((n) => n.iso3 === iso)?.nama) || iso;
const asalHtml = (a) => a.map((i) => `<span class="pnr-tek">${esc(namaIso(i))}</span>`).join("");
const pelajaranHtml = (p) => `<article class="pnr-terap"><header><h3>${esc(L(p.pelajaran))}</h3><p class="pnr-tanda">${anPilHtml()}${asalHtml(p.dari)}</p></header>
  <dl class="pnr-butir">${teksHtml("jru.ng.kenapa", p.kenapa_berhasil)}<div><dt>${esc(t("jru.ng.keadaan"))}</dt><dd>${esc(L(p.keadaan_indonesia))} ${srcHtml(p.keadaan_indonesia.sumber)}</dd></div>${teksHtml("jru.ng.langkah_ri", p.langkah)}${teksHtml("jru.ng.syarat", p.syarat)}${teksHtml("jru.ng.sampai", p.sudah_sampai)}<div><dt>${esc(t("jru.ng.pelaku"))}</dt><dd>${esc(p.pelaku.join(", "))}</dd></div></dl>
  ${p.aturan_terkait?.length ? `<p class="pnr-taut">${p.aturan_terkait.map((a) => `<a class="jm-tbl jm-tbl-kecil" href="/regulasi?id=${encodeURIComponent(a)}">${esc(a)}</a>`).join("")}</p>` : ""}</article>`;

export async function pasang(el, saya) {
  N = await muatUru("negara");
  U = saya.U;
  if (!N) { el.innerHTML = belumHtml(); return; }
  el.innerHTML = exHtml({ id: "jru-negara", ikon: "globe", topik: t("jru.ng.ey"), judulHtml: esc(t("jru.ng.j.negara")), isiHtml: `${ringkasHtml()}<div id="ngGf"></div><p class="jm-bantu">${esc(L(N.catatan))}</p>${tabelNegara()}${bedaHtml()}<div class="kjp-lipat-deret">${N.negara.map((n) => kartuHtml(n)).join("")}</div>
      <details class="an-cara"><summary>${ikon("info", 16)}${esc(t("jru.ng.tak_dimuat"))}</summary><ul class="kjp-daftar">${N.tidak_dimuat.map((x) => `<li><b>${esc(x.negara)}</b>: ${esc(L(x.alasan))}</li>`).join("")}</ul></details>` })
    + exHtml({ id: "jru-lintas", ikon: "wisuda", topik: t("jru.ng.ey_pelajaran"), judulHtml: esc(t("jru.ng.j.pelajaran", { n: angka(N.pelajaran.length) })), subHtml: esc(t("jru.ng.s.pelajaran")), isiHtml: `<div class="pnr-daftar pnr-dua">${N.pelajaran.map((p) => pelajaranHtml(p)).join("")}</div>` })
    + `<details class="an-cara" id="ngUru"><summary>${ikon("banding", 16)}${esc(t("jru.ng.uruguay_rinci"))}</summary><div></div></details>`;
  await lukis(el.querySelector("#ngGf"), "panel", deretBaris(), { judul: t("jru.ng.j.negara"), satuan: "%", d: 1 });
  el.querySelector(".kjp-lipat-deret").addEventListener("toggle", (e) => bukaNegara(e.target), true);
  const uru = el.querySelector("#ngUru");
  uru.addEventListener("toggle", async () => {
    const isi = uru.lastElementChild;
    if (uru.open && !isi.childElementCount) await (await import("/jalan_uruguay_tiru.js")).pasang(isi, saya, "tiru");
  });
}
