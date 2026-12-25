/* Admin METI Wilayah: tab Anggota (AW-7, tanpa surel dan telepon), Lowongan (AW-5), Tim (AW-8), dan Jejak. Server: /api/wilayah/admin/*.
   INP: nomor halaman dan pilihan status berubah seketika; daftar menyusul lewat nanti(). */
import { t, ada, tanggal, tanggalDariUnix, jam } from "/i18n.js";
import { api, esc, ikon, nanti, debounce, hantuHtml, kosongHtml, pesanHtml, galatTeks } from "/inti/umum.js";
import { cariHtml, pilihHtml } from "/inti/komponen.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";
import { jendelaBorang } from "/inti/borang.js";
import { kepalaTab, ubinKepala, keadaan, aman } from "/admin_umum.js";

export const DASAR = "/api/wilayah/admin";
const PER_LOWONGAN = 50; // sama dengan HALAMAN_ADM di server; balasan lowongan tidak membawa `per`
const tgl = (u) => (u ? esc(tanggal(tanggalDariUnix(u))) : "-");
const tabelHtml = (kol, barisHtml) => `<div class="jm-gulir"><table class="jm-tabel" data-urut="tidak"><thead><tr>${kol.map((k) => `<th scope="col">${esc(k)}</th>`).join("")}</tr></thead><tbody>` + barisHtml + "</tbody></table></div>";
const selHtml = (label, isiHtml, kelas = "") => `<td${kelas ? ` class="${esc(kelas)}"` : ""} data-l="${esc(label)}">` + isiHtml + "</td>";
/* Klik nomor halaman: sorot dulu, muat menyusul. */
const klikHalaman = (e, S, muat) => { const h = e.target.closest(".jm-pag-b[data-hal]"); if (!h || h.disabled) return false; S.hal = Number(h.dataset.hal); sorotHalaman(h, S.hal); nanti(muat); return true; };

/* ---------- Anggota provinsi: jabatan, instansi, dan kota bisa null (privasi) ---------- */
export function panelAnggota(P) {
  const S = { q: "", hal: 1, ctl: null };
  P.innerHTML = `${kepalaTab("orang", "wa.ey", "wa.a.j", "wa.a.d")}<div class="jm-bar">${cariHtml({ id: "waCari", label: t("wa.a.cari") })}</div><div id="waAnggota" aria-live="polite">${hantuHtml(5)}</div>`;
  const el = P.querySelector("#waAnggota"), kol = ["wa.a.c.nama", "wa.a.c.jabatan", "wa.a.c.instansi", "wa.a.c.kota", "wa.a.c.sejak"].map((k) => t(k));
  async function muat() {
    S.ctl?.abort(); S.ctl = new AbortController();
    try {
      const d = await api(`${DASAR}/anggota?q=${encodeURIComponent(S.q)}&hal=${Number(S.hal)}`, { signal: S.ctl.signal });
      if (!S.q) ubinKepala(P, [{ ikon: "orang", nilai: d.total, label: t("wa.r.k.anggota") }]);
      nanti(() => {
        el.innerHTML = d.baris.length ? tabelHtml(kol, d.baris.map((r) => `<tr>${selHtml(kol[0], `<b>${esc(r.nama)}</b>`)}${selHtml(kol[1], esc(r.jabatan || "-"))}${selHtml(kol[2], esc(r.instansi || "-"))}${selHtml(kol[3], esc(r.kota || "-"))}${selHtml(kol[4], tgl(r.dibuat), "jm-nowrap")}</tr>`).join("")) + paginasiHtml({ hal: S.hal, total: d.total, per: d.per, satuan: "jm.pag.u.anggota" })
          : kosongHtml(S.q ? "wa.a.tak_cocok" : "wa.a.kosong");
      });
    } catch (e) { if (e.name !== "AbortError") el.innerHTML = keadaan(e.kode || "umum"); }
  }
  const cari = debounce(() => { S.q = P.querySelector("#waCari").value.trim(); S.hal = 1; muat(); });
  P.addEventListener("input", (e) => { if (e.target.id === "waCari") cari(); });
  P.addEventListener("click", (e) => { if (e.target.closest("[data-aksi=ulang]")) muat(); else klikHalaman(e, S, muat); });
  muat();
}

