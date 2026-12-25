/* Admin METI Wilayah: tab Data wilayah (SK PDF, sekretariat, pengurus, bidang, keanggotaan, kegiatan, proyek potensi) dan tab Halaman provinsi.
   AW-3: data dan halaman terbit langsung; hanya SK yang menunggu METI Pusat. Yang sudah terbit bisa ditarik dengan alasan. Foto wajib pernyataan persetujuan. Server menolak data pribadi. */
import { t, tanggal, tanggalDariUnix } from "/i18n.js";
import { api, esc, ikon, nanti, galatTeks, kosongHtml, pesanHtml, hantuHtml } from "/inti/umum.js";
import { unggahHtml } from "/inti/unggah.js";
import { siapHtml, matikan } from "/inti/siap.js";
import { exHtml } from "/inti/komponen.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";
import { jendelaBorang } from "/inti/borang.js";
import { kepalaTab, ubinKepala, keadaan } from "/admin_umum.js";
import { ringkasanLaporan, MAKS_LOKASI, MAKS_HASIL, MAKS_PESERTA } from "/meti-wilayah_laporan.js";

const DASAR = "/api/wilayah/admin", PER = 10;
const JENIS = ["sk", "sekretariat", "pengurus", "bidang", "keanggotaan", "kegiatan", "proyek_potensi"];
const TEK = ["surya", "bayu", "hidro", "panas-bumi", "bioenergi", "biomassa-sampah", "penyimpanan", "hidrogen", "nuklir"];
const FOTO = { pengurus: true, kegiatan: true };
const PIL = { setuju: "jm-pil-ok", tolak: "jm-pil-bad", baru: "jm-pil-warn" };

const tglHtml = (u) => (u ? esc(tanggal(tanggalDariUnix(u))) : "-");
const medanHtml = (id, kunci, isi, penuh = false) => `<div class="jm-medan${penuh ? " jm-penuh" : ""}"><label for="${esc(id)}">${esc(t(kunci))}</label>` + isi + "</div>";
const isianHtml = (id, { tipe = "text", maks = 200, wajib = false, ph = "" } = {}) => `<input class="jm-isian" id="${esc(id)}" type="${esc(tipe)}" maxlength="${Number(maks)}" autocomplete="off"${wajib ? " required" : ""}${ph ? ` placeholder="${esc(ph)}"` : ""}>`;
const areaHtml = (id, maks, wajib = false) => `<textarea class="jm-isian" id="${esc(id)}" rows="3" maxlength="${Number(maks)}"${wajib ? " required" : ""}></textarea>`;
const berkasHtml = (id, terima) => unggahHtml({ id, terima, maks: terima === "application/pdf" ? 5242880 : 2097152, bantu: t(terima === "application/pdf" ? "wk.f.pdf" : "wk.f.foto") });
const fotoHtml = () => `${medanHtml("wBerkas", "wk.f.foto", berkasHtml("wBerkas", "image/png,image/jpeg,image/webp"), true)}<label class="jm-cek jm-penuh"><input type="checkbox" id="wSetuju"><span>${esc(t("wk.f.persetujuan"))}</span></label>`;

