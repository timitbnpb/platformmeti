/* /mitra (PENGETAHUAN-MITRA K-10, K-11, K-12): mitra menurut jenis hubungan, kerja sama internasional, dan formulir ajakan kerja sama.
   Sumber isi: /data/mitra-meti.json (hubungan yang terbukti di laman terbuka) digabung register D1 dari GET /api/mitra.
   Pernah bertemu atau diundang bukan mitra, jadi tidak tampil. Logo tidak dipakai di sini kecuali izinnya tercatat di register.
   INP: tab dan pilihan jenis berubah seketika; tabel digambar sesudahnya lewat nanti(). */
import { t, angka, tanggal, bahasa } from "/i18n.js";
import { api, esc, ikon, nanti, galatTeks, pesanHtml, hantuHtml, kosongHtml, galatHtml } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { khUbin } from "/inti/kh.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";
import { siapHtml } from "/inti/siap.js";
import { mulaiHalaman } from "/inti/kepala.js";

const saya = await mulaiHalaman();
const $ = (id) => document.getElementById(id);
const JENIS = ["nota_kesepahaman", "kerja_sama_acara", "sponsor", "dukungan", "anggota_lembaga"];
const IKON = { nota_kesepahaman: "palu", kerja_sama_acara: "kalender-bintang", sponsor: "berlian", dukungan: "suka", anggota_lembaga: "gedung", penjajakan: "kompas", strategis: "lencana" };
const PIL = { berjalan: "jm-pil-ok", selesai: "", penjajakan: "jm-pil-warn", berhenti: "jm-pil-bad" };
const BENTUK = [...JENIS, "lainnya"];
const PER = 10;
const RE_SUREL = /^[^\s@]{1,64}@[^\s@.]+(\.[^\s@.]+)+$/;
const kunci = (s) => String(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
const S = { tab: "jenis", jenis: "", hal: 1, halDunia: 1 };
let BARIS = null, STRATEGIS = [], SUMBER = null, galat = null, belumAktif = false, batasHari = 7;

/* ---------- data ---------- */
async function muat() {
  const [st, reg] = await Promise.allSettled([fetch("/data/mitra-meti.json").then((r) => (r.ok ? r.json() : Promise.reject(new Error("data")))), api("/api/mitra")]);
  if (st.status === "rejected" && reg.status === "rejected") { galat = reg.reason?.kode || "umum"; return; }
  belumAktif = reg.status === "rejected" && reg.reason?.kode === "fitur_belum_aktif";
  const baris = [], ada = new Set();
  const tambah = (h, m) => {
    const k = `${kunci(m.nama)}|${h.jenis || ""}|${h.mulai || ""}`;
    if (ada.has(k)) return;
    ada.add(k);
    baris.push({ ...h, nama: m.nama, negara: m.negara || h.negara || null, situs: m.situs || null, logo_url: m.logo_url || null });
  };
  if (reg.status === "fulfilled") { batasHari = reg.value.batas_hari || 7; for (const m of reg.value.mitra) for (const h of m.hubungan) tambah(h, m); }
  if (st.status === "fulfilled") {
    for (const h of st.value.hubungan || []) tambah({ ...h, tampil: "publik" }, h);
    STRATEGIS = (st.value.mitra || []).map((m) => m.nama); SUMBER = { url: st.value.sumber, diambil: st.value.diambil };
  }
  BARIS = baris.sort((a, b) => (b.mulai || "").localeCompare(a.mulai || "") || a.nama.localeCompare(b.nama));
}
const kelompok = (r) => r.jenis || "penjajakan";
const hitung = (k) => (k === "strategis" ? STRATEGIS.length : BARIS.filter((r) => !k || kelompok(r) === k).length);

/* ---------- tampilan ---------- */
function kapan(m) {
  if (!m) return "-";
  if (m.length === 10) return tanggal(m);
  if (m.length === 7) return new Intl.DateTimeFormat(bahasa() === "id" ? "id-ID" : bahasa() === "zh" ? "zh-CN" : "en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(m + "-01T00:00:00Z"));
  return m;
}
const lembagaHtml = (r) => `<span class="mtr-sel"><b>${r.situs ? `<a href="${esc(r.situs)}" target="_blank" rel="noopener noreferrer">${esc(r.nama)}</a>` : esc(r.nama)}</b>${r.negara ? `<small>${esc(r.negara)}</small>` : ""}</span>`;
const statusHtml = (r) => `<span class="jm-pil ${PIL[r.status] || ""}">${esc(t("mtr.s." + r.status))}</span>${r.tampil === "internal" ? ` <span class="jm-pil jm-pil-warn">${esc(t("mtr.internal"))}</span>` : ""}`;
const sumberHtml = (r) => (String(r.bukti_url || "").startsWith("https://")
  ? `<span class="mtr-sel"><a href="${esc(r.bukti_url)}" target="_blank" rel="noopener noreferrer">${esc(t("mtr.sumber.buka"))}</a>${r.bukti_periksa ? `<small>${esc(t("mtr.sumber.periksa", { tanggal: tanggal(r.bukti_periksa) }))}</small>` : ""}</span>`
  : esc(t(r.tampil === "internal" ? "mtr.sumber.internal" : "mtr.sumber.sah")));
const sel = (k, isi, kls = "") => `<td data-l="${esc(t("mtr.k." + k))}"${kls ? ` class="${esc(kls)}"` : ""}>` + isi + "</td>"; // isi sudah HTML yang di-escape pemanggilnya
const kepalaHtml = (kolom) => `<thead><tr>${kolom.map((k) => `<th scope="col">${esc(t("mtr.k." + k))}</th>`).join("")}</tr></thead>`;
function tabelHtml(baris, hal, dunia) {
  const kolom = dunia ? ["lembaga", "bentuk", "tujuan", "kegiatan", "mulai", "status", "sumber"] : ["lembaga", "jenis", "kegiatan", "mulai", "status", "sumber"];
  const potong = baris.slice((hal - 1) * PER, hal * PER);
  return `<div class="jm-gulir"><table class="jm-tabel" data-urut="tidak">${kepalaHtml(kolom)}<tbody>${potong.map((r) => `<tr>${sel("lembaga", lembagaHtml(r))}${dunia
    ? sel("bentuk", `<span class="mtr-sel"><b>${esc(r.bentuk || (r.jenis ? t("mtr.j." + r.jenis) : "-"))}</b>${r.jenis && r.bentuk ? `<small>${esc(t("mtr.j." + r.jenis))}</small>` : ""}</span>`) + sel("tujuan", esc(r.tujuan || "-"), "mtr-luas") + sel("kegiatan", esc(r.kegiatan || "-"), "mtr-luas")
    : sel("jenis", `<span class="mtr-sel"><b>${esc(t("mtr.j." + kelompok(r)))}</b>${r.bentuk ? `<small>${esc(r.bentuk)}</small>` : ""}</span>`) + sel("kegiatan", `<span class="mtr-sel"><span>${esc(r.kegiatan || "-")}</span>${r.tujuan ? `<small>${esc(r.tujuan)}</small>` : ""}</span>`, "mtr-luas")}
    ${sel("mulai", esc(kapan(r.mulai)), "jm-nowrap")}${sel("status", statusHtml(r))}${sel("sumber", sumberHtml(r))}</tr>`).join("")}</tbody></table></div>
    ${paginasiHtml({ hal, total: baris.length, per: PER, satuan: "mtr.satuan" })}`;
}
function gambarJenis() {
  const el = $("mtr-p-jenis");
  if (galat) { el.innerHTML = galatHtml(galat); return; }
  const pilihan = ["", ...JENIS, "penjajakan", "strategis"].filter((k) => !k || hitung(k));
  if (!pilihan.includes(S.jenis)) S.jenis = "";
  const pilih = `<div class="mtr-pilih" role="group" aria-label="${esc(t("mtr.pilih.label"))}">${pilihan.map((k) => `<button type="button" data-jenis="${esc(k)}" aria-pressed="${esc(S.jenis === k)}">${ikon(k ? IKON[k] : "daftar", 16)}<span>${esc(t(k ? "mtr.j." + k : "mtr.j.semua"))}</span><b>${esc(angka(hitung(k)))}</b></button>`).join("")}</div>`;
  let isi;
  if (S.jenis === "strategis") isi = `<ul class="mtr-strategis">${STRATEGIS.map((n) => `<li>${esc(n)}</li>`).join("")}</ul><p class="jm-bantu">${esc(t("mtr.strategis.d"))}${SUMBER?.url ? ` <a href="${esc(SUMBER.url)}" target="_blank" rel="noopener noreferrer">${esc(t("mtr.sumber.buka"))}</a>${SUMBER.diambil ? `, ${esc(t("mtr.sumber.periksa", { tanggal: tanggal(SUMBER.diambil) }))}` : ""}` : ""}</p>`;
  else {
    const baris = BARIS.filter((r) => !S.jenis || kelompok(r) === S.jenis);
    isi = baris.length ? `${S.jenis ? `<p class="jm-bantu">${esc(t("mtr.jd." + S.jenis))}</p>` : ""}${tabelHtml(baris, S.hal, false)}` : kosongHtml("mtr.kosong");
  }
  el.innerHTML = (belumAktif ? siapHtml("mtr.siap") : "") + exHtml({ id: "mtr-jenis", ikon: "sambung", topik: t("mtr.jenis.ey"), judulHtml: esc(t("mtr.jenis.j")), subHtml: esc(t("mtr.jenis.sub")), isiHtml: pilih + isi });
}
function gambarDunia() {
  const el = $("mtr-p-dunia");
  if (galat) { el.innerHTML = galatHtml(galat); return; }
  const baris = BARIS.filter((r) => r.lingkup === "internasional");
  const arti = `<dl class="mtr-arti">${["bentuk", "tujuan", "kegiatan", "mulai", "status"].map((k) => `<div><dt>${esc(t("mtr.k." + k))}</dt><dd>${esc(t("mtr.arti." + k))}</dd></div>`).join("")}</dl>`;
  el.innerHTML = exHtml({ id: "mtr-dunia", ikon: "globe", topik: t("mtr.dunia.ey"), judulHtml: esc(t("mtr.dunia.j")), subHtml: esc(t("mtr.dunia.sub")), isiHtml: arti + (baris.length ? tabelHtml(baris, S.halDunia, true) : kosongHtml("mtr.dunia.kosong")) });
}
const medanHtml = (id, label, isian, { ops = false, bantu = "" } = {}) => `<div class="jm-medan"><label for="${esc(id)}">${esc(t(label))}${ops ? ` <span class="bo-ops">${esc(t("bo.opsional"))}</span>` : ""}</label>` + isian + `${bantu ? `<p class="jm-bantu" id="${esc(id)}-b">${esc(t(bantu))}</p>` : ""}</div>`; // isian = markup tetap di berkas ini
function gambarAjak() {
  const el = $("mtr-p-ajak");
  if (el.querySelector("form, .mtr-terima")) return; // isian yang sedang diketik tidak dibuang
  const formHtml = () => `<form class="bo-form mtr-form" id="mtr-form" method="post" action="/api/mitra/ajakan" aria-labelledby="mtr-ajak-j" novalidate>
    <div class="mtr-kisi">
      ${medanHtml("lembaga", "mtr.f.lembaga", `<input class="jm-isian" id="lembaga" name="lembaga" autocomplete="organization" minlength="2" maxlength="160" required>`)}
      ${medanHtml("negara", "mtr.f.negara", `<input class="jm-isian" id="negara" name="negara" autocomplete="country-name" maxlength="60">`, { ops: true })}
      ${medanHtml("nama", "mtr.f.nama", `<input class="jm-isian" id="nama" name="nama" autocomplete="name" minlength="2" maxlength="120" required value="${esc(saya.masuk && saya.nama ? saya.nama : "")}">`)}
      ${medanHtml("jabatan", "mtr.f.jabatan", `<input class="jm-isian" id="jabatan" name="jabatan" autocomplete="organization-title" maxlength="120">`, { ops: true })}
      ${medanHtml("surel", "mtr.f.surel", `<input class="jm-isian" id="surel" name="surel" type="email" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false" maxlength="160" required>`)}
      ${medanHtml("telepon", "mtr.f.telepon", `<input class="jm-isian" id="telepon" name="telepon" type="tel" inputmode="tel" autocomplete="tel" maxlength="25">`, { ops: true })}
    </div>
    ${medanHtml("bentuk", "mtr.f.bentuk", `<select class="jm-pilih" data-ikon="sambung" id="bentuk" name="bentuk" required><option value="">${esc(t("mtr.f.bentuk.pilih"))}</option>${BENTUK.map((b) => `<option value="${esc(b)}">${esc(t("mtr.j." + b))}</option>`).join("")}</select>`)}
    ${medanHtml("pesan", "mtr.f.pesan", `<textarea class="jm-isian" id="pesan" name="pesan" rows="5" minlength="10" maxlength="2000" required aria-describedby="pesan-b"></textarea>`, { bantu: "mtr.f.pesan.b" })}
    <label class="jm-cek"><input type="checkbox" id="setuju" name="setuju" required><span>${esc(t("mtr.f.setuju"))}</span></label>
    <input class="mtr-madu" type="text" id="situs_web" name="situs_web" tabindex="-1" autocomplete="off" aria-hidden="true">
    <div id="mtr-pesan" aria-live="polite"></div>
    <div><button type="submit" class="jm-tbl jm-tbl-utama" id="mtr-kirim">${ikon("surel", 18)}<span>${esc(t("mtr.f.kirim"))}</span></button></div></form>`;
  el.innerHTML = exHtml({ id: "mtr-ajak", ikon: "surel", topik: t("mtr.ajak.ey"), judulHtml: `<span id="mtr-ajak-j">${esc(t("mtr.ajak.j"))}</span>`, subHtml: esc(t("mtr.ajak.sub", { n: angka(batasHari) })),
    isiHtml: belumAktif ? siapHtml("mtr.ajak.siap") : `<div id="mtr-form-wadah">${formHtml()}</div>` });
}
function ubin() {
  if (!BARIS) return;
  khUbin("khUbin", [["nota_kesepahaman", "palu"], ["kerja_sama_acara", "kalender-bintang"], ["sponsor", "berlian"], ["anggota_lembaga", "gedung"]].map(([k, ik]) => ({ ikon: ik, nilai: angka(hitung(k)), label: t("mtr.j." + k) })));
}
const GAMBAR = { jenis: gambarJenis, dunia: gambarDunia, ajak: gambarAjak };
function gambar() { ubin(); if (BARIS || galat) GAMBAR[S.tab](); }

/* ---------- interaksi ---------- */
const TAB = [...document.querySelectorAll(".mtr-tab [data-tab]")];
function pilihTab(k, fokus = false) {
  S.tab = k;
  for (const b of TAB) { const on = b.dataset.tab === k; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; if (on && fokus) b.focus(); $("mtr-p-" + b.dataset.tab).hidden = !on; }
  const p = $("mtr-p-" + k);
  history.replaceState(null, "", k === "jenis" ? location.pathname : "?tab=" + k);
  if (!p.firstElementChild) p.innerHTML = hantuHtml(4);
  nanti(gambar);
}
document.querySelector(".mtr-tab").addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (b) pilihTab(b.dataset.tab); });
document.querySelector(".mtr-tab").addEventListener("keydown", (e) => {
  if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)) return;
  e.preventDefault();
  const i = TAB.findIndex((b) => b.dataset.tab === S.tab), n = e.key === "Home" ? 0 : e.key === "End" ? TAB.length - 1 : (i + (e.key === "ArrowRight" ? 1 : -1) + TAB.length) % TAB.length;
  pilihTab(TAB[n].dataset.tab, true);
});
document.querySelector("main").addEventListener("click", (e) => {
  const j = e.target.closest("[data-jenis]"), h = e.target.closest("[data-hal]");
  if (j) {
    S.jenis = j.dataset.jenis; S.hal = 1;
    for (const b of j.parentElement.children) b.setAttribute("aria-pressed", String(b === j));
    nanti(gambarJenis);
  } else if (h && !h.disabled) {
    const dunia = S.tab === "dunia";
    S[dunia ? "halDunia" : "hal"] = Number(h.dataset.hal); sorotHalaman(h, Number(h.dataset.hal));
    nanti(() => { GAMBAR[S.tab](); $("mtr-p-" + S.tab).scrollIntoView({ block: "start" }); });
  } else if (e.target.closest("[data-aksi=ulang]")) location.reload();
});
// Urutan sama dengan urutan medan di layar: yang pertama salah mendapat fokus.
const ATURAN = [
  ["lembaga", (v) => v.length >= 2], ["nama", (v) => v.length >= 2], ["surel", (v) => RE_SUREL.test(v)],
  ["telepon", (v) => !v || /^\+?\d{6,18}$/.test(v.replace(/[\s().-]/g, ""))], ["bentuk", (v) => !!v], ["pesan", (v) => v.length >= 10],
];
document.addEventListener("submit", async (e) => {
  const form = e.target;
  if (form.id !== "mtr-form") return;
  e.preventDefault();
  const v = (n) => form.elements[n].value.trim(), kabar = (teks) => { $("mtr-pesan").innerHTML = teks ? pesanHtml("galat", teks) : ""; };
  for (const [n] of ATURAN) form.elements[n].removeAttribute("aria-invalid");
  const salah = ATURAN.find(([n, sah]) => !sah(v(n)));
  if (salah) { const el = form.elements[salah[0]]; el.setAttribute("aria-invalid", "true"); kabar(t("mtr.salah." + salah[0])); el.focus(); return; }
  if (!form.elements.setuju.checked) { kabar(t("mtr.salah.setuju")); form.elements.setuju.focus(); return; }
  const tombol = $("mtr-kirim");
  kabar(""); tombol.disabled = true; tombol.setAttribute("aria-busy", "true");
  try {
    const r = await api("/api/mitra/ajakan", { metode: "POST", badan: { lembaga: v("lembaga"), negara: v("negara") || null, nama: v("nama"), jabatan: v("jabatan") || null, surel: v("surel"), telepon: v("telepon") || null,
      bentuk: v("bentuk"), pesan: v("pesan"), setuju: true, situs_web: form.elements.situs_web.value } });
    $("mtr-form-wadah").innerHTML = `<div class="mtr-terima" role="status" tabindex="-1">${ikon("centang", 32)}<h3>${esc(t("mtr.terima.j"))}</h3><p>${esc(t("mtr.terima.d", { n: angka(r.batas_hari || batasHari) }))}</p></div>`;
    $("mtr-form-wadah").firstElementChild.focus();
  } catch (g) {
    kabar(g.kode === "fitur_belum_aktif" ? t("mtr.ajak.siap") : galatTeks(g.kode || "umum"));
    tombol.disabled = false; tombol.removeAttribute("aria-busy");
  }
});

const awal = new URLSearchParams(location.search).get("tab");
if (Object.hasOwn(GAMBAR, awal) && awal !== "jenis") pilihTab(awal);
await muat();
gambar();
document.addEventListener("jm:bahasa", () => { for (const k of Object.keys(GAMBAR)) if (k !== "ajak" && $("mtr-p-" + k).firstElementChild) GAMBAR[k](); ubin(); });
