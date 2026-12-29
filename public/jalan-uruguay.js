/* /jalan-uruguay: transisi listrik Uruguay dibaca untuk Indonesia, enam tab (brief pemilik: belajar dari karya Ramon Mendez Galain).
   Data: /data/uruguay/{uruguay,terjemahan,model,dana-kerja,dampak,negara,negara_rinci}.json. Tiap berkas boleh belum terbit: bagiannya menulis "belum tersedia".
   Uruguay mengganti hampir seluruh LISTRIK, bukan seluruh energi; dua ukuran itu dipisah sejak layar pertama (ubin di kepala; meteran di tab Cerita).
   Tab 2 sampai 6 dimuat saat pertama dibuka. INP: chrome tab berubah seketika, isi menyusul lewat nanti(). */
import { t, angka } from "/i18n.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { khUbin } from "/inti/kh.js";
import { esc, ikon, nanti, galatHtml } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { tabHalaman } from "/inti/tab_halaman.js";
import { L, ada, nf, rujukHtml, daftarSumberHtml } from "/kajian_program_alat.js";
import { muatUru, belumHtml, pct, ukurHtml, klaimHtml, celahHtml, lukisArea } from "/jalan_uruguay_alat.js";

const $ = (id) => document.getElementById(id);
let U = null, DP = null;
const SUMBER = [["hidro", "hidro"], ["bayu", "bayu"], ["biomassa", "bio"], ["surya", "surya"], ["fosil", "fosil"]];
const srcHtml = (ids) => rujukHtml(ids, U.sumber);
const cari = (re) => U.sesudah.angka.find((a) => re.test(a.label?.en || ""));
const bagi100 = (a) => (a && ada(a.nilai) ? a.nilai / 100 : null);

/* ---------- kepala: ubin dan meteran dua ukuran ---------- */
function gambarKepala() {
  const kini = U.bauran.at(-1), listrik = ada(kini?.fosil) ? (100 - kini.fosil) / 100 : null;
  const energi = DP?.uruguay_banding?.porsi_terbarukan_di_seluruh_energi ?? bagi100(cari(/primary energy/i)), kendaraan = bagi100(cari(/fossil fuel share of transport/i)), porsiListrik = DP?.uruguay_banding?.porsi_listrik_di_energi_akhir ?? bagi100(cari(/share of final energy/i));
  const id = DP?.indonesia_kini;
  khUbin("jruUbin", [{ ikon: "petir", nilai: pct(listrik), label: t("jru.u.listrik", { tahun: kini?.tahun ?? "" }) }, { ikon: "energi-baru", nilai: pct(energi, 0), label: t("jru.u.energi") }, { ikon: "mobil", nilai: pct(kendaraan), label: t("jru.u.kendaraan") }]);
  $("jruUkur").innerHTML = `<div class="jru-dua-kol"><div><h3>${esc(t("jru.uruguay"))}</h3>${ukurHtml([{ label: t("jru.m.listrik"), v: listrik, kelas: "jru-ukur-utama" }, { label: t("jru.m.energi"), v: energi }])}</div><div><h3>${esc(t("jru.indonesia"))}</h3>${ukurHtml([{ label: t("jru.m.listrik"), v: id?.porsi_listrik_terbarukan, kelas: "jru-ukur-utama" }, { label: t("jru.m.energi_primer"), v: id?.porsi_terbarukan_di_energi_primer }])}</div></div><p class="jru-dua-ket">${esc(ada(porsiListrik) ? t("jru.dua.ket", { p: pct(porsiListrik, 0) }) + (ada(DP?.uruguay_banding?.pembangkitan_twh) ? " " + t("jru.dua.twh", { v: nf(DP.uruguay_banding.pembangkitan_twh, 1), tahun: DP.uruguay_banding.pembangkitan_tahun }) : "") : t("jru.dua.ket0"))}</p>`;
  $("jruBauranKini").innerHTML = kini ? `<span>${esc(t("jru.bauran_kini", { tahun: kini.tahun }))}</span><ul class="jru-legenda">${SUMBER.map(([k, w]) => `<li><svg width="12" height="12" aria-hidden="true"><rect class="jru-w-${esc(w)}" width="12" height="12" rx="3"/></svg>${esc(t("jru.s." + k))} <b>${esc(nf(kini[k], 1))}%</b></li>`).join("")}</ul>` : "";
  $("jruTaut").innerHTML = [["kajian-program", "labu"], ["potensi", "mahkota"], ["kalkulator-dampak", "berlian"], ["investasi", "koper"], ["transisi-pltu", "pltu"], ["peta", "globe"]].map(([h, ik]) => `<a class="jm-tbl jm-tbl-kecil" href="/${esc(h)}">${ikon(ik, 16)}<span>${esc(t("ps.h." + h))}</span></a>`).join("");
}