function bidangHtml(j) {
  if (j === "sk") return `${medanHtml("wNomor", "wk.f.nomor", isianHtml("wNomor", { maks: 120, wajib: true }))}${medanHtml("wTgl", "wk.f.tanggal", isianHtml("wTgl", { tipe: "date" }))}${medanHtml("wPerihal", "wk.f.perihal", isianHtml("wPerihal"), true)}${medanHtml("wBerkas", "wk.f.pdf", berkasHtml("wBerkas", "application/pdf"), true)}`;
  if (j === "sekretariat") return `${medanHtml("wAlamat", "wk.f.alamat", isianHtml("wAlamat"), true)}${medanHtml("wKota", "wk.f.kota", isianHtml("wKota", { maks: 80 }))}${medanHtml("wTelp", "wk.f.telepon_kantor", isianHtml("wTelp", { tipe: "tel", maks: 20 }))}${medanHtml("wSurel", "wk.f.surel_resmi", isianHtml("wSurel", { tipe: "email", maks: 120 }))}<small class="jm-bantu jm-penuh">${esc(t("wk.kontak_resmi"))}</small>`;
  if (j === "pengurus") return `${medanHtml("wNama", "wk.f.nama", isianHtml("wNama", { maks: 120, wajib: true }))}${medanHtml("wJabatan", "wk.f.jabatan", isianHtml("wJabatan", { maks: 120, wajib: true }))}${fotoHtml()}`;
  if (j === "bidang") return medanHtml("wBidang", "wk.f.bidang", isianHtml("wBidang", { maks: 800 }), true) + `<small class="jm-bantu jm-penuh">${esc(t("wk.bidang_bantu"))}</small>`;
  if (j === "keanggotaan") return `${medanHtml("wJumlah", "wk.f.jumlah", isianHtml("wJumlah", { tipe: "number", maks: 6 }))}${medanHtml("wOrgs", "wk.f.org_ids", isianHtml("wOrgs", { maks: 900, ph: "ix_arko, l_43f00f6a72" }), true)}`;
  /* templat laporan kegiatan (butir 88): tanggal, lokasi, peserta, hasil, foto; dirangkai jadi ringkasan oleh ringkasanLaporan() */
  if (j === "kegiatan") return `<p class="jm-bantu jm-penuh">${esc(t("wk.lap.petunjuk"))}</p>${medanHtml("wJudul", "wk.f.judul", `<input class="jm-isian" id="wJudul" type="text" maxlength="200" autocomplete="off" required>`, true)}${medanHtml("wTgl", "wk.lap.tanggal", `<input class="jm-isian" id="wTgl" type="date" max="${esc(new Date().toISOString().slice(0, 10))}" required>`)}${medanHtml("wLokasi", "wk.lap.lokasi", `<input class="jm-isian" id="wLokasi" type="text" maxlength="${Number(MAKS_LOKASI)}" autocomplete="off" required>`)}${medanHtml("wPeserta", "wk.lap.peserta", `<input class="jm-isian" id="wPeserta" type="number" inputmode="numeric" min="1" max="${Number(MAKS_PESERTA)}" step="1">`)}${medanHtml("wHasil", "wk.lap.hasil", areaHtml("wHasil", MAKS_HASIL, true), true)}${fotoHtml()}`;
  return `${medanHtml("wNama", "wk.f.nama_proyek", isianHtml("wNama", { maks: 120, wajib: true }))}${medanHtml("wTek", "wk.f.teknologi", `<select class="jm-pilih" id="wTek" data-ikon="topik">${TEK.map((k) => `<option value="${esc(k)}">${esc(t("pj.tek." + k))}</option>`).join("")}</select>`)}${medanHtml("wKap", "wk.f.kapasitas", isianHtml("wKap", { tipe: "number", maks: 9 }))}${medanHtml("wDes", "wk.f.deskripsi", areaHtml("wDes", 300), true)}`;
}
const v = (id) => (document.getElementById(id)?.value ?? "").trim();
const daftar = (s) => s.split(",").map((x) => x.trim()).filter(Boolean);
const bilangan = (s) => (s === "" ? null : Number(s));
function isiDari(j) {
  if (j === "sk") return { nomor: v("wNomor"), tanggal: v("wTgl"), perihal: v("wPerihal") };
  if (j === "sekretariat") return { alamat: v("wAlamat"), kota: v("wKota"), telepon_kantor: v("wTelp"), surel_resmi: v("wSurel") };
  if (j === "pengurus") return { nama: v("wNama"), jabatan: v("wJabatan") };
  if (j === "bidang") return { bidang: daftar(v("wBidang")) };
  if (j === "keanggotaan") return { jumlah_anggota: bilangan(v("wJumlah")), organisasi_ids: daftar(v("wOrgs")) };
  if (j === "kegiatan") return { judul: v("wJudul"), tanggal: v("wTgl"), ringkasan: ringkasanLaporan({ lokasi: v("wLokasi"), peserta: v("wPeserta"), hasil: v("wHasil") }) };
  return { nama: v("wNama"), teknologi: v("wTek"), kapasitas_mw: bilangan(v("wKap")), deskripsi: v("wDes") };
}
const ringkas = (a) => { const i = a.isi || {}; return [i.nomor, i.nama, i.judul, i.alamat, (i.bidang || []).join(", "), i.jumlah_anggota != null ? t("pb.anggota", { n: i.jumlah_anggota }) : ""].filter(Boolean).join(" / "); };

