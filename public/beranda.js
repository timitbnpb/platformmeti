/* Beranda (E-11): kondisi nasional, yang berubah minggu ini, peluang proyek. Tamu hanya melihat angka agregat (E-02); berita, peluang, dan agenda diambil sesudah masuk.
   Data: angka_kunci.json (angka nasional), beranda.json dan beranda_rinci.json (scripts/pipa/beranda.mjs), beranda_peta.json (jalur peta). Tidak ada angka nasional tertanam di sini. */
import * as bhs from "/i18n.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { t, ada, angka, tanggal, namaBulan, bahasa } from "/i18n.js";
import { esc, ikon, nanti, hantuHtml, galatHtml } from "/inti/umum.js";
import { exHtml, lihatSemuaHtml, rentangTeks } from "/inti/komponen.js";
import { pasangBasi } from "/inti/umur.js";
import { pilStatus, ikonTek } from "/inti/ikon_tek.js";
import { rumahTek } from "/inti/rumah_tek.js";
import { muatAngka, angkaKunci } from "/inti/angka_kunci.js";
import { kodeHal, SEMUA } from "/inti/peta_situs.js";

const $ = (id) => document.getElementById(id);
const nama = (x) => (typeof x === "string" ? x : x?.[bahasa()] ?? x?.en ?? x?.id ?? "");
const ambil = (u) => fetch(u, { credentials: "same-origin" }).then((r) => { if (!r.ok) throw new Error(u + " " + r.status); return r.json(); });
const aman = (u) => (/^(https?:\/\/|\/(?!\/))/i.test(u || "") ? u : "");
const tautanHtml = (u) => `href="${esc(aman(u) || "/")}"${/^https?:/i.test(u || "") ? ' target="_blank" rel="noopener noreferrer"' : ""}`;
const fmt = (n) => angka(n, { desimal: Number.isInteger(n) ? 0 : n < 20 && Math.abs(n * 10 - Math.round(n * 10)) > 1e-6 ? 2 : 1 });
let B = null, P = null, SAYA = null, jenis = "semua", modePeta = "mw", bawah = null;

