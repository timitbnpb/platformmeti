/* /admin tab Ruang acara (RUANG-ACARA-WILAYAH.md §3): daftar ruang dan buat dari templat, dasbor sponsor semua acara (R-7), dan muat massal ruang acara.
   Hanya admin dan super (server hakimnya). Dimuat malas; kamusnya terdaftar di KAMUS_MALAS (scripts/mesin/bangun.mjs).
   Muat massal: berkas JSON dibaca di peramban dan tidak diunggah. Yang dikirim barisnya dan sidik berkasnya, per langkah:
     { "muatan": [ { "bagian": "ruang", "baris": [...] }, { "bagian": "sesi", "kode": "<kode ruang>", "baris": [...] }, ... ] }
   Pratinjau dulu, baru simpan; tiap langkah tersimpan jadi satu muatan yang bisa dibatalkan (isi ruang lebih dulu, ruangnya terakhir).
   INP: bagian aktif berubah seketika; isi bagian menyusul lewat nanti(). */
import { t, angka } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml, galatTeks, pesanHtml, rupiah } from "/inti/umum.js";
import { pasangTabel } from "/admin_tabel.js";
import { kepalaTab, ubinKepala, keadaan } from "/admin_umum.js";
import { waktu } from "/unit_umum.js";
import { pilHtml, tglRuang } from "/acara_umum.js";

const BAGIAN = [["ruang", "kalender-bintang"], ["sponsor", "berlian"], ["muat", "unggah"]];
const BAGIAN_MUAT = ["ruang", "sesi", "pembicara", "undangan", "tugas", "mou", "rekomendasi", "sponsor", "booth"];
const K = (k, tampil, lain = {}) => ({ k, judul: t("aac.k." + k), tampil, ...lain });
const heksa = async (buf) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", buf))].map((b) => b.toString(16).padStart(2, "0")).join("");

function bagianRuang(host, panel) {
  host.innerHTML = `<div class="un-bar"><p class="jm-bantu">${esc(t("aac.ruang_ket"))}</p><span><a class="jm-tbl jm-tbl-utama" href="/acara#buat">${ikon("tambah", 16)}<span>${esc(t("acr.buat"))}</span></a></span></div><div data-isi>${hantuHtml(5)}</div>`;
  const isi = host.querySelector("[data-isi]");
  api("/api/acara-ruang").then(({ baris }) => nanti(() => {
    ubinKepala(panel, [{ ikon: "kalender-bintang", nilai: baris.length, label: t("acr.u.ruang") }, { ikon: "ubah", nilai: baris.filter((r) => r.status === "rancangan").length, label: t("acr.status.rancangan") },
      { ikon: "centang", nilai: baris.filter((r) => ["dikonfirmasi", "berlangsung"].includes(r.status)).length, label: t("acr.u.pasti") }, { ikon: "jejak", nilai: baris.filter((r) => r.status === "selesai").length, label: t("acr.u.selesai") }]);
    pasangTabel(isi, { baris, per: 15, cari: true, kosong: "acr.kosong_admin", idBaris: (r) => r.kode, galatHtml: keadaan, satuan: "acr.satuan", kolom: [
      K("acara", (r) => `<span class="un-sel"><a href="/acara/${esc(r.kode)}"><b>${esc(r.nama)}</b></a><small>${esc(r.kode)}${r.induk ? `, ${esc(t("acr.bagian_dari"))} ${esc(r.induk)}` : ""}</small></span>`, { nilai: (r) => r.nama }),
      K("templat", (r) => esc(t("acr.templat." + r.templat)), { nilai: (r) => t("acr.templat." + r.templat) }),
      K("tanggal", (r) => esc(tglRuang(r)), { nilai: (r) => r.mulai || "" }),
      K("akses", (r) => esc(t("acr.akses." + r.akses)), { nilai: (r) => t("acr.akses." + r.akses) }),
      K("status", (r) => pilHtml("acr.status.", r.status), { nilai: (r) => t("acr.status." + r.status) }),
    ] });
  }), (e) => { isi.innerHTML = keadaan(e.kode || "umum", true); });
}

function bagianSponsor(host, panel) {
  host.innerHTML = `<p class="jm-bantu">${esc(t("aac.sponsor_ket"))}</p><div data-isi>${hantuHtml(5)}</div>`;
  const isi = host.querySelector("[data-isi]");
  api("/api/admin/acara-sponsor").then(({ baris }) => nanti(() => {
    const jadi = baris.filter((b) => ["pasti", "lunas"].includes(b.status)), jumlah = (a, k) => a.reduce((n, x) => n + x[k], 0);
    ubinKepala(panel, [{ ikon: "berlian", nilai: jumlah(baris, "n"), label: t("aac.u.sponsor") }, { ikon: "centang", nilai: jumlah(jadi, "n"), label: t("aac.u.jadi") },
{ ikon: "kalender-bintang", nilai: new Set(baris.map((b) => b.kode)).size, label: t("aac.u.acara") }]);
    pasangTabel(isi, { baris, per: 15, cari: true, kosong: "aac.sponsor_kosong", idBaris: (b) => b.kode + ":" + b.status, galatHtml: keadaan, kolom: [
      K("acara", (b) => `<span class="un-sel"><a href="/acara/${esc(b.kode)}#kerja"><b>${esc(b.acara)}</b></a></span>`, { nilai: (b) => b.acara }),
      K("status", (b) => pilHtml("acr.sp.", b.status), { nilai: (b) => t("acr.sp." + b.status) }),
      K("jumlah", (b) => esc(angka(b.n)), { num: true, nilai: (b) => b.n }),
      K("nilai", (b) => esc(rupiah(b.nilai_idr)), { num: true, nilai: (b) => b.nilai_idr }),
    ] });
  }), (e) => { isi.innerHTML = keadaan(e.kode || "umum", true); });
}

