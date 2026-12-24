/* Spanduk pengumuman pengelola di bawah menu, di semua halaman sesudah masuk. Satu per satu; "Mengerti" mencatat sudah dibaca di server. */
import { t } from "/i18n.js";
import { api, esc, ikon } from "/inti/umum.js";

const URUT = { mendesak: 0, penting: 1, info: 2 }, KUNCI = "jm-pengumuman", UMUR = 5 * 60e3;
const amanTautan = (u) => (/^(\/(?!\/)|https:\/\/)/.test(u || "") ? u : "");
export async function pasangPengumuman() {
  let baris = null;
  try { const s = JSON.parse(sessionStorage.getItem(KUNCI)); if (s && Date.now() - s.pada < UMUR) baris = s.baris; } catch { /* simpanan rusak: ambil ulang */ }
  if (!baris) baris = (await api("/api/pengumuman")).baris;
  const simpan = () => { try { sessionStorage.setItem(KUNCI, JSON.stringify({ pada: Date.now(), baris })); } catch { /* penyimpanan penuh */ } };
  simpan();
  if (!document.querySelector('link[href^="/inti/borang.css"]')) document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href: "/inti/borang.css" }));
  const el = document.createElement("aside");
  el.className = "pn-spanduk"; el.setAttribute("aria-label", t("pn.label"));
  const tampil = () => {
    const x = baris.filter((b) => !b.dibaca).toSorted((a, b) => URUT[a.tingkat] - URUT[b.tingkat] || b.id - a.id)[0];
    if (!x) { el.remove(); return; }
    el.dataset.tingkat = x.tingkat;
    el.innerHTML = `${ikon(x.tingkat === "info" ? "info" : "peringatan", 20)}<div><b>${esc(x.judul)}</b><p>${esc(x.isi)}</p>${amanTautan(x.tautan) ? `<a href="${esc(amanTautan(x.tautan))}">${esc(t("pn.buka"))}</a>` : ""}</div><button type="button" class="jm-tbl jm-tbl-kecil" data-id="${Number(x.id)}">${esc(t("pn.mengerti"))}</button>`;
    if (!el.isConnected) (document.getElementById("subnav") || document.getElementById("kepala"))?.after(el);
  };
  el.addEventListener("click", (e) => {
    const b = e.target.closest("[data-id]");
    if (!b) return;
    const x = baris.find((y) => y.id === Number(b.dataset.id)); x.dibaca = true; simpan(); tampil();
    api(`/api/pengumuman/${Number(x.id)}/baca`, { metode: "POST", badan: {} }).catch(() => {});
  });
  tampil();
}
