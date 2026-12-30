/* Beranda bagian bawah (pengguna masuk): pelaku menurut jenis, delapan pintu halaman, dan cakupan data.
   Dimuat malas oleh beranda.js saat wadahnya mendekati layar. Semua angka dari beranda_rinci.json (katalog)
   dan beranda.json (hitung), hasil scripts/pipa/beranda.mjs; tanggal tiap kumpulan data ikut ditampilkan. */
import { t, ada, angka, tanggal } from "/i18n.js";
import { esc, ikon, api } from "/inti/umum.js";
import { SEMUA, kodeHal } from "/inti/peta_situs.js";
import { exHtml, lihatSemuaHtml, sumberHtml, rentangTeks } from "/inti/komponen.js";

const IK_JENIS = { swasta: "koper", internasional: "globe", global: "kapal", bumn: "perisai", "kementerian-lembaga": "palu", pemda: "gedung", keuangan: "transaksi", asosiasi: "sambung", ormawa: "wisuda", "perguruan-tinggi": "akademi", "lsm-yayasan": "suka", koperasi: "orang", "think-tank": "kajian", donor: "berlian" };
const namaJenis = (k) => (ada("is.o.kategori." + k) ? t("is.o.kategori." + k) : k);
const mono = (n) => { const w = String(n).replace(/^PT\.?\s+/i, "").split(/\s+/).filter((x) => /^[\p{L}\d]/u.test(x)); return ((w[0]?.[0] || "?") + (w[1]?.[0] || w[0]?.[1] || "")).toUpperCase(); };
const persen = (n, total) => angka(total ? (n / total) * 100 : 0, { desimal: 1 }) + "%";
const WARNA = 5; // lima warna data; jenis sesudahnya memakai warna netral

/** Batang bersusun: lima jenis terbesar berwarna, sisanya satu ruas netral. */
function susunHtml(jenis, total) {
  let x = 0;
  const ruas = [...jenis.slice(0, WARNA).map((j, i) => [j.n, "bw-c" + (i + 1), namaJenis(j.k)]), [jenis.slice(WARNA).reduce((s, j) => s + j.n, 0), "bw-c0", t("dir.peta.lainnya")]].filter((r) => r[0]);
  const rect = ruas.map(([n, kelas, nama]) => { const w = (n / total) * 1000, r = `<rect class="${esc(kelas)}" x="${Number(x.toFixed(1))}" y="0" width="${Number(Math.max(0, w - 3).toFixed(1))}" height="26" rx="4"><title>${esc(nama)}: ${esc(angka(n))} (${esc(persen(n, total))})</title></rect>`; x += w; return r; }).join("");
  return `<svg class="bw-susun" viewBox="0 0 1000 26" preserveAspectRatio="none" role="img" aria-label="${esc(t("beranda.pel.aria"))}">` + rect + `</svg>
    <ul class="bw-leg">${ruas.map(([n, kelas, nama]) => `<li class="${esc(kelas)}"><i></i><span>${esc(nama)}</span><b>${esc(persen(n, total))}</b></li>`).join("")}</ul>`;
}
function pelakuHtml(B) {
  const P = B.katalog.pelaku, href = "/direktori?tampil=lembaga";
  const kartu = P.jenis.map((j, i) => `<li class="bw-pj bw-c${Number(i < WARNA ? i + 1 : 0)}"><a class="bw-pj-h" href="${esc(href)}"><span class="bw-pj-ik">${ikon(IK_JENIS[j.k] || "gedung", 20)}</span><span class="bw-pj-n" title="${esc(t("beranda.pel.persen", { p: persen(j.n, P.total).slice(0, -1) }))}"><b>${esc(angka(j.n))}</b>${esc(persen(j.n, P.total))}</span><strong>${esc(namaJenis(j.k))}</strong></a>
    <span class="bw-lg">${j.logo.map((o) => `<a href="/o/${encodeURIComponent(o.id)}" title="${esc(o.nama)}" aria-label="${esc(o.nama)}">${o.logo ? `<img src="${esc(o.logo)}" width="36" height="36" alt="" decoding="async">` : `<span aria-hidden="true">${esc(mono(o.nama))}</span>`}</a>`).join("")}</span></li>`).join("");
  return exHtml({ tingkat: "h2", ikon: "orang", topik: t("beranda.s02.ey"), judulHtml: esc(t("beranda.pel.j", { n: angka(P.total - P.tanpa_jenis), k: angka(P.jenis.length) })), subHtml: esc(t("beranda.s02.p")),
    aksiHtml: lihatSemuaHtml(href, t("beranda.eko.semua", { n: angka(P.total) })) + sumberHtml(esc(t("beranda.eko_sumber") + " " + t("beranda.ds.diperbarui", { tanggal: tanggal(B.katalog.tanggal.organisasi) }))),
    isiHtml: `<div class="bw-grafik">${susunHtml(P.jenis, P.total - P.tanpa_jenis)}</div><ul class="bw-pel">` + kartu + "</ul>" });
}

