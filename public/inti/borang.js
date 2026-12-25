/* Formulir bersama: medan dari daftar, dialog modal bawaan peramban, dan pembacaan nilainya. Dipakai ruang kerja, pemungutan suara, saran, pengumuman.
   medan: { nama, label (kunci i18n), jenis: teks|panjang|angka|tanggal|waktu|jam|pilih|cek|tautan, opsi: [[nilai, teks]], wajib, min, maks, nilai, bantu (kunci), penuh } */
import { t } from "/i18n.js";
import { esc, ikon, galatTeks, pesanHtml } from "/inti/umum.js";

const TIPE = { teks: "text", angka: "number", tanggal: "date", waktu: "datetime-local", jam: "time", tautan: "url" };
let nomor = 0;
const atributHtml = (m, id) => `id="${esc(id)}" name="${esc(m.nama)}"${m.wajib ? " required" : ""}${m.bantu ? ` aria-describedby="${esc(id)}-b"` : ""}`;
const panjangHtml = (m) => (m.jenis === "angka" ? `${m.min != null ? ` min="${Number(m.min)}"` : ""}${m.maks != null ? ` max="${Number(m.maks)}"` : ""} step="${m.bulat ? 1 : "any"}" inputmode="decimal"`
  : ["teks", "panjang", "tautan"].includes(m.jenis) ? `${m.min ? ` minlength="${Number(m.min)}"` : ""} maxlength="${Number(m.maks || 160)}"` : "");
const isianHtml = (m, id) => (m.jenis === "pilih"
  ? `<select class="jm-pilih" data-ikon="daftar" ${atributHtml(m, id)}>${m.opsi.map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(m.nilai ?? "") ? " selected" : ""}>${esc(l)}</option>`).join("")}</select>`
  : m.jenis === "panjang" ? `<textarea class="jm-isian" rows="4" ${atributHtml(m, id)}${panjangHtml(m)}>${esc(m.nilai ?? "")}</textarea>`
  : `<input class="jm-isian" type="${esc(TIPE[m.jenis])}" autocomplete="off" ${atributHtml(m, id)}${panjangHtml(m)}${m.jenis === "tautan" ? ' placeholder="https://" pattern="https://.+"' : ""} value="${esc(m.nilai ?? "")}">`);
export function medanHtml(m) {
  const id = "bo" + ++nomor, teks = m.teks ?? t(m.label);
  if (m.jenis === "cek") return `<label class="jm-cek jm-penuh bo-cek"><input type="checkbox" ${atributHtml(m, id)}${m.nilai ? " checked" : ""}><span>${esc(teks)}</span></label>`;
  return `<div class="jm-medan${m.penuh || m.jenis === "panjang" ? " jm-penuh" : ""}"><label for="${esc(id)}">${esc(teks)}${m.wajib ? "" : ` <span class="bo-ops">${esc(t("bo.opsional"))}</span>`}</label>${isianHtml(m, id)}${m.bantu ? `<p class="jm-bantu" id="${esc(id)}-b">${esc(t(m.bantu))}</p>` : ""}</div>`;
}
/** Isi formulir jadi objek siap kirim: kosong = null, angka = Number, waktu = detik unix, cek = boolean. */
export function bacaBorang(form, medan) {
  const d = {};
  for (const m of medan) {
    const el = form.elements[m.nama], v = m.jenis === "cek" ? el.checked : el.value.trim();
    d[m.nama] = m.jenis === "cek" ? v : v === "" ? null : m.jenis === "angka" || m.nomor ? Number(v) : m.jenis === "waktu" ? Math.floor(new Date(v).getTime() / 1000) : v;
  }
  return d;
}
/** Kirim dengan tombol terkunci dan pesan galat di dalam formulir. fn melempar GalatApi atau Error ber-teks. */
export async function kirimBorang(form, fn) {
  const b = form.querySelector("[type=submit]"), st = form.querySelector(".bo-status");
  b.disabled = true; b.setAttribute("aria-busy", "true"); st.innerHTML = "";
  try { await fn(); return true; }
  catch (e) { st.innerHTML = pesanHtml("galat", e.teks || galatTeks(e.kode || "jaringan")); return false; }
  finally { b.disabled = false; b.removeAttribute("aria-busy"); }
}
/** Dialog formulir. kirim(data) dijalankan saat isian sah; dialog menutup bila berhasil. isiHtml() = isi tambahan di atas medan. */
export function jendelaBorang({ judul, medan = [], tombol, kirim, ikonTombol = "centang", isiHtml = () => "" }) {
  const d = document.createElement("dialog"), id = "bo" + ++nomor;
  d.className = "jm-dlg bo-dlg"; d.setAttribute("aria-labelledby", id);
  d.innerHTML = `<form class="jm-form"><h2 id="${esc(id)}">${esc(judul)}</h2>${isiHtml()}<div class="jm-form-grid">${medan.map((m) => medanHtml(m)).join("")}</div><div class="bo-status" aria-live="polite"></div>
    <div class="jm-aksi"><button type="submit" class="jm-tbl jm-tbl-utama">${ikon(ikonTombol, 16)}<span>${esc(tombol)}</span></button><button type="button" class="jm-tbl" data-tutup>${esc(t("jm.batal"))}</button></div></form>`;
  d.addEventListener("click", (e) => { if (e.target.closest("[data-tutup]")) d.close(); });
  d.addEventListener("close", () => d.remove());
  d.addEventListener("submit", async (e) => { e.preventDefault(); if (await kirimBorang(e.target, () => kirim(bacaBorang(e.target, medan), e.target))) d.close(); });
  document.body.append(d); d.showModal();
  return d;
}
/** Batang capaian 0 sampai 100 tanpa lintasan; lebar lewat atribut SVG karena CSP menolak gaya sebaris. */
export const batangHtml = (persen, dari = 0) => { const a = Math.min(Math.max(dari, 0), 100), p = Math.min(Math.max(persen, 0), 100 - a); return `<svg class="bo-batang" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false"><rect x="${a.toFixed(2)}" width="${esc(Math.max(p, 0.6).toFixed(2))}" height="8" rx="1"/></svg>`; };
