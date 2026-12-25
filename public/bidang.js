/* /bidang (indeks sembilan bidang dan enam unit lain) dan /bidang/<slug> (halaman profil unit, SURAT-ANGGOTA-UNIT.md §4):
   pengurus di kepala halaman, lalu tab Ringkas, Program kerja (termasuk tugas tindak lanjut, rapor bulanan, dan percontohan dari unit_tindak.js), Kegiatan, Dokumen, Alat, dan Forum. Isi profil dan program dari D1 (/api/unit),
   kegiatan dari kalender gabungan, dokumen dari produk METI, nama pengurus tetap dari pengurus-meti.json.
   Tautan alat yang rumah utamanya di menu lain diberi pil "dari <menu>"; tautan ke /direktori* diberi pil "Perlu masuk".
   INP: tab berubah seketika (tab_halaman.js); isi tiap tab dimuat malas dan menyusul lewat nanti(). */
import { mulaiHalaman } from "/inti/kepala.js";
import { t, angka } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml, kosongHtml } from "/inti/umum.js";
import { UNIT } from "/inti/unit.js";
import { tabHalaman } from "/inti/tab_halaman.js";
import { navLokal, pasangLokal } from "/inti/paginasi.js";
import { pasangProdukTerkait } from "/inti/produk_meti.js";
import { lihatSemuaHtml, exHtml } from "/inti/komponen.js";
import { pasangForum } from "/forum.js";
import { pilHtml, rentang, paragrafHtml, keadaanHtml } from "/unit_umum.js";

const $ = (id) => document.getElementById(id);
const EBT = "n7.ebt", PUS = "nav.pustaka", TNT = "n7.tentang", PEN = "bid.n.pendanaan";
/* [href, kunci nama, ikon, kunci menu asal (opsional)] */
const A = (h, k, i, dari) => ({ h, k, i, dari });
const BIDANG = {
  organisasi: { ikon: "gedung", alat: [A("/direktori?tampil=pakar", "bid.t.orang", "orang"), A("/direktori?tampil=lembaga", "bid.t.institusi", "gedung"), A("/jejaring", "nav.jejaring", "tautan"), A("/korporat", "kr2.nav", "pabrik")] },
  advokasi: { ikon: "parlemen", alat: [A("/dpr-energi", "dp2.nav", "parlemen"), A("/isu", "isu.nav", "lonceng"), A("/perizinan", "pz2.nav", "lencana"), A("/target#strategi", "nav.strategi", "analisis"), A("/target#transisi", "nav.transisi", "tek-panas"), A("/regulasi", "nav.regulasi", "regulasi", PUS), A("/perizinan?tab=izin", "izk.nav", "kunci"), A("/kebijakan", "kbj.nav", "palu"), A("/pemda", "pmd.nav", "gedung"), A("/program", "nav.program", "bintang", EBT)] },
  sdm: { ikon: "akademi", alat: [A("/panduan#akademi", "ad.nav", "akademi"), A("/kerja", "nav.kerja", "koper"), A("/panduan#istilah", "is2.nav", "kamus")] },
  pendanaan: { ikon: "kartu", alat: [A("/direktori?tampil=pendanaan", "nav.d_pendanaan", "kartu"), A("/radar", "nav.radar", "berlian"), A("/investasi", "iv.nav", "medali"), A("/investasi#peluang", "nav.peluang", "kompas"), A("/transaksi", "tr3.nav", "transaksi"), A("/investasi#pembiayaan", "nav.keuangan_hijau", "tek-bio"), A("/pasar-listrik-hijau", "nav.pasar_hijau", "tek-listrik"), A("/risiko", "rs3.nav", "peringatan"), A("/indeks?tab=keyakinan", "ky.nav", "survei"), A("/investasi#model", "nav.model_keuangan", "piala"), A("/investasi#biaya", "nav.biaya_listrik", "kalkulator"), A("/banding", "bd2.nav", "banding")] },
  umkm: { ikon: "tag", alat: [A("/desa-energi", "de2.nav", "desa"), A("/akses-energi", "akn.nav", "ponsel"), A("/rantai-global?tab=tkdn", "nav.rantai", "rantai", EBT)] },
  esg: { ikon: "karbon", alat: [A("/karbon", "kb2.nav", "karbon"), A("/air-energi", "ae2.nav", "air-energi"), A("/cek-lokasi#kawasan-hijau", "lh2.nav", "denah"), A("/industri", "in3.nav", "industri", EBT)] },
  komunikasi: { ikon: "presentasi", alat: [A("/insight", "n7.gambaran", "kajian", EBT), A("/target#rapor", "nav.rapor", "presentasi"), A("/insight#ringkasan", "re2.nav", "ringkasan"), A("/galeri", "nav.foto", "gambar", TNT), A("/siaran-pers", "n7.meti_berita", "mikrofon", TNT)] },
  internasional: { ikon: "asean", alat: [A("/rantai-global", "rg3.nav", "kapal"), A("/banding?tab=asean", "nav.asean", "asean"), A("/direktori?tampil=pendanaan", "nav.d_pendanaan", "kartu", PEN)] },
  data: { ikon: "tabel", alat: [A("/data", "kdt.nav", "unduh"), A("/dokumen-data", "nav.dokumen_data", "tabel"), A("/direktori?tampil=sistem_data", "nav.d_sistem", "csv"), A("/indeks", "nav.indeks", "grafik"), A("/metode", "nav.sub.metode", "metode")] },
};
const SLUG = Object.keys(BIDANG);
/* enam unit di luar bidang: alat diambil dari kartu alat bidang yang sudah ada (tanpa kartu baru); png = kunci unit di pengurus-meti.json */
const ALAT = new Map(Object.values(BIDANG).flatMap((b) => b.alat).map((a) => [a.h, a]));
const L = (ikonNama, png, ...h) => ({ ikon: ikonNama, png, lain: true, alat: h.map((x) => ALAT.get(x)) });
Object.assign(BIDANG, {
  institute: L("akademi", "institute", "/panduan#akademi", "/kerja", "/panduan#istilah"), "energi-muda": L("petir", "muda", "/kerja", "/panduan#akademi", "/akses-energi"),
  wilayah: L("wilayah", "wilayah", "/pemda", "/desa-energi", "/akses-energi"), sdu: L("bendera", "sdu", "/program", "/target#strategi", "/investasi#peluang"),
  "dewan-pakar": L("wisuda", "dewan", "/direktori?tampil=pakar", "/insight", "/kebijakan"), komite: L("topik", "komite", "/regulasi", "/perizinan", "/industri"),
});
const namaUnit = (s) => t(UNIT.find((u) => u.kode === s).kunci), ketUnit = (s) => t((BIDANG[s].lain ? "uun.d." : "bid.d.") + s);