/* ---------- kondisi nasional ---------- */
const sumber = (a) => `<p class="bd-sbr">${a.sumber?.url ? `<a ${tautanHtml(a.sumber.url)}>${esc(a.sumber.pendek || a.sumber.nama)}</a>` : esc(a.sumber?.nama)}${String(a.sumber?.nama).includes(a.tahun) ? "" : ", " + esc(a.tahun)}</p>`;
function gambarBauran() {
  const a = angkaKunci("bauran_energi_primer"), g = angkaKunci("target_ken_2030"), el = $("bdBauran");
  if (!a) { el.hidden = true; return; }
  const lo = g?.nilai, hi = g?.nilai_maks ?? lo, maks = 30, X = (v) => (v / maks) * 600;
  const p = a.pembanding?.[0]; // angka tengah tahun berjalan, bukan angka tahunan
  el.innerHTML = `<p class="bd-b-l">${esc(t("bd.bauran.l"))}</p>
    <p class="bd-b-n"><b>${esc(fmt(a.nilai))}%</b>${g ? `<span>${esc(t(hi > lo ? "bd.bauran.target" : "bd.bauran.target1", { a: fmt(lo), b: fmt(hi), tahun: g.tahun }))}</span>` : ""}</p>
    <svg class="bd-b-svg" viewBox="0 0 600 62" role="img" aria-label="${esc(t("bd.bauran.aria", { n: fmt(a.nilai), a: fmt(lo ?? 0), b: fmt(hi ?? 0) }))}">
      ${[0, 10, 20, 30].map((v) => `<path class="bd-b-sb" d="M${X(v)} 6V38"/>`).join("")}<path class="bd-b-sb" d="M0 38H600"/><rect class="bd-b-isi" x="0" y="13" width="${X(a.nilai).toFixed(1)}" height="20"><title>${esc(a.tahun)}: ${esc(fmt(a.nilai))}%</title></rect>
      ${g ? `<rect class="bd-b-tgt" x="${X(lo).toFixed(1)}" y="13" width="${Math.max(3, X(hi) - X(lo)).toFixed(1)}" height="20"><title>${esc(t("bd.bauran.t", { tahun: g.tahun }))}</title></rect><text x="${((X(lo) + X(hi)) / 2).toFixed(1)}" y="56" text-anchor="middle">${esc(t("bd.bauran.t", { tahun: g.tahun }))}</text>` : ""}
      <text x="${X(a.nilai).toFixed(1)}" y="56" text-anchor="end">${esc(a.tahun)}</text></svg>
    ${sumber(a)}${p ? `<p class="bd-sbr bd-sbr-p">${esc(t("bd.banding", { nama: p.nama, n: fmt(p.nilai) + "%" }))}</p>` : ""}`;
}
/** Garis mini dari seri [{t, v}]; kosong bila kurang dari tiga titik. */
function mini(seri) {
  const v = (seri || []).map((x) => x.v).filter(Number.isFinite);
  if (v.length < 3) return "";
  const lo = Math.min(...v), hi = Math.max(...v), y = (x) => (30 - ((x - lo) / (hi - lo || 1)) * 26).toFixed(1), d = v.map((x, i) => `${i ? "L" : "M"}${((i / (v.length - 1)) * 100).toFixed(1)} ${y(x)}`).join("");
  return `<svg class="bd-sp" viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path class="bd-sp-i" d="${d}L100 34L0 34Z"/><path d="${d}"/></svg>`;
}
const UBIN = [["kapasitas_terbarukan", "tek-surya", "/insight"], ["pangsa_listrik_terbarukan", "tek-listrik", "/insight"], ["emisi_listrik", "karbon", "/karbon"], ["kapasitas_proyek_konstruksi", "pabrik", "/proyek?status=konstruksi"]];
function gambarAngka() {
  $("bdAngka").innerHTML = UBIN.map(([id, ik, ke]) => {
    const a = angkaKunci(id);
    if (!a) return "";
    const p = a.pembanding?.[0];
    return `<a class="bd-k" href="${ke}"><span class="bd-k-l">${ikon(ik, 18)}${esc(t("bd.k." + id))}${gembok()}</span><span class="bd-k-n"><b>${esc(fmt(a.nilai))}</b> ${esc(a.satuan === "%" ? "%" : ada("bd.u." + a.satuan) ? t("bd.u." + a.satuan) : a.satuan)}</span>
      <span class="bd-sbr">${esc(t("bd.asal." + id))}, ${esc(a.tahun)}</span>${p ? `<span class="bd-sbr bd-sbr-p">${esc(t(p.tahun && p.tahun !== a.tahun ? "bd.banding_th" : "bd.banding", { nama: p.nama, n: fmt(p.nilai) + (a.satuan === "%" ? "%" : " " + a.satuan), tahun: p.tahun }))}</span>` : ""}${id === "kapasitas_proyek_konstruksi" && B.tahap?.konstruksi ? `<span class="bd-sbr">${esc(t("bd.k.bangun", { n: angka(a.jumlah_proyek ?? B.tahap.konstruksi.n), b: angka(B.tahap.beroperasi?.n ?? 0) }))}</span>` : ""}${a.lewat_jadwal ? `<span class="bd-sbr">${esc(t("bd.k.lewat", { n: angka(a.lewat_jadwal) }))}</span>` : ""}${mini(a.seri)}</a>`;
  }).join("");
}
/* strip katalog (pengguna masuk): jumlah yang sama dengan halaman tujuannya, bertanggal potret */
function gambarStrip() {
  const el = $("bdStrip"), h = B.hitung;
  if (!B.katalog || !h) return;
  const s = [["bd.isi.proyek", h.proyek, "/proyek", "proyek"], ["beranda.k.organisasi", h.organisasi, "/direktori", "gedung"], ["beranda.k.regulasi", angkaKunci("regulasi_berlaku")?.nilai, "/regulasi", "regulasi"], ["bd.isi.dokumen", h.dokumen, "/pustaka", "buku"], ["ps.h.wilayah", B.provinsi.length, "/wilayah", "peta"]].filter((x) => x[1]);
  el.hidden = false;
  el.innerHTML = `<ul>${s.map(([k, n, u, ik]) => `<li><a href="${esc(u)}">${ikon(ik, 20)}<b>${esc(angka(n))}</b><span>${esc(t(k))}</span></a></li>`).join("")}</ul><p class="bd-sbr">${esc(rentangTeks(B.katalog.tanggal, ["proyek", "organisasi", "regulasi", "dokumen", "wilayah"]))}</p>`;
}
/** Titik peta dari deret [x, y, x, y, ...] yang sudah diproyeksikan pipa. */
function lingkarHtml(a, kelas, r) { let s = ""; for (let i = 0; i < a.length; i += 2) s += `<circle class="${esc(kelas)}" cx="${Number(a[i])}" cy="${Number(a[i + 1])}" r="${Number(r)}"/>`; return s; }
/* tamu: angka yang rinciannya di balik akun diberi gembok */
const gembok = () => (SAYA?.masuk ? "" : ikon("kunci", 14));
const ovHtml = (href, ik, judul, n, u, rows) => `<a class="bd-ov" href="${esc(href)}"><span class="bd-ov-h">${ikon(ik, 18)}${esc(judul)}</span><span class="bd-ov-n"><b>${esc(n)}</b> ${esc(u)}</span>${rows.map(([a, v]) => `<span class="bd-ov-r"><span>${esc(a)}</span><b>${esc(v)}</b></span>`).join("")}</a>`;
/** Mode titik peta: institusi dan proyek bertitik, dengan empat kartu cakupan. */
function petaTitik(el, sakelar) {
  const K = B.katalog, h = B.hitung, lab = (awal, k) => (ada(awal + k) ? t(awal + k) : k);
  el.innerHTML = exHtml({
    ikon: "peta", topik: t("bd.peta.ey"), judulHtml: esc(t("beranda.bt.peta")), subHtml: esc(t("beranda.bt.peta.d") + " " + t("bd.peta.pro", { o: angka(K.titik.n_org), ototal: angka(h.organisasi), n: angka(K.titik.n_proyek), total: angka(h.proyek) })),
    isiHtml: sakelar + `<svg class="bd-peta bd-peta-polos" viewBox="0 0 ${Number(P.w)} ${Number(P.h)}" role="group" aria-label="${esc(t("beranda.bt.peta"))}">${P.jalur.map(([k, d]) => { const x = B.provinsi.find((y) => String(y.kode) === k); return `<a href="/wilayah/${esc(k)}" aria-label="${esc(x?.nama ?? k)}"><path d="${esc(d)}"><title>${esc(x?.nama ?? k)}</title></path></a>`; }).join("")}${lingkarHtml(K.titik.proyek, "bd-t-p", 2.4)}${lingkarHtml(K.titik.org, "bd-t-o", 3.2)}</svg>
      <ul class="bd-leg">${[["o", "org"], ["p", "pro"]].map(([c, k]) => `<li><svg class="bd-peta" viewBox="0 0 14 14" aria-hidden="true"><circle class="bd-t-${esc(c)}" cx="7" cy="7" r="5"/></svg>${esc(t("beranda.bt.peta.l." + k))}</li>`).join("")}</ul>
      <div class="bd-ovs">${ovHtml("/rantai-global", "pabrik", t("beranda.bt.rantai"), angka(K.rantai.mwp / 1000, { desimal: 1 }), "GWp", [[t("beranda.ds.l.lokal"), angka(K.rantai.lokal) + " MWp"], [t("beranda.ds.l.ekspor"), angka(K.rantai.ekspor) + " MWp"]])}${ovHtml("/proyek", "jam", t("bd.peta.lewat"), angka(K.lewat.n), t("beranda.tek.n"), K.lewat.tek.map(([k, n]) => [lab("beranda.tek.", k), angka(n)]))}${ovHtml("/pustaka", "buku", t("beranda.bt.riset"), angka(K.dokumen.n), t("beranda.jn.dokumen"), K.dokumen.jenis.map(([k, n]) => [lab("beranda.bt.j.", k), angka(n)]))}${ovHtml("/metode", "metode", t("beranda.bt.cakupan"), angka(h.proyek + h.organisasi + h.regulasi), t("beranda.bt.cakupan.u"), [[t("bd.peta.c.pro"), angka(h.proyek - K.titik.n_proyek)], [t("beranda.bt.c.org"), angka(h.organisasi - K.titik.n_org)]])}</div>`,
    kakiHtml: `<p class="bd-sbr">${esc(rentangTeks(K.tanggal, ["proyek", "organisasi"]))}</p>` + lihatSemuaHtml("/peta", t("ps.h.peta")),
  });
}
function gambarPeta() {
  const el = $("bdPeta"), prov = B.provinsi.filter((x) => Number.isFinite(x.mw_terpasang)), per = new Map(B.provinsi.map((x) => [String(x.kode), x]));
  const batas = [50, 250, 750], kelas = (v) => (!Number.isFinite(v) ? 0 : 1 + batas.filter((b) => v >= b).length), teratas = prov.toSorted((a, b) => b.mw_terpasang - a.mw_terpasang).slice(0, 6);
  const isi = (x) => (Number.isFinite(x?.mw_terpasang) ? `${angka(x.mw_terpasang, { desimal: 0 })} MW` : t("bd.kosong"));
  const sakelar = B.katalog ? `<div class="bd-saring bd-saring-2" role="group" aria-label="${esc(t("bd.peta.ey"))}">${["mw", "titik"].map((m) => `<button type="button" data-peta="${esc(m)}" aria-pressed="${esc(m === modePeta)}">${esc(t("bd.peta.m." + m))}</button>`).join("")}</div>` : "";
  if (sakelar && modePeta === "titik") { petaTitik(el, sakelar); return; }
  el.innerHTML = exHtml({
    ikon: "peta", topik: t("bd.peta.ey"), judulHtml: esc(t("bd.peta.j")), subHtml: esc(t("bd.peta.s", { tahun: Math.max(...B.provinsi.map((x) => x.tahun_terpasang || 0)) }) + (angkaKunci("kapasitas_terbarukan") ? " " + t("bd.peta.beda", { jumlah: angka(prov.reduce((n, x) => n + x.mw_terpasang, 0), { desimal: 0 }), nasional: angka(angkaKunci("kapasitas_terbarukan").nilai) }) : "")),
    isiHtml: sakelar + `<svg class="bd-peta" viewBox="0 0 ${P.w} ${P.h}" role="group" aria-label="${esc(t("bd.peta.j"))}">${P.jalur.map(([k, d]) => { const x = per.get(k); return `<a href="/wilayah/${esc(k)}" aria-label="${esc(x?.nama ?? k)}: ${esc(isi(x))}"><path class="k${kelas(x?.mw_terpasang)}" d="${esc(d)}"><title>${esc(x?.nama ?? k)}: ${esc(isi(x))}</title></path></a>`; }).join("")}</svg>
      <ul class="bd-leg">${[1, 2, 3, 4, 0].map((k) => `<li><svg class="bd-peta" viewBox="0 0 14 14" aria-hidden="true"><path class="k${k}" d="M0 0h14v14H0z"/></svg>${esc(k === 0 ? t("bd.kosong") : k === 1 ? t("bd.leg.bawah", { n: angka(batas[0]) }) : k === 4 ? t("bd.leg.atas", { n: angka(batas[2]) }) : t("bd.leg.antara", { a: angka(batas[k - 2]), b: angka(batas[k - 1]) }))}</li>`).join("")}</ul>
      <ol class="bd-puncak">${teratas.map((x) => `<li><a href="/wilayah/${esc(x.kode)}"><span>${esc(x.nama)}</span><b>${esc(isi(x))}</b></a></li>`).join("")}</ol>`,
    kakiHtml: lihatSemuaHtml("/wilayah", t("bd.peta.semua")),
  });
}
const IK_TEK = { surya: "tek-surya", "panas-bumi": "tek-panas", bioenergi: "tek-bio", "biomassa-sampah": "sampah-energi", hidro: "hidro", bayu: "angin", penyimpanan: "baterai", nuklir: "nuklir" };
const TEK = [["hidro", "kapasitas_hidro"], ["bioenergi", "kapasitas_bioenergi"], ["panas-bumi", "kapasitas_panas_bumi"], ["surya", "kapasitas_surya"], ["bayu", "kapasitas_bayu"]];
function gambarTek() {
  const b = TEK.map(([k, id]) => [k, angkaKunci(id)]).filter(([, a]) => a).sort((x, y) => y[1].nilai - x[1].nilai);
  if (!b.length) return;
  const a0 = b[0][1], kali = (a) => { const q = a.seri || [], dari = q.find((x) => x.t === a.tahun - 5) ?? q[0]; const x = dari?.v ? Math.round(a.nilai / dari.v * 10) / 10 : 0; return x === 1 ? t("bd.tek.tetap", { dari: dari.t }) : x ? t("bd.tek.x", { x: angka(x, { desimal: 1 }), dari: dari.t }) : ""; };
  $("bdTek").innerHTML = exHtml({
    ikon: "tek-surya", topik: t("bd.tek.ey"), judulHtml: esc(t("bd.tek.j")), subHtml: esc(t("bd.tek.s", { tahun: a0.tahun })),
    isiHtml: palang(b.map(([k, a]) => ({ href: rumahTek(k), kepala: `${ikon(IK_TEK[k], 20)}${esc(t("beranda.tek." + k))}${gembok()}`, v: a.nilai, ket: kali(a) }))),
    kakiHtml: sumber(a0),
  });
}
/** Daftar berpalang yang memenuhi tinggi kartu: [{href, kepala (HTML), v (MW), ket}]. */
function palang(baris) {
  const maks = Math.max(1, ...baris.map((x) => x.v || 0));
  return `<ul class="bd-pl">${baris.map((x) => `<li><a href="${esc(x.href)}"><span class="bd-pl-k">${x.kepala}</span><b>${esc(angka(x.v, { desimal: 0 }))} MW</b><svg viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true" focusable="false"><rect class="bd-pl-i" width="${((x.v / maks) * 100).toFixed(1)}" height="6"/></svg><small>${esc(x.ket)}</small></a></li>`).join("")}</ul>`;
}