/** Deret batang mini dari angka; kosong bila kurang dari dua nilai. */
function deretHtml(v) {
  if (!v || v.length < 2) return "";
  const m = Math.max(...v) || 1, w = 96 / v.length;
  return `<svg class="bw-deret" viewBox="0 0 96 28" preserveAspectRatio="none" aria-hidden="true" focusable="false">${v.map((x, i) => { const h = Math.max(2, (x / m) * 28); return `<rect x="${Number((i * w + 1).toFixed(1))}" y="${Number((28 - h).toFixed(1))}" width="${Number(Math.max(1, w - 2).toFixed(1))}" height="${Number(h.toFixed(1))}" rx="1.5"/>`; }).join("")}</svg>`;
}
/* [kunci data, tujuan, ikon, kunci satuan, kunci judul, kunci keterangan] */
const PINTU = [["proyek", "/proyek", "proyek", "proyek", "beranda.j.proyek"], ["wilayah", "/wilayah", "wilayah", "provinsi", "beranda.j.wilayah"], ["rantai", "/rantai-global", "rantai", "pabrikan", "beranda.j.rantai"], ["regulasi", "/regulasi", "regulasi", "regulasi", "beranda.j.regulasi"],
  ["direktori", "/direktori", "direktori", "organisasi", "beranda.j.direktori"], ["pustaka", "/pustaka", "buku", "dokumen", "beranda.j.pustaka"], ["topik", "/topik", "wisuda", "topik", "beranda.j.topik"], ["analisis", "/ruang-analisis", "kalkulator", "kartu", "ps.h.ruang-analisis", "beranda.j.insight.ket"]];
function pintuHtml(B) {
  const p = B.katalog.pintu;
  return `<section class="bw-pintu" aria-labelledby="bwPintuJ"><header><h2 id="bwPintuJ">${esc(t("beranda.s06.h"))}</h2><p class="bd-sbr">${esc(t("beranda.s06.p") + " " + rentangTeks(B.katalog.tanggal, PINTU.map(([k]) => ({ direktori: "organisasi", pustaka: "dokumen" })[k] || k)))}</p></header>
    <ul>${PINTU.filter(([k]) => p[k]?.n).map(([k, u, ik, sat, judul, ket], i) => `<li><a class="bw-pt bw-c${Number((i % WARNA) + 1)}" href="${esc(u)}"><span class="bw-pt-ik">${ikon(ik, 24)}</span><span class="bw-pt-n"><b>${esc(angka(p[k].n))}</b> ${esc(t("beranda.jn." + sat))}</span><strong>${esc(t(judul))}</strong><small>${esc(t(ket || judul + ".ket"))}</small>${deretHtml(p[k].seri)}</a></li>`).join("")}</ul></section>`;
}

