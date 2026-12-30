/* /admin, tab Anggota METI: bagian Calon anggota (P-7), Akun (P-8), dan Angka resmi (P-10) dari SURAT-ANGGOTA-UNIT.md.
   Tautan sekali pakai hanya tampil sekali di layar admin; tidak ada sandi yang dikirim. Hak ditegakkan server (admin, super; buat akun wajib masuk dua langkah).
   INP: tombol berubah seketika; tabel dan dialog menyusul lewat nanti(). */
import { t, angka, ada, tanggal, tanggalDariUnix } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml, galatTeks, pesanHtml } from "/inti/umum.js";
import { jendelaBorang } from "/inti/borang.js";
import { pasangTabel } from "/admin_tabel.js";
import { kepalaTab, ubinKepala, keadaan, detik } from "/admin_umum.js";
import { tombolHtml, aksiHtml as aksiBtnHtml } from "/keanggotaan_umum.js";

const label = (awalan, v) => (ada(awalan + v) ? t(awalan + v) : v || "");
const waktu = (w) => (w ? tanggal(tanggalDariUnix(detik(w))) : "-");
const pilHtml = (kelas, teks) => `<span class="jm-pil ${esc(kelas)}">${esc(teks)}</span>`;
const namaLengkap = (r) => [r.gelar_depan, r.nama].filter(Boolean).join(" ") + (r.gelar_belakang ? ", " + r.gelar_belakang : "");
const kontakHtml = (r) => { const k = [r.surel, r.telepon].filter(Boolean); return k.length ? `<span class="kg-sel"><span>${esc(k[0])}</span>${k[1] ? `<small>${esc(k[1])}</small>` : ""}</span>` : `<span class="jm-bantu" title="${esc(t("akg.kontak_kosong"))}">-</span>`; };
const waAman = (u) => (/^https:\/\/wa\.me\/\d{8,15}\?text=/.test(u || "") ? u : "");

