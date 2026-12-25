/* Pembantu bersama halaman analisis statis (/wilayah, /rantai, /asean): data JSON statis, sumber bertanggal (dilipat), batang, kartu angka. */
import { buktiHtml } from "/inti/bukti.js";
import { t, angka, tanggal } from "/i18n.js";
import { esc, galatHtml, ikon } from "/inti/umum.js";
import { sumberHtml as sumberIkon } from "/inti/komponen.js";
import "/inti/tip_grafik.js";
import { aksiHtml } from "/inti/aksi_ex.js";

export const amanUrl = (u) => (/^https?:\/\//.test(u || "") ? u : null);

export async function muatData(nama) {
  const r = await fetch(`/data/${nama}`, { credentials: "same-origin" });
  if (!r.ok) throw new Error("data");
  return r.json();
}

export const tampilGalat = (el, ulang) => {
  el.innerHTML = galatHtml("umum");
  el.querySelector("[data-aksi=ulang]")?.addEventListener("click", ulang);
};

/* Satu butir sumber: "Sumber: X, halaman, data 2025, diperiksa 7 Nov 2026" (tautan bila URL sah). */
const sumberIsi = (s) => [s.sumber, s.halaman, s.tahun ? t("an.data_tahun", { tahun: s.tahun }) : null].filter(Boolean).join(", ");
const sumberPolos = (s) => `${t("an.sumber", { isi: sumberIsi(s) })}, ${t("an.diperiksa", { tanggal: tanggal(s.tanggal) })}`;
function sumberBaris(s) {
  const isi = sumberIsi(s);
  const u = amanUrl(s.url);
  // penanda data-rj* dibaca jendela bersama (inti/jendela.js): satu butir per sumber, awalan "Sumber:" hanya untuk sitasi
  const penuh = t("an.sumber", { isi }), awal = penuh.endsWith(isi) ? penuh.slice(0, -isi.length) : "";
  const teks = (awal ? `<span data-rj-lewat>${esc(awal)}</span>` : "") + esc(awal ? isi : penuh);
  return `<span data-rj>${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${teks}</a>` : teks}<span data-rj-ket>, ${esc(t("an.diperiksa", { tanggal: tanggal(s.tanggal) }))}</span></span>`;
}

/* Sumber: ikon info bulat (komponen.js) yang membuka daftar butir sumber bertanggal. */
export function sumberLipat(daftar, ekstraHtml = "") {
  const a = daftar.filter(Boolean);
  if (!a.length) return "";
  const tgl = tanggal(a[0].tanggal);
  const label = a.length > 1 ? t("an.sumber_n", { n: a.length, tanggal: tgl }) : t("an.sumber_1", { tanggal: tgl });
  return `<div class="jm-an-src">${sumberIkon(`<span class="jm-an-srcl" data-rj-daftar>${a.map(sumberBaris).join("")}${ekstraHtml}</span>`, label)}</div>`;
}
export const sumberHtml = (s) => sumberLipat([s]);

export const pil = (kunci, jenis = "warn") => (kunci === "an.est" ? buktiHtml("est") : kunci === "an.hipotesis" ? buktiHtml("hipotesis") : `<span class="jm-pil jm-pil-${jenis}">${esc(t(kunci))}</span>`);

/* Kartu angka (KPI): ikon bertinta + label satu baris + pil EST, angka besar dengan satuan sebaris, sub baris, sumber satu baris (tooltip penuh). */
export function kartuHtml({ judul, nilai, satuan, penyebut, sumber, turunan, ikon: ik = "analisis", ikonHtml }) {
  return `<article class="jm-kartu jm-an-kartu"><header class="jm-kpi-kepala"><span class="jm-kpi-ik">${ikonHtml || ikon(ik, 18)}</span><h3 title="${esc(judul)}">${esc(judul)}</h3>${turunan ? pil("an.est") : ""}</header>
    <p class="jm-an-angka"><b>${esc(nilai)}</b>${satuan ? `<span>${esc(satuan)}</span>` : ""}</p>
    <p class="jm-bantu jm-kpi-sub">${penyebut ? esc(penyebut) : "&nbsp;"}</p>${sumber || ""}</article>`;
}

/* Kepala halaman bersama: tiga ubin angka (ikon bertinta, angka+satuan, label 1 baris + pil EST sebaris, tautan ke seksi).
   ubin: [{ikon, nilai, satuan, label, href, turunan}] */
export const ubinHtml = (ubin) => ubin.map((u) => `<a class="jm-kh-ub" href="${esc(u.href)}"><span class="jm-kpi-ik">${u.ikonHtml || ikon(u.ikon, 20)}</span><p class="jm-kh-angka"><b>${esc(u.nilai)}</b>${u.satuan ? `<span>${esc(u.satuan)}</span>` : ""}</p><p class="jm-kh-lbl"><span title="${esc(u.label)}">${esc(u.label)}</span>${u.turunan ? pil("an.est") : ""}</p></a>`).join("");

/* Jawaban visual di hero (dipakai profil provinsi): angka besar + label + batang kecil bersama (rows: [{label, nilai, teks, kelas}]; ref: garis putus-putus). */
export function heroVisual({ angka: a, label, rows, ref, teksRef, turunan = true }) {
  const W = 340, rh = 40, T = ref ? 22 : 4, H = T + rows.length * rh + 4;
  const M = Math.max(1e-9, ref?.nilai ?? 0, ...rows.map((r) => r.nilai)) * 1.04, X = (v) => (v / M) * W;
  const isi = rows.map((r, i) => {
    const y = T + i * rh;
    return `<text class="jm-hv-t" x="0" y="${y + 12}">${esc(r.label)}</text><text class="jm-hv-t jm-hv-tb" x="${W}" y="${y + 12}" text-anchor="end">${esc(r.teks)}</text><rect class="jm-hv-trek" x="0" y="${y + 18}" width="${W}" height="12" rx="6"/><rect class="${r.kelas}" x="0" y="${y + 18}" width="${Math.max(6, X(r.nilai)).toFixed(1)}" height="12" rx="6"><title>${esc(r.label + ": " + r.teks)}</title></rect>`;
  }).join("");
  const garis = ref ? `<line class="jm-hv-ref" x1="${X(ref.nilai).toFixed(1)}" x2="${X(ref.nilai).toFixed(1)}" y1="${T - 6}" y2="${H}"/><text class="jm-hv-t jm-hv-tb" x="${Math.min(W - 4, X(ref.nilai)).toFixed(1)}" y="10" text-anchor="middle">${esc(teksRef)}</text>` : "";
  return `<p class="jm-hv-angka">${esc(a)}</p><p class="jm-hv-label">${esc(label)}${turunan ? " " + pil("an.est") : ""}</p><svg class="jm-hv" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}" focusable="false">${isi}${garis}</svg>`;
}

