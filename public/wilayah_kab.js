/* /wilayah?kab=<kode 4 angka>: profil kabupaten/kota. Dibuka dari tabel radar kabupaten (radar_kab.js).
   Data: /data/kabkota/indeks.json (kode -> provinsi) lalu /data/kabkota/<prov>.json (kontrak di scripts/pipa, tidak diubah layar).
   Semua skor berlabel Hipotesis. proyek === null ditulis jujur: belum ada yang cocok lewat nama, bukan nol yang terverifikasi.
   Nilai warisan provinsi ditandai sebagai nilai provinsi, bukan angka kabupaten. */
import { esc, ikon, hantuHtml } from "/inti/umum.js";
import { t, ada, angka, tanggal } from "/i18n.js";
import { exHtml } from "/inti/komponen.js";
import { buktiHtml } from "/inti/bukti.js";
import { aksiHtml, hlHtml } from "/inti/aksi_ex.js";
import { muatData, tampilGalat, sumberLipat } from "/analisis.js";
import { tabel, L, muatTeks } from "/info_kerangka.js";
import { TEK, tingkatSkor } from "/radar_rumus.js";

if (!document.getElementById("kbCss")) document.head.append(Object.assign(document.createElement("link"), { id: "kbCss", rel: "stylesheet", href: "/wilayah_kab.css" }));

const num = (v, d = 0) => angka(v, { desimal: d });
const hrefKab = (kode) => "/wilayah?kab=" + encodeURIComponent(kode);
const hrefProv = (kode) => "/wilayah?prov=" + encodeURIComponent(kode);
const stripHtml = (kunci) => `<span class="jm-wp-kos" title="${esc(t(kunci))}" aria-label="${esc(t(kunci))}">-</span>`;
const hipHtml = () => buktiHtml("hipotesis", { cara: t("kb.hip.cara") });
const IK_TINGKAT = { t: "centang", s: "info", r: "peringatan" };
const skorHtml = (x) => { const k = tingkatSkor(x); return k ? `<span class="jm-pil kb-sk kb-sk-${esc(k)}" title="${esc(t("rd2.tingkat." + k))}">${ikon(IK_TINGKAT[k], 14)}<b>${esc(num(x, 1))}</b></span>` : stripHtml("rd2.tanpa_skor"); };
const tingkatHtml = (x) => { const k = tingkatSkor(x); return k ? `<span class="jm-pil kb-sk kb-sk-${esc(k)}">${ikon(IK_TINGKAT[k], 14)}${esc(t("rd2.tingkat." + k))}</span>` : ""; };
const seksiHtml = ({ id, ik, topik, judulHtml, sub = "", isi, aksi = "" }) => exHtml({ id, ikon: ik, topik, judulHtml, subHtml: esc(sub), aksiHtml: aksi, isiHtml: isi });
const selHtml = (ik, v, d, sat, label) => `<div class="jm-wp-sel kb-sel"><span class="jm-wp-ub-ik">${ikon(ik, 20)}</span><span class="jm-wp-sel-t"><span class="jm-wp-ub-n"><b>${nilaiHtml(v, d)}</b>${sat ? `<span>${esc(sat)}</span>` : ""}</span><span class="jm-wp-ub-l">${esc(label)}</span></span></div>`;
const nilaiHtml = (v, d = 0) => (typeof v === "number" && Number.isFinite(v) ? esc(num(v, d)) : stripHtml("kb.kos"));

