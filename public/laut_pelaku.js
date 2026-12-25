/* /energi-laut, tab Pelaku dan isu. "pelaku": siapa saja dan hubungan di antaranya. "riset": makalah Indonesia, agenda riset, bentuk kerja sama,
   dan tindakan per pihak. "isu": persoalan per kategori, hal yang belum diketahui, beda dengan angka lama, dan daftar sumber.
   Data pelaku, riset, dan isu boleh belum terbit: tiap bagian menulis belum tersedia. */
import { D, t, angka, ex, esc, ikon, L, larik, hitung, lb, pilHtml, rujukHtml, kosongHtml, tabel, luarHtml, orgHtml, siapTautan, naikkan, saringHtml, pasangSaring, bolaHtml, butirHtml, daftarCelah, sumberSemuaHtml } from "/laut_umum.js";

const IK_PELAKU = { pemerintah: "parlemen", bumn: "gedung", kampus: "wisuda", riset: "labu", swasta: "pabrik", daerah: "wilayah", masyarakat: "orang", asing: "globe" };
const IK_ISU = { biaya: "tag", teknis: "labu", lingkungan: "daur", sosial: "orang", kebijakan: "regulasi" };
let jenis = "";

function daftarPelaku(el) {
  const a = larik("pelaku").filter((p) => !jenis || p.jenis === jenis);
  el.querySelector("#elt-j-daftar").innerHTML = a.map((p) => `<article class="pnr-terap"><header><h3>${ikon(IK_PELAKU[p.jenis] || "orang", 18)} ${p.org_id ? orgHtml(p.org_id, p.nama) : luarHtml(p.url, p.nama)} ${rujukHtml(p.sumber_ids)}</h3><p class="pnr-tanda">${pilHtml("elt.pl.", p.jenis)}</p></header><p>${esc(L(p.peran))}</p></article>`).join("");
  siapTautan("org").then(() => naikkan(el));
}
function pelaku(el) {
  const a = larik("pelaku"), tt = larik("tautan"), nama = new Map(a.map((p) => [p.id, p.nama]));
  if (!a.length) { el.innerHTML = kosongHtml("elt.kosong_pelaku"); return; }
  el.innerHTML = ex({ id: "elt-j-pl", ikon: "gedung", topik: t("elt.j.ey.pl"), judulHtml: esc(t("elt.j.j.pl", { n: angka(a.length), m: angka(tt.length) })), aksi: false,
      isiHtml: `${saringHtml("elt-j-f", t("elt.j.saring"), [["", t("elt.semua"), a.length, "daftar2"], ...[...hitung(a, (p) => p.jenis)].map(([k, n]) => [k, lb("elt.pl.", k), n, IK_PELAKU[k]])], jenis)}<div id="elt-j-daftar" class="pnr-daftar kjp-tiga"></div>` })
    + (tt.length ? ex({ id: "elt-j-tt", ikon: "sambung", topik: t("elt.j.ey.tt"), judulHtml: esc(t("elt.j.j.tt", { n: angka(tt.length), u: angka(tt.filter((x) => x.status === "usulan").length) })), isiHtml: `<div id="elt-j-ttt"></div>` }) : "");
  daftarPelaku(el); pasangSaring(el, "elt-j-f", (k) => { jenis = k; daftarPelaku(el); });
  if (tt.length) tabel(el.querySelector("#elt-j-ttt"), { satuan: "elt.sat.hubungan", per: 10, urutAwal: 0, menurun: false, kolom: [
    { label: t("kjp.k.asal"), v: (x) => nama.get(x.dari) || x.dari, f: (x) => `<b>${esc(nama.get(x.dari) || x.dari)}</b>` },
    { label: t("kjp.k.hubungan"), v: (x) => x.jenis, f: (x) => pilHtml("elt.hub.", x.jenis) },
    { label: t("kjp.k.tujuan"), v: (x) => nama.get(x.ke) || x.ke, f: (x) => `<b>${esc(nama.get(x.ke) || x.ke)}</b>` },
    { label: t("elt.c.status"), v: (x) => x.status, f: (x) => pilHtml("elt.hs.", x.status) },
    { label: t("kjp.k.ket"), v: (x) => L(x.ket), f: (x) => `<span class="rg3-teks">${esc(L(x.ket))}</span> ${rujukHtml(x.sumber_ids)}` },
  ], baris: tt });
}
const doiHtml = (d) => (/^10\.\d{4,9}\/\S+$/.test(d || "") ? luarHtml("https://doi.org/" + d, "DOI " + d) : "");
function riset(el) {
  const rs = [...larik("riset")].sort((a, b) => (b.tahun || 0) - (a.tahun || 0)), ag = larik("agenda"), ks = larik("kerja_sama"), td = D.l.tindakan || {}, pihak = Object.keys(td).filter((k) => td[k]?.length);
  if (!rs.length && !ag.length && !ks.length && !pihak.length) { el.innerHTML = kosongHtml("elt.kosong_riset"); return; }
  el.innerHTML = (rs.length ? ex({ id: "elt-j-rs", ikon: "kajian", topik: t("elt.j.ey.rs"), judulHtml: esc(t("elt.j.j.rs", { n: angka(rs.length) })), aksi: false,
      isiHtml: `<ul class="elt-ket elt-riset">${rs.map((x) => `<li><b>${esc(L(x.judul))}</b> <small>${esc([(x.pelaku || []).join(", "), x.tahun].filter(Boolean).join(", "))}</small> ${rujukHtml(x.sumber_ids)}<p>${esc(L(x.temuan))} ${doiHtml(x.doi)}</p></li>`).join("")}</ul>` }) : "")
    + (ag.length ? ex({ id: "elt-j-ag", ikon: "sasaran", topik: t("elt.j.ey.ag"), judulHtml: esc(t("elt.j.j.ag", { n: angka(ag.length) })), aksi: false,
      isiHtml: `<div class="pnr-daftar kjp-tiga">${ag.map((x) => `<article class="pnr-terap"><header><h3>${esc(L(x.pertanyaan))}</h3></header><dl class="pnr-butir">${butirHtml("elt.k.cara", x.cara)}${butirHtml("elt.k.keluaran", x.keluaran)}${butirHtml("elt.k.siapa", x.siapa)}${x.lama_bulan ? `<div><dt>${esc(t("kjp.k.lama"))}</dt><dd>${esc(t("kjp.n_bulan", { n: angka(x.lama_bulan) }))}</dd></div>` : ""}</dl></article>`).join("")}</div>` }) : "")
    + (ks.length ? ex({ id: "elt-j-ks", ikon: "rantai", topik: t("kjp.ey.kerja"), judulHtml: esc(t("kjp.j.kerja", { n: angka(ks.length) })), aksi: false,
      isiHtml: `<div class="pnr-daftar kjp-tiga">${ks.map((x) => `<article class="pnr-terap"><header><h3>${bolaHtml(x.kesiapan ?? 0, t("elt.k.kesiapan_n", { n: x.kesiapan ?? 0 }))} ${esc(L(x.nama))} ${rujukHtml(x.sumber_ids)}</h3></header><dl class="pnr-butir">${butirHtml("elt.k.pihak", x.pihak)}${butirHtml("elt.k.bentuk", x.bentuk)}${butirHtml("kjp.k.langkah1", x.langkah_awal)}</dl></article>`).join("")}</div>` }) : "")
    + (pihak.length ? ex({ id: "elt-j-td", ikon: "centang", topik: t("elt.j.ey.td"), judulHtml: esc(t("elt.j.j.td", { n: angka(pihak.reduce((s, k) => s + td[k].length, 0)), m: angka(pihak.length) })), aksi: false,
      isiHtml: `<div class="pnr-daftar kjp-tiga">${pihak.map((k) => `<article class="pnr-terap"><header><h3>${ikon(IK_PELAKU[k] || "orang", 18)} ${esc(lb("elt.pl.", k))}</h3></header><ul class="kjp-daftar">${td[k].map((x) => `<li>${esc(L(x.isi))}${x.waktu ? ` <small>${esc(x.waktu)}</small>` : ""}</li>`).join("")}</ul></article>`).join("")}</div>` }) : "");
}
function isu(el) {
  const a = larik("isu"), celah = larik("celah").map((c) => L(c)), beda = larik("beda_dengan_platform").map((c) => L(c)), nSumber = Object.keys(D.sumber).length;
  if (!a.length && !celah.length && !beda.length && !nSumber) { el.innerHTML = kosongHtml(); return; }
  const per = [...hitung(a, (x) => x.kat)];
  el.innerHTML = (a.length ? ex({ id: "elt-i-isu", ikon: "peringatan", topik: t("elt.i.ey.isu"), judulHtml: esc(t("elt.i.j.isu", { n: angka(a.length), m: angka(per.length) })), aksi: false,
      isiHtml: `<div class="pnr-daftar kjp-tiga">${a.map((x) => `<article class="jm-md-isu"><p class="pnr-tanda">${pilHtml("elt.kat.", x.kat, IK_ISU[x.kat])} ${rujukHtml(x.sumber_ids)}</p><p><b>${esc(L(x.pihak))}</b></p><p>${esc(L(x.ket))}</p></article>`).join("")}</div>` }) : `<div class="rg3-info">${ikon("info", 18)}<p>${esc(t("elt.kosong_isu"))}</p></div>`)
    + (celah.length ? ex({ id: "elt-i-celah", ikon: "tanya", topik: t("elt.i.ey.celah"), judulHtml: esc(t("elt.i.j.celah", { n: angka(celah.length) })), subHtml: esc(t("elt.i.s.celah")), aksi: false, isiHtml: daftarCelah(celah) }) : "")
    + (beda.length ? ex({ id: "elt-i-beda", ikon: "banding", topik: t("elt.i.ey.beda"), judulHtml: esc(t("elt.i.j.beda", { n: angka(beda.length) })), subHtml: esc(t("elt.i.s.beda")), aksi: false, isiHtml: `<ul class="kjp-daftar">${beda.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` }) : "")
    + (nSumber ? ex({ id: "elt-i-src", ikon: "buku", topik: t("elt.i.ey.src"), judulHtml: esc(t("elt.i.j.src", { n: angka(nSumber) })), aksi: false, isiHtml: `<details class="an-cara"><summary>${ikon("daftar", 16)}${esc(t("elt.i.buka_src"))}</summary>${sumberSemuaHtml()}</details>` }) : "");
}
export function mulai(el, k) { if (!D.l) { el.innerHTML = kosongHtml(); return; } ({ riset, isu }[k] || pelaku)(el); }
