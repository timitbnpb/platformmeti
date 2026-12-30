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
/* ---------- draf: isian yang belum terkirim bertahan di sessionStorage tab ini (dihapus saat keluar akun oleh bersihkanPerangkat) ---------- */
const RAHASIA = /sandi|password|totp|otp|rahasia|token/i;
/* kotak cari lembaga tidak bernama dan id-nya pencacah yang terus naik: penandanya nama medannya, supaya draf tetap cocok saat formulir dibuka lagi */
const namaDraf = (e) => e.name || (e.closest("[data-medan]") ? "@" + e.closest("[data-medan]").dataset.medan : e.id);
/* centang hanya disimpan bila bagian dari isian berskema ([data-medan]); persetujuan dan "terbitkan" tidak pernah dipulihkan */
const disimpan = (e) => namaDraf(e) && !e.hasAttribute("data-tanpa-draf") && !["file", "password", "submit", "button", "reset"].includes(e.type) && (e.type !== "hidden" || e.closest("[data-medan]"))
  && (!["checkbox", "radio"].includes(e.type) || e.closest("[data-medan]")) && e.autocomplete !== "one-time-code" && !e.readOnly && !RAHASIA.test(namaDraf(e));
const centang = (e) => e.type === "checkbox" || e.type === "radio";
const tanda = (e) => (centang(e) ? `${namaDraf(e)}=${e.value}` : namaDraf(e));
const sidik = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) | 0; return h >>> 0; };
/** Pulihkan lalu catat isian di dalam `wadah`. Kunci memuat id akun (komputer bersama) dan nilai awalnya (draf atas data yang sudah berubah diabaikan).
    Kembalian: { pulih, buang() }. buang() dipanggil sesudah terkirim atau Batal. */
export function pasangDraf(wadah, bagian) {
  let akun;
  try { akun = JSON.parse(sessionStorage.getItem("jm-saya"))?.id; } catch (e) { /* penyimpanan diblokir */ }
  if (!akun) return { pulih: false, buang() {} };
  const semua = () => [...wadah.querySelectorAll("input, select, textarea")].filter(disimpan);
  const isi = () => JSON.stringify(Object.fromEntries(semua().map((e) => [tanda(e), centang(e) ? e.checked : e.value])));
  const kunci = `jm-draf:${akun}:${sidik(bagian + isi())}`;
  let pulih = false;
  try {
    const d = JSON.parse(sessionStorage.getItem(kunci));
    for (const e of d ? semua() : []) {
      const v = d[tanda(e)];
      if (v === undefined || (centang(e) ? e.checked === v : e.value === v) || (e.options && ![...e.options].some((o) => o.value === v))) continue;
      if (centang(e)) e.checked = v; else e.value = v;
      pulih = true;
    }
  } catch (e) { /* draf rusak diabaikan */ }
  const simpan = () => { try { sessionStorage.setItem(kunci, isi()); } catch (e) { /* penuh */ } };
  wadah.addEventListener("input", simpan); wadah.addEventListener("change", simpan);
  return { pulih, buang() { wadah.removeEventListener("input", simpan); wadah.removeEventListener("change", simpan); try { sessionStorage.removeItem(kunci); } catch (e) { /* abaikan */ } } };
}
/* Tombol yang membuka dialog (data-*-nya) membedakan baris: alasan untuk baris A tidak boleh muncul di baris B. */
let pemicu = "";
globalThis.document?.addEventListener("click", (e) => { const b = e.target.closest?.("button, a"); if (b && !b.closest("dialog")) pemicu = JSON.stringify(b.dataset); }, true);
/** Dialog formulir. kirim(data) dijalankan saat isian sah; dialog menutup bila berhasil. isiHtml() = isi tambahan di atas medan. */
export function jendelaBorang({ judul, medan = [], tombol, kirim, ikonTombol = "centang", isiHtml = () => "" }) {
  const d = document.createElement("dialog"), id = "bo" + ++nomor;
  d.className = "jm-dlg bo-dlg"; d.setAttribute("aria-labelledby", id);
  d.innerHTML = `<form class="jm-form"><h2 id="${esc(id)}">${esc(judul)}</h2>${isiHtml()}<div class="jm-form-grid">${medan.map((m) => medanHtml(m)).join("")}</div><div class="bo-status" aria-live="polite"></div>
    <div class="jm-aksi"><button type="submit" class="jm-tbl jm-tbl-utama">${ikon(ikonTombol, 16)}<span>${esc(tombol)}</span></button><button type="button" class="jm-tbl" data-tutup>${esc(t("jm.batal"))}</button></div></form>`;
  let draf;
  d.addEventListener("click", (e) => { if (e.target.closest("[data-tutup]")) { draf.buang(); d.close(); } });
  d.addEventListener("close", () => d.remove());
  d.addEventListener("submit", async (e) => { e.preventDefault(); if (await kirimBorang(e.target, () => kirim(bacaBorang(e.target, medan), e.target))) { draf.buang(); d.close(); } });
  document.body.append(d); d.showModal();
  draf = pasangDraf(d, JSON.stringify([location.pathname + location.search, judul, pemicu, d.querySelector("h2").parentElement.textContent]));
  if (draf.pulih) d.querySelector(".bo-status").innerHTML = pesanHtml("info", t("bo.draf_pulih"));
  return d;
}
/** Batang capaian 0 sampai 100 tanpa lintasan; lebar lewat atribut SVG karena CSP menolak gaya sebaris. */
export const batangHtml = (persen, dari = 0) => { const a = Math.min(Math.max(dari, 0), 100), p = Math.min(Math.max(persen, 0), 100 - a); return `<svg class="bo-batang" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false"><rect x="${a.toFixed(2)}" width="${esc(Math.max(p, 0.6).toFixed(2))}" height="8" rx="1"/></svg>`; };
