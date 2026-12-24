/* /baru (G45-1504; ALUR gelombang 4 §14): catatan rilis terbit (GET /api/baru) dan butir pembaruan data otomatis (/data/apa_baru_data.json),
   digabung, dikelompokkan per hari, paginasi bernomor. Membuka halaman ini menandai sudah dilihat (POST /api/baru/lihat) dan memadamkan titik di kepala.
   Judul dan isi catatan ditulis admin: tampil sebagai teks (esc), tidak pernah HTML; tautan hanya jalur dalam situs.
   INP: saringan jenis dan nomor halaman berubah seketika; daftar digambar lewat nanti(). */
import { t, ada, angka, tanggal, bahasaData } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml, galatHtml } from "/inti/umum.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { exHtml, pilihHtml } from "/inti/komponen.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";
import { ingatBaru } from "/inti/baru_hitung.js";

const saya = await mulaiHalaman();
const akar = document.getElementById("isi");
const PER = 15, JENIS = ["semua", "fitur", "data", "dokumen"], IK = { fitur: "bintang", data: "tabel", dokumen: "pdf" };
const S = { butir: [], jenis: "semua", hal: 1, galat: null };
// B51: perubahan antarpotret (/data/perubahan_data.json, scripts/pipa/beda_potret.mjs)
const U = { d: null, id: "", hal: 1 }, PER_U = 10, PIL_U = { baru: "jm-pil-ok", berubah: "jm-pil-warn", hilang: "jm-pil-bad" };
const judulU = (k) => { const f = "br2.kp." + k.berkas.replace(/\.json$/, ""); return ada(f) ? t(f) : k.judul?.[bahasaData()] || k.judul?.id || k.berkas; };
const kolomU = (a) => [...new Set(a.filter((c) => ada("br2.kl." + c)).map((c) => t("br2.kl." + c)))].join(", ") || "-";   // kolom tanpa label = teknis, tidak disebut
const hariWib = (det) => new Date(det * 1000 + 7 * 3600e3).toISOString().slice(0, 10);
const dalamSitus = (u) => (typeof u === "string" && /^\/[^/\\]/.test(u) ? u : "");

function satukan(catatan, data) {
  const en = bahasaData() === "en";
  const a = catatan.map((c) => ({ kunci: "c" + c.id, jenis: c.jenis, hari: hariWib(c.terbit_pada || c.dibuat), urut: c.terbit_pada || c.dibuat, judul: (en && c.judul_en) || c.judul, isi: (en && c.isi_en) || c.isi, tautan: dalamSitus(c.tautan), baru: !!c.baru, otomatis: false }));
  const b = data.map((d) => ({ kunci: "d" + d.id, jenis: "data", hari: d.tanggal, urut: Date.parse(d.tanggal + "T00:00:00+07:00") / 1000 || 0, judul: d.judul?.[en ? "en" : "id"] || d.berkas, tautan: dalamSitus(d.halaman), baru: false, otomatis: true,
    isi: d.baris == null ? t("br2.data.ubah") : d.selisih == null ? t("br2.data.baris", { n: angka(d.baris) }) : t(d.selisih >= 0 ? "br2.data.naik" : "br2.data.turun", { n: angka(d.baris), s: angka(Math.abs(d.selisih)) }) }));
  return [...a, ...b].sort((x, y) => y.urut - x.urut || x.kunci.localeCompare(y.kunci));
}
const tersaring = () => (S.jenis === "semua" ? S.butir : S.butir.filter((x) => x.jenis === S.jenis));