/* ---------- antrean tautan sekali pakai: satu orang di depan, WhatsApp atau salin, lalu berikutnya ---------- */
/** butir: [{ nama, tautan, berlaku_sampai, pesan_wa, url_wa, akun_id? }]. dikirim(butir) dipanggil sesudah admin menyalin atau membuka WhatsApp. lainHtml = keterangan baris lain. */
export function bukaTautan(judul, butir, { dikirim, lainHtml = "", tutup } = {}) {
  const d = document.createElement("dialog");
  d.className = "jm-dlg jm-dlg-lebar kg-dlg"; d.setAttribute("aria-labelledby", "akgTautJ");
  const terkirim = new Set();
  let kini = 0;
  const belum = () => butir.length - terkirim.size;
  const tombolWaHtml = (r) => (waAman(r.url_wa) ? `<a class="jm-tbl jm-tbl-utama" data-wa href="${esc(waAman(r.url_wa))}" target="_blank" rel="noopener noreferrer">${ikon("whatsapp", 16)}<span>${esc(t("akg.tautan.wa"))}</span></a>` : "");
  const kartuHtml = (r) => `<section class="kg-blok"><span class="kg-sel"><b>${esc(r.nama || "")}</b><small>${esc(t("akg.tautan.sampai", { tanggal: waktu(r.berlaku_sampai) }))}</small></span>
    <div class="jm-aksi">${tombolWaHtml(r)}${r.pesan_wa ? tombolHtml({ salin: "pesan" }, "kutip", "akg.tautan.salin_pesan", "") : ""}${tombolHtml({ salin: "tautan" }, "salin", "akg.tautan.salin", "")}${butir.length > 1 ? tombolHtml({ lanjut: "" }, "panah-kanan", "akg.tautan.lanjut", "") : ""}</div>
    <details class="jm-ak-lipat"><summary><span>${esc(t("akg.tautan.lihat"))}</span></summary><code class="kg-kode">${esc(r.tautan)}</code></details></section>`;
  const daftarHtml = () => `<ul class="kg-antre">${butir.map((r, i) => `<li><button type="button" class="jm-tbl jm-tbl-kecil" data-pilih="${Number(i)}"${i === kini ? ' aria-current="true"' : ""}>${terkirim.has(i) ? `${ikon("centang", 14)}<span class="sr">${esc(t("akg.a.s.dikirim"))}</span>` : ""}<span>${esc(r.nama || "")}</span></button></li>`).join("")}</ul>`;
  const gambar = () => {
    d.querySelector("[data-isi]").innerHTML = butir.length ? `<p class="kg-kemajuan" role="status">${esc(t("akg.tautan.maju", { a: angka(terkirim.size), n: angka(butir.length) }))}</p>${kartuHtml(butir[kini])}${butir.length > 1 ? daftarHtml() : ""}` : "";
  };
  d.innerHTML = `<h2 id="akgTautJ">${esc(judul)}</h2>${butir.length ? pesanHtml("galat", t("akg.tautan.sekali")) : ""}<div data-isi></div>` + lainHtml + `
    <div data-st aria-live="polite"></div><div class="jm-aksi"><button type="button" class="jm-tbl" data-tutup>${esc(t("jm.tutup"))}</button></div>`;
  gambar();
  const tandai = () => { terkirim.add(kini); if (dikirim && !butir[kini]._dikirim) { butir[kini]._dikirim = true; dikirim(butir[kini]); } };
  const maju = () => { for (let n = 1; n <= butir.length; n++) { const i = (kini + n) % butir.length; if (!terkirim.has(i)) { kini = i; return; } } };
  // tautan hanya tampil sekali: menutup saat masih ada yang belum dikirim bertanya dulu
  const coba = () => { if (!belum() || confirm(t("akg.tautan.tutup_tanya", { n: angka(belum()) }))) d.close(); };
  if (butir.length) d.setAttribute("closedby", "none");
  d.addEventListener("cancel", (e) => { e.preventDefault(); coba(); });
  d.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); if (!e.repeat) coba(); } });
  d.addEventListener("click", async (e) => {
    const s = e.target.closest("[data-salin]"), p = e.target.closest("[data-pilih]"), st = d.querySelector("[data-st]");
    if (e.target.closest("[data-tutup]")) coba();
    else if (e.target.closest("[data-wa]")) { tandai(); nanti(() => { maju(); gambar(); }); } // tautan dibuka dulu, baru kartu berganti
    else if (p) { kini = Number(p.dataset.pilih); st.replaceChildren(); gambar(); }
    else if (e.target.closest("[data-lanjut]")) { kini = (kini + 1) % butir.length; st.replaceChildren(); gambar(); }
    else if (s) {
      const r = butir[kini];
      try { await navigator.clipboard.writeText(s.dataset.salin === "pesan" ? r.pesan_wa : r.tautan); st.innerHTML = pesanHtml("ok", t("akg.tautan.tersalin")); tandai(); gambar(); }
      catch (x) { st.innerHTML = pesanHtml("galat", t("akg.tautan.salin_gagal")); }
    }
  });
  d.addEventListener("close", () => { d.remove(); tutup?.(); });
  document.body.append(d); d.showModal();
}