/* [kunci tanggal, kunci label, tujuan, ikon, jumlah] */
function tersediaHtml(B) {
  const K = B.katalog, h = B.hitung, p = K.pintu;
  const baris = [["proyek", "bd.isi.proyek", "/proyek", "proyek", h.proyek], ["organisasi", "bd.isi.organisasi", "/direktori", "gedung", h.organisasi], ["orang", "bd.isi.orang", "/direktori?tampil=tokoh", "orang", h.orang], ["regulasi", "bd.isi.regulasi", "/regulasi", "regulasi", h.regulasi],
    ["dokumen", "bd.isi.dokumen", "/pustaka", "buku", h.dokumen], ["berita", "bd.j.berita", "/berita", "berita", K.jumlah.berita], ["agenda", "bd.agenda.ey", "/kalender", "kalender", K.jumlah.agenda], ["lelang", "ps.h.lelang", "/lelang", "lelang", K.jumlah.lelang],
    ["wilayah", "ps.h.wilayah", "/wilayah", "wilayah", p.wilayah.n], ["rantai", "beranda.j.rantai", "/rantai-global", "rantai", p.rantai.n], ["topik", "beranda.j.topik", "/topik", "wisuda", p.topik.n], ["dataset", "bd.isi.dataset", "/data", "tabel", h.dataset]].filter((x) => x[4]);
  return exHtml({ tingkat: "h2", ikon: "daftar", topik: t("beranda.s03.ey"), judulHtml: esc(t("beranda.s03.h")), subHtml: esc(t("beranda.s03.p")),
    isiHtml: `<ul class="bw-ds">${baris.map(([k, lab, u, ik, n]) => `<li><a href="${esc(u)}"><span class="bd-ik">${ikon(ik, 20)}</span><span><strong>${esc(t(lab))}</strong><small>${esc(t("beranda.ds.diperbarui", { tanggal: tanggal(K.tanggal[k]) }))}</small></span><b>${esc(angka(n))}</b></a></li>`).join("")}</ul>`,
    kakiHtml: lihatSemuaHtml("/data", t("ps.h.data")) });
}

/* Fitur platform: enam alat; nama, keterangan, dan ikon dari peta situs, jadi hanya halaman yang benar-benar ada. */
const FITUR = ["/peta", "/cek-lokasi", "/ruang-analisis", "/banding", "/investasi", "/kalkulator-dampak"];
function fiturHtml() {
  const hal = FITUR.map((j) => SEMUA.find((x) => x.jalur === j)).filter((x) => x && ada("ps.h." + kodeHal(x.jalur)) && ada("ps.k." + kodeHal(x.jalur)));
  return hal.length ? `<section class="bw-pintu bw-fitur" aria-labelledby="bwFiturJ"><header><h2 id="bwFiturJ">${esc(t("bd.ft.j"))}</h2><p class="bd-sbr">${esc(t("bd.ft.s"))}</p></header>
    <ul>${hal.map((x) => `<li><a class="bw-ft" href="${esc(x.jalur)}"><span class="bd-ik">${ikon(x.ikon, 22)}</span><span><strong>${esc(t("ps.h." + kodeHal(x.jalur)))}</strong><small>${esc(t("ps.k." + kodeHal(x.jalur)))}</small></span>${ikon("panah-kanan", 18)}</a></li>`).join("")}</ul></section>` : "";
}

/* Sebaran METI Wilayah: status dari /api/meti-wilayah (pilihan admin). Jumlah anggota per provinsi tidak digambar:
   /api/anggota-angka hanya memuat angka nasional, jadi tidak ada angka resmi per provinsi untuk ditampilkan. */