/* ---------- yang berubah minggu ini ---------- */
const IK_J = { berita: "berita", regulasi: "regulasi", proyek: "proyek", peristiwa: "kalender" };
function gambarMinggu() {
  const el = $("bdBaru"), semua = B.minggu || [], ada1 = ["semua", ...Object.keys(IK_J).filter((k) => semua.some((x) => x.jenis === k))], pilih = semua.filter((x) => jenis === "semua" || x.jenis === jenis).slice(0, 7);
  el.innerHTML = exHtml({
    ikon: "lonceng", topik: t("bd.baru.ey"), judulHtml: esc(t("bd.baru.j")), subHtml: esc(t("bd.baru.s", { tanggal: tanggal(B.dibangun_pada) })),
    isiHtml: `<div class="bd-saring" role="group" aria-label="${esc(t("bd.baru.j"))}">${ada1.map((k) => `<button type="button" data-j="${k}" aria-pressed="${k === jenis}">${esc(t("bd.j." + k))}</button>`).join("")}</div>
      <ul class="bd-d">${pilih.map((x) => `<li><a class="bd-b" ${tautanHtml(x.tautan)}><span class="bd-ik bd-ik-${esc(x.jenis)}">${x.foto && SAYA?.masuk ? `<img src="/api/foto-berita/${encodeURIComponent(x.foto.split("/").pop().replace(".webp", ""))}" alt="" width="40" height="40" loading="lazy">` : ikon(IK_J[x.jenis] || "berita", 20)}</span>
        <span><strong>${esc(nama(x.judul))}</strong><small>${esc([t("bd.j." + x.jenis), x.tanggal && tanggal(x.tanggal), x.sumber].filter(Boolean).join(", "))}</small></span></a></li>`).join("")}</ul>`,
    kakiHtml: lihatSemuaHtml("/baru", t("bd.baru.semua")),
  });
}
const ISI = [["proyek", "/proyek", "proyek"], ["organisasi", "/direktori", "gedung"], ["orang", "/direktori?tampil=tokoh", "orang"], ["regulasi", "/regulasi", "regulasi"], ["dokumen", "/pustaka", "buku"], ["dataset", "/data", "daftar"]];
function gambarIsi() {
  $("bdAgenda").innerHTML = exHtml({
    ikon: "daftar", topik: t("bd.isi.ey"), judulHtml: esc(t("bd.isi.j")),
    isiHtml: `<ul class="bd-d bd-penuh">${ISI.filter(([k]) => B.hitung?.[k]).map(([k, u, ik]) => `<li><a class="bd-b" href="${u}"><span class="bd-ik">${ikon(ik, 20)}</span><span><strong>${esc(t("bd.isi." + k))}</strong></span><span class="bd-mw">${esc(angka(B.hitung[k]))}</span></a></li>`).join("")}</ul>`,
  });
}
function gambarAgenda() {
  /* agenda hanya bila ada acara dalam 90 hari; selain itu kolom ini berisi ringkasan isi platform */
  const hari = (n) => new Date(Date.now() + 7 * 36e5 + n * 864e5).toISOString().slice(0, 10), kini = hari(0), batas = hari(90), a = (B.agenda || []).filter((x) => (x.tanggal_selesai || x.tanggal) >= kini && x.tanggal <= batas);
  if (!a.length) { if (B.katalog) $("bdAgenda").hidden = true; else gambarIsi(); return; }
  $("bdAgenda").innerHTML = exHtml({
    ikon: "kalender", topik: t("bd.agenda.ey"), judulHtml: esc(t("bd.agenda.j")),
    isiHtml: `<ul class="bd-ag">${a.map((x) => { const h = +x.tanggal.slice(8, 10), b = namaBulan(x.tanggal); return `<li><a class="bd-b" ${tautanHtml(x.tautan || "/kalender")}><time class="bd-tgl" datetime="${esc(x.tanggal)}"><b>${esc(h)}</b>${esc(b)}</time><span><strong>${esc(nama(x.judul))}</strong><small>${esc([tanggal(x.tanggal), x.tempat || x.provinsi].filter(Boolean).join(", "))}</small></span></a></li>`; }).join("")}</ul>`,
    kakiHtml: lihatSemuaHtml("/kalender", t("bd.agenda.semua")),
  });
}

