/* /admin: tab Isian data (docs/perencanaan/SISTEM-ISIAN.md §6). Antrean usulan dengan beda lama dan baru, isi langsung terbit, unggah CSV, riwayat.
   Server: GET /api/admin/isian, POST /api/admin/isian/:id, POST /api/isian, POST /api/isian/massal. Formulir dari /inti/isian/borang_isian.js.
   Riwayat = saringan status di tabel yang sama. INP: dialog terbuka seketika, beda lama dan baru menyusul lewat nanti(). */
import { t, ada, tanggal, tanggalDariUnix, jam } from "/i18n.js";
import { esc, api, nanti, hantuHtml, galatTeks, ikon, pesanHtml } from "/inti/umum.js";
import { kepalaTab, ubinKepala, keadaan, aman, semuaHalaman } from "/admin_umum.js";
import { pasangTabel } from "/admin_tabel.js";
import { SPEK, KELOMPOK, periksaIsian, tautanSah, cariJenis, jenisTerakhir, catatJenis } from "/inti/isian/spek.js";
import { pasangDraf } from "/inti/borang.js";
import { cariHtml } from "/inti/komponen.js";
import { uraiTempelan } from "/inti/tempel_tabel.js";
import * as borang from "/inti/isian/borang_isian.js";
import { templatCsv, periksaKepala, samakanKepala, barisIsian, MAKS_BARIS } from "/admin_isian_csv.js";

const { labelJenis, labelMedan, labelOpsi, nilaiTeks, nilaiSekarang, kirimIsian, galatKirimTeks, galatIsianTeks, pasangBorangIsian } = borang;
const STATUS = ["menunggu", "terbit", "ditolak", "ditarik"], BUKTI = ["klaim", "media", "kajian", "resmi"]; // sama dengan ISIAN_STATUS dan ISIAN_BUKTI di src/hak/isian.js
const PIL = { menunggu: "jm-pil-warn", terbit: "jm-pil-ok", ditolak: "jm-pil-bad", ditarik: "jm-pil-bad" };
const MAKS_CSV = 1024 * 1024; // batas badan POST /api/isian/massal
let nomor = 0;

const pilHtml = (s) => `<span class="jm-pil ${esc(PIL[s] || "")}">${esc(t("is.s." + s))}</span>`;
const tglHtml = (d) => (d ? `${esc(tanggal(tanggalDariUnix(d)))}<small>${esc(jam(d))}</small>` : "-");
const tglTeks = (d) => (d ? `${tanggal(tanggalDariUnix(d))} ${jam(d)}` : "");
const medanIsi = (r) => (SPEK.get(r.jenis)?.medan || []).filter((m) => m.jenis !== "gambar" && Object.hasOwn(r.isi, m.nama));
const LUAR = { sasaran: "ais.csv.sasaran", sumber_url: "is.b.sumber", catatan: "is.b.catatan" };
/** Nama medan dari pemeriksa (spek, kepala CSV, atau server) menjadi label. Medan spek menang atas kolom luar bernama sama. */
function labelGalat(spek, medan) {
  const polos = medan.replace(/^_/, "");
  return medan && (medan.startsWith("_") || !spek.medan.some((m) => m.nama === medan)) && LUAR[polos] ? t(LUAR[polos]) : medan ? labelMedan(medan) : "";
}
const galatTeksIsian = (kode) => (ada("ais.g." + kode) ? t("ais.g." + kode) : galatIsianTeks(kode));
const galatBarisTeks = (spek, g) => [labelGalat(spek, g.medan), galatTeksIsian(g.kode)].filter(Boolean).join(": ");
function judulIsian(r) {
  let j;
  try { j = SPEK.get(r.jenis)?.judul(r.isi); } catch (e) { /* pembetulan hanya memuat medan yang berubah */ }
  return String(j || r.sasaran || "#" + r.id);
}
/** Alamat entri di situs, hanya bila spek.rinci jelas sebuah awalan. */
function tautEntri(r) {
  const rinci = SPEK.get(r.jenis)?.rinci, id = r.cara === "ubah" ? r.sasaran : r.status === "terbit" ? "isian-" + r.id : null;
  return rinci && id && /[/=-]$/.test(rinci) ? rinci + encodeURIComponent(id) : "";
}
/** POST yang membawa pulang rinci per medan atau per baris; api() membuangnya. Melempar { kode, status, rinci } seperti kirimIsian. */
async function minta(jalur, badan) {
  const r = await fetch(jalur, { method: "POST", credentials: "same-origin", headers: { "x-pb": "1", "content-type": "application/json" }, body: JSON.stringify(badan) }).catch(() => null);
  const d = r && (await r.json().catch(() => null));
  if (!r?.ok) throw { kode: r ? (typeof d?.kode === "string" ? d.kode : r.status === 409 ? "konflik" : "umum") : "jaringan", status: r?.status ?? 0, rinci: Array.isArray(d?.rinci) ? d.rinci : [] };
  return d;
}

