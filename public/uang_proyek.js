/* Uang proyek (Modul B, docs/perencanaan/uang-proyek/): pembantu bersama dan kartu uang di profil proyek.
   Data = /data/uang_proyek.json (scripts/pipa/uang_proyek.mjs). Layar tidak menghitung ulang (KEPUTUSAN UP-2): yang ada di sini hanya format dan kalimat.
   Dipakai proyek.js dan p.js (kartu), o.js (proyek yang didanai), uang_biaya.js, uang_tangga.js, dan investasi_lembar.js; semuanya memuat modul ini malas. */
import { t, angka, ada } from "/i18n.js";
import { esc, ikon, rupiah, hantuHtml } from "/inti/umum.js";
import { exHtml, sumberHtml } from "/inti/komponen.js";
import { estPil } from "/inti/bukti.js";

if (!document.querySelector('link[href="/uang_proyek.css"]')) document.head.insertAdjacentHTML("beforeend", '<link rel="stylesheet" href="/uang_proyek.css">');

export const urlAman = (u) => (/^https?:\/\//i.test(u || "") ? u : "");
const ambil = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.json(); });
let janji;
/** Satu kali ambil per halaman; gagal boleh dicoba lagi. */
export const muatUang = () => (janji ??= ambil("/data/uang_proyek.json").catch((e) => { janji = null; throw e; }));

const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
/** Ikon sumber kecil: nama situs dan tautannya. Kosong bila alamat tidak aman. */
export const refHtml = (u, ket = "") => { const a = urlAman(u); return a ? sumberHtml(`${ket ? esc(ket) + " " : ""}<a href="${esc(a)}" target="_blank" rel="noopener noreferrer">${esc(host(a))}</a>`) : ""; };
export const labTek = (k) => (ada("pj.tek." + k) ? t("pj.tek." + k) : k || "-");
export const jutaUsd = (n) => (n == null ? "-" : n >= 1e9 ? t("iv.usd_miliar", { n: angka(n / 1e9, { desimal: 2 }) }) : t("iv.usd_juta", { n: angka(n / 1e6, { desimal: n < 1e8 ? 1 : 0 }) }));
/** Nilai asli sumber: rupiah tetap rupiah, dolar tetap dolar. */
export const nilaiAsli = (v) => (v?.satuan === "IDR" ? rupiah(v.nilai, { ringkas: true }) : v?.satuan === "USD" ? jutaUsd(v.nilai) : `${angka(v?.nilai)} ${v?.satuan || ""}`.trim());
export const perMw = (b) => (b.usd_per_mw == null ? "-" : t("up.per_mw", { n: angka(b.usd_per_mw / 1e6, { desimal: 2 }), sat: b.satuan_mw || "MW" }));
export const senTeks = (n) => t("up.sen", { n: angka(n, { desimal: 2 }) });
/** Harga jual: sen USD per kWh bila bisa dihitung, selain itu nilai dan satuan asli sumbernya. */
export const hargaTeks = (p) => (p.sen != null ? senTeks(p.sen) : `${angka(p.nilai, { desimal: 2 })} ${p.satuan || ""}`.trim());
export const JENIS_HARGA = { ppa: "kontrak", "tarif lelang": "lelang", "tarif perpres": "perpres" };
export const pilJenisHtml = (p) => `<span class="jm-pil${JENIS_HARGA[p.jenis] === "perpres" ? " jm-pil-warn" : ""}">${esc(t("up.jh." + (JENIS_HARGA[p.jenis] || "kontrak")))}</span>`;
/** Kontrak sebelum Perpres 112/2022 atau tanpa tahun: "harga awal" (KEPUTUSAN UP-6), tidak disamakan dengan harga terbaru. */
export const hargaAwal = (p) => JENIS_HARGA[p.jenis] !== "perpres" && !(p.tahun >= 2022);
export const pilAwalHtml = (p) => (hargaAwal(p) ? `<span class="jm-pil jm-pil-mati" title="${esc(t("up.awal.ket"))}">${esc(t("up.awal"))}</span>` : "");
export const pilSifatHtml = (b) => (b.sifat && ada("up.sf." + b.sifat) ? `<span class="jm-pil${b.sifat === "rencana" || b.sifat === "mou" ? " jm-pil-warn" : " jm-pil-ok"}">${esc(t("up.sf." + b.sifat))}</span>` : "");
export const BANDING = new Set(["terhitung", "perlu-periksa"]);
/** Alasan dengan kata biasa untuk keadaan selain "terhitung". */
export const alasan = (b) => (b.keadaan && ada("up.kd." + b.keadaan) ? t("up.kd." + b.keadaan) : "");
export const tautBiaya = (id) => `/investasi?sorot=${encodeURIComponent(id)}#biaya-per-mw`;
export const tautTangga = (b) => `/investasi?tg=${encodeURIComponent([b.prov_kode || "", b.tek, b.mw || ""].join(","))}#tangga-harga`;
const tautIsi = (id) => `/isi-data?jenis=proyek&ubah=${encodeURIComponent(id)}`;
const isiHtml = (id) => `<a class="up-isi" href="${esc(tautIsi(id))}">${ikon("ubah", 14)}<span>${esc(t("up.isi"))}</span></a>`;
const tautHtml = (href, ik, kunci) => `<a class="up-isi" href="${esc(href)}">${ikon(ik, 14)}<span>${esc(t(kunci))}</span></a>`;
const spanHtml = (teks) => (teks ? `<span>${esc(teks)}</span>` : "");
const catHtml = (teks) => (teks ? `<p class="up-ub-cat">${esc(teks)}</p>` : "");