const PETA_MW = ["sudah", "proses", "belum"];
async function sebaran(el, B, P) {
  const ap = await api("/api/meti-wilayah"), per = new Map(ap.wilayah.map((w) => [String(w.kode_prov), w])), petaApi = new Map((ap.peta || []).map((x) => [String(x.kode), x.peta]));
  const st = (k) => petaApi.get(k) ?? (per.get(k)?.status === "berdiri" ? "sudah" : !per.get(k) || per.get(k).status === "belum" ? "belum" : "proses");
  const prov = B.provinsi.map((x) => ({ kode: String(x.kode), nama: x.nama, s: st(String(x.kode)) })), nama = new Map(prov.map((x) => [x.kode, x])), n = (s) => prov.filter((x) => x.s === s).length;
  const tgl = ap.status_per || ap.wilayah.map((w) => w.status_per).filter(Boolean).sort().at(-1), sbr = ap.sumber || [...new Set(ap.wilayah.map((w) => w.sumber).filter(Boolean))].join(", ").replace(/^Aspirasi RDPU hlm \d+$/, t("bd.mw.sbr"));
  const ket = (x) => t("mw.nama", { prov: x.nama }) + ": " + t("mwl.peta." + x.s);
  el.innerHTML = exHtml({ tingkat: "h2", ikon: "lokasi", topik: t("mw.judul"), judulHtml: esc(t("bd.mw.j")), subHtml: esc(sbr && tgl ? t("mw.sumber", { tanggal: tanggal(tgl), sumber: sbr }) : t("mw.sumber_kosong")),
    isiHtml: `<svg class="bd-peta bw-mw" viewBox="0 0 ${Number(P.w)} ${Number(P.h)}" role="group" aria-label="${esc(t("mw.peta_label"))}">${P.jalur.filter(([k]) => nama.has(k)).map(([k, d]) => `<a href="/meti-wilayah/${esc(k)}" aria-label="${esc(ket(nama.get(k)))}"><path class="s-${esc(nama.get(k).s)}" d="${esc(d)}"><title>${esc(ket(nama.get(k)))}</title></path></a>`).join("")}</svg>
      <ul class="bw-mw-n">${PETA_MW.map((s) => `<li><svg class="bd-peta bw-mw" viewBox="0 0 14 14" aria-hidden="true"><path class="s-${esc(s)}" d="M0 0h14v14H0z"/></svg><b>${esc(angka(n(s)))}</b><span>${esc(t("mwl.peta." + s))}</span></li>`).join("")}</ul>
      <details class="bw-mw-d"><summary>${esc(t("mwl.peta_daftar"))}</summary><ul>${prov.toSorted((a, b) => PETA_MW.indexOf(a.s) - PETA_MW.indexOf(b.s) || a.nama.localeCompare(b.nama, "id")).map((x) => `<li><a href="/meti-wilayah/${esc(x.kode)}">${esc(x.nama)}<small>${esc(t("mwl.peta." + x.s))}</small></a></li>`).join("")}</ul></details>`,
    kakiHtml: lihatSemuaHtml("/meti-wilayah", t("mw.judul")) });
  el.hidden = false;
}

/* Galeri kegiatan (album yang sampulnya berizin tayang) dan video terbaru kanal METI; bagian tanpa isi tidak tampil. */
async function galeri(el) {
  const [album, video] = await Promise.all([
    api("/api/galeri/album").then((d) => (d.baris || []).filter((a) => a.sampul).slice(0, 4), () => []),
    fetch("/data/video_kanal.json", { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : { baris: [] })).then((d) => d.baris.toSorted((a, b) => b.terbit.localeCompare(a.terbit)).slice(0, 4).map((v) => ({ ...v, kanalNama: d.kanal?.[v.kanal]?.nama || "" })), () => []),
  ]);
  if (!album.length && !video.length) return;
  const ubinHtml = (href, src, judul, ket, main) => `<li><a class="bw-md" href="${esc(href)}"><span class="bw-md-g"><img src="${esc(src)}" alt="" loading="lazy" decoding="async" width="320" height="180">${main ? ikon("putar", 36) : ""}</span><strong>${esc(judul)}</strong><small>${esc(ket.filter(Boolean).join(", "))}</small></a></li>`;
  el.innerHTML = exHtml({ tingkat: "h2", ikon: "kamera", topik: t("ps.h.galeri"), judulHtml: esc(t("bd.gal.j")),
    isiHtml: `<ul class="bw-mds">${album.map((a) => ubinHtml("/galeri#album-" + Number(a.id), "/api/galeri/foto/" + Number(a.sampul) + "?kecil=1", a.judul, [a.tanggal && tanggal(a.tanggal), t("alb.n_foto", { n: angka(a.jumlah) })])).join("")}${video.map((v) => ubinHtml("/video/" + encodeURIComponent(v.id), "https://i.ytimg.com/vi/" + encodeURIComponent(v.id) + "/mqdefault.jpg", v.judul, [v.kanalNama, tanggal(v.terbit.slice(0, 10))], true)).join("")}</ul>`,
    kakiHtml: lihatSemuaHtml("/galeri", t("ps.h.galeri")) });
  el.hidden = false;
}

export function gambarBawah(el, B, P) {
  if (!B?.katalog) { el.hidden = true; return; }
  el.innerHTML = pelakuHtml(B) + pintuHtml(B) + fiturHtml() + '<div id="bwSebaran" hidden></div><div id="bwGaleri" hidden></div>' + tersediaHtml(B);
  el.classList.add("bd-bawah-isi");
  sebaran(el.querySelector("#bwSebaran"), B, P).catch(() => {});
  galeri(el.querySelector("#bwGaleri")).catch(() => {});
}
