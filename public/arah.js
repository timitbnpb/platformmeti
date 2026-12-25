/* Potensi dan arah (P6, di /teknologi), tugas tiap pihak (P8, di /roadmap), skenario, praktik luar negeri, dan celah target (P7, P9, P20, di /kebijakan).
   Data /data/arah.json (tiap butir menunjuk sumber bertanggal), teks /data/teks_arah.json. Diunduh baru saat wadahnya mendekati layar.
   INP: klik membuka <dialog> asli; saringan mengubah pilihan seketika, daftar menyusul lewat nanti(). */
import { esc, nanti } from "/inti/umum.js";
import { muatData, batangHtml, pasangBar } from "/analisis.js";
import { muatTeks, tt, L, num, tgl, tautan, seksi, catatan, sumber, saatBahasa } from "/info_kerangka.js";

/* nama berakhiran Html = keluarannya sudah di-escape di dalamnya */
const tautanHtml = (u, teks) => tautan(u, teks), catatanHtml = (x) => catatan(x), sumberDaftarHtml = (ids) => sumber(butir(ids)), teksHtml = (x) => x;
const PIHAK = ["pusat", "daerah", "pln", "swasta", "keuangan", "kampus", "sipil", "rumah"];
/* "berlaku sekarang" hanya untuk yang sudah diatur; usulan tanpa tahun tidak bertenggat */
const kunciTenggat = (l) => (l.tahun ? String(l.tahun) : l.jenis === "diatur" ? "0" : "-");
const tenggat = (l) => (l.tahun ? String(l.tahun) : tt(l.jenis === "diatur" ? "berjalan" : "tanpa_tenggat"));
const gw = (n) => num(n, Number.isInteger(n) ? 0 : n < 10 ? 2 : 1);
let d, dlg;

const butir = (ids) => ids.map((k) => ({ sumber: d.sumber[k].judul, url: d.sumber[k].url, tanggal: d.sumber[k].tanggal_periksa }));
const rujukHtml = (ids) => `<h4>${esc(tt("sumber_h"))}</h4><ul>${ids.map((k) => `<li>${tautanHtml(d.sumber[k].url, d.sumber[k].judul)} (${esc(tt("diperiksa", { tgl: tgl(d.sumber[k].tanggal_periksa) }))})</li>`).join("")}</ul>`;
const pasanganHtml = (daftar) => `<dl>${daftar.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v || tt("kosong"))}</dd>`).join("")}</dl>`;
const tombolHtml = (kunci, teks) => `<button type="button" class="ar-sel" data-sel="${esc(kunci)}" aria-haspopup="dialog">${esc(teks)}</button>`;
/** kepala: teks; baris: [selHtml] per baris, sel pertama jadi kepala baris. */
const matriksHtml = (label, kepala, baris) => `<div class="jm-gulir"><table class="jm-tabel ar-matriks" data-urut="tidak" aria-label="${esc(label)}"><thead><tr>${kepala.map((k) => `<th>${esc(k)}</th>`).join("")}</tr></thead><tbody>${baris.map((r) => `<tr>${r.map((c, i) => `<td data-label="${esc(kepala[i])}"><span>${teksHtml(c)}</span></td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
const rincianLangkahHtml = (l) => `<p><b>${esc(tt("st." + l.jenis))}</b>. ${esc(L(l.apa))}</p>${pasanganHtml([[tt("tahun"), l.alasan_tenggat ? `${tenggat(l)}. ${L(l.alasan_tenggat)}` : tenggat(l)], [tt("ukuran"), L(l.ukuran)], [tt("prasyarat"), L(l.prasyarat)]])}${rujukHtml(l.s)}`;

function panel(judul, isiHtml) {
  if (!dlg) {
    dlg = document.createElement("dialog");
    dlg.className = "ar-panel";
    dlg.setAttribute("aria-labelledby", "arJudul");
    dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.closest("[data-tutup]")) dlg.close(); });
    document.body.append(dlg);
  }
  dlg.innerHTML = `<div class="ar-isi"><h3 id="arJudul">${esc(judul)}</h3>${teksHtml(isiHtml)}<button type="button" class="jm-tbl" data-tutup>${esc(tt("tutup"))}</button></div>`;
  dlg.showModal();
}

