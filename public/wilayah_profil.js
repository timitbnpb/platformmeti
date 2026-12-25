/* Profil provinsi (/wilayah?prov=XX): kepala ringan (lambang, nama, satu kalimat, strip angka) lalu seksi exhibit .jm-ex.
   Data: /data/wilayah.json (baris provinsi) + /data/wilayah/<kode>.json (berita, kalender, emisi, pakar). Nilai kosong = "-" berpetunjuk; seksi kosong disembunyikan. */
import { esc, ikon, api } from "/inti/umum.js";
import { t, tanggal, ada } from "/i18n.js";
import { exHtml, unduhRegHtml, terkaitHtml, sumberHtml as infoIkon } from "/inti/komponen.js";
import { tautOrg } from "/inti/tautan.js";
import { tombolIkuti, pasangIkuti } from "/inti/ikuti.js";
import { aksiHtml, hlHtml } from "/inti/aksi_ex.js";
import { grafikRapat, labelTek } from "/wilayah_profil_grafik.js";
import { pilTek, pilTekTaut, pilStatus } from "/inti/ikon_tek.js";
import { geoProvinsi, jalurPerProvinsi } from "/inti/peta_indonesia.js";
import { sumberLipat, amanUrl, muatData, num, pil, pasangBar, batangHtml } from "/analisis.js";
import { namaProyek } from "/inti/nama_proyek.js";
import { navLokal, pasangLokal, perLayar } from "/inti/paginasi.js";
import { kartu } from "/wilayah_profil_kartu.js";
import { pakarHtml, pasangPakar, muatRujukPakar } from "/wilayah_pakar.js";
import { namaBaku } from "/inti/nama_baku.js";
import { klaimTempat, isiKlaim } from "/wilayah_klaim.js";
import { muatTeks, tt } from "/info_kerangka.js";
import { bagianWilayah, ruptlPerTahun, statusDesa, STATUS_DESA, lantai2, pasangLain } from "/tertaut.js";
import { kolomSvg, legendaHtml } from "/info_hijau.js";
import { tombolPosterHtml } from "/inti/poster_hitung.js";
import { tombolPaketHtml } from "/inti/paket_provinsi.js";
import { raporTombolHtml, pasangRapor } from "/wilayah_rapor.js";
import { laporAngkaHtml } from "/inti/koreksi.js";
import { garisWaktu, pasangWaktu, pasangRapor as pasangKelengkapan, tanamAnalisis } from "/inti/terpadu.js";
import { ringkasPonsel } from "/inti/ringkas_ponsel.js";

