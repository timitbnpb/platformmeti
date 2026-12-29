/* /alat: Kotak alat. Daftar alat per pengguna + pencarian; /alat?a=<id>&<medan>=<nilai> membuka satu alat.
   Alat hanya data + hitung murni (/alat/registri.js); berkas ini satu-satunya layarnya. Data /data/*.json dimuat per alat. */
import { mulaiHalaman } from "/inti/kepala.js";
import { esc, ikon, hantuHtml, debounce, rupiah } from "/inti/umum.js";
import { t, angka, bahasa } from "/i18n.js";
import { muatData, tampilGalat, batangHtml, pasangBar, saatBahasa } from "/analisis.js";
import { khSisi } from "/inti/kh.js";
import { exHtml, cariHtml } from "/inti/komponen.js";
import { hipPil, buktiHtml } from "/inti/bukti.js";
import { unduhBlob, kabar } from "/inti/aksi_ex.js";
import { ALAT, KELOMPOK, nilaiMedan } from "/alat/registri.js";
import { terpandu } from "/alat/padanan.js";
import { bacaProyek, isiDariProyek, catatanProyekHtml } from "/inti/proyek_saya.js";

const $ = (id) => document.getElementById(id);
const q = new URLSearchParams(location.search);
const alat = ALAT.find((x) => x.id === q.get("a"));
const isian = Object.fromEntries(q);
delete isian.a;
let D = null;
const proyek = bacaProyek();
let dariProyek = false;
/* nilai proyek hanya mengisi medan yang tidak dibawa alamat; dipanggil sekali sesudah data dimuat */
function pakaiProyek() {
  const isi = isiDariProyek(proyek, alat.medan(D, nilaiMedan(alat, D, isian)).map((m) => ({ k: m.k, sat: m.sat })));
  for (const [k, x] of Object.entries(isi)) if (!(k in isian)) { isian[k] = x; dariProyek = true; }
}

const teksSatuan = (s) => (s === "SBM" ? t("alat.sbm") : s);   // setara barel minyak: BOE di en
const teksSat = (s) => (!s ? "" : s[0] === "=" ? teksSatuan(s.slice(1)) : t("alat.sat." + s));
/** [angka tampil, satuan tampil] */
function pisah(n, sat, d = 0) {
  if (n == null || (typeof n === "number" && !Number.isFinite(n))) return [t("alat.kosong"), ""];
  if (sat === "teks") return [String(n), ""];
  if (/^rp(_bulan|_tahun)?$/.test(sat)) return [rupiah(n, { ringkas: Math.abs(n) >= 1e6, desimal: Math.abs(n) >= 1e6 ? 1 : 0 }), sat === "rp" ? "" : t("alat.sat." + sat)];
  const kecil = n !== 0 && Math.abs(n) < 1 ? Math.min(6, 2 - Math.floor(Math.log10(Math.abs(n)))) : d;
  return [angka(n, { desimal: Math.max(d, kecil) }), teksSat(sat)];
}
const tulis = (n, sat, d) => pisah(n, sat, d).filter(Boolean).join(" ");

/* ---------- daftar ---------- */
const butirHtml = (x) => `<li data-cari="${esc((x.id + " " + t("alat." + x.id + ".judul") + " " + t("alat." + x.id + ".ringkas")).toLowerCase())}"><a class="al-butir" href="/alat?a=${esc(x.id)}"><span class="jm-kpi-ik">${ikon(x.ikon, 20)}</span><b>${esc(t("alat." + x.id + ".judul"))}</b><span class="jm-bantu">${esc(t("alat." + x.id + ".ringkas"))}</span></a></li>`;
function gambarDaftar() {
  $("isiAlat").innerHTML = `<div class="jm-saring al-cari">${cariHtml({ id: "alCari", label: t("alat.cari") })}</div>
    <p><a class="jm-tbl" href="/hitung">${ikon("kalkulator", 18)}<span>${esc(t("alat.terpandu"))}</span></a></p>
    <p class="jm-bantu" id="alNihil" role="status" hidden>${esc(t("alat.nihil"))}</p>
    ${KELOMPOK.map((k) => {
      const isi = ALAT.filter((x) => x.untuk === k);
      return isi.length ? `<section class="al-klp" aria-labelledby="klp-${esc(k)}"><h2 id="klp-${esc(k)}">${esc(t("alat.untuk." + k))}</h2><ul class="al-daftar">${isi.map((x) => butirHtml(x)).join("")}</ul></section>` : "";
    }).join("")}`;
  $("alCari").addEventListener("input", (e) => {
    const c = e.target.value.trim().toLowerCase();
    for (const li of $("isiAlat").querySelectorAll("[data-cari]")) li.hidden = !!c && !li.dataset.cari.includes(c);
    for (const s of $("isiAlat").querySelectorAll(".al-klp")) s.hidden = !s.querySelector("li:not([hidden])");
    $("alNihil").hidden = !!$("isiAlat").querySelector(".al-klp:not([hidden])");
  });
  khSisi(".jm-kh", { ubin: [
    { ikon: "kalkulator", nilai: angka(ALAT.length), label: t("alat.ubin.alat") },
    { ikon: "orang", nilai: angka(new Set(ALAT.map((x) => x.untuk)).size), label: t("alat.ubin.klp") },
  ] });
}

