/* Tab Teknologi dan riset serta tab Pembanding dan peta jalan di /kajian-program. Satu berkas karena keduanya hanya menata isi kajian;
   grafiknya lewat mesin bersama. INP: pilihan negara berubah seketika, rincian negara menyusul lewat nanti(). */
import { t, angka } from "/i18n.js";
import { esc, ikon, nanti } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { L, ada, nf, uang, rujukHtml, bolaHtml, lukis } from "/kajian_program_alat.js";

const selHtml = (kunci, isi, kelas = "") => `<td data-label="${esc(t(kunci))}"${kelas ? ` class="${esc(kelas)}"` : ""}>` + isi + "</td>"; // isi sudah di-escape pemanggil
const tabelHtml = (kunci, baris) => `<div class="jm-gulir"><table class="jm-tabel kjp-tabel"><thead><tr>${kunci.map((k) => `<th scope="col">${esc(t(k))}</th>`).join("")}</tr></thead><tbody>` + baris + "</tbody></table></div>"; // baris sudah di-escape pemanggil
const butirHtml = (kunci, v) => (L(v) ? `<div><dt>${esc(t(kunci))}</dt><dd>${esc(L(v))}</dd></div>` : "");
const benderaHtml = (n) => (/^[a-z]{2}$/.test(n || "") ? `<img src="/img/bendera/${esc(n)}.svg" width="24" height="16" alt="" loading="lazy" data-galat="hapus">` : ikon("globe", 18));

function teknologi(el, { D, mata }) {
  const srcHtml = (ids) => rujukHtml(ids, D.sumber), matang = D.teknologi.filter((x) => x.kesiapan_trl >= 8).length, siap = D.integrasi.filter((x) => x.kesiapan >= 3).length;
  const tekHtml = (x) => `<article class="pnr-terap"><header><h3>${esc(L(x.nama))} ${srcHtml(x.sumber)}</h3><p class="pnr-tanda"><span class="jm-pil jm-pil-${x.kesiapan_trl >= 8 ? "ok" : x.kesiapan_trl >= 5 ? "warn" : "mati"}">${esc(t("kjp.trl", { n: angka(x.kesiapan_trl) }))}</span></p></header><p>${esc(L(x.isi))}</p><dl class="pnr-butir">${butirHtml("kjp.k.terbaik", x.terbaik)}${butirHtml("kjp.k.lazim", x.lazim_indonesia)}${butirHtml("kjp.k.biaya", x.biaya)}${butirHtml("kjp.k.kapan", x.kapan_masuk)}</dl></article>`;
  const risetHtml = (r) => `<tr>${selHtml("kjp.k.topik", `<b>${esc(L(r.topik))}</b> ${srcHtml(r.sumber)}<br><small>${esc(L(r.pertanyaan))}</small>`)}${selHtml("kjp.k.tkt", esc(t("kjp.tkt_ke", { a: angka(r.tkt_kini), b: angka(r.tkt_sasaran) })), "kjp-tengah")}${selHtml("kjp.k.pelaksana", esc(L(r.pelaksana)))}${selHtml("kjp.k.lama", esc(ada(r.lama_bulan) ? t("kjp.n_bulan", { n: angka(r.lama_bulan) }) : t("kjp.belum")), "jm-num")}${selHtml("kjp.k.biaya", esc(uang(r.biaya_usd, mata)), "jm-num")}${selHtml("kjp.k.hasil_riset", esc(L(r.hasil)))}</tr>`;
  el.innerHTML = exHtml({ id: "kjp-tek", ikon: "petir", topik: t("kjp.ey.tek"), judulHtml: esc(t("kjp.j.tek", { n: angka(D.teknologi.length), m: angka(matang) })), subHtml: esc(t("kjp.s.tek")), isiHtml: `<div id="kjiTrl"></div><div class="pnr-daftar pnr-dua">${D.teknologi.map((x, i) => tekHtml(x, i)).join("")}</div>` })
    + exHtml({ id: "kjp-riset", ikon: "labu", topik: t("kjp.ey.riset"), judulHtml: esc(t("kjp.j.riset", { n: angka(D.riset.length) })), subHtml: esc(t("kjp.s.riset")),
      isiHtml: `<div id="kjiTkt"></div>${tabelHtml(["kjp.k.topik", "kjp.k.tkt", "kjp.k.pelaksana", "kjp.k.lama", "kjp.k.biaya", "kjp.k.hasil_riset"], D.riset.map((x, i) => risetHtml(x, i)).join(""))}` })
    + exHtml({ id: "kjp-integrasi", ikon: "sambung", topik: t("kjp.ey.integrasi"), judulHtml: esc(t("kjp.j.integrasi", { n: angka(siap), total: angka(D.integrasi.length) })), subHtml: esc(t("kjp.s.integrasi")),
      isiHtml: tabelHtml(["kjp.k.sistem", "kjp.k.siap", "kjp.k.keadaan", "kjp.k.sambung", "kjp.k.syarat"], D.integrasi.map((x) => `<tr>${selHtml("kjp.k.sistem", `<b>${esc(L(x.sistem))}</b> ${srcHtml(x.sumber)}`)}${selHtml("kjp.k.siap", bolaHtml(x.kesiapan, `${L(x.sistem)}: ${t("kjp.siap_dari", { n: angka(x.kesiapan) })}`), "kjp-tengah")}${selHtml("kjp.k.keadaan", esc(L(x.keadaan)))}${selHtml("kjp.k.sambung", esc(L(x.cara_sambung)))}${selHtml("kjp.k.syarat", esc(L(x.syarat)))}</tr>`).join("")) });
  return Promise.all([
    lukis(el.querySelector("#kjiTrl"), "batang", { baris: D.teknologi.map((x) => ({ label: L(x.nama), v: x.kesiapan_trl })).sort((a, b) => b.v - a.v), ref: 9, ringkas: { nilai: 9 } }, { judul: t("kjp.j.trl_gf"), satuan: "TRL" }),
    lukis(el.querySelector("#kjiTkt"), "dumbbell", { baris: D.riset.map((r) => ({ label: L(r.topik), a: r.tkt_kini, b: r.tkt_sasaran })), kepA: t("kjp.tkt_kini"), kepB: t("kjp.tkt_sasaran") }, { judul: t("kjp.j.tkt_gf"), satuan: "TKT" }),
  ]);
}