export function panelData(P, { nama }) {
  const S = { ajuan: [], hal: 1 };
  P.innerHTML = `${kepalaTab("ubah", "wa.ey", "wa.d.j", "wa.d.d")}<div id="waData" class="jm-kisi" aria-live="polite">${hantuHtml(4)}</div>`;
  const akar = P.querySelector("#waData");

  function kartuForm() {
    const j = document.getElementById("wJenis")?.value || "sk";
    const form = `<form class="jm-form" id="fWilayah" novalidate><div class="jm-form-grid">
      ${medanHtml("wJenis", "wk.f.jenis", `<select class="jm-pilih" id="wJenis" data-ikon="topik">${JENIS.map((x) => `<option value="${esc(x)}">${esc(t("pb.w." + x))}</option>`).join("")}</select>`)}
      ${bidangHtml(j)}
      ${medanHtml("wBukti", "wk.f.bukti", isianHtml("wBukti", { tipe: "url", maks: 600, ph: "https://" }), true)}</div>
      <small class="jm-bantu">${esc(t("wk.privasi"))}</small><div id="pWilayah" aria-live="polite"></div>
      <div class="jm-aksi"><button type="submit" class="jm-tbl jm-tbl-utama">${ikon("centang", 16)}<span>${esc(t("wa.d.kirim"))}</span></button></div></form>`;
    queueMicrotask(() => { const s = document.getElementById("wJenis"); if (s) s.value = j; });
    return exHtml({ id: "unggah", ikon: "ubah", judulHtml: esc(t("wk.unggah", { nama })), subHtml: esc(t("wk.unggah_sub")), isiHtml: form });
  }
  function kartuRiwayat() {
    const kol = ["pt.c.jenis", "pt.c.isi", "pt.c.status", "pt.c.tanggal", "wa.c.aksi"].map((k) => t(k));
    const baris = S.ajuan.slice((S.hal - 1) * PER, S.hal * PER).map((a) => `<tr><td data-l="${esc(kol[0])}">${esc(t("pb.w." + a.jenis))}</td>
      <td data-l="${esc(kol[1])}"><span class="jm-ringkas-sel">${esc(ringkas(a))}${a.berkas ? `<small><a href="/api/wilayah/berkas/${encodeURIComponent(a.id)}" target="_blank" rel="noopener noreferrer">${esc(a.berkas.nama)}</a></small>` : ""}</span></td>
      <td data-l="${esc(kol[2])}"><span class="jm-ringkas-sel"><span class="jm-pil ${esc(PIL[a.status] || "")}">${esc(t("wa.d.s." + a.status))}</span>${a.catatan_admin ? `<small>${esc(a.catatan_admin)}</small>` : ""}</span></td>
      <td class="jm-nowrap" data-l="${esc(kol[3])}">${tglHtml(a.dibuat)}</td>
      <td data-l="${esc(kol[4])}">${a.status === "setuju" && a.jenis !== "sk" ? `<button type="button" class="jm-tbl jm-tbl-kecil jm-tbl-bahaya" data-tarik="${Number(a.id)}">${ikon("silang", 14)}<span>${esc(t("wa.d.tarik"))}</span></button>` : "-"}</td></tr>`).join("");
    const isi = S.ajuan.length
      ? `<div class="jm-gulir"><table class="jm-tabel" data-urut="tidak"><thead><tr>${kol.map((k) => `<th scope="col">${esc(k)}</th>`).join("")}</tr></thead><tbody>` + baris + `</tbody></table></div>${paginasiHtml({ hal: S.hal, total: S.ajuan.length, per: PER })}`
      : kosongHtml("wa.d.kosong");
    return exHtml({ id: "riwayat", ikon: "linimasa", judulHtml: esc(t("wa.d.riwayat")), isiHtml: isi });
  }
  const gambar = () => {
    akar.innerHTML = kartuForm() + kartuRiwayat();
    const n = (s) => S.ajuan.filter((a) => a.status === s).length;
    ubinKepala(P, [["setuju", "centang"], ["baru", "jam"], ["tolak", "silang"]].map(([s, ik]) => ({ ikon: ik, nilai: n(s), label: t("wa.d.s." + s) })));
  };
  async function muat() {
    try { S.ajuan = (await api("/api/wilayah/kelola")).ajuan || []; S.hal = Math.min(S.hal, Math.max(1, Math.ceil(S.ajuan.length / PER))); gambar(); return true; }
    catch (e) {
      if (e.kode === "fitur_belum_aktif") { gambar(); akar.insertAdjacentHTML("afterbegin", siapHtml("wk.siap")); matikan(akar); }
      else akar.innerHTML = keadaan(e.kode || "umum");
      return false;
    }
  }

  P.addEventListener("change", (e) => { if (e.target.id === "wJenis") document.getElementById("unggah").outerHTML = kartuForm(); });
  P.addEventListener("click", (e) => {
    if (e.target.closest("[data-aksi=ulang]")) return void muat();
    const h = e.target.closest(".jm-pag-b[data-hal]"), tr = e.target.closest("[data-tarik]");
    if (h && !h.disabled) { S.hal = Number(h.dataset.hal); sorotHalaman(h, S.hal); nanti(() => { document.getElementById("riwayat").outerHTML = kartuRiwayat(); }); }
    if (tr) jendelaBorang({ judul: t("wa.d.tarik_j"), tombol: t("wa.d.tarik"), ikonTombol: "silang", isiHtml: () => `<p>${esc(t("wa.d.tarik_b"))}</p>`,
      medan: [{ nama: "alasan", label: "wa.d.alasan", jenis: "panjang", wajib: true, min: 3, maks: 500 }],
      kirim: (d) => api(`${DASAR}/data/${Number(tr.dataset.tarik)}/tarik`, { metode: "POST", badan: d }).then(muat, (g) => { if (g.kode === "konflik") muat(); throw g; }) });
  });
  P.addEventListener("submit", async (e) => {
    if (e.target.id !== "fWilayah") return;
    e.preventDefault();
    const tbl = e.target.querySelector("button[type=submit]"), tulis = (j, k) => { document.getElementById("pWilayah").innerHTML = pesanHtml(j, k); };
    const j = v("wJenis"), f = new FormData(), file = document.getElementById("wBerkas")?.files?.[0];
    if (FOTO[j] && file && !document.getElementById("wSetuju").checked) { tulis("galat", t("wk.persetujuan_wajib")); return; }
    /* laporan kegiatan: isian wajib diperiksa saat kirim (bukan saat mengetik); fokus pindah ke isian pertama yang kosong */
    if (j === "kegiatan") { const kosong = ["wJudul", "wTgl", "wLokasi", "wHasil"].map((id) => document.getElementById(id)).find((el) => !el.value.trim()); if (kosong) { tulis("galat", t("wk.lap.wajib")); kosong.focus(); return; } }
    f.set("data", JSON.stringify({ jenis: j, isi: isiDari(j), bukti_url: v("wBukti") }));
    if (file) f.set("berkas", file);
    if (document.getElementById("wSetuju")?.checked) f.set("setuju_foto", "1");
    tbl.disabled = true;
    try {
      const r = await fetch("/api/wilayah/kelola", { method: "POST", credentials: "same-origin", headers: { "x-pb": "1" }, body: f });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw Object.assign(new Error(d.kode), { kode: d.kode, status: r.status });
      S.hal = 1;
      if (await muat()) tulis("ok", t(d.terbit ? "wa.d.terbit" : "wa.d.sk_kirim"));
    } catch (err) {
      tulis("galat", err.status === 403 ? t("wk.bukan_pengurus") : err.status === 413 ? t("wk.terlalu_besar") : err.status === 415 ? t("wk.jenis_berkas") : err.status === 422 ? t("pt.ditolak_isian") : galatTeks(err.kode || "umum"));
    } finally { tbl.disabled = false; }
  });
  muat();
}

