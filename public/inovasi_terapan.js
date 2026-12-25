/* Tab "Inovasi terapan" di /penerapan: katalog teknologi energi terbarukan yang bisa diterapkan di Indonesia (brief pemilik butir 7).
   Data /data/inovasi_terapan.json. Saring menurut kata (masalah, nama, wilayah), golongan, kesiapan, dan jenis bukti; kartu berpaginasi bernomor.
   Jenis bukti (simulasi, purwarupa, lapangan, klaim) selalu terlihat di kartu dan di tiap manfaat. TRL dan kesiapan adalah penilaian penyusun.
   INP: chip dan nomor halaman berubah seketika, daftar digambar lewat nanti(). */
import { t, angka } from "/i18n.js";
import { esc, ikon, nanti, debounce, kosongHtml } from "/inti/umum.js";
import { exHtml, cariHtml, hitungHtml } from "/inti/komponen.js";
import { paginasiHtml, sorotHalaman, perLayar } from "/inti/paginasi.js";
import { L, nf, ada, rujukHtml, bolaHtml } from "/kajian_program_alat.js";

const PIL = { lapangan: "ok", purwarupa: "warn", simulasi: "warn", klaim: "bad" };
/** Pil jenis bukti, dipakai juga oleh bahasan hibrida. */
export const pilBuktiHtml = (j) => `<span class="jm-pil jm-pil-${PIL[j] || "mati"}"><span>${esc(t("int.bukti." + (PIL[j] ? j : "lain")))}</span></span>`;
const HIBRIDA = ["hibrida-surya-angin-kendali-cerdas", "jaringan-mikro-hibrida"];
const PER = perLayar(6), norm = (s) => String(s ?? "").toLowerCase();
let D = null, el = null;
const S = { q: "", gol: "", siap: "", bukti: "", hal: 1 };

