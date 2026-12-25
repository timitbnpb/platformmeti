/* /pustaka: kisi kartu bersampul + modal detail (Overview, Insight, Berkas) + unduh bertanggung jawab.
   Data: /data/pustaka.json + /data/pustaka_ulasan.json (statis) digabung dengan GET /api/pustaka (angka unduhan agregat, daftar berkas, data akun).
   INP: nilai filter dan tombol berubah seketika; render kisi menyusul lewat nanti(), dan kartu dirender per 18 (muat lagi). */
import { mulaiHalaman } from "/inti/kepala.js";
import { khUbin } from "/inti/kh.js";
import { t, ada, angka, tanggal, tanggalSah, bahasa } from "/i18n.js";
import { esc, api, nanti, debounce, kosongHtml, galatHtml, ikon, pesanHtml } from "/inti/umum.js";
import { cariHtml, pilihHtml, hapusHtml, hitungHtml, terkaitHtml, exHtml } from "/inti/komponen.js";
import { kabar, aksiHtml, hlHtml } from "/inti/aksi_ex.js";
import { logoUrl, PROV } from "/penerbit.js";
import { logoOrgSatu } from "/inti/logo_org.js";
import { IKON_TEK } from "/inti/ikon_tek.js";
import { bagikanHtml } from "/inti/komponen.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";
import { tautOrg } from "/inti/tautan.js";
import { pasangResmi } from "/pustaka_resmi.js";
import { perTahun, perKepakaran, puncakTahun } from "/asean_banding_hitung.js";

const PER = 10; // 2 baris x 5 kartu
const TUJUAN = ["riset", "kebijakan", "bisnis", "media", "lainnya"];
const IKON_JENIS = { kajian: "kajian", regulasi: "palu", laporan: "grafik", panduan: "kompas", "paparan-konferensi": "presentasi" };
const S = { q: "", jenis: "", topik: "", tahun: "", penerbit: "", urut: "pilihan", id: "", hal: 1 };
const KUNCI = ["q", "jenis", "topik", "tahun", "penerbit", "urut", "id", "hal"];
let D = null, SAYA = null, DAFTAR = [];

const L = (x) => (x && typeof x === "object" ? x[bahasa()] ?? x.id : String(x ?? "")); // laporan lembaga bertiga bahasa, dokumen lama satu bahasa
const KEL = { pemerintah: "pusat", "lembaga-internasional": "dunia", "think-tank": "riset", kampus: "riset", asosiasi: "asosiasi", konsultan: "konsultan", bank: "konsultan", perusahaan: "lain" };
const LEMBAGA = new Map(); // penerbit -> kelompok lembaga (dari laporan)
const norm = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const tahunDari = (d) => (String(d.tanggal || "").match(/^\d{4}/) || [""])[0];
const labelJenis = (j) => (ada("pu.jenis." + j) ? t("pu.jenis." + j) : j);
const labelTopik = (k) => t("pu.topik." + k);

/* ---- penerbit: nama ringkas, logo, kelompok ---- */
const kodeProv = (n) => { const m = /^Pemerintah Provinsi (.+)$/i.exec(n); return m && PROV[m[1].toLowerCase()] ? PROV[m[1].toLowerCase()] : null; };
/* logo penerbit: peta nama baku -> berkas lokal; selain itu resolver bersama (logo_org, provinsi, kab/kota); tanpa logo = monogram berwarna */
const PEN_LOGO = [[/\(METI\)|^Masyarakat Energi Terbarukan/i, "/img/logo/meti.png"], [/^Direktorat Jenderal EBTKE/i, "/img/logo/ebtke.png"], [/^Kementerian (ESDM|Energi dan Sumber Daya Mineral)/i, "/img/logo/esdm.png"],
  [/\bPLN\b/i, "/img/logo/pln.png"], [/^BRIN/i, "/img/logo/brin.png"], [/^Kementerian Keuangan$/i, "/img/logo/kemenkeu.png"], [/CELIOS/i, "/img/logo/org/l_488614e2c7.png"], [/Purnomo Yusgiantoro/i, "/img/logo/org/l_cac38cb0a4.png"],
  [/Surya Energi Indotama/i, "/img/logo/org/p_a6ae037cc5.png"], [/Badan Koordinasi Penanaman Modal/i, "/img/logo/bkpm.png"], [/Lingkungan Hidup dan Kehutanan/i, "/img/logo/kemenhut.png"], [/Bappenas|Perencanaan Pembangunan Nasional/i, "/img/logo/bappenas.webp"]];