function bagianMuat(host) {
  host.innerHTML = `<p class="jm-bantu">${esc(t("aac.muat_ket"))}</p>
    <form class="jm-form bo-form" novalidate><div class="jm-medan"><label for="aacBerkas">${esc(t("aac.muat_berkas"))}</label><input class="jm-isian" id="aacBerkas" type="file" accept=".json,application/json"></div>
      <div class="un-muat-hasil" data-hasil aria-live="polite"></div><div class="bo-status" data-st aria-live="polite"></div>
      <div class="jm-aksi"><button type="submit" class="jm-tbl jm-tbl-utama" disabled>${ikon("centang", 16)}<span>${esc(t("aac.muat_simpan"))}</span></button></div></form>
    <section class="un-muat-riwayat bo-susun"><h3>${esc(t("umu.riwayat"))}</h3><p class="jm-bantu">${esc(t("aac.muat_batal_ket"))}</p><div data-riwayat>${hantuHtml(2)}</div></section>`;
  const form = host.querySelector("form"), hasil = host.querySelector("[data-hasil]"), st = host.querySelector("[data-st]"), kirim = form.querySelector("[type=submit]"), riw = host.querySelector("[data-riwayat]");
  let siap = null;
  const url = "/api/admin/muat/acara-ruang";
  const badan = (dasar, l, pratinjau) => ({ ...dasar, pratinjau, bagian: l.bagian, ...(l.bagian === "ruang" ? {} : { kode: l.kode }), baris: l.baris });
  const barisHtml = (l) => `<tr><td data-label="${esc(t("aac.k.bagian"))}">${esc(t("acr.n." + l.bagian))}</td><td data-label="${esc(t("aac.k.ruang"))}">${esc(l.kode || "-")}</td><td data-label="${esc(t("aac.k.dibaca"))}">${esc(angka(l.baris.length))}</td>
    <td data-label="${esc(t("aac.k.baru"))}">${esc(angka(l.lewati ? 0 : l.r.baru))}</td><td data-label="${esc(t("aac.k.ganda"))}">${esc(angka(l.r.ganda.length))}</td>
    <td data-label="${esc(t("aac.k.catatan"))}">${l.lewati ? `<span class="jm-pil jm-pil-warn">${esc(t("aac.dilewati"))}</span>` : l.r.galat.length ? `<span class="jm-pil jm-pil-bad">${esc(t("aac.galat_n", { n: angka(l.r.galat.length) }))}</span><br><small>${esc(l.r.galat.slice(0, 5).map((g) => t("umu.baris_galat", { n: angka(g.baris), medan: g.medan.join(", ") })).join("; "))}</small>` : `<span class="jm-pil jm-pil-ok">${esc(t("aac.siap"))}</span>`}</td></tr>`;
  async function pratinjau(f) {
    siap = null; kirim.disabled = true; st.innerHTML = "";
    if (!f) { hasil.innerHTML = ""; return; }
    hasil.innerHTML = hantuHtml(3);
    try {
      const buf = await f.arrayBuffer();
      let isi; try { isi = JSON.parse(new TextDecoder().decode(buf)); } catch (e) { isi = null; }
      const langkah = isi?.muatan;
      if (!Array.isArray(langkah) || !langkah.length || langkah.length > 60 || langkah.some((l) => !BAGIAN_MUAT.includes(l?.bagian) || !Array.isArray(l.baris) || !l.baris.length || l.baris.length > 1000)) { hasil.innerHTML = pesanHtml("galat", t("aac.muat_bentuk")); return; }
      const dasar = { nama_berkas: f.name.slice(0, 160), sha256: await heksa(buf) }, ada = new Set();
      for (const l of langkah) {
        l.r = await api(url, { metode: "POST", badan: badan(dasar, l, true) });
        // ruang yang sudah ada tidak dimuat ulang, jadi isinya di berkas ini ikut dilewati supaya tidak tercatat dua kali
        if (l.bagian === "ruang") for (const i of l.r.ganda) ada.add(l.baris[i - 1]?.kode);
        else l.lewati = ada.has(l.kode);
      }
      const galat = langkah.some((l) => !l.lewati && l.r.galat.length), baru = langkah.filter((l) => !l.lewati && l.r.baru);
      hasil.innerHTML = `<div class="jm-gulir"><table class="jm-tabel" data-urut="tidak"><thead><tr>${["aac.k.bagian", "aac.k.ruang", "aac.k.dibaca", "aac.k.baru", "aac.k.ganda", "aac.k.catatan"].map((k) => `<th scope="col">${esc(t(k))}</th>`).join("")}</tr></thead><tbody>${langkah.map((l) => barisHtml(l)).join("")}</tbody></table></div>
        ${!galat && !baru.length ? pesanHtml("galat", t("umu.tak_baru")) : ""}`;
      if (!galat && baru.length) { siap = { dasar, langkah: baru }; kirim.disabled = false; }
    } catch (e) { hasil.innerHTML = e.kode === "fitur_belum_aktif" ? keadaan(e.kode, true) : pesanHtml("galat", galatTeks(e.kode || "jaringan")); }
  }
  async function riwayat() {
    try {
      const { baris } = await api(url);
      riw.innerHTML = baris.length ? `<div class="jm-gulir"><table class="jm-tabel" data-urut="tidak"><thead><tr><th scope="col">${esc(t("umu.r.berkas"))}</th><th scope="col">${esc(t("umu.r.jumlah"))}</th><th scope="col">${esc(t("umu.r.waktu"))}</th><th scope="col">${esc(t("umu.r.status"))}</th><th scope="col"><span class="sr">${esc(t("umu.r.aksi"))}</span></th></tr></thead><tbody>${baris.map((b) =>
        `<tr><td data-label="${esc(t("umu.r.berkas"))}">${esc(b.nama_berkas)}</td><td data-label="${esc(t("umu.r.jumlah"))}">${esc(angka(b.jumlah))}</td><td data-label="${esc(t("umu.r.waktu"))}">${esc(waktu(b.dibuat))}</td><td data-label="${esc(t("umu.r.status"))}"><span class="jm-pil${b.status === "aktif" ? " jm-pil-ok" : ""}">${esc(t("umu.s." + b.status))}</span></td><td>${b.status === "aktif" ? `<button type="button" class="jm-tbl jm-tbl-kecil" data-batal="${Number(b.id)}">${ikon("silang", 14)}<span>${esc(t("umu.batalkan"))}</span></button>` : ""}</td></tr>`).join("")}</tbody></table></div>` : `<p class="jm-bantu">${esc(t("umu.riwayat_kosong"))}</p>`;
    } catch (e) { riw.innerHTML = keadaan(e.kode || "umum", true); }
  }
  form.querySelector("#aacBerkas").addEventListener("change", (e) => pratinjau(e.target.files[0]));
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!siap) return;
    kirim.disabled = true; kirim.setAttribute("aria-busy", "true");
    let n = 0;
    try {
      for (const l of siap.langkah) n += (await api(url, { metode: "POST", badan: badan(siap.dasar, l, false) })).baru;
      st.innerHTML = pesanHtml("ok", t("umu.tersimpan", { n: angka(n) })); hasil.innerHTML = ""; form.reset();
    } catch (x) { st.innerHTML = pesanHtml("galat", `${galatTeks(x.kode || "jaringan")} ${t("aac.muat_sebagian", { n: angka(n) })}`); }
    siap = null; kirim.removeAttribute("aria-busy"); riwayat();
  });
  riw.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-batal]");
    if (!b || !confirm(t("umu.batalkan_tanya"))) return;
    b.disabled = true;
    try { const r = await api(`${url}/${b.dataset.batal}/batal`, { metode: "POST", badan: {} }); st.innerHTML = pesanHtml("ok", t("umu.dibatalkan", { n: angka(r.dibatalkan), m: angka(r.dipertahankan) })); }
    catch (x) { st.innerHTML = pesanHtml("galat", galatTeks(x.kode || "jaringan")); }
    riwayat();
  });
  riwayat();
}