/* ---------- P6 ---------- */
const KOL = ["potensi", "pasang", "r2034", "r2060"];
function potensiHtml() {
  const surya = d.potensi[0];
  const sel = (b, k) => tombolHtml(`p|${b.tek}|${k}`, b[k] ? gw(b[k].n) : tt("kosong"));
  const baris = d.potensi.map((b) => [`<b>${esc(tt("tek." + b.tek))}</b>`, ...KOL.map((k) => sel(b, k)), tombolHtml(`p|${b.tek}|kendala`, tt(b.kendala ? "lihat" : "kosong"))]);
  return seksi({ id: "potensi-arah", ik: "kompas", topik: tt("topik.potensi"), judul: tt("potensi.judul", { p: num(surya.potensi.n), k: num(surya.pasang.n, 2) }), turunan: false, sub: tt("potensi.sub"), csv: true,
    isi: `${matriksHtml(tt("topik.potensi"), [tt("tek"), ...KOL.map((k) => tt(k)), tt("kendala")], baris)}${catatanHtml(L(d.beda))}${sumberDaftarHtml(["potensi", "irena", "ruptl", "rukn60", "revisi"])}` });
}
function bukaPotensi(tek, k) {
  const b = d.potensi.find((x) => x.tek === tek), x = b[k];
  panel(`${tt("tek." + tek)}: ${tt(k)}`, !x ? `<p>${esc(tt("kosong"))}. ${esc(L(b.alasan?.[k]))}</p>` : k === "kendala" ? `<p>${esc(L(x))}</p>${rujukHtml(x.s)}` : `<p><b>${esc(gw(x.n))} GW</b></p>${rujukHtml(x.s)}`);
}

/* ---------- P20 ---------- */
const nilaiCelah = (x, v) => (v == null ? tt("kosong") : `${num(v, x.satuan === "kms" ? 0 : Number.isInteger(v) ? 0 : 2)} ${x.satuan}`);
/** Satu gambar: bagian sasaran yang sudah tercapai. Celah tanpa posisi kini tidak digambar, hanya masuk tabel. */
const capaian = (x) => (x.kini == null ? null : (x.kini / x.target) * 100);
function celahHtml() {
  const c = d.celah[0], ada = d.celah.filter((x) => x.kini != null).sort((x, y) => capaian(x) - capaian(y));
  const gambarHtml = batangHtml(ada.map((x) => ({ id: x.id, label: L(x.nama), teks: `${num(capaian(x), 0)}%`, bagian: [{ nilai: capaian(x), kelas: "jm-an-c1" }] })), { maks: 100, label: tt("celah.gambar"), aksi: true });
  const tabelHtml = matriksHtml(tt("topik.celah"), [tt("ukuran"), tt("kini_h"), tt("sasaran_h"), tt("laju")],
    d.celah.map((x) => [tombolHtml("c|" + x.id, L(x.nama)), esc(`${nilaiCelah(x, x.kini)} (${x.kini_tahun})`), esc(`${nilaiCelah(x, x.target)} (${x.tahun})`), esc(L(x.butuh))]));
  const opsiHtml = (nilai, teks) => `<option value="${esc(nilai)}">${esc(teks)}</option>`;
  const tahun = [...new Set(d.langkah.map((l) => l.tahun).filter(Boolean))].sort();
  return seksi({ id: "celah", ik: "bendera", topik: tt("topik.celah"), judul: tt("celah.judul", { a: num(c.kini, 1), th: c.kini_tahun, b: num(c.target, 1) }), sub: tt("celah.sub"), csv: true,
    isi: `<h3 class="jm-bantu">${esc(tt("celah.gambar"))}</h3>${teksHtml(gambarHtml)}${teksHtml(tabelHtml)}${catatanHtml(L(d.rekon))}<h3>${esc(tt("penyebab"))}</h3><ul class="inf-daftar">${d.penyebab.map((p) => `<li><span>${esc(L(p))} ${tautanHtml(d.sumber[p.s[0]].url, tt("sumber_h"))}</span></li>`).join("")}</ul>
      <h3>${esc(tt("langkah"))}</h3><div class="ar-saring"><label>${esc(tt("pihak"))} <select data-asli data-saring="pihak">${opsiHtml("", tt("semua"))}${PIHAK.map((p) => opsiHtml(p, tt("p." + p))).join("")}</select></label><label>${esc(tt("tahun"))} <select data-asli data-saring="tahun">${opsiHtml("", tt("semua"))}${opsiHtml("0", tt("berjalan"))}${opsiHtml("-", tt("tanpa_tenggat"))}${tahun.map((t) => opsiHtml(String(t), String(t))).join("")}</select></label></div>
      <div id="arLangkah" aria-live="polite">${langkahHtml("", "")}</div>${catatanHtml(tt("langkah.catatan"))}${sumberDaftarHtml([...new Set(d.celah.flatMap((x) => x.s).concat("ember"))])}` });
}
function langkahHtml(pihak, tahun) {
  const a = d.langkah.filter((l) => (!pihak || l.pihak === pihak) && (tahun === "" || kunciTenggat(l) === tahun));
  if (!a.length) return `<p class="jm-bantu">${esc(tt("tak_ada"))}</p>`;
  return matriksHtml(tt("langkah"), [tt("pihak"), tt("langkah"), tt("tahun"), tt("status"), tt("ukuran")],
    a.map((l) => [esc(tt("p." + l.pihak)), tombolHtml("l|" + l.id, L(l.apa)), esc(tenggat(l)), esc(tt("st." + l.jenis)), esc(L(l.ukuran))]));
}
function bukaCelah(id) {
  const c = d.celah.find((x) => x.id === id);
  panel(L(c.nama), `${pasanganHtml([[tt("kini", { th: c.kini_tahun }), nilaiCelah(c, c.kini)], [tt("sasaran", { th: c.tahun }), nilaiCelah(c, c.target)], [tt("laju"), L(c.butuh)]])}${rujukHtml(c.s)}`);
}