/* Temuan utama di kepala wadah: kalimat besar dari data + pil EST bila turunan. */
export const temuanHtml = (teks, turunan = true) => `${esc(teks).replace(/(\d[\d.,]*(?:\s?(?:%|GWp|GW|MW))?)/, '<span class="jm-hl">$1</span>')}${turunan ? " " + pil("an.est") : ""}`;

/* Batang horizontal HTML tanpa lintasan: kisi vertikal tipis + sumbu (0..atas), nilai di ujung batang.
   baris: [{label, bagian:[{nilai, kelas}], teks, sorot, id}]; ref = nilai garis putus-putus; aksi = batang bisa diklik; satuan = sufiks label sumbu.
   Posisi lewat data-w/data-x/data-xi; panggil pasangBar(akar) sesudah innerHTML (CSSOM, tanpa atribut style). */
export function batangHtml(baris, { maks, ref, label, aksi, satuan = "", sumbu: sumbuMaks } = {}) {
  const tot = (b) => b.bagian.reduce((s, x) => s + (x.nilai || 0), 0);
  const mentah = (maks || Math.max(1, ref || 0, ...baris.map(tot))) / 4, mag = 10 ** Math.floor(Math.log10(mentah));
  const langkah = sumbuMaks ? sumbuMaks / 4 : [1, 2, 2.5, 5, 10].find((k) => k * mag >= mentah - 1e-9) * mag, M = langkah * 4; // sumbu: batas sumbu eksplisit (opsional)
  const sumbu = `<li class="jm-bar-ax${aksi ? " jm-bar-ax-x" : ""}" aria-hidden="true"><span></span><span class="jm-bar-axis">${[0, 1, 2, 3, 4].map((k) => `<span data-p="${k * 25}" class="${k === 0 ? "jm-ax-a" : k === 4 ? "jm-ax-z" : ""}">${esc(num(langkah * k, langkah < 1 ? 2 : Number.isInteger(langkah) ? 0 : 1) + (satuan ? " " + satuan : ""))}</span>`).join("")}</span></li>`;
  const isi = baris.map((b) => {
    const garis = ref ? `<u class="jm-bar-garis" data-ref="${((ref / M) * 100).toFixed(2)}"></u>` : "";
    const seg = b.bagian.map((p) => `<i class="${p.kelas}" data-w="${(Math.max(0, (p.nilai || 0) / M) * 100).toFixed(2)}"></i>`).join("");
    const pct = (tot(b) / M) * 100, dlm = pct > 70;
    const dalam = `<span class="jm-bar-lbl">${b.labelHtml ?? esc(b.label)}</span><span class="jm-bar-trek">${seg}${garis}<b class="jm-bar-val${dlm ? " jm-bar-in" : ""}" ${dlm ? "data-xi" : "data-x"}="${pct.toFixed(2)}">${esc(b.teks)}</b></span>`;
    const kelas = `${aksi ? "jm-bar-x" : "jm-bar-b"}${b.sorot ? " jm-an-sorot" : ""}`;
    return aksi ? `<li class="${kelas}" title="${esc(b.label + ": " + b.teks)}"><button type="button" class="jm-bar-aksi" data-id="${esc(b.id)}" aria-pressed="${b.pilih ? "true" : "false"}">${dalam}</button></li>`
      : `<li class="${kelas}" title="${esc(b.label + ": " + b.teks)}">${dalam}</li>`;
  }).join("");
  return `<ul class="jm-batang" aria-label="${esc(label || "")}">${sumbu}${isi}</ul>`;
}
export function pasangBar(akar) {
  for (const e of akar.querySelectorAll("[data-w]")) e.style.width = e.dataset.w + "%";
  for (const e of akar.querySelectorAll("[data-ref]")) e.style.left = e.dataset.ref + "%";
  for (const e of akar.querySelectorAll("[data-p]")) e.style.left = e.dataset.p + "%";
  for (const e of akar.querySelectorAll("[data-x]")) e.style.left = `calc(${e.dataset.x}% + 8px)`;
  for (const e of akar.querySelectorAll("[data-xi]")) e.style.right = `calc(${100 - e.dataset.xi}% + 8px)`;
}

