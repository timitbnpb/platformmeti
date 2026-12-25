/* "Inovasi ke depan" di /teknologi (LEMBAR-LENGKAP §8). Data /data/inovasi_depan.json, teks iv_d.*; modul dan data diunduh saat wadahnya
   mendekati layar (saatDekat di arah.js). Peta dampak lawan kesiapan = kisi HTML (label tidak bisa bertumpang tindih; di HP menjadi daftar
   bertingkat menurut kesiapan). Ukuran lingkaran seragam: besaran antarteknologi tidak sebanding.
   INP: saringan mengubah pilihan seketika, isi menyusul lewat nanti(); klik membuka <dialog> asli. Pilihan disimpan di URL (iv_k, iv_a, iv). */
import { t, angka, tanggal } from "/i18n.js";
import { esc, ikon, nanti } from "/inti/umum.js";
import { muatData, pasangBar, pil } from "/analisis.js";
import { L, tautan, sumber, saatBahasa, estPil } from "/info_kerangka.js";
import { exHtml } from "/inti/komponen.js";
import { aksiHtml } from "/inti/aksi_ex.js";
import "/inti/tip_grafik.js";

export const TAHAP = ["uji", "awal_pasar", "pasar"];
export const KELOMPOK = ["permintaan", "penyimpanan", "pembangkit", "jaringan", "digital", "pasar"];
export const ARAH = ["memudahkan_serap", "menurunkan_biaya", "menambah_permintaan", "menghambat"];
const BANTU = ARAH.slice(0, 2), SOROT = [["ev", ["kendaraan-listrik", "pengisian-cerdas-v2g"]], ["baterai", ["baterai-lfp"]], ["ai", ["pusat-data-ai", "ai-operasi-jaringan"]]];
const TH0 = 2026, TH1 = 2040;
let d, dlg, wadah;

const nama = (x) => L(x.nama);
/* nama berakhiran Html = keluarannya sudah di-escape di dalamnya */
const tautanHtml = (u, teks) => tautan(u, teks), sumberDaftarHtml = (a) => sumber(a), teksHtml = (x) => x;
const ambil = (id) => d.baris.find((x) => x.id === id);
/* angka dari data bisa berupa bilangan atau rentang {id,en} */
const nilaiHtml = (v) => (v == null ? esc(t("iv_d.kosong")) : esc(typeof v === "number" ? angka(v, { desimal: Number.isInteger(v) ? 0 : 1 }) : L(v)));
const keadaan = () => { const p = new URLSearchParams(location.search); return { k: KELOMPOK.includes(p.get("iv_k")) ? p.get("iv_k") : "", a: ARAH.includes(p.get("iv_a")) ? p.get("iv_a") : "", iv: p.get("iv") }; };
function simpan(kunci, nilai) {
  const p = new URLSearchParams(location.search);
  if (nilai) p.set(kunci, nilai); else p.delete(kunci);
  history.replaceState(history.state, "", location.pathname + (p.size ? "?" + p : "") + location.hash);
}
const tersaring = () => { const { k, a } = keadaan(); return d.baris.filter((x) => (!k || x.kelompok === k) && (!a || x.pengaruh.some((p) => p.arah === a))); };
const judulSumber = (s) => L({ id: s.judul, en: s.judul_en });
const rentang = (w) => (w.dari == null ? t("iv_d.waktu.belum") : t("iv_d.waktu.rentang", { a: w.dari, b: w.sampai }));
const rujukHtml = (s) => `${tautanHtml(s.url, judulSumber(s))} <span class="jm-bantu">(${esc(s.terbit ? t("iv_d.terbit", { th: s.terbit.length > 4 ? tanggal(s.terbit.length === 7 ? s.terbit + "-01" : s.terbit) : s.terbit }) : t("iv_d.terbit_kosong"))})</span>`;
const daftarRujukHtml = (a) => (a.length ? `<ul>${a.map((s) => `<li>${rujukHtml(s)}</li>`).join("")}</ul>` : `<p>${esc(t("iv_d.kosong"))}</p>`);
const titik = (x) => "iv-k-" + KELOMPOK.indexOf(x.kelompok);
const tombolHtml = (x, teks = nama(x), kelas = "iv-b", tip = "") => `<button type="button" class="${esc(kelas)} ${esc(titik(x))}" data-iv="${esc(x.id)}"${tip ? ` data-tip="${esc(tip)}"` : ""} aria-haspopup="dialog">${esc(teks)}</button>`;
const legendaHtml = () => `<ul class="iv-legenda">${KELOMPOK.map((k, i) => `<li class="iv-k-${Number(i)}">${esc(t("iv_d.kel." + k))}</li>`).join("")}</ul>`;
const efekHtml = (x, p, sebut) => `<li><b>${esc(t("iv_d.arah." + p.arah))}</b>${sebut ? ` (${esc(nama(x))})` : ""}: ${esc(L(p.teks))}${p.angka?.est || p.angka?.tahun > TH0 ? " " + estPil() : ""}<br><span class="jm-bantu">${/hipotesis/i.test(p.teks.id) ? esc(t("iv_d.konteks")) + " " : ""}${rujukHtml(p.sumber)}</span></li>`;
function duaArahHtml(daftar, sebut = false) {
  return [["bantu", true], ["beban", false]].map(([k, membantu]) => {
    const isi = daftar.flatMap((x) => x.pengaruh.filter((p) => BANTU.includes(p.arah) === membantu).map((p) => efekHtml(x, p, sebut)));
    return `<div class="iv-${esc(k)}"><h4>${esc(t("iv_d." + k))}</h4>${isi.length ? `<ul>${isi.join("")}</ul>` : `<p>${esc(t("iv_d.kosong"))}</p>`}</div>`;
  }).join("");
}
/* topik berbeda per seksi: rel navigasi halaman memakai teks itu */
const seksiHtml = (id, ik, topik, judul, sub, isi, csv = false) => exHtml({ id, ikon: ik, topik, judulHtml: esc(judul), subHtml: esc(sub), aksiHtml: aksiHtml({ csv }), isiHtml: isi });