const logoPen = (n) => { const m = PEN_LOGO.find(([re]) => re.test(String(n))); const u = m ? m[1] : (logoOrgSatu(null, n) || logoUrl(n)); return u.endsWith("gedung.svg") ? "" : u; };
const ikonPen = (n) => (kodeProv(n) ? "prov:" + kodeProv(n) : logoPen(n) ? "img:" + logoPen(n) : "direktori");
const inisialPen = (n) => { const s = ringkasPen(n).replace(/\([^)]*\)/g, " "), k = s.split(/\s+/).filter((w) => /^[A-Za-z]/.test(w)); return (k.length > 1 && s.length > 8 ? k.slice(0, 2).map((w) => w[0]).join("") : (k[0] || "?").slice(0, 3)).toUpperCase(); };
const warnaPen = (n) => [...String(n)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 6, 0);
function ringkasPen(n) {
  const s = String(n || ""), kur = /\(([A-Za-z][A-Za-z0-9 &.-]{1,14})\)\s*$/.exec(s);
  if (kur && !/persero/i.test(kur[1])) return kur[1];
  const r = [[/^Pemerintah Provinsi Daerah Khusus Ibukota Jakarta$/i, "Pemprov DKI Jakarta"], [/^Pemerintah Provinsi Daerah Istimewa Yogyakarta$/i, "Pemprov DIY"], [/^Pemerintah Provinsi (.+)$/i, "Pemprov $1"],
    [/^Pemerintah Kabupaten (.+)$/i, "Pemkab $1"], [/^Pemerintah Kota (.+)$/i, "Pemkot $1"], [/^Direktorat Jenderal EBTKE/i, "Ditjen EBTKE"], [/^Kementerian ESDM dan PT PLN/i, "ESDM, PLN"], [/^Kementerian Energi dan Sumber Daya Mineral$/i, "Kementerian ESDM"], [/^PT PLN \(Persero\)/i, "PLN"], [/^CELIOS/i, "CELIOS"], [/^Institut Teknologi PLN/i, "Institut Teknologi PLN"], [/^Puslitbang.*Diponegoro/i, "Puslitbang PLN, Undip"],
    [/^Kementerian Perindustrian$/i, "Kemenperin"], [/^Kementerian Perhubungan$/i, "Kemenhub"], [/^Kementerian Keuangan$/i, "Kemenkeu"], [/^Kementerian Pekerjaan Umum.*$/i, "Kementerian PU"], [/^Kementerian PPN\/Bappenas.*$|^.*Perencanaan Pembangunan Nasional.*$/i, "Bappenas"],
    [/^Badan Pengawas Tenaga Nuklir$/i, "Bapeten"], [/^Badan Meteorologi.*$/i, "BMKG"], [/^Badan Informasi Geospasial$/i, "BIG"], [/^Sekretariat Jenderal DPD RI$/i, "Setjen DPD RI"], [/^PT /i, ""]].find(([re]) => re.test(s));
  return r ? s.replace(r[0], r[1]) : s;
}
function grupPen(n) {
  const s = String(n || "");
  if (LEMBAGA.has(s)) return LEMBAGA.get(s);
  if (/^Pemerintah (Provinsi|Kabupaten|Kota)\b/i.test(s)) return "daerah";
  if (/^(Kementerian|Badan |Direktorat|Pemerintah Pusat)/i.test(s)) return "pusat";
  if (/universitas|institut|centre|center|research|riset|foundation|yayasan|\(METI\)|IESR|CELIOS|publishing|puslitbang/i.test(s) && !/^PT\b/.test(s)) return "riset";
  if (/\bPLN\b|pertamina|persero|\bBUMN\b/i.test(s)) return "bumn";
  if (/^(Pemerintah Pusat|Presiden|Kementerian|Badan |Sekretariat|Dewan|Otoritas|Naskah RUU)|DPR|DPD|BRIN/i.test(s)) return "pusat";
  return "lain";
}
const GRUP_URUT = ["pusat", "daerah", "bumn", "riset", "dunia", "asosiasi", "konsultan", "lain"];
const ikonTopik = (k) => (IKON_TEK[k] ? "tek:" + k : "topik");
const pilTopik = (k) => `<span class="jm-pil pu-topik pu-t-${esc(k)}" title="${esc(labelTopik(k))}">${IKON_TEK[k] || ikon("topik", 14)}<span>${esc(labelTopik(k))}</span></span>`;
const pilUg = (d) => (d._ug ? `<span class="jm-pil pu-ug">${ikon("lencana", 14)}<span>${esc(t("pu.ug.lencana"))}</span></span>` : "");
const pilJenis = (d, k = "") => `<span class="jm-pil pu-jenis pu-j-${esc(d.jenis)} ${k}">${ikon(IKON_JENIS[d.jenis] || "buku", 14)}<span>${esc(labelJenis(d.jenis))}</span></span>`;
const logoImg = (n, ukuran, kelas = "") => (logoPen(n)
  ? `<img class="jm-pen-lg pu-lb ${kelas}" src="${esc(logoPen(n))}" width="${ukuran}" height="${ukuran}" alt="" loading="lazy" decoding="async">`
  : `<span class="pu-lb pu-mono pu-w${warnaPen(n)} pu-u${ukuran} ${kelas}" aria-hidden="true">${esc(inisialPen(n))}</span>`);

/* tanggal terbit: lengkap bila ada hari, bulan-tahun bila ada bulan, selain itu tahun */
function tglTerbit(d) {
  const s = String(d.tanggal || "");
  if (tanggalSah(s)) return tanggal(s);
  if (/^\d{4}-\d{2}$/.test(s)) return tanggal(s + "-01").split(" ").slice(1).join(" ");
  return tahunDari(d) || "-";
}
const ukuranTeks = (b) => (!b ? "" : b < 1048576 ? t("pu.kb", { n: angka(Math.max(1, Math.round(b / 1024))) }) : t("pu.mb", { n: angka(b / 1048576, { desimal: 1 }) }));

/* ------------------------------------------------ data ------------------------------------------------ */
async function statis(jalur) {
  const r = await fetch(jalur, { credentials: "same-origin" });
  if (!r.ok) throw new Error(jalur);
  return r.json();
}
/* dokumen unggahan admin (GET /api/pustaka-unggah): masuk ke daftar yang sama; galat API = diam. Unduh langsung lewat /api/pustaka-unggah/:ref/unduh. */
const urlUnduhUg = (d) => "/api/pustaka-unggah/" + encodeURIComponent(d._ug) + "/unduh";
async function unggahan() {
  let l;
  try { const d = await api("/api/pustaka-unggah"); l = Array.isArray(d) ? d : (d && d.baris) || []; } catch { return []; }
  return l.filter((x) => x && x.ref && x.judul).map((x) => {
    const tgl = String(x.tanggal_terbit || x.dibuat || "").slice(0, 10), d = {
      id: "ug-" + x.ref, _ug: String(x.ref), judul: x.judul, penerbit: x.penerbit || "", ringkasan: x.ringkasan || "", jenis: x.jenis || "lainnya", tanggal: tgl,
      bahasa: x.bahasa === "en" ? "en" : "id", kepakaran: [], u: {}, n: 0, bisa: true, tahun: tahunDari({ tanggal: tgl }), diperbarui: String(x.dibuat || tgl).slice(0, 10),
      berkas: [{ id: "utama", nama: x.nama_berkas || x.judul, format: String(x.tipe || x.nama_berkas || "").split(/[./]/).pop().toLowerCase(), ukuran: x.ukuran || 0 }], ukuran: x.ukuran || 0 };
    d.cari = norm([d.judul, d.penerbit, d.ringkasan, labelJenis(d.jenis), t("pu.ug.lencana")].join(" "));
    return d;
  });
}
async function muat() {
  const [dasar, ulasan, laporan, peta, ug] = await Promise.all([statis("/data/pustaka.json"), statis("/data/pustaka_ulasan.json").catch(() => ({ dokumen: [], ulasan: {} })), statis("/data/pustaka_laporan.json").catch(() => ({ dokumen: [] })), api("/api/pustaka"), unggahan()]);
  SAYA = peta.saya;
  const api_ = new Map(peta.dokumen.map((d) => [d.id, d]));
  for (const d of laporan.dokumen) if (KEL[d.lembaga]) LEMBAGA.set(d.penerbit, KEL[d.lembaga]);
  const docs = [...dasar.baris, ...(ulasan.dokumen || []), ...laporan.dokumen.map((d) => ({ ...d, _lap: true }))].filter((d) => d.lapis === "publik" && !d.rahasia && api_.has(d.id)).map((d) => {
    const a = api_.get(d.id), u = ulasan.ulasan?.[d.id] || {};
    const d2 = { ...d, u, n: a.jumlah_unduh, bisa: a.bisa_unduh, berkas: a.berkas, tahun: tahunDari(d), diperbarui: d._lap ? laporan.dibangun_pada : ulasan.ulasan?.[d.id] ? ulasan.dibangun_pada : dasar.dibangun_pada };
    d2.cari = norm([d.judul, d.penerbit, L(d.ringkasan), d.acara, ...(d.kepakaran || []).map(labelTopik), labelJenis(d.jenis)].join(" "));
    return d2;
  });
  docs.push(...ug);
  D = { docs, byId: new Map(docs.map((d) => [d.id, d])), dibangun: dasar.dibangun_pada };
}

