/* /pengetahuan: delapan buku pengetahuan, tiap poin berstatus periksa dan bersumber. Data: /data/pengetahuan/<buku>.json (poin 1-50), dimuat per buku; pencarian memuat semuanya.
   Lima buku punya jilid lanjutan (<buku>-lanjut.json, poin 51-150, dengan langkah kerja) dan figurnya (figur/<buku>-lanjut.json); keduanya digabung di muat() dan figur().
   Tab Grafik: diagram dan kartu analisis buku itu (/data/pengetahuan/figur/<buku>.json); poin yang punya grafik menampilkannya saat dibuka. Kartu dimuat saat hampir terlihat. */
import { t, angka, bahasa, tanggal } from "/i18n.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { esc, ikon, nanti, galatHtml, kosongHtml, hantuHtml } from "/inti/umum.js";
import { cariHtml, exHtml, hitungHtml, pilihHtml } from "/inti/komponen.js";
import { diagramHtml } from "/inti/diagram.js";
import { periksaHtml, pasangPeriksa } from "/inti/daftar_periksa.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";

const BUKU = [["rumah-tangga", "beranda"], ["usaha", "industri"], ["investor", "transaksi"], ["kebijakan", "palu"], ["talenta", "akademi"], ["teknisi", "tek-listrik"], ["desa", "desa"], ["pemasok", "rantai"]], LANJUT = new Set(["kebijakan", "talenta", "teknisi", "desa", "pemasok"]);
const STATUS = ["sesuai", "saran", "belum"], PIL = { saran: "", belum: "warn" }, isi = document.getElementById("isi"), SIMPAN = new Map();
const PER = 20, KOSONG = () => ({ q: "", tema: "", st: "", hal: 1, tab: "poin" });
let kini = BUKU[0][0], S = KOSONG();
const L = (o) => (typeof o === "string" ? o : o?.[bahasa()] || o?.id || "");
const aman = (u) => (/^(https:\/\/|\/(?!\/))/.test(u || "") ? u : "");
/* "dikoreksi" adalah jejak kerja redaksi: teksnya sudah sesuai sumber, jadi tampil sebagai "sesuai" tanpa catatan */
const baku = (d) => { for (const b of d.butir ?? []) if (b.periksa === "dikoreksi") { b.periksa = "sesuai"; b.catatan = null; } return d; };
const ambil = (k) => { if (!SIMPAN.has(k)) SIMPAN.set(k, fetch(`/data/pengetahuan/${k}.json`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).then(baku).catch((e) => { SIMPAN.delete(k); throw e; })); return SIMPAN.get(k); };
const muat = async (k) => { const [a, b] = await Promise.all([ambil(k), LANJUT.has(k) && ambil(k + "-lanjut")]); return b ? { ...a, tema: [...a.tema, ...b.tema], butir: [...a.butir, ...b.butir] } : a; };
const FK = { analisis: [], poin: {}, diagram: [] }, figur = async (k) => { const [a, b] = await Promise.all([k, LANJUT.has(k) && k + "-lanjut"].map((x) => (x ? ambil("figur/" + x).catch(() => FK) : FK))); // figur pelengkap: gagal dimuat tidak menghalangi poin
  const dg = {}; for (const g of b.diagram) for (const p of g.poin) (dg[p] ??= []).push(g);
  return { analisis: a.analisis, lanjut: b, diagram: a.diagram, poin: { ...b.poin, ...a.poin }, dg }; };
