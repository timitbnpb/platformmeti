/* /ruang-analisis: katalog analisis (mesin di inti/analisis_kartu.js, panduan di docs/perencanaan/RUANG-ANALISIS.md).
   Alamat: ?q, grup, bentuk, urut, hal (daftar); ?lihat=papan; ?a=<id>&<pilihan> satu analisis penuh; ?banding=a,b dua analisis.
   INP: pilihan berubah seketika, kartu digambar lewat nanti(). */
import { t, angka, tanggal } from "/i18n.js";
import { esc, ikon, nanti, debounce, galatHtml } from "/inti/umum.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { cariHtml, pilihHtml } from "/inti/komponen.js";
import { khUbin } from "/inti/kh.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";
import { kartuAnalisis, katalog, papan, ikonGrup } from "/inti/analisis_kartu.js";
import { L } from "/inti/analisis_grafik.js";

await mulaiHalaman();
const PER = 12, akar = document.getElementById("isi");
const GRUP = ["teknologi", "wilayah", "proyek", "kebijakan", "pelaku", "data", "kabar", "meti"];
const BENTUK = ["batang", "kolom", "tumpuk", "garis", "sebar", "panas", "dumbbell", "tabel", "peta"];
const URUT = ["grup", "judul", "bukti"];
const BUKTI = { resmi: 0, turunan: 1, hipotesis: 2 };
let K = [];

const url = () => new URLSearchParams(location.search);
function ubah(ganti, dorong = false) {
  const p = url();
  for (const [k, v] of Object.entries(ganti)) if (v) p.set(k, v); else p.delete(k);
  history[dorong ? "pushState" : "replaceState"](null, "", location.pathname + (p.size ? "?" + p : ""));
}
const ada = (id) => K.find((a) => a.id === id);
const banding = () => (url().get("banding") || "").split(",").filter(ada).slice(0, 2);

function tersaring() {
  const p = url(), q = (p.get("q") || "").trim().toLowerCase(), g = p.get("grup"), b = p.get("bentuk"), u = p.get("urut") || "grup";
  const milik = p.get("lihat") === "papan" ? new Set(papan()) : null;
  const cocok = K.filter((a) => (!milik || milik.has(a.id)) && (!g || a.grup === g) && (!b || a.bentuk === b) && (!q || `${L(a.judul)} ${L(a.tanya)} ${L(a.inti)}`.toLowerCase().includes(q)));
  if (u === "judul") return cocok.toSorted((a, z) => L(a.judul).localeCompare(L(z.judul)));
  if (u === "bukti") return cocok.toSorted((a, z) => BUKTI[a.bukti] - BUKTI[z.bukti]);
  /* urut per grup: selang-seling supaya halaman pertama memperlihatkan semua grup */
  const ke = new Map(), no = new Map(cocok.map((a) => { const n = ke.get(a.grup) || 0; ke.set(a.grup, n + 1); return [a.id, n]; }));
  return cocok.toSorted((a, z) => no.get(a.id) - no.get(z.id) || GRUP.indexOf(a.grup) - GRUP.indexOf(z.grup));
}

/* ---------- daftar ---------- */
const tabHtml = (nilai, aktif, ik, teks, n) => `<button type="button" class="ra-chip" data-grup="${esc(nilai)}" aria-pressed="${aktif ? "true" : "false"}">${ikon(ik, 16)}<span>${esc(teks)}</span><small>${esc(angka(n))}</small></button>`;