/* ---------------------------------------------- url + filter --------------------------------------------- */
function bacaUrl() {
  const p = new URLSearchParams(location.search);
  for (const k of KUNCI) if (p.has(k)) S[k] = p.get(k);
  if (!["pilihan", "terbaru", "terunduh"].includes(S.urut)) S.urut = "pilihan";
  S.hal = Math.max(1, parseInt(S.hal, 10) || 1);
}
function tulisUrl() {
  const u = new URL(location.href);
  for (const k of KUNCI) { const v = S[k]; !v || (k === "urut" && v === "pilihan") || (k === "hal" && Number(v) <= 1) ? u.searchParams.delete(k) : u.searchParams.set(k, v); }
  history.replaceState(null, "", u);
}
const adaFilter = () => !!(S.q || S.jenis || S.topik || S.tahun || S.penerbit);
const urutan = {
  pilihan: (a, b) => (b.relevansi || 0) - (a.relevansi || 0) || (!!b.u.sampul - !!a.u.sampul) || (!!b.u.temuan - !!a.u.temuan) || String(b.tanggal || "").localeCompare(String(a.tanggal || "")),
  terbaru: (a, b) => String(b.tanggal || "").localeCompare(String(a.tanggal || "")),
  terunduh: (a, b) => b.n - a.n || String(b.tanggal || "").localeCompare(String(a.tanggal || "")),
};
function saring() {
  const q = norm(S.q.trim());
  const bawaan = !adaFilter(); // tanpa saringan: salinan regulasi disembunyikan, rumahnya /regulasi
  return D.docs.filter((d) => !(bawaan && d.jenis === "regulasi") && (!S.jenis || d.jenis === S.jenis) && (!S.topik || (d.kepakaran || []).includes(S.topik)) && (!S.tahun || d.tahun === S.tahun)
    && (!S.penerbit || d.penerbit === S.penerbit) && (!q || d.cari.includes(q))).sort(urutan[S.urut]);
}
function gambarSaring() {
  const hitung = (f) => { const m = new Map(); for (const d of D.docs) for (const v of f(d)) if (v) m.set(v, (m.get(v) || 0) + 1); return m; };
  const opsi = (m, label, urut) => [...m].map(([v, n]) => [v, label(v), "", angka(n)]).sort(urut);
  const jenis = opsi(hitung((d) => [d.jenis]), labelJenis, (a, b) => a[1].localeCompare(b[1])).map((o) => [o[0], o[1], IKON_JENIS[o[0]] || "buku", o[3]]);
  const topik = opsi(hitung((d) => d.kepakaran || []), labelTopik, (a, b) => a[1].localeCompare(b[1])).map((o) => [o[0], o[1], ikonTopik(o[0]), o[3]]);
  const tahun = [...hitung((d) => [d.tahun]).keys()].sort((a, b) => b - a).map((v) => [v, v]);
  const penerbit = [...hitung((d) => [d.penerbit])].map(([v, n]) => [v, ringkasPen(v), ikonPen(v), angka(n), grupPen(v), v, n])
    .sort((a, b) => GRUP_URUT.indexOf(a[4]) - GRUP_URUT.indexOf(b[4]) || b[6] - a[6] || a[1].localeCompare(b[1])).map((o) => [o[0], o[1], o[2], o[3], t("pu.grup." + o[4]), o[5]]);
  const p = (id, ik, semua, daftar, nilai) => pilihHtml({ id, ikon: ik, label: t(semua), opsi: [["", t(semua)], ...daftar], nilai });
  const IKON_URUT = { pilihan: "bintang", terbaru: "kalender", terunduh: "unduh" };
  const urut = ["pilihan", "terbaru", "terunduh"].map((v) => [v, t("pu.urut." + v), IKON_URUT[v]]);
  document.getElementById("saring").innerHTML = cariHtml({ id: "q", label: t("pu.cari") }) + p("jenis", "jenis", "pu.semua.jenis", jenis, S.jenis) + p("topik", "topik", "pu.semua.topik", topik, S.topik)
    + p("tahun", "tahun", "pu.semua.tahun", tahun, S.tahun) + p("penerbit", "direktori", "pu.semua.penerbit", penerbit, S.penerbit) + pilihHtml({ id: "urut", ikon: "analisis", label: t("pu.urut"), opsi: urut, nilai: S.urut })
    + hapusHtml({ id: "hapus", label: t("jm.kosong.reset") }) + hitungHtml({ id: "hitung", teks: "" });
  document.getElementById("q").value = S.q;
  document.getElementById("hapus").dataset.aksi = "reset";
  document.getElementById("hapus").hidden = !adaFilter();
}

/* --------------------------------------------------- kartu -------------------------------------------------- */
function sampulHtml(d, kelas = "", ceper = false) {
  const jenisIk = IKON_JENIS[d.jenis] || "buku", tk = d._lap ? (d.kepakaran || [])[0] : null; /* laporan lembaga tanpa sampul: topik utamanya yang tampil, supaya kisi tidak berisi kartu kembar */
  return d.u.sampul
    ? `<span class="pu-sampul ${kelas}">${d.u.sampul_lanskap ? `<img class="pu-blur" src="${esc(d.u.sampul)}" width="600" height="849" alt="" aria-hidden="true" loading="lazy" decoding="async">` : ""}<img${d.u.sampul_lanskap ? ' class="pu-lanskap"' : ""} src="${esc(d.u.sampul)}" width="600" height="849" alt="" loading="${ceper ? "eager" : "lazy"}" decoding="async"></span>`
    : `<span class="pu-sampul pu-sampul-ik ${tk ? `pu-t-${esc(tk)}` : ""} ${kelas}" data-jenis="${esc(d.jenis)}"><span class="pu-sampul-lingkar">${(tk && IKON_TEK[tk]) || ikon(jenisIk, 34)}</span><b>${esc(tk ? labelTopik(tk) : labelJenis(d.jenis))}</b>${d.tahun ? `<small>${esc(d.tahun)}</small>` : ""}</span>`;
}
const atr = esc; // atribut title (nama lengkap), bukan teks tampak
const penBaris = (d) => (d.penerbit ? `<p class="pu-pen-baris" title="${atr(d.penerbit)}">${logoImg(d.penerbit, 18)}<span>${tautOrg(d.penerbit, ringkasPen(d.penerbit))}</span></p>` : "");
function kartuHtml(d) {
  const b = esc(t("pu.buka", { judul: d.judul })), top = (d.kepakaran || [])[0];
  const dok = d.halaman ? `${ikon("buku", 14)}<span>${esc(t("pu.hlm", { n: angka(d.halaman) }))}</span>` : "";
  return `<article class="pu-kartu" data-id="${esc(d.id)}">
    <button type="button" class="pu-sampul-tbl" data-buka="${esc(d.id)}" aria-label="${b}">${sampulHtml(d)}
      ${d.penerbit ? `<span class="pu-lencana" title="${atr(d.penerbit)}">${logoImg(d.penerbit, 32)}</span>` : ""}${pilJenis(d, "pu-pojok")}</button>
    <div class="pu-badan"><h3><button type="button" data-buka="${esc(d.id)}">${esc(d.judul)}</button></h3>
      ${penBaris(d)}
      <p class="pu-meta"><span class="pu-m" title="${esc(t("pu.i.terbit"))}">${ikon("tahun", 14)}<span>${esc(d.tahun || "-")}</span></span>${d._ug ? "" : `<span class="pu-m pu-n" title="${esc(t("pu.diunduh", { n: angka(d.n) }))}">${ikon("unduh", 14)}<span>${esc(angka(d.n))}</span></span>`}</p>
      ${top ? `<p class="pu-meta pu-topik-baris">${pilTopik(top)}</p>` : ""}${d._ug ? `<p class="pu-meta pu-ug-baris">${pilUg(d)}</p>` : ""}
      <p class="pu-ring">${esc(L(d.ringkasan))}</p></div>
    <footer class="pu-kaki"><button type="button" class="pu-lanjut" data-buka="${esc(d.id)}" aria-label="${b}">${esc(t("pu.selengkapnya"))}${ikon("panah-kanan", 16)}</button><span class="pu-m">${dok}</span></footer></article>`;
}
function gambarKisi() {
  const baris = DAFTAR = saring();
  const jumlah = Math.max(1, Math.ceil(baris.length / PER));
  if (S.hal > jumlah) S.hal = jumlah;
  document.getElementById("puJ").innerHTML = hlHtml("pu.ex.j", angka(baris.length));
  document.getElementById("hitung").textContent = t("pu.hitung", { n: angka(baris.length), total: angka(D.docs.length) });
  document.getElementById("hapus").hidden = !adaFilter();
  const isi = document.getElementById("isi"), hal = document.getElementById("lagi");
  if (!baris.length) { isi.innerHTML = kosongHtml("pu.kosong", { data: "reset", kunci: "jm.kosong.reset" }); hal.replaceChildren(); return; }
  const potong = baris.slice((S.hal - 1) * PER, S.hal * PER);
  const reg = S.jenis === "regulasi" || !adaFilter() ? `<p class="jm-bantu">${esc(t(S.jenis ? "pu.reg_rumah" : "pu.reg_sembunyi"))} <a href="/regulasi">${esc(t("pu.reg_buka"))}</a></p>` : "";
  isi.innerHTML = reg + `<div class="pu-kisi">${potong.map(kartuHtml).join("")}</div>`;
  hal.innerHTML = paginasiHtml({ hal: S.hal, total: baris.length, per: PER, satuan: "jm.pag.u.dokumen" });
}
function ubin() {
  const penerbit = new Set(D.docs.map((d) => d.penerbit)).size, unduh = D.docs.reduce((a, d) => a + d.n, 0);
  khUbin("khUbin", [{ ikon: "buku", nilai: angka(D.docs.length), label: t("pu.ubin.dok") }, { ikon: "direktori", nilai: angka(penerbit), label: t("pu.ubin.penerbit") }, { ikon: "unduh", nilai: angka(unduh), label: t("pu.ubin.unduh") }]);
}