/* ---------- satu alat ---------- */
const terpanduHtml = () => (terpandu(alat.id) ? ` <a class="jm-tbl" href="/hitung#${esc(terpandu(alat.id))}">${ikon("kalkulator", 18)}<span>${esc(t("alat.terpandu_topik"))}</span></a>` : "");
const opsiTeks = (o) => (o.k ? t("alat.o." + o.k) : teksSatuan(o.teks));
const gema = (m, n) => (/^rp/.test(m.sat || "") && n >= 1000 ? rupiah(n, { ringkas: n >= 1e6, desimal: n >= 1e6 ? 1 : 0 }) : "");

const labelHtml = (m) => `<label for="${esc("m-" + m.k)}">${esc(t("alat.m." + (m.lb || m.k)))}</label>`;
function medanHtml(m, v) {
  const id = "m-" + m.k, sat = teksSat(m.sat);
  if (m.opsi) return `<div class="jm-medan">${labelHtml(m)}<select class="jm-pilih" data-ikon="daftar2" id="${esc(id)}" name="${esc(m.k)}">${m.opsi.map((o) => `<option value="${esc(o.v)}"${o.v === v[m.k] ? esc(" selected") : ""}>${esc(opsiTeks(o))}</option>`).join("")}</select></div>`;
  return `<div class="jm-medan">${labelHtml(m)}<span class="al-angka"><input class="jm-isian" type="number" id="${esc(id)}" name="${esc(m.k)}" value="${esc(isian[m.k] ?? v[m.k] ?? "")}" min="${esc(m.min ?? 0)}" max="${esc(m.maks ?? "")}" step="any" inputmode="decimal" autocomplete="off">${sat ? `<span class="al-sat">${esc(sat)}</span>` : ""}</span><small class="jm-bantu" data-gema="${esc(m.k)}">${esc(gema(m, v[m.k]))}</small></div>`;
}
function gambarMedan() {
  const v = nilaiMedan(alat, D, isian);
  $("alMedan").innerHTML = alat.medan(D, v).map((m) => medanHtml(m, v)).join("");
}

const tautan = (v) => `${location.pathname}?${new URLSearchParams({ a: alat.id, ...Object.fromEntries(Object.entries(v).filter(([, x]) => x != null)) })}`;
const simpanUrl = debounce((v) => history.replaceState(null, "", tautan(v)), 250);

function batangBlokHtml(b) {
  if (!b || !b.baris.every(([, x]) => x >= 0)) return "";
  const judul = t("alat.h." + b.judul);
  return `<h3>${esc(judul)}</h3>${batangHtml(b.baris.map(([k, x], i) => ({ id: k, label: t("alat.h." + k), bagian: [{ nilai: x, kelas: i ? "jm-an-c2" : "jm-an-c1" }], teks: tulis(x, b.sat) })), { label: judul })}`;
}