function daftar() {
  const p = url(), lihat = p.get("lihat") === "papan", g = p.get("grup") || "";
  akar.innerHTML = `<div class="ra-lihat" role="group" aria-label="${esc(t("ra.tampilan"))}"><button type="button" class="ra-chip" data-lihat="" aria-pressed="${lihat ? "false" : "true"}">${ikon("analisis", 16)}<span>${esc(t("ra.semua"))}</span></button><button type="button" class="ra-chip" data-lihat="papan" aria-pressed="${lihat ? "true" : "false"}">${ikon("bintang", 16)}<span>${esc(t("ra.papan"))}</span><small id="raN">${esc(angka(papan().length))}</small></button></div>
    <div class="jm-saring" role="group" aria-label="${esc(t("ra.saring"))}">${cariHtml({ id: "raCari", label: t("ra.cari") })}${pilihHtml({ id: "raBentuk", ikon: "grafik", label: t("ra.bentuk"), opsi: [["", t("ra.bentuk_semua")], ...BENTUK.map((b) => [b, t("ra.b." + b)])], nilai: p.get("bentuk") || "" })}${pilihHtml({ id: "raUrut", ikon: "daftar", label: t("ra.urut"), opsi: URUT.map((u) => [u, t("ra.u." + u)]), nilai: p.get("urut") || "grup" })}</div>
    <div class="ra-grup" role="group" aria-label="${esc(t("ra.grup"))}">${tabHtml("", !g, "kalkulator", t("ra.grup_semua"), K.length)}${GRUP.map((x) => tabHtml(x, g === x, ikonGrup(x), t("ps.g." + x), K.filter((a) => a.grup === x).length)).join("")}</div>
    <div id="raHasil"></div>`;
  document.getElementById("raCari").value = p.get("q") || "";
  hasil();
}

function hasil() {
  const w = document.getElementById("raHasil");
  if (!w) return;
  const a = tersaring(), hal = Math.min(Math.max(1, +url().get("hal") || 1), Math.max(1, Math.ceil(a.length / PER)));
  const kosongPapan = url().get("lihat") === "papan" && !papan().length;
  if (!a.length) {
    w.innerHTML = `<div class="jm-kosong" role="status">${ikon(kosongPapan ? "bintang" : "cari", 32)}<p>${esc(t(kosongPapan ? "ra.papan_kosong" : "ra.kosong"))}</p><button type="button" class="jm-tbl" data-aksi="reset">${esc(t(kosongPapan ? "ra.semua" : "jm.kosong.reset"))}</button></div>`;
    return;
  }
  const potong = a.slice((hal - 1) * PER, hal * PER);
  w.innerHTML = `<div class="ra-kisi">${potong.map((x) => `<div class="ra-sel" data-id="${esc(x.id)}"></div>`).join("")}</div>${paginasiHtml({ hal, total: a.length, per: PER, satuan: "ra.u.analisis" })}`;
  w.querySelectorAll(".ra-sel").forEach((el) => kartuAnalisis(el.dataset.id, el, { ringkas: true }));
}

/* ---------- satu analisis dan banding ---------- */
const kembaliHtml = () => `<button type="button" class="jm-tbl jm-tbl-kecil" data-aksi="kembali">${ikon("daftar", 16)}<span>${esc(t("ra.kembali"))}</span></button>`;
const pilihanUrl = (a) => Object.fromEntries((a.pilihan || []).map((p) => [p.k, url().get(p.k) || ""]));

function terkait(a) {
  const skor = (x) => (x.grup === a.grup ? 2 : 0) + x.sumber.filter((s) => a.sumber.includes(s)).length;
  return K.filter((x) => x.id !== a.id).toSorted((x, y) => skor(y) - skor(x)).slice(0, 3);
}

function satu(a) {
  akar.innerHTML = `<div class="ra-bilah">${kembaliHtml()}${pilihHtml({ id: "raBanding", ikon: "banding", label: t("ra.bandingkan"), opsi: [["", t("ra.bandingkan")], ...K.filter((x) => x.id !== a.id).map((x) => [x.id, L(x.judul)])] })}</div>
    <div id="raSatu" class="ra-satu"></div>
    <h2 class="ra-h">${esc(t("ra.terkait"))}</h2><div class="ra-kisi">${terkait(a).map((x) => `<div class="ra-sel" data-id="${esc(x.id)}"></div>`).join("")}</div>`;
  kartuAnalisis(a.id, document.getElementById("raSatu"), { ...pilihanUrl(a), onUbah: (v) => ubah(v) });
  akar.querySelectorAll(".ra-sel").forEach((el) => kartuAnalisis(el.dataset.id, el, { ringkas: true }));
}

