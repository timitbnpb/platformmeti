/* /panduan-proyek: tahap, cara membuat, studi kelayakan, FEPCOM dan tim, konsorsium, dan istilah proyek energi terbarukan.
   Energi terpilih (?energi=) berlaku untuk semua tab. Data /data/panduan_proyek/ dipecah scripts/pipa/panduan_proyek.mjs:
   hanya ringkas + energi terpilih diunduh di awal; tiap tab mengunduh berkasnya saat dibuka. */
import { t, angka, tanggal, bahasa, bahasaData } from "/i18n.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { tabHalaman } from "/inti/tab_halaman.js";
import { esc, ikon, nanti, galatHtml } from "/inti/umum.js";
import { estPil, hipPil } from "/inti/bukti.js";
import { muatCentang, simpanCentang, hitungCentang } from "/inti/centang.js";
import { cariHtml } from "/inti/komponen.js";
import { hitungPanduan } from "/inti/panduan_taut.js";
import { L, ada, nf, rujukHtml, buktiPilHtml, bolaHtml } from "/kajian_program_alat.js";

const $ = (id) => document.getElementById(id);
const simpan = new Map();
const muat = (nama) => {
  if (!simpan.has(nama)) simpan.set(nama, fetch(`/data/panduan_proyek/${nama}.json`, { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(nama)))).catch((e) => { simpan.delete(nama); throw e; }));
  return simpan.get(nama);
};
let R = null, energi = "surya", skala = 0, cara = "", tab = null;
const PERAN = ["beban_dasar", "ikut_beban", "puncak", "cadangan", "pulau_kecil", "panas_industri", "atap"];
const NILAI = { cocok: 4, bersyarat: 2, kurang: 0 };
const ATUR = { bergantung_cuaca: "berubah", terjadwal_alam: "jadwal", bisa_diatur: "atur", bisa_diatur_terbatas: "terbatas", bisa_diatur_bila_ada_waduk: "waduk", beban_yang_bisa_diatur: "beban" };

const SATUAN = { persen: "persen", tahun: "tahun", "persen kapasitas per menit": "naik", "jam operasi tumpukan sel": "jam" };