function hitung() {
  const v = nilaiMedan(alat, D, isian), r = alat.hitung(v, D);
  for (const m of alat.medan(D, v)) {
    const g = $("alMedan").querySelector(`[data-gema="${m.k}"]`);
    if (g) g.textContent = gema(m, v[m.k]);
  }
  $("alUnduh").disabled = !r;
  if (!r) { $("alHasil").innerHTML = `<p class="jm-bantu">${esc(t("alat.lengkapi"))}</p>`; return v; }
  const [k, n, sat, d] = r.utama, [a, s] = pisah(n, sat, d);
  $("alHasil").innerHTML = `<p class="al-label">${esc(t("alat.h." + k))} ${hipPil()}</p><p class="al-utama"><b>${esc(a)}</b> <span>${esc(s)}</span></p>
    <dl class="al-rinci">${r.rinci.map(([rk, x, rs, rd]) => `<div><dt>${esc(rs && rs[0] === "=" && rk[0] === "=" ? teksSatuan(rk.slice(1)) : t("alat.h." + rk))}</dt><dd>${esc(x == null && rk === "balik" ? t("alat.tak_kembali") : tulis(x, rs, rd))}</dd></div>`).join("")}</dl>
    ${batangBlokHtml(r.batang)}${(r.taut ?? []).map(([k, href]) => `<p><a class="jm-tbl" href="${esc(href)}">${ikon("kalkulator", 18)}<span>${esc(t("alat.taut." + k))}</span></a></p>`).join("")}${r.catatan.map(([c, p]) => `<p class="jm-bantu">${esc(t("alat.c." + c, p?.wilayah ? { ...p, wilayah: p.wilayah[bahasa()] } : p))}</p>`).join("")}`;
  pasangBar($("alHasil"));
  return v;
}

const judulSumber = (s) => (s.k ? t("alat.src." + s.k) : s.judul);

/* asal satu nilai bawaan: tautan bersumber, atau label Hipotesis */
const asalHtml = (a) => {
  const nama = a.sumber ? `${a.sumber}${a.tahun ? ", " + a.tahun : ""}` : t("alat.asumsi_platform") + (a.tahun ? ", " + a.tahun : "");
  const isi = a.url ? `<a href="${esc(a.url)}" target="_blank" rel="noopener noreferrer">${esc(nama)}</a>` : esc(nama);
  return `${isi} ${a.sumber ? buktiHtml(a.tingkat || "resmi", { tag: "span" }) : hipPil()}`;
};