const srcHtml = (ids) => rujukHtml(ids, D.sumber);
const buktiAda = (x) => [...new Set(x.manfaat.map((m) => m.jenis_bukti))];
const butirHtml = (kunci, teks) => (teks ? `<div><dt>${esc(t(kunci))}</dt><dd>${esc(teks)}</dd></div>` : "");
const biayaHtml = (b) => {
  if (!b || !(ada(b.nilai) || ada(b.min) || ada(b.maks))) return `<dd>${esc(t("kjp.belum"))}</dd>`;
  const v = ada(b.min) && ada(b.maks) && b.min !== b.maks ? t("int.rentang", { a: nf(b.min), b: nf(b.maks) }) : nf(b.nilai ?? b.min ?? b.maks);
  return `<dd><b>${esc(v)}</b> ${esc(L(b.satuan))} ${srcHtml(b.sumber)}</dd>`;
};
const manfaatHtml = (m) => `<li>${pilBuktiHtml(m.jenis_bukti)}<span>${ada(m.nilai) ? `<b>${esc(nf(m.nilai))}${L(m.satuan) ? " " + esc(L(m.satuan)) : ""}</b>. ` : ""}${esc(L(m.isi))} ${srcHtml(m.sumber)}</span></li>`;
const kartuHtml = (x) => `<article class="pnr-terap int-kartu" id="i-${esc(x.id)}"><header><h3>${esc(L(x.nama))} ${srcHtml(x.sumber)}</h3>
  <p class="pnr-tanda"><span class="pnr-tek">${esc(t("int.gol." + x.golongan))}</span><span class="jm-pil jm-pil-mati">${esc(t("int.trl", { n: x.trl }))}</span><span class="int-siap">${bolaHtml(x.kesiapan_indonesia, t("int.siap_n", { n: x.kesiapan_indonesia }))}<span>${esc(t("int.siap." + x.kesiapan_indonesia))}</span></span></p></header>
  <p class="int-bukti"><b>${esc(t("int.bukti"))}</b>${buktiAda(x).map((j) => pilBuktiHtml(j)).join("") || `<span class="jm-bantu">${esc(t("kjp.belum"))}</span>`}</p>
  <p>${esc(L(x.masalah))}</p>
  <h4>${esc(t("int.cara"))}</h4><ol class="int-alur">${x.cara_kerja.map((c, i) => `<li><span class="int-no">${angka(i + 1)}</span><span>${esc(L(c))}</span></li>`).join("")}</ol>
  <h4>${esc(t("int.manfaat"))}</h4><ul class="int-manfaat">${x.manfaat.map((m) => manfaatHtml(m)).join("")}</ul>
  <dl class="pnr-butir"><div><dt>${esc(t("int.b.biaya"))}</dt>${biayaHtml(x.biaya)}</div>${butirHtml("int.b.mulai", L(x.siapa_bisa_memulai))}</dl>
  <details class="an-cara"><summary>${ikon("info", 16)}${esc(t("int.rinci"))}</summary>
    <h4>${esc(t("int.langkah"))}</h4><ol class="int-langkah">${x.langkah_awal.map((c) => `<li>${esc(L(c))}</li>`).join("")}</ol>
    <dl class="pnr-butir">${butirHtml("int.b.komponen", x.komponen.map(L).join(", "))}<div><dt>${esc(t("int.b.cocok"))}</dt>${x.cocok_di.map((c) => `<dd><b>${esc(L(c.wilayah))}</b>: ${esc(L(c.alasan))}</dd>`).join("")}</div>${butirHtml("int.b.syarat", L(x.syarat))}${butirHtml("int.b.risiko", L(x.risiko))}${butirHtml("int.b.lama", x.lama_bulan ? t("int.bulan", { a: angka(x.lama_bulan[0]), b: angka(x.lama_bulan[1]) }) : t("kjp.belum"))}${butirHtml("int.b.trl", L(x.trl_dasar))}${butirHtml("int.b.siap", L(x.alasan_kesiapan))}</dl>
  </details>
  <p class="pnr-taut">${HIBRIDA.includes(x.id) ? `<a class="jm-tbl jm-tbl-kecil" href="/penerapan#hibrida">${ikon("kalkulator", 16)}<span>${esc(t("int.ke_hibrida"))}</span></a>` : ""}${/^\/[a-z-]+$/.test(x.halaman || "") && x.halaman !== "/penerapan" ? `<a class="jm-tbl jm-tbl-kecil" href="${esc(x.halaman)}">${ikon("panah-kanan", 16)}<span>${esc(t("int.ke_hal", { hal: t("ps.h." + x.halaman.slice(1)) }))}</span></a>` : ""}</p></article>`;

const cocok = (x) => (!S.gol || x.golongan === S.gol) && (S.siap === "" || String(x.kesiapan_indonesia) === S.siap) && (!S.bukti || buktiAda(x).includes(S.bukti))
  && (!S.q || norm(`${x.nama.id} ${x.nama.en} ${x.masalah.id} ${x.masalah.en} ${x.cocok_di.map((c) => `${c.wilayah.id} ${c.wilayah.en}`).join(" ")}`).includes(S.q));
