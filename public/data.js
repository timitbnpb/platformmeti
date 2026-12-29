/* /data: portal data terbuka. Katalog /data/katalog_data.json (scripts/pipa/katalog_data.mjs): judul, deskripsi, baris, sumber, tanggal,
   lisensi, halaman pemakai; unduh JSON langsung, CSV dikonversi di klien untuk larik datar; sitasi. Teks di kamus i18n (awalan kdt.). */
import { esc, hantuHtml, ikon, debounce } from "/inti/umum.js";
import { muatData, tampilGalat, ubinHtml } from "/analisis.js";
import { t, ada, bahasa, tanggal } from "/i18n.js";
import { cariHtml, pilihHtml, hapusHtml, hitungHtml } from "/inti/komponen.js";
import { kabar, unduhBlob } from "/inti/aksi_ex.js";
import { perLayar } from "/inti/paginasi.js";
import { muatTeks, L, num, seksi, catatan, narasi, tabel, saatBahasa } from "/info_kerangka.js";
import { keCsv, barisDari, bahanSitasi, kolomTampil, teksSel, rataUnduh, gabungFolder } from "/data_unduh.js";
import { kesegaranBagian, riwayatBagian } from "/data_kesegaran.js";

const $ = (id) => document.getElementById(id);
let K = null, SEG = null, RW = null;
const st = { q: "", tema: "" };
const ikTema = (id) => K.tema.find((x) => x.id === id)?.ikon ?? "tabel";
const cocok = (b, q) => !q || [b.berkas, b.judul.id, b.judul.en, b.deskripsi.id, b.deskripsi.en, b.sumber.nama, ...b.halaman].some((s) => s && String(s).toLowerCase().includes(q));
/* daftar awal tanpa tema Pelaku (ratusan berkas profil); muncul saat temanya dipilih atau saat mencari */
const saring = () => {
  const a = K.berkas.filter((b) => (st.tema ? b.tema === st.tema : st.q.trim() || b.tema !== "pelaku") && cocok(b, st.q.trim().toLowerCase()));
  return st.q.trim() ? a : gabungFolder(a).map((b) => (b.folder ? entriGrup(b) : b));
};
const entriGrup = (g) => {
  const dua = (s) => ({ id: s, en: s });
  return { ...g, judul: dua(t("kdt.grup." + g.folder, { n: num(g.anggota.length) })), deskripsi: dua(t("kdt.grup.d")), sumber: { nama: t("kdt.grup.per"), url: null }, lisensi: t("kdt.grup.per") };
};
const sitasi = (b) => { const x = bahanSitasi(b, { origin: location.origin, akses: new Date().toISOString().slice(0, 10), bahasa: bahasa() }); return t("kdt.sit.fmt", { sumber: x.sumber, tahun: x.tahun ?? t("kdt.sit.tt"), judul: x.judul, tgl: x.tanggal ? tanggal(x.tanggal) : t("kdt.sit.tgl_tak"), url: x.url, akses: tanggal(x.akses) }); };
/* lisensi: tanda perlu izin / belum dicek diterjemahkan, nama lisensinya apa adanya */
const lisTeks = (b) => (b.izin === "perlu" ? `${t("kdt.lis.perlu")}: ${b.lisensi}` : b.izin === "belum_dicek" || !b.lisensi ? t("kdt.lis.belum") : b.lisensi);
const lisHtml = (b) => `<p class="jm-bantu">${esc(t("kdt.k.lisensi"))}: ${esc(lisTeks(b))}</p>`;
const ukuran = (n) => (n >= 1048576 ? `${num(n / 1048576, 1)} MB` : `${num(Math.max(1, Math.round(n / 1024)))} KB`);

