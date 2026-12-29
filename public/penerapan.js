/* /penerapan: energi terbarukan per sektor pengguna (KEPUTUSAN-METI E-47). Indeks sektor yang bisa dicari; rincian ?s=<id> dengan enam tab.
   Data: /data/penerapan/indeks.json dan /data/penerapan/<id>.json (scripts/pipa/penerapan.mjs). Teks data dwibahasa {id, en}; teks layar dari kamus.
   INP: chrome saringan berubah seketika, isi berat menyusul lewat nanti(). */
import { t, angka, bahasa } from "/i18n.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { khUbin } from "/inti/kh.js";
import { esc, ikon, nanti, debounce, galatHtml, kosongHtml } from "/inti/umum.js";
import { exHtml, cariHtml, hitungHtml } from "/inti/komponen.js";
import { tabHalaman, pasangSekali } from "/inti/tab_halaman.js";
import { L, besar, rujukHtml, daftarSumberHtml, buktiPilHtml, lukis } from "/kajian_program_alat.js";

const $ = (id) => document.getElementById(id);
const kode = new URLSearchParams(location.search).get("s") || "";
const muat = async (f) => { const r = await fetch(`/data/penerapan/${f}.json`, { credentials: "same-origin" }); if (!r.ok) throw new Error(String(r.status)); return r.json(); };
const norm = (s) => String(s ?? "").toLowerCase();
let I = null, D = null, S = { q: "", tek: "", tepat: false };

/* ---------- indeks ---------- */
const angkaHtml = (a) => (a ? `<p class="pnr-utama"><b>${esc(besar(a.nilai))}</b> <span>${esc(L(a.satuan))}</span></p><p class="pnr-ket">${esc(L(a.label))}${a.tahun ? `, ${esc(a.tahun)}` : ""}</p>` : `<p class="pnr-ket">${esc(t("kjp.belum"))}</p>`);
const kartuHtml = (s) => `<li><a class="pnr-sektor" href="/penerapan?s=${encodeURIComponent(s.id)}"><span class="pnr-sektor-kep"><span class="jm-kpi-ik">${ikon(s.ikon, 20)}</span><b>${esc(L(s.nama))}</b></span>${angkaHtml(s.angka)}<span class="pnr-meta"><span>${esc(t("pnr.n_terap", { n: angka(s.penerapan.length) }))}</span><span>${esc(t("pnr.n_kasus", { n: angka(s.kasus_n) }))}</span><span>${esc(t("pnr.n_sumber", { n: angka(s.sumber_n) }))}</span></span></a></li>`;
const cocok = (s) => !S.q || norm(`${s.nama.id} ${s.nama.en} ${s.lead.id} ${s.lead.en} ${s.penerapan.map((p) => `${p.id} ${p.en}`).join(" ")}`).includes(S.q);
function daftarIndeks() {
  const a = I.sektor.filter(cocok);
  $("pnrHitung").textContent = t("pnr.hitung", { n: angka(a.length), total: angka(I.sektor.length) });
  $("pnrKisi").innerHTML = a.length ? `<ul class="pnr-kisi">${a.map((x, i) => kartuHtml(x, i)).join("")}</ul>` : kosongHtml("pnr.kosong");
}
function gambarIndeks() {
  const jml = (f) => I.sektor.reduce((n, s) => n + f(s), 0);
  khUbin("pnrUbin", [{ ikon: "pabrik", nilai: angka(I.sektor.length), label: t("pnr.u.sektor") }, { ikon: "petir", nilai: angka(jml((s) => s.penerapan.length)), label: t("pnr.u.terap") }, { ikon: "lokasi", nilai: angka(jml((s) => s.kasus_n)), label: t("pnr.u.kasus") }]);
  $("pnrIndeks").innerHTML = exHtml({ id: "pnr-sektor", ikon: "pabrik", topik: t("pnr.ey.sektor"), judulHtml: esc(t("pnr.j.sektor")), subHtml: esc(t("pnr.s.sektor")),
    isiHtml: `<div class="jm-saring">${cariHtml({ id: "pnrQ", label: t("pnr.cari") })}${hitungHtml({ id: "pnrHitung", teks: "" })}</div><div id="pnrKisi"></div>` });
  $("pnrQ").value = S.q;
  daftarIndeks();
}

