/* Naskah kebijakan (PENGETAHUAN-MITRA K-1): tab di /pustaka dan halaman naskah /pustaka/kebijakan/<id>.
   Server hanya mengirim naskah yang izin penulisnya tercatat (GET /api/naskah-kebijakan); admin menerima semuanya beserta status izinnya.
   Kedudukan naskah selalu tertulis: pandangan penulis atau posisi resmi METI. INP: tab dan saringan berubah seketika, daftar menyusul lewat nanti(). */
import { t, angka, tanggal } from "/i18n.js";
import { api, esc, ikon, nanti, debounce, hantuHtml, kosongHtml, galatHtml } from "/inti/umum.js";
import { cariHtml, pilihHtml, exHtml, sumberHtml } from "/inti/komponen.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";
import { siapHtml } from "/inti/siap.js";
import { khFaktaHtml } from "/inti/kh.js";

const ASAL = ["pusat", "bidang", "wilayah", "komite", "institute", "energi_muda"], JENIS = ["naskah_kebijakan", "kajian", "kertas_kerja"];
const PIL_IZIN = { diberikan: "jm-pil-ok", belum: "jm-pil-warn", ditolak: "jm-pil-bad", dicabut: "jm-pil-bad" };
const $ = (id) => document.getElementById(id);
const kedudukanHtml = (r) => `<span class="jm-pil ${r.kedudukan === "posisi_resmi" ? "jm-pil-ok" : ""}">${esc(t("nkb.kd." + r.kedudukan))}</span>`;
const asalTeks = (r) => [t("nkb.asal." + r.asal), r.asal_rinci].filter(Boolean).join(", ");
const ukuran = (b) => (b >= 1048576 ? `${angka(Math.round(b / 104857.6) / 10)} MB` : `${angka(Math.max(1, Math.round(b / 1024)))} KB`);

