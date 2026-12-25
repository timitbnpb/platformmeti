/* /media/tulis: tulisan saya dan penyunting. ?id=<n> membuka milik sendiri, ?redaksi=<n> sunting redaksi (tulisan berstatus perbaikan).
   Simpan otomatis: salinan di perangkat tiap ketikan, ke server paling sering tiap 35 detik (batas server 20 simpan per 10 menit).
   INP: pratinjau dan tombol berganti seketika, isi berat lewat nanti(). */
import { mulaiHalaman } from "/inti/kepala.js";
import { t } from "/i18n.js";
import { api, esc, ikon, nanti, debounce, hantuHtml, galatHtml, galatTeks, pesanHtml } from "/inti/umum.js";
import { PROV } from "/inti/prov_singkat.js";
import { RUBRIK, RUBRIK_WAJIB_SUMBER, bersihIsi, isiHtml, dariNaskah, keNaskah, teksPolos, teksSah, menitBaca } from "/tulisan_isi.js";
import { TOPIK, tgl } from "/media_umum.js";
import { periksa } from "/inti/gaya_tulis.js";

const saya = await mulaiHalaman();
const el = document.getElementById("isi");
const $ = (i) => document.getElementById(i);
const param = new URLSearchParams(location.search);
const redaksi = param.has("redaksi");
let id = param.get("redaksi") || param.get("id");
const JEDA = 35000, BOLEH = redaksi ? ["perbaikan"] : ["draf", "perbaikan"];
let kotor = false, terakhir = 0, jadwal = 0, antre = Promise.resolve(), status = "draf", revisi = 0;

const kunciLokal = () => `jm-draf:${saya.id}:${id || "baru"}`;
const lokal = (akhiran = "") => { try { return JSON.parse(localStorage.getItem(kunciLokal() + akhiran)); } catch { return null; } };
const simpanLokal = () => { try { localStorage.setItem(kunciLokal(), JSON.stringify({ waktu: Date.now() / 1000, revisi, f: baca() })); } catch { /* penyimpanan penuh atau dilarang */ } };
// salinan yang berangkat dari revisi lama disisihkan: tidak dipulihkan sendiri, hanya ditawarkan
const sisihkan = (s) => { try { localStorage.setItem(kunciLokal() + ":bentrok", JSON.stringify(s)); localStorage.removeItem(kunciLokal()); } catch { /* sama */ } };
const hapusLokal = (akhiran = "") => { try { localStorage.removeItem(kunciLokal() + akhiran); } catch { /* sama */ } };
const kabar = (jenis, teks) => { const p = $("tPesan"); if (p) p.innerHTML = teks ? pesanHtml(jenis, teks) : ""; };
const tanda = (teks) => { const p = $("tTanda"); if (p) p.textContent = teks; };
const KELAS = { terbit: "jm-pil-ok", perbaikan: "jm-pil-warn", dikirim: "jm-pil-warn", ditolak: "jm-pil-bad", ditarik: "jm-pil-bad" };
const statusHtml = (s) => `<span class="jm-pil ${esc(KELAS[s] || "jm-pil-mati")}">${esc(t("med.s." + s))}</span>`;

/* ---------- daftar milik sendiri ---------- */
async function daftar() {
  el.innerHTML = hantuHtml(4);
  try {
    const { baris } = await api("/api/tulisan-saya");
    el.innerHTML = baris.length || lokal()
      ? `<div class="med-lebar"><p class="med-aksi"><button type="button" class="jm-tbl jm-tbl-utama" data-aksi="baru">${ikon("tambah", 16)}${esc(t("med.t.baru"))}</button></p><ul class="med-daftar">${baris.map((b) => `<li><span><a href="${b.status === "terbit" ? "/media/" + esc(b.slug) : "/media/tulis?id=" + esc(b.id)}">${esc(b.judul)}</a><br><small>${esc(t("med.r." + b.rubrik))}, ${esc(tgl(b.diubah))}${b.alasan ? `. ${esc(t("med.t.alasan"))}: ${esc(b.alasan)}` : ""}</small></span>${statusHtml(b.status)}</li>`).join("")}</ul></div>`
      : `<div class="jm-kosong">${ikon("ubah", 32)}<p>${esc(t("med.t.kosong"))}</p><button type="button" class="jm-tbl jm-tbl-utama" data-aksi="baru">${esc(t("med.tulis_pertama"))}</button></div>`;
  } catch (e) { el.innerHTML = galatHtml(e.kode || "umum"); }
}