/* ------------------------------------------------- grafik koleksi ------------------------------------------------- */
let G = null; // grafik.js dimuat saat bagian mendekati layar
function grafikKoleksi() {
  const el = document.getElementById("puGrafik");
  if (!G) return;
  const th = perTahun(D.docs), kp = perKepakaran(D.docs), m = angka(D.docs.length);
  if (!th.kolom.length || !kp.length) return;
  const puncak = puncakTahun(th.kolom);
  const items = [{ label: "<2000", v: th.sebelum, tip: `${t("arg.pu.sebelum")}: ${angka(th.sebelum)}` }, ...th.kolom.map((x) => ({ label: "'" + String(x.th).slice(2), sorot: puncak.th.includes(x.th), v: x.n, tip: `${x.th}: ${angka(x.n)}` }))];
  const jT = t(puncak.th.length > 1 ? "arg.pu.th.judul_seri" : "arg.pu.th.judul", { th: new Intl.ListFormat(bahasa()).format(puncak.th.map(String)), n: angka(puncak.n), m }), jK = t("arg.pu.kp.judul", { k: labelTopik(kp[0].k), n: angka(kp[0].n), m });
  const bagian = (id, ik, judul, isiHtml, catat) => `<section class="jm-ex" aria-labelledby="${esc(id)}"><header class="jm-ex-hd"><div class="jm-ex-teks"><span class="jm-ex-ey">${ikon(ik, 14)}<span>${esc(t("arg.pu.ey"))}</span></span><h2 class="jm-ex-j" id="${esc(id)}">${esc(judul)}</h2></div></header><div class="jm-ex-bd">${isiHtml()}<p class="jm-bantu">${esc(catat)}</p><p class="jm-bantu">${esc(t("arg.pu.sumber", { tgl: tanggal(D.dibangun) }))}</p></div></section>`;
  el.innerHTML = bagian("puGT", "tahun", jT, () => G.kolom(items, { label: jT }), t("arg.pu.th.catatan", { n: angka(th.bertanggal), m }))
    + bagian("puGK", "topik", jK, () => G.batang(kp.map((x) => ({ label: labelTopik(x.k), v: x.n })), { label: jK }), t("arg.pu.kp.catatan", { n: angka(D.docs.filter((d) => (d.kepakaran || []).length).length), m }));
}
function pasangGrafik() {
  const muatG = async () => { try { G = await import("/grafik.js"); grafikKoleksi(); } catch { document.getElementById("puGrafik").innerHTML = galatHtml("layanan"); } };
  document.addEventListener("jm:bahasa", grafikKoleksi);
  if (!window.IntersectionObserver) return muatG();
  const o = new IntersectionObserver((x) => { if (x.some((i) => i.isIntersecting)) { o.disconnect(); muatG(); } }, { rootMargin: "600px" });
  o.observe(document.getElementById("puGrafik"));
}

