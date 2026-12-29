/* /pasar: pusat data pasar. Peta proyek per provinsi, capaian target bauran, harga teknologi, harga karbon, dan kurs.
   Data: /data/pasar.json (scripts/pipa/pasar.mjs). */
import { t, angka, tanggal, bahasa } from "/i18n.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { esc, ikon, nanti, galatHtml } from "/inti/umum.js";
import { exHtml, pilihHtml } from "/inti/komponen.js";
import { tabHalaman } from "/inti/tab_halaman.js";
import { garisSvg, tabel } from "/info_hijau.js";
import { petaKoroplet, pasangPeta } from "/peta_koroplet.js";

const isi = document.getElementById("isi"), S = { peta: "terpasang" };
let D = null;
const L = (o) => o?.[bahasa()] || o?.en || o?.id || "";
const sumberHtml = (s) => `<p class="pr-src">${esc(t("pr.sumber"))}: ${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.judul)}</a>` : esc(s.judul)}, ${esc(s.penerbit)}</p>`;
const bulanTeks = (x) => {
  const y = Math.floor(x + 0.001), m = Math.round((x - y) * 12);
  return new Intl.DateTimeFormat(bahasa(), { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m, 1)));
};
const bulanX = (b) => Number(b.slice(0, 4)) + (Number(b.slice(5, 7)) - 1) / 12;

function kpiHtml() {
  const b = D.bauran[0], m = D.modul.titik.at(-1), p = D.baterai.titik.at(-1), k = D.karbon.titik.at(-1), u = D.kurs.terakhir;
  const baris = [
    ["petir", "pr.k.kapasitas", `${angka(D.kapasitas_gw.nilai, { desimal: 1 })} GW`, `${D.kapasitas_gw.tahun}, ${D.kapasitas_gw.sumber.penerbit}, ${D.kapasitas_gw.sumber.judul}`],
    ["grafik", "pr.k.bauran", `${angka(b.kini, { desimal: 2 })}%`, `${b.kini_tahun}, ${b.pembanding.judul}`],
    ["tek-surya", "pr.k.modul", `US$${angka(m.y, { desimal: 2 })}/W`, `${m.x}, ${D.modul.sumber.penerbit}`],
    ["baterai", "pr.k.baterai", `US$${angka(p.y)}/kWh`, `${p.x}, ${D.baterai.sumber.penerbit}`],
    ["karbon", "pr.k.karbon", `Rp${angka(k.nilai)}/tCO2e`, `${bulanTeks(bulanX(k.bulan))}, ${D.karbon.sumber.penerbit}`],
    ["transaksi", "pr.k.kurs", `Rp${angka(u.nilai)}`, `${tanggal(u.tanggal)}, ${D.kurs.sumber.penerbit}`],
  ];
  return `<dl class="pr-kpi">${baris.map(([ik, l, v, s]) => `<div><dt>${ikon(ik, 18)}<span>${esc(t(l))}</span></dt><dd>${esc(v)}</dd><small>${esc(s)}</small></div>`).join("")}</dl>`;
}

/* ---------- peta per provinsi: angka resmi ESDM atau proyek terlacak situs ---------- */
const BATAS = [100, 250, 500, 1000], PETA = ["terpasang", "panas_bumi", "semua", "beroperasi", "konstruksi"];
const resmi = () => D.resmi[S.peta];
function barisProv() {
  if (resmi()) return Object.entries(resmi().per_prov).map(([kode, x]) => ({ kode, nama: x.nama, mw: x.mw }));
  const pilih = S.peta === "semua" ? ["beroperasi", "konstruksi"] : [S.peta];
  return Object.entries(D.proyek.per_prov)
    .map(([kode, x]) => ({ kode, nama: x.nama || t("pr.p.tanpa"), n: pilih.reduce((s, k) => s + x[k].n, 0), mw: pilih.reduce((s, k) => s + x[k].mw, 0) }))
    .filter((r) => r.n);
}
async function muatPeta() {
  const el = document.getElementById("prPeta"), B = barisProv(), R = resmi();
  const n = B.reduce((s, r) => s + (r.n || 0), 0), mw = B.reduce((s, r) => s + r.mw, 0), kosong = t(R ? "pr.p.tanpa_data" : "pr.p.kosong");
  const sub = R ? t("pr.p.sub_resmi", { th: R.tahun, mw: angka(mw) }) : t("pr.p.sub", { n: angka(n), mw: angka(mw) });
  el.innerHTML = `${pilihHtml({ id: "prJenis", ikon: "peta", label: t("pr.p.tampil"), nilai: S.peta, opsi: PETA.map((k) => [k, t("pr.m." + k)]) })}
    <div class="pr-dua">${exHtml({ judulHtml: esc(t("pr.m." + S.peta)), subHtml: esc(sub), isiHtml: `<div class="kb-badan"><div id="prKoro"></div>${R ? sumberHtml(R.sumber) : ""}</div>` })}<div id="prTabel"></div></div>`;
  tabel(document.getElementById("prTabel"), {
    kolom: [
      { label: t("pr.p.prov"), v: (r) => r.nama, f: (r) => (r.kode === "-" ? esc(r.nama) : `<a href="/wilayah/${encodeURIComponent(r.kode)}">${esc(r.nama)}</a>`) },
      ...(R ? [] : [{ label: t("pr.p.n"), num: true, v: (r) => r.n, f: (r) => angka(r.n) }]),
      { label: t("pr.p.mw"), num: true, v: (r) => r.mw, f: (r) => angka(r.mw) },
    ], baris: B, urutAwal: R ? 1 : 2,
  });
  const w = document.getElementById("prKoro"), satuan = t("pr.p.n").toLowerCase(), nama = new Map(B.map((r) => [r.kode, r.nama]));
  const data = new Map(B.map((r) => [r.kode, { kelas: BATAS.filter((b) => r.mw >= b).length, tip: `${r.nama}: ${angka(r.mw)} MW${R ? "" : `, ${angka(r.n)} ${satuan}`}` }]));
  const legenda = [`< ${angka(BATAS[0])} MW`, ...BATAS.map((b) => `≥ ${angka(b)} MW`)].map((teks, i) => ({ kelas: "inf-k" + i, teks })).concat({ kelas: "inf-kx", teks: kosong });
  w.innerHTML = await petaKoroplet({ data, nama: (k) => nama.get(k) || kosong, label: t("pr.p.peta"), legenda });
  pasangPeta(w, (k) => { location.href = "/wilayah/" + encodeURIComponent(k); });
}

/* ---------- target ---------- */
function targetHtml(x) {
  const m = Math.max(x.nilai, x.kini) * 1.05, w = (v) => ((v / m) * 100).toFixed(2), s = x.nilai - x.kini;
  const capai = t("pr.t.kini", { th: x.kini_tahun, n: angka(x.kini, { desimal: 2 }) }), sasaran = t("pr.t.target", { th: x.tahun, n: angka(x.nilai, { desimal: 1 }) });
  return `<li><p><b>${esc(L(x.nama))}</b></p><svg viewBox="0 0 100 10" preserveAspectRatio="none" role="img" aria-label="${esc(capai)}, ${esc(sasaran)}"><rect class="pr-sisa" width="${esc(w(x.nilai))}" height="10"/><rect class="pr-capai" width="${esc(w(x.kini))}" height="10"/></svg>
    <p class="pr-baris"><span>${esc(capai)}</span><span>${esc(s > 0 ? t("pr.t.kurang", { n: angka(s, { desimal: 1 }) }) : t("pr.t.lewat"))}</span><span>${esc(sasaran)}</span></p>
    <p class="pr-src">${esc(t("pr.sumber"))}: <a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.dokumen)}</a>, <a href="${esc(x.pembanding.url)}" target="_blank" rel="noopener noreferrer">${esc(x.pembanding.judul)}</a></p></li>`;
}
function muatTarget() {
  document.getElementById("prTarget").innerHTML = exHtml({ judulHtml: esc(t("pr.t.j")), subHtml: esc(t("pr.t.sub")), isiHtml: `<div class="kb-badan"><ul class="pr-target">${D.bauran.map((x) => targetHtml(x)).join("")}</ul><p><a class="jm-tbl" href="/target"><span>${esc(t("pr.t.lagi"))}</span></a></p></div>` });
}

/* ---------- harga dan kurs ---------- */
const GRAF = [["modul", "pr.h.modul", "pr.h.dunia_d", "ih-s1"], ["baterai", "pr.h.baterai", "pr.h.dunia_d", "ih-s6"], ["karbon", "pr.h.karbon", "pr.h.karbon_d", "ih-s2"], ["kurs", "pr.h.kurs", "pr.h.kurs_d", "ih-s7"]];
function muatHarga() {
  document.getElementById("prHarga").innerHTML = `<div class="pr-dua">${GRAF.map(([k, j, d]) => exHtml({ judulHtml: esc(t(j)), subHtml: esc(t(d)), isiHtml: `<div class="kb-badan"><div id="prG-${esc(k)}"></div>${sumberHtml(D[k].sumber)}</div>` })).join("")}</div><p><a class="jm-tbl" href="/rantai-global#harga">${esc(t("pr.h.lagi"))}</a></p>`;
  for (const [k, j, , kelas] of GRAF) {
    const el = document.getElementById("prG-" + k), bulanan = k === "karbon" || k === "kurs";
    const p = bulanan ? (D[k].bulanan || D[k].titik).map((x) => ({ x: bulanX(x.bulan), y: x.nilai })) : D[k].titik;
    el.innerHTML = garisSvg({ el, seri: [{ id: k, kelas, label: t(j), titik: p }], satuan: k === "kurs" ? "Rp" : D[k].satuan, label: t(j), xTick: [p[0].x, p[Math.floor(p.length / 2)].x, p.at(-1).x], xTeks: bulanan ? bulanTeks : String });
  }
}

function gambar() {
  isi.innerHTML = `${kpiHtml()}<div id="prTab"></div><div id="prPeta" class="kb-isi"></div><div id="prTarget" class="kb-isi" hidden></div><div id="prHarga" class="kb-isi" hidden></div>`;
  tabHalaman("prTab", {
    label: "pr.tab.label", judul: "pr.title",
    tab: [
      { k: "peta", ikon: "peta", teks: "pr.tab.peta", panel: "prPeta", muat: muatPeta },
      { k: "target", ikon: "grafik", teks: "pr.tab.target", panel: "prTarget", muat: muatTarget },
      { k: "harga", ikon: "transaksi", teks: "pr.tab.harga", panel: "prHarga", muat: muatHarga },
    ],
  });
}
isi.addEventListener("change", (e) => { if (e.target.id === "prJenis") { S.peta = e.target.value; nanti(muatPeta); } });
document.addEventListener("jm:bahasa", () => D && nanti(gambar));

await mulaiHalaman();
try {
  const r = await fetch("/data/pasar.json");
  if (!r.ok) throw new Error(String(r.status));
  D = await r.json();
  gambar();
} catch (e) { isi.innerHTML = galatHtml("umum", true); }
