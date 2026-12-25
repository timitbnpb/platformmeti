/* /energi-laut, tab Proyek. Bagian "indonesia": semua prototipe, uji, dan rencana yang bisa dibuktikan. Bagian "dunia": pembangkit dan pusat uji,
   termasuk yang berhenti beserta pelajarannya. Bagian "linimasa": tonggak per tahun. Daftar ini pilihan yang terbukti, bukan sampel:
   tidak dipakai untuk menghitung rasio keberhasilan. */
import { D, t, angka, ex, esc, ikon, L, nf, ada, larik, hitung, lb, rujukHtml, belumHtml, kosongHtml, tabel, provHtml, orgHtml, siapTautan, naikkan, saringHtml, pasangSaring, benderaHtml, pilStatusHtml, pilJenisHtml } from "/laut_umum.js";

const S = { indonesia: "", dunia: "" };
const opsiStatus = (a) => [["", t("elt.semua"), a.length, "daftar2"], ...[...hitung(a, (p) => p.status)].sort((x, y) => y[1] - x[1]).map(([k, n]) => [k, lb("elt.st.", k), n])];

function tabelId(el) {
  tabel(el.querySelector("#elt-p-idt"), { satuan: "jm.pag.u.proyek", per: 8, urutAwal: 2, menurun: true, kolom: [
    { label: t("elt.c.proyek"), v: (p) => L(p.nama), f: (p) => `<span class="rg3-idk"><b>${esc(L(p.nama))}</b> ${rujukHtml(p.sumber_ids)}<small>${esc(L(p.lokasi))}${p.prov ? ", " + provHtml(p.prov) : ""}</small></span>` },
    { label: t("elt.c.jenis"), v: (p) => p.jenis, f: (p) => pilJenisHtml(p.jenis) },
    { label: t("elt.c.tahun"), num: true, v: (p) => p.tahun || 0, f: (p) => esc(p.tahun ?? "-") },
    { label: "kW", num: true, v: (p) => p.kapasitas_kw ?? -1, f: (p) => (ada(p.kapasitas_kw) ? `<b>${esc(nf(p.kapasitas_kw))}</b>` : belumHtml()) },
    { label: t("elt.c.pelaku"), v: (p) => (p.pelaku || []).join(), f: (p) => `<span class="rg3-teks">${esc((p.pelaku || []).join(", "))}</span>${p.org_id?.length ? `<span class="elt-baris">${p.org_id.map((i) => orgHtml(i)).join("")}</span>` : ""}` },
    { label: t("elt.c.status"), v: (p) => p.status, f: (p) => pilStatusHtml(p.status) },
    { label: t("elt.c.hasil"), v: (p) => L(p.hasil), f: (p) => `<span class="rg3-teks">${esc(L(p.hasil))}</span>` },
  ], baris: larik("indonesia").filter((p) => !S.indonesia || p.status === S.indonesia) });
  siapTautan("org", "provinsi").then(() => naikkan(el));
}
function indonesia(el) {
  const a = larik("indonesia");
  if (!a.length) { el.innerHTML = kosongHtml(); return; }
  const jalan = a.filter((p) => p.status === "beroperasi").length, th = a.map((p) => p.tahun).filter(ada);
  el.innerHTML = ex({ id: "elt-p-id", ikon: "wilayah", topik: t("elt.p.ey.id"), judulHtml: esc(t("elt.p.j.id", { n: angka(a.length), j: angka(jalan), a: th.length ? Math.min(...th) : t("kjp.belum"), b: th.length ? Math.max(...th) : t("kjp.belum") })), subHtml: esc(t("elt.p.s.id")),
    isiHtml: `${saringHtml("elt-p-idf", t("elt.p.saring"), opsiStatus(a), S.indonesia)}<div id="elt-p-idt"></div><div class="rg3-info">${ikon("info", 18)}<p>${esc(t("elt.r.tanpa_statistik"))}</p></div>` });
  tabelId(el); pasangSaring(el, "elt-p-idf", (k) => { S.indonesia = k; tabelId(el); });
}
function tabelDunia(el) {
  const tek = new Map(larik("teknologi").map((x) => [x.id, L(x.nama)]));
  tabel(el.querySelector("#elt-p-dnt"), { satuan: "jm.pag.u.proyek", per: 8, urutAwal: 3, menurun: true, kolom: [
    { label: t("elt.c.proyek"), v: (p) => p.nama, f: (p) => `<span class="rg3-idk"><b>${esc(p.nama)}</b> ${rujukHtml(p.sumber_ids)}<small class="rg3-neg">${benderaHtml(p.iso2, 18)}<span>${esc(L(p.negara))}</span></small></span>` },
    { label: t("elt.c.teknologi"), v: (p) => p.teknologi, f: (p) => esc(tek.get(p.teknologi) || lb("elt.tek.", p.teknologi)) },
    { label: "MW", num: true, v: (p) => p.mw ?? -1, f: (p) => (ada(p.mw) ? `<b>${esc(nf(p.mw))}</b>` : belumHtml()) },
    { label: t("elt.c.masa"), num: true, v: (p) => p.tahun_mulai || 0, f: (p) => esc(`${p.tahun_mulai ?? "?"}${p.tahun_berhenti ? " - " + p.tahun_berhenti : ""}`) },
    { label: t("elt.c.status"), v: (p) => p.status, f: (p) => pilStatusHtml(p.status) },
    { label: t("elt.c.pelajaran"), v: (p) => L(p.pelajaran), f: (p) => `<span class="rg3-teks">${esc(L(p.pelajaran))}</span>` },
  ], baris: larik("dunia").filter((p) => !S.dunia || p.status === S.dunia) });
}
function dunia(el) {
  const a = larik("dunia");
  if (!a.length) { el.innerHTML = kosongHtml(); return; }
  const henti = a.filter((p) => p.status === "berhenti").length, jalan = a.filter((p) => p.status === "beroperasi").length;
  el.innerHTML = ex({ id: "elt-p-dn", ikon: "globe", topik: t("elt.p.ey.dn"), judulHtml: esc(t("elt.p.j.dn", { n: angka(a.length), h: angka(henti), j: angka(jalan) })), subHtml: esc(t("elt.p.s.dn")),
    isiHtml: `${saringHtml("elt-p-dnf", t("elt.p.saring"), opsiStatus(a), S.dunia)}<div id="elt-p-dnt"></div>` });
  tabelDunia(el); pasangSaring(el, "elt-p-dnf", (k) => { S.dunia = k; tabelDunia(el); });
}
function linimasa(el) {
  const a = larik("linimasa").filter((x) => ada(x.tahun)).sort((x, y) => x.tahun - y.tahun);
  if (!a.length) { el.innerHTML = kosongHtml(); return; }
  el.innerHTML = ex({ id: "elt-p-tl", ikon: "linimasa", topik: t("elt.p.ey.tl"), judulHtml: esc(t("elt.p.j.tl", { n: angka(a.length), a: a[0].tahun, b: a.at(-1).tahun })), aksi: false,
    isiHtml: `<ol class="jm-md-tl">${a.map((x) => `<li class="jm-md-tl-i"><div class="jm-md-tl-t"><b>${esc(x.tahun)}</b> ${rujukHtml(x.sumber_ids)}</div><p>${esc(L(x.teks))}</p></li>`).join("")}</ol>` });
}
export function mulai(el, k) { if (!D.l) { el.innerHTML = kosongHtml(); return; } ({ dunia, linimasa }[k] || indonesia)(el); }
