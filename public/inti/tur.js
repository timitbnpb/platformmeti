/* Tur pertama masuk (G45-1404; ALUR gelombang 4 §13). Server menjawab jalur akun dan apakah versinya perlu tampil (GET /api/tur);
   isi langkah dari /data/teks_tur.json (id dan en; maksimal 6 langkah per jalur). Dialog asli <dialog> dibuka showModal():
   fokus, inert, dan Escape diurus peramban. Escape atau Lewati = "lewati", langkah terakhir = "selesai" (POST /api/tur/:tur/selesai).
   "Ulangi tur" (bukaTur({ ulang: true }), peristiwa "jm:tur", atau ?tur=ulang) membuka lagi tanpa mengubah catatan.
   Gerak hanya opacity/transform dan hanya bila pengguna tidak meminta gerak dikurangi (inti/tur.css). */
import { t, bahasa, bahasaData } from "/i18n.js";
import { api, esc, ikon, nanti } from "/inti/umum.js";

const MAKS = 6;
const dalamSitus = (u) => (typeof u === "string" && /^\/[^/\\]/.test(u) ? u : "");
let dlg = null, S = null, meminta = false;

function gambar() {
  const l = S.langkah[S.i], z = bahasa(), b = bahasaData(), akhir = S.i === S.langkah.length - 1, tautan = dalamSitus(l.tautan);
  dlg.innerHTML = `<div class="tur-isi"><p class="tur-ke" id="turKe">${esc(t("tur.langkah", { a: S.i + 1, b: S.langkah.length }))}</p>
    <span class="tur-ik" aria-hidden="true">${ikon(l.ikon || "info", 28)}</span>
    <h1 id="turJ" tabindex="-1">${esc(l.judul?.[z] ?? l.judul?.[b] ?? l.judul?.id ?? "")}</h1>
    <p class="tur-teks">${esc(l.isi?.[z] ?? l.isi?.[b] ?? l.isi?.id ?? "")}</p>
    ${tautan ? `<a class="tur-taut" href="${esc(tautan)}" data-tur="buka">${esc(t("tur.buka"))}</a>` : ""}
    <ol class="tur-titik" aria-hidden="true">${S.langkah.map((_, i) => `<li${i === S.i ? ' class="on"' : ""}></li>`).join("")}</ol>
    <div class="tur-aksi"><button type="button" class="jm-tbl" data-tur="lewati">${esc(t(S.ulang ? "jm.tutup" : "tur.lewati"))}</button><span class="tur-ruang"></span>
      ${S.i ? `<button type="button" class="jm-tbl" data-tur="kembali">${ikon("panah-kiri", 16)}<span>${esc(t("tur.kembali"))}</span></button>` : ""}
      <button type="button" class="jm-tbl jm-tbl-utama" data-tur="${akhir ? "selesai" : "lanjut"}" autofocus>${akhir ? ikon("centang", 16) : ""}<span>${esc(t(akhir ? "tur.selesai" : "tur.lanjut"))}</span>${akhir ? "" : ikon("panah-kanan", 16)}</button></div></div>`;
}
/* catat sekali per pembukaan; gagal mencatat tidak mengganggu pengguna (tur muncul lagi di kunjungan berikut) */
function catat(hasil) {
  if (!S || S.ulang || S.tercatat) return;
  S.tercatat = true;
  api(`/api/tur/${encodeURIComponent(S.tur)}/selesai`, { metode: "POST", badan: { versi: S.versi, hasil } }).catch(() => {});
}
function siapkan() {
  if (dlg) return;
  if (!document.querySelector('link[href="/inti/tur.css"]')) document.head.insertAdjacentHTML("beforeend", '<link rel="stylesheet" href="/inti/tur.css">');
  dlg = document.createElement("dialog");
  dlg.className = "jm-dlg tur-dlg"; dlg.setAttribute("aria-labelledby", "turJ"); dlg.setAttribute("aria-describedby", "turKe");
  document.body.append(dlg);
  dlg.addEventListener("click", (e) => {
    const a = e.target.closest("[data-tur]")?.dataset.tur;
    if (!a) return;
    if (a === "lanjut" || a === "kembali") { S.i += a === "lanjut" ? 1 : -1; gambar(); dlg.querySelector("#turJ").focus(); return; }
    catat(a === "lewati" ? "lewati" : "selesai"); // "buka" (tautan langkah) dan "selesai": pengguna sudah memakai turnya
    if (a !== "buka") dlg.close();
  });
  dlg.addEventListener("close", () => catat("lewati")); // Escape dan gestur kembali menutup lewat peramban
}

/** Buka tur. Tanpa argumen: jalur pertama yang belum selesai pada versi terbaru (tidak ada = diam). { ulang: true }: jalur dasar lagi, tanpa mencatat. */
export async function bukaTur({ ulang = false } = {}) {
  if (dlg?.open || meminta) return;
  meminta = true; // beranda dan kepala halaman bisa memanggil bersamaan
  let tur, teks;
  try { [tur, teks] = await Promise.all([api("/api/tur"), fetch("/data/teks_tur.json").then((r) => (r.ok ? r.json() : null))]); } catch { meminta = false; return; }
  const pilih = ulang ? (tur.tur || [])[0] : (tur.tur || []).find((x) => x.tampil);
  const langkah = (teks?.langkah?.[pilih?.tur] || []).slice(0, MAKS);
  meminta = false;
  if (!pilih || !langkah.length) return;
  siapkan();
  S = { tur: pilih.tur, versi: pilih.versi, langkah, i: 0, ulang, tercatat: false };
  gambar();
  dlg.showModal();
}

/** Dipanggil halaman sesudah isinya dapat dipakai: tur tidak menutup pemuatan. */
export function pasangTur() {
  const ulang = new URLSearchParams(location.search).get("tur") === "ulang";
  const mulai = () => nanti(() => bukaTur({ ulang }));
  if ("requestIdleCallback" in window) requestIdleCallback(mulai, { timeout: 3000 }); else setTimeout(mulai, 1200);
}
document.addEventListener("jm:tur", () => bukaTur({ ulang: true }));
