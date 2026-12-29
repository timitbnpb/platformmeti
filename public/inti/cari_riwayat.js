/* Riwayat pencarian di perangkat (B40): 8 terakhir, hapus satu atau semua, dibersihkan saat keluar akun. Dipakai palet dan /cari. */
import { t } from "/i18n.js";
import { esc, ikon } from "/inti/umum.js";
import { layakRiwayat } from "/inti/cari_rumus.js";

const KUNCI = "jm.cari.terakhir", MAKS = 8;
export const riwayat = () => { try { const a = JSON.parse(localStorage.getItem(KUNCI) || "[]"); return Array.isArray(a) ? a.filter((x) => typeof x === "string").slice(0, MAKS) : []; } catch { return []; } };
const tulis = (a) => { try { a.length ? localStorage.setItem(KUNCI, JSON.stringify(a)) : localStorage.removeItem(KUNCI); } catch { /* penyimpanan dilarang: abaikan */ } };
export const simpan = (q) => { q = q.trim(); if (layakRiwayat(q)) tulis([q, ...riwayat().filter((x) => x !== q)].slice(0, MAKS)); };
export const hapusSatu = (q) => tulis(riwayat().filter((x) => x !== q));
export const lupa = () => tulis([]);
document.addEventListener("click", (e) => { if (e.target.closest?.("#keluar")) lupa(); }, true);

/** Bagian "Pencarian terakhir": [data-q] mencari lagi, [data-hapus-q] menghapus satu, [data-hapus] semua. "" bila kosong. */
export const riwayatHtml = () => {
  const a = riwayat();
  return a.length ? `<section class="jm-cari-bag"><h3>${ikon("jejak", 16)}<span>${esc(t("cari.terakhir"))}</span><button type="button" class="jm-cari-semua" data-hapus>${esc(t("cari.hapus_semua"))}</button></h3>${a.map((x) =>
    `<div class="jm-cari-riwayat"><button type="button" class="jm-cari-lalu" data-q="${esc(x)}">${ikon("cari", 16)}<span>${esc(x)}</span></button><button type="button" class="jm-cari-buang" data-hapus-q="${esc(x)}" aria-label="${esc(t("cari.hapus_satu", { q: x }))}" title="${esc(t("cari.hapus"))}">${ikon("tutup", 16)}</button></div>`).join("")}</section>` : "";
};
