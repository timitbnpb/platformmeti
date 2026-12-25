/* /energi-laut: pembantu bersama semua bagian. Data = /data/energi_laut.json (sumber daya, teknologi dan proyek, ekonomi, kebijakan dan pelaku digabung)
   dan naskah topik energi laut yang sudah ada. Berkas atau kunci yang belum ada = bagian menulis "belum tersedia", tidak pernah 0 dan tidak galat. */
import { t, ada as adaKunci, angka } from "/i18n.js";
import { ex, luar as luarHtml, bendera as benderaHtml, namaNegara, chip, warnaIdx, kosongTab, daftarCelah, esc, ikon } from "/rg3_umum.js";
import { tautOrg as orgHtml, tautProvinsi as provHtml, tautRegulasi as regHtml, siapTautan, naikkan } from "/inti/tautan.js";
import { tabel } from "/info_hijau.js";
import { hipPil } from "/inti/bukti.js";
import { L, ada, nf, persen, uang, lukis, bolaHtml, buktiPilHtml, rujukHtml as rujukAlat } from "/kajian_program_alat.js";

export { t, angka, ex, luarHtml, benderaHtml, namaNegara, chip, kosongTab, daftarCelah, esc, ikon, orgHtml, provHtml, regHtml, siapTautan, naikkan, tabel, hipPil, L, ada, nf, persen, uang, lukis, bolaHtml, buktiPilHtml };

export const D = { l: null, topik: null, sumber: {} };
const ambil = async (f) => { try { const r = await fetch(f, { credentials: "same-origin" }); return r.ok ? await r.json() : null; } catch { return null; } };
export async function muat() {
  [D.l, D.topik] = await Promise.all([ambil("/data/energi_laut.json"), ambil("/data/topik/energi_laut.json")]);
  D.sumber = Object.fromEntries((D.l?.sumber || []).map((s) => [s.id, s]));
  return D;
}
/** Larik di data gabungan; kunci yang belum terbit = larik kosong. */
export const larik = (jalur) => { const v = jalur.split(".").reduce((o, k) => o?.[k], D.l); return Array.isArray(v) ? v : []; };
/** Ikon sumber yang membuka daftar rujukan satu butir. */
export const rujukHtml = (ids) => rujukAlat(ids, D.sumber);
export const sumberSemuaHtml = () => `<ol class="kjp-sumber">${Object.values(D.sumber).map((s) => `<li>${luarHtml(s.url, s.judul)}, ${esc(s.penerbit || "")}${s.tahun ? ", " + esc(s.tahun) : ""}</li>`).join("")}</ol>`;
/** Label dari kamus; nilai yang belum ada di kamus ditulis apa adanya tanpa tanda hubung. */
export const lb = (awalan, k) => (adaKunci(awalan + k) ? t(awalan + k) : String(k ?? "").replace(/[-_]/g, " "));
export const pilHtml = (awalan, k, ik) => chip("rg3-w" + warnaIdx(k), ik ? ikon(ik, 14) : "", lb(awalan, k));
const IK_STATUS = { beroperasi: "centang", "uji-coba": "labu", berhenti: "silang", rencana: "kalender" };
export const pilStatusHtml = (k) => `<span class="jm-pil elt-st elt-st-${esc(IK_STATUS[k] ? k : "lain")}">${ikon(IK_STATUS[k] || "tanya", 14)}<span>${esc(lb("elt.st.", k))}</span></span>`;
export const IK_JENIS = { gelombang: "kapal", arus: "air-energi", "pasang-surut": "daur", otec: "tek-panas", salinitas: "labu" };
export const pilJenisHtml = (k) => pilHtml("elt.jn.", k, IK_JENIS[k]);
/** Rentang [min, maks]; kosong ditulis belum tersedia. */
export const rent = (a, d) => (Array.isArray(a) && ada(a[0]) && ada(a[1]) ? (a[0] === a[1] ? nf(a[0], d) : t("kjp.rentang", { a: nf(a[0], d), b: nf(a[1], d) })) : t("kjp.belum"));
export const belumHtml = () => `<span class="jm-bantu">${esc(t("kjp.belum"))}</span>`;
/** Kartu pengganti bila satu bagian data belum terbit. */
export const kosongHtml = (kunci = "elt.kosong") => kosongTab(kunci);
export const butirHtml = (kunci, v) => (L(v) ? `<div><dt>${esc(t(kunci))}</dt><dd>${esc(L(v))}</dd></div>` : "");
/** Deret tombol saring; satu pendengar di wadahnya. pilih(k) dipanggil dengan "" untuk semua. */
export function saringHtml(id, label, opsi, kini) {
  return `<div class="rg3-chips" id="${esc(id)}" role="group" aria-label="${esc(label)}">${opsi.map(([k, teks, n, ik]) => `<button type="button" class="rg3-chip rg3-chipb rg3-w${Number(k ? warnaIdx(k) : 0)}" data-k="${esc(k)}" aria-pressed="${esc(String(k === kini))}">${ik ? ikon(ik, 14) : ""}<span>${esc(teks)}</span> <i>${angka(n)}</i></button>`).join("")}</div>`;
}
export function pasangSaring(el, id, pilih) {
  el.querySelector("#" + id)?.addEventListener("click", (e) => {
    const b = e.target.closest("[data-k]"); if (!b) return;
    for (const x of b.parentElement.children) x.setAttribute("aria-pressed", String(x === b)); // chrome urgent
    pilih(b.dataset.k);
  });
}
export const hitung = (arr, f) => arr.reduce((m, x) => { for (const k of [].concat(f(x))) m.set(k, (m.get(k) || 0) + 1); return m; }, new Map());
/** Angka kepala: potensi dari naskah topik, sisanya dihitung dari data gabungan. Nol hanya bila hitungannya memang nol. */
export function angkaKepala() {
  const pot = (D.topik?.kunci || [])[0], id = larik("indonesia"), jalan = id.filter((p) => p.status === "beroperasi").length;
  const praktis = larik("gelombang.nasional").filter((x) => x.jenis === "praktis").sort((a, b) => b.tahun - a.tahun)[0], lcoe = larik("biaya").find((x) => x.jenis === "gelombang");
  return { pot, id, jalan, praktis, lcoe };
}
