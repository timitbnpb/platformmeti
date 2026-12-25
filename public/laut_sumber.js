/* /energi-laut, tab Sumber daya. Bagian "ombak": potensi nasional menurut jenisnya, peta dan tabel lokasi, pola musiman, banding dunia.
   Bagian "lain": arus laut, pasang surut, panas laut, dan beda kadar garam. Potensi teoritis, teknis, dan praktis tidak pernah dijumlah. */
import { D, t, angka, ex, esc, ikon, L, nf, ada, larik, hitung, pilHtml, pilJenisHtml, lb, rujukHtml, buktiPilHtml, belumHtml, kosongHtml, tabel, lukis, provHtml, saringHtml, pasangSaring, IK_JENIS } from "/laut_umum.js";
import { geoProvinsi, jalurPerProvinsi, BATAS_ID } from "/inti/peta_indonesia.js";
import { gambarHtml } from "/laut_gambar.js";

const IK_COCOK = { jaringan: "sistem-listrik", "pulau-kecil": "desa", desalinasi: "air-energi", pelabuhan: "kapal", budidaya: "bioenergi", wisata: "kompas" };
const W = 720, H = 276;
let cocok = "";

async function peta(el) {
  const g = await geoProvinsi(); if (!g || !el.isConnected) { el.hidden = true; return; }
  const [[x0, y0], [x1, y1]] = BATAS_ID, X = (lng) => ((lng - x0) / (x1 - x0)) * W, Y = (lat) => ((y1 - lat) / (y1 - y0)) * H;
  const om = larik("gelombang.lokasi").filter((l) => ada(l.lat) && ada(l.lng)), maks = Math.max(...om.map((l) => l.kw_per_m || 0), 1);
  const titikHtml = (l, kelas, r, tip) => `<circle class="${esc(kelas)}" cx="${Number(X(l.lng).toFixed(1))}" cy="${Number(Y(l.lat).toFixed(1))}" r="${Number(r.toFixed(1))}"><title>${esc(tip)}</title></circle>`;
  const lain = larik("lain").flatMap((x) => (x.lokasi || []).filter((l) => ada(l.lat) && ada(l.lng)).map((l) => titikHtml(l, "elt-t elt-t-" + (IK_JENIS[x.jenis] ? x.jenis : "lain"), 5, `${L(l.nama)}: ${lb("elt.jn.", x.jenis)}`)));
  const jenisPeta = ["gelombang", ...new Set(larik("lain").filter((x) => x.lokasi?.length).map((x) => x.jenis))];
  el.innerHTML = `<svg class="jm-gx elt-peta" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t("elt.s.peta_label", { n: angka(om.length) }))}"><g class="elt-prov">${jalurPerProvinsi(g, W, H).map((d) => `<path d="${esc(d.d)}"/>`).join("")}</g>${om.map((l) => titikHtml(l, "elt-t elt-t-gelombang", 3 + 7 * Math.sqrt((l.kw_per_m || 0) / maks), `${L(l.nama)}: ${ada(l.kw_per_m) ? nf(l.kw_per_m, 1) + " kW/m" : t("kjp.belum")}`)).join("")}${lain.join("")}</svg>
    <ul class="ih-leg">${jenisPeta.map((j) => `<li><i class="ih-sw elt-sw-${esc(IK_JENIS[j] ? j : "lain")}"></i>${esc(lb("elt.jn.", j))}</li>`).join("")}</ul><p class="jm-bantu">${esc(t("elt.s.peta_ket"))}</p>`;
}
function tabelLokasi(el) {
  const baris = larik("gelombang.lokasi").filter((l) => !cocok || l.cocok_untuk?.includes(cocok));
  tabel(el.querySelector("#elt-s-tab"), { satuan: "elt.sat.lokasi", per: 8, urutAwal: 1, menurun: true, kolom: [
    { label: t("elt.c.lokasi"), v: (l) => L(l.nama), f: (l) => `<span class="rg3-idk"><b>${esc(L(l.nama))}</b><small>${provHtml(l.prov)}</small></span>` },
    { label: t("elt.c.daya"), num: true, v: (l) => l.kw_per_m ?? -1, f: (l) => (ada(l.kw_per_m) ? `<b>${esc(nf(l.kw_per_m, 1))}</b>` : belumHtml()) },
    { label: t("elt.c.tinggi"), num: true, v: (l) => l.hs_m ?? -1, f: (l) => (ada(l.hs_m) ? esc(nf(l.hs_m, 2)) : belumHtml()) },
    { label: t("elt.c.periode"), num: true, v: (l) => l.periode_s ?? -1, f: (l) => (ada(l.periode_s) ? esc(nf(l.periode_s, 1)) : belumHtml()) },
    { label: t("elt.c.musim"), v: (l) => L(l.musim), f: (l) => `<span class="rg3-teks">${esc(L(l.musim))}</span>` },
    { label: t("elt.c.cocok"), v: (l) => (l.cocok_untuk || []).join(), f: (l) => `<span class="elt-baris">${(l.cocok_untuk || []).map((c) => pilHtml("elt.cocok.", c, IK_COCOK[c])).join("")}</span>` },
    { label: t("elt.c.bukti"), v: (l) => l.tingkat_bukti, f: (l) => `${buktiPilHtml(l.tingkat_bukti)} ${rujukHtml(l.sumber_ids)}` },
  ], baris });
}
const BULAN = () => Array.from({ length: 12 }, (_, i) => new Intl.DateTimeFormat(document.documentElement.lang || "id", { month: "short" }).format(new Date(2024, i, 1)));