/* ---------- tab di /pustaka ---------- */
const S = { q: "", asal: "", jenis: "", hal: 1 };
async function muatDaftar() {
  const el = $("nkbDaftar"), minta = new URLSearchParams(Object.entries(S).filter(([, v]) => v !== "")).toString();
  let d;
  try { d = await api("/api/naskah-kebijakan?" + minta); } catch (e) { el.innerHTML = e.kode === "fitur_belum_aktif" ? siapHtml("nkb.siap") : galatHtml(e.kode || "umum"); return; }
  if (minta !== new URLSearchParams(Object.entries(S).filter(([, v]) => v !== "")).toString()) return; // balasan lama
  if (!d.total) { el.innerHTML = kosongHtml(S.q || S.asal || S.jenis ? "nkb.kosong.saring" : "nkb.kosong"); return; }
  const kolom = ["judul", "asal", "jenis", "kedudukan", "tanggal"];
  el.innerHTML = `<div class="jm-gulir"><table class="jm-tabel" data-urut="tidak"><thead><tr>${kolom.map((k) => `<th scope="col">${esc(t("nkb.k." + k))}</th>`).join("")}</tr></thead><tbody>${d.baris.map((r) => `<tr>
    <td data-l="${esc(t("nkb.k.judul"))}"><span class="jm-ringkas-sel"><b><a href="/pustaka/kebijakan/${Number(r.id)}">${esc(r.judul)}</a></b><small>${esc(r.penulis)}${r.nomor_seri ? ", " + esc(t("nkb.seri", { nomor: r.nomor_seri })) : ""}</small>${r.izin && r.izin !== "diberikan" ? `<small><span class="jm-pil ${PIL_IZIN[r.izin] || ""}">${esc(t("nkb.izin." + r.izin))}</span></small>` : ""}</span></td>
    <td data-l="${esc(t("nkb.k.asal"))}">${esc(asalTeks(r))}</td><td data-l="${esc(t("nkb.k.jenis"))}">${esc(t("nkb.jenis." + r.jenis))}</td>
    <td data-l="${esc(t("nkb.k.kedudukan"))}">${kedudukanHtml(r)}</td><td data-l="${esc(t("nkb.k.tanggal"))}" class="jm-nowrap">${esc(r.tanggal ? tanggal(r.tanggal) : "-")}</td></tr>`).join("")}</tbody></table></div>
    ${paginasiHtml({ hal: S.hal, total: d.total, per: d.per, satuan: "nkb.satuan" })}`;
}
function gambarTab() {
  const panel = $("puKebijakan");
  const saringHtml = () => `<div class="jm-bar">${cariHtml({ id: "nkbQ", label: t("nkb.cari") })}${pilihHtml({ id: "nkbAsal", ikon: "gedung", label: t("nkb.semua.asal"), opsi: [["", t("nkb.semua.asal")], ...ASAL.map((k) => [k, t("nkb.asal." + k)])], nilai: S.asal })}${pilihHtml({ id: "nkbJenis", ikon: "jenis", label: t("nkb.semua.jenis"), opsi: [["", t("nkb.semua.jenis")], ...JENIS.map((k) => [k, t("nkb.jenis." + k)])], nilai: S.jenis })}</div>`;
  panel.innerHTML = exHtml({ id: "nkb", ikon: "kajian", topik: t("nkb.ey"), judulHtml: esc(t("nkb.j")), subHtml: esc(t("nkb.sub")),
    isiHtml: `<p class="jm-bantu">${esc(t("nkb.kedudukan.d"))}</p>${saringHtml()}<div id="nkbDaftar" aria-live="polite">${hantuHtml(4)}</div>`, aksiHtml: sumberHtml(esc(t("nkb.sumber"))) });
  $("nkbQ").value = S.q;
  muatDaftar();
}
export function pasangKebijakan() {
  const tab = $("puTab"), panel = $("puKebijakan"), koleksi = $("puKoleksi");
  if (!tab || !panel || !koleksi) return;
  const TAB = [...tab.querySelectorAll("[data-putab]")];
  function pilih(k, fokus = false) {
    for (const b of TAB) { const on = b.dataset.putab === k; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; if (on && fokus) b.focus(); }
    panel.hidden = k !== "kebijakan"; koleksi.hidden = k === "kebijakan";
    const u = new URL(location.href);
    if (k === "kebijakan") u.searchParams.set("tab", "kebijakan"); else u.searchParams.delete("tab");
    history.replaceState(null, "", u);
    if (k === "kebijakan" && !panel.firstElementChild) { panel.innerHTML = hantuHtml(4); nanti(gambarTab); }
  }
  tab.addEventListener("click", (e) => { const b = e.target.closest("[data-putab]"); if (b) pilih(b.dataset.putab); });
  tab.addEventListener("keydown", (e) => {
    if (!["ArrowRight", "ArrowLeft"].includes(e.key)) return;
    e.preventDefault();
    pilih(TAB[(TAB.findIndex((b) => b.getAttribute("aria-selected") === "true") + 1) % TAB.length].dataset.putab, true);
  });
  const ulang = () => { S.hal = 1; nanti(muatDaftar); }, tunda = debounce(ulang, 250);
  panel.addEventListener("input", (e) => { if (e.target.id === "nkbQ") { S.q = e.target.value.trim(); tunda(); } });
  panel.addEventListener("change", (e) => { const k = { nkbAsal: "asal", nkbJenis: "jenis" }[e.target.id]; if (k) { S[k] = e.target.value; ulang(); } });
  panel.addEventListener("click", (e) => {
    if (e.target.closest("[data-aksi=ulang]")) return void muatDaftar();
    const b = e.target.closest("[data-hal]"); if (!b || b.disabled) return;
    S.hal = Number(b.dataset.hal); sorotHalaman(b, S.hal);
    nanti(() => { muatDaftar(); panel.scrollIntoView({ block: "start" }); });
  });
  document.addEventListener("jm:bahasa", () => { if (panel.firstElementChild) gambarTab(); });
  if (new URLSearchParams(location.search).get("tab") === "kebijakan") pilih("kebijakan");
}