/* ------------------------------------------------- modal detail ------------------------------------------------- */
const info = (ik, kunci, isi, lebar = false) => {
  const kosong = isi == null || isi === "" || isi === "0";
  return `<li${lebar ? ' class="pu-lebar"' : ""}>${ikon(ik, 18)}<span><small>${esc(t(kunci))}</small>${kosong ? `<b class="pu-kosong" title="${esc(t("pu.i.kosong"))}">-</b>` : `<b>${isi}</b>`}</span></li>`;
};
const sh = (ik, kunci) => `<h3 class="pu-sh"><span class="pu-sh-ik">${ikon(ik, 18)}</span>${esc(t(kunci))}</h3>`;
function terkait(d) {
  const skor = (x) => (x.kepakaran || []).filter((k) => (d.kepakaran || []).includes(k)).length * 2 + (x.penerbit === d.penerbit ? 2 : 0) + (x.jenis === d.jenis ? 1 : 0) + (x.u.sampul ? 1 : 0);
  return D.docs.filter((x) => x.id !== d.id).map((x) => [skor(x), x]).filter(([s]) => s >= 3).sort((a, b) => b[0] - a[0] || String(b[1].tanggal).localeCompare(String(a[1].tanggal))).slice(0, 3).map(([, x]) => x);
}
/* angka dalam teks ditebalkan beraksen; ikon kategori bila mudah ditebak */
const ANGKA = /(\d+(?:[.,]\d+)*(?:\s?(?:%|persen|GWh|MWh|TWh|kWh|GW|MW|TW|kW|MtCO2e|Mt|Gt|ton|juta|miliar|triliun|ribu|USD|Rp))?)/g;
const angkaTebal = (txt) => String(txt).split(ANGKA).map((x, i) => (i % 2 ? `<b class="pu-an">${esc(x)}</b>` : esc(x))).join("");
const KATEGORI = [[/emisi|karbon|co2|gas rumah kaca/i, "peringatan"], [/investasi|pembiayaan|biaya|usd|rp\b|triliun|miliar/i, "tabel"], [/konsumsi|permintaan|kebutuhan|bauran|porsi/i, "analisis"], [/potensi|kapasitas|gw\b|mw\b|tw\b|target/i, "tek-listrik"]];
const ikonPoin = (txt) => (KATEGORI.find(([re]) => re.test(txt)) || [])[1] || "";
const pdfUrl = (d) => (/^https?:\/\/\S+\.pdf(\?\S*)?$/i.test(d.url || "") ? d.url : "");
function hlmPil(d, hlm) {
  const n = /\d+/.exec(String(hlm ?? "")); if (!n) return "";
  const isi = `${ikon("pdf", 14)}<span>${esc(t("pu.hlm.pendek", { n: n[0] }))}</span>`, u = pdfUrl(d);
  return u ? `<a class="pu-hlm" href="${esc(u)}#page=${n[0]}" target="_blank" rel="noopener noreferrer" title="${esc(t("pu.hlm.buka", { n: n[0] }))}">${isi}</a>` : `<span class="pu-hlm">${isi}</span>`;
}
const ptsHtml = (daftar, d) => `<ol class="pu-poin${daftar.length >= 4 ? " pu-dua" : ""}">${daftar.map((p) => { const ik = ikonPoin(L(p.teks)); return `<li><span class="pu-no" aria-hidden="true"></span><span class="pu-poin-t">${ik ? `<span class="pu-poin-ik">${ikon(ik, 16)}</span>` : ""}<span>${angkaTebal(L(p.teks))}</span></span>${hlmPil(d, p.hlm)}</li>`; }).join("")}</ol>`;
function overviewHtml(d) {
  const angkaH = (d.u.angka || []).length ? `<div class="pu-angka">${d.u.angka.map((a) => `<div class="pu-ang"><span class="pu-ang-ik">${ikon(ikonPoin(L(a.label) + " " + (a.satuan || "")) || "analisis", 18)}</span><div><p><b>${esc(a.nilai)}</b>${a.satuan ? `<span>${esc(a.satuan)}</span>` : ""}</p><small>${esc(L(a.label))}${a.jenis === "proyeksi" || a.jenis === "survei" ? ` <span class="jm-pil">${esc(t("pu.jenis_angka." + a.jenis))}</span>` : ""}</small>${hlmPil(d, a.hlm)}</div></div>`).join("")}</div>` : "";
  return `<section>${sh("info", "pu.ringkasan")}<p>${esc(L(d.ringkasan))}</p>${/^\/dokumen-data#[a-z0-9-]+$/.test(d.data_href || "") ? `<p><a class="pu-chip" href="${esc(d.data_href)}">${esc(t("pu.angka_halaman"))}</a></p>` : ""}</section>
    ${angkaH ? `<section>${sh("analisis", "pu.angka")}${angkaH}</section>` : ""}
    ${(d.poin_kunci || []).length ? `<section>${sh("centang", "pu.poin")}${ptsHtml(d.poin_kunci, d)}</section>` : ""}`;
}
function insightHtml(d) {
  const tt = d.u.temuan || [], tau = d.u.tautan || [], gr = d.u.grafik || [];
  const grafikHtml = () => gr.map((g) => `<a class="pu-chip" href="/ruang-analisis?a=${encodeURIComponent(g.id)}">${esc(L(g.judul))}</a>`).join("");
  if (!tt.length && !tau.length && !gr.length) return `<div class="jm-kosong">${ikon("info", 28)}<p>${esc(t("pu.insight.kosong"))}</p></div>`;
  const kel = (j) => tau.filter((x) => x.jenis === j);
  const grup = ["regulasi", "proyek", "organisasi", "provinsi", "teknologi"].filter((j) => kel(j).length).map((j) => `<div class="pu-tau"><h4>${esc(t("pu.tautan." + j))}</h4><div class="pu-chips">${kel(j).map((x) => `<a class="pu-chip" href="${esc(x.href)}">${esc(x.label)}</a>`).join("")}</div></div>`).join("");
  return `${tt.length ? `<section>${sh("insight", "pu.temuan")}${ptsHtml(tt, d)}</section>` : ""}${gr.length ? `<section>${sh("grafik", "pu.grafik")}<div class="pu-chips">${grafikHtml()}</div></section>` : ""}${d.u.catatan ? `<section>${sh("info", "pu.catatan")}<p>${esc(L(d.u.catatan))}</p></section>` : ""}${grup ? `<section>${sh("tautan", "pu.tautan")}<p class="pu-bantu">${esc(t("pu.tautan.bantu"))}</p>${grup}</section>` : ""}`;
}
const namaBerkas = (d, b) => b.nama || (b.id === "utama" ? t("pu.berkas.utama") : b.id);
function berkasHtml(d) {
  const ada = d.bisa;
  const baris = d.berkas.map((b) => `<li><span class="pu-b-ik">${ikon("pdf", 22)}</span><span class="pu-b-nama"><b>${esc(namaBerkas(d, b))}</b><small>${esc([String(b.format).toUpperCase(), ukuranTeks(b.ukuran), b.halaman ? t("pu.hlm", { n: angka(b.halaman) }) : ""].filter(Boolean).join(", "))}</small></span>
    ${d._ug ? `<a class="jm-tbl jm-tbl-kecil" href="${esc(urlUnduhUg(d))}" download>${ikon("unduh", 16)}${esc(t("pu.unduh"))}</a>` : `<button type="button" class="jm-tbl jm-tbl-kecil" data-unduh="${esc(d.id)}" data-berkas="${esc(b.id)}"${ada ? "" : " disabled"}>${ikon("unduh", 16)}${esc(t("pu.unduh"))}</button>`}</li>`).join("");
  return `<section>${sh("pdf", "pu.berkas")}${ada ? "" : `<p class="pu-bantu">${esc(t("pu.berkas.belum"))}</p>`}<ul class="pu-berkas">${baris}</ul></section>`;
}
function detailHtml(d) {
  const i = DAFTAR.findIndex((x) => x.id === d.id), sebelum = DAFTAR[i - 1], sesudah = DAFTAR[i + 1];
  const rel = terkait(d), url = `${location.origin}/pustaka?id=${encodeURIComponent(d.id)}`;
  const tabs = [["overview", "pu.tab.overview"], ["insight", "pu.tab.insight"], ["berkas", "pu.tab.berkas"]];
  const ukuranTotal = d.berkas.reduce((a, b) => a + (b.ukuran || 0), 0);
  const nav = (x, arah) => (x ? `<button type="button" class="jm-tbl jm-tbl-kecil" data-buka="${esc(x.id)}" aria-label="${esc(t("pu." + arah, { judul: x.judul }))}">${arah === "sebelumnya" ? ikon("panah-kiri", 16) : ""}<span>${esc(t("pu." + arah))}</span>${arah === "berikutnya" ? ikon("panah-kanan", 16) : ""}</button>` : "<span></span>");
  return `<div class="pu-d-atas"><button type="button" class="iconbtn pu-tutup" data-aksi="tutup" aria-label="${esc(t("jm.tutup"))}" title="${esc(t("jm.tutup"))}">${ikon("tutup", 20)}</button></div>
  <div class="pu-d">
    <aside class="pu-d-kiri">${sampulHtml(d, "pu-sampul-besar", true)}
      <ul class="pu-info">
        ${info("direktori", "pu.i.penerbit", d.penerbit ? `<span class="pu-pen">${logoImg(d.penerbit, 24)}<span>${tautOrg(d.penerbit)}</span></span>` : "", true)}
        ${info(IKON_JENIS[d.jenis] || "jenis", "pu.i.jenis", esc(labelJenis(d.jenis)))}
        ${info("tahun", "pu.i.terbit", esc(tglTerbit(d) === "-" ? "" : tglTerbit(d)))}
        ${info("topik", "pu.i.topik", (d.kepakaran || []).length ? `<span class="pu-pils">${d.kepakaran.map(pilTopik).join("")}</span>` : "", true)}
        ${info("buku", "pu.i.halaman", d.halaman ? esc(angka(d.halaman)) : "")}
        ${info("pdf", "pu.i.ukuran", esc(ukuranTeks(ukuranTotal || d.ukuran)))}
        ${info("unduh", "pu.i.unduhan", d.n ? esc(angka(d.n)) : "")}
        ${info("daftar2", "pu.i.berkas", d.berkas.length ? esc(angka(d.berkas.length)) : "")}
        ${info("bahasa", "pu.i.bahasa", esc(t("pu.bahasa." + (d.bahasa === "en" ? "en" : "id"))))}
        ${info("jejak", "pu.i.diperbarui", tanggalSah(d.diperbarui) ? esc(tanggal(d.diperbarui)) : "")}
      </ul></aside>
    <div class="pu-d-kanan">
      <header class="pu-d-kepala"><p class="pu-d-ey">${pilJenis(d)}${pilUg(d)}${d.penerbit ? `<span class="pu-pen-baris">${logoImg(d.penerbit, 20)}<span>${tautOrg(d.penerbit, ringkasPen(d.penerbit))}</span></span>` : ""}${d.acara ? `<span>${esc(d.acara)}</span>` : ""}</p>
        <h2 id="pu-dj">${esc(d.judul)}</h2>
        <p class="pu-d-meta">${[d.penerbit ? `${ikon("direktori", 14)}<span>${tautOrg(d.penerbit)}</span>` : "", `${ikon("tahun", 14)}<span>${esc(tglTerbit(d))}</span>`, d.halaman ? `${ikon("buku", 14)}<span>${esc(t("pu.hlm", { n: angka(d.halaman) }))}</span>` : "", ukuranTeks(ukuranTotal || d.ukuran) ? `${ikon("pdf", 14)}<span>${esc(ukuranTeks(ukuranTotal || d.ukuran))}</span>` : ""].filter(Boolean).map((x) => `<span class="pu-m">${x}</span>`).join("")}</p>
        <div class="pu-aksi">${d._ug ? `<a class="jm-tbl jm-tbl-utama" href="${esc(urlUnduhUg(d))}" download>${ikon("unduh", 18)}${esc(t("pu.unduh"))}</a>` : `<button type="button" class="jm-tbl jm-tbl-utama" data-unduh="${esc(d.id)}" data-berkas="utama"${d.bisa ? "" : " disabled"}>${ikon("unduh", 18)}${esc(t("pu.unduh"))}</button>`}
          ${bagikanHtml({ url, judul: d.judul, kelas: "pu-bagi bulat", lengkap: true })}</div></header>
      <div class="jm-tab pu-tab" role="tablist" aria-label="${esc(t("pu.tab.label"))}">${tabs.map(([k, kunci], n) => `<button type="button" role="tab" id="pu-t-${k}" data-tab="${k}" aria-selected="${n === 0}" aria-controls="pu-p-${k}" tabindex="${n === 0 ? 0 : -1}">${esc(t(kunci))}</button>`).join("")}</div>
      <div id="pu-p-overview" role="tabpanel" aria-labelledby="pu-t-overview" class="pu-panel">${overviewHtml(d)}</div>
      <div id="pu-p-insight" role="tabpanel" aria-labelledby="pu-t-insight" class="pu-panel" hidden>${insightHtml(d)}</div>
      <div id="pu-p-berkas" role="tabpanel" aria-labelledby="pu-t-berkas" class="pu-panel" hidden>${berkasHtml(d)}</div>
    </div>
  </div>
  ${rel.length ? `<section class="pu-rel"><h3>${esc(t("pu.terkait"))}</h3><div class="pu-rel-kisi">${rel.map((x) => `<button type="button" class="pu-rel-k" data-buka="${esc(x.id)}">${sampulHtml(x, "pu-sampul-kecil")}<span><b>${esc(x.judul)}</b><small>${esc(tglTerbit(x))}, ${esc(labelJenis(x.jenis))}</small></span></button>`).join("")}</div></section>` : ""}
  <footer class="pu-d-nav">${nav(sebelum, "sebelumnya")}${nav(sesudah, "berikutnya")}</footer>`;
}
function bukaDetail(id) {
  const d = D.byId.get(id), dlg = document.getElementById("detail");
  if (!d) return;
  S.id = id; tulisUrl();
  if (d._lap && !d._rinci) { d._rinci = true; statis("/data/laporan/" + encodeURIComponent(id) + ".json").then((r) => { d.u = { ...d.u, ...r }; if (S.id !== id || !dlg.open) return; dlg.querySelector("#pu-p-overview").innerHTML = overviewHtml(d); dlg.querySelector("#pu-p-insight").innerHTML = insightHtml(d); }).catch(() => { d._rinci = false; }); }
  dlg.innerHTML = detailHtml(d);
  dlg.setAttribute("aria-labelledby", "pu-dj");
  if (!d._ug) terkaitHtml("dokumen", id).then((h) => { const a = dlg.querySelector(".pu-d-kanan") || dlg; if (h && dlg.open && S.id === id && !dlg.querySelector("#terkait")) a.insertAdjacentHTML("beforeend", h); });
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0; dlg.querySelector(".pu-d-kanan")?.scrollTo?.(0, 0);
}
function pilihTab(dlg, k) {
  for (const b of dlg.querySelectorAll("[data-tab]")) { const aktif = b.dataset.tab === k; b.setAttribute("aria-selected", String(aktif)); b.tabIndex = aktif ? 0 : -1; }
  for (const p of dlg.querySelectorAll(".pu-panel")) p.hidden = p.id !== "pu-p-" + k;
}