/* ---------- formulir ---------- */
const medanHtml = (i, k, kontrol, bantu) => `<div class="jm-medan"><label for="${esc(i)}">${esc(t(k))}</label>${kontrol()}${bantu ? `<p class="med-bantu">${esc(t(bantu))}</p>` : ""}</div>`;
const opsiHtml = (daftarNya, v) => daftarNya.map(([k, n]) => `<option value="${esc(k)}"${k === v ? " selected" : ""}>${esc(n)}</option>`).join("");
const sumberHtml = (s = {}) => `<fieldset class="med-kotak med-sumber"><div class="med-dua">
  ${[["judul", "text", 200], ["penerbit", "text", 120], ["url", "url", 500], ["tanggal", "date", 10]].map(([k, tipe, maks]) => `<label class="jm-medan"><span class="jm-label">${esc(t("med.t.s_" + k))}</span><input class="jm-isian" data-s="${esc(k)}" type="${esc(tipe)}" maxlength="${esc(maks)}" value="${esc(s[k] || "")}"></label>`).join("")}
  </div><p class="med-aksi"><button type="button" class="jm-tbl jm-tbl-kecil" data-aksi="buang">${ikon("silang", 16)}${esc(t("med.t.s_buang"))}</button></p></fieldset>`;

function baca() {
  const v = (i) => $(i).value.trim();
  return {
    judul: v("tJudul"), ringkasan: v("tRingkasan"), rubrik: v("tRubrik"), topik: v("tTopik") || null, prov: v("tProv") || null,
    kepentingan: v("tKep") || null, bantuan_ai: $("tAi").checked, naskah: $("tNaskah").value,
    sumber: [...el.querySelectorAll(".med-sumber")].map((f) => Object.fromEntries([...f.querySelectorAll("[data-s]")].map((i) => [i.dataset.s, i.value.trim()])))
      .filter((s) => s.judul || s.penerbit || s.url),
  };
}
// kekurangan yang membuat draf belum bisa disimpan ke server (kunci i18n med.k.*); kirim=true menambah syarat kirim
function kurang(f, kirim = false) {
  const k = [], isi = dariNaskah(f.naskah);
  if (!teksSah(f.judul, 10, 140)) k.push("judul");
  if (!teksSah(f.ringkasan, 40, 300)) k.push("ringkasan");
  if (!bersihIsi(isi)) k.push("isi");
  if (f.sumber.some((s) => !teksSah(s.judul, 3, 200) || !teksSah(s.penerbit, 2, 120) || !/^https:\/\/\S+$/.test(s.url) || !s.tanggal)) k.push("sumber_baris");
  if (kirim) {
    if (!teksSah(f.kepentingan ?? "", 3, 600, true)) k.push("kepentingan");
    if (!f.sumber.length && (RUBRIK_WAJIB_SUMBER.includes(f.rubrik) || (f.rubrik === "opini" && /\d/.test(teksPolos(isi))))) k.push("sumber");
  }
  return k;
}
const badan = ({ naskah, ...f }) => ({ ...f, isi: dariNaskah(naskah) });