function ubin() {
  const baris = K.berkas.reduce((s, b) => s + (b.baris || 0), 0);
  $("ubin").innerHTML = ubinHtml([
    { ikon: "tabel", nilai: num(K.jumlah), label: t("kdt.u.berkas"), href: "#katalog" },
    { ikon: "daftar2", nilai: num(baris), label: t("kdt.u.baris"), href: "#katalog" },
    { ikon: "csv", nilai: num(K.berkas.filter((b) => b.csv != null).length), label: t("kdt.u.csv"), href: "#katalog" },
    { ikon: "tag", nilai: num(new Set(K.berkas.map((b) => b.tema)).size), label: t("kdt.u.tema"), href: "#katalog" },
    { ikon: "tautan", nilai: num(new Set(K.berkas.flatMap((b) => b.halaman)).size), label: t("kdt.u.halaman"), href: "#katalog" },
  ]);
}

const sarHtml = () => {
  const tema = [["", t("kdt.tema.semua"), "tabel", K.berkas.filter((b) => b.tema !== "pelaku").length], ...K.tema.map((x) => [x.id, t("kdt.tema." + x.id), x.ikon, K.berkas.filter((b) => b.tema === x.id).length])].filter((x) => x[3] > 0);
  return `<div class="kdt-tema" role="group" aria-label="${esc(t("kdt.tema.label"))}">${tema.map(([id, l, ik, n]) => `<button type="button" data-tema="${esc(id)}" aria-pressed="${id === st.tema}">${ikon(ik, 16)}<span>${esc(l)}</span><b>${esc(num(n))}</b></button>`).join("")}</div>
  <div class="jm-saring kdt-sar">${cariHtml({ id: "kdtQ", label: t("kdt.cari"), placeholder: t("kdt.cari.ph") })}${hitungHtml({ id: "kdtN", teks: "" })}${hapusHtml({ id: "kdtHapus", label: t("kdt.hapus") })}</div>`;
};