/* proyek terbaru di katalog, di samping perubahan terbaru; tiap baris membuka profil proyeknya */
const barisProyek = (x) => `<li><a href="/p/${encodeURIComponent(x.id)}"><span class="bd-pb-u jm-tek-${esc(x.tek)}">` + ikonTek(x.tek) + `${Number.isFinite(x.mw) ? `<b>${esc(fmt(x.mw))}</b><small>MW</small>` : ""}</span><span class="bd-pb-t"><strong>${esc(x.nama)}</strong><span>` + pilStatus(x.status) + `<small>${esc([ada("beranda.tek." + x.tek) && t("beranda.tek." + x.tek), x.prov].filter(Boolean).join(", "))}</small></span></span></a></li>`;
const proyekBaruHtml = (p) => p.map(barisProyek).join("");
function gambarKatalog() {
  const p = B.katalog?.proyek_baru || [], el = $("bdKatalog");
  if (!p.length) { el.hidden = true; return; }
  el.innerHTML = exHtml({
    ikon: "proyek", topik: t("beranda.proyek.ey"), judulHtml: esc(t("beranda.proyek")), subHtml: esc(t("beranda.proyek.sub")),
    isiHtml: `<ul class="bd-pb">${proyekBaruHtml(p)}</ul>`,
    kakiHtml: `<p class="bd-sbr">${esc(t("beranda.ds.diperbarui", { tanggal: tanggal(p[0].tanggal) }))}</p>` + lihatSemuaHtml("/proyek", t("beranda.lihat.proyek")),
  });
}