function form(f, catatan = []) {
  const kunci = !BOLEH.includes(status);
  el.innerHTML = `<div class="med-lebar">
    <p class="med-aksi"><a class="jm-tbl jm-tbl-kecil" href="${redaksi ? "/otorisasi#redaksi" : "/media/tulis"}">${ikon("panah-kiri", 16)}${esc(t("med.t.kembali"))}</a>${statusHtml(status)}<span class="med-bantu" id="tTanda" role="status"></span></p>
    ${catatan.length ? `<section class="med-kotak"><h2>${esc(t("med.t.catatan"))}</h2><ul>${catatan.map((c) => `<li><b>${esc(t("med.cj." + c.jenis))}</b>, ${esc(tgl(c.waktu))}: ${esc(c.isi)}</li>`).join("")}</ul></section>` : ""}
    ${kunci ? `<p class="med-kotak">${esc(t("med.t.beku"))}</p>` : ""}
    <form class="med-form" id="tForm" novalidate>
      ${medanHtml("tJudul", "med.t.f_judul", () => `<input class="jm-isian" id="tJudul" maxlength="140" value="${esc(f.judul)}">`, "med.t.b_judul")}
      ${medanHtml("tRingkasan", "med.t.f_ringkasan", () => `<textarea class="jm-isian" id="tRingkasan" maxlength="300">${esc(f.ringkasan)}</textarea>`, "med.t.b_ringkasan")}
      <div class="med-dua">
        ${medanHtml("tRubrik", "med.t.f_rubrik", () => `<select class="jm-pilih" id="tRubrik" data-ikon="daftar">${opsiHtml(RUBRIK.map((r) => [r, t("med.r." + r)]), f.rubrik)}</select>`)}
        ${medanHtml("tTopik", "med.t.f_topik", () => `<select class="jm-pilih" id="tTopik" data-ikon="topik">${opsiHtml([["", t("med.t.tanpa")], ...TOPIK.map((k) => [k, t("med.tek." + k)])], f.topik || "")}</select>`)}
        ${medanHtml("tProv", "med.t.f_prov", () => `<select class="jm-pilih" id="tProv" data-ikon="lokasi">${opsiHtml([["", t("med.t.tanpa")], ...Object.entries(PROV).map(([k, [n]]) => [k, n])], f.prov || "")}</select>`)}
      </div>
      ${medanHtml("tNaskah", "med.t.f_isi", () => `<textarea class="jm-isian med-naskah" id="tNaskah" maxlength="50000">${esc(f.naskah)}</textarea>`, "med.t.b_isi")}
      <div class="med-lebar"><h2 class="jm-label">${esc(t("med.sumber_daftar"))}</h2><p class="med-bantu">${esc(t("med.t.b_sumber"))}</p><div class="med-lebar" id="tSumber">${f.sumber.map((s) => sumberHtml(s)).join("")}</div>
        <p class="med-aksi"><button type="button" class="jm-tbl jm-tbl-kecil" data-aksi="sumber">${ikon("tambah", 16)}${esc(t("med.t.s_tambah"))}</button></p></div>
      ${medanHtml("tKep", "med.kepentingan", () => `<textarea class="jm-isian" id="tKep" maxlength="600">${esc(f.kepentingan || "")}</textarea>`, "med.t.b_kep")}
      <label class="med-centang"><input type="checkbox" id="tAi"${f.bantuan_ai ? " checked" : ""}><span>${esc(t("med.t.f_ai"))}</span></label>
    </form>
    <div id="tSaran" role="status"></div>
    <div id="tPesan" aria-live="polite"></div>
    ${!kunci && lokal(":bentrok") ? `<div class="med-kotak" id="tBentrok" role="alert"><p>${esc(t("med.t.bentrok"))}</p><p class="med-aksi"><button type="button" class="jm-tbl jm-tbl-kecil" data-aksi="pakai">${esc(t("med.t.bentrok_pakai"))}</button><button type="button" class="jm-tbl jm-tbl-kecil" data-aksi="lupakan">${esc(t("med.t.bentrok_buang"))}</button></p></div>` : ""}
    <div class="med-aksi">${kunci ? "" : `${redaksi ? "" : `<button type="button" class="jm-tbl jm-tbl-utama" data-aksi="kirim">${ikon("panah-kanan", 16)}${esc(t("med.t.kirim"))}</button>`}<button type="button" class="jm-tbl" data-aksi="simpan">${ikon("centang", 16)}${esc(t("med.t.simpan"))}</button>`}<button type="button" class="jm-tbl" data-aksi="pratinjau" aria-pressed="false">${ikon("cari", 16)}${esc(t("med.t.pratinjau"))}</button></div>
    <section class="med-artikel" id="tPratinjau" hidden></section></div>`;
  if (kunci) for (const x of $("tForm").querySelectorAll("input,textarea,select,button")) x.disabled = true;
  else nanti(saran);
}
/* Saran gaya tulis: peringatan saja, tidak pernah menghalangi simpan atau kirim. */
function saran() {
  const p = $("tSaran");
  if (!p) return;
  const f = baca(), temu = periksa([f.judul, f.ringkasan, teksPolos(dariNaskah(f.naskah))].join("\n"), "id");
  p.innerHTML = temu.length ? `<section class="med-kotak"><h2 class="jm-label">${esc(t("med.sr.judul"))}</h2><p class="med-bantu">${esc(t("med.sr.bantu"))}</p><ul>${temu.map((x) => `<li><b>${esc(x.kata)}</b>: ${esc(t("med.sr." + x.aturan.replace(/[^a-z]+/gi, "_")))}</li>`).join("")}</ul></section>` : "";
}
const saranNanti = debounce(saran, 800);
function pratinjau() {
  const f = baca(), isi = dariNaskah(f.naskah), p = $("tPratinjau");
  p.innerHTML = bersihIsi(isi) ? `<h2>${esc(f.judul)}</h2><p class="med-ringkasan">${esc(f.ringkasan)}</p><p class="med-meta"><span>${esc(t("med.menit", { n: menitBaca(isi) }))}</span></p><div class="med-isi">${isiHtml(isi)}</div>` : pesanHtml("galat", t("med.k.isi"));
  import("/media_grafik.js").then((m) => m.gambarGrafik(p));
  p.scrollIntoView({ block: "nearest" });
}