/* ---------- rincian: tiap panel satu pertanyaan ---------- */
const TAHAP = ["kebutuhan", "sumber_daya", "teknologi", "pemasok", "pembiayaan", "pemasangan", "operasi", "hasil", "akhir_pakai"];
const IK_TAHAP = { kebutuhan: "tanya", sumber_daya: "globe", teknologi: "petir", pemasok: "rantai", pembiayaan: "koper", pemasangan: "beliung", operasi: "jam", hasil: "grafik", akhir_pakai: "daur" };
const PIL_SIAP = { lazim: "ok", "ada-di-indonesia": "ok", "uji-coba": "warn", "baru-di-luar": "mati" };
const PIL_STATUS = { berjalan: "ok", selesai: "ok", "selesai-uji": "warn", berhenti: "bad", "tidak-diketahui": "mati" };
const srcHtml = (ids) => rujukHtml(ids, D.sumber);

const rantaiUrut = () => TAHAP.map((k) => D.rantai.find((r) => r.tahap === k)).filter(Boolean);
const angkaKunciHtml = () => `<dl class="pnr-angka">${D.angka.map((a) => `<div><dd><b>${esc(besar(a.nilai))}</b> <span>${esc(L(a.satuan))}</span></dd><dt>${esc(L(a.label))}</dt><small>${esc(a.lingkup === "dunia" ? t("pnr.dunia") : a.lingkup || "")}${a.tahun ? `, ${esc(a.tahun)}` : ""} ${srcHtml(a.sumber)}</small></div>`).join("")}</dl>`;
const rantaiHtml = () => `<ol class="pnr-rantai">${rantaiUrut().map((r, i) => `<li><span class="pnr-no">${ikon(IK_TAHAP[r.tahap], 18)}</span><div><h3><small>${esc(t("pnr.tahap_ke", { n: angka(i + 1) }))}</small> ${esc(t("pnr.tahap." + r.tahap))} ${srcHtml(r.sumber)}</h3><p>${esc(L(r.isi))}</p><p class="pnr-pelaku">${ikon("orang", 14)}<span>${esc(L(r.pelaku))}</span></p></div></li>`).join("")}</ol>`;
function ringkasan() {
  $("pnrP1").innerHTML = exHtml({ id: "pnr-angka", ikon: "grafik", topik: t("pnr.ey.angka"), judulHtml: esc(t("pnr.j.angka", { n: angka(D.angka.length) })), isiHtml: angkaKunciHtml() })
    + exHtml({ id: "pnr-rantai", ikon: "rantai", topik: t("pnr.ey.rantai"), judulHtml: esc(t("pnr.j.rantai")), subHtml: esc(t("pnr.s.rantai")), isiHtml: rantaiHtml() });
}