/* ---------- peluang proyek ---------- */
function gambarPeluang() {
  const p = (B.peluang || []).slice(0, 7), el = $("bdPeluang");
  if (!p.length) { el.hidden = true; } else el.innerHTML = exHtml({
    ikon: "lelang", topik: t("bd.pel.ey"), judulHtml: esc(t("bd.pel.j")), subHtml: esc(t("bd.pel.s")),
    isiHtml: `<ul class="bd-d">${p.map((x) => `<li><a class="bd-b" ${tautanHtml(x.tautan)}><span class="bd-ik">${ikon(IK_TEK[x.teknologi] || "tek-listrik", 20)}</span><span><strong>${esc(nama(x.nama))}</strong><small>${esc([x.teknologi && ada("beranda.tek." + x.teknologi) && t("beranda.tek." + x.teknologi), x.provinsi, x.tahap && (ada("bd.tahap." + x.tahap) ? t("bd.tahap." + x.tahap) : nama(x.tahap))].filter(Boolean).join(", "))}</small></span>${Number.isFinite(x.mw) ? `<span class="bd-mw">${esc(fmt(x.mw))} <small>MW</small></span>` : ""}</a></li>`).join("")}</ul>`,
    kakiHtml: lihatSemuaHtml("/lelang", t("bd.pel.semua")),
  });
  const s = ["rencana", "izin", "pendanaan", "konstruksi", "beroperasi", "ditunda", "dibatalkan", "tidak-diketahui"].map((k) => [k, B.tahap?.[k]]).filter(([, v]) => v?.n);
  if (!s.length) { $("bdTahap").hidden = true; return; }
  const n = s.reduce((u, [, v]) => u + v.n, 0), tunda = B.tahap.ditunda?.n || 0, batal = B.tahap.dibatalkan?.n || 0; // "aktif" sama dengan angka proyek di puncak halaman
  $("bdTahap").innerHTML = exHtml({
    ikon: "proyek", topik: t("bd.thp.ey"), judulHtml: esc(t("bd.thp.j", { n: angka(n) })), subHtml: esc(t("bd.thp.s", { aktif: angka(n - tunda - batal), tunda: angka(tunda), batal: angka(batal) })),
    isiHtml: palang(s.map(([k, v]) => ({ href: "/proyek?status=" + k, kepala: pilStatus(k) + gembok(), v: v.mw, ket: t("bd.thp.n", { n: angka(v.n) }) }))),
    kakiHtml: lihatSemuaHtml("/proyek", t("bd.thp.semua")),
  });
}

