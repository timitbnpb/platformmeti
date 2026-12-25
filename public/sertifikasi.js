/* /sertifikasi (P11): skema sertifikasi orang, produk, bangunan, pembangkit, organisasi, dan karbon. Data /data/sertifikasi.json (tiap isian menunjuk sumber),
   teks /data/teks_sertifikasi.json. Isian tanpa sumber tidak ada di data dan tampil "belum ada data". INP: saringan jenis mengganti daftar lewat nanti(). */
import { mulaiHalaman } from "/inti/kepala.js";
import { esc, hantuHtml, nanti } from "/inti/umum.js";
import { pilihHtml } from "/inti/komponen.js";
import { muatData, tampilGalat, batangHtml, pasangBar, ubinHtml } from "/analisis.js";
import { muatTeks, tt, L, num, tgl, tautan as tautanHtml, seksi, catatan as catatanHtml, sumber as sumberHtml, saatBahasa } from "/info_kerangka.js";

const $ = (id) => document.getElementById(id);
const JENIS = ["semua", "orang", "produk", "bangunan", "pembangkit", "organisasi", "karbon"];
const ISIAN = ["prinsip", "kriteria", "dokumen", "cara", "lembaga", "lama", "biaya", "masa"];
let d = null, lsp = [], jenis = "semua";
// Skema orang yang dicocokkan ke skema LSP di peta vokasi (kerja_vokasi.json).
const POLA_LSP = { "manajer-energi": /manajer energi/i, "auditor-energi": /auditor energi/i, "teknisi-plts": /^(?!supervisor)(?!.*\bpju\b).*(teknisi|pemasang|pelaksana).*(surya|plts)/i };
const lspHtml = (s) => {
  const cocok = POLA_LSP[s.id] ? lsp.filter((l) => l.skema_ebt?.some((x) => POLA_LSP[s.id].test(x))) : [];
  return cocok.length ? `<dt>${esc(tt("f.lsp"))}</dt><dd>${cocok.map((l) => tautanHtml(l.sumber_url, l.nama)).join(", ")}</dd>` : "";
};

const butir = (k) => ({ sumber: d.sumber[k].judul, url: d.sumber[k].url, tanggal: d.sumber[k].tanggal_periksa });
const isianHtml = (s, k) => `<dt>${esc(tt("f." + k))}</dt><dd>${s[k] ? `${esc(L(s[k]))} <small>${tautanHtml(d.sumber[s[k].s].url, tt("sumber"))}</small>` : `<span class="jm-bantu">${esc(tt("kosong"))}</span>`}</dd>`;

function daftar() {
  const tampil = d.skema.filter((s) => jenis === "semua" || s.jenis === jenis);
  $("isi-skema").innerHTML = `<div class="inf-qa">${tampil.map((s) => `<details id="s-${esc(s.id)}"><summary><span>${esc(L(s.nama))}</span> <span class="jm-pil">${esc(tt("j." + s.jenis))}</span></summary><div class="inf-jawab"><dl>${ISIAN.map((k) => isianHtml(s, k)).join("")}${lspHtml(s)}</dl></div></details>`).join("")}</div>`;
}

function gambar() {
  document.title = tt("judul_tab");
  const berumur = d.skema.filter((s) => s.masa?.th).toSorted((a, b) => b.masa.th - a.masa.th);
  const berbiaya = d.skema.filter((s) => s.biaya).length;
  $("ubin").innerHTML = ubinHtml([
    { ikon: "lencana", nilai: num(d.skema.length), label: tt("ubin.skema"), href: "#skema" },
    { ikon: "jam", nilai: num(berumur.length), label: tt("ubin.masa"), href: "#masa" },
    { ikon: "tag", nilai: num(berbiaya), label: tt("ubin.biaya"), href: "#skema" },
  ]);
  $("s-masa").innerHTML = seksi({
    id: "masa", ik: "jam", topik: tt("masa.topik"), judul: tt("masa.judul"), turunan: false, sub: tt("masa.sub"), csv: true,
    isi: `${batangHtml(berumur.map((s) => ({ label: L(s.nama), teks: tt("tahun", { n: num(s.masa.th) }), bagian: [{ nilai: s.masa.th, kelas: "jm-an-c1" }] })), { label: tt("masa.judul") })}${catatanHtml(tt("masa.catatan"))}${sumberHtml(berumur.map((s) => butir(s.masa.s)))}`,
  });
  pasangBar($("s-masa"));
  $("s-skema").innerHTML = seksi({
    id: "skema", ik: "daftar2", topik: tt("skema.topik"), judul: tt("skema.judul", { n: d.skema.length }), turunan: false, sub: tt("skema.sub"), csv: true,
    isi: `<div class="inf-sel">${pilihHtml({ id: "pilih-jenis", ikon: "daftar2", label: tt("saring"), opsi: JENIS.map((k) => [k, tt("j." + k)]), nilai: jenis })}</div><div id="isi-skema"></div>${catatanHtml(tt("skema.catatan", { tanggal: tgl(d.diperbarui) }))}<p class="jm-bantu">${tautanHtml("/kerja#sertifikasi", tt("lsp"))}</p>${sumberHtml(Object.keys(d.sumber).map(butir))}`,
  });
  daftar();
  $("pilih-jenis").addEventListener("change", (e) => { jenis = e.target.value; nanti(daftar); });
  import("/inti/pilih.js").then((m) => m.pasangPilih()).catch(() => {});
}

async function muat() {
  const isi = $("isi");
  isi.innerHTML = hantuHtml(6);
  try { [d, , { lsp }] = await Promise.all([muatData("sertifikasi.json"), muatTeks("sertifikasi"), muatData("kerja_vokasi.json").catch(() => ({ lsp: [] }))]); } catch { return tampilGalat(isi, muat); }
  isi.innerHTML = `<div id="s-masa"></div><div id="s-skema"></div>`;
  $("s-masa").addEventListener("jm:csv", (e) => { e.detail.baris = [[tt("f.skema"), tt("f.masa"), tt("sumber")], ...d.skema.filter((s) => s.masa?.th).map((s) => [L(s.nama), L(s.masa), d.sumber[s.masa.s].url])]; });
  $("s-skema").addEventListener("jm:csv", (e) => { e.detail.baris = [[tt("f.skema"), ...ISIAN.map((k) => tt("f." + k))], ...d.skema.map((s) => [L(s.nama), ...ISIAN.map((k) => (s[k] ? L(s[k]) : tt("kosong")))])]; });
  gambar();
  if (location.hash.startsWith("#s-")) { const el = document.querySelector(`#isi-skema [id="${CSS.escape(location.hash.slice(1))}"]`); if (el) { el.open = true; el.scrollIntoView(); } }
}

await mulaiHalaman();
await muat();
saatBahasa(() => { if (d) gambar(); });