/* ---------- P7 ---------- */
function hasilGeser(r) {
  const g = d.penggeser, total = g.awal_gw + r * (g.akhir_tahun - g.awal_tahun), selisih = total - g.sasaran_gw;
  return tt("geser.hasil", { r: num(r, 1), t: num(total, 1), th: g.akhir_tahun, s: num(Math.abs(selisih), 1), arah: tt(selisih >= 0 ? "di_atas" : "di_bawah"), g: num(g.sasaran_gw, 1) });
}
function skenarioHtml() {
  const th = ["2030", "2034", "2040", "2060"], g = d.penggeser;
  const baris = d.skenario.map((s) => [`<b>${esc(L(s.nama))}</b>`, esc(L(s.label)), ...th.map((t) => (s.nilai[t] ? tombolHtml(`s|${s.id}|${t}`, L(s.nilai[t])) : esc(tt("kosong")))), esc(L(s.catatan))]);
  return seksi({ id: "skenario", ik: "analisis", topik: tt("topik.skenario"), judul: tt("skenario.judul", { n: d.skenario.length }), turunan: false, sub: tt("skenario.sub"), csv: true,
    isi: `${matriksHtml(tt("topik.skenario"), [tt("skenario"), tt("jenis"), ...th, tt("asumsi")], baris)}<p class="ar-geser"><label>${esc(tt("geser"))} <input type="range" min="0.5" max="8" step="0.1" value="${Number(g.historis)}" data-geser></label> <output data-hasil>${esc(hasilGeser(g.historis))}</output></p>${catatanHtml(tt("geser.asumsi", { a: num(g.awal_gw, 2), b: g.awal_tahun + 1, c: g.akhir_tahun, h: num(g.historis, 2) }))}${catatanHtml(tt("skenario.luar"))}<p class="jm-bantu"><a href="/target">${esc(tt("ke_target"))}</a></p>${sumberDaftarHtml([...new Set(d.skenario.flatMap((x) => x.s).concat("revisi"))])}` });
}
function bukaSkenario(id, t) {
  const s = d.skenario.find((x) => x.id === id);
  panel(`${L(s.nama)}, ${t}`, `<p><b>${esc(L(s.nilai[t]))}</b> ${esc(L(s.label))}</p><p>${esc(L(s.catatan))}</p>${rujukHtml(s.s)}`);
}

