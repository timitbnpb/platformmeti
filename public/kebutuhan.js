/* /kebutuhan: jawaban per kelompok pengguna, tiap fakta bersumber, plus contoh dari negara lain. Data: /data/kebutuhan.json. */
import { t, angka, bahasa, tanggal } from "/i18n.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { esc, ikon, nanti, galatHtml } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { periodePlts } from "/panduan_periode.js";

const isi = document.getElementById("isi"), PIL = { lengkap: "ok", sebagian: "warn", belum: "bad" };
const BUKU = new Set(["rumah-tangga", "usaha", "investor", "kebijakan", "talenta", "teknisi", "desa", "pemasok"]); // yang punya buku di /pengetahuan
let D = null, kini = "";
const L = (o) => (typeof o === "string" ? o : o?.[bahasa()] || o?.en || o?.id || "");
const aman = (u) => (/^(https:\/\/|\/(?!\/))/.test(u || "") ? u : "");
// tanggal penuh diformat; "diakses" menandai tanggal baca, bukan tanggal terbit
const tgl = (x) => { const s = String(x.tanggal).length === 10 ? tanggal(x.tanggal) : x.tanggal; return x.diakses ? t("kb.diakses", { tanggal: s }) : s; };
const sumberHtml = (x) => `<small>${esc(t("pr.sumber"))}: <a href="${esc(aman(x.url))}" target="_blank" rel="noopener noreferrer">${esc(x.sumber)}</a>, ${esc(tgl(x))}</small>`;
const butirHtml = (b) => exHtml({ id: `${kini}-${b.k}`, tingkat: "h3", judulHtml: esc(L(b.tanya)), aksiHtml: `<span class="jm-pil jm-pil-${esc(PIL[b.status])}">${esc(t("kb.st." + b.status))}</span>`, isiHtml: `<div class="kb-badan"><p>${esc(L(b.jawab))}</p>${kini === "rumah-tangga" && b.k === "prosedur" ? `<p><b>${esc(t("pd.periode", { periode: periodePlts(new Date(), bahasa()) }))}</b></p>` : ""}
  <div><h4>${esc(t("kb.fakta"))}</h4><ul class="kb-fakta">${b.fakta.map((f) => `<li><span>${esc(L(f.teks))}</span>${sumberHtml(f)}</li>`).join("")}</ul></div>
  ${b.lanjut.length ? `<div><h4>${esc(t("kb.lanjut"))}</h4><p class="kb-lanjut">${b.lanjut.map((x) => `<a class="jm-tbl jm-tbl-kecil" href="${esc(aman(x.href))}"><span>${esc(L(x.label))}</span></a>`).join("")}</p></div>` : ""}
  ${b.status !== "lengkap" && L(b.kurang) ? `<p class="kb-kurang"><b>${esc(t("kb.kurang"))}:</b> ${esc(L(b.kurang))}</p>` : ""}</div>` });
function benderaHtml(p) {
  const n = p.negara.toLowerCase();
  return `<p class="kb-negara">${/^(gl|eu)$/.test(n) ? ikon("globe", 18) : `<img src="/img/bendera/${esc(n)}.svg" width="24" height="16" alt="" loading="lazy">`}<span>${esc(n === "gl" ? t("kb.global") : n === "eu" ? t("kb.eu") : L(p.negara_nama))}</span></p>`;
}
const praktikHtml = (p) => exHtml({ tingkat: "h3", judulHtml: esc(L(p.judul)), isiHtml: `<div class="kb-badan">${benderaHtml(p)}<p>${esc(L(p.isi))}</p>
  <dl class="kb-angka">${p.angka.map((x) => `<div><dt>${esc(L(x.teks))}, ${esc(tgl(x))}</dt><dd>${esc(L(x.nilai))}</dd></div>`).join("")}</dl>
  <div><h4>${esc(t("kb.indonesia"))}</h4><p>${esc(L(p.indonesia))}</p></div>${sumberHtml(p)}</div>` });
function isiHtml() {
  const g = D.kelompok.find((x) => x.k === kini), pr = D.praktik.filter((p) => p.kelompok.includes(kini));
  return `<h2 id="kbJ" tabindex="-1">${esc(L(g.nama))}</h2>${BUKU.has(g.k) ? `<p class="kb-lanjut"><a class="jm-tbl jm-tbl-kecil" href="/pengetahuan#${esc(g.k)}">${ikon("ringkasan", 16)}<span>${esc(t("pgt.buka"))}</span></a></p>` : ""}${g.butir.map((b) => butirHtml(b)).join("")}${pr.length ? `<h2>${esc(t("kb.praktik"))}</h2><div class="kb-praktik">${pr.map((p) => praktikHtml(p)).join("")}</div>` : ""}`;
}
function gambar() {
  isi.innerHTML = `<div class="kb-tata"><ul class="kb-pilih" aria-label="${esc(t("kb.kelompok"))}">${D.kelompok.map((g) => `<li><button type="button" data-k="${esc(g.k)}" aria-pressed="${g.k === kini ? "true" : "false"}">${ikon(g.ikon, 20)}<span><b>${esc(L(g.nama))}</b><small>${esc(t("kb.n_tanya", { n: angka(g.butir.length) }))}</small></span></button></li>`).join("")}</ul><div class="kb-isi" id="kbIsi">${isiHtml()}</div></div>`;
}
const dariHash = () => { const h = decodeURIComponent(location.hash.slice(1)); return D.kelompok.find((g) => h === g.k || h.startsWith(g.k + "-"))?.k; };
isi.addEventListener("click", (e) => {
  const b = e.target.closest("[data-k]"); if (!b || b.dataset.k === kini) return;
  kini = b.dataset.k;
  for (const x of isi.querySelectorAll("[data-k]")) x.setAttribute("aria-pressed", String(x === b));
  history.replaceState(null, "", "#" + kini);
  nanti(() => { const w = document.getElementById("kbIsi"); w.innerHTML = isiHtml(); if (matchMedia("(max-width:899px)").matches) w.scrollIntoView({ block: "start" }); });
});
addEventListener("hashchange", () => { const k = D && dariHash(); if (k) { kini = k; gambar(); document.getElementById(location.hash.slice(1))?.scrollIntoView(); } });
document.addEventListener("jm:bahasa", () => D && nanti(gambar));

await mulaiHalaman();
try {
  const r = await fetch("/data/kebutuhan.json"); if (!r.ok) throw new Error(String(r.status));
  D = await r.json(); kini = dariHash() || D.kelompok[0].k;
  gambar(); if (location.hash) (document.getElementById(location.hash.slice(1)) || document.getElementById("kbIsi")).scrollIntoView();
} catch (e) { isi.innerHTML = galatHtml("umum", true); }
