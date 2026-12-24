/* "Tanya tentang halaman ini" (B55): isi panel obrolan melayang. Yang dikirim sebagai konteks hanya jalur dan saringan;
   server memvalidasinya lewat peta situs dan data (src/tanya_alat.js konteksHalaman). Percakapan hanya selama halaman terbuka. */
import { t } from "/i18n.js";
import { esc } from "/inti/umum.js";
import { rumah } from "/inti/peta_situs.js";
import { PROV } from "/analisis/alat.js";
import { kartuJawab, muatGayaTanya, tanyaKirim, tanyaMuat, tanyaRusak } from "/inti/tanya_kartu.js";

const SARINGAN = ["id", "prov", "teknologi", "status"];
export function konteks(loc = location) {
  const q = new URLSearchParams(loc.search);
  return { jalur: loc.pathname, saringan: Object.fromEntries(SARINGAN.filter((k) => q.get(k)).map((k) => [k, q.get(k).slice(0, 80)])) };
}

/** Tiga pertanyaan contoh menurut halaman. */
export function contoh({ jalur, saringan } = konteks()) {
  const g = rumah(jalur), induk = g?.jalur, prov = PROV[induk === "/wilayah" ? jalur.split("/")[2] || saringan.prov : saringan.prov] || (PROV[saringan.prov] ? "" : saringan.prov);
  const tiga = (k, p) => [1, 2, 3].map((i) => t(k + i, p));
  if (induk === "/p" || (induk === "/proyek" && saringan.id)) return tiga("thal.q.p");
  if (induk === "/regulasi") return saringan.id ? tiga("thal.q.r") : tiga("tny.q.regulasi");
  if (prov && Object.values(PROV).includes(prov)) return tiga("thal.q.wil", { prov });
  if (g?.grup === "wilayah") return tiga("tny.q.provinsi");
  if (g?.grup === "proyek") return tiga("tny.q.proyek");
  return tiga("tny.q.nasional");
}

let riwayat = [], ctl = null;
export function pasangTanyaHal(wadah) {
  muatGayaTanya();
  wadah.innerHTML = `<div class="tny-hasil" aria-live="polite"></div>
    <ul class="tny-contoh tny-hal-contoh" aria-label="${esc(t("tny.contoh"))}">${contoh().map((q) => `<li><button type="button" data-q="${esc(q)}">${esc(q)}</button></li>`).join("")}</ul>
    <form class="tny-hal-form"><input type="text" name="q" maxlength="300" minlength="5" required autocomplete="off" aria-label="${esc(t("thal.tulis"))}" placeholder="${esc(t("thal.tulis"))}"><button type="submit" class="jm-tbl jm-tbl-utama">${esc(t("tny.kirim"))}</button></form>`;
  const hasil = wadah.querySelector(".tny-hasil"), form = wadah.querySelector("form");
  hasil.append(...riwayat.map(kartuJawab));
  async function tanya(q) {
    q = q.trim();
    if (q.length < 5) return;
    ctl?.abort(); ctl = new AbortController();
    const tunggu = document.createElement("div");
    tunggu.className = "tny-tunggu"; tunggu.innerHTML = tanyaMuat();
    hasil.querySelector(".tny-tunggu")?.remove(); hasil.append(tunggu); tunggu.scrollIntoView({ block: "nearest" });
    try {
      const akhir = riwayat.at(-1), d = await tanyaKirim(q, ctl.signal, { sebelum: akhir?.maksud || akhir?.pertanyaan, halaman: konteks() });
      riwayat = [...riwayat, d].slice(-6);
      const kartu = kartuJawab(d);
      tunggu.replaceWith(kartu); form.reset(); kartu.scrollIntoView({ block: "start" });
    } catch (e) { if (e.name !== "AbortError") tunggu.innerHTML = tanyaRusak(e); }
  }
  form.addEventListener("submit", (e) => { e.preventDefault(); tanya(form.elements.q.value); });
  wadah.addEventListener("click", (e) => { const b = e.target.closest("[data-q]"); if (b) tanya(b.dataset.q); });
}