function gambarCara(v) {
  const bawaan = alat.medan(D, v).filter((m) => m.asal);
  $("alCara").innerHTML = caraHtml(bawaan);
}
function caraHtml(bawaan = []) {
  const sumber = alat.sumber(D);
  return `<ol class="al-rumus">${[...Array(alat.rumus).keys()].map((i) => `<li>${esc(t(`alat.${alat.id}.r${i + 1}`))}</li>`).join("")}</ol>
    ${bawaan.length ? `<h3>${esc(t("alat.bawaan"))}</h3><ul class="al-asal">${bawaan.map((m) => `<li><b>${esc(t("alat.m." + (m.lb || m.k)))}</b>: ${esc(m.bulat ? String(m.nilai) : tulis(m.nilai, m.sat, Number.isInteger(m.nilai) ? 0 : 2))}. ${asalHtml(m.asal)}</li>`).join("")}</ul>` : ""}
    ${sumber.length ? `<h3>${esc(t("alat.sumber"))}</h3><ul class="al-asal">${sumber.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(judulSumber(s))}${s.tahun ? ", " + esc(s.tahun) : ""}</a></li>`).join("")}</ul>` : ""}`;
}

const unduhCsv = (baris) => unduhBlob(new Blob(["\uFEFF" + baris.map((b) => b.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(";")).join("\r\n") + "\r\n"], { type: "text/csv;charset=utf-8" }), `meti-alat-${alat.id}.csv`);

function unduh() {
  const v = nilaiMedan(alat, D, isian), r = alat.hitung(v, D);
  if (!r) return;
  const medan = alat.medan(D, v);
  const baris = [
    [t("alat." + alat.id + ".judul")], [location.origin + tautan(v)], [],
    ...medan.map((m) => [t("alat.m." + (m.lb || m.k)), m.opsi ? opsiTeks(m.opsi.find((o) => o.v === v[m.k])) : v[m.k], teksSat(m.sat)]), [],
    ...[r.utama, ...r.rinci].map(([k, n, sat]) => [k[0] === "=" ? teksSatuan(k.slice(1)) : t("alat.h." + k), n ?? t(k === "balik" ? "alat.tak_kembali" : "alat.kosong"), sat === "teks" ? "" : /^rp(_bulan|_tahun)?$/.test(sat) ? "Rp" : teksSat(sat)]), [],
    ...[...medan.filter((m) => m.asal?.url).map((m) => [t("alat.m." + (m.lb || m.k)), m.asal.sumber, m.asal.url]), ...alat.sumber(D).map((s) => [t("alat.sumber"), judulSumber(s), s.url])],
    [t("alat.hipotesis_hasil")],
  ];
  unduhCsv(baris);
}

async function salin() {
  const url = location.origin + tautan(nilaiMedan(alat, D, isian));
  try { await navigator.clipboard.writeText(url); kabar(t("alat.tersalin")); }
  catch { prompt(t("alat.salin"), url); }
}

function gambarJudul() {
  document.title = `${t("alat." + alat.id + ".judul")} | ${t("alat.judul")}`;
  for (const [id, k] of [["judul", "judul"], ["jawab", "ringkas"]]) {
    $(id).removeAttribute("data-i18n");
    $(id).textContent = t("alat." + alat.id + "." + k);
  }
}

/* ---------- daftar periksa ---------- */
const kunciSimpan = () => "meti.alat." + alat.id;
let centang;
function bacaCentang() {
  try { return new Set(JSON.parse(localStorage.getItem(kunciSimpan())) || []); } catch { return new Set(); }
}
const semuaButir = () => alat.periksa.flatMap(([klp, butir]) => butir.map(([k, dasar]) => ({ klp, k, dasar })));
const teksButir = (k) => t(`alat.${alat.id}.k.${k}`);
const dasarHtml = (dasar) => dasar.map(([nama, id]) => (id ? `<a href="${esc("/regulasi?id=" + id)}">${esc(nama)}</a>` : esc(nama))).join(", ");
const majuTeks = () => t("alat.maju").replace("{n}", angka(semuaButir().filter((b) => centang.has(b.k)).length)).replace("{total}", angka(semuaButir().length));

function gambarPeriksa() {
  gambarJudul();
  centang ??= bacaCentang();
  khSisi(".jm-kh", { fakta: [
    { ikon: "orang", label: t("alat.ubin.untuk"), nilai: t("alat.untuk." + alat.untuk) },
    { ikon: "info", label: t("alat.ubin.simpan"), nilai: t("alat.ubin.perangkat") },
  ] });
  $("isiAlat").innerHTML = `<p><a class="jm-tbl" href="/alat">${ikon("panah-kiri", 18)}<span>${esc(t("alat.semua"))}</span></a>${terpanduHtml()}</p>
    ${exHtml({ ikon: "centang", topik: t("alat.periksa"), judulHtml: esc(t("alat." + alat.id + ".judul")), isiHtml: `<p class="al-label" id="alMaju" role="status">${esc(majuTeks())}</p>
      <form class="al-periksa" id="alForm">${alat.periksa.map(([klp, butir]) => `<fieldset><legend>${esc(t(`alat.${alat.id}.g.${klp}`))}</legend>${butir.map(([k, dasar]) => `<label class="al-cek"><input type="checkbox" name="${esc(k)}"${centang.has(k) ? esc(" checked") : ""}><span>${esc(teksButir(k))}${dasar.length ? `<small class="jm-bantu">${dasarHtml(dasar)}</small>` : ""}</span></label>`).join("")}</fieldset>`).join("")}</form>
      <div class="al-aksi"><button type="button" class="jm-tbl jm-tbl-utama" id="alUnduh">${ikon("unduh", 18)}<span>${esc(t("alat.unduh_daftar"))}</span></button></div>` })}
    ${exHtml({ ikon: "metode", topik: t("alat.tentang"), judulHtml: esc(t("alat.tentang_sub")), isiHtml: `<div class="al-cara">${caraHtml()}</div>` })}`;
  const form = $("alForm");
  form.addEventListener("submit", (e) => e.preventDefault());
  form.addEventListener("change", (e) => {
    const { name, checked } = e.target;
    checked ? centang.add(name) : centang.delete(name);
    $("alMaju").textContent = majuTeks();
    try { localStorage.setItem(kunciSimpan(), JSON.stringify([...centang])); } catch { kabar(t("alat.tak_tersimpan")); }
  });
  $("alUnduh").addEventListener("click", () => unduhCsv([
    [t("alat." + alat.id + ".judul")], [location.origin + "/alat?a=" + alat.id], [majuTeks()], [],
    ...semuaButir().map((b) => [t(`alat.${alat.id}.g.${b.klp}`), teksButir(b.k), b.dasar.map((d) => d[0]).join(", "), t(centang.has(b.k) ? "alat.sudah" : "alat.belum")]),
  ]));
}

function gambarAlat() {
  gambarJudul();
  khSisi(".jm-kh", { fakta: [
    { ikon: "orang", label: t("alat.ubin.untuk"), nilai: t("alat.untuk." + alat.untuk) },
    { ikon: "info", label: t("alat.ubin.status"), nilai: t("alat.ubin.hip") },
  ] });
  $("isiAlat").innerHTML = `<p><a class="jm-tbl" href="/alat">${ikon("panah-kiri", 18)}<span>${esc(t("alat.semua"))}</span></a>${terpanduHtml()}</p>
    ${dariProyek ? catatanProyekHtml(proyek, t, esc) : ""}
    <div class="al-grid">
      ${exHtml({ kelas: "al-ex-isi", ikon: "ubah", topik: t("alat.masukan"), judulHtml: esc(t("alat." + alat.id + ".judul")), isiHtml: `<form class="al-form" id="alForm" novalidate><div class="al-medan" id="alMedan"></div></form>` })}
      ${exHtml({ kelas: "al-ex-hasil", ikon: "kalkulator", topik: t("alat.hasil_judul"), judulHtml: esc(t("alat.hasil_sub")), isiHtml: `<div id="alHasil" aria-live="polite"></div>
        <div class="al-aksi"><button type="button" class="jm-tbl jm-tbl-utama" id="alSalin">${ikon("salin", 18)}<span>${esc(t("alat.salin"))}</span></button><button type="button" class="jm-tbl" id="alUnduh">${ikon("unduh", 18)}<span>${esc(t("alat.unduh"))}</span></button></div>` })}
      ${exHtml({ jendela: true, kelas: "al-ex-cara", ikon: "metode", topik: t("alat.cara"), judulHtml: esc(t("alat.cara_sub")), isiHtml: `<div class="al-cara" id="alCara"></div>` })}
    </div>`;
  gambarMedan();
  gambarCara(hitung());
  const form = $("alForm");
  form.addEventListener("submit", (e) => e.preventDefault());
  form.addEventListener("input", (e) => {
    const { name, value, tagName, validity } = e.target;
    if (!name || tagName === "SELECT") return;
    isian[name] = validity.badInput ? "" : value;
    simpanUrl(hitung());
  });
  form.addEventListener("change", (e) => {
    const { name, value, tagName } = e.target;
    if (tagName !== "SELECT") return;
    isian[name] = value;
    /* nilai bawaan yang mengikuti pilihan ini kembali ke bawaan pilihan baru */
    for (const m of alat.medan(D, nilaiMedan(alat, D, isian))) if (m.ikut === name) delete isian[m.k];
    gambarMedan();
    $("m-" + name)?.focus();
    const v = hitung();
    gambarCara(v);
    simpanUrl(v);
  });
  $("alSalin").addEventListener("click", salin);
  $("alUnduh").addEventListener("click", unduh);
}

async function mulai() {
  await mulaiHalaman();
  if (!alat) { gambarDaftar(); saatBahasa(gambarDaftar); return; }
  $("isiAlat").innerHTML = hantuHtml(5);
  try {
    D = Object.fromEntries(await Promise.all(alat.data.map(async (n) => [n, await muatData(n + ".json")])));
  } catch {
    tampilGalat($("isiAlat"), mulai);
    return;
  }
  if (alat.medan) pakaiProyek();
  const gambar = alat.periksa ? gambarPeriksa : gambarAlat;
  gambar();
  saatBahasa(gambar);
}
mulai();