/* ---------- P9 ---------- */
function praktikHtml() {
  const baris = d.praktik.map((p) => [`<b>${esc(L(p.negara))}</b>`, tombolHtml("k|" + p.id, L(p.nama)), ...["ekonomi", "sosial", "lingkungan"].map((k) => esc(L(p.dampak[k]))), esc(L(p.risiko))]);
  return seksi({ id: "praktik", ik: "asean", topik: tt("topik.praktik"), judul: tt("praktik.judul", { n: d.praktik.length }), turunan: false, sub: tt("praktik.sub"), csv: true,
    isi: `${matriksHtml(tt("topik.praktik"), [tt("negara"), tt("praktik"), tt("d.ekonomi"), tt("d.sosial"), tt("d.lingkungan"), tt("risiko")], baris)}${sumberDaftarHtml([...new Set(d.praktik.flatMap((p) => p.s))])}` });
}
function bukaPraktik(id) {
  const p = d.praktik.find((x) => x.id === id);
  panel(`${L(p.negara)}: ${L(p.nama)}`, `${pasanganHtml([[tt("isi"), L(p.isi)], [tt("hasil"), L(p.hasil)], [tt("di_indonesia"), L(p.status_id)], [tt("butuh"), L(p.butuh)], [tt("d.ekonomi"), L(p.dampak.ekonomi)], [tt("d.sosial"), L(p.dampak.sosial)], [tt("d.lingkungan"), L(p.dampak.lingkungan)], [tt("risiko"), L(p.risiko)]])}${rujukHtml(p.s)}`);
}

/* ---------- P8 ---------- */
const milik = (pihak, jenis) => d.langkah.filter((l) => l.pihak === pihak && l.jenis === jenis);
function peranHtml() {
  const n = d.langkah.filter((l) => l.jenis === "diatur").length;
  const sel = (p, j) => { const a = milik(p, j); return a.length ? tombolHtml(`r|${p}|${j}`, num(a.length)) : "0"; };
  return seksi({ id: "peran", ik: "kompas", topik: tt("topik.peran"), judul: tt("peran.judul", { n, m: d.langkah.length - n }), turunan: false, sub: tt("peran.sub"), csv: true,
    isi: `${matriksHtml(tt("topik.peran"), [tt("pihak"), tt("st.diatur"), tt("st.usulan")], PIHAK.map((p) => [`<b>${esc(tt("p." + p))}</b>`, sel(p, "diatur"), sel(p, "usulan")]))}${catatanHtml(tt("langkah.catatan"))}<p class="jm-bantu"><a href="/kebijakan#celah">${esc(tt("peran.ke_celah"))}</a></p>${sumberDaftarHtml([...new Set(d.langkah.flatMap((l) => l.s))])}` });
}
const bukaPeran = (p, j) => panel(`${tt("p." + p)}: ${tt("st." + j)}`, milik(p, j).map(rincianLangkahHtml).join(""));

/* ---------- P15: linimasa kolaborasi ---------- */
function kolabHtml() {
  const k = d.kolaborasi;
  const butirHtml = (b) => `<li>${tombolHtml("j|" + b.id, L(b.apa))}<span class="ar-siapa">${b.pihak.map((p) => `<span class="jm-pil">${esc(tt("p." + p))}</span>`).join("")}</span><span class="jm-bantu">${esc(tt("untuk"))}: ${esc(L(b.untuk))}</span></li>`;
  const isi = `<ol class="ar-lini">${k.fase.map(([f, judul]) => `<li><h3><b>${esc(f)}</b> ${esc(L(judul))}</h3><ul>${k.butir.filter((b) => b.fase === f).map((b) => butirHtml(b)).join("")}</ul></li>`).join("")}</ol>`;
  return seksi({ id: "kolaborasi", ik: "linimasa", topik: tt("topik.kolab"), judul: tt("kolab.judul", { n: k.butir.length }), turunan: false, sub: tt("kolab.sub"), csv: true,
    isi: `${isi}${catatanHtml(tt("kolab.catatan"))}${sumberDaftarHtml([...new Set(k.butir.flatMap((b) => b.s))])}` });
}
function bukaKolab(id) {
  const b = d.kolaborasi.butir.find((x) => x.id === id);
  panel(`${b.fase}: ${L(b.apa)}`, `${pasanganHtml([[tt("siapa"), b.pihak.map((p) => tt("p." + p)).join(", ")], [tt("untuk"), L(b.untuk)]])}${rujukHtml(b.s)}`);
}