function ringkasHtml() {
  const n = d.baris.length, pasar = d.baris.filter((x) => x.siap.tahap === "pasar").length, awal = d.baris.filter((x) => x.siap.tahap === "awal_pasar").length;
  const minta = d.baris.filter((x) => x.pengaruh.some((p) => p.arah === "menambah_permintaan")).length, besar = d.baris.filter((x) => x.dampak.skor === 5);
  const ubin = [[pasar, t("iv_d.n.pasar", { m: awal })], [minta, t("iv_d.n.minta")], [besar.length, t("iv_d.n.besar", { nama: besar.map(nama).join(", ") })]];
  return seksiHtml("iv-ringkas", "kompas", t("iv_d.topik.ringkas"), t("iv_d.ringkas.judul", { a: pasar, n, b: minta }), t("iv_d.ringkas.sub"),
    `<ul class="iv-ubin">${ubin.map(([v, k]) => `<li><b>${esc(angka(v))}</b><span>${esc(k)}</span></li>`).join("")}</ul>
    <div class="iv-sorot">${SOROT.map(([k, ids]) => { const a = ids.map(ambil); return `<article><h3>${esc(t("iv_d.sorot." + k))}</h3>${duaArahHtml(a, a.length > 1)}<p class="iv-aksi">${a.map((x) => tombolHtml(x, `${t("iv_d.rinci")}: ${nama(x)}`, "jm-tbl")).join("")}</p></article>`; }).join("")}</div>`);
}

const opsiHtml = (nilai, teks, kini) => `<option value="${esc(nilai)}"${nilai === kini ? " selected" : ""}>${esc(teks)}</option>`;
function saringHtml() {
  const { k, a } = keadaan();
  const pilihHtml = (n, daftar, awalan, kini) => `<label>${esc(t("iv_d.saring." + n))} <select data-asli data-saring="${esc(n)}">${opsiHtml("", t("iv_d.saring.semua"), kini)}${daftar.map((v) => opsiHtml(v, t(awalan + v), kini)).join("")}</select></label>`;
  return `<div class="ar-saring iv-saring">${pilihHtml("kelompok", KELOMPOK, "iv_d.kel.", k)}${pilihHtml("arah", ARAH, "iv_d.arah.", a)}</div>`;
}

