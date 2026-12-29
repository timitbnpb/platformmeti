/* "Tanya data": komponen bersama halaman /tanya dan tab "Tanya" di palet cari. Mengirim pertanyaan ke POST /api/tanya dan
   menggambar kartu jawaban: tiap klaim membawa sitasi bertaut ke entitas sumber; yang tak bersitasi tidak pernah tampil sebagai jawaban.
   Semua teks dari server lewat textContent / esc (bukan HTML). */
import { t, tanggal, bahasa } from "/i18n.js";
import { esc, ikon, api, galatTeks } from "/inti/umum.js";

export function muatGayaTanya() {
  if (document.querySelector("link[data-tny]")) return;
  const l = document.createElement("link");
  l.rel = "stylesheet"; l.href = "/inti/tanya.css"; l.dataset.tny = "1";
  document.head.append(l);
}

export const tanyaKirim = (pertanyaan, signal, { sebelum, halaman } = {}) => api("/api/tanya", { metode: "POST", badan: { pertanyaan, sebelum, halaman, bahasa: bahasa() }, signal });
/* Kode galat -> kalimat kamus (laju dan masukan punya kalimat sendiri). */
export const tanyaGalat = (e) => (e?.status === 429 ? t("tny.laju") : e?.status === 422 ? t("tny.pendek") : galatTeks(e?.kode));

const aman = (u) => (typeof u === "string" && /^(\/(?![/\\])\S*|https:\/\/\S+)$/.test(u) ? u : "");
const luar = (u) => /^https:/.test(u);
const tautanHtml = (u, isi, kelas = "") => {
  const a = aman(u);
  return a ? `<a${kelas ? ` class="${kelas}"` : ""} href="${esc(a)}"${luar(a) ? ' target="_blank" rel="noopener noreferrer"' : ""}>${isi}</a>` : isi;
};
const meta = (p) => [p.sumber ? tautanHtml(p.sumber, esc(t("tny.sumber_luar")) + ikon("tautan", 12)) : "", p.tanggal ? `<span>${esc(t("tny.diperiksa", { tgl: tanggal(p.tanggal) }))}</span>` : ""].filter(Boolean).join("");
const butirSumber = (p, kutipan) => `<li class="tny-sum"><div class="tny-sum-kepala"><span class="tny-no">${p.n}</span><span class="jm-pil">${esc(p.jenis)}</span>${tautanHtml(p.url, `<b>${esc(p.judul)}</b>`)}</div>
  ${kutipan === null ? "" : `<blockquote>${esc(kutipan ?? p.teks)}</blockquote>`}<p class="tny-meta">${meta(p)}</p></li>`;

/* Jempol naik/turun (B64): naik langsung terkirim, turun minta satu alasan pilihan. Isi pertanyaan tidak disimpan server. */
const ALASAN = ["salah", "tak_relevan", "kurang", "usang", "sulit"];
const jempolHtml = (turun) => `<svg class="jm-ik" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true" focusable="false"${turun ? ' transform="rotate(180)"' : ""}><path d="M7 11v10H3V11zM7 11l5-8a2.5 2.5 0 0 1 2.5 2.5V9h5a2 2 0 0 1 2 2.3l-1.4 8A2 2 0 0 1 18 21H7"/></svg>`;
const nilaiHtml = () => `<div class="tny-nilai"><span>${esc(t("thal.nilai"))}</span>
  <button type="button" data-naik="1" aria-pressed="false" title="${esc(t("thal.naik"))}" aria-label="${esc(t("thal.naik"))}">${jempolHtml(false)}</button>
  <button type="button" data-naik="0" aria-pressed="false" aria-expanded="false" title="${esc(t("thal.turun"))}" aria-label="${esc(t("thal.turun"))}">${jempolHtml(true)}</button>
  <div class="tny-alasan" role="group" aria-label="${esc(t("thal.alasan"))}" hidden>${ALASAN.map((k) => `<button type="button" data-alasan="${esc(k)}">${esc(t("thal.a." + k))}</button>`).join("")}</div>
  <p role="status"></p></div>`;