/* Semua argumen *Html di bawah sudah di-escape oleh pembuatnya; disambung dengan + supaya tidak ada sisipan mentah di template. */
const ubinHtml = (ik, kunci, badanHtml, kosong) => `<div class="up-ub${kosong ? " up-ub-kosong" : ""}"><p class="up-ub-l">${ikon(ik, 16)}<span>${esc(t(kunci))}</span></p>` + badanHtml + "</div>";
const takHtml = (kunci) => `<p class="up-ub-tak">${esc(t(kunci))}</p>`;
const ketHtml = (...bag) => { const isi = bag.filter(Boolean).join(""); return isi ? '<p class="up-ub-ket">' + isi + "</p>" : ""; };
const nilaiHtml = (teks, ekorHtml) => `<p class="up-ub-n"><b>${esc(teks)}</b>` + ekorHtml + "</p>";
const tahunTeks = (th) => (th ? t("up.tahun", { tahun: th }) : t("up.tanpa_tahun"));

function investasiHtml(b) {
  if (!b.investasi) return ubinHtml("kartu", "up.u.investasi", takHtml("up.kosong") + isiHtml(b.id), true);
  const usd = b.investasi.satuan !== "USD" && b.usd != null ? t("up.setara", { usd: jutaUsd(b.usd), tahun: b.tahun }) : "";
  return ubinHtml("kartu", "up.u.investasi", nilaiHtml(nilaiAsli(b.investasi), refHtml(b.sumber)) + ketHtml(pilSifatHtml(b), spanHtml(tahunTeks(b.tahun))) + ketHtml(spanHtml(usd)) + catHtml(b.investasi.catatan));
}
function biayaHtml(b) {
  if (!b.investasi) return ubinHtml("kalkulator", "up.u.biaya", takHtml("up.kosong"), true); // satu ajakan isi cukup, di ubin investasi
  if (b.usd_per_mw == null) return ubinHtml("kalkulator", "up.u.biaya", takHtml("up.tak_banding") + catHtml(alasan(b)), true);
  const lingkup = b.mw_lingkup ? t("up.lingkup", { mw: angka(b.mw_lingkup, { desimal: Number.isInteger(b.mw_lingkup) ? 0 : 1 }), sat: b.satuan_mw || "MW" }) : "";
  const periksa = b.keadaan === "perlu-periksa" ? `<p class="up-ub-cat up-ub-awas">${ikon("peringatan", 14)}<span>${esc(alasan(b))}</span></p>` : "";
  return ubinHtml("kalkulator", "up.u.biaya", nilaiHtml(perMw(b), estPil({ cara: t("up.cara") })) + ketHtml(spanHtml(lingkup)) + periksa + tautHtml(tautBiaya(b.id), "analisis", "up.banding"));
}
function hargaHtml(b) {
  const p = b.ppa;
  if (!p) return ubinHtml("tag", "up.u.harga", takHtml("up.kosong") + isiHtml(b.id), true);
  const batas = p.batas_sen != null ? catHtml(t(!p.tahun ? "up.batas_takthn" : p.tahun >= 2022 ? "up.batas" : "up.batas_lama", { sen: senTeks(p.batas_sen) })) : "";
  return ubinHtml("tag", "up.u.harga", nilaiHtml(hargaTeks(p), refHtml(p.sumber)) + ketHtml(pilJenisHtml(p), pilAwalHtml(p), spanHtml(tahunTeks(p.tahun))) + catHtml(p.catatan) + batas + tautHtml(tautTangga(b), "grafik", "up.ke_tangga"));
}
const pendanaHtml = (p) => `<li><b>${esc(p.nama)}</b>${refHtml(p.url)}<small>${esc([p.jenis, p.tahun, p.usd ? jutaUsd(p.usd) : "", p.usd && !p.tahun ? t("up.tanpa_tahun") : ""].filter(Boolean).join(", "))}</small></li>`;
const semuaPendanaHtml = (b) => (b.pendana.length ? ubinHtml("gedung", "up.u.pendana", '<ul class="up-pn">' + b.pendana.map(pendanaHtml).join("") + "</ul>") : ubinHtml("gedung", "up.u.pendana", takHtml("up.kosong") + isiHtml(b.id), true));
const lainHtml = (b) => (b.lainnya.length ? `<div class="up-lain"><p class="up-ub-l">${ikon("info", 16)}<span>${esc(t("up.lain.j"))}</span></p><ul>${b.lainnya.map((x) => `<li><b>${esc(nilaiAsli(x))}</b>${refHtml(x.sumber)}${x.catatan ? `<small>${esc(x.catatan)}</small>` : ""}</li>`).join("")}</ul><p class="up-ub-cat">${esc(t("up.lain.alasan"))}</p></div>` : "");