/* ---------- Halaman provinsi: sunting di /kelola-halaman, terbitkan sendiri di sini ---------- */
export function panelHalaman(P, { kode }) {
  P.innerHTML = `${kepalaTab("beranda", "wa.ey", "wa.h.j", "wa.h.d")}<div id="waHal" aria-live="polite">${hantuHtml(3)}</div>`;
  const el = P.querySelector("#waHal");
  let draf = null;
  const barisHtml = (k, isiHtml) => `<div><dt>${esc(t(k))}</dt><dd>` + isiHtml + "</dd></div>";
  async function muat(pesan = "") {
    let d;
    try { d = await api("/api/halaman-kelola/wilayah/" + encodeURIComponent(kode)); } catch (e) { el.innerHTML = keadaan(e.kode || "umum"); return; }
    draf = d.draf;
    const adaIsi = !!draf?.isi?.blok?.length, bisa = adaIsi && draf.status !== "disetujui";
    ubinKepala(P, [{ ikon: "ubah", nilai: draf ? t("hl.s." + draf.status) : "-", label: t("wa.h.draf") }, { ikon: "centang", nilai: d.terbit ? tanggal(tanggalDariUnix(d.terbit.terbit_pada)) : "-", label: t("wa.h.terbit") }]);
    el.innerHTML = `<section class="jm-adm-kartu"><header class="jm-adm-kh">${ikon("beranda", 20)}<h3>${esc(t("wa.h.kartu"))}</h3></header><div class="jm-adm-isi jm-form">
      <dl class="pd-dl">${barisHtml("wa.h.draf", draf ? `<span class="jm-pil ${draf.status === "disetujui" ? "jm-pil-ok" : "jm-pil-warn"}">${esc(t("hl.s." + draf.status))}</span> ${esc(t("wa.h.diubah", { tgl: tanggal(tanggalDariUnix(draf.diubah)) }))}` : esc(t("wa.h.belum_draf")))}
      ${barisHtml("wa.h.terbit", esc(d.terbit ? tanggal(tanggalDariUnix(d.terbit.terbit_pada)) : t("wa.h.belum_terbit")))}</dl>
      <p class="jm-bantu">${esc(t(bisa ? "wa.h.siap" : adaIsi ? "wa.h.sudah" : "wa.h.kosong"))}</p>` + pesan + `
      <div class="jm-aksi"><a class="jm-tbl" href="/kelola-halaman?jenis=wilayah&amp;id=${encodeURIComponent(kode)}">${ikon("ubah", 16)}<span>${esc(t("wa.h.sunting"))}</span></a>
      <button type="button" class="jm-tbl jm-tbl-utama" data-terbit${bisa ? "" : " disabled"}>${ikon("centang", 16)}<span>${esc(t("wa.h.terbitkan"))}</span></button>
      <a class="jm-tbl" href="/meti-wilayah/${encodeURIComponent(kode)}">${ikon("info", 16)}<span>${esc(t("wa.h.lihat"))}</span></a></div></div></section>`;
  }
  P.addEventListener("click", (e) => {
    if (e.target.closest("[data-aksi=ulang]")) return void muat();
    if (!e.target.closest("[data-terbit]") || !draf) return;
    // konflik = draf berubah sesudah dibuka; perlu_pusat = halaman pernah dicabut pusat, jadi harus dikirim untuk ditinjau lewat penyunting.
    jendelaBorang({ judul: t("wa.h.tanya"), tombol: t("wa.h.terbitkan"), isiHtml: () => `<p>${esc(t("wa.h.tanya_b"))}</p>`,
      kirim: () => api(DASAR + "/halaman/terbit", { metode: "POST", badan: { versi: draf.versi } }).then(() => muat(pesanHtml("ok", t("wa.h.ok"))), (g) => {
        if (g.kode === "konflik") { muat(); g.teks = t("wa.h.berubah"); }
        if (g.kode === "perlu_pusat") { muat(pesanHtml("galat", t("wa.h.perlu_pusat"))); g.teks = t("wa.h.perlu_pusat"); }
        throw g;
      }) });
  });
  muat();
}
