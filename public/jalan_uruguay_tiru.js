/* Tab "Bisa ditiru?" dan "Siapa berbuat apa" di /jalan-uruguay. Data: /data/uruguay/terjemahan.json; langkah replikasi dan wilayah
   paling siap dari dampak.json (boleh belum terbit). Penilaian 0 sampai 4 dan 1 sampai 5 adalah penilaian peneliti, selalu berlabel hipotesis. */
import { t, angka } from "/i18n.js";
import { esc, ikon, galatHtml } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { hipPil } from "/inti/bukti.js";
import { L, rujukHtml, daftarSumberHtml, bolaHtml } from "/kajian_program_alat.js";
import { muatUru, belumHtml, ukurHtml, celahHtml } from "/jalan_uruguay_alat.js";

let T = null, DP = null;
const srcHtml = (ids) => rujukHtml(ids, T.sumber);
const dpSrcHtml = (ids) => rujukHtml(ids, DP?.sumber);
const kepala = (kunci) => `<thead><tr>${kunci.map((k) => `<th scope="col">${esc(t(k))}</th>`).join("")}</tr></thead>`;
const selHtml = (kunci, isi) => `<td data-label="${esc(t(kunci))}">` + isi + "</td>"; // isi sudah di-escape pemanggil
const tabelHtml = (kunci, baris) => `<div class="jm-gulir" tabindex="0" role="region" aria-label="${esc(t(kunci[0]))}"><table class="jm-tabel kjp-tabel">` + kepala(kunci) + "<tbody>" + baris + "</tbody></table></div>"; // baris sudah di-escape pemanggil
const tiruHtml = (v) => bolaHtml(v, t("jru.tiru_dari", { n: angka(v) }));

/* ---------- tab 2 ---------- */
const bedaHtml = (b) => `<tr>${selHtml("jru.k.aspek", `<b>${esc(L(b.aspek))}</b> ${srcHtml(b.sumber)}`)}${selHtml("jru.uruguay", esc(L(b.uruguay)))}${selHtml("jru.indonesia", esc(L(b.indonesia)))}${selHtml("jru.k.arti", esc(L(b.arti)))}</tr>`;
const pelajaranHtml = (p) => `<article class="pnr-terap"><header><h3>${esc(L(p.nama))} ${srcHtml(p.sumber)}</h3><p class="jru-tiru">${tiruHtml(p.bisa_ditiru)}<span>${esc(t("jru.tiru." + p.bisa_ditiru))}</span></p></header>
  <dl class="pnr-butir"><div><dt>${esc(t("jru.k.di_uruguay"))}</dt><dd>${esc(L(p.di_uruguay))}</dd></div><div><dt>${esc(t("jru.k.di_indonesia"))}</dt><dd>${esc(L(p.di_indonesia))}</dd></div><div><dt>${esc(t("jru.k.syarat"))}</dt><dd>${esc(L(p.syarat))}</dd></div><div><dt>${esc(t("jru.k.siapa"))}</dt><dd>${esc(L(p.siapa))}</dd></div></dl></article>`;
const langkahHtml = (r) => `<li><span class="pnr-no">${angka(r.urut)}</span><div><h3>${esc(L(r.nama))} ${dpSrcHtml(r.sumber)}</h3><p>${esc(L(r.yang_dilakukan))}</p>
  <dl class="pnr-butir"><div><dt>${esc(t("jru.k.uji"))}</dt><dd>${(r.wilayah_uji || []).map((w) => `<b>${esc(L(w.wilayah))}</b>: ${esc(L(w.alasan))}`).join("<br>") || esc(t("kjp.belum"))}</dd></div><div><dt>${esc(t("jru.k.berhasil"))}</dt><dd>${esc(L(r.ukuran_berhasil))}</dd></div><div><dt>${esc(t("jru.k.waktu"))}</dt><dd>${esc(L(r.waktu))}, ${esc(L(r.siapa))}</dd></div><div><dt>${esc(t("jru.k.risiko"))}</dt><dd>${esc(L(r.risiko))}</dd></div></dl></div></li>`;
