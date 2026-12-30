/* Formulir isian dari spek (docs/perencanaan/SISTEM-ISIAN.md §3 dan §6). Dipakai /isi-data dan tab admin "Isian data".
   Berbeda dari spek.js, berkas ini memakai DOM. Halaman pemakai memuat /inti/unggah.css dan /inti/isian/borang_isian.css.
   pasangBorangIsian(wadah, kode, { cara, nilai }) -> { baca(), tandai(rinci), umum() }
     baca()   -> { isi, sumber_url, catatan, berkas: [File] }, atau null bila ada yang salah (medan ditandai, fokus ke yang pertama)
     tandai() -> rinci server [{ medan, kode }] ke medan; mengembalikan teks galat yang bukan milik satu medan
   kirimIsian(d, berkas) mengirim usulan lalu gambarnya. Galat yang dilempar: { kode, status, rinci }.
   Pemeriksaan di sini memakai periksaIsian yang sama dengan Worker; Worker tetap pemutusnya. */
import { t, ada, tanggal } from "/i18n.js";
import { esc, debounce, galatTeks } from "/inti/umum.js";
import { unggahHtml } from "/inti/unggah.js";
import { gambarBersih } from "/unggah.js"; // server menolak gambar ber-EXIF atau GPS
import { PROV } from "../prov_singkat.js";
import { SPEK, adaPribadi, periksaIsian, tautanSah, uraiIsian } from "./spek.js";

const MAKS_GAMBAR = 5 * 1024 * 1024, MAKS_CATATAN = 1000, MAKS_SARAN = 8;
const label = (kunci, cadangan) => (ada(kunci) ? t(kunci) : cadangan);
export const labelJenis = (kode) => label("is.j." + kode, kode);
export const labelMedan = (nama) => label("is.m." + nama, nama.replace(/_/g, " "));
export const labelOpsi = (medan, v) => label(`is.o.${medan}.${v}`, String(v));
/** Kode galat pemeriksa (spek.js dan src/isian.js) menjadi kalimat. */
export const galatIsianTeks = (kode) => label("is.g." + kode, t("is.g.umum"));
/** Nilai satu medan sebagai teks biasa, untuk tabel dan perbandingan lama dan baru. */
export function nilaiTeks(m, v) {
  if (v == null || v === "" || (Array.isArray(v) && !v.length)) return "-";
  if (m.jenis === "pilih") return labelOpsi(m.nama, v);
  if (m.jenis === "banyak") return v.map((x) => labelOpsi(m.nama, x)).join(", ");
  if (m.jenis === "daftar") return v.join("; ");
  if (m.jenis === "prov") return PROV[v]?.[0] ?? String(v);
  if (m.jenis === "cek") return t(v ? "is.b.ya" : "is.b.tidak");
  if (m.jenis === "tanggal") return tanggal(v) || String(v);
  return String(v);
}

/* ---------- data yang sekarang tampil ---------- */
const data = new Map();
function muatData(nama) {
  if (!data.has(nama)) data.set(nama, fetch(`/data/${nama}.json`, { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : Promise.reject({ kode: "layanan", status: r.status }))).catch((e) => { data.delete(nama); throw e.kode ? e : { kode: "jaringan", status: 0 }; }));
  return data.get(nama);
}
/** Nilai entri yang sekarang tampil dalam bentuk isian, untuk formulir pembetulan. null = entri tidak ada. */
export async function nilaiSekarang(kode, id) {
  const s = SPEK.get(kode), nama = [s.berkas, ...(s.ikut || []).map((b) => b.berkas)], isi = await Promise.all(nama.map(muatData));
  return uraiIsian(kode, id, Object.fromEntries(nama.map((n, i) => [n, isi[i]])));
}
/** Entri satu jenis yang sudah ada: [{ id, judul }], untuk dicari sebelum menambah. */
export async function barisJenis(kode) {
  const s = SPEK.get(kode), baris = s.jalur.reduce((o, k) => o?.[k], await muatData(s.berkas));
  return (Array.isArray(baris) ? baris : []).map((b) => {
    let judul;
    try { judul = s.judul(s.urai(b, {})); } catch (e) { /* baris lama yang tidak terurai tetap bisa dipilih lewat kuncinya */ }
    return { id: String(b[s.kunci]), judul: String(judul || b[s.kunci]) };
  });
}
let org = null;
const muatOrg = () => (org ||= muatData("organisasi").then((d) => (d.baris || []).map((o) => ({ id: String(o.id), nama: String(o.nama || o.id), cari: `${o.nama || ""} ${o.singkatan || ""}`.toLowerCase() }))).catch(() => { org = null; return []; }));

