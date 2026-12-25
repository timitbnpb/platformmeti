/* /proyek tab Peringatan (G45-508; ALUR gelombang 4 §5): proyek yang DIDUGA macet, urut skor. Skor dan kelas dari potret /data/proyek_macet.json
   (pipa proyek_macet.mjs, rumus inti/macet_rumus.js); layar tidak menghitung ulang. Putusan kurator dari /api/macet/tinjauan: abaikan dan selesai
   menyembunyikan baris, pantau menambah pil. Bobot dan ambang berstatus Hipotesis (KPV gelombang 4 §3): kata "diduga" dan label Hipotesis wajib tampil.
   INP: pilihan dan nomor halaman berubah seketika; tabel digambar lewat nanti() (admin_tabel.js). */
import { t, angka, tanggal, bahasaData } from "/i18n.js";
import { api, esc, ikon, nanti, galatHtml, hantuHtml } from "/inti/umum.js";
import { khUbinHtml } from "/inti/kh.js";
import { buktiHtml } from "/inti/bukti.js";
import { pilTek as pilTekHtml } from "/inti/ikon_tek.js";
import { pasangTabel } from "/admin_tabel.js";
import { KOMPONEN_MACET, KELAS_MACET, BOBOT_MACET, BATAS_KELAS } from "/inti/macet_rumus.js";

const PIL = { normal: "jm-pil-ok", waspada: "jm-pil-warn", tinggi: "jm-pil-bad", kritis: "jm-pil-bad" };
let potret = null;
/** Potret dimuat sekali; gagal = dibuang supaya bisa dicoba lagi. */
export const muatMacet = () => (potret ??= fetch("/data/proyek_macet.json").then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).catch((e) => { potret = null; throw e; }));
/** Hasil uji balik skor (analisis_macet.json + teks_macet.json), dimuat hanya saat tab dibuka; gagal = catatan tidak tampil. */
const muatUji = () => Promise.all(["analisis_macet", "teks_macet"].map((n) => fetch(`/data/${n}.json`).then((r) => (r.ok ? r.json() : Promise.reject())))).then(([a, teks]) => ({ u: a.uji, teks })).catch(() => null);
export function ujiHtml(uji, bahasa) {
  const u = uji?.u, teks = u && (uji.teks[bahasa] || uji.teks.id), k = teks?.["uji." + u.vonis];
  if (!k) return "";
  const isi = { k: u.k, bisa: u.burukTernilai, kena: u.skor.kena, ditandai: u.skor.ditandai };
  return `<p class="mc-asal mc-uji">${ikon("peringatan", 16)}<span>${esc(k.replace(/\{(\w+)\}/g, (_, n) => angka(isi[n] ?? 0)))} <a href="/analisis-lima?a=macet">${esc(teks["uji.rinci"])}</a></span></p>`;
}
export const skorTeks = (s) => angka(s, { desimal: 2 });
/** Pil kelas bertulisan "Diduga macet: <kelas>" (bukan warna saja). normal = "Belum ada tanda macet". */
export const pilKelasHtml = (kelas) => `<span class="jm-pil ${PIL[kelas] || "jm-pil-mati"}">${esc(kelas === "normal" ? t("mc.kelas.normal") : t("mc.diduga", { kelas: t("mc.kelas." + kelas) }))}</span>`;
export const komponenHtml = (k) => `<dl class="mc-komp">${KOMPONEN_MACET.map((x) => `<div><dt>${esc(t("mc.komp." + x))}</dt><dd>${k?.[x] === null || k?.[x] === undefined ? `<span class="mc-kosong">${esc(t("mc.tanpa_data"))}</span>` : esc(skorTeks(k[x]))}</dd></div>`).join("")}</dl>`;
export const caraHtml = (meta) => {
  const w = meta?.bobot || BOBOT_MACET, a = meta?.ambang || BATAS_KELAS;
  return `<details class="jm-ex mc-cara" open><summary class="jm-ex-hd"><div class="jm-ex-teks"><span class="jm-ex-ey">${ikon("metode", 14)}${esc(t("mc.cara.ey"))}</span><h3 class="jm-ex-j">${esc(t("mc.cara.j"))}</h3><p class="jm-ex-sub">${esc(t("mc.cara.sub"))} ${buktiHtml("hipotesis", { tag: "span" })}</p></div></summary>
    <div class="jm-ex-bd"><ol class="mc-langkah"><li>${esc(t("mc.cara.1"))}</li><li>${esc(t("mc.cara.2"))}</li><li>${esc(t("mc.cara.3", { a: skorTeks(a[0]), b: skorTeks(a[1]), c: skorTeks(a[2]) }))}</li></ol>
    <dl class="mc-bobot">${KOMPONEN_MACET.map((x) => `<div><dt>${esc(t("mc.komp." + x))}</dt><dd>${esc(angka(w[x] * 100))}%</dd><dd class="mc-bobot-d">${esc(t("mc.komp_d." + x))}</dd></div>`).join("")}</dl>
    <p class="mc-batas">${ikon("info", 16)}<span>${esc(t("mc.cara.batas"))}</span></p></div></details>`;
};