/* --------------------------------------------- dialog konfirmasi unduh --------------------------------------------- */
let TARGET = null;
function konfirmHtml(d, b) {
  const pernah = SAYA.pernah;
  const ro = (kunci, v) => `<div class="pu-f"><span class="pu-f-l">${esc(t(kunci))}</span><span class="pu-f-v">${esc(v)}</span></div>`;
  const isian = (kunci, id, v, tipe, ph) => (v ? ro(kunci, v) : `<label class="pu-f"><span class="pu-f-l">${esc(t(kunci))}</span><input id="${id}" type="${tipe}" maxlength="${id === "pu-ins" ? 120 : 20}" autocomplete="${id === "pu-ins" ? "organization" : "tel"}" placeholder="${esc(t(ph))}"></label>`);
  const tujuan = TUJUAN.map((k) => `<label class="pu-tj"><input type="radio" name="pu-tujuan" value="${k}"${SAYA.tujuan === k ? " checked" : ""}><span>${esc(t("pu.tujuan." + k))}</span></label>`).join("");
  return `<form method="dialog" class="pu-k" id="pu-form" novalidate>
    <header><h2 id="pu-kj">${esc(t(pernah ? "pu.k.judul2" : "pu.k.judul"))}</h2>
      <button type="button" class="iconbtn" data-aksi="batal" aria-label="${esc(t("jm.tutup"))}" title="${esc(t("jm.tutup"))}">${ikon("tutup", 20)}</button></header>
    <p class="pu-k-dok">${ikon("pdf", 20)}<span><b>${esc(d.judul)}</b><small>${esc(namaBerkas(d, b))}</small></span></p>
    <div class="pu-k-data">${ro("pu.k.nama", SAYA.nama)}${ro("pu.k.surel", SAYA.surel)}${isian("pu.k.instansi", "pu-ins", SAYA.instansi, "text", "pu.k.instansi.ph")}${isian("pu.k.telepon", "pu-tel", SAYA.telepon, "tel", "pu.k.telepon.ph")}</div>
    ${pernah ? "" : `<p class="pu-bantu">${esc(t("pu.k.profil"))}</p>`}
    <fieldset class="pu-tjs"><legend>${esc(t("pu.k.tujuan"))}</legend><div class="pu-tj-baris">${tujuan}</div></fieldset>
    ${pernah ? `<p class="pu-bantu">${esc(t("pu.k.dicatat"))}</p>` : `<label class="pu-setuju"><input type="checkbox" id="pu-setuju"><span>${esc(t("pu.k.setuju"))}</span></label>`}
    <div id="pu-pesan" aria-live="polite"></div>
    <footer><button type="button" class="jm-tbl" data-aksi="batal">${esc(t("pu.k.batal"))}</button><button type="submit" class="jm-tbl jm-tbl-utama" id="pu-ok" disabled>${ikon("unduh", 18)}${esc(t("pu.k.ok"))}</button></footer></form>`;
}
function siapKirim() {
  const f = document.getElementById("pu-form"); if (!f) return;
  const tujuan = f.querySelector("input[name=pu-tujuan]:checked"), setuju = !document.getElementById("pu-setuju") || document.getElementById("pu-setuju").checked;
  document.getElementById("pu-ok").disabled = !(tujuan && setuju);
}
function bukaKonfirm(id, berkasId) {
  const d = D.byId.get(id), b = d?.berkas.find((x) => x.id === berkasId);
  if (!d || !b || !d.bisa) return;
  TARGET = { id, berkasId };
  const dlg = document.getElementById("konfirm");
  dlg.innerHTML = konfirmHtml(d, b);
  dlg.showModal();
  siapKirim();
  dlg.querySelector("input:not([type=radio]):not([type=checkbox]), input[type=radio]:checked, input[type=radio]")?.focus();
}
async function kirimUnduh() {
  const dlg = document.getElementById("konfirm"), f = document.getElementById("pu-form"), ok = document.getElementById("pu-ok");
  if (!TARGET || ok.disabled) return;
  const badan = { berkas: TARGET.berkasId, tujuan: f.querySelector("input[name=pu-tujuan]:checked").value };
  if (!SAYA.pernah) badan.setuju = true;
  const ins = document.getElementById("pu-ins")?.value.trim(), tel = document.getElementById("pu-tel")?.value.trim();
  if (ins) badan.instansi = ins;
  if (tel) badan.telepon = tel;
  ok.disabled = true; ok.setAttribute("aria-busy", "true");
  document.getElementById("pu-pesan").replaceChildren();
  try {
    const r = await api(`/api/pustaka/${encodeURIComponent(TARGET.id)}/unduh`, { metode: "POST", badan });
    SAYA = { ...SAYA, pernah: true, tujuan: badan.tujuan, instansi: SAYA.instansi || ins || null, telepon: SAYA.telepon || tel || null };
    const d = D.byId.get(TARGET.id); d.n += 1;
    if (r.via === "sumber") window.open(r.url, "_blank", "noopener,noreferrer");
    else { const a = document.createElement("a"); a.href = r.url; a.download = ""; document.body.append(a); a.click(); a.remove(); }
    dlg.close();
    kabar(t(r.via === "sumber" ? "pu.k.sumber" : "pu.k.mulai"));
    ubin();
    if (document.getElementById("detail").open) bukaDetail(d.id); // angka unduhan di panel info
    nanti(gambarKisi);
  } catch (e) {
    ok.removeAttribute("aria-busy"); ok.disabled = false;
    document.getElementById("pu-pesan").innerHTML = pesanHtml("galat", t(e.kode === "berkas_belum_ada" ? "pu.k.belum" : e.kode === "persetujuan_wajib" ? "pu.k.wajib" : "galat." + (e.kode && /^[a-z_-]+$/.test(e.kode) ? e.kode : "umum")));
  }
}