function dua(ids) {
  const opsi = K.map((x) => [x.id, L(x.judul)]);
  akar.innerHTML = `<div class="ra-bilah">${kembaliHtml()}</div><div class="ra-dua">${ids.map((id, i) => `<div>${pilihHtml({ id: "raSisi" + i, ikon: "banding", label: t("ra.sisi", { n: i + 1 }), opsi, nilai: id })}<div class="ra-sel" data-id="${esc(id)}"></div></div>`).join("")}</div>`;
  akar.querySelectorAll(".ra-sel").forEach((el) => kartuAnalisis(el.dataset.id, el, {}));
}

function gambar() {
  const p = url(), a = ada(p.get("a")), b = banding();
  akar.classList.toggle("ra-fokus", !!a || b.length === 2);
  if (b.length === 2) dua(b); else if (a) satu(a); else daftar();
}

akar.addEventListener("click", (e) => {
  const hal = e.target.closest("[data-hal]");
  if (hal && !hal.disabled) { ubah({ hal: +hal.dataset.hal > 1 ? hal.dataset.hal : "" }); sorotHalaman(hal, +hal.dataset.hal); nanti(() => { hasil(); document.getElementById("raHasil").scrollIntoView({ block: "start" }); }); return; }
  const g = e.target.closest("[data-grup]");
  if (g) { akar.querySelectorAll("[data-grup]").forEach((x) => x.setAttribute("aria-pressed", String(x === g))); ubah({ grup: g.dataset.grup, hal: "" }); nanti(hasil); return; }
  const l = e.target.closest("[data-lihat]");
  if (l) { akar.querySelectorAll("[data-lihat]").forEach((x) => x.setAttribute("aria-pressed", String(x === l))); ubah({ lihat: l.dataset.lihat, hal: "" }); nanti(hasil); return; }
  const x = e.target.closest("[data-aksi]");
  if (x?.dataset.aksi === "reset") { ubah({ q: "", grup: "", bentuk: "", lihat: "", hal: "" }); nanti(daftar); return; }
  if (x?.dataset.aksi === "kembali") { ubah({ a: "", banding: "", provinsi: "", tek: "", jenis: "", diskonto: "" }, true); nanti(gambar); return; }
  /* tautan ke analisis lain tanpa muat ulang */
  const t2 = e.target.closest('a[href^="/ruang-analisis?"]');
  if (t2 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.button) { e.preventDefault(); history.pushState(null, "", t2.getAttribute("href")); nanti(() => { gambar(); scrollTo(0, 0); }); }
});
akar.addEventListener("input", debounce((e) => { if (e.target.id === "raCari") { ubah({ q: e.target.value.trim(), hal: "" }); hasil(); } }, 150));
akar.addEventListener("change", (e) => {
  const { id, value } = e.target;
  if (id === "raBentuk") { ubah({ bentuk: value, hal: "" }); nanti(hasil); }
  else if (id === "raUrut") { ubah({ urut: value === "grup" ? "" : value, hal: "" }); nanti(hasil); }
  else if (id === "raBanding" && value) { ubah({ banding: `${url().get("a")},${value}`, a: "" }, true); nanti(gambar); }
  else if (id.startsWith("raSisi")) { const b = banding(); b[+id.at(-1)] = value; ubah({ banding: b.join(",") }); nanti(gambar); }
});
document.addEventListener("jm:papan", () => {
  const n = document.getElementById("raN");
  if (n) n.textContent = angka(papan().length);
  if (url().get("lihat") === "papan") nanti(hasil);
});
addEventListener("popstate", () => nanti(gambar));

function ubin() {
  const sumber = new Set(K.flatMap((a) => a.sumber));
  khUbin("raUbin", [{ ikon: "kalkulator", nilai: angka(K.length), label: t("ra.ub.analisis") }, { ikon: "tabel", nilai: angka(sumber.size), label: t("ra.ub.data") },
    { ikon: "banding", nilai: angka(K.filter((a) => a.sumber.length > 1).length), label: t("ra.ub.silang") }, { ikon: "tahun", nilai: tanggal(dibangun), label: t("ra.ub.per") }]);
}
let dibangun = "";
document.addEventListener("jm:bahasa", () => { if (K.length) { ubin(); gambar(); } });

try {
  K = await katalog();
  dibangun = (await (await fetch("/data/ruang_analisis.json")).json()).dibangun_pada;
  ubin();
  gambar();
} catch { akar.innerHTML = galatHtml("layanan"); }