/* ---------- calon anggota ---------- */
const PIL_CALON = { menunggu: "jm-pil-warn", dihubungi: "", mengisi: "", terdaftar: "jm-pil-ok", ditolak: "jm-pil-bad" };
export function panelCalon(panel, { buka }) {
  let baris = [];
  panel.innerHTML = `${kepalaTab("daftar2", "akg.c.ey", "akg.c.j", "akg.c.d")}<div class="kg-papan"><div data-st aria-live="polite"></div><div data-tabel>${hantuHtml(4)}</div></div>`;
  const el = panel.querySelector("[data-tabel]"), st = panel.querySelector("[data-st]");
  const kabari = (j, teks) => { st.innerHTML = teks ? pesanHtml(j, teks) : ""; };
  const K = (k, tampil, lain = {}) => ({ k, judul: t("akg.c.k." + k), tampil, ...lain });
  const aksiHtml = (r) => (["terdaftar", "ditolak"].includes(r.status) ? (r.alasan ? `<small class="jm-bantu">${esc(r.alasan)}</small>` : "")
    : `<span class="jm-aksi">${aksiBtnHtml({ "kontak": Number(r.id) }, "ubah", "akg.c.kontak")}${r.surel || r.telepon ? aksiBtnHtml({ "taut": Number(r.id) }, "tautan", "akg.c.tautan") : ""}${r.status === "menunggu" ? aksiBtnHtml({ "hubungi": Number(r.id) }, "centang", "akg.c.dihubungi") : ""}${aksiBtnHtml({ "tolak": Number(r.id) }, "silang", "akg.c.tolak", "jm-tbl-bahaya")}</span>`);
  function gambar() {
    const n = (s) => baris.filter((r) => r.status === s).length;
    ubinKepala(panel, [{ ikon: "jam", nilai: n("menunggu"), label: t("akg.c.s.menunggu") }, { ikon: "surel", nilai: n("dihubungi") + n("mengisi"), label: t("akg.c.u.proses") }, { ikon: "centang", nilai: n("terdaftar"), label: t("akg.c.s.terdaftar") }, { ikon: "peringatan", nilai: baris.filter((r) => !r.surel && !r.telepon && !["terdaftar", "ditolak"].includes(r.status)).length, label: t("akg.c.u.tanpa_kontak") }]);
    if (!baris.length) { el.innerHTML = `<div class="jm-kosong">${ikon("info", 32)}<p>${esc(t("akg.c.kosong"))}</p>${tombolHtml({ "ke-muat": "" }, "unggah", "akg.t.muat", "")}</div>`; return; }
    pasangTabel(el, {
      baris, per: 20, cari: true, kosong: "akg.c.kosong", galatHtml: keadaan, awal: { k: "prioritas", arah: 1 },
      kolom: [
        K("nama", (r) => `<span class="kg-sel"><b>${esc(namaLengkap(r))}</b><small>${esc([r.jabatan, r.unit].filter(Boolean).join(", "))}</small></span>`, { teks: (r) => [r.nama, r.jabatan, r.unit, r.no_usulan].filter(Boolean).join(" "), nilai: (r) => r.nama }),
        K("prioritas", (r) => (r.prioritas ? pilHtml(r.prioritas === "A" ? "jm-pil-bad" : r.prioritas === "B" ? "jm-pil-warn" : "", t("akg.c.p." + r.prioritas)) : "-"), { saring: true, label: (v) => (v ? t("akg.c.p." + v) : t("akg.c.p.kosong")), nilai: (r) => r.prioritas || "Z" }),
        K("kontak", kontakHtml, { urut: false, teks: (r) => [r.surel, r.telepon].filter(Boolean).join(" ") }),
        K("status", (r) => pilHtml(PIL_CALON[r.status] ?? "", t("akg.c.s." + r.status)), { saring: true, label: (v) => t("akg.c.s." + v) }),
        K("aksi", aksiHtml, { urut: false, cari: false, csv: false }),
      ],
    });
  }
  async function muat() {
    try { baris = (await api("/api/admin/anggota-calon")).baris; } catch (e) { el.innerHTML = keadaan(e.kode || "umum"); return; }
    nanti(gambar);
  }
  const ubah = async (id, badan, pesan) => { await api("/api/admin/anggota-calon/" + id, { metode: "PATCH", badan }); kabari("ok", t(pesan)); muat(); };
  panel.addEventListener("click", async (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const d = b.dataset, r = baris.find((x) => x.id === Number(d.kontak || d.taut || d.hubungi || d.tolak));
    if ("keMuat" in d) buka("muat");
    else if (d.aksi === "ulang") { el.innerHTML = hantuHtml(4); muat(); }
    else if (!r) return;
    else if (d.kontak) jendelaBorang({ judul: t("akg.c.kontak_j", { nama: r.nama }), tombol: t("jm.simpan"), medan: [{ nama: "surel", label: "akg.c.f.surel", jenis: "teks", maks: 120, nilai: r.surel, bantu: "akg.c.b.kontak" }, { nama: "telepon", label: "akg.c.f.telepon", jenis: "teks", maks: 25, nilai: r.telepon }],
      kirim: (isi) => ubah(r.id, { surel: isi.surel ?? "", telepon: isi.telepon ?? "" }, "akg.c.kontak_ok") });
    else if (d.tolak) jendelaBorang({ judul: t("akg.c.tolak_j", { nama: r.nama }), tombol: t("akg.c.tolak"), ikonTombol: "silang", medan: [{ nama: "alasan", label: "akg.c.f.alasan", jenis: "panjang", wajib: true, min: 3, maks: 300 }], kirim: (isi) => ubah(r.id, { status: "ditolak", alasan: isi.alasan }, "akg.c.tolak_ok") });
    else if (d.hubungi) { b.disabled = true; try { await ubah(r.id, { status: "dihubungi" }, "akg.c.dihubungi_ok"); } catch (x) { b.disabled = false; kabari("galat", galatTeks(x.kode || "jaringan")); } }
    else if (d.taut) {
      b.disabled = true;
      try { const h = await api(`/api/admin/anggota-calon/${r.id}/tautan`, { metode: "POST", badan: {} }); kabari("ok", ""); bukaTautan(t("akg.c.tautan_j", { nama: r.nama }), [{ ...h, nama: namaLengkap(r) }], { tutup: muat }); }
      catch (x) { kabari("galat", x.kode === "konflik" ? t("akg.c.tautan_konflik") : galatTeks(x.kode || "jaringan")); }
      b.disabled = false;
    }
  });
  muat();
}

