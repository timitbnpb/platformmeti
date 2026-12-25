/* /investasi#jalur (GM-10): teknologi + asal investor -> langkah per instansi. Aturan sambungan di inv_jalur_hitung.js; teks /data/teks_investasi.json. */
import { esc, hantuHtml, nanti, ikon } from "/inti/umum.js";
import { pilihHtml } from "/inti/komponen.js";
import { muatData, tampilGalat, ubinHtml } from "/analisis.js";
import { muatTeks, tt, L, num, tgl, tautan as tautanHtml, seksi, catatan as catatanHtml, sumber as sumberHtml, saatBahasa } from "/info_kerangka.js";
import { langkahJalur, barisProvinsi, bacaPilihan, ID_PANDUAN } from "/inv_jalur_hitung.js";

const $ = (id) => document.getElementById(id);
const S = { tek: "surya", asal: "domestik", prov: "" };
let D, siap, terpasang;

const pasalHtml = (psl) => psl.map((x) => `${tautanHtml(D.izin.dok[x.dok]?.pdf, D.izin.dok[x.dok]?.nama || x.dok)}: ${esc(x.pasal)}`).join("; ");
const tanyaHtml = (x) => `<details><summary>${esc(L(x.q))}</summary><div class="inf-jawab"><p>${esc(L(x.a))}</p><p class="inf-pasal">${pasalHtml(x.pasal)}</p>${x.verifikasi ? `<p><span class="jm-pil jm-pil-warn">${esc(tt("jl.cek"))}</span></p>` : ""}<p class="inf-pasal"><a href="/izin-kontrak#q-${esc(x.id)}">${esc(tt("jl.buka_izin"))}</a></p></div></details>`;
const pilHtml = (teks) => `<li><span class="jm-pil">${esc(teks)}</span></li>`;
function provHtml() {
  const r = S.prov && barisProvinsi(D.perizinan, S.prov);
  const tombolHtml = () => `<p class="inf-pasal"><a href="/perizinan">${esc(tt("jl.buka_perizinan"))}</a>${r ? `<a href="/wilayah?prov=${esc(r.kode)}">${esc(tt("jl.buka_wilayah"))}</a>` : ""}</p>`;
  if (!r) return tombolHtml();
  const k = r.komponen;
  return `<ul class="iv-jl-pil">${pilHtml(tt("jl.prov.skor", { skor: r.skor == null ? "-" : num(r.skor) }))}<li><span class="jm-pil jm-pil-warn">${esc(tt("jl.hipotesis"))}</span></li>${pilHtml(tt(k.rued.nilai ? "jl.prov.rued" : "jl.prov.rued_tidak"))}${pilHtml(tt("jl.prov.perda", { n: num(k.perda.nilai?.n) }))}${S.tek === "panas-bumi" && k.wkp.nilai ? pilHtml(tt("jl.prov.wkp", { n: num(k.wkp.nilai.n) })) : ""}</ul>${tombolHtml()}`;
}
const milikHtml = (m) => `<div class="iv-penafian iv-jl-milik" role="note">${ikon("peringatan", 22)}<div><p><b>${esc(tt("jl.belum"))}.</b> ${esc(tt("jl.milik"))}</p><ul>${m.peraturan.map((p) => `<li>${esc(p)}</li>`).join("")}</ul></div></div>`;
function langkahHtml(x) {
  return `<li><p class="iv-jl-ins">${esc(L(x.instansi))}</p><h3>${esc(L(x.judul))}</h3>${x.isi ? `<p>${esc(L(x.isi))}</p>` : ""}${x.kepemilikan ? milikHtml(x.kepemilikan) : ""}${x.provinsi ? provHtml() : ""}
    ${x.tanya.length ? `<p class="jm-bantu">${esc(tt("jl.izin"))}</p><div class="inf-qa">${x.tanya.map((q) => tanyaHtml(q)).join("")}</div>` : ""}
    ${x.insentif.length ? `<ul class="iv-jl-ins-daftar">${x.insentif.map((r) => `<li>${tautanHtml(r.sumber_url, r.instrumen)} <small>${esc(r.nomor_aturan)}, ${esc(tgl(r.tanggal))}</small></li>`).join("")}</ul>` : ""}
    ${x.id === "dana" ? `<p class="inf-pasal"><a href="#komitmen">${esc(tt("jl.buka_dana"))}</a></p>` : ""}${x.panduan ? `<p class="inf-pasal"><a href="/panduan#g-${esc(ID_PANDUAN)}">${esc(tt("jl.buka_panduan"))}</a></p>` : ""}</li>`;
}

