// Mode pameran: analisis tampil layar penuh, berganti otomatis. Esc keluar, panah berpindah, spasi jeda.
// Gerak dikurangi: mulai dalam keadaan jeda. Layar ditahan menyala bila peramban menyediakan Wake Lock.
import { t, angka } from "/i18n.js";
import { esc, ikon } from "/inti/umum.js";
import { pilihHtml } from "/inti/komponen.js";
import { kartuAnalisis } from "/inti/analisis_kartu.js";
import { sumberAnalisis } from "/inti/papan_sumber.js";

export const SELANG = [10, 20, 40];
/** Indeks berikutnya, berputar. */
export const putar = (i, langkah, n) => (((i + langkah) % n) + n) % n;

export function pameran(K, ids, judul) {
  const daftar = ids.map((id) => K.find((a) => a.id === id)).filter(Boolean);
  if (!daftar.length) return;
  const tenang = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let i = 0, selang = SELANG[1], jalan = !tenang, jam = 0, kunci = null;
  const d = document.createElement("dialog");
  d.className = "ra-pameran";
  d.setAttribute("aria-label", t("ra.pameran"));
  const tombolHtml = (aksi, ik, teks) => `<button type="button" class="ra-ik" data-p="${esc(aksi)}" title="${esc(teks)}" aria-label="${esc(teks)}">${ikon(ik, 20)}</button>`;
  d.innerHTML = `<div class="ra-pm-bilah"><p><b>${esc(judul)}</b><span id="raPmNo" aria-live="polite"></span></p>
    ${pilihHtml({ id: "raPmSelang", ikon: "jam", label: t("ra.selang"), opsi: SELANG.map((s) => [s, t("ra.detik", { n: angka(s) })]), nilai: selang })}
    ${tombolHtml("mundur", "panah-kiri", t("ra.sebelum"))}<button type="button" class="jm-tbl" data-p="jeda" autofocus></button>${tombolHtml("maju", "panah-kanan", t("ra.sesudah"))}${tombolHtml("keluar", "tutup", t("ra.keluar"))}</div>
    ${tenang ? `<p class="jm-bantu">${esc(t("ra.tenang"))}</p>` : ""}<div class="ra-pm-isi"></div><p class="ra-pm-sumber"></p>`;
  const isi = d.querySelector(".ra-pm-isi");

  const jadwal = () => { clearTimeout(jam); if (jalan && daftar.length > 1) jam = setTimeout(() => ganti(1), selang * 1000); };
  const tombolJeda = () => { d.querySelector('[data-p="jeda"]').textContent = t(jalan ? "ra.jeda" : "ra.putar"); };
  function tampil() {
    const a = daftar[i], el = document.createElement("div");
    isi.replaceChildren(el);
    d.querySelector("#raPmNo").textContent = t("ra.posisi", { n: angka(i + 1), total: angka(daftar.length) });
    kartuAnalisis(a.id, el, { ringkas: true });
    const s = d.querySelector(".ra-pm-sumber");
    sumberAnalisis(a).then((x) => { if (daftar[i] === a) s.textContent = `${t("jm.sumber")}: ${x}`; });
    jadwal();
  }
  function ganti(langkah) { i = putar(i, langkah, daftar.length); tampil(); }
  const jeda = () => { jalan = !jalan; tombolJeda(); jadwal(); };
  const tahan = async () => { try { kunci = await navigator.wakeLock?.request("screen"); } catch { /* ditolak (hemat daya): layar ikut pengaturan perangkat */ } };
  const tampak = () => { if (document.visibilityState === "visible") tahan(); };
  const layarPenuh = () => { if (!document.fullscreenElement) d.close(); };

  d.addEventListener("click", (e) => {
    const x = e.target.closest("[data-p]")?.dataset.p;
    if (x === "keluar") d.close(); else if (x === "jeda") jeda(); else if (x) ganti(x === "maju" ? 1 : -1);
    if (e.target.closest("a[href]")) e.preventDefault(); // pameran tidak berpindah halaman
  });
  d.addEventListener("change", (e) => { if (e.target.id === "raPmSelang") { selang = +e.target.value; jadwal(); } });
  d.addEventListener("keydown", (e) => {
    if (e.target.matches("select")) return;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); ganti(e.key === "ArrowRight" ? 1 : -1); }
    else if (e.key === " " && !e.target.matches("button,summary")) { e.preventDefault(); jeda(); }
  });
  d.addEventListener("close", () => {
    clearTimeout(jam);
    document.removeEventListener("visibilitychange", tampak);
    document.removeEventListener("fullscreenchange", layarPenuh);
    kunci?.release().catch(() => {});
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    d.remove();
  });

  document.body.append(d);
  /* dialog tidak boleh jadi elemen layar penuh, jadi halaman yang dilayarpenuhkan lalu dialog di atasnya */
  document.documentElement.requestFullscreen?.().then(() => document.addEventListener("fullscreenchange", layarPenuh)).catch(() => {});
  d.showModal();
  document.addEventListener("visibilitychange", tampak);
  tahan();
  tombolJeda();
  tampil();
}