const UTAMA = [["kapasitas", "kapasitas_tren"], ["proyek", "proyek_terpadu"], ["peluang", "peluang"], ["keuangan", "keuangan"], ["karbon", "karbon"], ["regulasi", "regulasi"], ["bpp", "dokumen/kepmen-bpp-pembangkitan"]];
const utamaHtml = () => `<h3 class="kdt-sub">${esc(t("kdt.utama.t"))}</h3><div class="kdt-dua">${UTAMA.map(([k, f]) => { const b = K.berkas.find((x) => x.berkas === f + ".json"); return b ? `<div><h4 class="kdt-sub">${esc(t("kdt.utama." + k))}</h4><p class="jm-bantu">${esc(t("kdt.utama." + k + ".d"))}</p>${unduhHtml(b)}</div>` : ""; }).join("")}</div><h3 class="kdt-sub">${esc(t("kdt.utama.semua"))}</h3><p class="jm-bantu">${esc(t("kdt.utama.pelaku"))}</p>`;
const chip = (h) => `<a href="/${esc(h)}">${esc("/" + h)}</a>`;
/* analisis Ruang Analisis yang membaca berkas ini (B50), dari katalog analisisnya sendiri */
let AN = new Map();
const anHtml = (b) => (AN.has(b.berkas) ? `<details class="kdt-an"><summary>${esc(t("tp.data.analisis", { n: num(AN.get(b.berkas).length) }))}</summary><ul>${AN.get(b.berkas).map((a) => `<li><a href="/ruang-analisis?a=${encodeURIComponent(a.id)}">${esc(L(a.judul))}</a></li>`).join("")}</ul></details>` : "");
async function muatAnalisis() {
  const { katalog: semua } = await import("/inti/analisis_kartu.js");
  for (const a of await semua()) for (const f of a.sumber) AN.set(f, [...(AN.get(f) || []), a]);
  if (AN.size) isiTabel();
}
function halHtml(b) {
  if (!b.halaman.length && AN.has(b.berkas)) return anHtml(b);
  if (!b.halaman.length) return `<span class="jm-bantu" title="${esc(t("kdt.k.tanpa_halaman"))}">-</span>`;
  const lebih = b.halaman.length > 4 ? `<span class="jm-bantu">+${num(b.halaman.length - 4)}</span>` : "";
  return `<div class="kdt-hal">${b.halaman.slice(0, 4).map(chip).join("")}${lebih}</div>${anHtml(b)}`;
}
function unduhHtml(b) {
  if (b.folder) return `<div class="kdt-aksi"><button type="button" data-grup="${esc(b.berkas)}" aria-label="${esc(t("kdt.grup.buka"))}: ${esc(L(b.judul))}">${ikon("daftar2", 14)}${esc(t("kdt.grup.buka"))}</button></div>`;
  const nm = esc(b.berkas), judulJ = esc(t("kdt.json.u", { ukuran: ukuran(b.ukuran) }));
  const csv = b.csv == null ? "" : `<button type="button" data-csv="${nm}" aria-label="${esc(t("kdt.csv.u"))}: ${nm}">${ikon("csv", 14)}CSV</button>`;
  const sit = `<button type="button" data-sit="${nm}" aria-label="${esc(t("kdt.sit.salin"))}: ${nm}">${ikon("tag", 14)}${esc(t("kdt.sit.k"))}</button>`;
  const isiHtml = () => (b.csv == null ? "" : `<button type="button" data-isi="${esc(b.berkas)}" aria-label="${esc(t("kdt.isi.u"))}: ${esc(b.berkas)}">${ikon("tabel", 14)}${esc(t("kdt.isi.k"))}</button>`);
  return `<div class="kdt-aksi">${isiHtml()}<a href="/data/${nm}" download title="${judulJ}" aria-label="${judulJ}: ${nm}">${ikon("unduh", 14)}JSON</a>${csv}${sit}</div>`;
}
/* isi satu kumpulan data sebagai tabel berpaginasi, tanpa mengunduh */
async function bukaIsi(b) {
  const d = document.createElement("dialog");
  d.className = "jm-dlg kdt-dlg";
  d.setAttribute("aria-labelledby", "kdtDlgJ");
  d.innerHTML = `<div class="kdt-dlg-k"><h2 id="kdtDlgJ">${esc(L(b.judul))}</h2><button type="button" class="jm-ikon-saja" data-tutup aria-label="${esc(t("jm.tutup"))}">${ikon("tutup", 18)}</button></div><div id="kdtDlgT">${hantuHtml(5)}</div>`;
  document.body.append(d);
  d.addEventListener("click", (e) => { if (e.target === d || e.target.closest("[data-tutup]")) d.close(); });
  d.addEventListener("close", () => d.remove());
  d.showModal();
  const wadah = d.querySelector("#kdtDlgT");
  try {
    const rows = rataUnduh(b.berkas, barisDari(await muatData(b.berkas), b.csv));
    const nama = (k) => { const u = "kdt.kol." + k; if (ada(u)) return t(u); const s = k.replaceAll("_", " ").replace(/\b(mwp?|gwh?|kwh|usd|idr|pln|ruptl|url)\b/g, (x) => ({ mw: "MW", mwp: "MWp", gw: "GW", gwh: "GWh", kwh: "kWh" })[x] ?? x.toUpperCase()); return s[0].toUpperCase() + s.slice(1); };
    wadah.replaceChildren();
    tabel(wadah, { baris: rows, per: 10, label: L(b.judul), kolom: kolomTampil(rows).map((k) => {
      const angkaKah = rows.every((r) => r?.[k] == null || typeof r[k] === "number"), tahun = /tahun|year/.test(k);
      return { k, label: nama(k), num: angkaKah, v: (r) => (typeof r?.[k] === "number" ? r[k] : teksSel(r?.[k]) || null),
        f: (r) => { const x = teksSel(r?.[k]); return /^https?:\/\//.test(x) ? `<a href="${esc(x)}" target="_blank" rel="noopener noreferrer">${esc(new URL(x).hostname)}</a>` : esc(angkaKah && !tahun && x ? num(r[k], Number.isInteger(r[k]) ? 0 : 2) : /^[a-z]+([_-][a-z]+)*$/.test(x) ? (x[0].toUpperCase() + x.slice(1)).replace(/[_-]/g, " ") : x || "-"); } };
    }) });
    const kamus = await kamusUntuk(b.berkas, rows);
    if (kamus.length) wadah.insertAdjacentHTML("beforeend", `<details class="kdt-an kdt-kamus"><summary>${esc(t("kdt.kamus.t"))}</summary><div class="jm-gulir" tabindex="0"><table class="jm-tabel"><thead><tr><th>${esc(t("kdt.kamus.kolom"))}</th><th>${esc(t("kdt.kamus.arti"))}</th><th>${esc(t("kdt.kamus.satuan"))}</th></tr></thead><tbody>${kamus.map((r) => `<tr>${r.map((x) => `<td>${esc(x)}</td>`).join("")}</tr>`).join("")}</tbody></table></div></details>`);
  } catch { tampilGalat(wadah, () => { d.close(); bukaIsi(b); }); }
}
/* pelengkap: kamus gagal dimuat tidak menghalangi tabel atau unduhan */
const kamusUntuk = async (berkas, rows) => { try { const m = await import("/data_kamus.js"); return m.BERKAS_KAMUS.includes(berkas) ? m.kamusBerkas(await m.muatKamus(), berkas, rows, bahasa()) : []; } catch { return []; } };
/* tiap CSV membawa sumber, lisensi, dan tanggalnya; kumpulan utama juga arti kolomnya */
const kakiCsv = (b, kamus) => [
  [t("aksi.kutip.sumber"), [b.sumber.nama, b.sumber.url].filter(Boolean).join(" ")], [t("kdt.k.lisensi"), lisTeks(b)], [t("aksi.kutip.per"), b.dibangun ? tanggal(b.dibangun) : "-"],
  [t("tbl.diunduh"), tanggal(new Date().toISOString().slice(0, 10))], [t("tbl.tautan"), `${location.origin}/data/${b.berkas}`],
  ...(kamus.length ? [[], [t("kdt.kamus.kolom"), t("kdt.kamus.arti"), t("kdt.kamus.satuan")], ...kamus] : []),
];
let csvFn = null;
function pasangCsv() { // dipasang ulang sesudah tiap tabel baru agar terakhir berjalan dan menimpa CSV kolom mentah tabel
  const ex = $("katalog");
  if (csvFn) ex.removeEventListener("jm:csv", csvFn);
  csvFn = (e) => { e.detail.baris = [[t("kdt.k.berkas"), t("kdt.k.judul"), t("kdt.k.tema"), t("kdt.k.baris"), t("kdt.k.sumber"), t("kdt.k.dibangun"), t("kdt.k.lisensi"), t("kdt.k.halaman")], ...saring().map((b) => [b.berkas, L(b.judul), t("kdt.tema." + b.tema), b.baris ?? "", b.sumber.nama ?? "", b.dibangun ?? "", lisTeks(b), b.halaman.join(" ")])]; };
  ex.addEventListener("jm:csv", csvFn);
}
function isiTabel() {
  const a = saring();
  $("kdtN").textContent = t("kdt.hitung", { n: num(a.length), total: num(K.jumlah) });
  $("kdtHapus").hidden = !st.q && !st.tema;
  const wadah = document.createElement("div"); // wadah baru tiap saring: tanpa pendengar ganda pada tabel lama
  $("kdtTabel").replaceChildren(wadah);
  if (!a.length) { wadah.innerHTML = `<p class="jm-bantu">${esc(t("kdt.kosong"))}</p>`; return; }
  tabel(wadah, { baris: a, per: perLayar(10) < 10 ? 5 : 10, urut: { k: "berkas", arah: 1 }, label: t("kdt.kat.t"), kolom: [
    { k: "berkas", label: t("kdt.k.berkas"), v: (b) => L(b.judul), f: (b) => `<div class="kdt-brk"><b>${esc(L(b.judul))}</b><code>${esc(b.berkas)}</code><p>${esc(L(b.deskripsi))}</p></div>` },
    { k: "tema", label: t("kdt.k.tema"), tengah: true, v: (b) => t("kdt.tema." + b.tema), f: (b) => `<span class="kdt-tp">${ikon(ikTema(b.tema), 14)}${esc(t("kdt.tema." + b.tema))}</span>` },
    { k: "baris", label: t("kdt.k.baris"), num: true, v: (b) => b.baris, f: (b) => (b.baris == null ? `<span class="jm-bantu" title="${esc(t("kdt.k.tanpa_baris"))}">-</span>` : num(b.baris)) },
    { k: "sumber", label: t("kdt.k.sumber"), v: (b) => b.sumber.nama, f: (b) => (b.sumber.nama ? (b.sumber.url ? `<a href="${esc(b.sumber.url)}" target="_blank" rel="noopener noreferrer">${esc(b.sumber.nama)}</a>` : esc(b.sumber.nama)) : `<span class="jm-bantu" title="${esc(t("kdt.k.tanpa_sumber"))}">-</span>`) + lisHtml(b) },
    { k: "dibangun", label: t("kdt.k.dibangun"), tengah: true, v: (b) => b.dibangun, f: (b) => (b.dibangun ? esc(tanggal(b.dibangun)) : `<span class="jm-bantu">-</span>`) },
    { k: "halaman", label: t("kdt.k.halaman"), v: (b) => b.halaman.length, f: halHtml },
    { k: "unduh", label: t("kdt.k.unduh"), tengah: true, v: (b) => b.ukuran, f: unduhHtml },
  ] });
  pasangCsv();
}

function katalog() {
  $("kdtKat").innerHTML = seksi({ id: "katalog", ik: "tabel", topik: t("kdt.kat.t"), judul: t("kdt.kat.j", { n: num(K.jumlah) }), turunan: false, sub: t("kdt.kat.s"), csv: true, isi: `${utamaHtml()}${sarHtml()}<div id="kdtTabel"></div>` });
  isiTabel();
  const ex = $("katalog");
  pasangCsv();
  const ulang = debounce(() => isiTabel(), 150);
  ex.addEventListener("input", (e) => { if (e.target.id === "kdtQ") { st.q = e.target.value; ulang(); } });
  ex.addEventListener("click", async (e) => {
    const tm = e.target.closest("[data-tema]"), hp = e.target.closest("#kdtHapus"), c = e.target.closest("[data-csv]"), s = e.target.closest("[data-sit]"), li = e.target.closest("[data-isi]"), gr = e.target.closest("[data-grup]");
    if (tm) { st.tema = tm.dataset.tema; for (const b of ex.querySelectorAll("[data-tema]")) b.setAttribute("aria-pressed", String(b.dataset.tema === st.tema)); ulang(); }
    else if (hp) { st.q = ""; st.tema = ""; $("kdtQ").value = ""; for (const b of ex.querySelectorAll("[data-tema]")) b.setAttribute("aria-pressed", String(b.dataset.tema === "")); isiTabel(); }
    else if (gr) { st.q = gr.dataset.grup; $("kdtQ").value = st.q; isiTabel(); $("kdtQ").focus(); }
    else if (li) bukaIsi(K.berkas.find((x) => x.berkas === li.dataset.isi));
    else if (s) { const b = K.berkas.find((x) => x.berkas === s.dataset.sit); try { await navigator.clipboard.writeText(sitasi(b)); kabar(t("kdt.sit.disalin")); } catch { kabar(sitasi(b)); } }
    else if (c) {
      const b = K.berkas.find((x) => x.berkas === c.dataset.csv); c.disabled = true;
      try {
        const rows = rataUnduh(b.berkas, barisDari(await muatData(b.berkas), b.csv));
        const kamus = await kamusUntuk(b.berkas, rows);
        unduhBlob(new Blob([keCsv(rows, kakiCsv(b, kamus))], { type: "text/csv;charset=utf-8" }), b.berkas.replace(/\.json$/, "").replace(/\//g, "-") + ".csv");
      } catch { kabar(t("kdt.csv.gagal")); }
      c.disabled = false;
    }
  });
}

function sitasiBagian() {
  const b = K.berkas.find((x) => x.berkas === "kelistrikan.json") || K.berkas[0];
  $("kdtSit").innerHTML = seksi({ id: "sitasi", ik: "tag", topik: t("kdt.sit.t"), judul: t("kdt.sit.j"), turunan: false, sub: t("kdt.sit.s"), isi: `${narasi(t("kdt.sit.n"))}<div class="kdt-dua"><div><h3 class="kdt-sub">${esc(t("kdt.sit.fmt_t"))}</h3><p class="kdt-sit">${esc(t("kdt.sit.pola"))}</p></div><div><h3 class="kdt-sub">${esc(t("kdt.sit.contoh", { berkas: b.berkas }))}</h3><p class="kdt-sit">${esc(sitasi(b))}</p></div></div>${catatan(t("kdt.sit.c"))}` });
}

function kebijakan() {
  $("kdtKeb").innerHTML = seksi({ id: "kebijakan", ik: "perisai", topik: t("kdt.keb.t"), judul: t("kdt.keb.t"), turunan: false, isi: narasi(L(K.kebijakan)) });
}

function terkait() {
  const tautan = [["/akses-energi", "tek-listrik", "kdt.t.akses"], ["/dokumen-data", "pdf", "kdt.t.dok"], ["/desa-energi", "lokasi", "kdt.t.desa"], ["/metode", "metode", "kdt.t.metode"], ["/direktori?tampil=sistem_data", "csv", "kdt.t.sistem"]];
  $("kdtTer").innerHTML = seksi({ id: "terkait", ik: "tautan", topik: t("kdt.r.t"), judul: t("kdt.r.j"), turunan: false, sub: t("kdt.r.s"), isi: `<div class="kdt-terkait">${tautan.map(([h, ik, k]) => `<a class="jm-tbl" href="${h}">${ikon(ik, 16)}<span>${esc(t(k))}</span></a>`).join("")}</div>` });
}

function gambar() {
  document.title = t("kdt.judul_halaman");
  ubin();
  if (!$("kdtKat")) $("isi").innerHTML = `<div id="kdtKat"></div><div id="kdtSeg0"></div><div id="kdtRw0"></div><div id="kdtSit"></div><div id="kdtKeb"></div><div id="kdtTer"></div>`;
  katalog(); sitasiBagian(); kebijakan(); terkait();
  /* potret pelengkap: gagal dimuat = kartu galat di bagiannya saja, katalog tetap jalan */
  for (const [id, d, fn] of [["kdtSeg0", SEG, kesegaranBagian], ["kdtRw0", RW, riwayatBagian]]) { const el = $(id).cloneNode(false); $(id).replaceWith(el); if (d?.baris) fn(el, d); else tampilGalat(el, () => location.reload()); }
}

export async function pasang() {
  $("isi").innerHTML = hantuHtml(6);
  try { [K, , SEG, RW] = await Promise.all([muatData("katalog_data.json"), muatTeks("katalog"), muatData("kesegaran_publik.json").catch(() => null), muatData("riwayat_publik.json").catch(() => null)]); } catch (e) { tampilGalat($("isi"), () => location.reload()); return; }
  $("isi").replaceChildren();
  gambar();
  muatAnalisis().catch(() => {}); // pelengkap: gagal = kolom tanpa daftar analisis
  saatBahasa(() => { st.q = ""; st.tema = ""; gambar(); });
  if (location.hash) $(location.hash.slice(1))?.scrollIntoView();
}
