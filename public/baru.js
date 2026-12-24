/* /baru (G45-1504; ALUR gelombang 4 §14): catatan rilis terbit (GET /api/baru) dan butir pembaruan data otomatis (/data/apa_baru_data.json),
   digabung, dikelompokkan per hari, paginasi bernomor. Membuka halaman ini menandai sudah dilihat (POST /api/baru/lihat) dan memadamkan titik di kepala.
   Judul dan isi catatan ditulis admin: tampil sebagai teks (esc), tidak pernah HTML; tautan hanya jalur dalam situs.
   INP: saringan jenis dan nomor halaman berubah seketika; daftar digambar lewat nanti(). */
import { t, angka, tanggal, bahasaData } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml, galatHtml } from "/inti/umum.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { exHtml } from "/inti/komponen.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";
import { ingatBaru } from "/inti/baru_hitung.js";

const saya = await mulaiHalaman();
const akar = document.getElementById("isi");
const PER = 15, JENIS = ["semua", "fitur", "data", "dokumen"], IK = { fitur: "bintang", data: "tabel", dokumen: "pdf" };
const S = { butir: [], jenis: "semua", hal: 1, galat: null };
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
function rangka() {
  if (S.galat) { akar.innerHTML = galatHtml(S.galat); return; }
  const n = (j) => (j === "semua" ? S.butir.length : S.butir.filter((x) => x.jenis === j).length);
  const adm = ["admin", "super"].includes(saya?.peran);
  akar.innerHTML = exHtml({ id: "br2", ikon: "bintang", topik: t("br2.eyebrow"), judulHtml: esc(t("br2.j", { n: angka(S.butir.length) })), subHtml: esc(t("br2.sub")),
    aksiHtml: `<div class="br2-aksi"><button type="button" class="jm-tbl" data-tur-ulang>${ikon("kompas", 16)}<span>${esc(t("tur.ulang"))}</span></button>${adm ? `<a class="jm-tbl" href="/admin?tab=rilis">${ikon("ubah", 16)}<span>${esc(t("br2.kelola"))}</span></a>` : ""}</div>`,
    isiHtml: `<div class="br2-bar"><div class="sy-seg br2-seg" role="group" aria-label="${esc(t("br2.saring"))}">${JENIS.filter((j) => j !== "data" || n(j)).map((j) => `<button type="button" data-jenis="${esc(j)}" aria-pressed="${esc(j === S.jenis)}">${esc(t("br2.j." + j))} <b>${esc(angka(n(j)))}</b></button>`).join("")}</div></div>
      <div id="br2Daftar" aria-live="polite"></div><p class="br2-catat">${ikon("info", 16)}<span>${esc(t("br2.catat"))}</span></p>` });
  daftar();
}

akar.addEventListener("click", (e) => {
  const j = e.target.closest("[data-jenis]");
  if (j) { S.jenis = j.dataset.jenis; S.hal = 1; for (const b of j.parentElement.children) b.setAttribute("aria-pressed", String(b === j)); nanti(daftar); return; }
  const h = e.target.closest("[data-hal]");
  if (h && !h.disabled) { S.hal = +h.dataset.hal; sorotHalaman(h, S.hal); nanti(() => { daftar(); akar.querySelector("#br2")?.scrollIntoView({ block: "start" }); }); return; }
  if (e.target.closest("[data-tur-ulang]")) import("/inti/tur.js").then((m) => m.bukaTur({ ulang: true })).catch(() => {});
  else if (e.target.closest("[data-aksi=ulang]")) muat();
});

let mentah = null;
async function muat() {
  akar.innerHTML = hantuHtml(4);
  try {
    const [c, d] = await Promise.all([api("/api/baru").catch((e) => { if (e.kode === "fitur_belum_aktif") return { baris: [] }; throw e; }), fetch("/data/apa_baru_data.json").then((r) => (r.ok ? r.json() : { butir: [] })).catch(() => ({ butir: [] }))]);
    mentah = [c.baris || [], d.butir || []]; S.galat = null;
    S.butir = satukan(...mentah);
  } catch (e) { S.galat = e.kode || "umum"; }
  nanti(rangka);
  // sudah dilihat: sesudah daftar digambar, supaya tanda "Baru" masih terbaca pada kunjungan ini
  if (!S.galat) api("/api/baru/lihat", { metode: "POST", badan: {} }).then(() => ingatBaru(0)).catch(() => {});
}
document.addEventListener("jm:bahasa", () => { if (mentah) { S.butir = satukan(...mentah); nanti(rangka); } });
muat();