/** Pil di profil proyek (/p/<id>): hanya bila proyek dinilai dan kelasnya di atas normal, serta kurator tidak mengabaikan atau menutupnya. */
export async function pilMacetProfil(id) {
  try {
    const [d, tj] = await Promise.all([muatMacet(), api("/api/macet/tinjauan").catch(() => ({ baris: [] }))]);
    const r = d.baris.find((x) => x.id === id), p = tj.baris.find((x) => x.proyek_id === id)?.putusan;
    if (!r || r.kelas === "normal" || p === "abaikan" || p === "selesai") return "";
    return `<p class="mc-profil"><a class="mc-profil-a" href="/proyek#peringatan">${pilKelasHtml(r.kelas)}</a>${buktiHtml("hipotesis")}<span class="jm-bantu">${esc(t("mc.profil", { skor: skorTeks(r.skor), tgl: tanggal(d.dibangun_pada) }))}</span></p>`;
  } catch { return ""; }
}

export async function pasang(panel = document.getElementById("pnMacet")) {
  if (!panel || panel.dataset.siap) return;
  panel.dataset.siap = "1";
  const S = { d: null, putusan: new Map(), saring: "peringatan" };
  panel.innerHTML = hantuHtml(5);
  const tampil = () => S.d.baris.filter((r) => {
    const p = S.putusan.get(r.id);
    if (p === "abaikan" || p === "selesai") return false;
    return S.saring === "semua" ? true : S.saring === "peringatan" ? r.kelas !== "normal" : r.kelas === S.saring;
  });
  function daftar() {
    const wadah = panel.querySelector("#mcDaftar"); if (!wadah) return;
    const isi = document.createElement("div"); wadah.replaceChildren(isi);
    pasangTabel(isi, { baris: tampil(), per: 10, kosong: S.saring === "peringatan" ? "mc.kosong" : "mc.kosong_saring", satuan: "jm.pag.u.proyek", awal: { k: "skor", arah: -1 }, kolom: [
      { k: "nama", judul: t("mc.k.proyek"), tampil: (r) => `${r.profil === false ? `<b class="mc-nama">${esc(r.nama)}</b>` : `<a class="mc-nama" href="/p/${encodeURIComponent(r.id)}">${esc(r.nama)}</a>`}<span class="mc-meta">${r.teknologi ? pilTekHtml(r.teknologi) : ""}${r.provinsi ? `<span>${ikon("lokasi", 14)}${esc(r.provinsi)}</span>` : ""}</span>` },
      { k: "skor", judul: t("mc.k.skor"), num: true, tampil: (r) => `<b class="mc-skor">${esc(skorTeks(r.skor))}</b>` },
      { k: "kelas", judul: t("mc.k.kelas"), nilai: (r) => KELAS_MACET.indexOf(r.kelas), tampil: (r) => `<span class="mc-pil">${pilKelasHtml(r.kelas)}${S.putusan.get(r.id) === "pantau" ? `<span class="jm-pil jm-pil-mati">${esc(t("mc.dipantau"))}</span>` : ""}${r.naik ? `<span class="jm-pil jm-pil-warn">${esc(t("mc.naik"))}</span>` : ""}</span>` },
      { k: "komponen", judul: t("mc.k.komponen"), urut: false, tampil: (r) => komponenHtml(r.komponen) },
      { k: "bukti_terakhir", judul: t("mc.k.bukti"), tampil: (r) => `<span class="jm-nowrap">${r.bukti_terakhir ? esc(tanggal(r.bukti_terakhir)) : esc(t("mc.tanpa_data"))}</span>${r.cod_target?.length ? `<small>${esc(t("mc.cod", { tahun: r.cod_target.join(", ") }))}</small>` : ""}` },
      { k: "aksi", judul: t("mc.k.aksi"), urut: false, tampil: () => `<a class="jm-tbl jm-tbl-kecil" href="/portal#ajukan">${ikon("ubah", 16)}<span>${esc(t("mc.beri_kabar"))}</span></a>` }] });
  }
  async function muat() {
    try {
      const [d, tj, uji] = await Promise.all([muatMacet(), api("/api/macet/tinjauan").catch(() => ({ baris: [] })), muatUji()]);
      S.d = d; S.uji = uji; S.putusan = new Map(tj.baris.map((x) => [x.proyek_id, x.putusan]));
    } catch { panel.innerHTML = galatHtml("layanan"); delete panel.dataset.siap; return; }
    nanti(gambar);
  }
  function gambar() {
    const m = S.d.meta || {}, n = (k) => S.d.baris.filter((r) => r.kelas === k && !["abaikan", "selesai"].includes(S.putusan.get(r.id))).length;
    const OPSI = ["peringatan", "waspada", "tinggi", "kritis", "semua"];
    panel.innerHTML = `<section class="jm-kh" aria-labelledby="mcJ"><div class="jm-kh-teks">
        <p class="jm-kh-ey">${ikon("peringatan", 16)}<span>${esc(t("mc.eyebrow"))}</span></p><h2 id="mcJ">${esc(t("mc.judul"))}</h2>
        <p class="jm-kh-lead">${esc(t("mc.lead"))}</p></div>${khUbinHtml([{ ikon: "peringatan", nilai: angka(n("waspada")), label: t("mc.u.waspada") }, { ikon: "peringatan", nilai: angka(n("tinggi") + n("kritis")), label: t("mc.u.tinggi") }, { ikon: "tabel", nilai: angka(S.d.baris.length), label: t("mc.u.dinilai") }])}</section>
      <p class="mc-asal">${ikon("info", 16)}<span>${esc(t("mc.asal", { tgl: tanggal(S.d.dibangun_pada), dinilai: angka(S.d.baris.length), tak: angka(m.tak_dinilai ?? 0) }))} ${buktiHtml("hipotesis")}</span></p>
      ${ujiHtml(S.uji, bahasaData())}
      ${caraHtml(m)}
      <section class="jm-ex" aria-labelledby="mcDaftarJ"><header class="jm-ex-hd"><div class="jm-ex-teks"><span class="jm-ex-ey">${ikon("daftar", 14)}${esc(t("mc.daftar.ey"))}</span><h3 class="jm-ex-j" id="mcDaftarJ">${esc(t("mc.daftar.j"))}</h3><p class="jm-ex-sub">${esc(t("mc.daftar.sub"))}</p></div>
        <div class="jm-ex-aksi"><label class="sr" for="mcSaring">${esc(t("mc.saring"))}</label><select class="jm-pilih" id="mcSaring" data-ikon="status">${OPSI.map((k) => `<option value="${esc(k)}"${k === S.saring ? " selected" : ""}>${esc(t("mc.saring." + k))}</option>`).join("")}</select></div></header>
        <div class="jm-ex-bd"><div id="mcDaftar"></div></div></section>`;
    daftar();
  }
  panel.addEventListener("change", (e) => { if (e.target.id === "mcSaring") { S.saring = e.target.value; nanti(daftar); } });
  panel.addEventListener("click", (e) => { if (e.target.closest("[data-aksi=ulang]")) { panel.dataset.siap = "1"; panel.innerHTML = hantuHtml(5); muat(); } });
  document.addEventListener("jm:bahasa", () => { if (S.d) gambar(); });
  await muat();
}