function kepalaHtml(b) {
  const p = b.provinsi;
  return `<section class="jm-ex jm-wp-band" id="band">
    <div class="jm-wp-crumb"><a class="jm-wp-pilbtn" href="${esc(hrefProv(p.kode))}">${ikon("panah-kiri", 16)}<span>${esc(p.nama)}</span></a><span class="jm-wp-jejak"><a href="/wilayah">${esc(t("wp.band.wilayah"))}</a> <span aria-hidden="true">›</span> <a href="${esc(hrefProv(p.kode))}">${esc(p.nama)}</a> <span aria-hidden="true">›</span> <span>${esc(b.nama)}</span></span></div>
    <div class="jm-wp-isi"><div class="jm-wp-kiri"><span class="jm-wp-lb"><img class="jm-wl-lb" src="/img/provinsi/${esc(p.kode)}.png" width="88" height="88" alt="" decoding="async" data-galat="hapus"></span><div class="jm-wp-nama"><h1 class="jm-ex-j jm-wp-h1">${esc(b.nama)}</h1>
      <ul class="jm-wp-chips"><li class="jm-wp-chip">${ikon(b.jenis === "kota" ? "gedung" : "wilayah", 16)}<span>${esc(t(b.jenis === "kota" ? "rd2.jenis.kota" : "rd2.jenis.kab"))}</span></li><li class="jm-wp-chip">${ikon("peta", 16)}<a href="${esc(hrefProv(p.kode))}">${esc(t("kb.di_prov", { prov: p.nama }))}</a></li><li class="jm-wp-chip">${ikon("tag", 16)}<span>${esc(t("kb.kode", { kode: b.kode }))}</span></li></ul>
      <p class="kb-pita">${hipHtml()}<span>${esc(t("kb.pita"))}</span></p></div></div></div></section>`;
}

function radarHtml(b) {
  const r = b.radar || {}, skor = r.skor ?? null;
  const tekHtml = () => TEK.map((k) => { const v = r.skor_tek?.[k] ?? null; return `<li><span class="kb-tek-n">${esc(t("pj.tek." + k))}</span>${v === null ? `<span class="kb-tek-m">${stripHtml("rd2.tanpa_skor")}</span>` : `<meter class="kb-tek-m" min="0" max="100" value="${esc(v)}" aria-label="${esc(t("kb.skor_tek", { tek: t("pj.tek." + k), n: num(v, 1) }))}"></meter>`}${skorHtml(v)}</li>`; }).join("");
  const dasar = r.dasar === "provinsi+kabupaten" ? "pk" : "p";
  return seksiHtml({ id: "radar", ik: "kompas", topik: t("kb.radar.t"), judulHtml: skor === null ? esc(t("kb.radar.j0", { nama: b.nama })) : hlHtml("kb.radar.j", num(skor, 1), { nama: b.nama }), sub: t("kb.radar.s"), aksi: hipHtml(),
    isi: `<div class="kb-dua"><div><p class="kb-skor"><span>${esc(t("rd2.skor"))}</span><b>${nilaiHtml(skor, 1)}</b>${tingkatHtml(skor)}</p>
      <p class="kb-dasar"><span class="jm-pil ${dasar === "pk" ? "jm-pil-ok" : ""}">${ikon(dasar === "pk" ? "lokasi" : "peta", 14)}${esc(t("rd2.dasar." + dasar))}</span><span>${esc(L(b.catatan_bukti) || t("rd2.dasar." + dasar + ".i"))}</span></p>
      <p><a class="jm-tbl" href="/radar">${ikon("tabel", 16)}<span>${esc(t("kb.radar.semua"))}</span></a></p></div>
      <div><h3 class="kb-sub">${esc(t("kb.radar.tek"))}</h3><ul class="kb-tek">${tekHtml()}</ul></div></div>` });
}

function proyekHtml(b) {
  const p = b.proyek;
  const isi = p
    ? `<div class="jm-wp-strip">${selHtml("proyek", p.jumlah, 0, "", t("kb.pr.jumlah"))}${selHtml("petir", p.mw, 1, "MW", t("kb.pr.mw"))}${selHtml("kajian", p.amdal, 0, "", t("kb.pr.amdal"))}${selHtml("palu", p.perda, 0, "", t("kb.pr.perda"))}</div><p class="jm-bantu">${esc(t("kb.pr.cara"))}</p>`
    : `<div class="jm-kosong">${ikon("info", 32)}<p>${esc(t("kb.pr.kosong", { nama: b.nama }))}</p><a class="jm-tbl" href="${esc(hrefProv(b.provinsi.kode))}#proyek">${esc(t("kb.pr.kosong_aksi", { prov: b.provinsi.nama }))}</a></div>`;
  return seksiHtml({ id: "jejak", ik: "proyek", topik: t("kb.pr.t"), judulHtml: esc(t(p ? "kb.pr.j" : "kb.pr.j0", { nama: b.nama })), sub: t("kb.pr.s"), isi });
}