/** Dialog formulir isian. kirim({ isi, sumber_url, catatan, berkas }) melempar { kode, rinci } bila ditolak; dialog menutup bila berhasil.
    Bila borang_isian.js mengekspor borangIsian, itu yang dipakai; yang di bawah hanya membungkus pasangBorangIsian ke dalam dialog. */
export { SPEK, borang }; // dipakai tab Koreksi, supaya spek dan kamusnya hanya punya satu pintu malas
export function bukaBorangIsian(o) {
  if (borang.borangIsian) return borang.borangIsian(o);
  const { kode, cara = "baru", nilai = {}, sumber_url = "", catatan = "", kirim } = o;
  const d = document.createElement("dialog"), id = "ai" + ++nomor;
  d.className = "jm-dlg bo-dlg"; d.setAttribute("aria-labelledby", id);
  d.innerHTML = `<form class="jm-form" novalidate><h2 id="${esc(id)}">${esc(t(cara === "ubah" ? "ais.borang.ubah" : "ais.borang.baru", { jenis: labelJenis(kode) }))}</h2><div data-isi></div><div class="bo-status" aria-live="polite"></div>
    <div class="jm-aksi"><button type="submit" class="jm-tbl jm-tbl-utama">${ikon("centang", 16)}<span>${esc(t("ais.borang.kirim"))}</span></button><button type="button" class="jm-tbl" data-tutup>${esc(t("jm.batal"))}</button></div></form>`;
  const b = pasangBorangIsian(d.querySelector("[data-isi]"), kode, { cara, nilai }), st = d.querySelector(".bo-status"), tbl = d.querySelector("[type=submit]");
  d.querySelector("[name=_sumber_url]").value = sumber_url; d.querySelector("[name=_catatan]").value = catatan;
  let draf;
  d.addEventListener("click", (e) => { if (e.target.closest("[data-tutup]")) { draf.buang(); d.close(); } });
  d.addEventListener("close", () => d.remove());
  d.addEventListener("submit", async (e) => {
    e.preventDefault();
    const v = b.baca();
    if (!v) { st.innerHTML = b.umum().length ? pesanHtml("galat", b.umum()[0]) : ""; return; }
    tbl.disabled = true; tbl.setAttribute("aria-busy", "true"); st.innerHTML = "";
    try { await kirim(v); draf.buang(); d.close(); }
    catch (g) { const lain = g.rinci?.length ? b.tandai(g.rinci) : []; st.innerHTML = pesanHtml("galat", lain[0] || galatKirimTeks(g)); }
    finally { tbl.disabled = false; tbl.removeAttribute("aria-busy"); }
  });
  document.body.append(d); d.showModal();
  draf = pasangDraf(d, `isian:${kode}:${cara}:${o.sasaran ?? ""}`);
  if (draf.pulih) st.innerHTML = pesanHtml("info", t("bo.draf_pulih"));
  return d;
}