function petaHtml() {
  const a = tersaring();
  if (!a.length) return `<p class="jm-bantu">${esc(t("iv_d.tak_ada"))}</p>`;
  const selHtml = (tahap, s) => { const isi = a.filter((x) => x.siap.tahap === tahap && x.dampak.skor === s);
    return `<div class="iv-sel${isi.length ? "" : " iv-nol"}"><span class="iv-skor">${esc(t("iv_d.skor", { s }))}</span>${isi.map((x) => tombolHtml(x, nama(x), "iv-b", `${nama(x)}: ${t("iv_d.tip", { s, tahap: t("iv_d.tahap." + tahap) })}`)).join("")}</div>`; };
  return `<div class="iv-peta jm-gx"><div class="iv-kol iv-sumbu" aria-hidden="true"><span></span>${[5, 4, 3, 2, 1].map((s) => `<span>${esc(t("iv_d.skor", { s }))}</span>`).join("")}</div>${TAHAP.map((tahap) => `<div class="iv-kol iv-t-${esc(tahap)}"><h3>${esc(t("iv_d.tahap." + tahap))}</h3>${[5, 4, 3, 2, 1].map((s) => selHtml(tahap, s)).join("")}</div>`).join("")}</div>`;
}

function waktuHtml() {
  const a = tersaring().toSorted((x, y) => (x.terasa.dari ?? TH1) - (y.terasa.dari ?? TH1) || y.dampak.skor - x.dampak.skor);
  if (!a.length) return `<p class="jm-bantu">${esc(t("iv_d.tak_ada"))}</p>`;
  const persen = (th) => ((Math.min(th, TH1) - TH0) / (TH1 - TH0)) * 100;
  const bilahHtml = (x) => (x.terasa.dari == null ? "" : `<i class="${esc(titik(x))}" data-p="${Number(persen(x.terasa.dari))}" data-w="${Number(Math.max(3, persen(x.terasa.sampai) - persen(x.terasa.dari)))}"></i>`);
  return `<div class="iv-waktu"><div class="iv-baris iv-kepala" aria-hidden="true"><span></span><span class="iv-th"><span>${TH0}</span><span>${Number((TH0 + TH1) / 2)}</span><span>${TH1}</span></span><span></span></div>${a.map((x) =>
    `<div class="iv-baris">${tombolHtml(x)}<span class="iv-trek" aria-hidden="true">${bilahHtml(x)}</span><span class="iv-rentang">${esc(rentang(x.terasa))}</span></div>`).join("")}</div>`;
}