/* ---------- markup ---------- */
let nomor = 0;
const BANTU = { daftar: "is.b.bantu.daftar", org: "is.b.bantu.org", tautan: "is.b.bantu.tautan" };
const atributHtml = (m, id, wajib) => `id="${esc(id)}" name="${esc(m.nama)}" data-galat="${esc(id)}-g" aria-invalid="false"${wajib ? " required" : ""}${BANTU[m.jenis] ? ` aria-describedby="${esc(id)}-b"` : ""}`;
const opsiHtml = (daftar, v) => `<option value="">${esc(t("is.b.pilih"))}</option>` + daftar.map(([n, l]) => `<option value="${esc(n)}"${String(n) === String(v ?? "") ? " selected" : ""}>${esc(l)}</option>`).join("");
const batasHtml = (m) => `${m.min != null || m.jenis === "angka" ? ` min="${Number(m.min ?? 0)}"` : ""}${m.maks != null ? ` max="${Number(m.maks)}"` : ""} step="${m.bulat ? 1 : "any"}"`;
function kontrolHtml(m, id, v, wajib) {
  switch (m.jenis) {
    case "panjang": return `<textarea class="jm-isian" rows="4" maxlength="${Number(m.maks ?? 2000)}" ${atributHtml(m, id, wajib)}>${esc(v ?? "")}</textarea>`;
    case "daftar": return `<textarea class="jm-isian" rows="3" ${atributHtml(m, id, wajib)}>${esc((v || []).join("\n"))}</textarea>`;
    case "angka": return `<input class="jm-isian" type="number" inputmode="decimal" autocomplete="off"${batasHtml(m)} ${atributHtml(m, id, wajib)} value="${esc(v ?? "")}">`;
    case "tanggal": return `<input class="jm-isian" type="date" ${atributHtml(m, id, wajib)} value="${esc(v ?? "")}">`;
    case "tautan": return `<input class="jm-isian" type="url" inputmode="url" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="https://" maxlength="${Number(m.maks ?? 600)}" ${atributHtml(m, id, wajib)} value="${esc(v ?? "")}">`;
    case "pilih": return `<select class="jm-pilih" data-ikon="daftar" ${atributHtml(m, id, wajib)}>${opsiHtml(m.opsi.map((o) => [o, labelOpsi(m.nama, o)]), v)}</select>`;
    case "prov": return `<select class="jm-pilih" data-ikon="peta" ${atributHtml(m, id, wajib)}>${opsiHtml(Object.entries(PROV).map(([k, p]) => [k, p[0]]), v)}</select>`;
    case "org": return `<div class="is-org"><input type="hidden" name="${esc(m.nama)}" value="${esc(v ?? "")}">
      <input class="jm-isian" type="search" id="${esc(id)}" data-galat="${esc(id)}-g" aria-invalid="false" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${esc(id)}-l" aria-describedby="${esc(id)}-b" autocomplete="off" spellcheck="false" enterkeyhint="search" value="${esc(v ?? "")}"${wajib ? " required" : ""}>
      <ul class="is-org-daftar" id="${esc(id)}-l" role="listbox" aria-label="${esc(labelMedan(m.nama))}" hidden></ul></div>`;
    default: return `<input class="jm-isian" type="text" autocomplete="off" maxlength="${Number(m.maks ?? 200)}" ${atributHtml(m, id, wajib)} value="${esc(v ?? "")}">`;
  }
}
const galatHtml = (id) => `<p class="is-galat" id="${esc(id)}-g" hidden></p>`;
const namaHtml = (teks, wajib) => `${esc(teks)}${wajib ? "" : ` <span class="bo-ops">${esc(t("bo.opsional"))}</span>`}`;
function medanHtml(m, v, cara) {
  const id = "is" + ++nomor, wajib = !!m.wajib && cara !== "ubah", teks = m.teks ?? (m.label ? t(m.label) : labelMedan(m.nama));
  if (m.jenis === "cek") return `<div class="jm-medan jm-penuh" data-medan="${esc(m.nama)}"><label class="jm-cek bo-cek"><input type="checkbox" id="${esc(id)}" name="${esc(m.nama)}"${v ? " checked" : ""}><span>${esc(teks)}</span></label></div>`;
  if (m.jenis === "banyak") return `<fieldset class="is-banyak jm-penuh" data-medan="${esc(m.nama)}" data-galat="${esc(id)}-g"><legend>${namaHtml(teks, wajib)}</legend>
    <div class="is-cek-kisi">${m.opsi.map((o) => `<label class="jm-cek"><input type="checkbox" name="${esc(m.nama)}" value="${esc(o)}"${(v || []).includes(o) ? " checked" : ""}><span>${esc(labelOpsi(m.nama, o))}</span></label>`).join("")}</div>${galatHtml(id)}</fieldset>`;
  if (m.jenis === "gambar") return `<div class="jm-medan jm-penuh" data-medan="${esc(m.nama)}" data-gambar><span class="jm-label">${namaHtml(teks, false)}</span>${unggahHtml({ id, terima: "image/jpeg,image/png,image/webp", maks: MAKS_GAMBAR, bantu: t("is.b.bantu.gambar"), ikon: "gambar" })}${galatHtml(id)}</div>`;
  return `<div class="jm-medan${["panjang", "daftar"].includes(m.jenis) || m.penuh ? " jm-penuh" : ""}" data-medan="${esc(m.nama)}"><label for="${esc(id)}">${namaHtml(teks, wajib)}</label>${kontrolHtml(m, id, v, wajib)}${BANTU[m.jenis] ? `<p class="jm-bantu" id="${esc(id)}-b">${esc(t(BANTU[m.jenis]))}</p>` : ""}${galatHtml(id)}</div>`;
}
/* Sumber dan catatan bukan medan spek. Namanya berawalan garis bawah karena beberapa spek punya medan "catatan" sendiri. */
const SUMBER = [{ nama: "_sumber_url", jenis: "tautan", wajib: true, penuh: true, label: "is.b.sumber" }, { nama: "_catatan", jenis: "panjang", maks: MAKS_CATATAN, label: "is.b.catatan" }];

