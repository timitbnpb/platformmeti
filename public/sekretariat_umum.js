/* Alat bersama layar /sekretariat dan bagian Perlu tindakan di /persuratan (docs/perencanaan/SURAT-ANGGOTA-UNIT.md §7):
   panggilan API yang membawa daftar medan yang ditolak, tabel berhalaman di sisi layar, dialog formulir, dan tombol salin.
   Hak ditegakkan server; layar hanya tidak menampilkan yang bukan haknya. */
import { t, ada, tanggal, tanggalDariUnix } from "/i18n.js";
import { esc, ikon, nanti, galatTeks, galatHtml, kosongHtml, pesanHtml, GalatApi } from "/inti/umum.js";
import { paginasiHtml, sorotHalaman, perLayar } from "/inti/paginasi.js";
import { jendelaBorang } from "/inti/borang.js";

if (!document.querySelector('link[href="/sekretariat.css"]')) document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href: "/sekretariat.css" }));

/** Seperti api() bersama, ditambah e.medan (isian yang ditolak server) dan e.rinci (badan jawaban). */
export async function kirim(jalur, metode = "GET", badan) {
  const headers = { "x-pb": "1" };
  if (badan !== undefined) headers["content-type"] = "application/json";
  let r;
  try { r = await fetch(jalur, { method: metode, credentials: "same-origin", headers, body: badan === undefined ? undefined : JSON.stringify(badan) }); } catch (e) { throw new GalatApi("jaringan", 0); }
  const d = await r.json().catch(() => null);
  if (r.ok) return d;
  const kode = typeof d?.kode === "string" && /^[a-z][a-z0-9_-]{1,40}$/.test(d.kode) ? d.kode : { 401: "belum_masuk", 403: "dilarang", 404: "tidak_ditemukan", 409: "konflik", 422: "masukan_salah", 429: "laju", 503: "fitur_belum_aktif" }[r.status] || "umum";
  const g = new GalatApi(kode, r.status);
  g.medan = Array.isArray(d?.medan) ? d.medan.map(String) : [];
  g.rinci = d;
  throw g;
}
/** Hari ini menurut WIB, "YYYY-MM-DD". */
export const hariIni = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const namaMedan = (m) => { const k = "sek.k." + String(m).replace(/^isi\./, ""); return ada(k) ? t(k) : ""; };
/** Kalimat galat dari kamus: awalan khusus layar, lalu sek.g, lalu galat umum; ditambah nama isian yang perlu diperiksa. */
export function teksGalat(e, awalan = "sek.g.") {
  const dasar = ada(awalan + e.kode) ? t(awalan + e.kode) : ada("sek.g." + e.kode) ? t("sek.g." + e.kode) : galatTeks(e.kode || "umum");
  const nama = [...new Set((e.medan || []).map(namaMedan).filter(Boolean))];
  return nama.length ? dasar + " " + t("sek.g.medan", { medan: nama.join(", ") }) : dasar;
}
export const gagalHtml = (e) => (e.status === 403 ? kosongHtml("jm.akses.ditolak") : galatHtml(e.kode === "fitur_belum_aktif" ? e.kode : e.status === 401 ? "belum-masuk" : e.status === 404 ? "tidak_ditemukan" : "layanan"));
export const tglHtml = (v) => (v ? `<span class="sek-angka">${esc(tanggal(typeof v === "number" ? tanggalDariUnix(v) : String(v).slice(0, 10)))}</span>` : '<span class="jm-bantu">-</span>');
export const pilHtml = (kelas, teks) => `<span class="jm-pil ${esc(kelas)}">${esc(teks)}</span>`;
/** Tombol beratribut data-<nama>="<nilai>"; pendengar wadah mengenalinya dari atribut itu. */
export const tombolHtml = (nama, nilai, kunci, ik, kelas = "") => `<button type="button" class="jm-tbl ${esc(kelas)}" data-${esc(nama)}="${esc(nilai)}">${ikon(ik, 16)}<span>${esc(t(kunci))}</span></button>`;
export const catatHtml = (kunci) => `<p class="sek-catat">${ikon("info", 16)}<span>${esc(t(kunci))}</span></p>`;
/** Naskah rakitan server tanpa satu pun angka selain nol (baris judul tidak dihitung): rentangnya tidak punya data. */
export const tanpaData = (teks) => !/[1-9]/.test(String(teks ?? "").split("\n").slice(1).join("\n"));
/** Buang isian kosong sebelum POST: server membedakan "tidak dikirim" dari "dikosongkan". */
export const tanpaKosong = (d) => Object.fromEntries(Object.entries(d).filter(([, v]) => v !== null && v !== ""));