/* ---------- pilihan redaksi METI (diatur di /admin, tab beranda); tidak ada pilihan = kartu tidak tampil ---------- */
const SUMBER_PILIH = { berita: ["berita", "berita", (r) => [r.judul, r.url, [r.media, r.terbit && tanggal(r.terbit)]]], proyek: ["proyek", "proyek", (r) => [r.nama, "/p/" + r.id, [r.kapasitas?.mw && angka(r.kapasitas.mw) + " MW"]]],
  organisasi: ["organisasi?ringkas", "gedung", (r) => [r.nama, "/o/" + r.id, []]], agenda: ["kalender", "kalender", (r) => [r.judul, r.slug ? "/event/" + r.slug : "/kalender", [r.tanggal && tanggal(r.tanggal)]]] };
async function gambarPilihan() {
  const { kontenBeranda, daftarKonten } = await import("/inti/konten_beranda.js"), k = await kontenBeranda();
  const pilih = [...daftarKonten(k, "sorotan").filter((x) => x?.id).map((x) => [x.jenis, String(x.id)]), ...daftarKonten(k, "berita_pilihan").map((x) => ["berita", String(x)]), ...daftarKonten(k, "agenda").map((x) => ["agenda", String(x)])].filter(([j]) => SUMBER_PILIH[j]);
  if (!pilih.length) return;
  const data = Object.fromEntries(await Promise.all([...new Set(pilih.map(([j]) => j))].map(async (j) => [j, new Map((await ambil(`/data/${SUMBER_PILIH[j][0].replace(/(\?|$)/, ".json$1")}`)).baris.map((r) => [String(r.id), r]))])));
  const isi = pilih.flatMap(([j, id]) => { const r = data[j].get(id); return r ? [[j, SUMBER_PILIH[j][2](r)]] : []; });
  if (isi.length) $("bdPilihan").innerHTML = exHtml({ ikon: "bintang", topik: t("bd.pil.ey"), judulHtml: esc(t("bd.pil.j")),
    isiHtml: `<ul class="bd-d bd-d3">${isi.map(([j, [jd, u, ket]]) => `<li><a class="bd-b" ${tautanHtml(u)}><span class="bd-ik">${ikon(SUMBER_PILIH[j][1], 20)}</span><span><strong>${esc(nama(jd))}</strong><small>${esc(ket.filter(Boolean).join(", "))}</small></span></a></li>`).join("")}</ul>` });
}