const tekPilHtml = (k) => `<span class="pnr-tek">${esc(t("pnr.tek." + k))}</span>`;
const butirHtml = (kunci, v) => (L(v) ? `<div><dt>${esc(t(kunci))}</dt><dd>${esc(L(v))}</dd></div>` : "");
const terapHtml = (p) => `<article class="pnr-terap" id="t-${esc(p.id)}"><header><h3>${esc(L(p.nama))} ${srcHtml(p.sumber)}</h3><p class="pnr-tanda"><span class="jm-pil jm-pil-${PIL_SIAP[p.kesiapan] || "mati"}">${esc(t("pnr.siap." + p.kesiapan))}</span>${p.tepat_guna ? `<span class="jm-pil jm-pil-ok">${esc(t("pnr.tepat"))}</span>` : ""}${p.teknologi.map((x, i) => tekPilHtml(x, i)).join("")}</p></header>
  <p>${esc(L(p.kegiatan))}</p><dl class="pnr-butir">${butirHtml("pnr.b.manfaat", p.manfaat)}${butirHtml("pnr.b.biaya", p.biaya)}${butirHtml("pnr.b.skala", p.skala)}</dl>
  <details class="an-cara"><summary>${ikon("info", 16)}${esc(t("pnr.rinci"))}</summary><dl class="pnr-butir">${butirHtml("pnr.b.cara", p.cara_kerja)}${butirHtml("pnr.b.cocok", p.cocok_bila)}${butirHtml("pnr.b.hindari", p.hindari_bila)}${butirHtml("pnr.b.rawat", p.perawatan)}</dl></details></article>`;
const tekHitung = () => { const m = new Map(); for (const p of D.penerapan) for (const k of p.teknologi) m.set(k, (m.get(k) || 0) + 1); return [...m].sort((a, b) => b[1] - a[1]); };
const lolos = (p) => (!S.tek || p.teknologi.includes(S.tek)) && (!S.tepat || p.tepat_guna);
function daftarTerap() {
  const a = D.penerapan.filter(lolos);
  $("pnrTerapN").textContent = t("pnr.hitung", { n: angka(a.length), total: angka(D.penerapan.length) });
  $("pnrTerap").innerHTML = a.length ? a.map((x, i) => terapHtml(x, i)).join("") : kosongHtml("pnr.kosong");
}
function penerapan() {
  const tek = tekHitung(), tepat = D.penerapan.filter((p) => p.tepat_guna).length;
  const chipHtml = (k, teks, n) => `<button type="button" data-tek="${esc(k)}" aria-pressed="${k === S.tek ? "true" : "false"}"><span>${esc(teks)}</span><small>${angka(n)}</small></button>`;
  $("pnrP2").innerHTML = exHtml({ id: "pnr-tek", ikon: "petir", topik: t("pnr.ey.tek"), judulHtml: esc(t("pnr.j.tek", { n: angka(D.penerapan.length), tek: t("pnr.tek." + tek[0][0]), m: angka(tek[0][1]) })), subHtml: esc(t("pnr.s.tek")), isiHtml: `<div id="pnrGfTek"></div>` })
    + exHtml({ id: "pnr-terap", ikon: "daftar2", topik: t("pnr.ey.terap"), judulHtml: esc(t("pnr.j.terap", { n: angka(tepat) })), subHtml: esc(t("pnr.s.terap")),
      isiHtml: `<div class="jm-seg pnr-saring" role="group" aria-label="${esc(t("pnr.saring"))}">${chipHtml("", t("pnr.semua"), D.penerapan.length)}${tek.map(([k, n]) => chipHtml(k, t("pnr.tek." + k), n)).join("")}</div><label class="pnr-cek"><input type="checkbox" id="pnrTepat"${S.tepat ? " checked" : ""}><span>${esc(t("pnr.hanya_tepat"))}</span></label><p class="jm-hitung" id="pnrTerapN" aria-live="polite"></p><div class="pnr-daftar pnr-dua" id="pnrTerap"></div>` });
  daftarTerap();
  return lukis($("pnrGfTek"), "batang", { baris: tek.map(([k, n]) => ({ label: t("pnr.tek." + k), v: n })), ringkas: { nilai: tek[0][1] } }, { judul: t("pnr.j.tek_gf"), satuan: t("pnr.u.terap") });
}