/* ---------- Lowongan dari provinsi ini ---------- */
const STATUS_LOWONGAN = ["menunggu", "terbit", "tolak"];
const lowonganHtml = (r) => `<li class="bo-butir"><h3>${esc(r.judul)}</h3>
  <p class="bo-meta">${[r.organisasi_nama, t("pj.tek." + r.teknologi), r.jenjang && t("kj.jj." + r.jenjang), r.lokasi, r.pengaju && t("wa.l.dari", { nama: r.pengaju }), r.batas && t("wa.l.batas", { tgl: tanggal(r.batas) })].filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join("")}</p>
  ${r.deskripsi ? `<p class="bo-isi">${esc(r.deskripsi)}</p>` : ""}${aman(r.tautan) ? `<p><a href="${esc(aman(r.tautan))}" target="_blank" rel="noopener noreferrer nofollow">${esc(t("wa.l.tautan"))}</a></p>` : ""}${r.catatan_admin ? `<p class="bo-tanggapan">${esc(r.catatan_admin)}</p>` : ""}
  ${r.status === "menunggu" ? `<div class="bo-aksi">${["terbit", "tolak"].map((a) => `<button type="button" class="jm-tbl ${a === "terbit" ? "jm-tbl-utama" : "jm-tbl-bahaya"}" data-putus="${esc(a)}" data-id="${Number(r.id)}">${ikon(a === "terbit" ? "centang" : "silang", 16)}<span>${esc(t("wa.l." + a))}</span></button>`).join("")}</div>` : ""}</li>`;
export function panelLowongan(P) {
  const S = { status: "menunggu", hal: 1, baris: [] };
  P.innerHTML = `${kepalaTab("koper", "wa.ey", "wa.l.j", "wa.l.d")}<div class="bo-saring">${pilihHtml({ id: "waLStatus", ikon: "centang", label: t("wa.l.status"), nilai: S.status, opsi: STATUS_LOWONGAN.map((k) => [k, t("wa.l.st." + k)]) })}</div><div id="waLowongan" aria-live="polite">${hantuHtml(4)}</div>`;
  const el = P.querySelector("#waLowongan");
  async function muat() {
    try {
      const d = await api(`${DASAR}/lowongan?status=${encodeURIComponent(S.status)}&hal=${Number(S.hal)}`);
      if (!d.baris.length && S.hal > 1) { S.hal -= 1; return muat(); } // halaman terakhir habis diputus
      S.baris = d.baris;
      nanti(() => { el.innerHTML = d.baris.length ? `<ul class="bo-daftar">${d.baris.map((r) => lowonganHtml(r)).join("")}</ul>${paginasiHtml({ hal: S.hal, total: d.total, per: PER_LOWONGAN })}` : kosongHtml("wa.l.kosong"); });
    } catch (e) { el.innerHTML = keadaan(e.kode || "umum"); }
  }
  P.addEventListener("change", (e) => { if (e.target.id === "waLStatus") { S.status = e.target.value; S.hal = 1; nanti(muat); } });
  P.addEventListener("click", (e) => {
    if (e.target.closest("[data-aksi=ulang]")) return void muat();
    if (klikHalaman(e, S, muat)) return;
    const b = e.target.closest("[data-putus]"), r = b && S.baris.find((x) => x.id === Number(b.dataset.id));
    if (!r) return;
    const aksi = b.dataset.putus;
    jendelaBorang({ judul: r.judul, tombol: t("wa.l." + aksi), ikonTombol: aksi === "terbit" ? "centang" : "silang", isiHtml: () => `<p>${esc(t("wa.l.b." + aksi))}</p>`,
      medan: aksi === "terbit" ? [] : [{ nama: "catatan", label: "wa.l.alasan", jenis: "panjang", wajib: true, min: 3, maks: 500 }],
      kirim: (d) => api(`${DASAR}/lowongan/${Number(r.id)}`, { metode: "POST", badan: { aksi, catatan: d.catatan ?? null } }).then(muat, (g) => { if (g.kode === "konflik") { muat(); g.teks = t("wa.l.berubah"); } throw g; }) });
  });
  muat();
}

