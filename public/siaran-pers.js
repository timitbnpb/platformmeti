// /siaran-pers: tiga segmen (siaran pers METI, liputan kegiatan, liputan media), kisi 3 kolom kartu berfoto.
import { mulaiHalaman } from "/inti/kepala.js";
import { khUbin } from "/inti/kh.js";
import { t, angka, tanggal } from "/i18n.js";
import { esc, api, nanti, debounce, hantuHtml, galatHtml, ikon } from "/inti/umum.js";
import { cariHtml, pilihHtml, hapusHtml, hitungHtml, exHtml, sumberHtml } from "/inti/komponen.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";
import { aksiHtml } from "/inti/aksi_ex.js";
import { norm, urlAman } from "/publik.js";
import { kolom } from "/grafik.js";
import { perTahun, poolSiaran } from "/cerita_hitung.js";
import { muatBaca, segarkanBaca, catatBaca, muatIklan, iklanHtml, pantauTayang, pasangPopup } from "/siaran_tambah.js";
import { IKON_JENIS, muatSiaran, kartuHtml, topikLabel, pasangGalatFoto, jenisHtml, judulKartu, urlFoto } from "/siaran_umum.js";

// gaya grafik.js dipasang di sini karena halaman ini tidak memuatnya
if (!document.querySelector('link[href="/grafik.css"]')) document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href: "/grafik.css" }));
const PER = 12;
const TAMPIL = ["siaran_pers", "liputan_kegiatan", "liputan_media"];
const S = { jenis: "siaran_pers", q: "", tahun: "", topik: "", hal: 1 };
let D = null, IK = { sela: [], popup: [] };