/* id alat untuk kunci bid.a.<id> */
const SPESIAL = { "/target#strategi": "strategi", "/target#transisi": "transisi", "/direktori?tampil=pakar": "orang", "/direktori?tampil=lembaga": "institusi", "/direktori?tampil=pendanaan": "pendanaan", "/direktori?tampil=sistem_data": "sistem-data", "/perizinan?tab=izin": "izin-kontrak", "/siaran-pers": "meti-berita", "/investasi#peluang": "peluang", "/investasi#pembiayaan": "keuangan-hijau", "/investasi#model": "model-keuangan", "/investasi#biaya": "biaya-listrik", "/cek-lokasi#kawasan-hijau": "lokasi-hijau" };
const idAlat = (h) => SPESIAL[h] || h.replace(/^\//, "");
/* satu-satunya foto (pemilik 8 Nov 2026): Pelaku orang */
const KEG = "/img/kegiatan/audiensi-mpr-2026-10-05.webp", BR = (f) => `/img/beranda/${f}.webp`;
/* foto berlisensi yang sudah ada di repo (kredit: data/kredit-foto.json). Satu foto hanya sekali per halaman (kemunculan pertama); tanpa padanan = gradien. */
const FOTO = { "/direktori?tampil=pakar": KEG, "/jejaring": BR("jaringan"), "/perizinan": BR("panas-bumi-sibayak"), "/target#transisi": BR("transisi-berkeadilan"), "/program": BR("surya-cirata"), "/investasi#pembiayaan": BR("pembiayaan-hijau"), "/pasar-listrik-hijau": BR("jaringan"), "/investasi#biaya": BR("efisiensi"), "/desa-energi": BR("surya-cirata"), "/akses-energi": BR("jaringan"), "/rantai-global?tab=tkdn": BR("penyimpanan-baterai"), "/rantai-global": BR("penyimpanan-baterai"), "/karbon": BR("karbon"), "/air-energi": BR("hidro-saguling"), "/cek-lokasi#kawasan-hijau": BR("bayu-sidrap"), "/industri": BR("transisi-berkeadilan"), "/galeri": KEG };
const FOTO_BIDANG = { organisasi: KEG, advokasi: BR("transisi-berkeadilan"), pendanaan: BR("pembiayaan-hijau"), umkm: BR("surya-cirata"), esg: BR("karbon") };
let dipakai = new Set();
const ambilFoto = (f) => { if (!f || dipakai.has(f)) return ""; dipakai.add(f); return f; };
/* lencana angka dari data yang sudah ada: href -> [berkas, kunci i18n]; diisi sesudah render, galat = tanpa lencana */
const ANGKA = { "/direktori?tampil=lembaga": ["organisasi?ringkas", "bid.b.institusi"], "/regulasi": ["regulasi", "bid.b.regulasi"], "/program": ["program", "bid.b.program"] };
const simpan = new Map();
const jumlah = (n) => { if (!simpan.has(n)) simpan.set(n, fetch(`/data/${n.replace(/(\?|$)/, ".json$1")}`).then((r) => { if (!r.ok) throw 0; return r.json(); }).then((d) => d.jumlah ?? d.baris?.length ?? null).catch(() => { simpan.delete(n); return null; })); return simpan.get(n); };
const KUNCI = '<svg class="jm-ik" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';

/* kartu bersama: visual atas (foto atau gradien + ikon), lencana, judul, penjelas, garis, "Buka" + panah. Satu <a>. */
const kartu = ({ href, ikonNama, foto, lencana, judul, ket, pil, h }) => `<a class="jm-bd-kt" href="${esc(href)}"${h ? ` data-h="${esc(h)}"` : ""}>
  <span class="jm-bd-vis${foto ? "" : " jm-batik"}">${foto ? `<img src="${esc(foto)}" data-foto="${esc(foto)}" alt="" width="640" height="360" loading="lazy" decoding="async">` : ikon(ikonNama, 40)}${lencana || ""}</span>
  <span class="jm-bd-isi"><span class="jm-bd-j">${esc(judul)}</span>${pil ? `<span class="jm-bd-pil">${pil}</span>` : ""}<span class="jm-bd-ket">${esc(ket)}</span></span>
  <span class="jm-bd-buka"><span>${esc(t("bid.buka_kt"))}</span>${ikon("panah-kanan", 18)}</span></a>`;
/* nama ketua hanya untuk pengguna yang masuk (E-02) */
const ketuaBidang = (s) => (SESI?.masuk ? pengurusUnit(s)[0]?.nama : "");
const lencanaHtml = (isi) => `<span class="jm-bd-lc">${isi}</span>`;
const kartuAlat = (a) => {
  const masuk = a.h.startsWith("/direktori"), angka = ANGKA[a.h];
  const pil = [a.dari ? `<span class="jm-pil">${esc(t("bid.dari", { menu: t(a.dari) }))}</span>` : "", masuk && angka ? `<span class="jm-pil jm-pil-warn">${esc(t("bid.masuk"))}</span>` : ""].join("");
  const lencana = masuk && !angka ? lencanaHtml(`${KUNCI}${esc(t("bid.masuk"))}`) : angka ? lencanaHtml("") .replace('class="jm-bd-lc"', 'class="jm-bd-lc" hidden') : "";
  return kartu({ href: a.h, ikonNama: a.i, foto: ambilFoto(FOTO[a.h]), lencana, judul: t(a.k), ket: t("bid.a." + idAlat(a.h)), pil, h: angka ? a.h : "" });
};
const kartuUnitHtml = (s) => kartu({ href: `/bidang/${s}`, ikonNama: BIDANG[s].ikon, foto: ambilFoto(FOTO_BIDANG[s]), lencana: lencanaHtml(esc(t("bid.b.alat", { n: angka(BIDANG[s].alat.length) }))), judul: namaUnit(s), ket: ketUnit(s), pil: ketuaBidang(s) ? `<span class="jm-pil">${esc(t("bid.ketua_n", { nama: ketuaBidang(s) }))}</span>` : "" });

/* isi lencana angka sesudah data tiba */
function isiLencana() {
  document.querySelectorAll("main .jm-bd-kt[data-h]").forEach(async (el) => {
    const [berkas, kunci] = ANGKA[el.dataset.h], n = await jumlah(berkas), lc = el.querySelector(".jm-bd-lc");
    if (n == null || !lc || !el.isConnected) return;
    lc.textContent = t(kunci, { n: angka(n) }); lc.hidden = false;
  });
}

const kepalaSeksiHtml = (ik, kunci) => `<h2 class="jm-bd-sek">${ikon(ik, 18)}<span>${esc(t(kunci))}</span></h2>`;
let slug = "", UNITD = null, TAB = null;
function gambar() {
  dipakai = new Set();
  slug = decodeURIComponent(location.pathname.split("/").filter(Boolean)[1] || "");
  const B = BIDANG[slug];
  if (slug && !B) { $("judul").textContent = t("bid.tak_dikenal"); $("jawab").textContent = t("bid.lead"); }
  else if (!slug) { $("judul").textContent = t("bid.judul"); $("jawab").textContent = t("bid.lead"); document.title = t("bid.judul") + " | " + t("jm.merek"); }
  else { $("judul").textContent = namaUnit(slug); $("jawab").textContent = ketUnit(slug); document.title = namaUnit(slug) + " | " + t("jm.merek"); }
  $("isi").hidden = !!B; $("unitHal").hidden = !B;
  if (!B) $("isi").innerHTML = `${kepalaSeksiHtml("direktori", "uun.sek.bidang")}<div class="jm-bd-kisi">${SLUG.map((s) => kartuUnitHtml(s)).join("")}</div>${kepalaSeksiHtml("gedung", "uun.sek.unit")}<div class="jm-bd-kisi">${Object.keys(BIDANG).filter((s) => BIDANG[s].lain).map((s) => kartuUnitHtml(s)).join("")}</div>`;
  else {
    $("panelAlat").innerHTML = `<div class="jm-bd-kisi">${B.alat.map(kartuAlat).join("")}</div>`;
    if (UNITD) $("panelRingkas").innerHTML = ringkasHtml();
    TAB ??= pasangTab();
  }
  isiLencana(); isiKredit(); isiPengurus(B ? slug : "");
}

/* ---------- halaman profil unit: enam tab ---------- */
const kartuSekHtml = (ik, kunci, isiHtml) => exHtml({ ikon: ik, topik: namaUnit(slug), judulHtml: esc(t(kunci)), isiHtml: isiHtml() });
const daftarHtml = (a) => `<ul class="un-poin">${a.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
const jelasHtml = (kunci) => `<p class="jm-bantu">${esc(t(kunci))}</p>`;
function ringkasHtml() {
  if (UNITD.galat) return keadaanHtml(UNITD.galat);
  const u = UNITD.unit, p = u.profil;
  return `${p?.foto_url ? `<img class="un-foto" src="${esc(p.foto_url)}" alt="" width="1200" height="400" loading="lazy" decoding="async" data-galat="hapus">` : ""}<div class="un-kisi">
    ${kartuSekHtml("ringkasan", "uun.ringkas", () => (p?.ringkas ? paragrafHtml(p.ringkas) : jelasHtml("uun.kosong.ringkas")))}
    ${kartuSekHtml("centang", "uun.tugas", () => (p?.tugas.length ? daftarHtml(p.tugas) : jelasHtml("uun.kosong.tugas")))}
    ${kartuSekHtml("sasaran", "uun.fokus", () => (p?.fokus.length ? daftarHtml(p.fokus) : jelasHtml("uun.kosong.fokus")))}</div>
    ${p?.status === "draf" ? `<p class="jm-bantu">${pilHtml("uad.s.", "draf")} ${esc(t("uun.draf"))}</p>` : ""}
    <p class="un-pils">${p?.kontak_url ? `<a class="jm-tbl jm-tbl-kecil" href="${esc(p.kontak_url)}" target="_blank" rel="noopener noreferrer">${ikon("tautan", 14)}<span>${esc(t("uun.kontak"))}</span></a>` : ""}${u.boleh.profil ? `<a class="jm-tbl jm-tbl-kecil" href="/admin?tab=unit">${ikon("ubah", 14)}<span>${esc(t("uun.kelola"))}</span></a>` : ""}</p>`;
}
const muatRingkas = async () => {
  $("panelRingkas").innerHTML = hantuHtml(4);
  try { UNITD = await api("/api/unit/" + slug); } catch (e) { UNITD = { galat: e.kode || "umum" }; }
  nanti(() => { $("panelRingkas").innerHTML = ringkasHtml(); });
};
/* kegiatan unit dari kalender gabungan: acara, rapat, program, dan batas waktu yang bertanda unit ini */
const PER_KEG = 10, navHtml = navLokal;
async function muatKegiatan() {
  const el = $("panelKegiatan");
  el.innerHTML = hantuHtml(4);
  let d;
  try { d = await api("/api/kalender-gabungan?unit=" + encodeURIComponent(slug)); } catch (e) { el.innerHTML = keadaanHtml(e.kode || "umum"); return; }
  const butirHtml = (b, i) => `<li${i >= PER_KEG ? " hidden" : ""}><span class="un-sel"><a href="${esc(b.tautan)}"><b>${esc(b.judul)}</b></a><small>${esc(rentang(b.mulai, b.selesai))}</small></span><span class="un-pils"><span class="jm-pil">${esc(t("ukl.j." + b.jenis))}</span>${b.bentrok.length ? `<span class="jm-pil jm-pil-warn">${ikon("peringatan", 14)}${esc(t("ukl.bentrok"))}</span>` : ""}</span></li>`;
  el.innerHTML = kartuSekHtml("kalender", "uun.kegiatan", () => (d.butir.length ? `<ul class="un-daftar" data-keg>${d.butir.map((b, i) => butirHtml(b, i)).join("")}</ul>${navHtml({ total: d.butir.length, per: PER_KEG, satuan: "uun.satuan.kegiatan" })}` : jelasHtml("uun.kosong.kegiatan")))
    + `<p class="un-pils"><a class="jm-tbl jm-tbl-kecil" href="/kalender?unit=${esc(slug)}">${ikon("kalender", 14)}<span>${esc(t("uun.ke_kalender"))}</span></a></p>`;
}
function muatDokumen() {
  const el = document.createElement("div");
  $("panelDokumen").replaceChildren(el);
  pasangProdukTerkait(el, { j: "bidang", k: slug }, { kosong: () => kartuSekHtml("pdf", "uun.dokumen", () => jelasHtml("uun.kosong.dokumen")) });
}
function pasangTab() {
  let proker, kegiatan, dokumen, forum;
  pasangLokal($("panelKegiatan"), (w) => [...w.parentElement.querySelectorAll("[data-keg] > li")]);
  $("unitHal").addEventListener("click", (e) => { if (e.target.closest('#panelRingkas [data-aksi="ulang"]')) muatRingkas(); else if (e.target.closest('#panelKegiatan [data-aksi="ulang"]')) muatKegiatan(); });
  return tabHalaman("tabHal", {
    label: "uun.tab",
    tab: [
      { k: "ringkas", ikon: "ringkasan", teks: "uun.tab.ringkas", panel: "panelRingkas", muat: () => (UNITD ? null : muatRingkas()) },
      { k: "program", ikon: "bendera", teks: "uun.tab.program", panel: "panelProker", muat: () => (proker ??= Promise.all([import("/proker_panel.js").then((m) => m.panelProker($("prokerPapan"), { unit: slug })), import("/unit_tindak.js").then((m) => m.pasangTindak($("tindakPapan"), { unit: slug }))])), cocok: (h) => h === "#program" || /^#p-\d+$/.test(h) },
      { k: "kegiatan", ikon: "kalender", teks: "uun.tab.kegiatan", panel: "panelKegiatan", muat: () => (kegiatan ??= muatKegiatan()) },
      { k: "dokumen", ikon: "pdf", teks: "uun.tab.dokumen", panel: "panelDokumen", muat: () => (dokumen ??= muatDokumen() ?? true) },
      { k: "alat", ikon: "kalkulator", teks: "uun.tab.alat", panel: "panelAlat", muat: () => null },
      { k: "forum", ikon: "diskusi", teks: "uun.tab.forum", panel: "panelForum", muat: () => (forum ??= pasangForum($("panelForum"), { bidang: slug, nama: namaUnit(slug), admin: ["admin", "super"].includes(SESI?.peran) })) },
    ],
  });
}

/* pemilik 9 Nov 2026: tiap bidang menampilkan ketua dan anggotanya (SK METI 0008/2026, pengurus-meti.json; urutan bidang = Bidang Kerja 1-9) */
let PENGURUS = null;
const bidangKe = (no) => PENGURUS?.bidang.find((b) => b.anggota.some((o) => new RegExp(`(Bidang Kerja|BK) ${no}\\b`).test(o.jabatan)));
/* orang sebuah unit: bidang dari daftar Bidang Kerja 1-9, unit lain dari kelompoknya di pengurus-meti.json (baris tanpa nama dilewati; kelompok dewan memuat juga Dewan Pengawas, jadi Dewan Pakar disaring dari jabatannya) */
const pengurusUnit = (s) => (BIDANG[s]?.lain ? (PENGURUS?.unit[BIDANG[s].png] ?? []).filter((o) => o.nama && (s !== "dewan-pakar" || o.jabatan.includes("Dewan Pakar"))) : bidangKe(SLUG.indexOf(s) + 1)?.anggota ?? []);
const inisialNama = (n) => String(n).split(/\s+/).filter((w) => /^\p{L}/u.test(w)).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
const avatarP = (o, u) => (o.foto ? `<img src="${esc(o.foto)}" alt="" width="${u}" height="${u}" loading="lazy" decoding="async">` : `<span aria-hidden="true">${esc(inisialNama(o.nama))}</span>`);
async function isiPengurus(s) {
  const el = $("pengurusBid");
  if (!s) { el.hidden = true; return; }
  try { PENGURUS ||= await (await fetch("/data/pengurus-meti.json")).json(); } catch { el.hidden = true; return; }
  const orang = pengurusUnit(s);
  if (!el.isConnected) { el.hidden = true; return; }
  if (!orang.length) { el.innerHTML = `<div class="bd-png-k"><span class="bd-png-ey">${ikon("orang", 16)}${esc(t(BIDANG[s].lain ? "uun.png.ey" : "bid.png.ey"))}</span></div><p class="jm-bantu">${esc(t("uun.kosong.pengurus"))}</p>${lihatSemuaHtml("/tentang", t("bid.png.semua"))}`; el.hidden = false; return; }
  const [ketua, ...lain] = orang;
  el.innerHTML = `<div class="bd-png-k"><span class="bd-png-ey">${ikon("orang", 16)}${esc(t(BIDANG[s].lain ? "uun.png.ey" : "bid.png.ey"))}</span><small>${esc(t("bid.png.sk", { periode: PENGURUS.periode }))}</small></div>
  <div class="bd-png-ketua"><span class="bd-png-av bd-png-av-b">${avatarP(ketua, 72)}</span><span class="bd-png-n">${BIDANG[s].lain ? "" : `<small>${esc(t("bid.png.ketua"))}</small>`}<b>${esc(ketua.nama)}</b><span>${esc(ketua.jabatan)}</span></span></div>
  ${lain.length ? `<ul class="bd-png-ag">${lain.map((o) => `<li><span class="bd-png-av">${avatarP(o, 44)}</span><span class="bd-png-n"><b>${esc(o.nama)}</b><span>${esc(o.jabatan)}</span></span></li>`).join("")}</ul>` : ""}
  ${lihatSemuaHtml("/tentang", t("bid.png.semua"))}`;
  el.hidden = false;
}

/* kredit foto: baris kecil di bawah kisi, dari data/kredit-foto.json (dimuat malas; galat = baris tidak muncul) */
let KREDIT = null;
async function isiKredit() {
  const wadah = $("kredit"), pakai = [...new Set([...document.querySelectorAll("main img[data-foto]")].map((i) => i.dataset.foto))];
  if (!pakai.length) { wadah.hidden = true; return; }
  try { KREDIT ||= await (await fetch("/data/kredit-foto.json")).json(); } catch { wadah.hidden = true; return; }
  const baris = pakai.map((f) => KREDIT.baris.find((b) => b.berkas === f.split("/").pop())).filter(Boolean);
  if (!baris.length) { wadah.hidden = true; return; }
  const nama = (b) => (b.url && /^https:\/\//.test(b.url) ? `<a href="${esc(b.url)}" target="_blank" rel="noopener noreferrer">${esc(b.foto)}</a>` : esc(b.foto));
  wadah.innerHTML = `<strong>${esc(t("bid.kredit"))}</strong> ${baris.map((b) => `${nama(b)}, ${esc(b.pembuat)}, ${esc(b.lisensi)}`).join("; ")}.`;
  wadah.hidden = false;
}

const SESI = await mulaiHalaman();
if (SESI?.masuk) PENGURUS = await fetch("/data/pengurus-meti.json").then((r) => (r.ok ? r.json() : null)).catch(() => null);
gambar();
document.addEventListener("jm:bahasa", gambar);