/* klaim perusahaan, angka yang sudah terjadi, atau perkiraan */
const tandaHtml = (b, klaim) => (klaim ? pil("iv_d.klaim") : b.tercatat || (b.tahun && b.tahun <= b.terbit) ? pil("iv_d.tercatat", "ok") : estPil());
/* biaya tercatat dan arahnya; batang hanya untuk angka yang satuannya sama (teks sebelum koma) */
function biayaHtml(x) {
  const satu = (o) => (o && typeof o === "object" ? o.id : String(o));
  const a = [...x.biaya.map((b) => ({ ...b, tercatat: true })), ...x.arah];
  if (!a.length) return `<p>${esc(t("iv_d.kosong"))}</p>`;
  const unit = (b) => satu(b.satuan).split(/[,(]/)[0].trim();
  const besar = (b) => (b.nilai == null ? null : typeof b.nilai === "number" ? b.nilai : Number(String(b.nilai.id).split(" ").at(-1).replaceAll(".", "").replace(",", ".")));
  return `<ul class="iv-biaya">${a.map((b) => {
    const sama = a.filter((o) => o.nilai != null && unit(o) === unit(b)), klaim = /klaim/i.test(satu(b.satuan) + satu(b.lembaga ?? ""));
    return `<li><p><b>${esc(b.tahun ?? t("iv_d.tanpa_tahun"))}${b.nilai == null ? "" : ": " + nilaiHtml(b.nilai)}</b>${b.nilai == null ? ":" : ""} ${esc(L(b.satuan))} ${tandaHtml(b, klaim)}</p>${b.nilai != null && sama.length > 1 ? `<span class="iv-trek" aria-hidden="true"><i class="${esc(titik(x))}" data-w="${Number((besar(b) / Math.max(...sama.map(besar))) * 100)}"></i></span>` : ""}<p class="jm-bantu">${b.lembaga ? `${esc(L(b.lembaga))}, ${esc(t("iv_d.terbit", { th: b.terbit }))}. ${esc(L(b.skenario))}. ` : ""}${rujukHtml(b.sumber)}</p></li>`;
  }).join("")}</ul>`;
}

export function rinciHtml(x) {
  const i = x.indonesia, judulHtml = (k) => `<h4>${esc(t("iv_d." + k))}</h4>`, butirHtml = (a) => (a.length ? `<ul>${a.map((s) => `<li>${esc(L(s))}</li>`).join("")}</ul>` : `<p>${esc(t("iv_d.kosong"))}</p>`);
  return `<p><span class="jm-pil">${esc(t("iv_d.kel." + x.kelompok))}</span> <span class="jm-pil">${esc(t("iv_d.tahap." + x.siap.tahap))}</span></p>${judulHtml("apa")}<p>${esc(L(x.apa))}</p>
  ${judulHtml("pengaruh")}${duaArahHtml([x])}
  ${judulHtml("kesiapan")}<p>${esc(L(x.siap.bukti_terpasang) || t("iv_d.kosong"))}</p>${daftarRujukHtml(x.siap.sumber)}
  ${judulHtml("biaya")}${biayaHtml(x)}
  ${judulHtml("kapan")}<p>${esc(rentang(x.terasa))} ${pil("an.hipotesis")}<br>${esc(L(x.terasa.alasan))}</p>
  ${judulHtml("posisi")}<p>${esc(L(i.posisi) || t("iv_d.kosong"))}</p>${i.angka ? `<p><b>${nilaiHtml(i.angka.nilai)}</b> ${esc(L(i.angka.satuan))} (${esc(i.angka.tahun)})<br><span class="jm-bantu">${rujukHtml(i.angka.sumber)}</span></p>` : ""}<p><b>${esc(t("iv_d.pelaku"))}</b>: ${esc(i.pelaku.join(", ") || t("iv_d.kosong"))}</p>${daftarRujukHtml(i.sumber)}
  ${judulHtml("siapkan")}${butirHtml(x.siapkan)}${judulHtml("risiko")}${butirHtml(x.risiko)}
  <h4>${esc(t("iv_d.skor_h", { s: x.dampak.skor }))} ${pil("an.hipotesis")}</h4><p>${esc(t("iv_d.abc", { a: x.dampak.rubrik.A, b: x.dampak.rubrik.B, c: t(x.dampak.rubrik.C ? "iv_d.ya" : "iv_d.tidak") }))}<br>${esc(L(x.dampak.dasar))}</p>
  ${judulHtml("di_situs")}<ul>${x.tautan_situs.map((s) => `<li><a href="${esc(s.u)}">${esc(L(s))}</a></li>`).join("")}</ul>
  <p class="jm-bantu">${esc(t("iv_d.diperiksa", { tgl: tanggal(x.diperiksa) }))}</p>`;
}

function panel(judul, isiHtml) {
  if (!dlg) {
    dlg = document.createElement("dialog");
    dlg.className = "ar-panel iv-panel";
    dlg.setAttribute("aria-labelledby", "ivJudul");
    dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.closest("[data-tutup]")) dlg.close(); });
    dlg.addEventListener("close", () => simpan("iv"));
    document.body.append(dlg);
  }
  dlg.innerHTML = `<div class="ar-isi"><h3 id="ivJudul" tabindex="-1" autofocus>${esc(judul)}</h3>${teksHtml(isiHtml)}<button type="button" class="jm-tbl" data-tutup>${esc(t("iv_d.tutup"))}</button></div>`;
  pasangBar(dlg);
  dlg.showModal();
  dlg.scrollTop = 0;
}
const buka = (id) => { const x = ambil(id); if (!x) return; simpan("iv", id); panel(nama(x), rinciHtml(x)); };
const rubrik = () => panel(t("iv_d.rubrik.judul"), ["apa", "rumus", "a", "b", "c", "catatan"].map((k) => `<p>${esc(t("iv_d.rubrik." + k))}</p>`).join(""));