const barisJenis = () => poolSiaran(D.baris, S.jenis, S.tahun);
function saring() {
  const q = norm(S.q.trim());
  return barisJenis().filter((r) => (!S.tahun || r._tahun === S.tahun) && (!S.topik || (r.topik || []).includes(S.topik))
    && (!q || norm(`${r.judul} ${r.media} ${r.ringkasan}`).includes(q)));
}
function opsi() {
  const b = barisJenis(), uniq = (f) => [...new Set(b.flatMap(f).filter(Boolean))];
  return {
    tahun: [["", t("sp.f.tahun")], ...[...new Set([...uniq((r) => [r._tahun]), S.tahun].filter(Boolean))].sort().reverse().map((v) => [v, v])],
    topik: [["", t("sp.f.topik")], ...uniq((r) => r.topik || []).map((k) => [k, topikLabel(k), "tek:" + k]).sort((a, z) => a[1].localeCompare(z[1]))],
  };
}
function gambarTab() {
  document.getElementById("tab").innerHTML = TAMPIL.map((k) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${S.jenis === k}">${ikon(IKON_JENIS[k], 18)}<span>${esc(t("sp.jenis." + k))}</span></button>`).join("");
}
function gambarSaring() {
  const o = opsi();
  document.getElementById("saring").innerHTML = cariHtml({ id: "f-q", label: t("sp.cari") })
    + pilihHtml({ id: "f-tahun", ikon: "tahun", label: t("sp.f.tahun"), opsi: o.tahun, nilai: S.tahun })
    + pilihHtml({ id: "f-topik", ikon: "topik", label: t("sp.f.topik"), opsi: o.topik, nilai: S.topik })
    + hapusHtml({ id: "f-hapus", label: t("jm.hapus_filter") }) + hitungHtml({ id: "f-hitung", teks: "" });
  document.getElementById("f-q").value = S.q;
  aturSaring();
}
function aturSaring() {
  document.getElementById("f-hapus").hidden = !(S.q || S.tahun || S.topik);
}
function gambarIsi() {
  const rows = saring(), total = barisJenis().length;
  document.getElementById("f-hitung").textContent = t("sp.hitung", { n: angka(rows.length), total: angka(total) });
  const el = document.getElementById("daftar");
  if (!rows.length) { el.innerHTML = `<p class="sp-kosong">${esc(t(total ? "sp.kosong" : "sp.kosong_jenis"))}</p>`; return; }
  S.hal = Math.min(S.hal, Math.max(1, Math.ceil(rows.length / PER)));
  const potong = rows.slice((S.hal - 1) * PER, S.hal * PER);
  // satu slot iklan di antara baris kartu (sesudah kartu keenam, atau ketiga bila daftarnya pendek); tanpa iklan aktif tidak ada slot
  const sela = IK.sela.length && potong.length > 3, kartu = potong.map((r) => kartuHtml(r, D.foto));
  if (sela) kartu.splice(potong.length > 6 ? 6 : 3, 0, `<li class="sp-sela">${iklanHtml(IK.sela[(S.hal - 1) % IK.sela.length])}</li>`);
  el.innerHTML = '<ul class="sp-kisi">' + kartu.join("") + "</ul>" + paginasiHtml({ hal: S.hal, total: rows.length, per: PER, satuan: "jm.pag.u.dokumen" });
  if (sela) pantauTayang(el);
}
function tulisUrl() {
  const u = new URL(location.href);
  for (const k of ["jenis", "q", "tahun", "topik", "hal"]) { const v = S[k]; !v || (k === "hal" && v <= 1) || (k === "jenis" && v === "siaran_pers") ? u.searchParams.delete(k) : u.searchParams.set(k, v); }
  history.replaceState(null, "", u);
}
/** Seluruh arsip per tahun (tiga jenis); klik kolom mengisi saringan tahun. */
function gambarArsip() {
  const per = perTahun(D.baris), n = (th, j) => angka(D.baris.filter((r) => r._tahun === String(th) && r.jenis === j).length);
  if (!per.length) return;
  const media = D.baris.filter((r) => r.jenis === "liputan_media").length, el = document.getElementById("sp-arsip");
  el.innerHTML = exHtml({ id: "ex-sp-arsip", ikon: "grafik", topik: t("isc.sp.ey"), judulHtml: esc(t("isc.sp.j", { n: angka(D.baris.length), a: per[0].tahun, z: per.at(-1).tahun })), subHtml: esc(t("isc.sp.sub")),
    aksiHtml: aksiHtml() + sumberHtml(`${esc(t("sp.sumber"))} ${esc(tanggal(D.dibangun))}.`),
    isiHtml: kolom(per.map((p) => ({ label: String(p.tahun), v: p.n, tip: t("isc.sp.tip", { th: p.tahun, sp: n(p.tahun, "siaran_pers"), lk: n(p.tahun, "liputan_kegiatan"), lm: n(p.tahun, "liputan_media") }) })), { label: t("isc.sp.ey") })
      + `<p class="jm-bantu">${esc(t("isc.sp.catatan", { m: angka(media), n: angka(D.baris.length) }))}</p>` });
  el.querySelectorAll("rect.jm-gf-b").forEach((k, i) => {
    if (!per[i].n) return;
    k.dataset.th = per[i].tahun;
    k.setAttribute("tabindex", "0"); k.setAttribute("role", "button"); k.setAttribute("aria-label", k.textContent);
  });
  el.querySelector("svg").setAttribute("role", "group");
}
function pilihTahun(th) {
  // pindah segmen bila segmen aktif tidak punya butir tahun itu tetapi segmen lain punya
  if (!D.baris.some((r) => r.jenis === S.jenis && r._tahun === th)) S.jenis = TAMPIL.find((j) => D.baris.some((r) => r.jenis === j && r._tahun === th)) ?? S.jenis;
  ubah(() => { S.tahun = th; S.topik = ""; S.q = ""; gambarTab(); gambarSaring(); });
  document.getElementById("ex-sp").scrollIntoView({ block: "start" });
}
/** Chrome sinkron, daftar berat sesudah satu bingkai tercat. */
function ubah(sinkron) { S.hal = 1; sinkron && sinkron(); aturSaring(); tulisUrl(); nanti(gambarIsi); }

/** Dialog isi butir dari admin: ringkasan langsung, isi lengkap dari GET /api/berita-meti/:ref (galat = ringkasan saja). */
async function bukaButir(id) {
  const r = D.baris.find((x) => x._d1 && x.id === id), dlg = document.getElementById("sp-dlg");
  if (!r || !dlg) return;
  const j = judulKartu(r), foto = urlFoto(r, D.foto), u = urlAman(r.url_sumber);
  const paragraf = (teks) => String(teks || "").split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean).map((x) => `<p>${esc(x)}</p>`).join("");
  const badan = (isi) => paragraf(isi) || paragraf(r.ringkasan);
  dlg.innerHTML = `<div class="sp-d"><div class="sp-d-atas">${jenisHtml(r)}<button type="button" class="iconbtn" data-sp-tutup aria-label="${esc(t("jm.tutup"))}" title="${esc(t("jm.tutup"))}">${ikon("tutup", 20)}</button></div>
    <h2 id="sp-dj">${esc(j)}</h2>
    <p class="sp-meta"><time datetime="${esc(r.tanggal)}">${esc(tanggal(r.tanggal, { gaya: "panjang" }))}</time>${r.kota ? `<span>${esc(r.kota)}</span>` : ""}${r.penulis ? `<span>${esc(t("sp.penulis"))}: ${esc(r.penulis)}</span>` : ""}</p>
    ${foto ? `<img class="sp-d-foto" src="${esc(foto)}" alt="" decoding="async">` : ""}
    <div class="sp-d-isi" id="sp-di">${badan("")}</div>
    ${u ? `<a class="jm-tbl sp-baca" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t("sp.baca", { media: r.media }))}${ikon("tautan", 16)}</a>` : ""}</div>`;
  if (!dlg.open) dlg.showModal();
  dlg.dataset.buka = id;
  catatBaca(id, { masih: () => dlg.open && dlg.dataset.buka === id });
  try {
    const d = await api("/api/berita-meti/" + encodeURIComponent(id));
    const isi = d && (d.isi ?? (d.baris && d.baris.isi));
    const el = document.getElementById("sp-di");
    if (el && dlg.open && isi) el.innerHTML = paragraf(isi);
  } catch { /* diam: ringkasan tetap tampil */ }
}