export function panelIsian(panel) {
  const S = { baris: [], ctl: null, pilih: null, csv: null };
  let tabel = null, tabelCsv = null;
  const opsiJenisHtml = (kode) => `<option value="${esc(kode)}">${esc(labelJenis(kode))}</option>`;
  const grupHtml = (judul, kode) => (kode.length ? `<optgroup label="${esc(judul)}">${kode.map((k) => opsiJenisHtml(k)).join("")}</optgroup>` : "");
  const jenisHtml = (q = "") => {
    const cocok = cariJenis(q, labelJenis);
    return (q ? "" : grupHtml(t("isd.terakhir"), jenisTerakhir(localStorage))) + KELOMPOK.map((k) => grupHtml(t("is.k." + k.kode), cocok.filter((x) => SPEK.get(x).kelompok === k.kode))).join("");
  };
  panel.innerHTML = `${kepalaTab("tabel", "ais.ey", "ais.j", "ais.d")}
    ${cariHtml({ id: "aiCari", label: t("isd.cari_jenis") })}
    <div class="jm-medan"><label for="aiJenis">${esc(t("ais.jenis"))}</label><select class="jm-pilih" data-ikon="daftar" id="aiJenis" aria-describedby="aiJenisB">${jenisHtml()}</select><p class="jm-bantu" id="aiJenisB">${esc(t("ais.jenis.d"))}</p></div>
    <div class="jm-aksi"><button type="button" class="jm-tbl jm-tbl-utama" data-aksi="isi">${ikon("tambah", 16)}${esc(t("ais.isi_langsung"))}</button><button type="button" class="jm-tbl" data-aksi="csv">${ikon("unggah", 16)}${esc(t("ais.csv.buka"))}</button>
      <dialog class="jm-dlg bo-dlg" id="aiTinjau" aria-labelledby="aiTinjauJ"></dialog><dialog class="jm-dlg bo-dlg" id="aiCsv" aria-labelledby="aiCsvJ"></dialog></div>
    <div id="aiPesan" aria-live="polite"></div><div id="aiDaftar" aria-live="polite"></div>`; // dialog bukan anak langsung panel: .jm-adm-panel>* menghapus margin yang menengahkannya
  const $ = (i) => panel.querySelector("#" + i), dlg = $("aiTinjau"), dlgCsv = $("aiCsv");
  const kabar = (jenis, teks) => { $("aiPesan").innerHTML = teks ? pesanHtml(jenis, teks) : ""; };
  const jenisKini = () => $("aiJenis").value;
  $("aiCari").addEventListener("input", (e) => {
    const s = $("aiJenis"), lama = s.value, q = e.target.value.trim();
    s.innerHTML = jenisHtml(cariJenis(q, labelJenis).length ? q : ""); // tanpa hasil: daftar penuh, bukan daftar kosong
    s.value = [...s.options].some((o) => o.value === lama) ? lama : s.options[0].value;
  });

  panel.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-aksi]"), a = b?.dataset.aksi;
    if (!a) return;
    if (a === "ulang") muat();
    else if (a === "isi") { catatJenis(localStorage, jenisKini()); isiLangsung(); }
    else if (a === "csv") { catatJenis(localStorage, jenisKini()); bukaCsv(); }
    else if (a === "tinjau") tinjau(S.baris.find((r) => String(r.id) === b.dataset.id));
    else if (a === "tutup") b.closest("dialog").close();
    else if (a === "templat") unduhTemplat();
    else if (a === "kirim-csv") kirimCsv(b);
    else if (a === "sunting") sunting();
    else if (["terbit", "tolak", "tarik"].includes(a)) putus(a);
  });
  let tunda = 0;
  dlgCsv.addEventListener("change", (e) => { if (e.target.id === "aiCsvBerkas") bacaCsv(e.target.files[0]); });
  dlgCsv.addEventListener("input", (e) => {
    if (e.target.id !== "aiCsvTempel") return;
    clearTimeout(tunda);
    dlgCsv.querySelector('[data-aksi="kirim-csv"]').disabled = true; // baris lama tidak boleh terkirim selagi teksnya berubah
    tunda = setTimeout(() => { $("aiCsvBerkas").value = ""; olahCsv(e.target.value); }, 400);
  });
  muat();

  /* ---------------- antrean dan riwayat ---------------- */
  async function muat() {
    if (S.ctl) S.ctl.abort();
    S.ctl = new AbortController();
    if (!tabel) $("aiDaftar").innerHTML = hantuHtml(5);
    try {
      const d = await Promise.all(STATUS.map((x) => semuaHalaman((hal) => `/api/admin/isian?status=${x}&hal=${hal}`, { signal: S.ctl.signal })));
      S.baris = d.flatMap((y) => y.baris);
    } catch (e) { if (e.name === "AbortError") return; tabel = null; $("aiDaftar").innerHTML = keadaan(e.kode || "umum"); return; }
    nanti(gambar);
  }
  const ubahHtml = (r) => `${esc(medanIsi(r).map((m) => labelMedan(m.nama)).join(", ") || "-")}${r.berkas.length ? `<small>${esc(t("ais.n_gambar", { n: r.berkas.length }))}</small>` : ""}`;
  const entriHtml = (r) => `<b>${esc(judulIsian(r))}</b><small>${esc(t("is.c." + r.cara))}</small>`;
  const aksiHtml = (r) => `<button type="button" class="jm-tbl jm-tbl-kecil${esc(r.status === "menunggu" ? " jm-tbl-utama" : "")}" data-aksi="tinjau" data-id="${esc(r.id)}">${ikon(r.status === "menunggu" ? "centang" : "info", 16)}${esc(t(r.status === "menunggu" ? "ais.tinjau" : "ais.lihat"))}</button>`;
  function gambar() {
    const el = $("aiDaftar"); if (!el) return;
    ubinKepala(panel, STATUS.slice(0, 3).map((x, i) => ({ ikon: ["lonceng", "centang", "silang"][i], nilai: S.baris.filter((r) => r.status === x).length, label: t("is.s." + x) })));
    if (tabel) { tabel.perbarui(S.baris); return; }
    tabel = pasangTabel(el, { baris: S.baris, per: 25, cari: true, url: true, csv: { nama: "isian" }, kosong: "ais.kosong", satuan: "jm.pag.u.data", pilAwal: [["status", "menunggu"]], awal: { k: "waktu", arah: -1 }, kolom: [
      { k: "jenis", judul: t("ais.c.jenis"), saring: true, label: labelJenis, tampil: (r) => esc(labelJenis(r.jenis)) },
      { k: "entri", judul: t("ais.c.entri"), nilai: judulIsian, teks: (r) => `${judulIsian(r)} ${t("is.c." + r.cara)}`, tampil: entriHtml },
      { k: "ubah", judul: t("ais.c.medan"), urut: false, teks: (r) => medanIsi(r).map((m) => `${labelMedan(m.nama)} ${nilaiTeks(m, r.isi[m.nama])}`).join(" "), tampil: ubahHtml },
      { k: "pengusul", judul: t("ais.c.pengusul"), tampil: (r) => esc(r.pengusul || "-") },
      { k: "waktu", judul: t("ais.c.waktu"), num: true, kls: "jm-nowrap", nilai: (r) => r.dibuat || null, teks: (r) => tglTeks(r.dibuat), tampil: (r) => tglHtml(r.dibuat) },
      { k: "status", judul: t("ais.c.status"), saring: true, label: (v) => t("is.s." + v), tampil: (r) => pilHtml(r.status) },
      { k: "aksi", judul: t("admin.k.aksi"), urut: false, cari: false, csv: false, nilai: () => null, tampil: aksiHtml },
    ] });
  }

  /* ---------------- tinjau: beda lama dan baru, putusan ---------------- */
  const selHtml = (label, isi, kls = "") => `<td data-l="${esc(label)}"${kls ? ` class="${esc(kls)}"` : ""}>${esc(isi)}</td>`;
  function bedaHtml(r, lama) {
    const m = medanIsi(r), kepala = lama ? [t("ais.b.medan"), t("ais.b.sekarang"), t("ais.b.usulan")] : [t("ais.b.medan"), t("ais.b.isi")];
    return `<div class="jm-gulir" tabindex="0" role="region" aria-label="${esc(t("ais.b.judul"))}"><table class="jm-tabel" data-urut="tidak"><thead><tr>${kepala.map((k) => `<th scope="col">${esc(k)}</th>`).join("")}</tr></thead>
      <tbody>${m.map((x) => `<tr><th scope="row">${esc(labelMedan(x.nama))}</th>${lama ? selHtml(kepala[1], nilaiTeks(x, lama[x.nama])) : ""}${selHtml(kepala.at(-1), nilaiTeks(x, r.isi[x.nama]), lama ? "jm-adm-usul" : "")}</tr>`).join("")}</tbody></table></div>`;
  }
  function tinjau(r) {
    if (!r) return;
    S.pilih = { r, lama: null };
    const u = aman(r.sumber_url), entri = tautEntri(r), menunggu = r.status === "menunggu";
    dlg.innerHTML = `<div class="jm-form"><h2 id="aiTinjauJ">${esc(judulIsian(r))}</h2>
      <p>${pilHtml(r.status)} <span class="jm-pil">${esc(t("is.c." + r.cara))}</span> <span class="jm-pil">${esc(labelJenis(r.jenis))}</span></p>
      <div id="aiBeda">${r.cara === "ubah" && menunggu ? hantuHtml(3) : bedaHtml(r, null)}</div>
      ${r.berkas.length ? `<p><b>${esc(t("ais.gambar"))}:</b> ${r.berkas.map((b, i) => `<a href="${esc(b)}" target="_blank" rel="noopener">${esc(t("ais.gambar_n", { n: i + 1 }))}</a>`).join(", ")}</p>` : ""}
      <p><b>${esc(t("ais.c.sumber"))}:</b> ${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(u.replace(/^https?:\/\/(www\.)?/, "").slice(0, 80))}</a>` : "-"}</p>
      ${r.catatan ? `<p><b>${esc(t("is.b.catatan"))}:</b> ${esc(r.catatan)}</p>` : ""}
      <p><b>${esc(t("ais.c.pengusul"))}:</b> ${esc(r.pengusul || "-")}, ${esc(tglTeks(r.dibuat))}</p>
      ${r.diputus ? `<p><b>${esc(t("ais.pemutus"))}:</b> ${esc(r.pemutus || "-")}, ${esc(tglTeks(r.diputus))}${r.alasan ? `. ${esc(r.alasan)}` : ""}</p>` : ""}
      ${entri ? `<p><a href="${esc(entri)}" target="_blank" rel="noopener">${esc(t("ais.buka_entri"))}</a></p>` : ""}
      ${menunggu ? `<div class="jm-medan"><label for="aiBukti">${esc(t("ais.bukti"))}</label><select class="jm-pilih" data-ikon="perisai" id="aiBukti" aria-describedby="aiBuktiB">${BUKTI.map((b) => `<option value="${esc(b)}"${b === r.bukti ? " selected" : ""}>${esc(t("ais.bukti." + b))}</option>`).join("")}</select><p class="jm-bantu" id="aiBuktiB">${esc(t("ais.bukti.d"))}</p></div>` : ""}
      ${menunggu || r.status === "terbit" ? `<div class="jm-medan"><label for="aiAlasan">${esc(t(menunggu ? "ais.alasan_tolak" : "ais.alasan_tarik"))}</label><textarea class="jm-isian" id="aiAlasan" rows="3" maxlength="500"></textarea></div>` : ""}
      <div id="aiTinjauP" aria-live="polite"></div>
      <div class="jm-aksi">${menunggu ? `<button type="button" class="jm-tbl jm-tbl-utama" data-aksi="terbit">${ikon("centang", 16)}${esc(t("ais.terbitkan"))}</button><button type="button" class="jm-tbl" data-aksi="sunting">${ikon("ubah", 16)}${esc(t("ais.sunting"))}</button><button type="button" class="jm-tbl jm-tbl-bahaya" data-aksi="tolak">${ikon("silang", 16)}${esc(t("ais.tolak"))}</button>`
        : r.status === "terbit" ? `<button type="button" class="jm-tbl jm-tbl-bahaya" data-aksi="tarik">${ikon("blokir", 16)}${esc(t("ais.tarik"))}</button>` : ""}<button type="button" class="jm-tbl" data-aksi="tutup">${esc(t("jm.tutup"))}</button></div></div>`;
    dlg.showModal();
    if (r.cara === "ubah" && menunggu) nanti(async () => {
      let lama = null, gagal = false;
      try { lama = await nilaiSekarang(r.jenis, r.sasaran); } catch (e) { gagal = true; }
      if (S.pilih?.r !== r || !dlg.open) return;
      S.pilih.lama = lama;
      if (lama) $("aiTinjauJ").textContent = judulIsian({ ...r, isi: { ...lama, ...r.isi } });
      $("aiBeda").innerHTML = (lama ? "" : pesanHtml("galat", t(gagal ? "ais.lama_gagal" : "ais.sasaran_hilang"))) + bedaHtml(r, lama);
    });
  }
  const pesanTinjau = (teks) => { $("aiTinjauP").innerHTML = teks ? pesanHtml("galat", teks) : ""; };
  const galatPutus = (e) => (e.kode === "usulan_berubah" ? t("ais.berubah") : e.status === 409 ? t("ais.sudah_diputus") : e.kode === "isian_salah" ? t("ais.alasan_salah") : e.kode === "fitur_belum_aktif" ? t("adm.belum_aktif") : galatTeks(e.kode || "umum"));
  async function putus(aksi) {
    const { r } = S.pilih, alasan = $("aiAlasan")?.value.trim() || "";
    if (aksi !== "terbit" && alasan.length < 5) { pesanTinjau(t("ais.alasan_wajib")); $("aiAlasan").focus(); return; }
    const tombol = [...dlg.querySelectorAll("button[data-aksi]")];
    for (const b of tombol) b.disabled = true;
    pesanTinjau("");
    try {
      await api(`/api/admin/isian/${encodeURIComponent(r.id)}`, { metode: "POST", badan: aksi === "terbit" ? { aksi, revisi: r.revisi, bukti: $("aiBukti").value } : { aksi, alasan } });
      dlg.close(); kabar("ok", t("ais.ok." + aksi)); muat();
    } catch (e) {
      if (e.kode === "usulan_berubah") { dlg.close(); kabar("galat", galatPutus(e)); muat(); return; } // buka lagi untuk melihat isi terbaru
      for (const b of tombol) b.disabled = false; pesanTinjau(galatPutus(e));
    }
  }
  /* Admin membetulkan usulan lalu menerbitkannya. Pembetulan dibuka dengan nilai yang sekarang tampil ditimpa usulan; server menyimpan bedanya saja. */
  function sunting() {
    const { r, lama } = S.pilih, bukti = $("aiBukti").value;
    dlg.close();
    bukaBorangIsian({ kode: r.jenis, cara: r.cara, sasaran: r.sasaran, nilai: { ...lama, ...r.isi }, sumber_url: r.sumber_url, catatan: r.catatan || "",
      kirim: async (d) => {
        try {
          await minta(`/api/admin/isian/${encodeURIComponent(r.id)}`, { aksi: "terbit", revisi: r.revisi, isi: d.isi, bukti });
          kabar("ok", t("ais.ok.terbit"));
        } catch (e) { if (e.kode !== "usulan_berubah") throw e; kabar("galat", t("ais.berubah")); }
        muat();
      } });
  }

  /* ---------------- isi langsung terbit ---------------- */
  function isiLangsung() {
    const kode = jenisKini();
    if (SPEK.get(kode).hanyaUbah) return location.assign("/isi-data?jenis=" + kode); // hanya pembetulan: pilih dulu entrinya
    bukaBorangIsian({ kode, cara: "baru", sasaran: null, nilai: {},
      kirim: async (d) => {
        const r = await kirimIsian({ jenis: kode, cara: "baru", isi: d.isi, sumber_url: d.sumber_url, catatan: d.catatan, terbit: true }, d.berkas || []);
        kabar(r.berkasGagal ? "galat" : "ok", t(r.berkasGagal ? "ais.gambar_gagal" : "ais.ok.terbit")); muat();
      } });
  }

  /* ---------------- unggah CSV ---------------- */
  const spekCsv = () => SPEK.get(S.csv.kode);
  function bukaCsv() {
    const kode = jenisKini(), spek = SPEK.get(kode);
    S.csv = { kode, baris: [] }; tabelCsv = null;
    const opsi = (m) => (m.opsi ? m.opsi.join(" | ") : "");
    dlgCsv.innerHTML = `<div class="jm-form"><h2 id="aiCsvJ">${esc(t("ais.csv.j", { jenis: labelJenis(kode) }))}</h2><p class="jm-bantu">${esc(t("ais.csv.d", { n: MAKS_BARIS }))}</p>
      <div class="jm-aksi"><button type="button" class="jm-tbl" data-aksi="templat">${ikon("csv", 16)}${esc(t("ais.csv.templat"))}</button></div>
      <details><summary>${esc(t("ais.csv.kolom"))}</summary><div class="jm-gulir" tabindex="0" role="region" aria-label="${esc(t("ais.csv.kolom"))}"><table class="jm-tabel" data-urut="tidak"><thead><tr>${["ais.csv.k.kolom", "ais.b.medan", "ais.csv.k.jenis", "ais.csv.k.pilihan"].map((k) => `<th scope="col">${esc(t(k))}</th>`).join("")}</tr></thead>
        <tbody>${spek.medan.filter((m) => m.jenis !== "gambar").map((m) => `<tr><th scope="row"><code>${esc(m.nama)}</code></th>${selHtml(t("ais.b.medan"), labelMedan(m.nama) + (m.wajib ? ` (${t("ais.csv.wajib")})` : ""))}${selHtml(t("ais.csv.k.jenis"), t("ais.csv.t." + m.jenis))}${selHtml(t("ais.csv.k.pilihan"), opsi(m))}</tr>`).join("")}</tbody></table></div></details>
      <div class="jm-medan"><label for="aiCsvBerkas">${esc(t("ais.csv.berkas"))}</label><input class="jm-isian" type="file" id="aiCsvBerkas" accept=".csv,text/csv" aria-describedby="aiCsvB"><p class="jm-bantu" id="aiCsvB">${esc(t("ais.csv.berkas.d"))}</p></div>
      <div class="jm-medan"><label for="aiCsvTempel">${esc(t("ais.csv.tempel"))}</label><textarea class="jm-isian" id="aiCsvTempel" rows="5" spellcheck="false" aria-describedby="aiCsvTB"></textarea><p class="jm-bantu" id="aiCsvTB">${esc(t("ais.csv.tempel.d"))}</p></div>
      <div id="aiCsvP" aria-live="polite"></div><div id="aiCsvHasil"></div>
      <label class="jm-cek bo-cek"><input type="checkbox" id="aiCsvTerbit"><span>${esc(t("ais.csv.terbit"))}</span></label>
      <div class="jm-aksi"><button type="button" class="jm-tbl jm-tbl-utama" data-aksi="kirim-csv" disabled>${ikon("unggah", 16)}<span>${esc(t("ais.csv.kirim"))}</span></button><button type="button" class="jm-tbl" data-aksi="tutup">${esc(t("jm.tutup"))}</button></div></div>`;
    dlgCsv.showModal();
  }
  function unduhTemplat() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([templatCsv(spekCsv())], { type: "text/csv;charset=utf-8" }));
    a.download = `isian-${S.csv.kode}.csv`; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const pesanCsv = (jenis, teks) => { $("aiCsvP").innerHTML = teks ? pesanHtml(jenis, teks) : ""; };
  async function bacaCsv(f) {
    const tempel = $("aiCsvTempel");
    if (f) tempel.value = "";
    if (f && f.size > MAKS_CSV) { olahCsv(""); return pesanCsv("galat", t("ais.csv.besar")); }
    olahCsv(f ? await f.text().catch(() => "\n") : "");
  }
  /* berkas CSV dan tempelan dari Excel/Sheets lewat jalur yang sama */
  function olahCsv(teks) {
    const tbl = dlgCsv.querySelector('[data-aksi="kirim-csv"]'), spek = spekCsv();
    S.csv.baris = []; tbl.disabled = true; tabelCsv = null; $("aiCsvHasil").replaceChildren(); pesanCsv("ok", "");
    if (!teks) return;
    if (teks.length > MAKS_CSV) return pesanCsv("galat", t("ais.csv.besar"));
    $("aiCsvHasil").innerHTML = hantuHtml(3);
    nanti(() => {
      $("aiCsvHasil").replaceChildren();
      const [mentah, ...isi] = uraiTempelan(teks), labelKolom = (n) => (n[0] === "_" ? t(LUAR[n.slice(1)]) : labelMedan(n));
      const kepala = mentah && samakanKepala(spek, mentah, labelKolom), salahKepala = kepala ? periksaKepala(spek, kepala) : [];
      if (!isi.length) return pesanCsv("galat", t("ais.csv.kosong"));
      if (salahKepala.length) return pesanCsv("galat", t("ais.csv.kepala", { daftar: salahKepala.map((g) => `${g.medan} (${galatTeksIsian(g.kode)})`).join(", ") }));
      if (isi.length > MAKS_BARIS) return pesanCsv("galat", t("ais.csv.banyak", { n: isi.length, maks: MAKS_BARIS }));
      S.csv.baris = isi.map((sel, i) => {
        const usul = barisIsian(spek, kepala, sel, labelOpsi), galat = [...periksaIsian(S.csv.kode, usul.isi, usul.cara).galat];
        if (!tautanSah(usul.sumber_url)) galat.push({ medan: "_sumber_url", kode: usul.sumber_url ? "tautan" : "wajib" });
        return { id: i + 1, usul, galat };
      });
      gambarCsv();
    });
  }
  function gambarCsv() {
    const b = S.csv.baris, salah = b.filter((x) => x.galat.length).length, spek = spekCsv();
    pesanCsv(salah ? "galat" : "ok", t(salah ? "ais.csv.salah" : "ais.csv.siap", { n: b.length, salah }));
    dlgCsv.querySelector('[data-aksi="kirim-csv"]').disabled = salah > 0;
    const keadaanHtml = (x) => (x.galat.length ? `<span class="jm-pil jm-pil-bad">${esc(t("ais.csv.perlu"))}</span><small>${esc(x.galat.map((g) => galatBarisTeks(spek, g)).join("; "))}</small>` : `<span class="jm-pil jm-pil-ok">${esc(t("ais.csv.ok_baris"))}</span>`);
    if (tabelCsv) { tabelCsv.perbarui(b); return; }
    tabelCsv = pasangTabel($("aiCsvHasil"), { baris: b, per: 10, satuan: "jm.pag.u.data", awal: { k: "keadaan", arah: -1 }, kolom: [
      { k: "id", judul: t("ais.csv.c.baris"), num: true, nilai: (x) => x.id + 1 }, // baris 1 di berkas adalah kepala
      { k: "entri", judul: t("ais.c.entri"), nilai: (x) => judulIsian({ jenis: S.csv.kode, isi: x.usul.isi, sasaran: x.usul.sasaran, id: x.id }), tampil: (x) => `${esc(judulIsian({ jenis: S.csv.kode, isi: x.usul.isi, sasaran: x.usul.sasaran, id: x.id }))}<small>${esc(t("is.c." + x.usul.cara))}</small>` },
      { k: "keadaan", judul: t("ais.csv.c.keadaan"), nilai: (x) => x.galat.length, tampil: keadaanHtml },
    ] });
  }
  async function kirimCsv(tbl) {
    const b = S.csv.baris, terbit = $("aiCsvTerbit").checked;
    tbl.disabled = true; tbl.setAttribute("aria-busy", "true"); pesanCsv("ok", "");
    try {
      const r = await minta("/api/isian/massal", { jenis: S.csv.kode, baris: b.map((x) => x.usul), terbit });
      dlgCsv.close(); kabar("ok", t(terbit ? "ais.csv.ok_terbit" : "ais.csv.ok_tunggu", { n: r.jumlah })); muat();
    } catch (e) {
      const perBaris = e.rinci.filter((g) => b[g.baris - 1]);
      if (perBaris.length) { for (const x of b) x.galat = perBaris.filter((g) => g.baris === x.id); gambarCsv(); } // server menolak semuanya bila satu baris salah
      else { pesanCsv("galat", galatKirimTeks(e)); tbl.disabled = false; }
    } finally { tbl.removeAttribute("aria-busy"); }
  }
}