const siapHtml = (w) => `<article class="pnr-terap"><header><h3>${ikon("lokasi", 18)} ${esc(L(w.wilayah))} ${dpSrcHtml(w.sumber)}</h3></header>${ukurHtml([{ label: t("jru.m.listrik_kini", { tahun: w.tahun ?? "" }), v: w.porsi_terbarukan_kini, d: 1 }])}
  <dl class="pnr-butir"><div><dt>${esc(t("jru.k.sumber_utama"))}</dt><dd>${esc(L(w.sumber_utama))}</dd></div><div><dt>${esc(t("jru.k.mengapa"))}</dt><dd>${esc(L(w.mengapa_siap))}</dd></div><div><dt>${esc(t("jru.k.hambatan"))}</dt><dd>${esc(L(w.hambatan))}</dd></div></dl></article>`;
const kritikHtml = (k) => `<li class="kjp-sanggah"><span class="jm-pil jm-pil-warn">${esc(t("jru.kritik"))}</span><h3>${esc(L(k.kritik))} ${srcHtml(k.sumber)}</h3><p><b>${esc(t("jru.jawaban"))}</b> ${esc(L(k.jawaban))}</p></li>`;

function tiru(el) {
  const mudah = T.pelajaran.filter((p) => p.bisa_ditiru >= 3).length;
  el.innerHTML = exHtml({ id: "jru-beda", ikon: "banding", topik: t("jru.ey.beda"), judulHtml: esc(t("jru.j.beda", { n: angka(T.beda.length) })), subHtml: esc(t("jru.s.beda")),
    isiHtml: tabelHtml(["jru.k.aspek", "jru.uruguay", "jru.indonesia", "jru.k.arti"], T.beda.map((x, i) => bedaHtml(x, i)).join("")) })
    + exHtml({ id: "jru-pelajaran", ikon: "wisuda", topik: t("jru.ey.pelajaran"), judulHtml: `${esc(t("jru.j.pelajaran", { n: angka(mudah), total: angka(T.pelajaran.length) }))} ${hipPil()}`, subHtml: esc(t("jru.s.pelajaran")),
      isiHtml: `<div class="pnr-daftar pnr-dua">${T.pelajaran.toSorted((a, b) => b.bisa_ditiru - a.bisa_ditiru).map((x, i) => pelajaranHtml(x, i)).join("")}</div>` })
    + exHtml({ id: "jru-replikasi", ikon: "daftar2", topik: t("jru.ey.replikasi"), judulHtml: esc(DP?.replikasi?.length ? t("jru.j.replikasi", { n: angka(DP.replikasi.length) }) : t("jru.j.replikasi0")), subHtml: esc(t("jru.s.replikasi")),
      isiHtml: DP?.replikasi?.length ? `<ol class="pnr-langkah">${DP.replikasi.toSorted((a, b) => a.urut - b.urut).map((x, i) => langkahHtml(x, i)).join("")}</ol>` : belumHtml() })
    + exHtml({ id: "jru-siap", ikon: "lokasi", topik: t("jru.ey.siap"), judulHtml: esc(DP?.pulau_siap?.length ? t("jru.j.siap", { n: angka(DP.pulau_siap.length) }) : t("jru.j.siap0")), subHtml: esc(t("jru.s.siap")),
      isiHtml: DP?.pulau_siap?.length ? `<div class="pnr-daftar kjp-tiga">${DP.pulau_siap.toSorted((a, b) => (b.porsi_terbarukan_kini ?? 0) - (a.porsi_terbarukan_kini ?? 0)).map((x, i) => siapHtml(x, i)).join("")}</div><p class="pnr-taut"><a class="jm-tbl jm-tbl-kecil" href="/potensi">${ikon("mahkota", 16)}<span>${esc(t("ps.h.potensi"))}</span></a><a class="jm-tbl jm-tbl-kecil" href="/peta">${ikon("globe", 16)}<span>${esc(t("ps.h.peta"))}</span></a></p>` : belumHtml() })
    + exHtml({ id: "jru-kritik", ikon: "tanya", topik: t("jru.ey.kritik"), judulHtml: esc(t("jru.j.kritik", { n: angka(T.kritik.length) })), subHtml: esc(t("jru.s.kritik")),
      isiHtml: `<ol class="kjp-mengapa">${T.kritik.map((x, i) => kritikHtml(x, i)).join("")}</ol><details class="an-cara"><summary>${ikon("buku", 16)}${esc(t("jru.sumber_n", { n: angka(Object.keys(T.sumber || {}).length) }))}</summary>${daftarSumberHtml(T.sumber)}</details>${celahHtml(T)}` });
}

