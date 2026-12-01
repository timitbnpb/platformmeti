/* Rapor provinsi siap cetak (satu halaman A4), dibuka dari kartu capaian RUED di profil provinsi.
   raporTombolHtml() = tombol di kepala kartu; pasangRapor(akar, ambil) memasang klik: lembar .wp-rapor dibangun di <body>,
   kelas html.wp-cetak menyembunyikan sisa halaman saat dicetak (CSS @media print di wilayah_rapor.css), lalu window.print().
   Tanpa rumus baru: angka dari wilayah.json (p) dan rued_capaian.json (c, C); sel tanpa angka = "-" beserta alasannya. */
import { esc, ikon } from "/inti/umum.js";
import { t, angka, tanggal } from "/i18n.js";

if (!document.getElementById("rpvCss")) document.head.append(Object.assign(document.createElement("link"), { id: "rpvCss", rel: "stylesheet", href: "/wilayah_rapor.css" }));

const num = (v, d = 0) => angka(v, { desimal: d });
const adaAngka = (v) => typeof v === "number" && Number.isFinite(v);
const ST = { tercapai: ["ok", "centang"], "di-jalur": ["warn", "jam"], tertinggal: ["bad", "peringatan"] };

export const raporTombolHtml = () => `<button type="button" class="jm-tbl jm-tbl-kecil rpv-tb" data-rapor-cetak>${ikon("pdf", 16)}<span>${esc(t("rpv.tombol"))}</span></button>`;

const barisHtml = (label, nilai, ket = "") => `<tr><th scope="row">${esc(label)}</th><td class="jm-num">${nilai == null ? `<span title="${esc(ket || t("wp.cap.kosong"))}">-</span>` : esc(nilai)}</td><td>${esc(nilai == null ? ket || t("rpv.kosong") : ket)}</td></tr>`;
const sumberHtml = (nama, url) => (nama ? `<li><span>${esc(nama)}</span>${/^https?:\/\//.test(url || "") ? `<a href="${esc(url)}">${esc(url)}</a>` : ""}</li>` : "");

const persen = (v, d = 1) => (adaAngka(v) ? num(v, d) + "%" : null);
const statusHtml = (c) => (ST[c?.status] ? `<span class="jm-pil jm-pil-${esc(ST[c.status][0])}">${ikon(ST[c.status][1], 14)}${esc(t("wp.cap.st." + c.status))}</span>` : `<span class="jm-pil">${esc(t("rpv.belum"))}</span>`);
const kepalaTabelHtml = () => `<thead><tr><th scope="col">${esc(t("rpv.c.ukuran"))}</th><th scope="col">${esc(t("rpv.c.nilai"))}</th><th scope="col">${esc(t("rpv.c.ket"))}</th></tr></thead>`;
function capaianHtml(c, r) {
  const alasan = c?.alasan_kosong || "", target = c?.target_2025_persen ?? r.target_ebt_persen;
  return [
    barisHtml(t("rpv.b.perda"), c?.perda || r.perda || null),
    barisHtml(t("wp.cap.target"), persen(target), adaAngka(target) ? t("rpv.k.target") : alasan),
    barisHtml(t("wp.cap.akhir"), c?.target_akhir ? t("wp.cap.akhir_isi", { p: num(c.target_akhir.persen, 1), th: c.target_akhir.tahun }) : null, c?.target_akhir ? "" : alasan),
    barisHtml(t("wp.cap.real"), persen(c?.realisasi_persen), c?.realisasi_tahun ? t("rpv.k.tahun", { tahun: c.realisasi_tahun }) : ""),
    barisHtml(t("wp.cap.selisih"), adaAngka(c?.selisih_poin) ? (c.selisih_poin > 0 ? "+" : "") + num(c.selisih_poin, 1) + " " + t("wp.cap.poin") : null, adaAngka(c?.selisih_poin) ? t("rpv.k.selisih") : alasan),
    barisHtml(t("rpv.b.rasio"), persen(c?.rasio_persen, 0), adaAngka(c?.rasio_persen) ? t("rpv.k.rasio") : alasan),
  ].join("");
}
function listrikHtml(p, c) {
  const kj = p.listrik?.kapasitas_jenis_mw, total = c?.total_mw ?? kj?.total, thTotal = c?.realisasi_tahun || kj?.tahun;
  return [
    barisHtml(t("rpv.b.ebt"), adaAngka(p.terpasang_mw?.nilai) ? num(p.terpasang_mw.nilai, 1) + " MW" : null, p.terpasang_mw?.tahun ? t("rpv.k.tahun", { tahun: p.terpasang_mw.tahun }) : ""),
    barisHtml(t("rpv.b.total"), adaAngka(total) ? num(total, 0) + " MW" : null, thTotal ? t("rpv.k.tahun", { tahun: thTotal }) : ""),
    barisHtml(t("rpv.b.elektrifikasi"), persen(p.rasio_elektrifikasi?.nilai, 2), p.rasio_elektrifikasi?.tahun ? t("rpv.k.tahun", { tahun: p.rasio_elektrifikasi.tahun }) : ""),
    barisHtml(t("rpv.b.proyek"), adaAngka(p.jumlah_proyek) ? num(p.jumlah_proyek) : null, t("rpv.k.proyek")),
  ].join("");
}