/* ------------------------------------------- dokumen dari pengguna ------------------------------------------- */
const SD = { q: "", jenis: "", topik: "", hal: 1 };
const SD_JENIS = ["laporan", "data", "peta", "regulasi", "kajian", "presentasi", "lainnya"];
const SD_TEK = ["surya", "bayu", "hidro", "panas-bumi", "bioenergi", "biomassa-sampah", "penyimpanan", "hidrogen", "nuklir"];
async function muatSetoran() {
  const el = document.getElementById("sdDaftar"), minta = new URLSearchParams(SD).toString();
  let d;
  try { d = await api("/api/setoran?" + minta); } catch (e) {
    if (e.kode === "fitur_belum_aktif") document.getElementById("dari-pengguna").remove(); // migrasi belum diterapkan: Pustaka tetap bersih
    else el.innerHTML = galatHtml(e.kode || "umum");
    return;
  }
  if (minta !== new URLSearchParams(SD).toString()) return; // balasan lama
  if (!d.total) { el.innerHTML = kosongHtml("sd.pu.kosong"); return; }
  el.innerHTML = `<div class="jm-gulir"><table class="jm-tabel" data-urut="tidak"><thead><tr>${["sd.c.judul", "sd.c.penerbit", "sd.c.tahun", "sd.c.aksi"].map((k) => `<th scope="col">${esc(t(k))}</th>`).join("")}</tr></thead><tbody>${d.baris.map((r) => `<tr>
    <td data-l="${esc(t("sd.c.judul"))}"><span class="jm-ringkas-sel"><b>${esc(r.judul)}</b><small>${esc(t("sd.jns." + r.jenis))}, ${esc(t("pj.tek." + r.topik))}${r.penyetor ? ", " + esc(t("sd.pu.oleh", { nama: r.penyetor })) : ""}${r.berbagi === "meti" ? ", " + esc(t("sd.pu.meti")) : ""}</small><small>${esc(r.uraian)}</small></span></td>
    <td data-l="${esc(t("sd.c.penerbit"))}">${esc(r.penerbit)}</td><td data-l="${esc(t("sd.c.tahun"))}">${Number(r.tahun)}</td>
    <td data-l="${esc(t("sd.c.aksi"))}"><a class="jm-tbl jm-tbl-kecil" href="/api/setoran/${Number(r.id)}/berkas" download>${ikon("unduh", 14)}<span>${esc(t("sd.unduh"))}</span></a></td></tr>`).join("")}</tbody></table></div>
    ${paginasiHtml({ hal: SD.hal, total: d.total, per: d.per, satuan: "jm.pag.u.dokumen" })}`;
}
function pasangSetoran() {
  document.getElementById("puAksi").insertAdjacentHTML("beforeend", `<a class="jm-tbl" href="/setor-dokumen">${ikon("unggah", 16)}<span>${esc(t("sd.eyebrow"))}</span></a>`);
  const isiHtml = `<div class="jm-bar">${cariHtml({ id: "sdQ", label: t("pu.cari") })}${pilihHtml({ id: "sdJenis", ikon: "jenis", label: t("pu.semua.jenis"), opsi: [["", t("pu.semua.jenis")], ...SD_JENIS.map((k) => [k, t("sd.jns." + k)])] })}${pilihHtml({ id: "sdTopik", ikon: "topik", label: t("pu.semua.topik"), opsi: [["", t("pu.semua.topik")], ...SD_TEK.map((k) => [k, t("pj.tek." + k)])] })}</div><div id="sdDaftar" aria-live="polite"></div>`;
  const lagi = document.getElementById("lagi");
  (lagi.closest(".jm-ex") || lagi).insertAdjacentHTML("afterend", exHtml({ id: "dari-pengguna", ikon: "unggah", judulHtml: esc(t("sd.pu.j")), isiHtml }));
  const bagian = document.getElementById("dari-pengguna");
  const ulang = () => { SD.hal = 1; nanti(muatSetoran); };
  const tunda = debounce(ulang, 250);
  bagian.addEventListener("input", (e) => { if (e.target.id === "sdQ") { SD.q = e.target.value; tunda(); } });
  bagian.addEventListener("change", (e) => { const k = { sdJenis: "jenis", sdTopik: "topik" }[e.target.id]; if (k) { SD[k] = e.target.value; ulang(); } });
  bagian.addEventListener("click", (e) => {
    if (e.target.closest("[data-aksi=ulang]")) return void muatSetoran();
    const b = e.target.closest("[data-hal]"); if (!b || b.disabled) return;
    SD.hal = Number(b.dataset.hal); sorotHalaman(b, SD.hal); nanti(muatSetoran);
  });
  muatSetoran();
}