/* ---------- galat per medan ---------- */
function tanda(wadah, medan, teks) {
  const k = wadah.querySelector(`[data-medan="${CSS.escape(medan)}"]`), el = k?.matches("[data-galat]") ? k : k?.querySelector("[data-galat]"), p = el && wadah.querySelector("#" + CSS.escape(el.dataset.galat));
  if (!p) return null;
  p.textContent = teks; p.hidden = !teks;
  // id galat hanya ikut aria-describedby selagi tampil: teks yang dirujuk tetap dibacakan walau tersembunyi
  const lain = (el.getAttribute("aria-describedby") || "").split(/\s+/).filter((x) => x && x !== p.id);
  if (teks) lain.push(p.id);
  if (lain.length) el.setAttribute("aria-describedby", lain.join(" ")); else el.removeAttribute("aria-describedby");
  el.setAttribute("aria-invalid", String(!!teks));
  return el.matches("fieldset") ? el.querySelector("input") : el;
}

/* ---------- pencari lembaga ---------- */
function pasangOrg(wadah, o) {
  const tutup = (inp) => { const ul = inp.nextElementSibling; ul.hidden = true; ul.replaceChildren(); inp.setAttribute("aria-expanded", "false"); inp.removeAttribute("aria-activedescendant"); };
  const pilih = (inp, li) => { inp.previousElementSibling.value = li.dataset.id; inp.value = li.textContent; tutup(inp); tanda(wadah, inp.closest("[data-medan]").dataset.medan, ""); };
  const saran = debounce(async (inp) => {
    const q = inp.value.trim().toLowerCase(), ul = inp.nextElementSibling;
    if (q.length < 2) return tutup(inp);
    const cocok = (await muatOrg()).filter((x) => x.cari.includes(q)).slice(0, MAKS_SARAN);
    if (inp.value.trim().toLowerCase() !== q || document.activeElement !== inp) return;
    ul.innerHTML = cocok.length ? cocok.map((x, i) => `<li role="option" id="${esc(inp.id)}-o${Number(i)}" data-id="${esc(x.id)}" aria-selected="false">${esc(x.nama)}</li>`).join("") : `<li class="is-org-kosong" role="presentation">${esc(t("is.b.org_kosong"))}</li>`;
    ul.hidden = false; inp.setAttribute("aria-expanded", "true"); inp.removeAttribute("aria-activedescendant");
  });
  const sorot = (inp, arah) => {
    const butir = [...inp.nextElementSibling.querySelectorAll("[role=option]")];
    if (!butir.length) return;
    const kini = butir.findIndex((x) => x.id === inp.getAttribute("aria-activedescendant")), baru = butir[(kini + arah + butir.length) % butir.length] ?? butir[0];
    for (const x of butir) x.setAttribute("aria-selected", String(x === baru));
    inp.setAttribute("aria-activedescendant", baru.id); baru.scrollIntoView({ block: "nearest" });
  };
  const milik = (e) => (e.target.matches?.("[role=combobox]") ? e.target : null);
  wadah.addEventListener("focusin", (e) => { if (milik(e)) muatOrg(); }, o);
  wadah.addEventListener("input", (e) => { const inp = milik(e); if (inp) { inp.previousElementSibling.value = ""; saran(inp); } }, o);
  wadah.addEventListener("keydown", (e) => {
    const inp = milik(e);
    if (!inp || e.isComposing) return;
    const aktif = inp.getAttribute("aria-activedescendant"), buka = !inp.nextElementSibling.hidden;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (buka) sorot(inp, e.key === "ArrowDown" ? 1 : -1); else saran(inp); }
    else if (e.key === "Enter" && buka) { e.preventDefault(); if (aktif) pilih(inp, wadah.querySelector("#" + CSS.escape(aktif))); }
    else if (e.key === "Escape" && buka) { e.preventDefault(); tutup(inp); }
  }, o);
  // pointerdown mendahului blur, jadi pilihan tidak hilang sebelum sempat diklik
  wadah.addEventListener("pointerdown", (e) => { const li = e.target.closest?.(".is-org-daftar [role=option]"); if (li) { e.preventDefault(); pilih(li.parentElement.previousElementSibling, li); } }, o);
  wadah.addEventListener("focusout", (e) => { const inp = milik(e); if (inp) tutup(inp); }, o);
  // id lembaga yang sudah terisi (pembetulan) ditampilkan sebagai namanya
  const terisi = [...wadah.querySelectorAll(".is-org input[type=hidden]")].filter((h) => h.value);
  if (terisi.length) muatOrg().then((d) => { for (const h of terisi) { const x = d.find((y) => y.id === h.value); if (x && h.nextElementSibling.value === h.value) h.nextElementSibling.value = x.nama; } });
}