/* ---------- tab 1: cerita Uruguay ---------- */
const angkaHtml = (a) => `<div><dd><b>${esc(nf(a.nilai))}</b> <span>${esc(L(a.satuan))}</span></dd><dt>${esc(L(a.label))}</dt><small>${esc(a.tahun ?? "")} ${srcHtml(a.sumber)}</small></div>`;
const sisiHtml = (x, kunci, kelas) => `<div class="jru-sisi ${esc(kelas)}"><h3>${esc(t(kunci))}</h3><p>${esc(L(x.isi))}</p><dl class="pnr-angka">${x.angka.map((a, i) => angkaHtml(a, i)).join("")}</dl></div>`;
const tonggakHtml = (x) => `<li><time datetime="${esc(x.tahun)}">${esc(x.tahun)}</time><span>${esc(L(x.isi))} ${srcHtml(x.sumber)}</span><small>${esc(t("jru.jn." + x.jenis))}</small></li>`;
const kunciHtml = (k, i) => `<li><span class="pnr-no">${angka(i + 1)}</span><h3>${esc(L(k.nama))} ${srcHtml(k.sumber)}</h3><p>${esc(L(k.isi))}</p><p class="kjp-bila"><b>${esc(t("jru.bukti"))}</b> ${esc(L(k.bukti))}</p></li>`;
const doiHtml = (k) => (k.doi ? `<a href="https://doi.org/${esc(encodeURI(k.doi))}" target="_blank" rel="noopener noreferrer">DOI ${esc(k.doi)}</a>` : `<span>${esc(t("jru.doi_belum"))}</span>`);
const karyaHtml = (k) => `<article class="pnr-terap"><header><h3 lang="und">${esc(k.judul)} ${srcHtml(k.sumber)}</h3><p class="pnr-tanda"><span class="jm-pil jm-pil-${k.akses === "terbuka" ? "ok" : "mati"}">${esc(t("jru.akses." + (k.akses === "terbuka" ? "terbuka" : "abstrak")))}</span><span class="pnr-tek">${esc(k.tahun ?? t("kjp.belum"))}</span></p></header>
  <dl class="pnr-butir"><div><dt>${esc(t("jru.k.penulis"))}</dt><dd>${esc((k.penulis || []).join(", "))}</dd></div><div><dt>${esc(t("jru.k.penerbit"))}</dt><dd>${esc(k.jurnal_atau_penerbit)}</dd></div><div><dt>DOI</dt><dd>${doiHtml(k)}</dd></div></dl>
  <p class="pnr-pelajaran"><b>${esc(t("jru.inti"))}</b>${esc(L(k.inti))}</p>${(k.temuan || []).length ? `<details class="an-cara"><summary>${ikon("daftar2", 16)}${esc(t("jru.temuan", { n: angka(k.temuan.length) }))}</summary><ul class="kjp-daftar">${k.temuan.map((x) => `<li>${esc(L(x.isi))}${x.halaman_atau_bagian ? ` <small>(${esc(x.halaman_atau_bagian)})</small>` : ""}</li>`).join("")}</ul></details>` : ""}</article>`;
const biayaBarisHtml = (b) => `<tr><td data-label="${esc(t("jru.k.ukuran"))}">${esc(L(b.label))} ${srcHtml(b.sumber)}</td><td class="jm-num" data-label="${esc(t("jru.k.nilai"))}"><b>${esc(nf(b.nilai))}</b> ${esc(L(b.satuan))}</td><td data-label="${esc(t("jru.k.tahun"))}">${esc(b.tahun ?? t("kjp.belum"))}</td></tr>`;
const butirHtml = (a) => `<ul class="jru-butir">${a.map((x) => `<li>${ikon("peringatan", 18)}<span>${esc(L(x.isi))} ${srcHtml(x.sumber)}</span></li>`).join("")}</ul>`;