/* Versi lama (batang SVG berskala viewBox), masih dipakai insight.js. */
export function batangSvg(baris, { maks, label } = {}) {
  const M = maks || Math.max(1, ...baris.map((b) => b.bagian.reduce((s, x) => s + (x.nilai || 0), 0)));
  const isi = baris.map((b) => {
    let x = 0;
    const rect = b.bagian.map((p) => {
      const w = Math.max(0, ((p.nilai || 0) / M) * 100);
      const r = `<rect class="${p.kelas}" x="${x.toFixed(2)}" y="0" width="${w.toFixed(2)}" height="10"/>`;
      x += w;
      return r;
    }).join("");
    return `<li class="jm-an-br${b.sorot ? " jm-an-sorot" : ""}"><div class="jm-an-bt"><span>${esc(b.label)}</span><b>${esc(b.teks)}</b></div><svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true" focusable="false"><rect class="jm-an-trek" x="0" y="0" width="100" height="10"/>${rect}</svg></li>`;
  }).join("");
  return `<ul class="jm-an-batang" aria-label="${esc(label || "")}">${isi}</ul>`;
}

export const teksTek = (k) => t("an.tek." + k);
export const teksStatus = (k) => t("an.status." + (k || "tidak-diketahui"));
export const num = (n, d = 0) => angka(n, { desimal: d });

/* Pasang ulang render saat bahasa berganti. */
export function saatBahasa(fn) { document.addEventListener("jm:bahasa", fn); }

/* Sakelar segmen: chrome (aria-pressed) berubah seketika, isi berat menyusul. */
export function pasangSeg(seg, atribut, ambilKini, setel, kerja, nantiFn) {
  seg.addEventListener("click", (e) => {
    const b = e.target.closest(`button[data-${atribut}]`);
    if (!b || b.dataset[atribut] === String(ambilKini())) return;
    for (const x of seg.children) x.setAttribute("aria-pressed", String(x === b));
    setel(b.dataset[atribut]);
    nantiFn(kerja);
  });
}

/* Aksi kepala seksi (.jm-ex-aksi[id^=aksi-]): PNG/PDF/bagikan (+CSV bila seksi bertabel); ikon sumber di dalam isi seksi dipindah ke area aksi. */
export function pasangAksi(csvIds = []) {
  for (const el of document.querySelectorAll(".jm-ex-aksi[id^=aksi-]")) el.innerHTML = aksiHtml({ csv: csvIds.includes(el.id) });
  const pindah = () => {
    for (const ex of document.querySelectorAll(".jm-ex")) {
      const aksi = ex.querySelector(".jm-ex-aksi"); if (!aksi) continue;
      for (const s of ex.querySelectorAll(".jm-ex-bd .jm-an-src")) aksi.append(s);
    }
  };
  pindah();
  let w = 0;
  new MutationObserver(() => { cancelAnimationFrame(w); w = requestAnimationFrame(pindah); }).observe(document.querySelector("main"), { childList: true, subtree: true });
}