/* ponytail: daftar negara di data kasus yang gambarnya belum ada di /img/bendera; tambah di sini (atau tambah gambarnya) bila data memuat negara baru. Tanpa gambar, nama negaranya yang ditulis. */
const TANPA_BENDERA = new Set(["rw", "mu", "zw", "zm", "pr"]);
const namaNegara = (n) => { try { return new Intl.DisplayNames([bahasa()], { type: "region" }).of(n.toUpperCase()) || ""; } catch { return ""; } };
const benderaHtml = (n) => (!/^[a-z]{2}$/.test(n || "") ? ikon("globe", 18) : TANPA_BENDERA.has(n) ? `${ikon("globe", 18)}<b class="pnr-negara">${esc(namaNegara(n))}</b>` : `<img src="/img/bendera/${esc(n)}.svg" width="24" height="16" alt="" loading="lazy" data-galat="hapus">`);
const kasusHtml = (k) => `<article class="pnr-kasus"><header><h3>${k.proyek_id ? `<a href="/p/${encodeURIComponent(k.proyek_id)}">${esc(L(k.nama))}</a>` : esc(L(k.nama))} ${srcHtml(k.sumber)}</h3><span class="jm-pil jm-pil-${PIL_STATUS[k.status] || "mati"}">${esc(t("pnr.st." + (PIL_STATUS[k.status] ? k.status : "tidak-diketahui")))}</span></header>
  <p class="pnr-lokasi">${benderaHtml(k.negara)}<span>${esc([L(k.lokasi), k.provinsi].filter(Boolean).join(", "))}${k.tahun ? `, ${esc(k.tahun)}` : ""}${L(k.kapasitas) ? `, ${esc(L(k.kapasitas))}` : ""}</span></p>
  <dl class="pnr-butir">${butirHtml("pnr.b.hasil", k.hasil)}</dl><p class="pnr-pelajaran"><b>${esc(t("pnr.b.pelajaran"))}</b> ${esc(L(k.pelajaran))}</p></article>`;
function kasus() {
  const n = (s) => D.kasus.filter((k) => k.status === s).length, luar = D.kasus.filter((k) => k.negara !== "id").length;
  $("pnrP3").innerHTML = exHtml({ id: "pnr-kasus", ikon: "lokasi", topik: t("pnr.ey.kasus"), judulHtml: esc(t("pnr.j.kasus", { n: angka(D.kasus.length), jalan: angka(n("berjalan")), henti: angka(n("berhenti")) })), subHtml: esc(t("pnr.s.kasus", { luar: angka(luar) })),
    isiHtml: D.kasus.length ? `<div class="pnr-daftar pnr-dua">${D.kasus.map((x, i) => kasusHtml(x, i)).join("")}</div>` : kosongHtml("pnr.kosong") });
}

const potensiHtml = (p) => `<div><dd><b>${esc(besar(p.nilai))}</b> <span>${esc(L(p.satuan))}</span></dd><dt>${esc(L(p.nama))} ${buktiPilHtml(p.bukti === "hitungan" ? "est" : p.bukti)} ${srcHtml(p.sumber)}</dt><small>${esc(L(p.dasar))}</small></div>`;
const modelHtml = (m) => `<article class="pnr-terap"><header><h3>${esc(L(m.nama))} ${srcHtml(m.sumber)}</h3></header><p>${esc(L(m.isi))}</p><dl class="pnr-butir">${butirHtml("pnr.b.contoh", m.contoh)}</dl></article>`;
function potensi() {
  $("pnrP4").innerHTML = exHtml({ id: "pnr-potensi", ikon: "sasaran", topik: t("pnr.ey.potensi"), judulHtml: esc(t("pnr.j.potensi", { n: angka(D.potensi.length) })), subHtml: esc(t("pnr.s.potensi")), isiHtml: D.potensi.length ? `<dl class="pnr-angka pnr-angka-lebar">${D.potensi.map((x, i) => potensiHtml(x, i)).join("")}</dl>` : kosongHtml("pnr.kosong") })
    + exHtml({ id: "pnr-model", ikon: "koper", topik: t("pnr.ey.model"), judulHtml: esc(t("pnr.j.model", { n: angka(D.model_usaha.length) })), isiHtml: `<div class="pnr-daftar pnr-dua">${D.model_usaha.map((x, i) => modelHtml(x, i)).join("")}</div>` });
}