/* ---------- pasang ---------- */
export function pasangBorangIsian(wadah, kode, { cara = "baru", nilai = {} } = {}) {
  const spek = SPEK.get(kode);
  wadah._isian?.abort();
  const ac = wadah._isian = new AbortController(), o = { signal: ac.signal };
  wadah.innerHTML = `<div class="jm-form-grid is-kisi">${spek.medan.map((m) => medanHtml(m, nilai[m.nama], cara)).join("")}</div>
    <fieldset class="is-sumber"><legend>${esc(t("is.b.sumber_judul"))}</legend><p class="jm-bantu">${esc(t("is.b.sumber_bantu"))}</p><div class="jm-form-grid">${SUMBER.map((m) => medanHtml(m, nilai[m.nama], "baru")).join("")}</div></fieldset>`;
  const hapus = (e) => { const k = e.target.closest?.("[data-medan]"); if (k?.querySelector(".is-galat:not([hidden])")) tanda(wadah, k.dataset.medan, ""); };
  wadah.addEventListener("input", hapus, o); wadah.addEventListener("change", hapus, o); wadah.addEventListener("unggah:ubah", hapus, o);
  if (spek.medan.some((m) => m.jenis === "org")) pasangOrg(wadah, o);

  let umum = [];
  const el = (nama) => wadah.querySelector(`[data-medan="${CSS.escape(nama)}"] [name]`);
  function tandai(rinci) {
    const lain = [];
    let pertama = null;
    for (const g of rinci) {
      // "sumber_url" dan "catatan" dari server adalah medan luar spek; medan spek bernama sama sudah diperiksa di sini sebelum dikirim
      const kena = (g.medan && !spek.medan.some((m) => m.nama === g.medan) ? tanda(wadah, "_" + g.medan, galatIsianTeks(g.kode)) : null) ?? (g.medan ? tanda(wadah, g.medan, galatIsianTeks(g.kode)) : null);
      if (kena) pertama ??= kena; else lain.push(galatIsianTeks(g.kode));
    }
    pertama?.focus();
    return [...new Set(lain)];
  }
  function baca() {
    const isi = {}, galat = [];
    for (const m of spek.medan) {
      if (m.jenis === "gambar") continue;
      let v;
      if (m.jenis === "banyak") v = [...wadah.querySelectorAll(`[data-medan="${CSS.escape(m.nama)}"] input:checked`)].map((x) => x.value);
      else if (m.jenis === "cek") v = el(m.nama).checked === !!nilai[m.nama] && cara === "ubah" ? "" : el(m.nama).checked;
      else if (m.jenis === "daftar") v = el(m.nama).value.split("\n").map((x) => x.trim()).filter(Boolean);
      else if (m.jenis === "angka") v = el(m.nama).value.trim() === "" ? "" : el(m.nama).validity.badInput ? NaN : Number(el(m.nama).value);
      else v = el(m.nama).value.trim();
      if (m.jenis === "org" && !v && el(m.nama).nextElementSibling.value.trim()) galat.push({ medan: m.nama, kode: "org_pilih" });
      if (m.jenis === "angka" && el(m.nama).validity.badInput) { galat.push({ medan: m.nama, kode: "angka" }); continue; }
      if (v !== "" && !(Array.isArray(v) && !v.length)) isi[m.nama] = v;
    }
    const p = periksaIsian(kode, isi, cara), mentah = el("_sumber_url").value.trim(), sumber_url = tautanSah(mentah), catatan = el("_catatan").value.trim();
    galat.push(...p.galat.filter((g) => !galat.some((x) => x.medan === g.medan)));
    if (!sumber_url) galat.push({ medan: "_sumber_url", kode: mentah ? "tautan" : "wajib" });
    if (catatan.length > MAKS_CATATAN || adaPribadi(catatan)) galat.push({ medan: "_catatan", kode: catatan.length > MAKS_CATATAN ? "maks" : "pribadi" });
    for (const g of wadah.querySelectorAll(".is-galat:not([hidden])")) tanda(wadah, g.closest("[data-medan]").dataset.medan, "");
    if (galat.length) { umum = tandai(galat); return null; }
    umum = [];
    return { isi: p.isi, sumber_url, catatan: catatan || undefined, berkas: [...wadah.querySelectorAll("[data-gambar] input[type=file]")].map((x) => x.files[0]).filter(Boolean) };
  }
  /** Galat terakhir yang tidak menempel pada satu medan (misalnya pembetulan tanpa perubahan). */
  return { baca, tandai, umum: () => umum };
}