function pasangNilai(a, d) {
  const kotak = a.querySelector(".tny-nilai");
  kotak.addEventListener("click", async (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const alasan = b.dataset.alasan, naik = b.dataset.naik === "1", daftar = kotak.querySelector(".tny-alasan"), kabar = kotak.querySelector("[role=status]");
    if (!alasan) { // chrome urgent: tombol terpilih seketika
      for (const x of kotak.querySelectorAll("[data-naik]")) x.setAttribute("aria-pressed", String(x === b));
      daftar.hidden = naik;
      kotak.querySelector('[data-naik="0"]').setAttribute("aria-expanded", String(!naik));
      kabar.textContent = "";
      if (!naik) return;
    }
    try {
      const r = await api("/api/tanya/nilai", { metode: "POST", badan: { pertanyaan: d.pertanyaan, naik: !alasan, alasan, mode: d.mode, alat: d.alat, jalur: location.pathname } });
      daftar.hidden = true;
      kabar.textContent = t(r.tersimpan ? "thal.terima" : "thal.belum_aktif");
      if (r.tersimpan) for (const x of kotak.querySelectorAll("button")) x.disabled = true;
    } catch (err) { kabar.textContent = tanyaGalat(err); }
  });
}

/** d = jawaban server { pertanyaan, status: "jawab"|"potongan"|"kosong", klaim[], potongan[], dibuang, model }. Mengembalikan <article>. */
export function kartuJawab(d) {
  const a = document.createElement("article");
  a.className = "tny-kartu";
  const pot = new Map((d.potongan || []).map((p) => [p.n, p]));
  // Jawaban alat data bukan keluaran model: tanpa label peringatan, dan kutipan yang hanya mengulang kalimat tidak ditampilkan.
  const data = d.mode === "data", kalimat = new Set(data ? d.klaim.map((k) => k.pernyataan) : []);
  const labelMesin = `<p class="tny-mesin">${data ? `<span class="jm-pil">${esc(t("tny.dari_data"))}</span>` : `<span class="jm-pil jm-pil-warn">${ikon("peringatan", 14)}${esc(t("tny.mesin"))}</span>`}${d.dibuang ? `<span class="jm-pil">${ikon("centang", 14)}${esc(t("tny.dibuang", { n: d.dibuang }))}</span>` : ""}</p>`;
  let isi;
  if (d.status === "jawab" && d.klaim?.length) {
    const rujuk = [...new Set(d.klaim.map((k) => k.n))].filter((n) => pot.has(n));
    isi = `${labelMesin}<div class="tny-jawab">${d.klaim.map((k) => `<p class="tny-klaim">${esc(k.pernyataan)} ${pot.has(k.n) ? tautanHtml(pot.get(k.n).url, esc(k.n), "tny-sit") : ""}${k.terjemahan ? `<br><small class="jm-bantu">${esc(t("tny.terjemahan"))}: ${esc(k.terjemahan)}</small>` : ""}</p>`).join("")}</div>
      <h4 class="tny-h">${ikon("tautan", 16)}<span>${esc(t("tny.sumber"))}</span></h4>
      <ol class="tny-daftar">${rujuk.map((n) => { const q = d.klaim.find((k) => k.n === n)?.teks; return butirSumber(pot.get(n), kalimat.has(q) ? null : q); }).join("")}</ol>`;
  } else if (d.status === "potongan" && d.potongan?.length) {
    isi = `<p class="tny-info">${ikon("info", 18)}<span>${esc(t(d.model ? "tny.tanpa_kutipan" : "tny.tanpa_model"))}</span></p>${d.dibuang ? labelMesin : ""}
      <h4 class="tny-h">${ikon("daftar", 16)}<span>${esc(t("tny.potongan"))}</span></h4><ol class="tny-daftar">${d.potongan.map((p) => butirSumber(p)).join("")}</ol>`;
  } else {
    isi = `<p class="tny-info tny-kosong">${ikon("cari2", 22)}<span>${esc(t("tny.kosong"))}</span></p>`;
  }
  a.innerHTML = `<h3 class="tny-q">${esc(d.pertanyaan)}</h3>${isi}${nilaiHtml()}`;
  pasangNilai(a, d);
  return a;
}

/** Hantu pemuatan + kartu galat, dipakai pemanggil saat menunggu / gagal. */
export const tanyaMuat = () => `<div class="jm-hantu" role="status" aria-label="${esc(t("jm.memuat"))}"><i></i><i></i><i></i></div>`;
export const tanyaRusak = (e) => `<p class="tny-info" role="alert">${ikon("peringatan", 20)}<span>${esc(tanyaGalat(e))}</span></p>`;