function ombak(el) {
  const nas = larik("gelombang.nasional"), lok = larik("gelombang.lokasi"), mus = larik("musiman"), dn = larik("dunia_banding");
  if (!nas.length && !lok.length) { el.innerHTML = kosongHtml(); return; }
  const terbaik = [...lok].filter((l) => ada(l.kw_per_m)).sort((a, b) => b.kw_per_m - a.kw_per_m)[0], per = hitung(lok, (l) => l.cocok_untuk || []);
  el.innerHTML = [
    nas.length ? ex({ id: "elt-s-nas", ikon: "air-energi", topik: t("elt.s.ey.nas"), judulHtml: esc(t("elt.s.j.nas", { n: angka(nas.length) })), subHtml: esc(t("elt.s.s.nas")), isiHtml: `<div id="elt-s-nast"></div>` }) : "",
    lok.length ? ex({ id: "elt-s-lok", ikon: "peta", topik: t("elt.s.ey.lok"), judulHtml: esc(terbaik ? t("elt.s.j.lok", { n: angka(lok.length), nama: L(terbaik.nama), v: nf(terbaik.kw_per_m, 1) }) : t("elt.s.j.lok0", { n: angka(lok.length) })), subHtml: esc(t("elt.s.s.lok")),
      isiHtml: `<div id="elt-s-peta" class="elt-peta-w"></div>${saringHtml("elt-s-f", t("elt.s.saring"), [["", t("elt.semua"), lok.length, "daftar2"], ...[...per].map(([k, n]) => [k, lb("elt.cocok.", k), n, IK_COCOK[k]])], cocok)}<div id="elt-s-tab"></div>` }) : "",
    mus.length ? ex({ id: "elt-s-mus", ikon: "kalender", topik: t("elt.s.ey.mus"), judulHtml: esc(t("elt.s.j.mus", { n: angka(mus.length) })), subHtml: esc(t("elt.s.s.mus")), isiHtml: `<div id="elt-s-musg"></div>` }) : "",
    dn.length ? ex({ id: "elt-s-dn", ikon: "globe", topik: t("elt.s.ey.dn"), judulHtml: esc(terbaik ? t("elt.s.j.dn", { v: nf(terbaik.kw_per_m, 1), a: nf(Math.max(...dn.map((x) => x.kw_per_m || 0)), 1) }) : t("elt.s.j.dn0")), subHtml: esc(t("elt.s.s.dn")), isiHtml: `<div id="elt-s-dng"></div><ul class="elt-ket">${dn.map((x) => `<li><b>${esc(L(x.negara))}</b> ${esc(L(x.ket))} ${rujukHtml(x.sumber_ids)}</li>`).join("")}</ul>` }) : "",
  ].join("");
  if (nas.length) tabel(el.querySelector("#elt-s-nast"), { satuan: "elt.sat.angka", per: 8, urutAwal: 2, menurun: true, kolom: [
    { label: t("elt.c.jenis_pot"), v: (x) => x.jenis, f: (x) => pilHtml("elt.pot.", x.jenis) },
    { label: "GW", num: true, v: (x) => x.gw ?? -1, f: (x) => (ada(x.gw) ? `<b>${esc(nf(x.gw))}</b>` : belumHtml()) },
    { label: t("elt.c.tahun"), num: true, v: (x) => x.tahun || 0, f: (x) => esc(x.tahun ?? "-") },
    { label: t("elt.c.metode"), v: (x) => L(x.metode), f: (x) => `<span class="rg3-teks">${esc(L(x.metode))}</span>` },
    { label: t("elt.c.bukti"), v: (x) => x.tingkat_bukti, f: (x) => `${buktiPilHtml(x.tingkat_bukti)} ${rujukHtml(x.sumber_ids)}` },
  ], baris: nas });
  if (lok.length) { tabelLokasi(el); peta(el.querySelector("#elt-s-peta")); pasangSaring(el, "elt-s-f", (k) => { cocok = k; tabelLokasi(el); }); }
  if (mus.length) { const bl = BULAN(); lukis(el.querySelector("#elt-s-musg"), "panel", { seri: mus.map((m, i) => ({ k: "s" + i, nama: L(m.wilayah) })), baris: bl.map((b, j) => ({ label: b, ...Object.fromEntries(mus.map((m, i) => ["s" + i, m.kw_per_m_bulan?.[j] ?? null])) })) }, { judul: t("elt.s.j.mus", { n: angka(mus.length) }), satuan: "kW/m", d: 1 }); }
  if (dn.length) lukis(el.querySelector("#elt-s-dng"), "batang", { baris: [...dn.map((x) => ({ label: L(x.negara), v: x.kw_per_m })), ...(terbaik ? [{ label: t("elt.s.id_terbaik", { nama: L(terbaik.nama) }), v: terbaik.kw_per_m }] : [])].sort((a, b) => b.v - a.v), ringkas: terbaik ? { nilai: terbaik.kw_per_m } : undefined }, { judul: t("elt.s.ey.dn"), satuan: "kW/m", d: 1 });
}
function lain(el) {
  const a = larik("lain");
  if (!a.length) { el.innerHTML = kosongHtml(); return; }
  const tigaHtml = (x) => `<dl class="pnr-angka elt-tiga">${["teoritis", "teknis", "praktis"].map((k) => `<div><dd>${ada(x[k + "_gw"]) ? `<b>${esc(nf(x[k + "_gw"]))}</b> GW` : esc(t("kjp.belum"))}</dd><dt>${esc(t("elt.pot." + k))}</dt></div>`).join("")}</dl>`;
  el.innerHTML = `<div class="rg3-info">${ikon("info", 18)}<p>${esc(t("elt.s.lain_info"))}</p></div>` + a.map((x) => ex({ id: "elt-l-" + x.jenis, ikon: IK_JENIS[x.jenis] || "air-energi", topik: lb("elt.jn.", x.jenis), judulHtml: esc(ada(x.praktis_gw) ? t("elt.s.j.lain", { j: lb("elt.jn.", x.jenis), v: nf(x.praktis_gw) }) : t("elt.s.j.lain0", { j: lb("elt.jn.", x.jenis) })), aksi: false,
    isiHtml: `<div class="elt-dua">${gambarHtml(x.jenis, "", t("elt.g.label", { nama: lb("elt.jn.", x.jenis) }))}<div><p class="elt-cara">${esc(lb("elt.cara.", x.jenis))}</p>${tigaHtml(x)}</div></div><p class="elt-prosa">${esc(L(x.ket))} ${rujukHtml(x.sumber_ids)}</p>${x.lokasi?.length ? `<h3 class="kjp-h3">${esc(t("elt.s.lokasi_n", { n: angka(x.lokasi.length) }))}</h3><ul class="elt-ket">${x.lokasi.map((l) => `<li><b>${esc(L(l.nama))}</b> <small>${provHtml(l.prov)}</small> ${esc(L(l.ukuran))} ${rujukHtml(l.sumber_ids)}</li>`).join("")}</ul>` : ""}` })).join("");
}
export function mulai(el, k) { if (!D.l) { el.innerHTML = kosongHtml(); return; } (k === "lain" ? lain : ombak)(el); }