const TAB = ["grafik", "periksa"]; // tab selain poin, sekaligus akhiran hash
const FIG = {}; // buku -> figurnya: poin ke analisis (poin) dan poin ke diagram (dg)
const adaFig = (k, p) => !!(FIG[k]?.poin[p] || FIG[k]?.dg[p]);
const pasangKartu = (el) => import("/inti/analisis_kartu.js").then((m) => m.kartuAnalisis(el.dataset.an, el, { ringkas: true }));
const PANTAU = new IntersectionObserver((a) => { for (const x of a) if (x.isIntersecting) { PANTAU.unobserve(x.target); pasangKartu(x.target); } }, { rootMargin: "500px 0px" });
const sumberHtml = (s) => `<li><a href="${esc(aman(s.url))}" target="_blank" rel="noopener noreferrer">${esc(s.nama)}</a>, ${esc(s.tanggal.length === 10 ? tanggal(s.tanggal) : s.tanggal)}</li>`;
const poinHtml = (b, k) => `<details class="pg-poin" id="${esc(k)}-${esc(b.k)}"><summary><span class="pg-n">${angka(b.n)}</span><span class="pg-j">${esc(L(b.judul))}${adaFig(k, b.k) ? `<span class="pg-adagr" title="${esc(t("pgt.ada_grafik"))}">${ikon("grafik", 16)}<span class="sr">${esc(t("pgt.ada_grafik"))}</span></span>` : ""}</span>${b.periksa in PIL ? `<span class="jm-pil ${PIL[b.periksa] ? "jm-pil-" + esc(PIL[b.periksa]) : ""}">${esc(t("pgt.st." + b.periksa))}</span>` : ""}</summary>
  <div class="pg-badan"><p>${esc(L(b.isi))}</p>${b.langkah?.length ? `<div><h4>${esc(t("pgt.langkah"))}</h4><ol class="pg-langkah">${b.langkah.map((x) => `<li>${esc(L(x))}</li>`).join("")}</ol></div>` : ""}${FIG[k]?.dg[b.k] ? `<div class="pg-gr" data-dg="${esc(b.k)}" data-buku="${esc(k)}"></div>` : ""}${FIG[k]?.poin[b.k] ? `<div class="pg-gr" data-an="${esc(FIG[k].poin[b.k])}"></div>` : ""}${b.catatan && L(b.catatan) ? `<p class="pg-catatan"><b>${esc(t("pgt.cat." + b.periksa))}</b> ${esc(L(b.catatan))}</p>` : ""}
  ${b.sumber.length ? `<div><h4>${esc(t("jm.sumber"))}</h4><ul class="pg-sumber">${b.sumber.map((s) => sumberHtml(s)).join("")}</ul></div>` : ""}
  <p class="kb-lanjut">${b.tautan.map((x) => `<a class="jm-tbl jm-tbl-kecil" href="${esc(aman(x.href))}"><span>${esc(L(x.label))}</span></a>`).join("")}<button type="button" class="jm-tbl jm-tbl-kecil" data-salin="${esc(k)}-${esc(b.k)}">${ikon("bagikan", 16)}<span>${esc(t("pgt.salin"))}</span></button></p></div></details>`;
