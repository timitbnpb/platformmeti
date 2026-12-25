/* /perizinan: dokumen pendukung perizinan energi terbarukan per provinsi (Perda RUED, perda pendukung, WKP panas bumi): ada atau tidak, dengan tautan.
   Tanpa skor gabungan dan peringkat: datanya terlalu tipis dan bobot terisinya berbeda antarprovinsi. Data /data/perizinan_provinsi.json (scripts/pipa/perizinan_indeks.mjs). */
import { t, angka } from "/i18n.js";
import { esc, ikon, hantuHtml, nanti } from "/inti/umum.js";
import { khUbin } from "/inti/kh.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";
import { muatData, tampilGalat, batangHtml, pasangBar } from "/analisis.js";
import { seksi, catatan as catatanHtml, narasi, sumber as sumberKerHtml, lambang, tautan as tautanHtml, saatBahasa, muatTeks, tt } from "/info_kerangka.js";
import { petaKoroplet, pasangPeta } from "/peta_koroplet.js";

const $ = (id) => document.getElementById(id);
const PER = 10;
let d = null;
const st = { k: "nama", arah: 1, hal: 1 };
const num = (v, n = 0) => angka(v, { desimal: n });
const nama = (k) => d.baris.find((r) => r.kode === k)?.nama ?? k;
const namaL = (r) => `<span class="inf-nama">${lambang(r.kode)}${esc(r.nama)}</span>`;
const pilIk = (jenis, ik, teks) => `<span class="jm-pil${jenis ? " jm-pil-" + jenis : ""}">${ikon(ik, 14)}${esc(teks)}</span>`;
export const DOKUMEN = ["rued", "perda", "wkp"];
const ikK = { rued: "regulasi", perda: "buku", wkp: "tek-panas" };
/** Jumlah dokumen tercatat satu komponen; 0 = tidak tercatat (bukan berarti tidak ada). */
export const tercatat = (r, k) => (k === "rued" ? (r.komponen.rued.nilai ? 1 : 0) : r.komponen[k].nilai?.n ?? 0);
const statusHtml = (r, k) => {
  const n = tercatat(r, k);
  if (!n) return pilIk("", "silang", tt("wil.izin.tidak"));
  return pilIk("ok", "centang", k === "rued" ? tt("wil.izin.ada_th", { tahun: r.komponen.rued.nilai.tahun ?? "-" }) : tt("wil.izin.ada_n", { n: num(n) }));
};

function buktiSelHtml(k, c) {
  const v = c.nilai;
  if (k !== "perda" && !v) return esc(t("pz2.k." + k + ".kosong"));
  if (k === "rued") return `${esc(t("pz2.k.rued.ada", { perda: v.perda, tahun: v.tahun ?? "-" }))} ${v.url ? tautanHtml(v.url, t("pz2.sumber")) : ""} ${v.pdf ? tautanHtml(v.pdf, "PDF") : ""}`;
  if (k === "perda") return v.n ? `${esc(t("pz2.k.perda.ada", { n: num(v.n) }))}<ul class="pz-daftar">${v.daftar.slice(0, 5).map((x) => `<li>${tautanHtml(x.url, `${x.judul.length > 80 ? x.judul.slice(0, 77) + "..." : x.judul} (${x.tahun})`)}</li>`).join("")}</ul>` : esc(t("pz2.k.perda.nol"));
  if (k === "wkp") return `${esc(t("pz2.k.wkp.ada", { n: num(v.n) }))}<ul class="pz-daftar">${v.daftar.map((x) => `<li>${esc(x.nama)}: ${esc(t("pz2.wkp." + x.status))}</li>`).join("")}</ul>`;
  return "";
}
function rincian(kode) {
  const r = d.baris.find((x) => x.kode === kode); if (!r) return;
  const dlg = $("pzDlg");
  const baris = DOKUMEN.map((k) => `<tr><td data-label="${esc(t("pz2.kol.komponen"))}"><span class="pz-komp">${ikon(ikK[k], 18)}<b>${esc(t("pz2.k." + k))}</b></span></td><td class="jm-tengah" data-label="${esc(tt("wil.izin.status"))}">${statusHtml(r, k)}</td><td data-label="${esc(t("pz2.kol.bukti"))}">${buktiSelHtml(k, r.komponen[k])}</td></tr>`).join("");
  dlg.innerHTML = `<header class="pz-dh"><h2 id="pzDlgJudul">${namaL(r)}</h2><button type="button" class="jm-aksi-b" data-tutup aria-label="${esc(t("jm.tutup"))}">${ikon("silang", 18)}</button></header>
<div class="jm-gulir"><table class="jm-tabel pz-tabel"><thead><tr><th>${esc(t("pz2.kol.komponen"))}</th><th class="jm-tengah">${esc(tt("wil.izin.status"))}</th><th>${esc(t("pz2.kol.bukti"))}</th></tr></thead><tbody>${baris}</tbody></table></div>
<p class="jm-bantu inf-cat">${esc(tt("wil.izin.arti"))}</p>`;
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}