function isi() {
  const l = langkahJalur(D.jalur, S, D);
  const nTanya = new Set(l.flatMap((x) => x.tanya.map((q) => q.id))).size, nIns = l.reduce((a, x) => a + x.insentif.length, 0);
  $("jlUbin").innerHTML = ubinHtml([
    { ikon: "linimasa", nilai: num(l.length), label: tt("jl.ubin.langkah"), href: "#jalur" },
    { ikon: "palu", nilai: num(nTanya), label: tt("jl.ubin.izin"), href: "/izin-kontrak" },
    { ikon: "medali", nilai: num(nIns), label: tt("jl.ubin.insentif"), href: "/investasi#insentif" },
  ]);
  $("jlHasil").innerHTML = seksi({
    id: "langkah", ik: "linimasa", topik: tt("jl.sek.topik"), turunan: false, sub: tt("jl.sek.sub"),
    judul: tt("jl.sek.judul", { n: l.length, tek: tt("tek." + S.tek).toLowerCase(), asal: tt("jl.asal." + S.asal).toLowerCase() }),
    isi: `<ol class="inf-langkah">${l.map((x) => langkahHtml(x)).join("")}</ol>${catatanHtml(L(D.jalur.catatan))}${catatanHtml(L(D.panduan.penafian))}${sumberHtml([{ sumber: tt("jl.sumber.izin"), url: D.izin.dok.p112.url, tanggal: D.izin.dibangun_pada }])}`,
  });
}

function kerangka() {
  for (const e of document.querySelectorAll("#pnJalur [data-k]")) e.textContent = tt(e.dataset.k);
  const prov = D.perizinan.baris.toSorted((a, b) => a.nama.localeCompare(b.nama, "id")).map((r) => [r.kode, r.nama, "prov:" + r.kode]);
  $("jlIsi").innerHTML = `<div class="iv-jl-saring"><div class="jm-seg" role="group" aria-label="${esc(tt("jl.asal"))}">${D.jalur.asal.map((a) => `<button type="button" data-asal="${esc(a)}" aria-pressed="${S.asal === a ? "true" : "false"}">${esc(tt("jl.asal." + a))}</button>`).join("")}</div>
    ${pilihHtml({ id: "jlTek", ikon: "jenis", label: tt("jl.tek"), opsi: D.jalur.teknologi.map((k) => [k, tt("tek." + k), "tek:" + k]), nilai: S.tek })}
    ${pilihHtml({ id: "jlProv", ikon: "peta", label: tt("jl.prov"), opsi: [["", tt("jl.prov.semua"), "peta"], ...prov], nilai: S.prov })}</div><div id="jlHasil" aria-live="polite"></div>`;
  isi();
}

async function muat() {
  $("jlIsi").innerHTML = hantuHtml(4);
  try {
    const [jalur, izin, panduan, insentif, perizinan] = await Promise.all(["jalur_masuk", "izin_kontrak", "panduan", "insentif", "perizinan_provinsi"].map((n) => muatData(n + ".json")).concat(muatTeks("investasi")));
    D = { jalur, izin, panduan, insentif, perizinan };
  } catch { siap = null; tampilGalat($("jlIsi"), mulai); return; }
  Object.assign(S, bacaPilihan(location.search, { teknologi: D.jalur.teknologi, asal: D.jalur.asal, prov: D.perizinan.baris.map((r) => r.kode) }));
  kerangka();
}

/* pilihan ikut di URL agar bisa dibagikan; `asal` menandai parameter ini milik jalur (bukan saringan tab Proyek) */
function simpanUrl() {
  const q = new URLSearchParams(location.search);
  q.set("tek", S.tek); q.set("asal", S.asal);
  S.prov ? q.set("prov", S.prov) : q.delete("prov");
  history.replaceState(null, "", location.pathname + "?" + q + (location.hash || "#jalur"));
}

function pasang() {
  terpasang = true;
  $("jlIsi").addEventListener("click", (e) => {
    const b = e.target.closest("[data-asal]"); if (!b || b.dataset.asal === S.asal) return;
    S.asal = b.dataset.asal; simpanUrl();
    for (const x of $("jlIsi").querySelectorAll("[data-asal]")) x.setAttribute("aria-pressed", String(x === b));
    nanti(isi);
  });
  $("jlIsi").addEventListener("change", (e) => {
    const k = { jlTek: "tek", jlProv: "prov" }[e.target.id]; if (!k) return;
    S[k] = e.target.value; simpanUrl(); nanti(isi);
  });
  saatBahasa(() => { if (D) kerangka(); });
}

/** Dipanggil tiap tab dibuka; memuat sekali. */
export function mulai() {
  if (siap) return siap;
  if (!terpasang) pasang(); // coba lagi memanggil mulai() lagi: pendengar cukup sekali
  return (siap = muat());
}