/* ---------- kirim ---------- */
const STATUS = { 401: "belum-masuk", 403: "dilarang", 404: "tidak-ada", 409: "konflik", 413: "terlalu-besar", 422: "salah-masukan", 429: "terlalu-sering", 503: "fitur_belum_aktif" };
async function minta(jalur, body, tipe = "application/json") {
  const r = await fetch(jalur, { method: "POST", credentials: "same-origin", headers: { "x-pb": "1", "content-type": tipe }, body }).catch(() => null);
  const d = r && (await r.json().catch(() => null));
  if (!r?.ok) throw { kode: r ? (typeof d?.kode === "string" ? d.kode : STATUS[r.status] || "umum") : "jaringan", status: r?.status ?? 0, rinci: Array.isArray(d?.rinci) ? d.rinci : [] };
  return d;
}
/** d = { jenis, cara, sasaran?, isi, sumber_url, catatan?, terbit?, bukti? } -> { id, status, berkasGagal }. */
export async function kirimIsian(d, berkas = []) {
  // unggahan hanya diterima selagi menunggu: bila admin menerbitkan langsung, terbitnya sesudah gambar masuk
  const tunda = !!d.terbit && berkas.length > 0, r = await minta("/api/isian", JSON.stringify({ ...d, terbit: tunda ? undefined : d.terbit }));
  let berkasGagal = 0, revisi;
  for (const f of berkas) {
    try { const b = await gambarBersih(f); ({ revisi } = await minta(`/api/isian/${r.id}/berkas`, b, b.type)); } catch (e) { berkasGagal++; }
  }
  if (tunda && !berkasGagal) { await minta(`/api/admin/isian/${r.id}`, JSON.stringify({ aksi: "terbit", revisi })); r.status = "terbit"; }
  return { ...r, berkasGagal };
}
/** Teks untuk galat yang dilempar kirimIsian. */
export const galatKirimTeks = (e) => (e.kode === "is_penuh" ? t("is.g.penuh") : e.kode === "isian_salah" ? t("is.g.periksa") : galatTeks(e.kode || "umum"));