/* ---------- halaman naskah ---------- */
function naskahHtml(r) {
  const fakta = [["jenis", t("nkb.jenis." + r.jenis)], ["bahasa", t("nkb.bahasa." + r.bahasa)], ["tema", r.tema], ["seri", r.nomor_seri]].filter(([, v]) => v);
  const izinHtml = () => (r.izin && r.izin !== "diberikan" ? `<p class="jm-bantu"><span class="jm-pil ${PIL_IZIN[r.izin] || ""}">${esc(t("nkb.izin." + r.izin))}</span> ${esc(t("nkb.izin.admin"))} <a href="/admin?tab=naskahkebijakan">${esc(t("nkb.izin.kelola"))}</a></p>` : "");
  return `<nav class="jm-bantu" aria-label="${esc(t("nkb.kembali.label"))}"><a href="/pustaka?tab=kebijakan">${ikon("panah-kiri", 16)} ${esc(t("nkb.kembali"))}</a></nav>
    <section class="jm-kh" aria-labelledby="nkbJudul"><div class="jm-kh-teks">
      <p class="jm-kh-ey">${ikon("kajian", 16)}<span>${esc(t("nkb.jenis." + r.jenis))}</span></p>
      <h1 id="nkbJudul">${esc(r.judul)}</h1>
      <p class="jm-kh-lead">${kedudukanHtml(r)} ${esc(t("nkb.kd." + r.kedudukan + ".d"))}</p>${izinHtml()}
    </div><div class="jm-kh-sisi">${khFaktaHtml([{ ikon: "orang", label: t("nkb.f.penulis"), nilai: r.penulis }, { ikon: "gedung", label: t("nkb.f.asal"), nilai: asalTeks(r) }, { ikon: "kalender", label: t("nkb.f.tanggal"), nilai: r.tanggal ? tanggal(r.tanggal, { gaya: "panjang" }) : "" }, { ikon: "tag", label: t("nkb.f.seri"), nilai: r.nomor_seri }])}</div></section>
    ${exHtml({ id: "nkb-ringkas", ikon: "ringkasan", topik: t("nkb.ringkas.ey"), judulHtml: esc(t("nkb.ringkas.j")), isiHtml: r.ringkas ? `<p>${esc(r.ringkas)}</p>` : kosongHtml("nkb.ringkas.kosong") })}
    ${exHtml({ id: "nkb-fakta", ikon: "info", topik: t("nkb.fakta.ey"), judulHtml: esc(t("nkb.fakta.j")),
      isiHtml: khFaktaHtml(fakta.map(([k, v]) => ({ ikon: { jenis: "jenis", bahasa: "teks", tema: "topik", seri: "tag" }[k], label: t("nkb.f." + k), nilai: v }))),
      aksiHtml: r.ada_berkas ? `<a class="jm-tbl jm-tbl-utama" href="/api/naskah-kebijakan/${Number(r.id)}/berkas" download>${ikon("unduh", 16)}<span>${esc(t("nkb.unduh"))}</span></a>` : "",
      kakiHtml: `<p class="jm-bantu">${esc(r.ada_berkas ? t("nkb.berkas.ada", { nama: r.berkas_nama, ukuran: ukuran(r.berkas_ukuran) }) : t("nkb.berkas.belum"))}</p>` })}`;
}
async function halamanNaskah() {
  const { mulaiHalaman } = await import("/inti/kepala.js");
  await mulaiHalaman();
  const el = $("nkbHalaman"), id = location.pathname.split("/").filter(Boolean)[2];
  let r = null, kode = null;
  const gambar = () => {
    if (r) { el.innerHTML = naskahHtml(r); document.title = `${r.judul} | ${t("nkb.j")}`; }
    else el.innerHTML = kode === "fitur_belum_aktif" ? siapHtml("nkb.siap") : kode === "tidak-ada" ? `${kosongHtml("nkb.tidak_ada")}<p><a class="jm-tbl" href="/pustaka?tab=kebijakan">${esc(t("nkb.kembali"))}</a></p>` : galatHtml(kode || "umum");
  };
  try { r = await api("/api/naskah-kebijakan/" + encodeURIComponent(id)); } catch (e) { kode = e.status === 404 ? "tidak-ada" : e.kode || "umum"; }
  gambar();
  el.addEventListener("click", (e) => { if (e.target.closest("[data-aksi=ulang]")) location.reload(); });
  document.addEventListener("jm:bahasa", gambar);
}
if (document.body.dataset.halaman === "naskah-kebijakan") halamanNaskah();