function butirHtml(x) {
  return `<li class="br2-butir"><span class="br2-ik">${ikon(IK[x.jenis] || "info", 18)}</span>
    <div class="br2-kepala"><strong>${esc(x.judul)}</strong><span class="jm-pil">${esc(t("br2.j." + x.jenis))}</span>${x.baru ? `<span class="jm-pil jm-pil-ok">${esc(t("br2.baru"))}</span>` : ""}</div>
    <p${x.otomatis ? ' class="br2-ket"' : ""}>${esc(x.isi)}</p>${x.tautan ? `<a href="${esc(x.tautan)}">${esc(t("br2.buka"))}</a>` : ""}</li>`;
}
function daftar() {
  const el = akar.querySelector("#br2Daftar"); if (!el) return;
  const a = tersaring(), jumlah = Math.max(1, Math.ceil(a.length / PER));
  S.hal = Math.min(S.hal, jumlah);
  if (!a.length) { el.innerHTML = `<div class="jm-kosong" role="status">${ikon("bintang", 32)}<p>${esc(t(S.jenis === "semua" ? "br2.kosong" : "br2.kosong_jenis"))}</p></div>`; return; }
  const tampil = a.slice((S.hal - 1) * PER, S.hal * PER), hari = Map.groupBy ? Map.groupBy(tampil, (x) => x.hari) : tampil.reduce((m, x) => m.set(x.hari, [...(m.get(x.hari) || []), x]), new Map());
  el.innerHTML = [...hari].map(([h, isi]) => `<section class="br2-hari"><h3>${ikon("kalender", 18)}<span>${esc(tanggal(h, { gaya: "panjang" }))}</span></h3><ul class="br2-daftar">${isi.map((x) => butirHtml(x)).join("")}</ul></section>`).join("")
    + paginasiHtml({ hal: S.hal, total: a.length, per: PER, satuan: "br2.u" });
}
function ubahDaftar() {
  const el = akar.querySelector("#br2UbahDaftar"), k = U.d?.kumpulan.find((x) => x.id === U.id);
  if (!el || !k) return;
  const hal = Math.min(U.hal, Math.max(1, Math.ceil(k.contoh.length / PER_U))), total = k.baru + k.berubah + k.hilang;
  U.buka ||= !!el.querySelector("details[open]");
  const barisHtml = () => k.contoh.slice((hal - 1) * PER_U, hal * PER_U).map((c) => `<tr><td data-label="${esc(t("br2.ubah.k.data"))}">${esc(c.nama)}</td><td data-label="${esc(t("br2.ubah.k.jenis"))}"><span class="jm-pil ${PIL_U[c.jenis] || ""}">${esc(t("br2.ubah." + c.jenis))}</span></td><td data-label="${esc(t("br2.ubah.k.kolom"))}">${c.kolom ? esc(kolomU(c.kolom)) : "-"}</td></tr>`).join("");
  el.innerHTML = `<p class="br2-catat">${["baru", "berubah", "hilang"].map((j) => `<span class="jm-pil ${PIL_U[j]}">${esc(t("br2.ubah." + j))} ${esc(angka(k[j]))}</span>`).join(" ")}</p>
    <details${U.buka ? " open" : ""}><summary>${esc(t("br2.ubah.lihat"))}</summary>
    <div class="jm-gulir"><table class="jm-tabel"><thead><tr><th scope="col">${esc(t("br2.ubah.k.data"))}</th><th scope="col">${esc(t("br2.ubah.k.jenis"))}</th><th scope="col">${esc(t("br2.ubah.k.kolom"))}</th></tr></thead><tbody>${barisHtml()}</tbody></table></div>
    ${total > k.contoh.length ? `<p class="br2-catat">${esc(t("br2.ubah.contoh", { n: angka(k.contoh.length), total: angka(total) }))}</p>` : ""}${paginasiHtml({ hal, total: k.contoh.length, per: PER_U, satuan: "br2.ubah.u" })}</details>`;
}
function ubah() {
  const el = akar.querySelector("#br2Ubah"), d = U.d; if (!el || !d?.kumpulan?.length) return;
  if (!d.kumpulan.some((k) => k.id === U.id)) U.id = d.kumpulan[0].id;
  el.innerHTML = exHtml({ id: "br2u", ikon: "tabel", topik: t("br2.ubah.ey"), judulHtml: esc(t("br2.ubah.j", { n: angka(d.kumpulan.length) })), subHtml: esc(t("br2.ubah.sub", { tgl: tanggal(d.acuan.tanggal), kini: tanggal(d.dibangun_pada) })), tingkat: "h2",
    isiHtml: `<div class="jm-saring">${pilihHtml({ id: "br2Kumpulan", ikon: "tabel", label: t("br2.ubah.saring"), opsi: d.kumpulan.map((k) => [k.id, `${judulU(k)} (${angka(k.baru + k.berubah + k.hilang)})`]), nilai: U.id })}</div><div id="br2UbahDaftar" aria-live="polite"></div>` });
  ubahDaftar();
}
function rangka() {
  if (S.galat) { akar.innerHTML = galatHtml(S.galat); return; }
  const n = (j) => (j === "semua" ? S.butir.length : S.butir.filter((x) => x.jenis === j).length);
  const adm = ["admin", "super"].includes(saya?.peran);
  akar.innerHTML = exHtml({ id: "br2", ikon: "bintang", topik: t("br2.eyebrow"), judulHtml: esc(t("br2.j", { n: angka(S.butir.length) })), subHtml: esc(t("br2.sub")),
    aksiHtml: `<div class="br2-aksi"><button type="button" class="jm-tbl" data-tur-ulang>${ikon("kompas", 16)}<span>${esc(t("tur.ulang"))}</span></button>${adm ? `<a class="jm-tbl" href="/admin?tab=rilis">${ikon("ubah", 16)}<span>${esc(t("br2.kelola"))}</span></a>` : ""}</div>`,
    isiHtml: `<div class="br2-bar"><div class="sy-seg br2-seg" role="group" aria-label="${esc(t("br2.saring"))}">${JENIS.filter((j) => j === "semua" || j === S.jenis || n(j)).map((j) => `<button type="button" data-jenis="${esc(j)}" aria-pressed="${esc(j === S.jenis)}">${esc(t("br2.j." + j))} <b>${esc(angka(n(j)))}</b></button>`).join("")}</div></div>
      <div id="br2Daftar" aria-live="polite"></div><p class="br2-catat">${ikon("info", 16)}<span>${esc(t("br2.catat"))}</span></p>` }) + `<div id="br2Ubah"></div>`;
  daftar();
  ubah();
}