/** Isi kartu uang satu proyek. Tanpa baris: satu kalimat dan satu aksi, bukan empat ubin kosong. */
export function kartuHtml(b, id) {
  if (!b) return `<p class="up-hampa">${ikon("info", 18)}<span>${esc(t("up.hampa"))}</span>${isiHtml(id)}</p>`;
  return '<div class="up-ubin">' + investasiHtml(b) + biayaHtml(b) + hargaHtml(b) + semuaPendanaHtml(b) + "</div>" + lainHtml(b);
}

/** Pasang kartu ke wadah. gaya "laci" = bagian lembar /proyek; selain itu seksi exhibit profil /p. selesai(baris) dipanggil setelah data tiba. */
export async function pasangKartu(el, id, { gaya = "", selesai } = {}) {
  if (!el) return;
  const bungkus = (h) => (gaya === "laci" ? `<h3>${esc(t("up.j"))}</h3><div class="jm-pj-kartubag">` + h + "</div>" : exHtml({ id: "uang", ikon: "kartu", topik: t("up.ey"), judulHtml: esc(t("up.j")), subHtml: esc(t("up.sub")), isiHtml: h }));
  el.hidden = false;
  el.innerHTML = bungkus(hantuHtml(2));
  try {
    const U = await muatUang();
    if (!el.isConnected) return;
    const b = U.baris.find((x) => x.id === id);
    el.innerHTML = bungkus(kartuHtml(b, id));
    selesai?.(b);
  } catch { el.hidden = true; } // kartu ini tambahan; profil tetap utuh tanpa data uang
}

/** Lembar profil di /proyek: kartu disisipkan sesudah dua kolom. Nilai investasi yang kini tampil di kartu dicabut dari laci teknis
    (li bertanda data-uang) supaya angka yang sama tidak tampil dua kali; laci yang jadi kosong ikut dibuang. */
export function kartuLembar(dlg, id) {
  const dua = dlg.querySelector("#pjDua");
  if (!dua || dlg.dataset.id !== id) return;
  dlg.querySelector("#pjUang")?.remove();
  dua.insertAdjacentHTML("afterend", '<section class="jm-pj-bag jm-pj-penuhlebar" id="pjUang"></section>');
  return pasangKartu(dlg.querySelector("#pjUang"), id, { gaya: "laci", selesai: (b) => {
    if (dlg.dataset.id !== id || !b?.investasi) return;
    for (const li of dlg.querySelectorAll("[data-uang]")) li.remove();
    const ul = dlg.querySelector(".jm-pj-nilai");
    if (ul && ul.children.length < 2 && !ul.querySelector("small")) ul.closest(".jm-pj-bag").remove();
  } });
}

/** Profil organisasi pendana (/o/<id>): proyek yang pernah didanai menurut uang_proyek.json dan belum tampil di daftar proyeknya.
    ponytail: pendana dicocokkan lewat nama (sama persis, atau nama organisasi diikuti keterangan dalam kurung) karena uang_proyek.json
    belum membawa id organisasi pendana; ganti ke id begitu pipa menyediakannya. */
export async function pasangDidanai(el, nama, sudah = new Set()) {
  if (!el || !nama) return;
  try {
    const U = await muatUang(), milik = (p) => p.profil && (p.nama === nama || p.nama.startsWith(nama + " ("));
    const rows = U.baris.filter((b) => !sudah.has(b.id) && b.pendana.some(milik));
    if (!rows.length || !el.isConnected) return;
    el.innerHTML = exHtml({ id: "didanai", ikon: "kartu", topik: t("up.ey"), judulHtml: esc(t("up.didanai.j", { n: angka(rows.length) })), subHtml: esc(t("up.didanai.sub")), isiHtml: didanaiHtml(rows, milik) });
  } catch { /* tambahan saja */ }
}
/** Daftar proyek yang didanai: nama bertaut ke profil proyek, teknologi, dan sumber pendanaannya. */
const didanaiHtml = (rows, milik) => `<ul class="up-dn">${rows.map((b) => { const d = b.pendana.find(milik); return `<li><a href="/p/${esc(encodeURIComponent(b.id))}">${esc(b.nama)}</a><small>${esc([labTek(b.tek), b.prov, d?.tahun].filter(Boolean).join(", "))}</small>${refHtml(d?.url)}</li>`; }).join("")}</ul>`;