function jalan(el, { D, program }) {
  const srcHtml = (ids) => rujukHtml(ids, D.sumber), N = D.pembanding, terbaik = N.toSorted((a, b) => b.bisa_ditiru - a.bisa_ditiru)[0];
  let kini = 0;
  const chipHtml = (x, i) => `<button type="button" data-neg="${Number(i)}" aria-pressed="${i === kini ? "true" : "false"}">${benderaHtml(x.iso2)}<span>${esc(L(x.negara))}</span>${bolaHtml(x.bisa_ditiru, t("kjp.tiru_dari", { n: angka(x.bisa_ditiru) }))}</button>`;
  const negaraHtml = (x) => `<header><h3>${esc(L(x.negara))}: ${esc(L(x.program))} ${srcHtml(x.sumber)}</h3><p class="jm-bantu">${esc(L(x.mulai))}</p></header><p>${esc(L(x.hasil))}</p>
    <dl class="pnr-angka">${x.angka.map((a) => `<div><dd><b>${esc(nf(a.nilai))}</b> <span>${esc(L(a.satuan))}</span></dd><dt>${esc(L(a.label))}</dt><small>${esc(a.tahun ?? "")} ${srcHtml(a.sumber)}</small></div>`).join("")}</dl>
    ${(x.deret || []).length > 1 ? `<div id="kjiDeret"></div>` : ""}<dl class="pnr-butir">${butirHtml("kjp.k.berhasil", x.yang_berhasil)}${butirHtml("kjp.k.gagal", x.yang_gagal)}</dl><p class="pnr-pelajaran"><b>${esc(t("kjp.k.pelajaran"))}</b> ${esc(L(x.pelajaran))}</p>
    <details class="an-cara"><summary>${ikon("regulasi", 16)}${esc(t("kjp.kebijakan_kunci", { n: angka((x.kebijakan_kunci || []).length) }))}</summary><ul class="kjp-daftar">${(x.kebijakan_kunci || []).map((k) => `<li>${esc(L(k))}</li>`).join("")}</ul></details>`;
  const gambarNegara = () => { const x = N[kini], w = el.querySelector("#kjiNegara"); w.innerHTML = negaraHtml(x); const d = w.querySelector("#kjiDeret"); return d ? lukis(d, "kolom", { baris: x.deret.map(([y, v]) => ({ label: String(y), v })), kurung: x.deret[0][1] > 0 }, { judul: L(x.deret_satuan), satuan: L(x.deret_satuan), d: 1, ringkas: true }) : null; };
  const praktikHtml = (p) => `<details class="kjp-lipat"><summary><b>${esc(L(p.nama))}</b><span class="kjp-bendera">${(p.negara || []).map((x, i) => benderaHtml(x, i)).join("")}</span></summary><div class="kjp-lipat-isi"><p>${esc(L(p.isi))} ${srcHtml(p.sumber)}</p><dl class="pnr-butir">${butirHtml("kjp.k.bukti_hasil", p.bukti_hasil)}${butirHtml("kjp.k.syarat_id", p.syarat_di_indonesia)}</dl></div></details>`;
  const faseHtml = (f, i) => `<li><span class="pnr-no">${angka(i + 1)}</span><div><h3>${esc(L(f.fase))} <small>${esc(f.mulai === f.akhir ? String(f.mulai) : t("kjp.sampai", { a: f.mulai, b: f.akhir }))}</small></h3><p>${esc(L(f.fokus))}</p><ul class="kjp-daftar">${f.hasil.map((h) => `<li>${esc(L(h))}</li>`).join("")}</ul><p class="kjp-bila"><b>${esc(t("kjp.k.gerbang"))}</b> ${esc(L(f.gerbang))}</p></div></li>`;
  const agendaHtml = (th) => ((program?.meti?.[th] || []).length ? `<div><h4>${esc(t("kjp.agenda", { tahun: th }))}</h4><ul>${program.meti[th].map((x) => `<li>${esc(L(x))}</li>`).join("")}</ul></div>` : "");
  const indikatorHtml = () => tabelHtml(["kjp.k.indikator", "kjp.k.dasar_i", "kjp.k.sasaran", "kjp.k.tahun", "kjp.k.sumber_data"], D.indikator.map((x) => `<tr>${selHtml("kjp.k.indikator", `<b>${esc(L(x.nama))}</b>`)}${selHtml("kjp.k.dasar_i", `${esc(nf(x.dasar))} ${ada(x.dasar) ? esc(L(x.satuan)) : ""}`, "jm-num")}${selHtml("kjp.k.sasaran", `${esc(nf(x.sasaran))} ${ada(x.sasaran) ? esc(L(x.satuan)) : ""}`, "jm-num")}${selHtml("kjp.k.tahun", esc(x.tahun_sasaran ?? "-"), "jm-num")}${selHtml("kjp.k.sumber_data", esc(L(x.sumber_data)))}</tr>`).join(""));
  const R = D.risiko.toSorted((a, b) => b.peluang * b.dampak - a.peluang * a.dampak), berat = R.filter((r) => r.peluang * r.dampak >= 15).length;
  el.innerHTML = exHtml({ id: "kjp-banding", ikon: "globe", topik: t("kjp.ey.banding"), judulHtml: esc(t("kjp.j.banding", { n: angka(N.length), negara: L(terbaik.negara) })), subHtml: esc(t("kjp.s.banding")),
    isiHtml: `<div class="jm-seg pnr-saring" role="group" aria-label="${esc(t("kjp.pilih_negara"))}">${N.map((x, i) => chipHtml(x, i)).join("")}</div><article class="pnr-terap kjp-negara" id="kjiNegara" aria-live="polite"></article><h3 class="kjp-h3">${esc(t("kjp.j.praktik", { n: angka(D.praktik.length) }))}</h3><div class="kjp-lipat-deret">${D.praktik.map((x, i) => praktikHtml(x, i)).join("")}</div>` })
    + exHtml({ id: "kjp-jalan", ikon: "linimasa", topik: t("kjp.ey.jalan"), judulHtml: esc(t("kjp.j.jalan", { n: angka(D.peta_jalan.length), a: D.peta_jalan[0].mulai, b: D.peta_jalan.at(-1).akhir })),
      isiHtml: `<ol class="pnr-langkah kjp-fase">${D.peta_jalan.map((x, i) => faseHtml(x, i)).join("")}</ol>${program ? `<h3 class="kjp-h3">${esc(t("kjp.j.agenda"))}</h3><div class="kjp-agenda">${agendaHtml("2027")}${agendaHtml("2028")}</div>` : ""}<details class="an-cara"><summary>${ikon("grafik", 16)}${esc(t("kjp.indikator", { n: angka(D.indikator.length) }))}</summary>${indikatorHtml()}</details>` })
    + exHtml({ id: "kjp-risiko", ikon: "peringatan", topik: t("kjp.ey.risiko"), judulHtml: esc(t("kjp.j.risiko", { n: angka(R.length), m: angka(berat) })), subHtml: esc(t("kjp.s.risiko")),
      isiHtml: `<div id="kjiRisiko"></div>${tabelHtml(["kjp.k.risiko", "kjp.k.peluang", "kjp.k.dampak", "kjp.k.mitigasi"], R.map((r) => `<tr>${selHtml("kjp.k.risiko", `<b>${esc(L(r.nama))}</b> ${srcHtml(r.sumber)}`)}${selHtml("kjp.k.peluang", angka(r.peluang), "jm-num")}${selHtml("kjp.k.dampak", angka(r.dampak), "jm-num")}${selHtml("kjp.k.mitigasi", esc(L(r.mitigasi)))}</tr>`).join(""))}` });
  el.addEventListener("click", (e) => {
    const b = e.target.closest("[data-neg]"); if (!b || +b.dataset.neg === kini) return;
    kini = +b.dataset.neg;
    for (const x of b.parentElement.children) x.setAttribute("aria-pressed", String(x === b)); // chrome urgent
    nanti(gambarNegara);
  }, { signal: el.kjpBatal.signal });
  return Promise.all([gambarNegara(), lukis(el.querySelector("#kjiRisiko"), "gelembung", { baris: R.map((r) => ({ label: L(r.nama), x: r.peluang, y: r.dampak, r: r.peluang * r.dampak, kel: r.peluang * r.dampak >= 15 ? 0 : 1 })), sumbu: { x: t("kjp.k.peluang"), y: t("kjp.k.dampak"), r: t("kjp.skor_risiko") }, batas: { x: 3, y: 3 } }, { judul: t("kjp.j.risiko_gf"), satuan: "" })]);
}

export function pasang(el, ctx, k) {
  el.kjpBatal?.abort(); el.kjpBatal = new AbortController();
  return k === "tek" ? teknologi(el, ctx) : jalan(el, ctx);
}