/* ---------- Tim: rekan sesama admin provinsi ini. Tombol lepas hanya bila server memberi bisa_dilepas (yang menambahkannya saja). ---------- */
export function panelTim(P) {
  let baris = [], maks = 0;
  P.innerHTML = `${kepalaTab("sambung", "wa.ey", "wa.tim.j", "wa.tim.d")}
    <section class="jm-adm-kartu"><header class="jm-adm-kh">${ikon("tambah", 20)}<h3>${esc(t("wa.tim.tambah"))}</h3></header><div class="jm-adm-isi"><form class="jm-form" id="waTimForm" novalidate>
      <div class="jm-medan"><label for="waTimSurel">${esc(t("wa.tim.surel"))}</label><input class="jm-isian" id="waTimSurel" type="email" maxlength="120" autocomplete="off" required aria-describedby="waTimBantu"><p class="jm-bantu" id="waTimBantu">${esc(t("wa.tim.bantu"))}</p></div>
      <div id="waTimPesan" aria-live="polite"></div><div class="jm-aksi"><button type="submit" class="jm-tbl jm-tbl-utama">${ikon("tambah", 16)}<span>${esc(t("wa.tim.tombol"))}</span></button></div></form></div></section>
    <div id="waTim" aria-live="polite">${hantuHtml(3)}</div>`;
  const el = P.querySelector("#waTim"), pesan = P.querySelector("#waTimPesan"), kol = ["wa.tim.c.nama", "wa.tim.c.sejak", "wa.c.aksi"].map((k) => t(k));
  async function muat() {
    try {
      ({ baris, maks } = await api(DASAR + "/tim"));
      ubinKepala(P, [{ ikon: "orang", nilai: t("wa.tim.isi", { n: baris.length, maks }), label: t("wa.tim.j") }]);
      el.innerHTML = baris.length ? tabelHtml(kol, baris.map((r) => `<tr>${selHtml(kol[0], `<b>${esc(r.nama)}</b>${r.saya ? ` <span class="jm-pil">${esc(t("wa.tim.anda"))}</span>` : ""}`)}${selHtml(kol[1], r.dibuat ? tgl(r.dibuat) : esc(t("wa.tim.pusat")), "jm-nowrap")}
        ${selHtml(kol[2], r.bisa_dilepas ? `<button type="button" class="jm-tbl jm-tbl-kecil jm-tbl-bahaya" data-lepas="${Number(r.id)}">${ikon("silang", 14)}<span>${esc(t("wa.tim.lepas"))}</span></button>` : "-")}</tr>`).join("")) : kosongHtml("wa.tim.kosong");
    } catch (e) { el.innerHTML = keadaan(e.kode || "umum"); }
  }
  P.addEventListener("submit", async (e) => {
    if (e.target.id !== "waTimForm") return;
    e.preventDefault();
    const masuk = P.querySelector("#waTimSurel"), tbl = e.target.querySelector("[type=submit]");
    if (!masuk.value.trim() || !masuk.checkValidity()) { pesan.innerHTML = pesanHtml("galat", galatTeks("masukan_salah")); masuk.focus(); return; }
    tbl.disabled = true;
    try { await api(DASAR + "/tim", { metode: "POST", badan: { surel: masuk.value.trim() } }); masuk.value = ""; pesan.innerHTML = pesanHtml("ok", t("wa.tim.ok")); muat(); }
    catch (g) { pesan.innerHTML = pesanHtml("galat", g.kode === "tidak_ditemukan" ? t("wa.tim.tak_bisa") : g.kode === "konflik" ? t("wa.tim.penuh") : galatTeks(g.kode || "umum")); }
    finally { tbl.disabled = false; }
  });
  P.addEventListener("click", (e) => {
    if (e.target.closest("[data-aksi=ulang]")) return void muat();
    const b = e.target.closest("[data-lepas]"), r = b && baris.find((x) => x.id === Number(b.dataset.lepas));
    if (r) jendelaBorang({ judul: t("wa.tim.lepas_j", { nama: r.nama }), tombol: t("wa.tim.lepas"), ikonTombol: "silang", isiHtml: () => `<p>${esc(t("wa.tim.lepas_b"))}</p>`,
      kirim: () => api(`${DASAR}/tim/${Number(r.id)}`, { metode: "DELETE" }).then(muat, (g) => { muat(); throw g; }) });
  });
  muat();
}

/* ---------- Jejak kerja tim ---------- */
const label = (awalan, v) => (ada(awalan + v) ? t(awalan + v) : v);
export function panelJejak(P) {
  const S = { hal: 1 };
  P.innerHTML = `${kepalaTab("jejak", "wa.ey", "wa.j.j", "wa.j.d")}<div id="waJejak" aria-live="polite">${hantuHtml(5)}</div>`;
  const el = P.querySelector("#waJejak"), kol = ["jejak.k.waktu", "jejak.k.siapa", "jejak.k.aksi", "wa.j.c.bagian", "aud.c.ringkas"].map((k) => t(k));
  async function muat() {
    try {
      const d = await api(`${DASAR}/jejak?hal=${Number(S.hal)}`);
      ubinKepala(P, [{ ikon: "jejak", nilai: d.total, label: t("wa.j.j") }]);
      nanti(() => {
        el.innerHTML = d.baris.length ? tabelHtml(kol, d.baris.map((r) => `<tr>${selHtml(kol[0], `${tgl(r.waktu)}, ${esc(jam(r.waktu))}`, "jm-nowrap")}${selHtml(kol[1], esc(r.nama || "-"))}${selHtml(kol[2], esc(label("wa.j.a.", r.aksi)))}${selHtml(kol[3], esc(label("wa.j.tb.", r.tabel)))}${selHtml(kol[4], esc(r.ringkas || "-"))}</tr>`).join("")) + paginasiHtml({ hal: S.hal, total: d.total, per: d.per })
          : kosongHtml("wa.j.kosong");
      });
    } catch (e) { if (el.isConnected) el.innerHTML = keadaan(e.kode || "umum"); }
  }
  P.addEventListener("click", (e) => { if (e.target.closest("[data-aksi=ulang]")) muat(); else klikHalaman(e, S, muat); });
  muat();
}