/** HTML lembar rapor. p = baris wilayah.json, C = isi rued_capaian.json (boleh null). */
export function raporHtml(p, C) {
  const c = C?.baris?.find((x) => x.kode === p.kode) || null, r = p.rued || {};
  const kalimat = c?.status ? t("wp.cap.j", { nama: p.nama, status: t("wp.cap.st." + c.status).toLocaleLowerCase(), r: num(c.rasio_persen, 0) }) : t("wp.cap.j0", { nama: p.nama });
  const hariIni = new Date().toISOString().slice(0, 10);
  return `<header class="rpv-kop"><img src="/img/provinsi/${esc(p.kode)}.png" width="64" height="64" alt="" data-galat="hapus"><div><p class="rpv-ey">${esc(t("rpv.ey"))}</p><h1>${esc(p.nama)}</h1><p class="rpv-tgl">${esc(t("rpv.tgl", { cetak: tanggal(hariIni), data: C?.dibangun_pada ? tanggal(C.dibangun_pada) : "-" }))}</p></div></header>
    <p class="rpv-status">${statusHtml(c)}<span class="jm-pil jm-pil-warn">${ikon("tanya", 14)}${esc(t("wp.cap.hip"))}</span><b>${esc(kalimat)}</b></p>
    <h2>${esc(t("rpv.h.capaian"))}</h2><table class="jm-tabel rpv-t" data-urut="tidak">${kepalaTabelHtml()}<tbody>${capaianHtml(c, r)}</tbody></table>
    <h2>${esc(t("rpv.h.listrik"))}</h2><table class="jm-tabel rpv-t" data-urut="tidak">${kepalaTabelHtml()}<tbody>${listrikHtml(p, c)}</tbody></table>
    <h2>${esc(t("rpv.h.baca"))}</h2><p>${esc(C?.metode || t("rpv.tanpa_metode"))}</p><p>${esc(t("wp.cap.hip_tip"))}.</p>
    <h2>${esc(t("rpv.h.sumber"))}</h2><ul class="rpv-sumber">${sumberHtml(c?.perda || r.perda ? t("wp.cap.perda", { perda: c?.perda || r.perda }) : "", c?.sumber_url || r.url)}${sumberHtml(c ? t("wp.cap.stat") : "", c?.realisasi_sumber_url)}${sumberHtml(p.terpasang_mw?.sumber, p.terpasang_mw?.url)}</ul>
    <footer class="rpv-kaki"><span>${esc(t("rpv.kaki"))}</span><span>${esc(location.origin + "/wilayah?prov=" + p.kode)}</span></footer>`;
}

/** ambil() -> { p, C } milik profil yang sedang tampil. */
export function pasangRapor(akar, ambil) {
  akar.addEventListener("click", (e) => {
    if (!e.target.closest("[data-rapor-cetak]")) return;
    const { p, C } = ambil();
    let el = document.getElementById("wpRapor");
    if (!el) { el = Object.assign(document.createElement("section"), { id: "wpRapor", className: "wp-rapor" }); document.body.append(el); }
    el.setAttribute("aria-label", t("rpv.ey"));
    el.innerHTML = raporHtml(p, C);
    /* kertas selalu tema terang (tinta hemat, kontras terjaga); tema layar dipulihkan sesudah cetak */
    const html = document.documentElement, tema = html.dataset.theme;
    const akhir = () => { html.classList.remove("wp-cetak"); if (tema) html.dataset.theme = tema; else delete html.dataset.theme; };
    html.classList.add("wp-cetak"); html.dataset.theme = "light";
    addEventListener("afterprint", akhir, { once: true });
    /* dua bingkai: lambang dan gaya lembar sempat terpasang sebelum dialog cetak membekukan halaman */
    requestAnimationFrame(() => requestAnimationFrame(() => window.print()));
  });
}