/* ---------- simpan ---------- */
function simpanServer() {
  clearTimeout(jadwal); jadwal = 0;
  antre = antre.then(async () => {
    const f = baca();
    if (!BOLEH.includes(status)) return false;
    if (kurang(f).length) { tanda(t("med.t.lokal")); return false; }
    terakhir = Date.now(); kotor = false;
    try {
      if (!id) {
        const r = await api("/api/tulisan-saya", { metode: "POST", badan: badan(f) });
        hapusLokal(); id = String(r.id); history.replaceState(null, "", "/media/tulis?id=" + id);
      } else ({ revisi } = await api(`/api/${redaksi ? "redaksi/tulisan" : "tulisan-saya"}/${id}`, { metode: "PATCH", badan: { ...badan(f), revisi } }));
      if (!kotor) hapusLokal();
      tanda(t("med.t.tersimpan"));
      return true;
    } catch (e) {
      if (e.status === 409) { // naskah di server berubah (revisi atau status): muat ulang, ketikan di sini disisihkan untuk ditawarkan
        simpanLokal(); kotor = false; clearTimeout(jadwal); jadwal = 0; await buka(); return false;
      }
      kotor = true; tanda(t("med.t.lokal")); kabar("galat", galatTeks(e.kode || "umum")); return false;
    }
  });
  return antre;
}
const catatLokal = debounce(() => { if ($("tNaskah")) simpanLokal(); }, 500);
function berubah() {
  if (!BOLEH.includes(status)) return;
  kotor = true; kabar("ok", ""); catatLokal(); tanda(t("med.t.belum"));
  jadwal ||= setTimeout(simpanServer, Math.max(5000, terakhir + JEDA - Date.now()));
}
async function manual(kirim) {
  const f = baca(), k = kurang(f, kirim);
  if (k.length) { kabar("galat", `${t("med.k.awal")} ${k.map((x) => t("med.k." + x)).join(", ")}.`); return; }
  kabar("ok", "");
  const tombol = el.querySelectorAll("[data-aksi=kirim],[data-aksi=simpan]");
  for (const b of tombol) b.disabled = true;
  if ((await simpanServer()) && kirim) {
    try { await api(`/api/tulisan-saya/${id}/kirim`, { metode: "POST", badan: {} }); clearTimeout(jadwal); jadwal = 0; await buka(); kabar("ok", t("med.t.terkirim")); return; }
    catch (e) { kabar("galat", e.status === 429 ? t("med.t.menunggu") : galatTeks(e.kode || "umum")); }
  }
  for (const b of tombol) b.disabled = false;
}

async function buka() {
  el.innerHTML = hantuHtml(4);
  const kosong = { judul: "", ringkasan: "", rubrik: "kabar", topik: "", prov: "", kepentingan: "", bantuan_ai: false, naskah: "", sumber: [] };
  try {
    let f = kosong, catatan = [], diubah = 0;
    status = "draf"; revisi = 0;
    if (id) {
      const r = await api(`/api/${redaksi ? "redaksi/tulisan" : "tulisan-saya"}/${encodeURIComponent(id)}`);
      f = { ...r.tulisan, bantuan_ai: !!r.tulisan.bantuan_ai, naskah: keNaskah(r.tulisan.isi), sumber: r.sumber };
      status = r.tulisan.status; revisi = r.tulisan.revisi; catatan = r.catatan; diubah = r.tulisan.diubah;
    }
    let s = lokal();
    if (s && s.revisi !== revisi) { sisihkan(s); s = null; }
    const pulih = BOLEH.includes(status) && s && s.waktu > diubah;
    form(pulih ? { ...f, ...s.f } : f, catatan);
    if (pulih) tanda(t("med.t.pulih"));
  } catch (e) { el.innerHTML = galatHtml(e.status === 404 ? "tidak-ada" : e.kode || "umum"); }
}

el.addEventListener("input", (e) => { if (e.target.closest("#tForm")) { berubah(); saranNanti(); } });
el.addEventListener("click", (e) => {
  const b = e.target.closest("[data-aksi]"), a = b?.dataset.aksi;
  if (!a) return;
  if (a === "baru") { history.replaceState(null, "", "/media/tulis?id="); nanti(buka); el.innerHTML = hantuHtml(4); }
  else if (a === "sumber") { $("tSumber").insertAdjacentHTML("beforeend", sumberHtml()); }
  else if (a === "pakai") { const s = lokal(":bentrok"); hapusLokal(":bentrok"); form({ ...baca(), ...s.f }); berubah(); }
  else if (a === "lupakan") { hapusLokal(":bentrok"); $("tBentrok").remove(); }
  else if (a === "buang") { b.closest(".med-sumber").remove(); berubah(); }
  else if (a === "pratinjau") {
    const p = $("tPratinjau"), buka_ = p.hidden;
    p.hidden = !buka_; b.setAttribute("aria-pressed", String(buka_));
    if (buka_) { p.innerHTML = hantuHtml(3); nanti(pratinjau); }
  } else if (a === "simpan") manual(false);
  else if (a === "kirim") manual(true);
  else if (a === "ulang") nanti(id ? buka : daftar);
});
addEventListener("beforeunload", () => { if (kotor && $("tNaskah")) simpanLokal(); });
if (id || param.has("id")) buka(); else daftar();