const nilaiKol = { nama: (r) => r.nama, rued: (r) => tercatat(r, "rued"), perda: (r) => tercatat(r, "perda"), wkp: (r) => tercatat(r, "wkp") };
const susun = () => d.baris.toSorted((a, z) => {
  const x = nilaiKol[st.k](a), y = nilaiKol[st.k](z);
  return (typeof x === "number" ? x - y : String(x).localeCompare(String(y), "id")) * st.arah || a.nama.localeCompare(z.nama, "id");
});
function tabelHtml() {
  const a = susun(), m = (st.hal - 1) * PER;
  const kol = [["nama", "pz2.kol.provinsi"], ["rued", "pz2.kol.rued"], ["perda", "pz2.kol.perda"], ["wkp", "pz2.kol.wkp"]];
  const th = kol.map(([k, l]) => `<th aria-sort="${st.k === k ? (st.arah > 0 ? "ascending" : "descending") : "none"}"><button type="button" class="jm-urut" data-kol="${k}">${esc(t(l))}</button></th>`).join("") + `<th class="jm-tengah">${esc(t("pz2.kol.rincian"))}</th>`;
  const tr = a.slice(m, m + PER).map((r) => `<tr><td data-label="${esc(t("pz2.kol.provinsi"))}">${namaL(r)}</td>${DOKUMEN.map((k) => `<td data-label="${esc(t("pz2.kol." + k))}">${statusHtml(r, k)}</td>`).join("")}<td class="jm-tengah"><button type="button" class="jm-aksi-b" data-rinci="${esc(r.kode)}" aria-label="${esc(t("pz2.buka", { nama: r.nama }))}">${ikon("info", 18)}</button></td></tr>`).join("");
  return `<div class="jm-gulir"><table class="jm-tabel" data-urut="tidak" aria-label="${esc(tt("wil.izin.tabel"))}"><thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table></div>${paginasiHtml({ hal: st.hal, total: a.length, per: PER, satuan: "pz2.satuan" })}`;
}
function pasangTabel(akar) {
  const gambarUlang = () => { akar.innerHTML = tabelHtml(); };
  akar.addEventListener("click", (e) => {
    const u = e.target.closest(".jm-urut"), h = e.target.closest("[data-hal]"), r = e.target.closest("[data-rinci]");
    if (r) { rincian(r.dataset.rinci); return; }
    if (u) {
      const k = u.dataset.kol; st.arah = st.k === k ? -st.arah : 1; st.k = k; st.hal = 1;
      for (const th of akar.querySelectorAll("th[aria-sort]")) th.setAttribute("aria-sort", th === u.parentElement ? (st.arah > 0 ? "ascending" : "descending") : "none");
      nanti(gambarUlang);
    } else if (h && !h.disabled) { st.hal = Number(h.dataset.hal); sorotHalaman(h, st.hal); nanti(gambarUlang); }
  });
  akar.closest(".jm-ex")?.addEventListener("jm:csv", (e) => {
    e.detail.baris = [[t("pz2.kol.provinsi"), t("pz2.kol.rued"), t("pz2.kol.perda"), t("pz2.kol.wkp")], ...susun().map((r) => [r.nama, r.komponen.rued.nilai?.perda ?? "", tercatat(r, "perda"), tercatat(r, "wkp")])];
  });
  gambarUlang();
}