const ST0 = "tidak" + "-diketahui"; // slug data status, bukan teks layar
const TEK = ["hidro", "panas-bumi", "surya", "bayu", "bioenergi"];
const FOSIL = ["pltu", "pltgb", "pltg", "pltd"]; // PLTGB = gas batu bara
const EBT = ["plta", "pltb", "plt_bio", "pltp", "plts"];
let TGL = "", PEL = null, PELTGL = "", DATA = null;
const kosHtml = (alasan) => `<span class="jm-wp-kos" title="${esc(alasan || t("wp.kos"))}" aria-label="${esc(alasan || t("wp.kos"))}">-</span>`;
const nilaiAtau = (v, f) => (v == null ? kosHtml() : f(v));
const median = (a) => { const s = a.toSorted((x, y) => x - y), m = s.length >> 1; return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : null; };
const tautan = (u, teks) => (amanUrl(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(teks)}</a>` : esc(teks));
const REG = new Map();
const tautanReg = (x, teks) => (REG.has(x.id) ? `<a href="/regulasi?id=${encodeURIComponent(x.id)}">${esc(teks)}</a>` : tautan(x.url, teks));
const lambang = (p, u = 64) => `<img class="jm-wl-lb" src="/img/provinsi/${esc(p.kode)}.png" width="${u}" height="${u}" alt="" decoding="async">`;
const juta = (v) => (v >= 1e6 ? t("wp.juta", { n: num(v / 1e6, 1) }) : num(v));

/* ---------- peringkat ---------- */
const UKUR = {
  ebt: { f: (p) => p.terpasang_mw?.nilai, d: 1, sat: "MW" },
  rasio: { f: (p) => p.rasio_elektrifikasi?.nilai, d: 2, sat: "%" },
  kap: { f: (p) => p.listrik?.kapasitas_jenis_mw?.total, d: 0, sat: "MW" },
  pb: { f: (p) => p.potensi_panas_bumi?.nilai, d: 0, sat: "MW" },
  proyek: { f: (p) => p.jumlah_proyek, d: 0, sat: "" },
  penduduk: { f: (p) => p.identitas?.penduduk, d: 0, sat: "", juta: true },
  pdrbk: { f: (p) => p.identitas?.pdrb_per_kapita_juta, d: 1, sat: "", satKey: "wp.jt_rp" },
  desa: { f: (p) => p.listrik?.desa_berlistrik?.persen, d: 2, sat: "%" },
};
function peringkat(data, p, k) {
  const U = UKUR[k], semua = data.baris.map((b) => ({ b, v: U.f(b) })).filter((x) => x.v != null && Number.isFinite(x.v));
  semua.sort((a, b) => b.v - a.v || a.b.nama.localeCompare(b.b.nama));
  const i = semua.findIndex((x) => x.b.kode === p.kode);
  return { v: U.f(p) ?? null, r: i < 0 ? null : i + 1, n: semua.length, med: median(semua.map((x) => x.v)), top: semua[0] || null, lo: semua.length ? semua[semua.length - 1].v : null, hi: semua.length ? semua[0].v : null };
}
const satuan = (k) => (UKUR[k].satKey ? t(UKUR[k].satKey) : UKUR[k].sat);
const fmt = (k, v) => (v == null ? null : UKUR[k].juta ? juta(v) : num(v, UKUR[k].d)) ;

/* ---------- kepala: pita (breadcrumb, lambang, nama, chip fakta, peta mini) + strip angka ---------- */
const chip = (ik, teks) => (teks ? `<li class="jm-wp-chip">${ikon(ik, 16)}<span>${esc(teks)}</span></li>` : "");
const sel = (ik, nilai, sat, label, href, est, pilTeks) => (nilai == null ? "" : `<a class="jm-wp-sel" href="${href}"><span class="jm-wp-ub-ik">${ikon(ik, 20)}</span><span class="jm-wp-sel-t"><span class="jm-wp-ub-n"><b>${esc(nilai)}</b>${sat ? `<span>${esc(sat)}</span>` : ""}${pilTeks ? `<em class="jm-pil jm-wp-pilb">${esc(pilTeks)}</em>` : ""}</span><span class="jm-wp-ub-l">${esc(label)}${est ? " " + pil("an.est") : ""}</span></span></a>`);
const strip = (cells) => `<div class="jm-wp-strip">${cells.join("")}</div>`;
function kepala(data, p) {
  const id = p.identitas || {}, rk = peringkat(data, p, "ebt");
  const chips = [chip("direktori", id.ibu_kota && t("wp.l.ibu", { ibu: id.ibu_kota })), chip("wilayah", id.kabupaten != null && t("wp.l.kab", { kab: num(id.kabupaten), kota: num(id.kota ?? 0) })), chip("peta", id.luas_km2 != null && t("wp.l.luas2", { luas: num(id.luas_km2, 0) })), chip("orang", id.penduduk != null && t("wp.l.pend", { n: juta(id.penduduk) })), chip("analisis", id.pdrb && t("wp.l.pdrb", { n: num(id.pdrb.triliun, 0) }))].join("");
  const pb = p.potensi_panas_bumi, rs = p.rasio_elektrifikasi;
  const band = `<section class="jm-ex jm-wp-band" id="band">
    <div class="jm-wp-isi">
      <div class="jm-wp-kiri"><span class="jm-wp-lb">${lambang(p, 88)}</span><div class="jm-wp-nama"><h1 class="jm-ex-j jm-wp-h1">${esc(p.nama)}</h1><ul class="jm-wp-chips">${chips}</ul><div class="jm-ex-aksi"><a class="jm-tbl" href="/banding?m=prov&p=${encodeURIComponent(p.kode)}">${ikon("analisis", 16)}<span>${esc(t("tp.banding"))}</span></a><a class="jm-tbl" href="/data?tab=lembar&j=${encodeURIComponent(p.kode)}">${ikon("ringkasan", 16)}<span>${esc(t("bp.lembar"))}</span></a><a class="jm-tbl" href="/pemda?prov=${encodeURIComponent(p.kode)}#lembar">${ikon("parlemen", 16)}<span>${esc(t("ps.h.pemda"))}</span></a>${tombolPaketHtml(p.kode)}${tombolPosterHtml(p.kode)}${aksiHtml()}</div></div></div>
      <figure class="jm-wp-mini"><svg id="wp-mini" viewBox="0 0 320 130" role="img" aria-label="${esc(t("wp.band.mini", { nama: p.nama }))}" focusable="false"></svg>${rk.r ? `<figcaption><b>${esc(t("wp.band.rank", { r: rk.r, n: rk.n }))}</b> <span>${esc(t("wp.band.rank_ket"))}</span></figcaption>` : ""}</figure>
    </div></section>`;
  return band + strip([
    sel("analisis", rk.r ? rk.r : null, rk.r ? t("wp.u.dari", { n: rk.n }) : "", t("wp.u.rank_l"), "#kelistrikan", true),
    sel("analisis", p.terpasang_mw ? num(p.terpasang_mw.nilai, 1) : null, "MW", t("wp.u.mw_l"), "#potensi"),
    sel("peta", pb ? num(pb.nilai, 0) : null, "MW", t("wp.u.pot_l"), "#potensi"),
    sel("proyek", p.jumlah_proyek ? num(p.jumlah_proyek) : null, "", t("wp.u.proyek_l"), "#proyek"),
    sel("status", rs ? num(rs.nilai, 2) : null, "%", t("wp.u.rasio_l"), "#kelistrikan"),
  ]);
}
async function petaMini(p) {
  const el = document.getElementById("wp-mini"); if (!el) return;
  const g = await geoProvinsi(); if (!g) return;
  const js = jalurPerProvinsi(g, 320, 130, undefined, 0.5), on = js.find((x) => x.kode === p.kode);
  el.innerHTML = js.filter((x) => x.kode !== p.kode).map((x) => `<path class="jm-wp-mp" d="${x.d}"/>`).join("") + (on ? `<path class="jm-wp-mp jm-wp-mp-on" d="${on.d}"/>` : "");
}

/* ---------- pembantu seksi ---------- */
const sumberDari = (...a) => sumberLipat(a.filter(Boolean).map((s) => ({ sumber: s.sumber, halaman: s.halaman, tahun: s.tahun, url: s.url || s.sumber_url, tanggal: s.tanggal || s.tanggal_periksa || TGL })));
/* catatan kaki (paragraf) tidak tampil: semuanya dilipat ke SATU ikon info di kepala (pemilik 8 Nov 2026) */
const seksi = (o) => {
  const { kakiHtml, ...sisa } = o, cat = [...String(kakiHtml || "").matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map((m) => `<span class="jm-an-catat">${m[1]}</span>`).join("");
  if (cat) {
    const a = sisa.aksiHtml || "", i = a.lastIndexOf("</span></span></span></div>");
    sisa.aksiHtml = i >= 0 ? a.slice(0, i) + cat + a.slice(i) : a + `<div class="jm-an-src">${infoIkon(`<span class="jm-an-srcl">${cat}</span>`, t("wp.info"))}</div>`;
  }
  return exHtml({ tingkat: "h2", ...sisa });
};
const dl = (baris) => `<dl class="jm-wp-dl">${baris.filter((r) => !String(r[1]).includes("jm-wp-kos")).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join("")}</dl>`;

/* ---------- 1. ringkasan ---------- */
function ringkasan(p) {
  const id = p.identitas; if (!id) return "";
  const adaApa = [id.penduduk, id.luas_km2, id.pdrb, id.ibu_kota].some((x) => x != null);
  if (!adaApa) return "";
  const j = id.penduduk != null ? hlHtml("wp.j.ringkasan", juta(id.penduduk), { nama: p.nama }) : hlHtml("wp.j.ringkasan0", p.nama, {});
  const isi = dl([
    [t("wp.k.ibu"), nilaiAtau(id.ibu_kota, esc)],
    [t("wp.k.luas"), nilaiAtau(id.luas_km2, (v) => `${esc(num(v, 0))} km²`)],
    [t("wp.k.kab"), id.kabupaten != null ? esc(t("wp.k.kab_isi", { kab: num(id.kabupaten), kota: num(id.kota ?? 0) })) : kosHtml()],
    [t("wp.k.pend"), nilaiAtau(id.penduduk, (v) => `${esc(num(v))}${id.penduduk_tahun ? ` <small>(${id.penduduk_tahun})</small>` : ""}`)],
    [t("wp.k.kepad"), id.penduduk != null && id.luas_km2 ? `${esc(num(id.penduduk / id.luas_km2, 0))} ${esc(t("wp.jiwa_km"))} <small>(${esc(t("an.est"))})</small>` : kosHtml()],
    [t("wp.k.pdrb"), nilaiAtau(id.pdrb, (v) => `${esc(t("wp.n_triliun", { n: num(v.triliun, 0) }))} <small>(${v.tahun})</small>`)],
    [t("wp.k.pdrbk"), nilaiAtau(id.pdrb_per_kapita_juta, (v) => `${esc(t("wp.n_jt_rp", { n: num(v, 1) }))} <small>(${esc(id.pdrb?.tahun ?? "-")})</small>`)],
  ]);
  const kaki = `<p class="jm-bantu">${esc(tt("wil.identitas"))}</p>`;
  return seksi({ id: "ringkasan", ikon: "wilayah", topik: t("wp.ey.ringkasan"), judulHtml: j, aksiHtml: aksiHtml() + sumberDari(id.sumber, id.penduduk_sumber, id.pdrb, id.pdrb_per_kapita_sumber), isiHtml: isi, kakiHtml: kaki });
}

/* ---------- 2. kelistrikan: SATU sumber utama (Statistik Ketenagalistrikan); HEESI jadi pembanding di ikon info ---------- */
const JENIS_K = { plta: ["hidro", "hidro"], plt_bio: ["bioenergi", "bioenergi"], pltgb: ["fosil", "industri"], pltp: ["panas-bumi", "panas-bumi"], plts: ["surya", "surya"], pltb: ["bayu", "bayu"], pltu: ["fosil", "industri"], pltg: ["fosil", "industri"], pltd: ["fosil", "industri"], plt_lain: ["lain", "jaringan"] };
function kelistrikan(p) {
  const L = p.listrik || {}, kj = L.kapasitas_jenis_mw, desa = L.desa_berlistrik, rs = p.rasio_elektrifikasi, pltp = L.pltp;
  if (!kj && !desa && !rs) return "";
  const fosil = kj ? FOSIL.reduce((s, k) => s + (kj[k] || 0), 0) : null, ebt = kj ? EBT.reduce((s, k) => s + (kj[k] || 0), 0) : null;
  const porsi = kj && kj.total ? (ebt / kj.total) * 100 : null, pp = porsi != null ? num(porsi, 1) : null;
  const j = kj ? hlHtml("wp.j.listrik", num(kj.total, 0) + " MW", { nama: p.nama, persen: pp }) : hlHtml("wp.j.listrik0", num(rs.nilai, 2) + "%", { nama: p.nama });
  const st = strip([
    sel("status", rs ? num(rs.nilai, 2) : null, "%", t("wp.k.rasio"), "#kelistrikan"),
    sel("orang", rs?.rumah_tangga_berlistrik != null ? num(rs.rumah_tangga_berlistrik) : null, "", t("wp.k.rt"), "#kelistrikan"),
    sel("wilayah", desa ? num(desa.jumlah) : null, t("wp.u.desa_sat"), t("wp.k.desa"), "#kelistrikan", false, desa ? t("wp.u.desa_pil", { p: num(desa.persen, 0) }) : null),
    sel("tek-listrik", kj ? num(kj.total, 0) : null, "MW", t("wp.k.kapt"), "#kelistrikan"),
    sel("tek-bio", pp, "%", t("wp.k.porsi"), "#kelistrikan"),
  ]);
  const jenis = kj ? Object.keys(JENIS_K).filter((k) => kj[k] > 0).sort((a, b) => kj[b] - kj[a]) : [];
  const C = 2 * Math.PI * 50, arc = porsi != null ? (porsi / 100) * C : 0;
  const donut = kj ? `<div class="jm-wp-box jm-wp-donut"><svg viewBox="0 0 140 140" role="img" aria-label="${esc(t("wp.donut", { persen: pp }))}" focusable="false"><circle class="jm-wp-dn-f" cx="70" cy="70" r="50"/><circle class="jm-wp-dn-e" cx="70" cy="70" r="50" stroke-dasharray="${arc.toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 70 70)"/><text x="70" y="68" text-anchor="middle" class="jm-wp-dn-n">${esc(pp ?? "-")}%</text><text x="70" y="86" text-anchor="middle" class="jm-wp-dn-s">${esc(t("wp.donut_ebt"))}</text></svg>
    <ul class="jm-wp-leg"><li><i class="jm-wp-sw-e"></i><span>${esc(t("wp.k.ebt"))}</span><b>${esc(num(ebt, 0))} MW</b></li><li><i class="jm-wp-sw-f"></i><span>${esc(t("wp.k.fosil"))}</span><b>${esc(num(fosil, 0))} MW</b></li></ul></div>` : "";
  const grafik = jenis.length ? `<div class="jm-wp-box jm-wp-gbox">${grafikRapat(jenis.map((k) => ({ k: JENIS_K[k][0], ik: JENIS_K[k][1], label: t("wp.jenis." + k), a: kj[k] })), { satuan: "MW", label: t("wp.listrik.grafik") })}</div>` : "";
  const pl = pltp ? `<h3 class="jm-wp-h3">${esc(t("wp.pltp"))}</h3><ul class="jm-wp-pltp">${pltp.daftar.map((x) => `<li class="jm-wp-pk"><b>${esc(x.nama)}</b>${x.org ? `<a class="jm-wp-op" href="/o/${encodeURIComponent(x.org.id)}">${x.org.logo && /^\/img\//.test(x.org.logo) ? `<img src="${esc(x.org.logo)}" width="24" height="24" alt="" loading="lazy" decoding="async">` : ""}<span>${esc(x.org.nama)}</span></a>` : `<span class="jm-wp-op">${tautOrg(x.pemilik)}</span>`}${pilStatus("beroperasi")}</li>`).join("")}</ul>` : "";
  const kaki = kj ? `<p>${esc(t("wp.cat.dua_sumber", { a: kj.tahun, b: p.terpasang_mw?.tahun ?? "-", mw: p.terpasang_mw ? num(p.terpasang_mw.nilai, 1) : "-" }))}</p>` : "";
  return seksi({ id: "kelistrikan", ikon: "analisis", topik: t("wp.ey.listrik"), judulHtml: j, aksiHtml: aksiHtml() + sumberDari(kj, desa, rs, pltp, p.penerangan), isiHtml: `${st}${aksesDuaBasis(p)}${donut || grafik ? `<div class="jm-wp-dua">${donut}${grafik}</div>` : ""}${pl}`, kakiHtml: kaki });
}

/* Dua basis akses listrik berdampingan: rasio elektrifikasi (ESDM) dan sumber penerangan rumah tangga (BPS). Definisinya berbeda, keduanya ditampilkan. */
function aksesDuaBasis(p) {
  const b = p.penerangan, r = p.rasio_elektrifikasi;
  if (!b) return "";
  const baris = [[tt("wil.akses.esdm", { tahun: r?.tahun ?? "-" }), r?.nilai], [tt("wil.akses.pln", { tahun: b.tahun }), b.pln], [tt("wil.akses.non_pln", { tahun: b.tahun }), b.non_pln], [tt("wil.akses.tanpa", { tahun: b.tahun }), b.tanpa]];
  return `<h3 class="jm-wp-h3">${esc(tt("wil.akses.j", { tanpa: num(b.tanpa, 2), esdm: r ? num(r.nilai, 2) : "-" }))}</h3><div class="jm-gulir"><table class="jm-tabel" data-urut="tidak"><thead><tr><th>${esc(tt("wil.akses.basis"))}</th><th class="jm-num">%</th></tr></thead><tbody>${baris.map(([l, v]) => `<tr><td data-label="${esc(tt("wil.akses.basis"))}">${esc(l)}</td><td class="jm-num" data-label="%">${v == null ? "-" : esc(num(v, 2))}</td></tr>`).join("")}</tbody></table></div><p class="jm-bantu">${esc(tt("wil.akses.beda"))}</p>`;
}

/* ---------- status desa dibanding nasional (desa_energi.json) ---------- */
const WARNA_DESA = ["--ok", "--data5", "--data4", "--warn", "--bad"];
function desa(p, D) {
  const s = statusDesa(D, p.kode); if (!s) return "";
  const persen = (v) => num(v, 1) + "%", nas = t("wpr.desa.nasional");
  const baris = [[p.nama, s.prov], [nas, s.nas]].map(([label, o]) => ({ label, bagian: o.bagian.map((x, i) => ({ nilai: lantai2(x.persen), kelas: "wpr-d" + i })), teks: "", labelHtml: `<b>${esc(label)}</b><br>${esc(t("wpr.desa.baik", { p: persen(o.baik) }))}` }));
  const leg = `<p class="jm-wp-gb-lg">${STATUS_DESA.map((k, i) => `<span><i class="jm-wp-gb-sa wpr-d${Number(i)}"></i>${esc(t("wpr.desa.st." + k))}</span>`).join("")}</p>`;
  const rinci = `<p class="jm-bantu">${esc(STATUS_DESA.map((k, i) => `${t("wpr.desa.st." + k)} ${persen(s.prov.bagian[i].persen)}`).join(", "))}</p>`;
  const src = D.sumber?.[String(s.tahun)] || {};
  return seksi({ id: "status-desa", ikon: "beranda", topik: t("wpr.desa.ey"), judulHtml: hlHtml("wpr.desa.j", persen(s.prov.baik), { nama: p.nama, nas: persen(s.nas.baik), tahun: s.tahun }), subHtml: esc(t("wpr.desa.sub", { n: num(s.prov.total), tahun: s.tahun })),
    aksiHtml: aksiHtml() + sumberDari({ sumber: t("wpr.desa.sumber"), url: src.url, tahun: s.tahun, tanggal: D.tanggal_ambil }), isiHtml: leg + batangHtml(baris, { maks: 100, satuan: "%", label: t("wpr.desa.ey") }) + rinci });
}
/* warna segmen (CSSOM, tanpa atribut style) */
function warnaiDesa(akar) {
  WARNA_DESA.forEach((w, i) => { for (const e of akar.querySelectorAll(".wpr-d" + i)) e.style.background = `var(${w})`; });
  const leg = akar.querySelector("#status-desa .jm-wp-gb-lg"); if (leg) leg.style.flexWrap = "wrap";
}

/* ---------- rencana tambahan EBT RUPTL per tahun (dimuat saat mendekati layar) ---------- */
function isiRuptl(p, kotak) {
  const obs = new IntersectionObserver(async (e) => {
    if (!e.some((x) => x.isIntersecting)) return;
    obs.disconnect();
    let D; try { D = await muatData("ruptl.json"); } catch (err) { kotak.remove(); return; }
    const r = ruptlPerTahun(D.baris, p.nama); if (!r.n) { kotak.remove(); return; }
    const nm = (k) => (ada("pj.tek." + k) ? t("pj.tek." + k) : k), mw = num(r.total, 0) + " MW", src = D.sumber[0] || {};
    const cukup = r.tahun.length >= 4;
    const seri = r.tek.map((k) => ({ k, kelas: "wpr-t-" + k, label: nm(k) }));
    const cat = [t("wpr.ruptl.base"), r.bertahap ? t("wpr.ruptl.bertahap", { n: num(r.bertahap) }) : "", t("wpr.ruptl.tanpa", { n: num(r.tanpaProv) })].filter(Boolean).join(" ");
    kotak.outerHTML = seksi({ id: "ruptl", ikon: "kalender", topik: t("wpr.ruptl.ey"), judulHtml: hlHtml("wpr.ruptl.j", mw, { nama: p.nama }), subHtml: esc(t("wpr.ruptl.sub", { n: num(r.n), periode: D.meta.periode })),
      aksiHtml: aksiHtml() + sumberDari({ sumber: src.judul, url: src.url, tahun: src.tahun, tanggal: D.meta.diperbarui }),
      isiHtml: (cukup ? `${legendaHtml(seri)}<div id="wpr-ruptl-gr"></div>` : `<p>${esc(t("wpr.ruptl.sedikit", { mw, n: num(r.n), tahun: r.tahun.map((x) => x.th).join(", ") || "-" }))}</p>`) + `<p class="jm-bantu">${esc(cat)}</p>` });
    const el = document.getElementById("wpr-ruptl-gr");
    if (el) el.innerHTML = kolomSvg({ el, satuan: "MW", label: t("wpr.ruptl.label", { nama: p.nama }), seri, kategori: r.tahun.map((x) => ({ label: String(x.th), nilai: x.nilai, tip: `${x.th}: ${Object.entries(x.nilai).map(([k, v]) => `${nm(k)} ${num(v, 1)} MW`).join(", ")}` })) });
    const akar = document.getElementById("ruptl");
    for (const s of seri) for (const e of akar.querySelectorAll("." + s.kelas)) e.style.color = `var(--tp-${WARNA_TEK[s.k] || "jaringan"})`;
  }, { rootMargin: "600px" });
  obs.observe(kotak);
}
const WARNA_TEK = { hidro: "hidro", surya: "surya", bayu: "bayu", "panas-bumi": "panas", bioenergi: "bio", "biomassa-sampah": "sampah", nuklir: "nuklir" };

/* ---------- 3. potensi dan terpasang: satu tabel berikon + satu grafik kelompok (RUEN 2015 + HEESI 2025) ---------- */
const POT = [
  { k: "surya", pel: ["surya"], tp: "surya" }, { k: "bayu", pel: ["bayu"], tp: "bayu" }, { k: "hidro", pel: ["hidro", "mikrohidro"], tp: "hidro" },
  { k: "panas-bumi", pel: ["panas_bumi"], tp: "panas-bumi" }, { k: "bioenergi", pel: ["bioenergi"], tp: "bioenergi" }, { k: "laut", pel: ["laut"], tp: null },
];
const namaTek = (k) => (ada("an.tek." + k) ? t("an.tek." + k) : ada("wl.tek." + k.replace("-", "_")) ? t("wl.tek." + k.replace("-", "_")) : k);
/** alasan sel potensi kosong: kelompok RUEN, induk pra-pemekaran, atau memang tidak tercantum */
function alasanPot(cells) {
  const x = cells.find((c) => c.mw == null && c.kelompok_mw != null);
  if (x) return t("wl.cat.kel", { tek: "", mw: num(x.kelompok_mw, 0), grup: (x.kelompok || []).join(", ") || "-" }).replace(/^:\s*/, "");
  const y = cells.find((c) => c.mw == null && c.induk_mw != null);
  if (y) return t("wp.kos.induk", { induk: DATA?.baris.find((b) => b.kode === y.induk_kode)?.nama || "", mw: num(y.induk_mw, 0) });
  return t("wp.kos.potensi");
}
function potensi(p) {
  const pt = p.per_teknologi_mw || {}, pb = p.potensi_panas_bumi, atlas = p.surya_atlas, B = PEL?.get(p.kode);
  if (!p.terpasang_mw && !pb && !B) return "";
  const baris = POT.map((r) => {
    const cells = r.pel.map((x) => B?.potensi[x]).filter(Boolean), isi = cells.filter((c) => c.mw != null);
    let pot = isi.length ? isi.reduce((s, c) => s + c.mw, 0) : null;
    if (r.k === "panas-bumi" && pot == null && pb) pot = pb.nilai;
    const mw = r.tp ? pt[r.tp] ?? null : null, pra = cells.some((c) => c.pra_pemekaran), parsial = r.k === "hidro" && pot != null && cells.some((c) => c.mw == null);
    return { ...r, mw, pot, sisa: pot != null && mw != null && !parsial ? Math.max(0, pot - mw) : null, real: pot && mw != null && !parsial ? (mw / pot) * 100 : null, alasan: pot == null ? alasanPot(cells) : parsial ? alasanPot(cells) + ". " + t("wp.pot.parsial") : null, pra, parsial };
  });
  const totPot = baris.reduce((s, r) => s + (r.pot ?? 0), 0), adaPot = baris.some((r) => r.pot != null);
  const terpDiPot = baris.reduce((s, r) => s + (r.pot != null ? r.mw ?? 0 : 0), 0);
  const j = adaPot && totPot > 0 ? hlHtml("wp.j.pot2", num(totPot, 0) + " MW", { nama: p.nama, persen: num((terpDiPot / totPot) * 100, 1) + "%" })
    : pb && !(pt["panas-bumi"] > 0) ? hlHtml("wp.j.potensi_nol", num(pb.nilai, 0) + " MW", { nama: p.nama }) : hlHtml("wp.j.potensi0", num(p.terpasang_mw.nilai, 1) + " MW", { nama: p.nama });
  const grafik = grafikRapat(baris.map((r) => ({ k: r.k, label: namaTek(r.k), a: r.mw, b: r.pot })), { satuan: "MW", label: t("wp.pot.grafik"), dua: [t("wp.col.terpasang"), t("wp.col.potensi")] });
  const pilR = (v) => (v == null ? kosHtml(t("wp.kos.real")) : `<span class="jm-pil ${v >= 50 ? "jm-pil-ok" : v >= 10 ? "jm-pil-warn" : ""}">${esc(num(v, 1))}%</span>`);
  const mwTd = (v, alasan) => (v == null ? kosHtml(alasan) : `<span class="jm-wp-v">${esc(num(v, v < 10 ? 1 : 0))} MW</span>`);
  const L = (k) => esc(t(k));
  const tabel = `<div class="jm-gulir"><table class="jm-tabel jm-wp-tp"><colgroup><col class="jm-wp-tp-c1"><col><col><col><col></colgroup><thead><tr><th>${L("wl.col.tek")}</th><th class="jm-num">${L("wp.col.terpasang")}</th><th class="jm-num">${L("wp.col.potensi")}</th><th class="jm-num">${L("wp.col.sisa")}</th><th class="jm-num">${L("wp.col.real")}</th></tr></thead><tbody>${baris.map((r) =>
    `<tr><td data-label="${L("wl.col.tek")}">${r.tp ? pilTekTaut(r.tp) : labelTek(r.k, namaTek(r.k))}</td><td data-label="${L("wp.col.terpasang")}" class="jm-num">${mwTd(r.mw, r.tp ? t("wp.kos.terpasang") : t("wp.kos.laut"))}</td><td data-label="${L("wp.col.potensi")}" class="jm-num">${r.pot != null ? `<span class="jm-wp-v"${r.parsial ? ` title="${esc(r.alasan)}"` : ""}>${esc(num(r.pot, 0))} MW${r.parsial ? "*" : ""}</span>` : kosHtml(r.alasan)}</td><td data-label="${L("wp.col.sisa")}" class="jm-num">${mwTd(r.sisa, r.alasan || t("wp.kos.sisa"))}</td><td data-label="${L("wp.col.real")}" class="jm-num">${pilR(r.real)}</td></tr>`).join("")}</tbody></table></div>`;
  const induk = Object.values(B?.potensi || {}).find((c) => c.induk_kode);
  const pita = baris.some((r) => r.pra) ? t("wl.pita.pra") : induk ? t("wp.pita.ind", { induk: DATA?.baris.find((b) => b.kode === induk.induk_kode)?.nama || "" }) : "";
  const sur = atlas?.pvout_kwh_per_kwp_tahun ? `<p>${esc(t("wp.surya_atlas", { pv: num(atlas.pvout_kwh_per_kwp_tahun), ghi: num(atlas.ghi_kwh_per_m2_tahun ?? 0) }))}</p>` : "";
  return seksi({ id: "potensi", ikon: "peta", topik: t("wp.ey.potensi"), judulHtml: j, aksiHtml: aksiHtml({ csv: true }) + sumberDari(p.terpasang_mw, B && { sumber: t("wl.src.gabung"), tanggal: PELTGL }, atlas && { sumber: atlas.sumber, url: atlas.url, tanggal: atlas.tanggal }), isiHtml: `${pita ? `<p class="jm-wl-pita jm-wp-pita">${esc(pita)}</p>` : ""}<div class="jm-wp-pt">${tabel}${grafik}</div>`, kakiHtml: sur + `<p>${esc(t("wp.cat.potensi"))} <a href="/metode#peta-wilayah">${esc(t("wl.cara_link"))}</a></p>` });
}

/* ---------- 4. RUED: kartu Perda + target + capaian dalam satu seksi ---------- */
function rued(p, C) {
  const r = p.rued, kj = p.listrik?.kapasitas_jenis_mw, c = C?.baris.find((x) => x.kode === p.kode);
  if (!r?.perda) return "";
  const porsi = c?.realisasi_persen ?? (kj && kj.total ? (EBT.reduce((s, k) => s + (kj[k] || 0), 0) / kj.total) * 100 : null);
  const [no, th] = r.perda.split("/"), x = p.perda.find((q) => q.nomor === no && String(q.tahun) === th), reg = x && REG.get(x.id);
  const kand = (r.kandidat || []), k2025 = r.target_ebt_persen ?? c?.target_2025_persen ?? kand.find((k) => k.tahun === 2025)?.persen ?? null;
  const akhir = c?.target_akhir ?? kand.filter((k) => k.tahun > 2025).sort((a, b) => b.tahun - a.tahun).map((k) => ({ persen: k.persen, tahun: k.tahun }))[0] ?? null;
  const tinjau = r.target_ebt_persen == null;
  const ST = { tercapai: "jm-pil-ok", "di-jalur": "jm-pil-warn", tertinggal: "jm-pil-bad" };
  const sub = c?.status ? `<span class="jm-pil ${ST[c.status]}">${esc(t("wp.cap.st." + c.status))}</span> <span class="jm-pil jm-pil-warn" title="${esc(t("wp.cap.hip_tip"))}">${esc(t("wp.cap.hip"))}</span>` : "";
  const j = c?.status ? esc(t("wp.cap.j", { nama: p.nama, status: t("wp.cap.st." + c.status).toLocaleLowerCase(), r: num(c.rasio_persen, 0) })) : r.target_ebt_persen != null ? hlHtml("wp.j.rued_t", num(r.target_ebt_persen, 0) + "%", { nama: p.nama, perda: r.perda }) : hlHtml("wp.j.rued", "Perda " + r.perda, { nama: p.nama });
  const dok = unduhRegHtml({ judul: r.perda, url_sumber: r.url, url_pdf: c?.url_pdf, ...(reg || {}) });
  const perda = `<div class="jm-wp-pd">${lambang(p, 56)}<div class="jm-wp-pd-t"><b>${esc(t("wl.rued_ada", { perda: r.perda }))}</b><span>${esc(x?.judul ? namaBaku(x.judul).nama : t("wp.ey.rued"))}${th ? `, ${esc(th)}` : ""}</span></div><span class="jm-wp-pd-a">${dok}</span></div>`;
  const ubin = (v, sub2) => `<div class="jm-wp-tg"><b>${v == null ? kosHtml(t("wp.kos.target")) : esc(num(v, 0)) + "%"}</b><span>${esc(sub2)}</span>${v != null && tinjau ? `<em class="jm-pil jm-pil-warn">${esc(t("wp.rued.belum_tinjau"))}</em>` : ""}</div>`;
  const target = `<div class="jm-wp-tgs">${ubin(k2025, t("wp.rued.tahun", { th: 2025 }))}${ubin(akhir?.persen ?? null, t("wp.rued.tahun", { th: akhir?.tahun ?? 2050 }))}</div>`;
  const rows = [{ k: "tgt", label: t("wp.rued.tahun", { th: 2025 }), a: k2025 }, { k: "tgt2", label: t("wp.rued.tahun", { th: akhir?.tahun ?? 2050 }), a: akhir?.persen ?? null }, { k: "real", label: t("wp.cap.real_p", { tahun: c?.realisasi_tahun ?? kj?.tahun ?? "" }), a: porsi }]
    .map((q) => ({ ...q, labelHtml: `<span class="jm-wp-tl jm-gb-${q.k}">${esc(q.label)}</span>`, aTeks: q.a == null ? null : num(q.a, 1) + "%" }));
  const gr = grafikRapat(rows, { satuan: "%", label: t("wp.cap.grafik"), maks: 100 });
  const kaki = [kand.length ? `<p>${esc(t("wl.rued_kand_judul"))} ${kand.map((k) => esc(t("wl.rued_kand", { tahun: k.tahun, persen: num(k.persen, 0) }))).join("; ")}</p>` : "", `<p>${esc(t("wp.cat.rued"))}</p>`, c ? `<p>${esc(C.metode)}</p>` : "", c?.realisasi_sumber_url ? `<p><a href="${esc(c.realisasi_sumber_url)}" target="_blank" rel="noopener noreferrer">${esc(t("wp.cap.stat"))}</a></p>` : ""].join("");
  return seksi({ id: "rued", ikon: "regulasi", topik: t("wp.ey.rued"), judulHtml: j + (sub ? " " + sub : ""), aksiHtml: raporTombolHtml() + aksiHtml() + sumberDari({ sumber: t("wl.sumber_rued"), url: r.url, tanggal: r.tanggal }, kj, c && { sumber: t("wl.sumber_capaian"), tanggal: C.dibangun_pada }), isiHtml: `<div class="jm-wp-rd">${perda}${target}</div>${gr}`, kakiHtml: kaki });
}

/* ---------- 6. daftar proyek ---------- */
const PER_PROYEK = perLayar(15);
const dedupe = (n) => String(n).replace(/\b(\S+)(\s+\1)+(?=\s|$)/gi, "$1");
const namaBersih = (x) => dedupe(namaProyek(x));
function proyek(p) {
  if (!p.proyek.length) return "";
  const A = p.proyek.toSorted((a, b) => (b.mw ?? -1) - (a.mw ?? -1) || namaBersih(a).localeCompare(namaBersih(b)));
  const mw = p.mw_proyek ?? 0;
  const hit = (f) => { const m = new Map(); for (const x of A) m.set(f(x), (m.get(f(x)) || 0) + 1); return [...m].sort((a, b) => b[1] - a[1]); };
  const rinci = `<div class="jm-wp-pil">${hit((x) => x.teknologi).map(([k, n]) => `<span class="jm-wp-pilgrup">${pilTek(k)} <b>${n}</b></span>`).join("")}${hit((x) => x.status || ST0).map(([k, n]) => `<span class="jm-wp-pilgrup">${pilStatus(k)} <b>${n}</b></span>`).join("")}</div>`;
  const progPilHtml = (a) => (a || []).map((g) => `<span class="jm-pil jm-wp-prog">${esc(ada("pj.pn." + g) ? t("pj.pn." + g) : g)}</span>`).join(" ");
  const pengTd = (x) => (x.peng ? (x.peng.id && !x.peng.generik ? `<a href="/o/${encodeURIComponent(x.peng.id)}">${esc(x.peng.nama)}</a>` : x.peng.generik ? `<span class="jm-wp-redup">${esc(x.peng.nama)}</span>` : esc(x.peng.nama)) : kosHtml());
  const L = (k) => esc(t(k));
  const tb = `<div class="jm-gulir"><table class="jm-tabel"><thead><tr><th>${L("wl.col.proyek")}</th><th>${L("wl.col.tek")}</th><th>${L("wp.col.program")}</th><th>${L("wp.col.peng")}</th><th class="jm-num">${L("wl.col.kap")}</th><th>${L("wl.col.status")}</th></tr></thead><tbody>${A.map((x, i) =>
    `<tr${i >= PER_PROYEK ? " hidden" : ""}><td data-label="${L("wl.col.proyek")}">${x.profil === false ? esc(namaBersih(x)) : `<a href="/p/${encodeURIComponent(x.id)}">${esc(namaBersih(x))}</a>`}</td><td data-label="${L("wl.col.tek")}">${pilTekTaut(x.teknologi)}</td><td data-label="${L("wp.col.program")}">${x.program?.length ? progPilHtml(x.program) : kosHtml()}</td><td data-label="${L("wp.col.peng")}">${pengTd(x)}</td><td data-label="${L("wl.col.kap")}" class="jm-num">${x.mw == null ? kosHtml() : esc(num(x.mw, 1) + " " + (x.satuan || "MW"))}</td><td data-label="${L("wl.col.status")}">${pilStatus(x.status || ST0)}</td></tr>`).join("")}</tbody></table></div>` + navLokal({ total: A.length, per: PER_PROYEK, satuan: "jm.pag.u.proyek" });
  return seksi({ id: "proyek", ikon: "proyek", topik: t("wp.ey.proyek"), judulHtml: hlHtml("wp.j.proyek", num(A.length), { nama: p.nama, mw: num(mw, 0) }), aksiHtml: aksiHtml({ csv: true }) + sumberDari({ sumber: t("wl.sumber_proyek"), tanggal: "" }), isiHtml: rinci + tb, kakiHtml: `<p class="jm-bantu">${esc(t("wp.cat.proyek"))}</p>` });
}

/* ---------- 8. pakar: wilayah_pakar.js ---------- */
const pakar = (p, d) => pakarHtml(p, d, { seksi, sumberDari, hlHtml, aksiHtml });

/* ---------- 9. regulasi daerah: kartu standar berlogo provinsi, status pil berikon ---------- */
const JENIS_REG = [[/energi\s+daerah/i, "rued", "kebijakan"], [/gas\s+rumah\s+kaca|\bGRK\b/i, "rad", "karbon"], [/listrik/i, "listrik", "jaringan"]];
const jenisReg = (j) => JENIS_REG.find(([re]) => re.test(j)) || [null, "perda", "industri"];
function regulasi(p) {
  if (!p.perda.length) return "";
  const A = p.perda.toSorted((a, b) => (b.tahun || 0) - (a.tahun || 0));
  const stil = (v) => {
    const k = /cabut|batal/i.test(v) ? "bad" : /berlaku/i.test(v) ? "ok" : "warn", lab = ada("wp.rg.st." + String(v).toLowerCase()) ? t("wp.rg.st." + String(v).toLowerCase()) : String(v).charAt(0).toUpperCase() + String(v).slice(1);
    return `<span class="jm-pil jm-pil-${k} jm-wp-rj-st">${ikon(k === "bad" ? "blokir" : k === "ok" ? "centang" : "info", 14)}<span>${esc(lab)}</span></span>`;
  };
  const kartuR = A.map((x) => {
    const [, jn, ik] = jenisReg(x.judul), nama = t("wl.perda_item", { nomor: x.nomor, tahun: x.tahun }), judul = namaBaku(x.judul).nama;
    return `<li class="jm-wp-rj"><div class="jm-wp-rj-a"><span class="jm-pil-tek jm-wp-jn-${jn}">${ikon("regulasi", 14).replace('class="jm-ik"', 'class="jm-ik jm-ikt-s"')}<span>${esc(t("wp.rg.jn." + jn))}</span></span>${x.status ? stil(x.status) : ""}${unduhRegHtml({ judul, url_sumber: x.url, ...REG.get(x.id) })}</div>`
      + `<b class="jm-wp-rj-n">${tautanReg(x, nama)}</b><span class="jm-wp-rj-j">${esc(judul)}</span><span class="jm-wp-rj-p">${lambang(p, 24)}<span>${esc(p.nama)}</span><span class="jm-wp-rj-th">${ikon("kalender", 14)}${esc(x.tahun ?? "-")}</span></span></li>`;
  }).join("");
  return seksi({ id: "regulasi", ikon: "regulasi", topik: t("wp.ey.reg"), judulHtml: hlHtml("wp.j.reg", num(A.length), { nama: p.nama }), aksiHtml: aksiHtml({ csv: true }) + sumberDari({ sumber: t("wl.sumber_perda"), tanggal: "" }), isiHtml: `<ul class="jm-wp-rjs">${kartuR}</ul>` });
}

/* ---------- 11. berita dan agenda ---------- */
function berita(p, d) {
  const b = d?.berita || [], k = d?.kalender || [];
  if (!b.length && !k.length) return "";
  const lb = b.length ? `<ul class="jm-wp-daftar">${b.map((x) => `<li>${tautan(x.url, namaBaku(x.judul).nama)} <small>${esc(x.media)}, ${esc(tanggal(x.terbit))}</small></li>`).join("")}</ul>` : "";
  const lk = k.length ? `<h3 class="jm-wp-h3">${esc(t("wp.agenda"))}</h3><ul class="jm-wp-daftar">${k.map((x) => `<li>${tautan(x.url, namaBaku(x.judul).nama)} <small>${esc(tanggal(x.tanggal))}</small></li>`).join("")}</ul>` : "";
  return seksi({ id: "berita", ikon: "berita", topik: t("wp.ey.berita"), judulHtml: hlHtml("wp.j.berita", num(b.length + k.length), { nama: p.nama }), aksiHtml: aksiHtml(), isiHtml: lb + lk, kakiHtml: `<p class="jm-bantu">${esc(t("wp.cat.berita"))}</p>` });
}

/* ---------- kartu METI Wilayah (hanya bila provinsi punya status selain "belum") ---------- */
const ST_MW = { berdiri: "jm-pil jm-pil-ok", segera: "jm-pil", rencana: "jm-pil jm-pil-warn" };
async function isiMetiWilayah(p) {
  const el = document.getElementById("wp-meti");
  if (!el) return;
  try {
    const w = (await api("/api/meti-wilayah/" + encodeURIComponent(p.kode))).wilayah;
    if (!w || !ST_MW[w.status]) { el.remove(); return; }
    const isi = dl([[t("mw.status"), `<span class="${ST_MW[w.status]}">${esc(t("mw.st." + w.status))}</span>`], [t("mw.ketua"), w.ketua ? esc(w.ketua) : '<span class="jm-wp-kos">-</span>'], [t("mw.sekretariat"), w.sekretariat ? esc(w.sekretariat) : '<span class="jm-wp-kos">-</span>']])
      + `<p><a class="jm-tbl" href="/meti-wilayah/${esc(p.kode)}">${esc(t("mw.buka_profil"))}</a></p>`;
    el.outerHTML = seksi({ id: "meti-wilayah", ikon: "wilayah", topik: t("mw.ey.kartu"), judulHtml: esc(t("mw.nama", { prov: p.nama })), isiHtml: isi });
  } catch (e) { el.remove(); }
}

/* ---------- pasang ---------- */
let RAPOR = null, raporTerpasang = false;
export async function profilProvinsi(p, data, $) {
  ringkasPonsel({ per: 5, daftar: ".jm-wp-orgs" });
  const K = kartu({ seksi, sumberDari, namaBersih, peringkat, UKUR, fmt, satuan, kos: kosHtml, juta, hlHtml, aksiHtml });
  document.title = t("wl.profil_title", { nama: p.nama }); TGL = data.dibangun_pada; DATA = data;
  try { const pl = await muatData("peluang.json"); PELTGL = pl.meta.diperbarui; PEL = new Map(pl.baris.map((b) => [b.kode, b])); } catch (e) { /* tanpa RUEN: tabel potensi memakai panas bumi saja */ }
  try { for (const r of (await muatData("regulasi.json")).baris) REG.set(r.id, r); } catch (e) { /* tautan sumber saja */ }
  await muatRujukPakar();
  await muatTeks("wilayah").catch(() => {});
  let d = null, cap = null;
  try { cap = await muatData("rued_capaian.json"); } catch (e) { /* kartu capaian disembunyikan */ }
  try { d = await muatData("wilayah/" + encodeURIComponent(p.kode) + ".json"); } catch (e) { /* bagian tambahan disembunyikan */ }
  let ds = null;
  try { ds = await muatData("desa_energi.json"); } catch (e) { /* bagian status desa disembunyikan */ }
  $("profil-isi").innerHTML = kepala(data, p) + [ringkasan(p), kelistrikan(p), desa(p, ds), potensi(p), '<div id="wp-ptn"></div>', '<div id="wpr-ruptl" class="jm-hantu"></div>', '<div class="tp-wadah" id="tpAnalisis"></div>', rued(p, cap), '<div id="wp-strategi"></div>', K.petaSeksi(p), klaimTempat(), proyek(p), K.organisasi(p), '<div id="wp-meti"></div>', pakar(p, d), regulasi(p), K.emisi(p, d), '<div id="wp-ems"></div>', await bagianWilayah(p.kode, p.nama).catch(() => ""), '<div id="tlLain" class="jm-hantu"></div>', berita(p, d), '<div class="tp-wadah" id="tpWaktu"></div>', K.banding(data, p), '<div class="tp-wadah" id="tpRapor"></div>', await terkaitHtml("provinsi", String(p.kode), { kecuali: ["proyek", "org", "berita"] })].join("");
  $("cara").innerHTML = `<p>${esc(t("wl.cara_profil"))}</p>${["potensi", "sisa", "capaian", "peringkat", "emisi", "ems"].map((k) => `<p><b>${esc(t("met.pw." + k + ".j"))}.</b> ${esc(t("met.pw." + k))}</p>`).join("")}<p><a href="/metode#peta-wilayah">${esc(t("wl.cara_link"))}</a></p>`;
  $("profil-isi").querySelector(".jm-wp-nama .jm-ex-aksi")?.insertAdjacentHTML("afterbegin", tombolIkuti({ jenis: "provinsi", id: p.kode, nama: p.nama }));
  pasangIkuti($("profil-isi"));
  pasangBar($("profil-isi")); warnaiDesa($("profil-isi")); petaMini(p);
  isiRuptl(p, document.getElementById("wpr-ruptl"));
  pasangLain(document.getElementById("tlLain"), "bagianWilayahLain", p.kode, p.nama);
  isiMetiWilayah(p); isiKlaim(p);
  import("/potensi_prov.js").then((m) => m.pasangDiWilayah(document.getElementById("wp-ptn"), p.kode)).catch(() => {}); /* analisis Potensi Indonesia (E-49); berkas belum terbit = kartu tidak tampil */
  import("/strategi_wilayah.js").then((m) => m.pasangDiWilayah(document.getElementById("wp-strategi"), p.kode)).catch(() => document.getElementById("wp-strategi")?.remove()); /* arah transisi energi wilayah (K-6), dimuat malas */
  import("/wilayah_emisi_sektor.js").then((m) => m.pasangEmisiSektor(document.getElementById("wp-ems"), p, { seksi, sumberDari, aksiHtml: aksiHtml() })).catch(() => document.getElementById("wp-ems")?.remove()); /* perkiraan emisi per sektor (Climate TRACE), dimuat malas */
  K.pasang($("profil-isi")); pasangPakar($("profil-isi"));
  RAPOR = { p, C: cap }; if (!raporTerpasang) { raporTerpasang = true; pasangRapor($("profil-isi"), () => RAPOR); }
  K.bukaPeta(p);
  const pr = document.getElementById("proyek"); if (pr) pasangLokal(pr, () => pr.querySelectorAll("tbody tr"));
  sambung(p, d);
}

/* sambungan antarprofil (B43, B47, B54) */
async function sambung(p, d) {
  const el = (x) => document.getElementById("tp" + x), id = p.identitas || {};
  tanamAnalisis(el("Analisis"), [["potensi-terpakai", { provinsi: p.kode }], ["status-teknologi", { provinsi: p.kode }]]);
  pasangKelengkapan(el("Rapor"), [
    ["ibu_kota", id.ibu_kota], ["luas", id.luas_km2], ["penduduk", id.penduduk], ["pdrb", id.pdrb], ["kapasitas_listrik", p.listrik?.kapasitas_jenis_mw],
    ["rasio_elektrifikasi", p.rasio_elektrifikasi], ["rued", p.rued?.perda], ["potensi", PEL?.get(p.kode)],
  ].map(([k, v]) => ({ k, ada: v != null && v !== "" })), (k, label) => laporAngkaHtml({ entitas: "dataset", id: "wilayah.json", kolom: `${k}_${p.kode}`, nama: `${label}, ${p.nama}`, nilai: "-" }));
  const per = await muatData("proyek_peristiwa.json").catch(() => null), milik = new Set(p.proyek.map((x) => x.id));
  pasangWaktu(el("Waktu"), () => garisWaktu({ berita: d?.berita || [], agenda: d?.kalender || [], regulasi: p.perda.map((x) => (REG.has(x.id) ? x : { judul: x.judul, tahun: x.tahun, url: x.url })),
    tahap: (per?.baris || []).filter((x) => milik.has(x.proyek_id)).map((x) => ({ tgl: x.tanggal, judul: x.judul, url: x.sumber_url })) }));
}