function daftar() {
  const a = D.teknologi.filter(cocok);
  el.querySelector("#intHitung").textContent = t("pnr.hitung", { n: angka(a.length), total: angka(D.teknologi.length) });
  el.querySelector("#intDaftar").innerHTML = a.length ? a.slice((S.hal - 1) * PER, S.hal * PER).map((x) => kartuHtml(x)).join("") : kosongHtml("pnr.kosong");
  el.querySelector("#intPag").innerHTML = paginasiHtml({ hal: S.hal, total: a.length, per: PER, satuan: "int.u" });
}
function gambar() {
  if (!D) { el.innerHTML = exHtml({ id: "int-katalog", ikon: "labu", topik: t("int.ey"), judulHtml: esc(t("int.j_kosong")), isiHtml: `<p class="jm-bantu">${esc(t("int.belum"))}</p>` }); return; }
  const hitung = (f) => { const m = new Map(); for (const x of D.teknologi) for (const k of [].concat(f(x))) m.set(k, (m.get(k) || 0) + 1); return [...m].sort((a, b) => b[1] - a[1]); };
  const chipHtml = (grup, k, teks, n) => `<button type="button" data-int="${esc(grup)}" data-v="${esc(k)}" aria-pressed="${String(S[grup]) === String(k) ? "true" : "false"}"><span>${esc(teks)}</span><small>${angka(n)}</small></button>`;
  const deretHtml = (grup, label, opsi) => `<div class="jm-seg pnr-saring" role="group" aria-label="${esc(t(label))}">${chipHtml(grup, "", t("pnr.semua"), D.teknologi.length)}${opsi.map(([k, teks, n]) => chipHtml(grup, k, teks, n)).join("")}</div>`;
  const lapangan = D.teknologi.filter((x) => buktiAda(x).includes("lapangan")).length;
  el.innerHTML = exHtml({ id: "int-katalog", ikon: "labu", topik: t("int.ey"), judulHtml: esc(t("int.j", { n: angka(D.teknologi.length), l: angka(lapangan) })), subHtml: esc(t("int.sub")),
    aksiHtml: `<a class="jm-tbl jm-tbl-kecil" href="/direktori?tampil=inovasi">${ikon("daftar2", 16)}<span>${esc(t("int.direktori"))}</span></a>`,
    isiHtml: `<p class="int-catatan"><span class="jm-pil jm-pil-warn"><span>${esc(t("int.penilaian"))}</span></span><span>${esc(t("int.penilaian_ket"))}</span></p>
      <div class="jm-saring">${cariHtml({ id: "intQ", label: t("int.cari") })}${hitungHtml({ id: "intHitung", teks: "" })}</div>
      <h3 class="int-label">${esc(t("int.f.gol"))}</h3>${deretHtml("gol", "int.f.gol", hitung((x) => x.golongan).map(([k, n]) => [k, t("int.gol." + k), n]))}
      <h3 class="int-label">${esc(t("int.f.siap"))}</h3>${deretHtml("siap", "int.f.siap", hitung((x) => x.kesiapan_indonesia).sort((a, b) => b[0] - a[0]).map(([k, n]) => [k, t("int.siap." + k), n]))}
      <h3 class="int-label">${esc(t("int.f.bukti"))}</h3>${deretHtml("bukti", "int.f.bukti", hitung(buktiAda).map(([k, n]) => [k, t("int.bukti." + k), n]))}
      <div class="pnr-daftar pnr-dua int-daftar" id="intDaftar"></div><div id="intPag"></div>` });
  el.querySelector("#intQ").value = S.q;
  daftar();
}

export async function pasang(wadah) {
  el = wadah;
  D = await fetch("/data/inovasi_terapan.json", { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  if (D && !D.teknologi?.length) D = null;
  gambar();
  el.addEventListener("input", debounce((e) => { if (e.target.id === "intQ") { S.q = norm(e.target.value.trim()); S.hal = 1; nanti(daftar); } }));
  el.addEventListener("click", (e) => {
    const c = e.target.closest("[data-int]"), h = e.target.closest("#intPag [data-hal]");
    if (c) {
      S[c.dataset.int] = c.dataset.v; S.hal = 1;
      for (const x of c.parentElement.children) x.setAttribute("aria-pressed", String(x === c)); // chrome urgent
      nanti(daftar);
    }
    if (h && !h.disabled) { S.hal = +h.dataset.hal; sorotHalaman(h, S.hal); nanti(() => { daftar(); el.querySelector("#intDaftar").scrollIntoView({ block: "start" }); el.querySelector(`#intPag [data-hal="${S.hal}"]`)?.focus({ preventScroll: true }); }); }
  });
  document.addEventListener("jm:bahasa", () => nanti(gambar));
}