akar.addEventListener("click", (e) => {
  const j = e.target.closest("[data-jenis]");
  if (j) { S.jenis = j.dataset.jenis; S.hal = 1; for (const b of j.parentElement.children) b.setAttribute("aria-pressed", String(b === j)); nanti(daftar); return; }
  const h = e.target.closest("[data-hal]");
  if (h && !h.disabled && h.closest("#br2Ubah")) { U.hal = +h.dataset.hal; sorotHalaman(h, U.hal); nanti(ubahDaftar); return; }
  if (h && !h.disabled) { S.hal = +h.dataset.hal; sorotHalaman(h, S.hal); nanti(() => { daftar(); akar.querySelector("#br2")?.scrollIntoView({ block: "start" }); }); return; }
  if (e.target.closest("[data-tur-ulang]")) import("/inti/tur.js").then((m) => m.bukaTur({ ulang: true })).catch(() => {});
  else if (e.target.closest("[data-aksi=ulang]")) muat();
});

akar.addEventListener("change", (e) => { if (e.target.id === "br2Kumpulan") { U.id = e.target.value; U.hal = 1; nanti(ubahDaftar); } });

let mentah = null;
async function muat() {
  akar.innerHTML = hantuHtml(4);
  try {
    const [r, c, d, u] = await Promise.all([fetch("/data/rilis_platform.json").then((x) => (x.ok ? x.json() : { baris: [] })).catch(() => ({ baris: [] })), api("/api/baru").catch((e) => { if (e.kode === "fitur_belum_aktif") return { baris: [] }; throw e; }), fetch("/data/apa_baru_data.json").then((r) => (r.ok ? r.json() : { butir: [] })).catch(() => ({ butir: [] })), fetch("/data/perubahan_data.json").then((r) => (r.ok ? r.json() : null)).catch(() => null)]);
    U.d = u;
    mentah = [[...(c.baris || []), ...r.baris.map((x) => ({ ...x, terbit_pada: Date.parse(x.tanggal + "T00:00:00+07:00") / 1000 }))], d.butir || []]; S.galat = null;
    S.butir = satukan(...mentah);
  } catch (e) { S.galat = e.kode || "umum"; }
  nanti(rangka);
  // sudah dilihat: sesudah daftar digambar, supaya tanda "Baru" masih terbaca pada kunjungan ini
  if (!S.galat) api("/api/baru/lihat", { metode: "POST", badan: {} }).then(() => ingatBaru(0)).catch(() => {});
}
document.addEventListener("jm:bahasa", () => { if (mentah) { S.butir = satukan(...mentah); nanti(rangka); } });
muat();