/* ---------- potongan bersama ---------- */
const rentangTeks = (a, b) => (a === b ? nf(a) : t("pp.rentang", { a: nf(a), b: nf(b) }));
const lamaHtml = (x, S) => `${esc(rentangTeks(x.min, x.max))} ${esc(x.satuan)} ${tandaHtml(x.bukti)} ${rujukHtml(x.sumber, S)}`;
const belumHtml = (alasan) => `<span class="jm-bantu">${esc(t("pp.belum"))}${alasan ? ": " + esc(alasan) : ""}</span>`;
const sisipHtml = (h) => h; // isi sudah berupa HTML aman rakitan pemanggil
const daftarHtml = (a, butirnyaHtml = (x) => esc(L(x))) => (a?.length ? `<ul>${a.map((x) => `<li>${butirnyaHtml(x)}</li>`).join("")}</ul>` : belumHtml());
const butirHtml = (label, isiHtml) => `<dt>${esc(label)}</dt><dd>${sisipHtml(isiHtml)}</dd>`;
const lipatHtml = (judulHtml, isiHtml, id = "") => `<details class="pp-butir"${id ? ` id="${esc(id)}"` : ""}><summary>${sisipHtml(judulHtml)}</summary>${sisipHtml(isiHtml)}</details>`;
const pilHtml = (teks, jenis = "info") => `<span class="jm-pil jm-pil-${esc(jenis)}">${esc(teks)}</span>`;
const tandaHtml = (k) => (k === "EST" ? estPil() : k === "hipotesis" ? hipPil() : k === "analisis" ? pilHtml(t("pp.analisis"), "warn") : k === "sumber" || !k ? "" : buktiPilHtml(k === "aturan" ? "resmi" : k));
const tautSumberHtml = (a) => (a || []).filter((s) => /^https:\/\//.test(s.url || "")).map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.judul)}</a>`).join("; ");
/* butir bersumber: {id, en, tanda|status|bukti, sumber: [kunci] atau [{judul,url}]} */
const rujukanHtml = (ids, S) => { const a = [].concat(ids || []); return typeof a[0] === "object" ? (a.length ? `<small class="jm-bantu">${tautSumberHtml(a)}</small>` : "") : rujukHtml(a, S); };
const nyatakanHtml = (x, S) => (!x ? belumHtml() : x.nilai === null ? belumHtml(L(x.alasan)) : `${esc(L(x))} ${tandaHtml(x.tanda || x.status || x.bukti)} ${rujukanHtml(x.sumber, S)}`);
const diperiksaHtml = (D) => `<p class="jm-bantu">${esc(t("pp.diperiksa", { tgl: tanggal(D.diperiksa) }))}</p>`;
function angkaKarakterHtml(x, label, S) {
  const tip = x && ada(x.tipikal), rentang = x && ada(x.min) && ada(x.max);
  const sat = x ? t("pp.sat." + SATUAN[x.satuan]) : "";
  const asalHtml = () => `${tandaHtml(x.bukti)} ${rujukHtml(x.sumber, S)}`;
  const isiHtml = () => (tip ? `<div class="pp-besar">${esc(nf(x.tipikal))} <small>${esc(sat)}</small></div><p>${rentang && x.min !== x.max ? esc(t("pp.kisaran", { a: nf(x.min), b: nf(x.max) })) + " " : ""}${asalHtml()}</p>`
    : rentang ? `<div class="pp-besar">${esc(rentangTeks(x.min, x.max))} <small>${esc(sat)}</small></div><p>${asalHtml()}</p><p class="jm-bantu">${esc(L(x.cakupan))}</p>`
      : belumHtml(x && L(x.cakupan)));
  return `<div class="pp-butir"><div class="jm-bantu">${esc(label)}</div>${isiHtml()}</div>`;
}
const cekHtml = (grup, set, kunci, teks) => `<label class="pp-cek"><input type="checkbox" data-cek="${esc(grup)}" value="${esc(kunci)}"${set.has(kunci) ? " checked" : ""}><span>${esc(teks)}</span></label>`;
const hitungCekTeks = (grup) => { const semua = [...document.querySelectorAll(`[data-cek="${grup}"]`)]; const h = hitungCentang(muatCentang(grup), semua.map((x) => x.value)); return t("pp.cek_hitung", { n: angka(h.n), m: angka(h.total) }); };
const cekRingkasHtml = (grup) => `<p class="jm-bantu" role="status" data-hitung="${esc(grup)}"></p>`;
const tulisHitung = () => { for (const el of document.querySelectorAll("[data-hitung]")) el.textContent = hitungCekTeks(el.dataset.hitung); };

/* ---------- hitung dan unduh ---------- */
const unduhHtml = () => `<p><button type="button" class="jm-tbl" data-unduh-rencana>${ikon("csv", 16)}<span>${esc(t("pp.csv.unduh", { nama: L(R.energi[energi].nama) }))}</span></button></p>`;
async function unduhRencana() {
  const [studi, konsorsium, D, { barisRencana }, { keCsv }, { unduhBlob }] = await Promise.all([muat("studi"), muat("konsorsium"), muat("energi/" + energi), import("/inti/panduan_rencana.js"), import("/inti/tabel_data.js"), import("/inti/aksi_ex.js")]);
  const rows = barisRencana({ studi, konsorsium, energi: D, skala, centang: { studi: muatCentang("pp-studi"), kons: muatCentang("pp-kons") }, L, t });
  unduhBlob(new Blob([keCsv(rows, bahasa())], { type: "text/csv;charset=utf-8" }), `meti-rencana-kerja-${energi}.csv`);
}
/* tombol hitung: nama alat dari kamus /hitung (_umum.json), berkas proyek dari indeksnya */
let namaHitung = null;
async function taruhHitung(e) {
  const x = hitungPanduan(e), ambil = (u) => fetch(u, { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  namaHitung ??= Promise.all([ambil("/data/hitung/_umum.json"), ambil("/data/berkas_proyek/indeks.json")]);
  const [umum, berkas] = await namaHitung, el = $("ppHitung");
  if (!el || e !== energi) return;
  if (!x.alat.length && !x.berkas.length) { el.innerHTML = `<p class="jm-bantu">${esc(t("pp.hitung_kosong"))}</p>`; return; }
  const nama = umum?.[bahasaData()] ?? umum?.id ?? {};
  const taut = (href, ik, teks) => `<a class="jm-tbl" href="${esc(href)}">${ikon(ik, 16)}<span>${esc(teks)}</span></a>`;
  el.innerHTML = x.alat.map((id) => taut("/hitung#" + id, "kalkulator", nama[["alat", id, "nama"].join(".")] ?? id)).join("")
    + x.berkas.map((id) => { const b = berkas?.baris.find((y) => y.id === id); return b ? taut("/berkas-proyek#" + id, "daftar2", t("pp.berkas", { nama: L(b.nama) })) : ""; }).join("");
}

/* ---------- kartu karakter dan perbandingan ---------- */
function kartu(D) {
  const e = R.energi[energi], k = e.karakter, cocok = e.cocok.filter((c) => c.tingkat === "cocok").map((c) => t("pp.peran." + c.peran).toLowerCase());
  const syarat = e.cocok.filter((c) => c.tingkat === "bersyarat").map((c) => t("pp.peran." + c.peran).toLowerCase());
  const jawab = t(cocok.length ? "pp.jawab" : "pp.jawab_syarat", { nama: L(e.nama), atur: t("pp.atur." + ATUR[k.bisa_diatur]).toLowerCase(), peran: (cocok.length ? cocok : syarat).join(", ") });
  const angkaUtama = [["faktor_kapasitas", "pp.fk"], ["umur", "pp.umur"], ["waktu_bangun", "pp.bangun"], ["naik_turun", "pp.naik"]];
  const bandingHtml = () => `<div class="jm-gulir" tabindex="0" role="region" aria-label="${esc(t("pp.banding"))}"><table class="jm-tabel pp-matriks"><thead><tr><th scope="col">${esc(t("pp.energi"))}</th><th scope="col">${esc(t("pp.karakter"))}</th>${PERAN.map((p) => `<th scope="col">${esc(t("pp.peran." + p))}</th>`).join("")}<th scope="col">${esc(t("pp.fk"))}</th></tr></thead><tbody>${Object.values(R.energi).map((x) => { const fk = x.karakter.faktor_kapasitas; return `<tr><th scope="row">${esc(L(x.nama))}</th><td data-label="${esc(t("pp.karakter"))}">${esc(t("pp.atur." + ATUR[x.karakter.bisa_diatur]))}</td>${PERAN.map((p) => { const c = x.cocok.find((y) => y.peran === p); return `<td data-label="${esc(t("pp.peran." + p))}">${c ? bolaHtml(NILAI[c.tingkat], t("pp.tingkat." + c.tingkat)) : "-"}</td>`; }).join("")}<td data-label="${esc(t("pp.fk"))}">${fk && ada(fk.tipikal) ? `${esc(nf(fk.tipikal))}%<svg class="pp-fk" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true"><rect class="pp-b-dasar" width="100" height="8"/><rect class="pp-b-min" width="${Number(fk.tipikal)}" height="8"/></svg>` : belumHtml()}</td></tr>`; }).join("")}</tbody></table></div><p class="jm-bantu">${esc(t("pp.banding_ket"))}</p>`;
  const cakupanHtml = () => angkaUtama.filter(([x]) => k[x] && ada(k[x].tipikal)).map(([x, label]) => butirHtml(t(label), esc(L(k[x].cakupan)))).join("");
  /* di ponsel angka dilipat supaya enam tab tampak di layar pertama */
  const ringkasHtml = (isiHtml) => (matchMedia("(max-width: 700px)").matches ? `<details><summary>${esc(t("pp.angka_utama"))}</summary>${sisipHtml(isiHtml)}</details>` : sisipHtml(isiHtml));
  $("ppKartu").innerHTML = `<h2>${esc(L(e.nama))} ${pilHtml(t("pp.atur." + ATUR[k.bisa_diatur]), "ok")}</h2><p class="pp-jawab">${esc(jawab)}</p><div class="jm-aksi" id="ppHitung"></div>
    ${ringkasHtml(`<div class="pp-kisi pp-angka">${angkaUtama.map(([x, label]) => angkaKarakterHtml(k[x], t(label), R.sumber)).join("")}</div>`)}
    ${lipatHtml(esc(t("pp.rinci")), `<p>${esc(L(k.tanda))}</p><dl>${cakupanHtml()}${["pola_harian", "pola_musim", "bantu_jaringan", "ukuran_umum", "lokasi"].map((x) => butirHtml(t("pp.k." + x), esc(L(k[x])))).join("")}</dl><h3>${esc(t("pp.cocok"))}</h3><ul>${D.cocok.map((c) => `<li><b>${esc(t("pp.peran." + c.peran))}</b> ${pilHtml(t("pp.tingkat." + c.tingkat), c.tingkat === "cocok" ? "ok" : c.tingkat === "kurang" ? "mati" : "warn")} ${esc(L(c.alasan))} ${esc(L(c.batas))} ${tandaHtml(c.bukti)} ${rujukHtml(c.sumber, D.sumber)}</li>`).join("")}</ul>`)}
    <details><summary>${esc(t("pp.banding"))}</summary>${bandingHtml()}</details>${diperiksaHtml(R)}`;
  taruhHitung(energi);
}

/* ---------- tab 1: tahap dan waktu ---------- */
const bulanTeks = (a) => (a[0] === a[1] ? t("pp.bulan1", { a: angka(a[0]) }) : t("pp.bulan", { a: angka(a[0]), b: angka(a[1]) }));
/* tahap tanpa lama (COD) adalah tonggak: tulis bulannya, bukan "lama 0 bulan" */
const tonggak = (x) => x.lama_bulan[1] === 0;
const tonggakTeks = (x) => t("pp.tonggak", { r: rentangTeks(x.akhir_bulan.min, x.akhir_bulan.maks) });
function ganttHtml(s, S) {
  const maks = Math.max(1, ...s.tahap.map((x) => x.akhir_bulan.maks)), px = (v) => Number(((v / maks) * 100).toFixed(2));
  return `<p><b>${esc(t("pp.total", { r: bulanTeks(s.total_sampai_cod_bulan) }))}</b> ${hipPil()}</p><ol class="pp-gantt">${s.tahap.map((x) => `<li><div><b>${esc(L(x.nama))}</b><br><small class="jm-bantu">${tonggak(x) ? esc(tonggakTeks(x)) : `${esc(t("pp.lama"))} ${esc(bulanTeks(x.lama_bulan))}, ${esc(t("pp.selesai", { r: bulanTeks([x.akhir_bulan.min, x.akhir_bulan.maks]) }))}`}</small> ${x.dasar_lama === "turunan" ? estPil() : ""}${x.sejajar?.length ? ` <small class="jm-bantu">${esc(t("pp.sejajar"))}</small>` : ""}${x.id === "izin" && s.tahap.some((y) => y.id === "lingkungan" && x.mulai_bulan < y.akhir_bulan.min) ? `<br><small class="jm-bantu">${esc(t("pp.izin_lingkungan"))} ${pilHtml(t("pp.analisis"), "warn")}</small>` : ""}${(x.batas_aturan || []).map((b) => `<br><small class="jm-bantu">${esc(L(b.teks))} (${esc(b.pasal || "")}) ${rujukHtml(b.sumber, S)}</small>`).join("")}</div><svg viewBox="0 0 100 14" preserveAspectRatio="none" aria-hidden="true"><rect class="pp-b-dasar" width="100" height="14"/><rect class="pp-b-min" x="${Number(px(x.mulai_bulan))}" width="${Number(Math.max(px(x.akhir_bulan.min - x.mulai_bulan), 0.8).toFixed(2))}" height="14"/><rect class="pp-b-maks" x="${Number(px(x.akhir_bulan.min))}" width="${Number(px(x.akhir_bulan.maks - x.akhir_bulan.min))}" height="14"/></svg></li>`).join("")}</ol><p class="jm-bantu">${esc(t("pp.gantt_ket", { n: angka(maks) }))}</p>`;
}
const porsiTahapHtml = (b, S) => `${esc(b.peralatan !== undefined ? t("pp.porsi_alat", { a: angka(b.peralatan), b: angka(b.pemasangan) }) : rentangTeks(b.min, b.max) + " " + b.satuan)} ${tandaHtml(b.bukti)} ${rujukHtml(b.sumber, S)}<br><small class="jm-bantu">${esc(L(b.cakupan))}</small>`;
async function tabTahap(el) {
  const D = await muat("energi/" + energi);
  skala = Math.min(skala, D.skala.length - 1);
  const s = D.skala[skala], sesudah = s.sesudah_cod;
  const tahapHtml = (x, i) => {
    const w = s.tahap.filter((y) => y.tahap_karakter.includes(x.id));
    const lama = x.lama && ada(x.lama.tipikal ?? x.lama.min) ? lamaHtml(x.lama, D.sumber) : w.length ? w.map((y) => `${esc(L(y.nama))}: ${esc(tonggak(y) ? tonggakTeks(y) : bulanTeks(y.lama_bulan))} ${y.dasar_lama === "turunan" ? estPil() : hipPil()}`).join("<br>") : belumHtml(t("pp.lama_alasan"));
    const uang = w.map((y) => y.uang_keluar).filter((u) => u?.tingkat);
    return lipatHtml(`${esc(angka(i + 1))}. ${esc(L(x.nama))}`, `<dl>${butirHtml(t("pp.kerja"), esc(L(x.kerja)))}${butirHtml(t("pp.dokumen"), esc(L(x.hasil)))}${butirHtml(t("pp.putus"), esc(L(x.putus)))}${butirHtml(t("pp.lama"), lama)}${butirHtml(t("pp.uang"), uang.length ? `${[...new Set(uang.map((u) => u.tingkat))].map((u) => pilHtml(t("pp.uang." + u))).join(" ")} ${pilHtml(t("pp.analisis"), "warn")}` : belumHtml(t("pp.uang_alasan")))}${x.biaya_porsi ? butirHtml(t("pp.porsi"), porsiTahapHtml(x.biaya_porsi, D.sumber)) : ""}${butirHtml(t("pp.risiko"), daftarHtml(x.risiko))}${butirHtml(t("pp.siapa"), daftarHtml(x.pihak))}${x.izin?.length ? butirHtml(t("pp.aturan"), x.izin.map((r) => `<a href="/regulasi?id=${encodeURIComponent(r)}">${esc(D.aturan[r])}</a>`).join("<br>")) : ""}</dl>`);
  };
  el.innerHTML = `<h2>${esc(t("pp.j.gantt"))}</h2><div class="pp-pilih" role="group" aria-label="${esc(t("pp.ukuran"))}">${D.skala.map((x, i) => `<button type="button" class="jm-tbl" data-skala="${Number(i)}" aria-pressed="${i === skala ? "true" : "false"}">${esc(L(x.nama))}</button>`).join("")}</div>${ganttHtml(s, D.sumber)}
    <h2>${esc(t("pp.j.urutan"))}</h2>${D.tahap.map((x, i) => tahapHtml(x, i)).join("")}
    ${sesudah ? `<div class="pp-butir"><h3>${esc(L(sesudah.nama))}</h3><p>${sesudah.lama && ada(sesudah.lama.min) ? lamaHtml(sesudah.lama, D.sumber) : belumHtml()}</p><p>${esc(L(sesudah.catatan))}</p><p class="jm-bantu">${esc(L(sesudah.uang_keluar?.isi))}</p></div>` : ""}
    <h2>${esc(t("pp.j.risiko"))}</h2><div class="pp-kisi">${D.risiko.map((r) => `<div class="pp-butir"><h3>${esc(L(r.risiko))}</h3><p>${esc(L(r.akibat))}</p><p><b>${esc(t("pp.kurangi"))}</b> ${esc(L(r.cara_mengurangi))}</p>${r.contoh ? `<p class="jm-bantu">${esc(L(r.contoh.teks))} ${rujukHtml(r.contoh.sumber, D.sumber)}</p>` : ""}</div>`).join("")}</div>${diperiksaHtml(D)}`;
}

/* ---------- tab 2: cara membuat dan izin ---------- */
async function tabCara(el) {
  const pilihan = R.energi[energi].cara;
  if (!pilihan.length) { el.innerHTML = `<p>${belumHtml(t("pp.cara_kosong"))}</p>`; return; }
  if (!pilihan.some((x) => x.id === cara)) cara = pilihan[0].id;
  const D = await muat("cara/" + cara);
  const legalHtml = (l) => `<li><b>${esc(L(l.izin))}</b><br>${esc(L(l.berlaku_untuk))}<br><small class="jm-bantu">${esc(L(l.lembaga))}. ${l.id_regulasi ? `<a href="/regulasi?id=${encodeURIComponent(l.id_regulasi)}">${esc(L(l.dasar))}</a>` : esc(L(l.dasar))} ${tandaHtml(l.tanda || l.status)}</small><br><small class="jm-bantu">${esc(t("pp.lama"))}: ${l.lama ? esc(L(l.lama)) : belumHtml()} ${esc(t("pp.biaya"))}: ${l.biaya ? esc(L(l.biaya)) : belumHtml(L(l.biaya_alasan))}</small> <small class="jm-bantu">${tautSumberHtml(l.sumber)}</small></li>`;
  const butuh = D.kebutuhan;
  el.innerHTML = `<div class="pp-pilih" role="group" aria-label="${esc(t("pp.pilih_cara"))}">${pilihan.map((x) => `<button type="button" class="jm-tbl" data-cara="${esc(x.id)}" aria-pressed="${x.id === cara ? "true" : "false"}">${esc(L(x.nama))}</button>`).join("")}</div>
    <h2>${esc(L(D.nama))}</h2><p>${pilHtml(t("pp.golongan." + D.jalur_izin.golongan))} ${tandaHtml(D.jalur_izin.tanda)} ${esc(L(D.jalur_izin.penjelasan))}</p>
    <dl class="pp-butir">${butirHtml(t("pp.ukuran"), nyatakanHtml(D.ukuran))}${butirHtml(t("pp.masukan"), daftarHtml(D.masukan, (x) => nyatakanHtml(x)))}${butirHtml(t("pp.alat"), daftarHtml(D.alat) + tandaHtml(D.tanda_alat))}${["lahan", "air", "orang", "uang"].map((x) => butirHtml(t("pp.butuh." + x), nyatakanHtml(butuh[x]))).join("")}${butirHtml(t("pp.keluaran"), nyatakanHtml(D.keluaran))}${butirHtml(t("pp.limbah"), nyatakanHtml(D.sisa_dan_limbah))}</dl>
    <h2>${esc(t("pp.j.langkah"))}</h2><ol>${D.langkah.map((l) => `<li><b>${esc(L(l.kerja))}</b><br><span class="jm-bantu">${esc(L(l.hasil))}</span></li>`).join("")}</ol>
    <h2>${esc(t("pp.j.legal"))}</h2>${D.legal.length ? `<ul>${D.legal.map((l) => legalHtml(l)).join("")}</ul>` : `<p>${belumHtml(L(D.jalur_izin.penjelasan))}</p>`}
    <h2>${esc(t("pp.j.selamat"))}</h2>${daftarHtml(D.keselamatan, (x) => nyatakanHtml(x))}${diperiksaHtml(D)}`;
}

/* ---------- tab 3: studi kelayakan ---------- */
async function tabStudi(el) {
  const D = await muat("studi"), set = muatCentang("pp-studi");
  const komponenHtml = (k) => lipatHtml(esc(L(k.nama)), `<p>${esc(L(k.pertanyaan))}</p><dl>${butirHtml(t("pp.data"), daftarHtml(k.data))}${butirHtml(t("pp.dokumen"), daftarHtml(k.dokumen))}${butirHtml(t("pp.siapa"), daftarHtml(k.pelaksana))}${butirHtml(t("pp.tolok"), k.tolok_ukur?.length ? daftarHtml(k.tolok_ukur, (x) => `${esc(L(x.teks))} ${tandaHtml(x.bukti)} ${rujukHtml(x.sumber, D.sumber)}`) : belumHtml(L(k.tolok_ukur_alasan)))}${k.khas?.[energi] ? butirHtml(t("pp.khas", { nama: L(R.energi[energi].nama) }), nyatakanHtml(k.khas[energi], D.sumber)) : ""}${butirHtml(t("pp.salah"), daftarHtml(k.kesalahan_umum?.butir) + tandaHtml(k.kesalahan_umum?.bukti))}</dl>
    <h3>${esc(t("pp.periksa"))}</h3>${k.daftar_periksa.map((x) => cekHtml("pp-studi", set, x.id, L(x))).join("")}`);
  el.innerHTML = `<h2>${esc(t("pp.j.beda"))}</h2><p>${esc(L(D.beda.catatan))}</p><div class="pp-kisi">${D.beda.butir.map((b) => `<div class="pp-butir"><h3>${esc(L(b.nama))}</h3><p>${esc(L(b.tujuan))}</p><p class="jm-bantu">${esc(L(b.ketelitian))}</p><p>${esc(L(b.hasil))} ${rujukHtml(b.sumber, D.sumber)}</p></div>`).join("")}</div>
    <h2>${esc(t("pp.j.komponen", { n: angka(D.komponen.length) }))}</h2>${unduhHtml()}${cekRingkasHtml("pp-studi")}${D.komponen.map((k) => komponenHtml(k)).join("")}${diperiksaHtml(D)}`;
  tulisHitung();
}

/* ---------- tab 4: FEPCOM dan tim ---------- */
async function tabTim(el) {
  const [F, T] = await Promise.all([muat("fepcom"), muat("tim")]);
  const e = F.energi[energi], huruf = Object.keys(F.huruf), D = await muat("energi/" + energi);
  const namaTahap = (id) => L(D.tahap.find((x) => x.id === id)?.nama) || id;
  const matriksHtml = () => `<div class="jm-gulir" tabindex="0" role="region" aria-label="${esc(t("pp.j.matriks"))}"><table class="jm-tabel pp-matriks"><thead><tr><th scope="col">${esc(t("pp.tahap"))}</th>${huruf.map((h) => `<th scope="col"><abbr title="${esc(L(F.huruf[h].nama))}">${esc(h)}</abbr></th>`).join("")}</tr></thead><tbody>${e.urutan.map((u) => `<tr><th scope="row">${esc(namaTahap(u.tahap))}</th>${huruf.map((h) => `<td data-label="${esc(L(F.huruf[h].nama))}">${u.fepcom.includes(h) ? `<span class="pp-titik" role="img" aria-label="${esc(t("pp.ya"))}"></span>` : "-"}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  const hurufHtml = (h) => { const x = F.huruf[h], y = e.huruf[h]; return `<div class="pp-butir"><h3>${esc(h)}: ${esc(L(x.nama))}</h3><p>${esc(L(x.isi))}</p><p><b>${esc(L(R.energi[energi].nama))}:</b> ${esc(L(y.isi))}</p><p class="jm-bantu">${esc(t("pp.dokumen"))}: ${esc(L(x.hasil))}<br>${esc(t("pp.siapa"))}: ${esc(L(x.pihak))}</p><p class="jm-bantu">${esc(t("pp.contoh"))}: ${y.contoh?.length ? y.contoh.map((c) => `<a href="/o/${encodeURIComponent(c.id)}">${esc(c.nama)}</a>`).join(", ") : esc(L(y.contoh_alasan))}</p></div>`; };
  const porsi = e.porsi_biaya, nilai = porsi.nilai;
  const angkaPorsiHtml = () => (nilai.peralatan_pct === undefined
    ? esc(t("pp.porsi_modul", { a: angka(nilai.modul_dan_inverter_pct_EST), b: angka(nilai.balance_of_system_dan_lain_pct) })) + " " + estPil()
    : `${esc(t("pp.porsi_alat", { a: angka(nilai.peralatan_pct), b: angka(nilai.pemasangan_pct) }))}<br>${esc(t("pp.porsi_rentang", { a: rentangTeks(...nilai.rentang_peralatan_pct), b: rentangTeks(...nilai.rentang_pemasangan_pct) }))}`);
  const porsiHtml = () => (nilai ? `<p><b>${angkaPorsiHtml()}</b></p><p>${esc(L(porsi.catatan))} (${esc(porsi.tahun)}) ${rujukHtml(porsi.sumber, F.sumber)}</p>` : `<p>${belumHtml(L(porsi.alasan))}</p>`);
  const pj = F.pjbl;
  const tenaga = T.tenaga[energi];
  const tenagaHtml = () => {
    if (!tenaga?.perencanaan) return `<p>${belumHtml(L(tenaga?.alasan))}</p>`;
    const tabelHtml = (b, judul) => `<div class="jm-gulir" tabindex="0" role="region" aria-label="${esc(judul)}"><table class="jm-tabel"><caption>${esc(judul)}</caption><thead><tr><th scope="col">${esc(t("pp.peran_kerja"))}</th>${b.kolom.map((k) => `<th scope="col">${esc(L(k))}</th>`).join("")}<th scope="col">${esc(t("pp.jumlah"))}</th></tr></thead><tbody>${b.baris.map((r) => `<tr><th scope="row">${esc(L(r.peran))}</th>${r.orang_hari.map((v, i) => `<td class="jm-num" data-label="${esc(L(b.kolom[i]))}">${esc(angka(v))}</td>`).join("")}<td class="jm-num" data-label="${esc(t("pp.jumlah"))}">${esc(angka(r.total))}</td></tr>`).join("")}</tbody></table></div>`;
    return `<p>${esc(t("pp.tenaga_ket", { u: tenaga.ukuran }))} ${rujukHtml(tenaga.sumber, T.sumber)}</p>${tabelHtml(tenaga.perencanaan, t("pp.rencana"))}${tabelHtml(tenaga.pemasangan, t("pp.pasang"))}`;
  };
  const bidangHtml = (b) => lipatHtml(`${esc(L(b.nama))} ${pilHtml(t("pp.bobot." + b.bobot[energi]), b.bobot[energi] === 3 ? "ok" : b.bobot[energi] === 2 ? "info" : "mati")}`, `<p>${esc(L(b.peran))}</p><dl>${butirHtml(t("pp.jabatan"), daftarHtml(b.jabatan))}${butirHtml(t("pp.hasil"), esc(L(b.hasil)))}${butirHtml(t("pp.jurusan"), esc(L(b.jurusan)))}${butirHtml(t("pp.tahap_hadir"), esc((b.tahap[energi] || []).map((x) => namaTahap(x)).join(", ")))}${butirHtml(t("pp.sertifikat"), (b.sertifikat_id.length ? `<p>${b.sertifikat_id.map((s) => `<a href="/sertifikasi#s-${encodeURIComponent(s)}">${esc(L(T.sertifikat[s]))}</a>`).join(", ")}</p>` : "") + daftarHtml(b.sertifikat_lain, (x) => `${esc(L(x.isi))} ${rujukHtml(x.sumber, T.sumber)}`))}</dl>`);
  el.innerHTML = `<h2>${esc(t("pp.j.matriks"))}</h2>${matriksHtml()}<div class="pp-kisi">${huruf.map((h) => hurufHtml(h)).join("")}</div>
    <div class="pp-butir"><h3>${esc(t("pp.risiko"))}</h3><p>${esc(L(e.risiko_utama.isi))} ${tandaHtml(e.risiko_utama.status)}</p><p><b>${esc(t("pp.j.selamat"))}:</b> ${esc(L(e.keselamatan.isi))} ${tandaHtml(e.keselamatan.status)}</p><h3>${esc(t("pp.porsi"))}</h3>${porsiHtml()}</div>
    <h2>${esc(t("pp.j.kontrak"))}</h2>${F.kontrak.map((k) => lipatHtml(`${esc(k.nama)}${e.bentuk_kontrak.includes(k.id) ? " " + pilHtml(t("pp.lazim"), "ok") : ""}`, `<p>${esc(L(k.arti))} ${rujukHtml(k.sumber, F.sumber)}</p>`)).join("")}
    <div class="pp-butir"><h3>${esc(t("pp.pjbl"))}</h3><p>${esc(L(pj.berlaku_untuk))} ${rujukHtml(pj.sumber, F.sumber)}</p><dl>${butirHtml(t("pp.risiko_pln", { p: pj.risiko_pln.pasal }), daftarHtml(pj.risiko_pln.isi))}${butirHtml(t("pp.risiko_dev", { p: pj.risiko_pengembang.pasal }), daftarHtml(pj.risiko_pengembang.isi))}${butirHtml(t("pp.jaminan"), daftarHtml(pj.jaminan, (x) => `<b>${esc(L(x.nama))}</b>: ${esc(L(x.isi))} (${esc(t("pp.pasal", { p: x.pasal }))})`))}${butirHtml(t("pp.jangka"), esc(L(pj.jangka.isi)))}${butirHtml(t("pp.bayar"), esc(L(pj.pembayaran.isi)))}${butirHtml(t("pp.jaminan_epc"), `${esc(L(F.jaminan_epc.isi))} ${tandaHtml(F.jaminan_epc.status)}<br>${F.jaminan_epc.persen ? esc(F.jaminan_epc.persen) : belumHtml(L(F.jaminan_epc.alasan))}`)}</dl></div>
    <h2>${esc(t("pp.j.tim", { n: angka(T.bidang.length) }))}</h2><p class="jm-bantu">${esc(t("pp.bobot_ket"))} <a href="/kerja">${esc(t("ps.h.kerja"))}</a>, <a href="/sertifikasi">${esc(t("ps.h.sertifikasi"))}</a></p>${[...T.bidang].sort((a, b) => b.bobot[energi] - a.bobot[energi]).map((b) => bidangHtml(b)).join("")}
    <h2>${esc(t("pp.j.tenaga"))}</h2>${tenagaHtml()}${diperiksaHtml(F)}`;
}

/* ---------- tab 5: konsorsium ---------- */
async function tabKonsorsium(el) {
  const D = await muat("konsorsium"), S = D.sumber, set = muatCentang("pp-kons"), ps = D.psel;
  const pihakHtml = (a) => `<ul>${a.map((x) => `<li><b>${esc(x.pihak)}</b>: ${esc(L(x.pegang))}</li>`).join("")}</ul>`;
  const proyekHtml = (id) => (id ? `<a href="/p/${encodeURIComponent(id)}">${esc(t("pp.lihat_proyek"))}</a>` : "");
  const psHtml = (x) => `<div class="pp-butir"><h3>${esc(x.kota)}</h3><p>${esc(x.perusahaan || "")}</p>${pihakHtml(x.siapa)}<p>${esc(L(x.sampai))} ${rujukHtml(x.sumber, S)}</p>${proyekHtml(x.proyek_id)}</div>`;
  el.innerHTML = `<h2>${esc(t("pp.j.proses", { n: angka(D.proses.length) }))}</h2>${D.proses.map((p, i) => lipatHtml(`${esc(angka(i + 1))}. ${esc(L(p.nama))}`, `<p>${esc(L(p.kerja))} ${tandaHtml(p.status)} ${rujukHtml(p.sumber, S)}</p><dl>${butirHtml(t("pp.dokumen"), daftarHtml(p.dokumen))}${butirHtml(t("pp.lama"), p.lama?.nilai ? esc(L(p.lama.nilai)) : belumHtml(L(p.lama?.alasan)))}${butirHtml(t("pp.risiko"), esc(L(p.risiko)))}</dl>`)).join("")}
    <h2>${esc(t("pp.j.bentuk"))}</h2><div class="pp-kisi">${D.bentuk.map((b) => `<div class="pp-butir"><h3>${esc(L(b.nama))}</h3><p>${esc(L(b.badan))}. ${esc(L(b.dipakai))}</p><p>${esc(L(b.tanggung))}</p><p class="jm-bantu">${esc(L(b.pajak))} ${tandaHtml(b.status)} ${rujukHtml(b.sumber, S)}</p></div>`).join("")}</div>
    <h2>${esc(t("pp.j.aturan"))}</h2>${D.aturan.map((a) => lipatHtml(esc(L(a.judul)), `<p>${esc(L(a.isi))} ${tandaHtml(a.status)} ${rujukHtml(a.sumber, S)}</p>`)).join("")}
    <h2>${esc(t("pp.j.psel"))}</h2><p>${esc(t("pp.per_tgl", { tgl: tanggal(ps.tanggal_data) }))}</p><p>${esc(L(ps.dasar.isi))} ${rujukHtml(ps.dasar.sumber, S)}</p><p>${esc(L(ps.struktur.isi))} ${rujukHtml(ps.struktur.sumber, S)}</p>
    <h3>${esc(t("pp.psel1"))}</h3><div class="pp-kisi">${[...ps.tahap_1, ...ps.jalur_lama].map((x) => psHtml(x)).join("")}</div>
    <h3>${esc(t("pp.psel2"))}</h3><p>${esc(L(ps.tahap_2.status))} ${rujukHtml(ps.tahap_2.sumber, S)}</p><ul>${ps.tahap_2.daftar.map((x) => `<li><b>${esc(x.lokasi)}</b>: ${esc(x.konsorsium)}${x.nama_dalam_kurung ? " (" + esc(x.nama_dalam_kurung) + ")" : ""}${x.catatan ? ". " + esc(L(x.catatan)) : ""} ${proyekHtml(x.proyek_id)}</li>`).join("")}</ul>
    <h2>${esc(t("pp.j.kasus"))}</h2><div class="pp-kisi">${D.kasus.map((k) => `<div class="pp-butir"><h3>${esc(k.judul)}</h3>${pihakHtml(k.siapa)}<p>${esc(L(k.sampai))} ${rujukHtml(k.sumber, S)}</p><p><b>${esc(t("pp.pelajaran"))}</b> ${esc(L(k.pelajaran))} ${tandaHtml(k.pelajaran.status)}</p></div>`).join("")}</div>
    <h2>${esc(t("pp.periksa"))}</h2>${unduhHtml()}${cekRingkasHtml("pp-kons")}${D.daftar_periksa.map((x) => cekHtml("pp-kons", set, x.id, L(x))).join("")}${diperiksaHtml(D)}`;
  tulisHitung();
}

/* ---------- tab 6: istilah ---------- */
const TAHAP_ISTILAH = ["pra", "data", "lahan", "lingkungan", "izin", "pln", "dana", "epc", "inter", "uji", "cod"];
async function tabIstilah(el) {
  const D = await muat("istilah");
  const grupHtml = (h) => {
    const a = D.istilah.filter((x) => x.tahap === h);
    return a.length ? `<section data-grup><h2>${esc(t("pp.ist." + h))}</h2>${a.map((x) => lipatHtml(`${esc(x.nama)}${x.panjang ? ` <small class="jm-bantu">${esc(x.panjang)}</small>` : ""}`, `<p>${esc(L(x.arti))}</p>${x.rumus ? `<p><code>${esc(x.rumus)}</code></p>` : ""}${x.contoh ? `<p class="jm-bantu">${esc(L(x.contoh))}</p>` : ""}<p><a href="/panduan#istilah-${encodeURIComponent(x.id)}">${esc(t("pp.di_kamus"))}</a></p>`)).join("")}</section>` : "";
  };
  el.innerHTML = `<div class="jm-saring">${cariHtml({ id: "ppCari", label: t("pp.cari", { n: angka(D.istilah.length) }) })}</div>${TAHAP_ISTILAH.map((h) => grupHtml(h)).join("")}<p id="ppCariKosong" role="status" hidden>${esc(t("jm.kosong.cocok"))}</p>${diperiksaHtml(D)}`;
}

/* ---------- halaman ---------- */
const TAB = [["tahap", "jam", tabTahap], ["cara", "daftar2", tabCara], ["studi", "kajian", tabStudi], ["fepcom", "orang", tabTim], ["konsorsium", "sambung", tabKonsorsium], ["istilah", "kamus", tabIstilah]];
const siap = new Map(); // tab -> "energi" yang sedang tergambar
async function isi(k, i) {
  const kunci = k === "istilah" ? "-" : energi;
  if (siap.get(k) === kunci) return;
  await TAB[i][2]($("ppP" + (i + 1)));
  siap.set(k, kunci);
}
const chipEnergi = () => { $("ppEnergi").innerHTML = Object.entries(R.energi).map(([k, x]) => `<button type="button" class="jm-tbl" data-energi="${esc(k)}" aria-pressed="${k === energi ? "true" : "false"}">${esc(L(x.nama))}</button>`).join("");
  const el = $("ppEnergi"), b = el.querySelector('[aria-pressed="true"]');
  el.scrollLeft = b.offsetLeft - el.offsetLeft - 8; // di ponsel chip satu baris bergulir: yang terpilih harus terlihat
};
const bukaAktif = () => tab.buka($("ppTab").querySelector('[aria-selected="true"]').dataset.tab);
const gambarKartu = async () => { const k = energi, D = await muat("energi/" + k); if (k === energi) kartu(D); };
function gagal() { $("ppKartu").innerHTML = galatHtml("umum"); $("ppKartu").querySelector("[data-aksi=ulang]").addEventListener("click", () => location.reload()); }

await mulaiHalaman();
try {
  R = await muat("ringkas");
  const q = new URLSearchParams(location.search).get("energi");
  if (R.energi[q]) energi = q;
  chipEnergi();
  await gambarKartu();
  tab = tabHalaman("ppTab", { label: "pp.tab", tab: TAB.map(([k, ik], i) => ({ k, ikon: ik, teks: "pp.tab." + k, panel: "ppP" + (i + 1), muat: () => isi(k, i) })) });
  document.querySelector("main").addEventListener("click", (e) => {
    if (e.target.closest("[data-unduh-rencana]")) { unduhRencana().catch(() => import("/inti/aksi_ex.js").then((m) => m.kabar(t("galat.umum")))); return; }
    const b = e.target.closest("[data-energi],[data-skala],[data-cara]"); if (!b) return;
    for (const x of b.parentElement.children) x.setAttribute("aria-pressed", String(x === b)); // chrome urgent
    if (b.dataset.energi) {
      energi = b.dataset.energi; skala = 0;
      const u = new URLSearchParams(location.search); u.set("energi", energi);
      history.replaceState(null, "", location.pathname + "?" + u + location.hash);
      nanti(() => { gambarKartu().catch(gagal); bukaAktif(); });
    } else {
      if (b.dataset.skala !== undefined) skala = +b.dataset.skala; else cara = b.dataset.cara;
      siap.clear();
      nanti(bukaAktif);
    }
  });
  document.querySelector("main").addEventListener("change", (e) => {
    const c = e.target.closest("[data-cek]"); if (!c) return;
    const set = muatCentang(c.dataset.cek);
    set[c.checked ? "add" : "delete"](c.value);
    simpanCentang(c.dataset.cek, set);
    tulisHitung();
  });
  document.querySelector("main").addEventListener("input", (e) => {
    if (e.target.id !== "ppCari") return;
    const q2 = e.target.value.trim().toLowerCase();
    for (const g of document.querySelectorAll("#ppP6 [data-grup]")) {
      let n = 0;
      for (const d of g.querySelectorAll("details")) { d.hidden = !!q2 && !d.textContent.toLowerCase().includes(q2); if (!d.hidden) n++; }
      g.hidden = !n;
    }
    $("ppCariKosong").hidden = !!document.querySelector("#ppP6 [data-grup]:not([hidden])");
  });
  document.addEventListener("jm:bahasa", () => nanti(() => { siap.clear(); chipEnergi(); gambarKartu().catch(gagal); bukaAktif(); }));
} catch { gagal(); }