/* ---------- jelajah menurut kebutuhan (E-01) ---------- */
const JALUR = { investor: ["/proyek", "/lelang", "/investasi", "/analisis-lima", "/cek-lokasi"], pemda: ["/wilayah", "/indeks", "/regulasi", "/akses-energi", "/desa-energi"], anggota: ["/direktori", "/ruang-analisis", "/tanya", "/pustaka", "/kalender"] };
function gambarJelajah() {
  const peta = new Map(SEMUA.map((x) => [x.jalur, x]));
  $("bdJelajah").innerHTML = `<h2>${esc(t("bd.jl.j"))}</h2><div class="bd-j">${Object.entries(JALUR).map(([k, v]) => `<section><h3>${esc(t("bd.jl." + k))}</h3><ul>${v.filter((j) => peta.has(j)).map((j) => `<li><a href="${esc(j)}">${ikon(peta.get(j).ikon, 20)}<span>${esc(t("ps.h." + kodeHal(j)))}</span></a></li>`).join("")}</ul></section>`).join("")}</div>`;
}
const pintuMasuk = () => `<div class="bd-masuk"><a href="/masuk">${esc(t("jm.masuk"))}</a><a href="/daftar">${esc(t("bd.daftar"))}</a></div>`;
function gambarTamu() {
  $("bdCari").innerHTML = SAYA?.masuk ? `<button type="button" id="bdCariTbl">${ikon("cari", 20)}<span>${esc(t("bd.cari"))}</span></button>` : pintuMasuk();
  $("bdCariTbl")?.addEventListener("click", () => $("kepalaCari")?.click());
  if (!SAYA?.masuk) $("bdGabung").innerHTML = `<section class="bd-gabung"><div><h2>${esc(t("bd.gb.j"))}</h2><p>${[1, 2, 3].map((n) => esc(t("masuk.isi." + n))).join("<br>")}</p></div>${pintuMasuk()}</section>`;
}