const JENIS_REG = { uu: "UU", pp: "PP", perpres: "Perpres", permen: "Permen", kepmen: "Kepmen", perda: "Perda", inpres: "Inpres" };
const namaRegHtml = (r, x) => esc(x ? `${JENIS_REG[x.jenis] || x.jenis} ${x.nomor}/${x.tahun}: ${x.judul}` : r.id);
async function aturan() {
  const el = $("pnrP5");
  const hambatanHtml = () => `<div class="jm-gulir"><table class="jm-tabel pnr-hambatan"><thead><tr><th scope="col">${esc(t("pnr.k.masalah"))}</th><th scope="col">${esc(t("pnr.k.jalan"))}</th></tr></thead><tbody>${D.hambatan.map((h) => `<tr><td data-label="${esc(t("pnr.k.masalah"))}">${esc(L(h.masalah))} ${srcHtml(h.sumber)}</td><td data-label="${esc(t("pnr.k.jalan"))}">${esc(L(h.jalan_keluar))}</td></tr>`).join("")}</tbody></table></div>`;
  const regHtml = (peta) => (D.regulasi.length ? `<ul class="pnr-reg">${D.regulasi.map((r) => `<li>${ikon("regulasi", 18)}<div><a href="/regulasi?id=${encodeURIComponent(r.id)}">${namaRegHtml(r, peta.get(r.id))}</a><p>${esc(L(r.guna))}</p></div></li>`).join("")}</ul>` : kosongHtml("pnr.reg_kosong"));
  const gambar = (peta) => { el.innerHTML = exHtml({ id: "pnr-hambatan", ikon: "peringatan", topik: t("pnr.ey.hambatan"), judulHtml: esc(t("pnr.j.hambatan", { n: angka(D.hambatan.length) })), isiHtml: hambatanHtml() })
    + exHtml({ id: "pnr-reg", ikon: "regulasi", topik: t("pnr.ey.reg"), judulHtml: esc(t("pnr.j.reg", { n: angka(D.regulasi.length) })), subHtml: esc(t("pnr.s.reg")), isiHtml: regHtml(peta) }); };
  gambar(new Map());
  try { const r = await fetch("/data/regulasi.json", { credentials: "same-origin" }); if (r.ok) gambar(new Map((await r.json()).baris.map((x) => [x.id, x]))); } catch { /* tanpa judul, tautan tetap jalan */ }
}

function langkah() {
  const tautHtml = (href, ik, kunci) => `<a class="jm-tbl jm-tbl-kecil" href="${esc(href)}">${ikon(ik, 16)}<span>${esc(t(kunci))}</span></a>`;
  $("pnrP6").innerHTML = exHtml({ id: "pnr-langkah", ikon: "centang", topik: t("pnr.ey.langkah"), judulHtml: esc(t("pnr.j.langkah", { n: angka(D.langkah.length) })),
    isiHtml: `<ol class="pnr-langkah">${D.langkah.map((x, i) => `<li><span class="pnr-no">${angka(i + 1)}</span><div><h3>${esc(L(x.siapa))}</h3><p>${esc(L(x.isi))}</p></div></li>`).join("")}</ol>` })
    + exHtml({ id: "pnr-lanjut", ikon: "berlian", topik: t("pnr.ey.lanjut"), judulHtml: esc(t("pnr.j.lanjut")),
      isiHtml: `<p class="pnr-taut">${tautHtml("/kalkulator-dampak", "berlian", "pnr.l.kalkulator")}${tautHtml("/kajian-program", "labu", "pnr.l.kajian")}${tautHtml("/regulasi", "regulasi", "pnr.l.regulasi")}${tautHtml("/penerapan", "pabrik", "pnr.l.semua")}</p><details class="an-cara"><summary>${ikon("buku", 16)}${esc(t("pnr.sumber_n", { n: angka(Object.keys(D.sumber).length) }))}</summary>${daftarSumberHtml(D.sumber)}</details>` });
}