async function gambar() {
  const n = Object.fromEntries(DOKUMEN.map((k) => [k, d.baris.filter((r) => tercatat(r, k)).length]));
  const teks = (id, k) => { const el = $(id); if (el) el.textContent = tt(k); };
  teks("judul", "wil.izin.judul"); teks("jawab", "wil.izin.lead");
  khUbin("ubin", DOKUMEN.map((k) => ({ ikon: ikK[k], nilai: num(n[k]), satuan: `/ ${num(d.baris.length)}`, label: t("pz2.k." + k) })));
  const akar = $("isi");
  akar.innerHTML = `<div id="s-peta"></div><div id="s-dok"></div><div id="s-tabel"></div><div id="s-metode"></div>`;
  const data = new Map(d.baris.map((r) => [r.kode, { kelas: tercatat(r, "rued") ? 4 : null, tip: `${r.nama}: ${t("pz2.k.rued")} ${tt(tercatat(r, "rued") ? "wil.izin.ada" : "wil.izin.tidak")}` }]));
  const peta = await petaKoroplet({ data, nama, label: tt("wil.izin.peta_j", { n: num(n.rued), total: num(d.baris.length) }), legenda: [{ kelas: "inf-k4", teks: tt("wil.izin.ada") }, { kelas: "inf-kx", teks: tt("wil.izin.tidak") }] });
  $("s-peta").innerHTML = seksi({ id: "peta", ik: "peta", topik: t("pz2.k.rued"), judul: tt("wil.izin.peta_j", { n: num(n.rued), total: num(d.baris.length) }), sub: tt("wil.izin.peta_s"), turunan: false,
    isi: `${narasi(tt("wil.izin.arti"))}${peta}<p class="jm-bantu inf-cat">${esc(t("pz2.peta.klik"))}</p>` });
  pasangPeta($("s-peta"), rincian);
  const bar = batangHtml(DOKUMEN.map((k) => ({ id: k, label: t("pz2.k." + k), bagian: [{ nilai: n[k], kelas: "jm-an-c1" }], teks: num(n[k]) })), { maks: d.baris.length, label: tt("wil.izin.dok_s"), satuan: "" });
  $("s-dok").innerHTML = seksi({ id: "dokumen", ik: "grafik", topik: tt("wil.izin.dok"), judul: tt("wil.izin.dok_j", { perda: num(n.perda), wkp: num(n.wkp), total: num(d.baris.length) }), sub: tt("wil.izin.dok_s"), turunan: false, isi: bar });
  pasangBar($("s-dok"));
  $("s-tabel").innerHTML = seksi({ id: "tabel", ik: "tabel", topik: t("pz2.tabel.topik"), judul: tt("wil.izin.tabel_j", { n: num(d.baris.length) }), sub: tt("wil.izin.tabel"), turunan: false, csv: true, isi: `<div id="t-pz"></div>` });
  pasangTabel($("t-pz"));
  const langkah = DOKUMEN.map((k) => `<li>${ikon(ikK[k], 18)}<div><b>${esc(t("pz2.k." + k))}</b><p>${esc(tt("wil.izin.m_" + k))}</p></div></li>`).join("");
  $("s-metode").innerHTML = seksi({ id: "metode", ik: "metode", topik: t("pz2.metode.topik"), judul: tt("wil.izin.metode_j"), sub: tt("wil.izin.metode_s"), turunan: false,
    isi: `<ol class="pz-langkah">${langkah}</ol><ul class="pz-celah">${[3, 1].map((i) => `<li>${esc(tt("wil.izin.celah" + i))}</li>`).join("")}</ul>${catatanHtml(tt("wil.izin.tanggal", { tanggal: d.dibangun_pada }))}${sumberKerHtml([{ sumber: t("pz2.sumber.bpk"), url: d.sumber[0].url, tanggal: d.dibangun_pada, tahun: 2026 }, { sumber: t("pz2.sumber.wkp"), url: "https://direktori.metiires.or.id/data/wkp.json", tanggal: d.dibangun_pada, tahun: 2026 }])}` });
  document.title = tt("wil.izin.judul_halaman");
}

export async function pasang() {
  $("isi").innerHTML = hantuHtml(6);
  try { [d] = await Promise.all([muatData("perizinan_provinsi.json"), muatTeks("wilayah")]); } catch (e) { tampilGalat($("isi"), () => location.reload()); return; }
  await gambar();
  $("pzDlg").addEventListener("click", (e) => { if (e.target === e.currentTarget || e.target.closest("[data-tutup]")) e.currentTarget.close(); });
  saatBahasa(() => gambar());
}
