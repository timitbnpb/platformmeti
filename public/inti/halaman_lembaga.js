/* Perender halaman lembaga: dipakai halaman terbit (/o/<id>, /meti-wilayah/<kode>), pratinjau editor, dan tinjauan admin. Tanpa HTML mentah: semua nilai di-escape. */
import { t, angka } from "/i18n.js";
import { api, esc, ikon } from "/inti/umum.js";
import { namaProvinsi } from "/profil_tampil.js";

document.head.insertAdjacentHTML("beforeend", '<link rel="stylesheet" href="/inti/halaman_lembaga.css">');

let orgSemua; // organisasi.json besar: diambil sekali
/** Nama lembaga atau provinsi; id dipakai apa adanya bila tidak ketemu. */
export async function namaLembaga(jenis, ref) {
  try {
    if (jenis === "wilayah") return (await namaProvinsi()).find(([k]) => k === ref)?.[1] || ref;
    orgSemua ||= fetch("/data/organisasi.json").then((r) => r.json()).catch((e) => { orgSemua = null; throw e; });
    return (await orgSemua).baris.find((o) => o.id === ref)?.nama || ref;
  } catch { return ref; }
}
export const urlBerkas = (id) => "/api/halaman-berkas/" + Number(id);
export const urlKelola = (jenis, ref) => "/kelola-halaman?jenis=" + encodeURIComponent(jenis) + "&id=" + encodeURIComponent(ref);
export const ukuranBerkas = (n) => (n >= 1048576 ? angka(Math.round(n / 104857.6) / 10) + " MB" : angka(Math.max(1, Math.round(n / 1024))) + " KB");
const IKON_TAUTAN = { situs: "globe", linkedin: "linkedin", youtube: "youtube", instagram: "gambar" };
const inang = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };
const videoId = (u) => { try { const x = new URL(u); return x.hostname === "youtu.be" ? x.pathname.slice(1) : x.searchParams.get("v") || ""; } catch { return ""; } };
// hanya https yang jadi tautan: pratinjau menerima isian mentah sebelum server memeriksanya
const aman = (u) => (/^https:\/\//i.test(u || "") ? u : "");
const gambarHtml = (id, alt, kelas) => `<img class="${esc(kelas)}" src="${esc(urlBerkas(id))}" alt="${esc(alt)}" loading="lazy" decoding="async">`;
const judulHtml = (j) => (j ? `<h2 class="hl-j">${esc(j)}</h2>` : "");
const isiButirHtml = (b, fn) => (b.butir || []).map(fn).join("");
const paragrafHtml = (s) => String(s || "").split(/\n{2,}/).filter((p) => p.trim()).map((p) => `<p>${esc(p.trim())}</p>`).join("");

const BLOK = {
  sampul: (b) => `<div class="hl-sampul">${b.gambar ? gambarHtml(b.gambar, b.slogan || "", "hl-sampul-g") : ""}${b.slogan ? `<p class="hl-slogan">${esc(b.slogan)}</p>` : ""}</div>`,
  teks: (b) => `${judulHtml(b.judul)}<div class="hl-teks">${paragrafHtml(b.paragraf)}</div>`,
  angka: (b) => `${judulHtml(b.judul)}<dl class="hl-angka">${isiButirHtml(b, (x) => `<div><dt>${esc(x.label)}</dt><dd><b>${esc(x.nilai)}</b> ${esc(x.satuan || "")}</dd><dd class="hl-sumber">${esc(t("hl.sumber_tahun", { sumber: x.sumber || "-", tahun: x.tahun || "-" }))}</dd></div>`)}</dl>`,
  layanan: (b) => `${judulHtml(b.judul)}<ul class="hl-sorot">${isiButirHtml(b, (x) => `<li>${x.gambar ? gambarHtml(x.gambar, x.nama || "", "hl-sorot-g") : ""}<div><h3>${esc(x.nama)}</h3>${paragrafHtml(x.uraian)}</div></li>`)}</ul>`,
  galeri: (b) => `${judulHtml(b.judul)}<ul class="hl-galeri">${isiButirHtml(b, (x) => (x.gambar ? `<li><figure><a href="${esc(urlBerkas(x.gambar))}" target="_blank" rel="noopener">${gambarHtml(x.gambar, x.keterangan || "", "hl-foto")}</a><figcaption>${esc(x.keterangan)}</figcaption></figure></li>` : ""))}</ul>`,
  dokumen: (b, berkas) => `${judulHtml(b.judul)}<ul class="hl-dok">${isiButirHtml(b, (x) => {
    const f = berkas.get(x.berkas);
    return f ? `<li><a href="${esc(urlBerkas(x.berkas))}" target="_blank" rel="noopener">${ikon(f.tipe === "application/pdf" ? "pdf" : "gambar", 24)}<span><b>${esc(x.nama || f.nama)}</b><small>${esc(f.tipe === "application/pdf" ? "PDF" : t("hl.gambar"))}, ${esc(ukuranBerkas(f.ukuran))}</small></span>${ikon("unduh", 20)}</a></li>` : "";
  })}</ul>`,
  tautan: (b) => `<h2 class="hl-j">${esc(t("hl.b.tautan"))}</h2><ul class="hl-tautan">${isiButirHtml(b, (x) => (aman(x.url) ? `<li><a class="jm-tbl" href="${esc(aman(x.url))}" target="_blank" rel="noopener noreferrer">${ikon(IKON_TAUTAN[x.jenis] || "tautan", 20)}<span>${esc(x.jenis === "situs" ? inang(x.url) : t("hl.t." + x.jenis))}</span></a></li>` : ""))}</ul>`,
  video: (b) => {
    const id = videoId(b.url);
    return aman(b.url) && /^[\w-]{11}$/.test(id) ? `${judulHtml(b.judul)}<a class="hl-video" href="${esc(aman(b.url))}" target="_blank" rel="noopener noreferrer"><img src="https://i.ytimg.com/vi/${esc(id)}/hqdefault.jpg" alt="" loading="lazy" referrerpolicy="no-referrer"><span>${ikon("putar", 20)}${esc(t("hl.tonton"))}</span></a>` : "";
  },
  kontak: (b) => `<h2 class="hl-j">${esc(t("hl.b.kontak"))}</h2><address class="hl-kontak">${ikon("lokasi", 24)}<div><p>${esc(b.alamat)}</p>${aman(b.situs) ? `<a href="${esc(aman(b.situs))}" target="_blank" rel="noopener noreferrer">${esc(inang(b.situs))}</a>` : ""}</div></address>`,
};

const blokIsiHtml = (b, peta) => BLOK[b.jenis](b, peta);

/** isi = { blok }, berkas = [{id, tipe, ukuran, nama}]. */
export function lembagaHtml(isi, berkas = []) {
  const peta = new Map(berkas.map((b) => [b.id, b]));
  return `<div class="hl-halaman">${(isi?.blok || []).map((b) => (BLOK[b.jenis] ? `<section class="hl-blok hl-blok-${esc(b.jenis)}">${blokIsiHtml(b, peta)}</section>` : "")).join("")}</div>`;
}

/** Wadah halaman terbit di profil. Gagal memuat atau belum ada halaman = wadah kosong; pengelola mendapat tombol sunting. */
export async function pasangHalaman(el, { jenis, ref }) {
  if (!el) return;
  let d;
  try { d = await api("/api/halaman/" + encodeURIComponent(jenis) + "/" + encodeURIComponent(ref)); } catch { return; }
  const tombol = d.kelola ? `<p class="hl-kelola"><a class="jm-tbl jm-tbl-utama" href="${esc(urlKelola(jenis, ref))}">${ikon("ubah", 16)}<span>${esc(t("hl.kelola"))}</span></a></p>` : "";
  el.innerHTML = tombol + (d.terbit ? lembagaHtml(d.terbit, d.berkas) : "");
}