const csvKepala = () => ["csv.nama", "csv.tahap", "csv.dampak", "saring.kelompok", "saring.arah", "csv.dari", "csv.sampai", "apa", "posisi", "sumber"].map((k) => t("iv_d." + k));
const csvBaris = () => [csvKepala(), ...tersaring().map((x) => [nama(x), t("iv_d.tahap." + x.siap.tahap), x.dampak.skor, t("iv_d.kel." + x.kelompok), [...new Set(x.pengaruh.map((p) => t("iv_d.arah." + p.arah)))].join("; "), x.terasa.dari ?? t("iv_d.waktu.belum"), x.terasa.sampai ?? "", L(x.apa), L(x.indonesia.posisi) || t("iv_d.kosong"), [...new Set([...x.pengaruh.map((p) => p.sumber), ...x.siap.sumber, ...x.indonesia.sumber].map((s) => s.url))].join(" ")])];

function isiSaring() {
  wadah.querySelector("#ivPeta").innerHTML = petaHtml();
  wadah.querySelector("#ivWaktu").innerHTML = waktuHtml();
  pasangBar(wadah);
}
function gambar() {
  const pasar4 = d.baris.filter((x) => x.siap.tahap === "pasar" && x.dampak.skor >= 4).length, dini = d.baris.filter((x) => x.terasa.dari != null && x.terasa.dari < 2030).length, n = d.baris.length;
  const semua = d.sumber.map((s) => ({ sumber: judulSumber(s), url: s.url, tahun: s.tahun, tanggal: d.dibangun_pada }));
  wadah.innerHTML = ringkasHtml() + saringHtml()
    + seksiHtml("iv-peta", "analisis", t("iv_d.topik.peta"), t("iv_d.peta.judul", { n, k: pasar4 }), t("iv_d.peta.sub"), `<p class="iv-aksi"><button type="button" class="jm-tbl" data-rubrik aria-haspopup="dialog">${ikon("info", 16)}<span>${esc(t("iv_d.rubrik.tombol"))}</span></button></p>${legendaHtml()}<div id="ivPeta" aria-live="polite"></div>${sumberDaftarHtml(semua)}`, true)
    + seksiHtml("iv-waktu", "linimasa", t("iv_d.topik.waktu"), t("iv_d.waktu.judul", { k: dini, n }), t("iv_d.waktu.sub"), `<p>${pil("an.hipotesis")}</p>${legendaHtml()}<div id="ivWaktu" aria-live="polite"></div>`, true);
  isiSaring();
  for (const ex of wadah.querySelectorAll("#iv-peta, #iv-waktu")) ex.addEventListener("jm:csv", (e) => { e.detail.baris = csvBaris(); });
}

export async function pasang(w) {
  wadah = w;
  for (const href of ["/info.css", "/arah.css", "/inovasi_depan.css"]) if (!document.querySelector(`link[href="${href}"]`)) document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href }));
  d = await muatData("inovasi_depan.json");
  w.classList.add("jm-gab");
  w.addEventListener("click", (e) => { const b = e.target.closest("[data-iv]"); if (b) buka(b.dataset.iv); else if (e.target.closest("[data-rubrik]")) rubrik(); });
  w.addEventListener("change", (e) => {
    const n = e.target.dataset.saring;
    if (!n) return;
    simpan(n === "kelompok" ? "iv_k" : "iv_a", e.target.value);
    nanti(isiSaring);
  });
  gambar();
  saatBahasa(gambar);
  const { iv } = keadaan();
  if (iv) buka(iv);
}