(async () => {
  await mulaiHalaman();
  document.getElementById("sp-ex").innerHTML = exHtml({ id: "ex-sp", ikon: "siaran", topik: t("sp.ex.ey"), judulHtml: esc(t("sp.ex.j")), subHtml: esc(t("sp.ex.sub")),
    aksiHtml: " ", isiHtml: `<div class="jm-tab" role="tablist" id="tab"></div><div class="jm-saring" id="saring"></div><div id="daftar" role="tabpanel"></div>` });
  document.getElementById("daftar").innerHTML = hantuHtml(6);
  // iklan ditunggu bersama data supaya slotnya tidak menyisip sesudah kartu tampil (muatIklan tidak pernah gagal)
  try { [D, IK] = await Promise.all([muatSiaran(), muatIklan()]); } catch { document.getElementById("daftar").innerHTML = galatHtml("umum", true); return; }
  muatBaca().then(() => segarkanBaca());
  document.addEventListener("jm:bahasa", () => segarkanBaca());
  pasangPopup(IK.popup);
  window.__spMedia = new Map(D.baris.map((r) => [r.id, r]));
  pasangGalatFoto();
  const n = (j) => D.baris.filter((r) => r.jenis === j).length;
  khUbin("khUbin", TAMPIL.map((j) => ({ ikon: IKON_JENIS[j], nilai: angka(n(j)), label: t("sp.jenis." + j) })));
  document.querySelector("#ex-sp .jm-ex-aksi").innerHTML = aksiHtml({ csv: false }) + sumberHtml(`${esc(t("sp.sumber"))} ${esc(tanggal(D.dibangun))}.`);
  const p = new URLSearchParams(location.search);
  for (const k of Object.keys(S)) if (p.has(k)) S[k] = k === "hal" ? Math.max(1, +p.get(k) || 1) : p.get(k);
  if (!TAMPIL.includes(S.jenis)) S.jenis = "siaran_pers";
  gambarTab(); gambarSaring(); gambarIsi();
  const arsip = document.createElement("div");
  arsip.id = "sp-arsip";
  document.querySelector("main").append(arsip);
  nanti(gambarArsip);
  document.addEventListener("jm:bahasa", gambarArsip);
  const klikArsip = (e) => { const k = e.target.closest("[data-th]"); if (k) { e.preventDefault(); pilihTahun(k.dataset.th); } };
  arsip.addEventListener("click", klikArsip);
  arsip.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") klikArsip(e); });
  document.getElementById("daftar").addEventListener("click", (e) => { const l = e.target.closest("[data-hal]"); if (l && !l.disabled) { S.hal = +l.dataset.hal; sorotHalaman(l, S.hal); tulisUrl(); nanti(gambarIsi); } });
  document.getElementById("tab").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tab]"); if (!b || b.dataset.tab === S.jenis) return;
    ubah(() => { S.jenis = b.dataset.tab; S.tahun = S.topik = ""; gambarTab(); gambarSaring(); });
  });
  const dlg = document.getElementById("sp-dlg");
  document.getElementById("daftar").addEventListener("click", (e) => {
    const a = e.target.closest("[data-sp-buka]"); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault(); bukaButir(a.dataset.spBuka);
  });
  dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.closest("[data-sp-tutup]")) dlg.close(); });
  if (p.get("buka")) bukaButir(p.get("buka"));
  const cariTunda = debounce(() => ubah(() => {}), 120), sr = document.getElementById("saring");
  sr.addEventListener("input", (e) => { if (e.target.id === "f-q") { S.q = e.target.value; cariTunda(); } });
  sr.addEventListener("change", (e) => { const k = e.target.id.slice(2); if (e.target.id.startsWith("f-") && k in S && k !== "q") ubah(() => { S[k] = e.target.value; }); });
  sr.addEventListener("click", (e) => { if (e.target.closest("#f-hapus")) ubah(() => { Object.assign(S, { q: "", tahun: "", topik: "" }); gambarSaring(); }); });
})();