/* ---------- akun dari baris anggota ---------- */
// status undangan dari server; yang pertama memuat spasi, jadi dirakit supaya bukan teks layar tertanam
const BELUM_KIRIM = ["belum", "dikirim"].join(" ");
const PIL_UND = { [BELUM_KIRIM]: "jm-pil-warn", dikirim: "", dibuka: "", aktif: "jm-pil-ok" };
const KODE_UND = { [BELUM_KIRIM]: "belum", dikirim: "dikirim", dibuka: "dibuka", aktif: "aktif" };
const MAKS_MASSAL = 50;
export function panelAkunMassal(panel, { buka }) {
  let basis = [], undangan = [];
  panel.innerHTML = `${kepalaTab("kunci", "akg.a.ey", "akg.a.j", "akg.a.d")}<div class="kg-papan"><div data-st aria-live="polite"></div>
    <section class="jm-kartu kg-blok" aria-labelledby="akgBuatJ"><h3 class="jm-ex-hd" id="akgBuatJ">${ikon("tambah", 20)}<span>${esc(t("akg.a.buat_j"))}</span></h3><p class="jm-bantu">${esc(t("akg.a.buat_d", { n: angka(MAKS_MASSAL) }))}</p><div data-basis>${hantuHtml(4)}</div></section>
    <section class="jm-kartu kg-blok" aria-labelledby="akgUndJ"><h3 class="jm-ex-hd" id="akgUndJ">${ikon("surel", 20)}<span>${esc(t("akg.a.und_j"))}</span></h3><div data-und>${hantuHtml(3)}</div></section></div>`;
  const elB = panel.querySelector("[data-basis]"), elU = panel.querySelector("[data-und]"), st = panel.querySelector("[data-st]");
  const kabari = (j, teks) => { st.innerHTML = teks ? pesanHtml(j, teks) : ""; if (teks) st.scrollIntoView({ block: "nearest" }); };
  const KB = (k, tampil, lain = {}) => ({ k, judul: t("akg.a.k." + k), tampil, ...lain });
  const hasilLainHtml = (h) => { const lain = h.filter((x) => x.status !== "dibuat"); return lain.length ? `<h3>${esc(t("akg.a.hasil_lain"))}</h3><ul class="kg-tautan">${lain.map((x) => `<li><span class="kg-sel"><b>${esc(x.nama || x.anggota_id)}</b><small>${esc(t("akg.a.h." + x.status))}</small></span></li>`).join("")}</ul>` : ""; };
  const dikirim = (r) => api(`/api/admin/akun-massal/${Number(r.akun_id)}/dikirim`, { metode: "POST", badan: {} }).catch(() => {});
  async function buat(pilihan) {
    if (pilihan.length > MAKS_MASSAL) return kabari("galat", t("akg.a.terlalu_banyak", { n: angka(MAKS_MASSAL) }));
    kabari("ok", t("akg.a.membuat", { n: angka(pilihan.length) }));
    try {
      const { hasil } = await api("/api/admin/akun-massal", { metode: "POST", badan: { ids: pilihan.map((r) => r.id) } });
      kabari("ok", "");
      bukaTautan(t("akg.a.hasil_j", { n: angka(hasil.filter((x) => x.status === "dibuat").length) }), hasil.filter((x) => x.status === "dibuat"), { dikirim, lainHtml: hasilLainHtml(hasil), tutup: muat });
    } catch (e) { kabari("galat", galatTeks(e.kode || "jaringan")); }
  }
  function gambarBasis() {
    if (!basis.length) { elB.innerHTML = `<div class="jm-kosong">${ikon("info", 32)}<p>${esc(t("akg.a.basis_kosong"))}</p>${tombolHtml({ "ke-muat": "" }, "unggah", "akg.t.muat", "")}</div>`; return; }
    const layak = basis.filter((r) => !r.akun_id && !r.tanda && r.status !== "wafat");
    pasangTabel(elB, {
      baris: layak, per: 20, cari: true, kosong: "akg.a.semua_berakun", idBaris: (r) => r.id, galatHtml: keadaan, awal: { k: "nama", arah: 1 },
      aksi: [{ k: "buat", label: t("akg.a.buat"), ikon: "kunci", jalankan: (isi) => buat(isi) }],
      kolom: [
        KB("nama", (r) => `<span class="kg-sel"><b>${esc(r.nama)}</b><small>${esc([r.no_anggota, r.instansi].filter(Boolean).join(", "))}</small></span>`, { teks: (r) => [r.nama, r.no_anggota, r.instansi].filter(Boolean).join(" ") }),
        KB("jenis", (r) => (r.jenis ? pilHtml("", label("adm.anggota.jenis.", r.jenis)) : "-"), { saring: true, label: (v) => label("adm.anggota.jenis.", v) }),
        KB("surel", (r) => (r.surel ? esc(r.surel) : pilHtml("jm-pil-warn", t("akg.a.tanpa_surel"))), { saring: true, faset: (r) => [r.surel ? "ada" : "kosong"], label: (v) => t("akg.a.surel." + v) }),
        KB("status", (r) => (r.status ? pilHtml(r.status === "aktif" ? "jm-pil-ok" : "jm-pil-warn", label("adm.anggota.status.", r.status)) : "-"), { saring: true, label: (v) => label("adm.anggota.status.", v) }),
      ],
    });
  }
  const aksiUndHtml = (r) => (r.status === "aktif" ? "" : `<span class="jm-aksi">${aksiBtnHtml({ "ulang": Number(r.akun_id) }, "tautan", "akg.a.ulang")}${r.status === BELUM_KIRIM ? aksiBtnHtml({ "dikirim": Number(r.akun_id) }, "centang", "akg.a.tandai") : ""}</span>`);
  function gambarUnd() {
    const n = (s) => undangan.filter((r) => r.status === s).length;
    ubinKepala(panel, [{ ikon: "orang", nilai: basis.filter((r) => r.akun_id).length, label: t("akg.a.u.berakun") }, { ikon: "jam", nilai: n(BELUM_KIRIM), label: t("akg.a.s.belum") }, { ikon: "surel", nilai: n("dikirim") + n("dibuka"), label: t("akg.a.u.menunggu") }, { ikon: "centang", nilai: n("aktif"), label: t("akg.a.s.aktif") }]);
    pasangTabel(elU, {
      baris: undangan, per: 15, cari: true, kosong: "akg.a.und_kosong", idBaris: (r) => r.akun_id, galatHtml: keadaan,
      kolom: [
        KB("nama", (r) => `<span class="kg-sel"><b>${esc(r.nama)}</b><small>${esc(r.surel || "")}</small></span>`, { teks: (r) => [r.nama, r.surel].join(" ") }),
        KB("und", (r) => pilHtml(PIL_UND[r.status] ?? "", t("akg.a.s." + (KODE_UND[r.status] ?? "belum"))), { saring: true, nilai: (r) => r.status, label: (v) => t("akg.a.s." + (KODE_UND[v] ?? "belum")) }),
        KB("dikirim", (r) => esc(waktu(r.dikirim_pada)), { nilai: (r) => r.dikirim_pada ?? 0 }), KB("dibuka", (r) => esc(waktu(r.dibuka_pada)), { nilai: (r) => r.dibuka_pada ?? 0 }),
        KB("kali", (r) => esc(angka(r.kali ?? 0)), { num: true }), KB("aksi", aksiUndHtml, { urut: false, cari: false, csv: false }),
      ],
    });
  }
  async function muat() {
    try { [basis, undangan] = await Promise.all([api("/api/admin/anggota-basis").then((d) => d.baris), api("/api/admin/akun-massal").then((d) => d.baris)]); }
    catch (e) { elB.innerHTML = keadaan(e.kode || "umum"); elU.innerHTML = ""; return; }
    nanti(() => { gambarBasis(); gambarUnd(); });
  }
  panel.addEventListener("click", async (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const d = b.dataset;
    if ("keMuat" in d) buka("muat");
    else if (d.aksi === "ulang") { elB.innerHTML = hantuHtml(4); muat(); }
    else if (d.dikirim) { b.disabled = true; await dikirim({ akun_id: d.dikirim }); muat(); }
    else if (d.ulang) {
      const r = undangan.find((x) => x.akun_id === Number(d.ulang));
      b.disabled = true;
      try { const h = await api(`/api/admin/akun-massal/${Number(d.ulang)}/ulang`, { metode: "POST", badan: {} }); kabari("ok", ""); bukaTautan(t("akg.a.ulang_j", { nama: r?.nama ?? "" }), [{ ...h, nama: r?.nama }], { dikirim, tutup: muat }); }
      catch (x) { kabari("galat", galatTeks(x.kode || "jaringan")); }
      b.disabled = false;
    }
  });
  muat();
}