/* ---------- rakit ---------- */
function csvBaris(id) {
  if (id === "potensi-arah") return [[tt("tek"), ...KOL.map((k) => `${tt(k)} (GW)`), tt("kendala")], ...d.potensi.map((b) => [tt("tek." + b.tek), ...KOL.map((k) => b[k]?.n ?? ""), L(b.kendala)])];
  if (id === "skenario") return [[tt("skenario"), tt("jenis"), "2030", "2034", "2040", "2060", tt("asumsi")], ...d.skenario.map((s) => [L(s.nama), L(s.label), ...["2030", "2034", "2040", "2060"].map((t) => L(s.nilai[t])), L(s.catatan)])];
  if (id === "celah") return [[tt("ukuran"), tt("kini_h"), tt("sasaran_h"), tt("tahun"), tt("laju")], ...d.celah.map((x) => [L(x.nama), x.kini ?? tt("kosong"), x.target, x.tahun, L(x.butuh)])];
  if (id === "kolaborasi") return [[tt("tahun"), tt("siapa"), tt("langkah"), tt("untuk")], ...d.kolaborasi.butir.map((b) => [b.fase, b.pihak.map((p) => tt("p." + p)).join(", "), L(b.apa), L(b.untuk)])];
  if (id === "praktik") return [[tt("negara"), tt("praktik"), tt("isi"), tt("hasil"), tt("butuh"), tt("risiko")], ...d.praktik.map((p) => [L(p.negara), L(p.nama), L(p.isi), L(p.hasil) || tt("kosong"), L(p.butuh), L(p.risiko)])];
  return [[tt("pihak"), tt("langkah"), tt("tahun"), tt("status"), tt("ukuran"), tt("prasyarat")], ...d.langkah.map((l) => [tt("p." + l.pihak), L(l.apa), tenggat(l), tt("st." + l.jenis), L(l.ukuran), L(l.prasyarat)])];
}
const BUKA = { p: bukaPotensi, l: (id) => { const l = d.langkah.find((x) => x.id === id); panel(tt("p." + l.pihak), rincianLangkahHtml(l)); }, s: bukaSkenario, k: bukaPraktik, r: bukaPeran, c: bukaCelah, j: bukaKolab };

async function pasang(wadah, rakit) {
  if (!document.querySelector('link[href="/arah.css"]')) for (const href of ["/info.css", "/arah.css"]) {
    if (!document.querySelector(`link[href="${href}"]`)) document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href }));
  }
  [d] = await Promise.all([muatData("arah.json"), muatTeks("arah")]);
  const gambar = () => {
    wadah.innerHTML = rakit.map((f) => f()).join("");
    pasangBar(wadah);
    for (const ex of wadah.querySelectorAll(".jm-ex")) ex.addEventListener("jm:csv", (e) => { e.detail.baris = csvBaris(ex.id); });
  };
  wadah.addEventListener("click", (e) => {
    const s = e.target.closest("[data-sel]"), b = e.target.closest(".jm-bar-aksi");
    if (s) { const [j, ...a] = s.dataset.sel.split("|"); BUKA[j](...a); } else if (b) bukaCelah(b.dataset.id);
  });
  wadah.addEventListener("input", (e) => {
    if (e.target.matches("[data-geser]")) wadah.querySelector("[data-hasil]").textContent = hasilGeser(Number(e.target.value));
  });
  wadah.addEventListener("change", (e) => {
    if (!e.target.matches("[data-saring]")) return;
    const nilai = (k) => wadah.querySelector(`[data-saring="${k}"]`).value;
    nanti(() => { wadah.querySelector("#arLangkah").innerHTML = langkahHtml(nilai("pihak"), nilai("tahun")); });
  });
  gambar();
  saatBahasa(gambar);
}
export const pasangPotensi = (w) => pasang(w, [potensiHtml]);
export const pasangKebijakan = (w) => pasang(w, [celahHtml, skenarioHtml, praktikHtml]);
export const pasangPeran = (w) => pasang(w, [peranHtml, kolabHtml]);

/** Muat saat wadah mendekati layar; langsung bila alamatnya menunjuk salah satu jangkar (lalu digulirkan ke sana). */
export function saatDekat(wadah, fn, jangkar = []) {
  const id = location.hash.slice(1);
  if (jangkar.includes(id)) return fn(wadah).then(() => document.getElementById(id)?.scrollIntoView());
  const amat = new IntersectionObserver(([m]) => {
    if (!m.isIntersecting) return;
    amat.disconnect();
    fn(wadah).catch((e) => console.error(e));
  }, { rootMargin: "600px" });
  amat.observe(wadah);
}