function cerita(el) {
  const awal = U.bauran[0], kini = U.bauran.at(-1), thn = (U.sebelum.angka[0]?.tahun ?? awal.tahun);
  el.innerHTML = exHtml({ id: "jru-ubah", ikon: "banding", topik: t("jru.ey.ubah"), judulHtml: esc(t("jru.j.ubah", { a: thn, b: kini.tahun })), subHtml: esc(L(U.ringkas)),
    isiHtml: `<div class="kjp-dua">${sisiHtml(U.sebelum, "jru.sebelum", "jru-sisi-a")}${sisiHtml(U.sesudah, "jru.sesudah", "jru-sisi-b")}</div>` })
    + exHtml({ id: "jru-bauran", ikon: "grafik", topik: t("jru.ey.bauran"), judulHtml: esc(t("jru.j.bauran", { a: awal.tahun, b: kini.tahun })), subHtml: esc(t("jru.s.bauran")), isiHtml: `<div id="jruGfBauran"></div><p class="jm-bantu">${esc(t("jru.impor_ket"))}</p>` })
    + exHtml({ id: "jru-kunci", ikon: "kunci", topik: t("jru.ey.kunci"), judulHtml: esc(t("jru.j.kunci", { n: angka(U.kunci.length) })), subHtml: esc(t("jru.s.kunci")), isiHtml: `<ol class="kjp-mengapa jru-kunci">${U.kunci.map((x, i) => kunciHtml(x, i)).join("")}</ol>` })
    + exHtml({ id: "jru-linimasa", ikon: "linimasa", topik: t("jru.ey.linimasa"), judulHtml: esc(t("jru.j.linimasa", { n: angka(U.linimasa.length), a: Math.min(...U.linimasa.map((x) => x.tahun)) })), isiHtml: `<ol class="kjp-tonggak">${U.linimasa.toSorted((a, b) => a.tahun - b.tahun).map((x, i) => tonggakHtml(x, i)).join("")}</ol>` })
    + exHtml({ id: "jru-biaya", ikon: "koper", topik: t("jru.ey.biaya"), judulHtml: esc(t("jru.j.biaya")), subHtml: esc(t("jru.s.biaya")),
      isiHtml: klaimHtml(U.biaya, "hemat_pendukung", "hemat_pengkritik", U.sumber, t("jru.klaim.hemat")) + `<div class="jm-gulir" tabindex="0" role="region" aria-label="${esc(t("jru.j.biaya"))}"><table class="jm-tabel kjp-tabel"><thead><tr><th scope="col">${esc(t("jru.k.ukuran"))}</th><th scope="col">${esc(t("jru.k.nilai"))}</th><th scope="col">${esc(t("jru.k.tahun"))}</th></tr></thead><tbody>${U.biaya.map((x, i) => biayaBarisHtml(x, i)).join("")}</tbody></table></div>` })
    + exHtml({ id: "jru-masalah", ikon: "peringatan", topik: t("jru.ey.masalah"), judulHtml: esc(t("jru.j.masalah", { n: angka((U.masalah || []).length) })), subHtml: esc(t("jru.s.masalah")), isiHtml: (U.masalah || []).length ? butirHtml(U.masalah) : belumHtml() })
    + exHtml({ id: "jru-karya", ikon: "buku", topik: t("jru.ey.karya"), judulHtml: esc(t("jru.j.karya", { n: angka(U.karya.length) })), subHtml: esc(t("jru.s.karya")),
      isiHtml: `<div class="pnr-daftar pnr-dua">${U.karya.map((x, i) => karyaHtml(x, i)).join("")}</div><details class="an-cara"><summary>${ikon("buku", 16)}${esc(t("jru.sumber_n", { n: angka(Object.keys(U.sumber || {}).length) }))}</summary>${daftarSumberHtml(U.sumber)}</details>${celahHtml(U)}` });
  lukisArea($("jruGfBauran"), { baris: U.bauran.map((r) => ({ ...r, label: r.tahun })), seri: SUMBER.map(([k, w]) => ({ k, w, nama: t("jru.s." + k) })), lain: [{ k: "impor", nama: t("jru.s.impor") }], maks: 100 }, { judul: t("jru.j.bauran", { a: awal.tahun, b: kini.tahun }), satuan: t("jru.sat.persen"), sumbu: t("jru.k.tahun"), d: 1 });
}

/* ---------- tab ---------- */
const LAIN = { tiru: "/jalan_uruguay_negara.js", pihak: "/jalan_uruguay_tiru.js", hitung: "/jalan_uruguay_model.js", dampak: "/jalan_uruguay_model.js", dana: "/jalan_uruguay_dana.js" };
const PANEL = [["tiru", "globe"], ["cerita", "buku"], ["hitung", "kalkulator"], ["dampak", "sasaran"], ["dana", "koper"], ["pihak", "orang"]];
const HIDUP = new Set(["dampak", "dana"]); // mengikuti kendali model: digambar ulang tiap dibuka
const siap = new Set();
async function isiPanel(k, i) {
  if (siap.has(k) && !HIDUP.has(k)) return;
  siap.add(k);
  if (k === "cerita") return cerita($("jruCerita"));
  const m = await import(LAIN[k]);
  await m.pasang($("jruP" + (i + 1)), { U }, k);
}

await mulaiHalaman();
try {
  [U, DP] = await Promise.all([muatUru("uruguay"), muatUru("dampak")]);
  if (!U) throw new Error("uruguay");
  gambarKepala();
  const tab = tabHalaman("jruTab", { label: "jru.tab", tab: PANEL.map(([k, ik], i) => ({ k, ikon: ik, teks: "jru.tab." + k, panel: "jruP" + (i + 1), muat: () => isiPanel(k, i) })) });
  document.addEventListener("jm:bahasa", () => nanti(() => { gambarKepala(); siap.clear(); tab.buka($("jruTab").querySelector('[aria-selected="true"]').dataset.tab); }));
} catch { $("jruUkur").innerHTML = belumHtml(); $("jruP1").innerHTML = galatHtml("umum", true); }