/* ---------- angka resmi ---------- */
const JENIS = ["individu", "utama", "perusahaan", "organisasi", "koperasi", "baru-registrasi", "lain"];
const angkaLiHtml = (n, teks) => `<li><b>${esc(angka(n))}</b><span>${esc(teks)}</span></li>`;
const rinciHtml = (a) => `<ul class="kg-angka">${angkaLiHtml(a.terdaftar, t("akg.r.terdaftar"))}${angkaLiHtml(a.aktif, t("akg.r.aktif"))}${JENIS.filter((j) => a.rinci?.jenis?.[j]).map((j) => angkaLiHtml(a.rinci.jenis[j], j === "lain" ? t("akg.r.lain") : label("adm.anggota.jenis.", j))).join("")}</ul>`;
export function panelAngka(panel, { buka }) {
  panel.innerHTML = `${kepalaTab("grafik", "akg.r.ey", "akg.r.j", "akg.r.d")}<div class="kg-papan" data-isi>${hantuHtml(4)}</div>`;
  const isi = panel.querySelector("[data-isi]");
  const tayangHtml = (a) => `<section class="jm-kartu kg-blok" aria-labelledby="akgTayangJ"><h3 class="jm-ex-hd" id="akgTayangJ">${ikon("siaran", 20)}<span>${esc(t("akg.r.tayang_j"))}</span></h3>
    ${a ? `<p>${esc(t("akg.r.per", { tanggal: tanggal(a.tanggal, { gaya: "panjang" }) }))}</p>${rinciHtml(a)}<p class="jm-bantu">${esc(a.definisi)}</p>` : `<p>${esc(t("akg.r.belum_tayang"))}</p>`}</section>`;
  const hitungHtml = (h) => `<section class="jm-kartu kg-blok" aria-labelledby="akgHitungJ"><h3 class="jm-ex-hd" id="akgHitungJ">${ikon("kalkulator", 20)}<span>${esc(t("akg.r.hitung_j"))}</span></h3>
    ${h ? `<p>${esc(t("akg.r.per", { tanggal: tanggal(h.tanggal, { gaya: "panjang" }) }))}</p>${rinciHtml(h)}
      <form class="jm-form" data-tayang><div class="jm-medan"><label for="akgDef">${esc(t("akg.r.definisi"))}</label><textarea class="jm-isian" id="akgDef" name="definisi" rows="4" minlength="20" maxlength="1000" required aria-describedby="akgDefB">${esc(h.definisi)}</textarea><p class="jm-bantu" id="akgDefB">${esc(t("akg.r.definisi_b"))}</p></div>
      <div class="bo-status" aria-live="polite"></div><div class="jm-aksi"><button type="submit" class="jm-tbl jm-tbl-utama">${ikon("siaran", 16)}<span>${esc(t("akg.r.tayangkan"))}</span></button></div></form>`
      : `<p>${esc(t("akg.r.basis_kosong"))}</p><div class="jm-aksi">${tombolHtml({ "ke-muat": "" }, "unggah", "akg.t.muat", "")}</div>`}</section>`;
  const kep = (k) => `<th scope="col">${esc(t(k))}</th>`;
  const riwayatHtml = (r) => `<section class="jm-kartu kg-blok" aria-labelledby="akgRiwAJ"><h3 class="jm-ex-hd" id="akgRiwAJ">${ikon("jejak", 20)}<span>${esc(t("akg.r.riwayat"))}</span></h3><div class="jm-gulir"><table class="jm-tabel"><thead><tr>${kep("akg.r.k.tanggal")}${kep("akg.r.terdaftar")}${kep("akg.r.aktif")}${kep("akg.r.k.oleh")}</tr></thead><tbody>${r.length ? r.map((x) =>
    `<tr><td data-l="${esc(t("akg.r.k.tanggal"))}" data-urut="${esc(x.tanggal)}">${esc(tanggal(x.tanggal))}</td><td class="jm-num" data-l="${esc(t("akg.r.terdaftar"))}">${esc(angka(x.terdaftar))}</td><td class="jm-num" data-l="${esc(t("akg.r.aktif"))}">${esc(angka(x.aktif))}</td><td data-l="${esc(t("akg.r.k.oleh"))}">${esc(x.oleh_nama || "-")}</td></tr>`).join("")
    : `<tr><td colspan="4">${esc(t("akg.r.riwayat_kosong"))}</td></tr>`}</tbody></table></div></section>`;
  async function muat() {
    let tayang, hitung = null;
    try {
      tayang = (await api("/api/anggota-angka")).angka;
      hitung = await api("/api/anggota-angka/hitung").catch((e) => { if (e.kode === "konflik") return null; throw e; });
    } catch (e) { isi.innerHTML = keadaan(e.kode || "umum"); return; }
    nanti(() => { isi.innerHTML = `<div class="kg-kisi">${tayangHtml(tayang)}${hitungHtml(hitung)}</div>${riwayatHtml(hitung?.riwayat ?? [])}`; });
  }
  panel.addEventListener("click", (e) => {
    if (e.target.closest("[data-ke-muat]")) buka("muat");
    else if (e.target.closest('[data-aksi="ulang"]')) { isi.innerHTML = hantuHtml(4); muat(); }
  });
  panel.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target, b = f.querySelector("[type=submit]"), st = f.querySelector(".bo-status");
    b.disabled = true; b.setAttribute("aria-busy", "true");
    try { await api("/api/anggota-angka", { metode: "POST", badan: { definisi: f.elements.definisi.value.trim() } }); await muat(); }
    catch (x) { st.innerHTML = pesanHtml("galat", galatTeks(x.kode || "jaringan")); b.disabled = false; b.removeAttribute("aria-busy"); }
  });
  muat();
}