function warisanHtml(b) {
  const w = b.warisan_provinsi || {};
  return seksiHtml({ id: "warisan", ik: "peta", topik: t("kb.wr.t"), judulHtml: esc(t("kb.wr.j", { prov: b.provinsi.nama })), sub: t("kb.wr.s"),
    isi: `<div class="jm-wp-strip">${selHtml("tek-surya", w.pvout_kwh_per_kwp_tahun, 0, "kWh/kWp", t("kb.wr.pvout"))}${selHtml("kartu", w.bpp_rp_kwh, 0, "Rp/kWh", t("kb.wr.bpp"))}${selHtml("tingkat", w.faktor_lokasi, 2, "", t("kb.wr.faktor"))}${selHtml("colokan", w.desa_belum_terlayani_pln_persen, 1, "%", t("kb.wr.desa"))}</div>
      <p class="jm-bantu">${esc(t("kb.wr.c"))} <a href="${esc(hrefProv(b.provinsi.kode))}">${esc(t("kb.wr.taut", { prov: b.provinsi.nama }))}</a></p>` });
}

const ST_DESA = { hidup: "ok", rusak: "warn", mati: "bad" }, IK_DESA = { hidup: "centang", rusak: "peringatan", mati: "silang" };
const teksAtau = (kunci, mentah) => (ada(kunci) ? t(kunci) : String(mentah ?? "-"));
const sumberKasusHtml = (k) => (/^https?:\/\//.test(k.sumber_url || "") ? `<a href="${esc(k.sumber_url)}" target="_blank" rel="noopener noreferrer">${esc(k.sumber_penerbit || k.sumber_judul || t("rw.sumber"))}</a>` : `<span>${esc(k.sumber_penerbit || "")}</span>`);
function kasusHtml(k) {
  const masa = k.tahun_bangun ? (k.tahun_henti ? t("kb.de.masa", { a: k.tahun_bangun, b: k.tahun_henti }) : t("kb.de.sejak", { a: k.tahun_bangun })) : "";
  return `<li class="kb-kasus"><div class="kb-kasus-a"><a class="kb-kasus-n" href="/desa-energi#${esc(k.id)}">${esc(k.nama)}</a><span class="jm-pil jm-pil-${ST_DESA[k.status] || "warn"}">${ikon(IK_DESA[k.status] || "info", 14)}${esc(teksAtau("de2.st." + k.status, k.status))}</span></div>
    <p class="kb-kasus-m"><span>${esc(teksAtau("de2.jn." + k.jenis, k.jenis))}</span>${masa ? `<span>${esc(masa)}</span>` : ""}<span>${sumberKasusHtml(k)}${k.sumber_tanggal ? `, ${esc(tanggal(k.sumber_tanggal))}` : ""}</span></p></li>`;
}
function desaHtml(b) {
  const d = b.desa_energi || {}, kasus = d.kasus || [];
  const idm = typeof d.idm_maju_mandiri_provinsi_persen === "number" ? `<p class="kb-idm">${ikon("desa", 16)}<span>${esc(t("kb.de.idm", { n: num(d.idm_maju_mandiri_provinsi_persen, 1), prov: b.provinsi.nama, tahun: d.tahun_idm ?? "-" }))}</span></p>` : "";
  const daftar = kasus.length ? `<ul class="kb-kasus-l">${kasus.map((k) => kasusHtml(k)).join("")}</ul>` : `<div class="jm-kosong">${ikon("info", 32)}<p>${esc(t("kb.de.kosong", { nama: b.nama }))}</p><a class="jm-tbl" href="/desa-energi">${esc(t("kb.de.kosong_aksi"))}</a></div>`;
  return seksiHtml({ id: "desa", ik: "desa", topik: t("kb.de.t"), judulHtml: kasus.length ? hlHtml("kb.de.j", num(kasus.length), { nama: b.nama }) : esc(t("kb.de.j0", { nama: b.nama })), sub: t("kb.de.s"), isi: idm + daftar });
}

function tetanggaPasang(el, b, semua) {
  const lain = semua.filter((x) => x.kode !== b.kode);
  if (!lain.length) { el.innerHTML = `<p class="jm-bantu">${esc(t("kb.tg.kosong"))}</p>`; return; }
  tabel(el, { baris: lain, per: 10, urut: { k: "skor", arah: -1 }, label: t("kb.tg.t"), satuan: "kb.tg.u", kolom: [
    { k: "nama", label: t("rd2.c.kab"), v: (x) => x.nama, f: (x) => `<a class="kb-tg-n" href="${esc(hrefKab(x.kode))}">${esc(x.nama)}</a>` },
    { k: "jenis", label: t("rd2.jenis"), tengah: true, v: (x) => t(x.jenis === "kota" ? "rd2.jenis.kota" : "rd2.jenis.kab") },
    { k: "skor", label: t("rd2.c.skor"), num: true, v: (x) => x.radar?.skor ?? null, f: (x) => skorHtml(x.radar?.skor ?? null) },
    { k: "proyek", label: t("kb.pr.jumlah"), num: true, v: (x) => x.proyek?.jumlah ?? null, f: (x) => (x.proyek ? esc(num(x.proyek.jumlah)) : stripHtml("kb.pr.strip")) },
  ] });
}

export async function profilKabkota(kode, $) {
  const wadah = $("profil-isi");
  $("daftar").hidden = true; $("profil").hidden = false;
  wadah.innerHTML = hantuHtml(6);
  const tidakAda = () => { wadah.innerHTML = `<div class="jm-kosong">${ikon("info", 32)}<p>${esc(t("kb.tidak_ada"))}</p><a class="jm-tbl" href="/radar">${esc(t("kb.radar.semua"))}</a></div>`; };
  if (!/^\d{4}$/.test(kode)) return tidakAda();
  let P;
  try {
    const idx = await muatData("kabkota/indeks.json"), i = idx.kolom.indexOf("kode"), ip = idx.kolom.indexOf("prov");
    const r = idx.baris.find((x) => x[i] === kode);
    if (!r) return tidakAda();
    P = await muatData("kabkota/" + encodeURIComponent(r[ip]) + ".json");
    await muatTeks("katalog").catch(() => {}); // label kolom "No" milik tabel()
  } catch { return tampilGalat(wadah, () => profilKabkota(kode, $)); }
  const b = P.baris.find((x) => x.kode === kode);
  if (!b) return tidakAda();
  const gambar = () => {
    document.title = t("kb.title", { nama: b.nama });
    const sumber = sumberLipat((P.sumber || []).map((s) => ({ sumber: s.judul, url: s.url, tanggal: s.tanggal || P.dibangun_pada })));
    wadah.innerHTML = kepalaHtml(b) + radarHtml(b) + proyekHtml(b) + warisanHtml(b) + desaHtml(b)
      + seksiHtml({ id: "tetangga", ik: "wilayah", topik: t("kb.tg.t"), judulHtml: esc(t("kb.tg.j", { prov: b.provinsi.nama })), sub: t("kb.tg.s"), aksi: aksiHtml({ csv: true, png: false, pdf: false, bagi: false, sajian: false }) + sumber, isi: `<div id="kbTetangga"></div>` });
    tetanggaPasang($("kbTetangga"), b, P.baris);
    $("cara").innerHTML = `<p>${esc(P.metode || "")}</p><p>${esc(t("kb.cara"))}</p><p><a href="/metode#peta-wilayah">${esc(t("wl.cara_link"))}</a></p>`;
  };
  gambar();
  document.addEventListener("jm:bahasa", gambar);
}