/* ---------- tab 6 ---------- */
const WAKTU = ["2027", "2028-2030", "2031-2040"];
const lima = [5, 4, 3, 2, 1];
const selPihakHtml = (a) => a.map((p) => `<a class="jm-tbl jm-tbl-kecil" href="#pihak-${esc(p.id)}">${esc(L(p.nama))}</a>`).join("");
const bidangHtml = () => `<div class="jm-gulir" tabindex="0" role="region" aria-label="${esc(t("jru.j.bidang"))}"><table class="jru-bidang" data-urut="tidak"><caption class="sr">${esc(t("jru.j.bidang"))}</caption><thead><tr><th scope="col">${esc(t("jru.k.pengaruh"))}</th>${[1, 2, 3, 4, 5].map((d) => `<th scope="col">${esc(t("jru.dukung." + d))}</th>`).join("")}</tr></thead><tbody>${lima.map((pg) => `<tr><th scope="row">${esc(t("jru.pengaruh." + pg))}</th>${[1, 2, 3, 4, 5].map((d) => `<td class="jru-bd-${Number(pg >= 4 ? (d >= 4 ? 1 : 2) : d >= 4 ? 3 : 4)}">${selPihakHtml(T.pihak.filter((p) => p.pengaruh === pg && p.dukungan === d))}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
  <ul class="an-legenda jru-bd-leg">${[1, 2, 3, 4].map((i) => `<li><svg width="12" height="12" aria-hidden="true"><rect class="jru-bdw-${Number(i)}" width="12" height="12" rx="3"/></svg>${esc(t("jru.kuadran." + i))}</li>`).join("")}</ul>`;
const pihakHtml = (p) => `<details class="kjp-lipat" id="pihak-${esc(p.id)}" name="jru-pihak"><summary><b>${esc(L(p.nama))}</b><span class="pnr-tanda"><span class="pnr-tek">${esc(t("jru.k.pengaruh"))} ${angka(p.pengaruh)}/5</span><span class="pnr-tek">${esc(t("jru.k.dukungan"))} ${angka(p.dukungan)}/5</span></span></summary><div class="kjp-lipat-isi">
  <dl class="pnr-butir"><div><dt>${esc(t("jru.k.kepentingan"))}</dt><dd>${esc(L(p.kepentingan))}</dd></div><div><dt>${esc(t("jru.k.khawatir"))}</dt><dd>${esc(L(p.kekhawatiran))}</dd></div><div><dt>${esc(t("jru.k.alasan"))}</dt><dd>${esc(L(p.alasan))} ${srcHtml(p.sumber)}</dd></div><div><dt>${esc(t("jru.k.ajak"))}</dt><dd>${esc(L(p.cara_ajak))}</dd></div></dl>
  <ul class="kjp-daftar">${p.tindakan.map((x) => `<li><b>${esc(x.waktu)}</b>: ${esc(L(x.isi))}</li>`).join("")}</ul></div></details>`;
const waktuHtml = (w) => `<div><h3>${esc(w)} <small>${esc(t("jru.n_tindakan", { n: angka(T.pihak.reduce((n, p) => n + p.tindakan.filter((x) => x.waktu === w).length, 0)) }))}</small></h3><ul>${T.pihak.map((p) => p.tindakan.filter((x) => x.waktu === w).map((x) => `<li><h4>${esc(L(p.nama))}</h4><p>${esc(L(x.isi))}</p></li>`).join("")).join("")}</ul></div>`;
const tahapHtml = (h, i) => `<li><span class="pnr-no">${angka(i + 1)}</span><div><h3>${esc(L(h.nama))} <small>${esc(h.mulai === h.akhir ? h.mulai : t("jru.rentang", { a: h.mulai, b: h.akhir }))}</small></h3><p>${esc(L(h.fokus))}</p><ul class="kjp-daftar">${h.langkah.map((x) => `<li>${esc(L(x.isi))} <small>(${esc(L(x.siapa))})</small></li>`).join("")}</ul>
  <dl class="pnr-butir"><div><dt>${esc(t("jru.k.tanda"))}</dt><dd>${esc(L(h.tanda_berhasil))}</dd></div><div class="jru-gerbang"><dt>${ikon("kunci", 14)} ${esc(t("jru.k.gerbang"))}</dt><dd>${esc(L(h.gerbang))}</dd></div></dl></div></li>`;
const aturanHtml = (a) => `<tr>${selHtml("jru.k.aturan", `<b>${esc(L(a.nama))}</b> ${srcHtml(a.sumber)}`)}${selHtml("jru.k.ubah", esc(L(a.ubah)))}${selHtml("jru.k.mengapa", esc(L(a.mengapa)))}</tr>`;
const adilHtml = (a) => `<article class="pnr-terap"><header><h3>${ikon("perisai", 18)} ${esc(L(a.kelompok))} ${srcHtml(a.sumber)}</h3></header><dl class="pnr-butir"><div><dt>${esc(t("jru.k.dampak"))}</dt><dd>${esc(L(a.dampak))}</dd></div><div><dt>${esc(t("jru.k.lindung"))}</dt><dd>${esc(L(a.perlindungan))}</dd></div></dl></article>`;

function pihak(el) {
  const kuat = T.pihak.filter((p) => p.pengaruh >= 4 && p.dukungan <= 3).length;
  el.innerHTML = exHtml({ id: "jru-bidang", ikon: "orang", topik: t("jru.ey.bidang"), judulHtml: `${esc(t("jru.j.bidang_n", { n: angka(T.pihak.length), m: angka(kuat) }))} ${hipPil()}`, subHtml: esc(t("jru.s.bidang")),
    isiHtml: bidangHtml() + `<div class="kjp-lipat-deret jru-pihak">${T.pihak.toSorted((a, b) => b.pengaruh - a.pengaruh || a.dukungan - b.dukungan).map((x, i) => pihakHtml(x, i)).join("")}</div>` })
    + exHtml({ id: "jru-tindakan", ikon: "kalender", topik: t("jru.ey.tindakan"), judulHtml: esc(t("jru.j.tindakan")), isiHtml: `<div class="kjp-kembang">${WAKTU.map((w) => waktuHtml(w)).join("")}</div>` })
    + exHtml({ id: "jru-tahap", ikon: "bendera", topik: t("jru.ey.tahap"), judulHtml: esc(t("jru.j.tahap", { n: angka(T.tahap.length) })), subHtml: esc(t("jru.s.tahap")), isiHtml: `<ol class="pnr-langkah kjp-fase">${T.tahap.map((x, i) => tahapHtml(x, i)).join("")}</ol>` })
    + exHtml({ id: "jru-aturan", ikon: "regulasi", topik: t("jru.ey.aturan"), judulHtml: esc(t("jru.j.aturan", { n: angka(T.aturan.length) })), isiHtml: tabelHtml(["jru.k.aturan", "jru.k.ubah", "jru.k.mengapa"], T.aturan.map((x, i) => aturanHtml(x, i)).join("")) + `<p class="pnr-taut jru-atas"><a class="jm-tbl jm-tbl-kecil" href="/regulasi">${ikon("regulasi", 16)}<span>${esc(t("ps.h.regulasi"))}</span></a></p>` })
    + exHtml({ id: "jru-sepakat", ikon: "parlemen", topik: t("jru.ey.sepakat"), judulHtml: esc(L(T.kesepakatan.judul)), subHtml: esc(L(T.kesepakatan.pembuka)), isiHtml: `<ol class="jru-sepakat">${T.kesepakatan.butir.map((x) => `<li>${esc(L(x))}</li>`).join("")}</ol>` })
    + exHtml({ id: "jru-adil", ikon: "perisai", topik: t("jru.ey.adil"), judulHtml: esc(t("jru.j.adil", { n: angka(T.adil.length) })), subHtml: esc(t("jru.s.adil")), isiHtml: `<div class="pnr-daftar pnr-dua">${T.adil.map((x, i) => adilHtml(x, i)).join("")}</div><p class="pnr-taut jru-atas"><a class="jm-tbl jm-tbl-kecil" href="/transisi-pltu">${ikon("pltu", 16)}<span>${esc(t("ps.h.transisi-pltu"))}</span></a></p>` });
  el.addEventListener("click", (e) => { const a = e.target.closest('a[href^="#pihak-"]'); if (!a) return; const d = el.querySelector(a.getAttribute("href")); if (d) { e.preventDefault(); d.open = true; d.scrollIntoView({ block: "center" }); d.querySelector("summary").focus({ preventScroll: true }); } });
}

export async function pasang(el, _ctx, k) {
  [T, DP] = await Promise.all([muatUru("terjemahan"), muatUru("dampak")]);
  if (!T) { el.innerHTML = galatHtml("umum", true); return; }
  (k === "pihak" ? pihak : tiru)(el);
}