/* satu baris di puncak: pekerjaan yang menunggu, rinciannya di /saya. Gagal = diam. */
let menunggu = 0;
function gambarMenunggu() {
  $("berandaPeran").hidden = !menunggu;
  $("berandaPeran").innerHTML = menunggu ? `<a class="jm-tbl" href="/saya">${ikon("jam", 18)}<span>${esc(t("bd.menunggu", { n: angka(menunggu) }))}</span>${ikon("panah-kanan", 16)}</a>` : "";
}
function gambar() {
  gambarTamu(); gambarBauran(); gambarAngka(); gambarStrip(); gambarTek(); gambarPeta();
  $("bdJelajah").hidden = !SAYA?.masuk; // tamu: semua tautan jelajah berujung di /masuk
  if (SAYA?.masuk) { gambarJelajah(); gambarMenunggu(); }
  if (!B.minggu) {   // tamu: potretnya tidak memuat baris rinci, jadi isi platform mengisi tempat peluang di samping tahap proyek
    $("bdMinggu").hidden = true; $("bdPeluang").hidden = true; $("bdProyek").append($("bdAgenda"));
    $("bdLead").dataset.i18n = "bd.lead_tamu"; $("bdLead").textContent = t("bd.lead_tamu");
  }
  pasangBasi($("bdAngka"), B.dibangun_pada, (n) => t("umur.basi", { tanggal: tanggal(B.dibangun_pada), n: angka(n) }));
  nanti(() => { if (B.minggu) { gambarMinggu(); gambarKatalog(); } gambarAgenda(); gambarPeluang(); bawah?.gambarBawah($("bdBawah"), B, P); });
}
async function main() {
  const data = Promise.all([muatAngka(), ambil("/data/beranda.json"), ambil("/data/beranda_peta.json")]);
  data.catch(() => {});
  SAYA = await mulaiHalaman();
  $("bdPeta").innerHTML = `<div class="bd-hantu">${hantuHtml(5)}</div>`;
  const mulai = async () => {
    try { [, B, P] = await data; if (SAYA?.masuk) B = { ...B, ...await ambil("/data/beranda_rinci.json").catch(() => ({})), dibangun_pada: B.dibangun_pada }; } catch (e) { $("bdPeta").innerHTML = galatHtml("jaringan"); $("bdPeta").addEventListener("click", (x) => x.target.closest("[data-aksi=ulang]") && location.reload()); gambarTamu(); return; }
    gambar();
  };
  await mulai();
  $("bdBaru").addEventListener("click", (e) => { const b = e.target.closest("[data-j]"); if (!b || b.dataset.j === jenis) return; jenis = b.dataset.j; nanti(() => { gambarMinggu(); $("bdBaru").querySelector(`[data-j="${CSS.escape(jenis)}"]`)?.focus(); }); });
  // sakelar peta: tombol berganti seketika, peta digambar ulang sesudah satu bingkai
  $("bdPeta").addEventListener("click", (e) => { const b = e.target.closest("[data-peta]"); if (!b || b.dataset.peta === modePeta) return; modePeta = b.dataset.peta; for (const x of b.parentElement.children) x.setAttribute("aria-pressed", String(x === b)); nanti(() => { gambarPeta(); $("bdPeta").querySelector(`[data-peta="${modePeta}"]`)?.focus(); }); });
  document.addEventListener("jm:bahasa", () => B && nanti(gambar));
  if (SAYA?.masuk) {
    gambarPilihan().catch(() => {});
    // kartu di dasar halaman: modul, gaya, dan datanya baru diminta saat kaki halaman mendekat (anggaran permintaan)
    new IntersectionObserver((es, io) => {
      if (!es.some((e) => e.isIntersecting)) return;
      io.disconnect();
      const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "/inti/tahukah.css"; document.head.append(l);
      import("/inti/tahukah.js").then((m) => m.pasangTahukah($("tahukah"), bhs)).catch(() => {});
      import("/inti/produk_meti.js").then((m) => m.pasangProdukTerkait("produkBeranda", { halaman: "beranda" }, { maks: 3 })).catch(() => {});
    }, { rootMargin: "400px" }).observe($("kaki"));
    // pelaku, pintu halaman, dan cakupan data: tempatnya dipesan di CSS, isinya baru diminta saat mendekati layar
    if (B?.katalog) { const w = $("bdBawah"); w.hidden = false; new IntersectionObserver((es, io) => {
      if (!es.some((e) => e.isIntersecting)) return;
      io.disconnect();
      const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "/beranda_bawah.css"; document.head.append(l);
      import("/beranda_bawah.js").then((m) => { bawah = m; m.gambarBawah(w, B, P); }).catch(() => { w.hidden = true; });
    }, { rootMargin: "600px" }).observe(w); }
    import("/inti/beranda_peran.js").then(async (m) => { menunggu = (await m.ringkasMenunggu(SAYA)).jumlah; nanti(gambarMenunggu); }).catch(() => {});
    import("/inti/tur.js").then((m) => m.pasangTur()).catch(() => {});
  }
}
main();