const tabelHtml = (x) => exHtml({ tingkat: "h3", judulHtml: esc(L(x.judul)), isiHtml: `<div class="jm-gulir"><table class="jm-tabel"><thead><tr>${x.kolom.map((c) => `<th scope="col">${esc(L(c))}</th>`).join("")}</tr></thead><tbody>${x.baris.map((r) => `<tr>${r.map((s, i) => `<td data-label="${esc(L(x.kolom[i]))}">${esc(L(s))}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
  <div class="pg-kakitabel">${x.catatan && L(x.catatan) ? `<p>${esc(L(x.catatan))}</p>` : ""}${x.sumber.length ? `<ul class="pg-sumber">${x.sumber.map((s) => sumberHtml(s)).join("")}</ul>` : ""}</div>` });
const cocok = (b, q) => q.every((w) => (L(b.judul) + " " + L(b.isi) + " " + (b.langkah ?? []).map((x) => L(x)).join(" ")).toLowerCase().includes(w));
// urut tema dulu, supaya halaman tidak memecah urutan yang tampil
const saring = (d, q) => d.tema.flatMap((x) => d.butir.filter((b) => b.tema === x.k && (!S.tema || x.k === S.tema) && (!S.st || b.periksa === S.st) && cocok(b, q)));
const kelompokHtml = (d, bs) => d.tema.map((x) => { const y = bs.filter((b) => b.tema === x.k); return y.length ? `<section class="pg-tema"><h3>${esc(L(x.nama))}</h3>${y.map((b) => poinHtml(b, d.k)).join("")}</section>` : ""; }).join("");

async function daftar() {
  const w = document.getElementById("pgDaftar"), q = S.q.toLowerCase().split(/\s+/).filter(Boolean), kunci = JSON.stringify([kini, S, bahasa()]);
  w.dataset.kunci = kunci;
  try {
    const D = await Promise.all(q.length ? BUKU.map(([k]) => muat(k)) : [muat(kini)]);
    await Promise.all(D.map(async (d) => { FIG[d.k] ??= await figur(d.k); }));
    if (w.dataset.kunci !== kunci) return; // jawaban lama, pilihan sudah berganti
    const semua = D.flatMap((d) => saring(d, q).map((b) => [d, b])), n = semua.length, tampil = semua.slice((S.hal - 1) * PER, S.hal * PER);
    w.innerHTML = n ? D.map((d) => { const b = tampil.filter(([x]) => x === d).map(([, y]) => y); return b.length ? `${q.length ? `<h2>${esc(L(d.nama))}</h2>` : ""}${kelompokHtml(d, b)}` : ""; }).join("")
      + paginasiHtml({ hal: S.hal, total: n, per: PER, satuan: "pgt.u" }) + (!q.length && !S.tema && !S.st ? D[0].tabel.map((x) => tabelHtml(x)).join("") : "") : kosongHtml("pgt.kosong");
    document.getElementById("pgN").textContent = t(q.length ? "pgt.n_semua" : "pgt.n", { n: angka(n) });
  } catch { w.innerHTML = galatHtml("umum", true); }
}
async function buku() {
  const w = document.getElementById("pgBuku"), k = kini;
  w.innerHTML = hantuHtml(5);
  let d; try { d = await muat(k); } catch { w.innerHTML = galatHtml("umum", true); return; }
  if (k !== kini) return;
  const hit = (s) => d.butir.filter((b) => b.periksa === s).length, ada = STATUS.filter((s) => hit(s));
  let x = 0;
  const total = d.butir.length;
  const batangHtml = () => ada.map((s) => { const n = hit(s), r = `<rect class="pg-st-${esc(s)}" x="${Number(x)}" width="${Number(n - total / 200)}" height="4"><title>${esc(t("pgt.st." + s))}: ${angka(n)}</title></rect>`; x += n; return r; }).join("");
  const tabHtml = (k, ik) => `<button type="button" data-tab="${esc(k)}" aria-pressed="${S.tab === k ? "true" : "false"}">${ikon(ik, 18)}<span>${esc(t("pgt.tab." + k))}</span></button>`;
  w.innerHTML = `<h2 id="pgJ" tabindex="-1">${esc(L(d.nama))}</h2>
    <p class="kb-lanjut"><a class="jm-tbl jm-tbl-kecil" href="/kebutuhan#${esc(k)}">${ikon("tanya", 16)}<span>${esc(t("ps.h.kebutuhan"))}</span></a></p>
    <div class="pg-status"><svg class="jm-gx" viewBox="0 0 ${Number(total)} 4" height="12" preserveAspectRatio="none" role="group" aria-label="${esc(t("pgt.status"))}">${batangHtml()}</svg><p class="pg-hitung">${ada.map((s) => `<span><i class="pg-kunci pg-st-${esc(s)}"></i><b>${angka(hit(s))}</b> ${esc(t("pgt.st." + s))}</span>`).join("")}</p></div>
    <div class="jm-seg" role="group" aria-label="${esc(t("pgt.tampilan"))}">${tabHtml("poin", "daftar")}${tabHtml("grafik", "grafik")}${tabHtml("periksa", "centang")}</div><div id="pgTab" class="kb-isi"></div>`;
  await tab();
}
async function tab() {
  const w = document.getElementById("pgTab"), k = kini, d = await muat(k);
  if (S.tab === "grafik") {
    w.innerHTML = hantuHtml(4);
    const f = await figur(k);
    if (k !== kini || S.tab !== "grafik") return;
    const kartuHtml = (id) => `<div class="pg-gr" data-an="${esc(id)}">${hantuHtml(3)}</div>`;
    const temaHtml = f.lanjut.diagram.length ? `${f.lanjut.analisis.length ? `<div class="pg-galeri">${f.lanjut.analisis.map((id) => kartuHtml(id)).join("")}</div>` : ""}${d.tema.map((x) => { const y = f.lanjut.diagram.filter((g) => g.tema === x.k); return y.length ? `<section class="pg-tema pg-tema-dg"><h3>${esc(L(x.nama))}</h3><div class="pg-galeri">${y.map((g) => diagramHtml(g)).join("")}</div></section>` : ""; }).join("")}` : "";
    w.innerHTML = f.analisis.length ? `<div class="pg-galeri">${f.diagram.map((g) => diagramHtml(g)).join("")}${f.analisis.map((id) => kartuHtml(id)).join("")}</div>` + temaHtml : kosongHtml("pgt.grafik_kosong");
    for (const el of w.querySelectorAll("[data-an]")) PANTAU.observe(el);
    return;
  }
  if (S.tab === "periksa") {
    w.innerHTML = hantuHtml(4);
    const f = await ambil("periksa/" + k).catch(() => null);
    if (k !== kini || S.tab !== "periksa") return;
    w.innerHTML = f ? `<p class="pg-dg-kaki">${esc(t("pgt.dp.simpan"))}</p><div class="pg-galeri pg-satu">${f.daftar.map((x) => periksaHtml(x)).join("")}</div>` : galatHtml("umum", true);
    return;
  }
  w.innerHTML = `<div class="bo-saring">${cariHtml({ id: "pgQ", label: t("pgt.cari") })}${pilihHtml({ id: "pgT", ikon: "topik", label: t("pgt.tema"), nilai: S.tema, opsi: [["", t("pgt.semua_tema")], ...d.tema.map((x) => [x.k, L(x.nama)])] })}${pilihHtml({ id: "pgS", ikon: "centang", label: t("pgt.status"), nilai: S.st, opsi: [["", t("pgt.semua_status")], ...STATUS.map((s) => [s, t("pgt.st." + s)])] })}</div>
    ${hitungHtml({ id: "pgN", teks: "" })}<div id="pgDaftar" class="kb-isi"></div>`;
  document.getElementById("pgQ").value = S.q;
  await daftar();
}
function gambar() {
  isi.innerHTML = `<div class="kb-tata"><ul class="kb-pilih" aria-label="${esc(t("kb.kelompok"))}">${BUKU.map(([k, ik]) => `<li><button type="button" data-k="${esc(k)}" aria-pressed="${k === kini ? "true" : "false"}">${ikon(ik, 20)}<span><b>${esc(t("pgt.b." + k))}</b><small>${esc(t("pgt.n", { n: angka(LANJUT.has(k) ? 150 : 50) }))}</small></span></button></li>`).join("")}</ul><div id="pgBuku" class="kb-isi"></div></div>`;
  return buku();
}
function dariHash() { const h = decodeURIComponent(location.hash.slice(1)), b = BUKU.find(([k]) => h === k || h.startsWith(k + "-")); return b ? { k: b[0], n: h.slice(b[0].length + 1) } : null; }
async function bukaPoin(n) {
  if (!n) return;
  if (TAB.includes(n)) { if (S.tab !== n) { S.tab = n; await buku(); } return; }
  const d = await muat(kini).catch(() => null), i = d ? saring(d, []).findIndex((b) => b.k === n) : -1;
  if (i < 0) return;
  if (Math.floor(i / PER) + 1 !== S.hal) { S.hal = Math.floor(i / PER) + 1; await daftar(); }
  const e = document.getElementById(`${kini}-${n}`); if (!e) return; e.open = true; e.scrollIntoView({ block: "start" }); e.querySelector("summary").focus({ preventScroll: true });
}

isi.addEventListener("click", async (e) => {
  const s = e.target.closest("[data-salin]");
  if (s) { try { await navigator.clipboard.writeText(`${location.origin}/pengetahuan#${s.dataset.salin}`); s.querySelector("span").textContent = t("pgt.disalin"); } catch { location.hash = s.dataset.salin; } return; }
  const v = e.target.closest("[data-tab]");
  if (v) {
    if (v.dataset.tab === S.tab) return;
    S.tab = v.dataset.tab;
    for (const x of isi.querySelectorAll("[data-tab]")) x.setAttribute("aria-pressed", String(x === v));
    history.replaceState(null, "", "#" + kini + (TAB.includes(S.tab) ? "-" + S.tab : ""));
    nanti(tab); return;
  }
  const h = e.target.closest("[data-hal]");
  if (h) { if (h.disabled) return; S.hal = Number(h.dataset.hal); sorotHalaman(h, S.hal); nanti(async () => { await daftar(); document.getElementById("pgJ").scrollIntoView({ block: "start" }); }); return; }
  const b = e.target.closest("[data-k]"); if (!b || b.dataset.k === kini) return;
  kini = b.dataset.k; S = { ...KOSONG(), tab: S.tab }; // tetap di Grafik saat berganti buku
  for (const x of isi.querySelectorAll("[data-k]")) x.setAttribute("aria-pressed", String(x === b));
  history.replaceState(null, "", "#" + kini + (TAB.includes(S.tab) ? "-" + S.tab : ""));
  nanti(async () => { await buku(); if (matchMedia("(max-width:899px)").matches) document.getElementById("pgBuku").scrollIntoView({ block: "start" }); });
});
// toggle tidak menggelembung: ditangkap di fase capture; grafik poin baru dihitung saat poinnya dibuka
isi.addEventListener("toggle", (e) => { if (e.target.open) for (const g of e.target.querySelectorAll?.(".pg-gr:empty") ?? []) { if (g.dataset.dg) g.innerHTML = FIG[g.dataset.buku].dg[g.dataset.dg].map((x) => diagramHtml({ ...x, id: `${x.id}-${g.dataset.dg}` })).join(""); else pasangKartu(g); } }, true);
pasangPeriksa(isi);
let jeda = 0;
isi.addEventListener("input", (e) => { if (e.target.id !== "pgQ") return; S.q = e.target.value.trim(); S.hal = 1; clearTimeout(jeda); jeda = setTimeout(() => nanti(daftar), 180); });
isi.addEventListener("change", (e) => { if (e.target.id === "pgT") S.tema = e.target.value; else if (e.target.id === "pgS") S.st = e.target.value; else return; S.hal = 1; nanti(daftar); });
addEventListener("hashchange", async () => { const h = dariHash(); if (!h) return; if (h.k !== kini || S.q || S.tema || S.st || (TAB.includes(S.tab) && h.n !== S.tab)) { kini = h.k; S = KOSONG(); await gambar(); } bukaPoin(h.n); });
document.addEventListener("jm:bahasa", () => nanti(gambar));

await mulaiHalaman();
const awal = dariHash(); if (awal) kini = awal.k;
await gambar(); await bukaPoin(awal?.n);