/* --------------------------------------------------- penangan --------------------------------------------------- */
function pasang() {
  const saring_ = document.getElementById("saring"), isi = document.getElementById("isi"), detail = document.getElementById("detail"), konfirm = document.getElementById("konfirm");
  const ubahFilter = () => { S.hal = 1; tulisUrl(); nanti(gambarKisi); };
  const cariTunda = debounce(ubahFilter, 120);
  saring_.addEventListener("input", (e) => { if (e.target.id === "q") { S.q = e.target.value; cariTunda(); } });
  saring_.addEventListener("change", (e) => { const k = e.target.id; if (["jenis", "topik", "tahun", "penerbit", "urut"].includes(k)) { S[k] = e.target.value; ubahFilter(); } });
  saring_.addEventListener("click", (e) => {
    if (!e.target.closest("[data-aksi=reset]")) return;
    Object.assign(S, { q: "", jenis: "", topik: "", tahun: "", penerbit: "" });
    gambarSaring(); ubahFilter();
  });
  document.getElementById("lagi").addEventListener("click", (e) => {
    const b = e.target.closest("[data-hal]"); if (!b || b.disabled) return;
    S.hal = Number(b.dataset.hal); sorotHalaman(b, S.hal); tulisUrl();
    nanti(() => { gambarKisi(); document.getElementById("isi").scrollIntoView({ block: "start" }); });
  });
  isi.addEventListener("click", (e) => {
    if (e.target.closest("[data-aksi=ulang]")) { location.reload(); return; }
    if (e.target.closest("[data-aksi=reset]")) { Object.assign(S, { q: "", jenis: "", topik: "", tahun: "", penerbit: "" }); gambarSaring(); ubahFilter(); return; }
    const b = e.target.closest("[data-buka]"); if (b) bukaDetail(b.dataset.buka);
  });
  detail.addEventListener("click", async (e) => {
    const b = e.target.closest("button, a"); if (!b) { if (e.target === detail) detail.close(); return; }
    if (b.dataset.aksi === "tutup") detail.close();
    else if (b.dataset.buka) bukaDetail(b.dataset.buka);
    else if (b.dataset.tab) pilihTab(detail, b.dataset.tab);
    else if (b.dataset.unduh) bukaKonfirm(b.dataset.unduh, b.dataset.berkas);
  });
  detail.addEventListener("keydown", (e) => {
    const tb = e.target.closest?.("[data-tab]"); if (!tb || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    const semua = [...detail.querySelectorAll("[data-tab]")], n = (semua.indexOf(tb) + (e.key === "ArrowRight" ? 1 : -1) + semua.length) % semua.length;
    pilihTab(detail, semua[n].dataset.tab); semua[n].focus();
  });
  detail.addEventListener("close", () => { S.id = ""; tulisUrl(); });
  konfirm.addEventListener("click", (e) => { const b = e.target.closest("[data-aksi=batal]"); if (b || e.target === konfirm) konfirm.close(); });
  konfirm.addEventListener("change", siapKirim);
  konfirm.addEventListener("submit", (e) => { e.preventDefault(); kirimUnduh(); });
}

(async function awal() {
  await mulaiHalaman();
  import("/pustaka_kebijakan.js").then((m) => m.pasangKebijakan()); // tab Naskah kebijakan: dimuat terpisah supaya koleksi tidak menunggunya
  const isi = document.getElementById("isi");
  bacaUrl();
  try { await muat(); } catch (e) { isi.innerHTML = galatHtml(e.kode || "umum"); isi.addEventListener("click", (x) => { if (x.target.closest("[data-aksi=ulang]")) location.reload(); }); return; }
  document.getElementById("puAksi").innerHTML = aksiHtml();
  ubin(); gambarSaring(); gambarKisi(); pasang();
  nanti(pasangResmi);
  pasangGrafik();
  nanti(pasangSetoran);
  nanti(() => import("/buku_ebt.js").then((m) => m.pasangBuku(document.getElementById("puBuku"))));
  if (S.id && D.byId.has(S.id)) bukaDetail(S.id);
})();