const PANEL = [["ringkas", "ringkasan", ringkasan], ["terap", "petir", penerapan], ["kasus", "lokasi", kasus], ["potensi", "sasaran", potensi], ["aturan", "regulasi", aturan], ["langkah", "centang", langkah]];
const siap = new Set();
function gambarRinci() {
  $("judul").textContent = L(D.nama); $("judul").removeAttribute("data-i18n");
  $("pnrLead").textContent = L(D.lead); $("pnrLead").removeAttribute("data-i18n");
  document.title = `${L(D.nama)} | ${t("pnr.title")}`;
  khUbin("pnrUbin", [{ ikon: "petir", nilai: angka(D.penerapan.length), label: t("pnr.u.terap") }, { ikon: "lokasi", nilai: angka(D.kasus.length), label: t("pnr.u.kasus") }, { ikon: "buku", nilai: angka(Object.keys(D.sumber).length), label: t("pnr.u.sumber") }]);
}

document.addEventListener("input", debounce((e) => { if (e.target.id === "pnrQ") { S.q = norm(e.target.value.trim()); nanti(daftarIndeks); } }));
document.addEventListener("change", (e) => { if (e.target.id === "pnrTepat") { S.tepat = e.target.checked; nanti(daftarTerap); } });
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-tek]"); if (!b) return;
  S.tek = b.dataset.tek;
  for (const x of b.parentElement.querySelectorAll("[data-tek]")) x.setAttribute("aria-pressed", String(x === b)); // chrome urgent
  nanti(daftarTerap);
});

await mulaiHalaman();
try {
  if (kode) {
    D = await muat(encodeURIComponent(kode));
    $("pnrIndeks").hidden = true; $("pnrRinci").hidden = false;
    gambarRinci();
    const tab = tabHalaman("pnrTab", { label: "pnr.tab", tab: PANEL.map(([k, ik, fn], i) => ({ k, ikon: ik, teks: "pnr.tab." + k, panel: "pnrP" + (i + 1), muat: async () => { if (!siap.has(k)) { siap.add(k); await fn(); } } })) });
    document.addEventListener("jm:bahasa", () => nanti(() => { gambarRinci(); siap.clear(); tab.buka($("pnrTab").querySelector('[aria-selected="true"]').dataset.tab); }));
  } else {
    /* indeks bertab: sektor pengguna, katalog inovasi terapan, dan bahasan hibrida surya angin; dua yang terakhir dimuat saat dibuka */
    tabHalaman("pnrTabI", { label: "int.tab_label", tab: [
      { k: "sektor", ikon: "pabrik", teks: "int.tab_sektor", panel: "pnrIndeks", muat: async () => { if (I) return; try { I = await muat("indeks"); gambarIndeks(); } catch { $("pnrIndeks").innerHTML = galatHtml("umum", true); } } },
      { k: "inovasi", ikon: "labu", teks: "int.tab", panel: "pnrInov", muat: pasangSekali("/inovasi_terapan.js", "pnrInov") },
      { k: "hibrida", ikon: "angin", teks: "hbr.tab", panel: "pnrHib", muat: pasangSekali("/hibrida_layar.js", "pnrHib") },
    ] });
    document.addEventListener("jm:bahasa", () => nanti(() => { if (I) gambarIndeks(); }));
  }
} catch (e) { $("pnrIndeks").hidden = false; $("pnrRinci").hidden = true; $("pnrIndeks").innerHTML = kode ? `${kosongHtml("pnr.tak_ada")}<p class="pnr-taut pnr-tengah"><a class="jm-tbl" href="/penerapan">${esc(t("pnr.l.semua"))}</a></p>` : galatHtml("umum", true); }