/* ---------- tabel berhalaman di sisi layar ---------- */
const keadaan = new WeakMap();
const selHtml = (c, r) => c.h(r);
function lukis(w) {
  const k = keadaan.get(w), per = k.per, jumlah = Math.max(1, Math.ceil(k.baris.length / per));
  k.hal = Math.min(Math.max(1, k.hal), jumlah);
  const potong = k.baris.slice((k.hal - 1) * per, k.hal * per);
  const badanHtml = () => potong.map((r) => `<tr${k.idBaris ? ` id="${esc(k.idBaris(r))}"` : ""}>${k.kolom.map((c, i) => `<td data-label="${esc(c.j)}"${i ? "" : ' class="sek-utama"'}>${selHtml(c, r)}</td>`).join("")}</tr>`).join("");
  w.innerHTML = k.baris.length ? `<div class="jm-gulir"><table class="jm-tabel sek-tabel"><thead><tr>${k.kolom.map((c) => `<th scope="col" data-urut="tidak">${esc(c.j)}</th>`).join("")}</tr></thead><tbody>${badanHtml()}</tbody></table></div>
    ${paginasiHtml({ hal: k.hal, total: k.baris.length, per, satuan: k.satuan })}` : `<p class="sek-nihil">${esc(t(k.kosong))}</p>`;
}
/** kolom: [{ j: judul, h: (baris) => html }]. Nomor halaman berganti seketika, isi menyusul. Klik halaman tidak naik ke pendengar induk. */
export function daftar(w, { kolom, baris, kosong, satuan = "jm.pag.u.data", per = 10, idBaris, hal = 1 }) {
  const baru = !keadaan.has(w);
  keadaan.set(w, { kolom, baris, kosong, satuan, per: perLayar(per), idBaris, hal });
  if (baru) w.addEventListener("click", (e) => {
    const b = e.target.closest("[data-hal]");
    if (!b) return;
    e.stopPropagation();
    if (b.disabled) return;
    const k = keadaan.get(w);
    k.hal = +b.dataset.hal; sorotHalaman(b, k.hal);
    nanti(() => { lukis(w); w.scrollIntoView({ block: "nearest" }); });
  });
  lukis(w);
}
/** Buka halaman yang memuat baris ini lalu kembalikan elemennya. */
export function tampilBaris(w, cocok) {
  const k = keadaan.get(w), i = k ? k.baris.findIndex(cocok) : -1;
  if (i < 0) return null;
  k.hal = Math.floor(i / k.per) + 1; lukis(w);
  return w.querySelectorAll("tbody tr")[i - (k.hal - 1) * k.per] || null;
}

/* ---------- dialog formulir ---------- */
/** jalan(data, form) melempar GalatApi: isian yang ditolak ditandai dan kalimatnya tampil di dalam dialog. */
export const jendela = ({ judul, tombol = "jm.simpan", ik = "centang", medan = [], isiHtml = () => "", jalan, awalan }) => jendelaBorang({ judul: t(judul), tombol: t(tombol), ikonTombol: ik, medan, isiHtml,
  kirim: async (d, f) => {
    for (const i of f.querySelectorAll("[aria-invalid]")) i.removeAttribute("aria-invalid");
    try { await jalan(d, f); } catch (e) {
      let awal = null;
      for (const m of e.medan || []) { const i = f.elements[m]; if (i?.setAttribute) { i.setAttribute("aria-invalid", "true"); awal ||= i; } }
      awal?.focus();
      e.teks ||= teksGalat(e, awalan); throw e;
    }
  } });

/* ---------- salin ke papan klip ---------- */
/** Tombol salin dan gelembung statusnya. Gelembung berada di luar tombol supaya dibacakan pembaca layar. */
export const salinHtml = (sasaran, kunci = "sek.salin") => `<span class="sek-salin"><button type="button" class="jm-tbl" data-sek-salin="${esc(sasaran)}">${ikon("salin", 16)}<span>${esc(t(kunci))}</span></button><span class="sek-tip" role="status"></span></span>`;
const jeda = new WeakMap();
/** Pasang sekali pada wadah yang memuat tombol salinHtml(); sasaran = id elemen yang teksnya disalin. */
export function pasangSalin(akar) {
  akar.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-sek-salin]"), s = b && document.getElementById(b.dataset.sekSalin);
    if (!s) return;
    const tip = b.nextElementSibling, teks = s.matches("input, textarea") ? s.value : s.innerText.trim();
    let ok = false;
    try { if (teks) { await navigator.clipboard.writeText(teks); ok = true; } } catch (g) { /* ditolak peramban: pesan gagal di bawah */ }
    clearTimeout(jeda.get(b));
    tip.textContent = t(ok ? "sek.tersalin" : "sek.salin_gagal"); tip.dataset.ok = ok ? "1" : "0";
    jeda.set(b, setTimeout(() => { tip.textContent = ""; }, 2500));
  });
}
export { pesanHtml };