export function panelRuangAcara(P) {
  let aktif = "ruang";
  const isi = { ruang: bagianRuang, sponsor: bagianSponsor, muat: bagianMuat };
  P.innerHTML = `${kepalaTab("kalender-bintang", "aac.ey", "aac.tab", "aac.lead")}
    <div class="jm-tab jm-tab-rata" role="tablist" aria-label="${esc(t("aac.tab"))}">${BAGIAN.map(([k, ik]) => `<button type="button" role="tab" data-bg="${esc(k)}" aria-selected="${esc(k === aktif)}" tabindex="${k === aktif ? "0" : "-1"}">${ikon(ik, 18)}<span>${esc(t("aac.b." + k))}</span></button>`).join("")}</div>
    <div class="un-papan" data-host></div>`;
  const host = P.querySelector("[data-host]");
  const buka = () => { ubinKepala(P, []); host.innerHTML = hantuHtml(4); nanti(() => isi[aktif](host, P)); };
  P.querySelector("[role=tablist]").addEventListener("click", (e) => {
    const b = e.target.closest("[data-bg]"); if (!b || b.dataset.bg === aktif) return;
    aktif = b.dataset.bg;
    for (const x of P.querySelectorAll("[data-bg]")) { const on = x === b; x.setAttribute("aria-selected", String(on)); x.tabIndex = on ? 0 : -1; }   // chrome urgent
    buka();
  });
  buka();
}
