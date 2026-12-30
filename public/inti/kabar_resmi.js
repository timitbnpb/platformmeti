/* Terbitan resmi yang diambil server sendiri tiap beberapa jam (GET /api/kabar-langsung, src/kabar_langsung.js), dipasang di halaman yang isinya cocok
   supaya yang baru sudah terlihat sebelum ada orang memindahkannya ke basis data. Tanpa isi atau tanpa jaringan: tidak ada yang tampil. */
import { t, angka, tanggal } from "/i18n.js";
import { api, esc, ikon, judulHuruf } from "/inti/umum.js";
import { exHtml, sumberHtml } from "/inti/komponen.js";

const TAMPIL = 3;
export const RE_LELANG = /lelang|penugasan|calon pelaksana|wilayah kerja|\bwkp\b|harga indeks pasar|^hip\b/i;
const lembaga = (s) => String(s || "").toLowerCase().replace(/^kementerian /, "").split("/")[0].trim();
/** Peraturan yang belum ada di basis. Nomor peraturan menteri diulang tiap kementerian, jadi nama kementeriannya ikut dicocokkan. */
export function belumAda(baris) {
  const peta = new Map();
  for (const r of baris) { const k = `${r.jenis}|${r.nomor}|${r.tahun}`; (peta.get(k) ?? peta.set(k, []).get(k)).push(lembaga(r.instansi_penerbit)); }
  return (x) => !!x.aturan && !(peta.get(`${x.jenis}|${x.nomor}|${x.tahun}`) ?? []).some((l) => !/^(permen|kepmen)$/.test(x.jenis) || !l || x.judul.toLowerCase().includes(l));
}
/** Alamat formulir isian yang sudah terisi dari satu peraturan. Topik, tanggal, dan ringkasan tetap diisi orang. */
export function alamatIsian(x) {
  const menteri = /^(?:Peraturan|Keputusan) Menteri (.+?) Nomor /i.exec(x.judul);
  const isi = { jenis: x.jenis, nomor: x.nomor, tahun: x.tahun, judul: x.judul.replace(/^.*?\btentang /i, ""), instansi_penerbit: menteri ? "Kementerian " + menteri[1] : /^(permen|kepmen)$/.test(x.jenis) ? "" : "Pemerintah Pusat", status: "berlaku", _sumber_url: x.url };
  return "/isi-data?jenis=regulasi&baru&" + new URLSearchParams(Object.entries(isi).filter(([, v]) => v).map(([k, v]) => ["i." + k, v]));
}
let janji = null;
export const kabarLangsung = () => (janji ??= api("/api/kabar-langsung").catch((e) => { janji = null; throw e; }));

const kartuHtml = (x, nama) => `<li class="jm-tk"><a class="jm-tk-a" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer" title="${esc(judulHuruf(x.judul))}"><span class="jm-tk-lg jm-tk-dok">${ikon(x.aturan ? "regulasi" : "siaran", 22)}</span>
  <span class="jm-tk-isi"><b class="jm-tk-j">${esc(judulHuruf(x.judul))}</b><span class="jm-tk-m">${x.nilai ? `<small class="jm-tk-s"><b>${esc(x.nilai)}</b></small>` : ""}<small class="jm-tk-s">${esc(x.tanggal ? tanggal(x.tanggal) : t("kbl.terpantau", { tgl: tanggal(x.masuk.slice(0, 10)) }))}</small><small class="jm-tk-s">${esc(nama[x.sumber] || "")}</small></span></span></a></li>`;
/** Pasang kartu di `el`. judul = kunci kamus dengan {n}; saring memilih butirnya. */
export async function pasangTerbitan(el, { judul, saring }) {
  let d; try { d = await kabarLangsung(); } catch { return; }
  const b = (d.resmi || []).filter(saring); if (!el || !b.length) return;
  const kisiHtml = (a) => `<ul class="jm-tk-kisi">${a.map((x) => kartuHtml(x, d.nama || {})).join("")}</ul>`;
  el.innerHTML = exHtml({ id: "ex-terbitan", ikon: "siaran", topik: t("kbl.ey"), judulHtml: esc(t(judul, { n: angka(b.length) })), subHtml: esc(t("kbl.sub")), aksiHtml: d.diperbarui ? sumberHtml(esc(t("kbl.sumber", { tgl: tanggal(d.diperbarui) }))) : "",
    isiHtml: `<div class="jm-terkait-isi">${kisiHtml(b.slice(0, TAMPIL))}${b.length > TAMPIL ? `<details class="jm-kbl-semua" data-jendela><summary>${ikon("daftar2", 16)}<span>${esc(t("kbl.semua", { n: angka(b.length) }))}</span></summary>${kisiHtml(b)}</details>` : ""}</div>` });
}
