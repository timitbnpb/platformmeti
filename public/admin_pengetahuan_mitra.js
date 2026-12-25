/* /admin tab Mitra, Naskah kebijakan, dan Kliping (PENGETAHUAN-MITRA K-1, K-2, K-10, K-11, K-12). Hak ditegakkan server (admin, super).
   Dimuat saat tabnya dibuka. Naskah baru tampil ke anggota sesudah izin penulis dicatat di sini; catatan izin hanya bertambah.
   Permintaan kerja sama memuat data pribadi: hanya tampil di sini, tidak diekspor. Muat data membaca berkas JSON di peramban, pratinjau dulu, lalu simpan.
   INP: bagian aktif berubah seketika; tabel menyusul lewat nanti(). */
import { t, angka, tanggal } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml, galatTeks, pesanHtml } from "/inti/umum.js";
import { jendelaBorang } from "/inti/borang.js";
import { unggahHtml } from "/inti/unggah.js";
import { gambarBersih } from "/unggah.js";
import { pasangTabel } from "/admin_tabel.js";
import { kepalaTab, ubinKepala, keadaan, semuaHalaman } from "/admin_umum.js";

const JENIS = ["nota_kesepahaman", "kerja_sama_acara", "sponsor", "dukungan", "anggota_lembaga"];
const PIL = { terbit: "jm-pil-ok", draf: "jm-pil-warn", arsip: "", berjalan: "jm-pil-ok", selesai: "", penjajakan: "jm-pil-warn", berhenti: "jm-pil-bad", baru: "jm-pil-warn", ditinjau: "", dijawab: "jm-pil-ok", ditolak: "jm-pil-bad",
  diberikan: "jm-pil-ok", belum: "jm-pil-warn", dicabut: "jm-pil-bad", publik: "jm-pil-ok", internal: "jm-pil-warn", tayang: "jm-pil-ok", sembunyi: "", aktif: "jm-pil-ok", ditarik: "jm-pil-bad", dibatalkan: "" };
const tgl = (u) => tanggal(new Date(u * 1000).toISOString().slice(0, 10));
const hariIni = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const pilHtml = (awalan, s) => `<span class="jm-pil ${esc(PIL[s] || "")}">${esc(t(awalan + s))}</span>`;
const selHtml = (utama, kecil) => `<span class="spo-adm-sel"><b>${esc(utama)}</b>${kecil ? `<small>${esc(kecil)}</small>` : ""}</span>`;
const ATR = { buka: "data-buka", batal: "data-batal", izin: "data-izin" };
const tombolHtml = (kunci, id, ik = "ubah", data = "buka") => `<button type="button" class="jm-tbl jm-tbl-kecil" ${ATR[data]}="${Number(id)}">${ikon(ik, 14)}<span>${esc(t(kunci))}</span></button>`;
const opsi = (daftar, awalan, kosong) => [...(kosong ? [["", t(kosong)]] : []), ...daftar.map((s) => [s, t(awalan + s)])];
const K = (k, tampil, lain = {}) => ({ k, judul: t("apm.k." + k), tampil, ...lain });
const kAksi = (kunci = "apm.ubah", ik) => K("aksi", (r) => tombolHtml(kunci, r.id, ik), { urut: false, cari: false, kls: "jm-nowrap" });
const kepalaBar = (panel, { lihat, tabs, label }) => `${tabs ? `<div class="jm-tab jm-tab-rata" role="tablist" aria-label="${esc(t(label))}">${tabs.map(([k, ik]) => `<button type="button" role="tab" data-bagian="${esc(k)}" aria-selected="${esc(k === tabs[0][0])}">${ikon(ik, 16)}<span>${esc(t("apm.t." + k))}</span></button>`).join("")}</div>` : ""}
  <div class="spo-adm-bar">${lihat ? `<a class="jm-tbl jm-tbl-kecil" href="${esc(lihat[0])}" target="_blank" rel="noopener">${ikon("tautan", 14)}<span>${esc(t(lihat[1]))}</span></a>` : ""}<button type="button" class="jm-tbl jm-tbl-kecil" data-muat>${ikon("unggah", 14)}<span>${esc(t("apm.muat"))}</span></button><button type="button" class="jm-tbl jm-tbl-utama" data-tambah>${ikon("tambah", 16)}<span></span></button></div>
  <div data-host>${hantuHtml(4)}</div>`;

/* ---------- muat data dari berkas JSON: { baris: [...] } atau daftar baris ---------- */
const heksa = async (buf) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", buf))].map((b) => b.toString(16).padStart(2, "0")).join("");
export function bukaMuat(jenis, selesai) {
  const d = document.createElement("dialog");
  d.className = "jm-dlg jm-dlg-lebar un-muat"; d.setAttribute("aria-labelledby", "apmMuatJ");
  d.innerHTML = `<form class="jm-form"><h2 id="apmMuatJ">${esc(t("apm.muat.j." + jenis))}</h2><p class="jm-bantu">${esc(t("apm.muat.d." + jenis))}</p>
    ${unggahHtml({ id: "apmMuatBerkas", terima: ".json,application/json", maks: 1 << 20, bantu: t("apm.muat.bantu"), ikon: "unggah" })}
    <div class="un-muat-hasil" aria-live="polite"></div><div class="bo-status" aria-live="polite"></div>
    <div class="jm-aksi"><button type="submit" class="jm-tbl jm-tbl-utama" disabled>${ikon("centang", 16)}<span>${esc(t("umu.simpan"))}</span></button><button type="button" class="jm-tbl" data-tutup>${esc(t("jm.batal"))}</button></div></form>
    <section class="un-muat-riwayat"><h3>${esc(t("umu.riwayat"))}</h3><div data-riwayat>${hantuHtml(2)}</div></section>`;
  const form = d.querySelector("form"), hasil = d.querySelector(".un-muat-hasil"), st = d.querySelector(".bo-status"), kirim = form.querySelector("[type=submit]"), riw = d.querySelector("[data-riwayat]");
  let badan = null;
  const ringkas = (r) => `<div class="un-muat-angka">${[["jumlah", r.jumlah], ["baru", r.baru], ["ganda", r.ganda.length], ["galat", r.galat.length]].map(([k, n]) => `<span><b>${esc(angka(n))}</b>${esc(t("umu.n." + k))}</span>`).join("")}</div>
    ${r.galat.length ? `<ul class="un-muat-galat">${r.galat.slice(0, 20).map((g) => `<li>${esc(t("umu.baris_galat", { n: angka(g.baris), medan: g.medan.join(", ") }))}</li>`).join("")}</ul>${r.galat.length > 20 ? `<p class="jm-bantu">${esc(t("umu.galat_lain", { n: angka(r.galat.length - 20) }))}</p>` : ""}` : ""}
    ${!r.galat.length && !r.baru ? pesanHtml("galat", t("umu.tak_baru")) : ""}`;
  async function pratinjau(f) {
    badan = null; kirim.disabled = true; st.innerHTML = "";
    if (!f) { hasil.innerHTML = ""; return; }
    hasil.innerHTML = hantuHtml(2);
    try {
      const buf = await f.arrayBuffer();
      let isi; try { isi = JSON.parse(new TextDecoder().decode(buf)); } catch { hasil.innerHTML = pesanHtml("galat", t("apm.muat.bukan_json")); return; }
      const baris = Array.isArray(isi) ? isi : isi?.baris;
      if (!Array.isArray(baris) || !baris.length || baris.length > 1000) { hasil.innerHTML = pesanHtml("galat", t(Array.isArray(baris) && baris.length ? "umu.terlalu_banyak" : "umu.kosong_berkas")); return; }
      const kirimkan = { nama_berkas: f.name.slice(0, 160), sha256: await heksa(buf), baris };
      const r = await api("/api/admin/muat/" + jenis, { metode: "POST", badan: { ...kirimkan, pratinjau: true } });
      hasil.innerHTML = ringkas(r);
      if (!r.galat.length && r.baru) { badan = kirimkan; kirim.disabled = false; }
    } catch (e) { hasil.innerHTML = e.kode === "fitur_belum_aktif" ? keadaan(e.kode) : pesanHtml("galat", galatTeks(e.kode || "jaringan")); }
  }
  async function riwayat() {
    try {
      const { baris } = await api("/api/admin/muat/" + jenis), kol = ["berkas", "jumlah", "waktu", "status"];
      riw.innerHTML = baris.length ? `<div class="jm-gulir"><table class="jm-tabel" data-urut="tidak"><thead><tr>${kol.map((k) => `<th scope="col">${esc(t("umu.r." + k))}</th>`).join("")}<th scope="col"><span class="sr">${esc(t("umu.r.aksi"))}</span></th></tr></thead><tbody>${baris.map((b) =>
        `<tr><td data-label="${esc(t("umu.r.berkas"))}">${esc(b.nama_berkas)}</td><td data-label="${esc(t("umu.r.jumlah"))}">${esc(angka(b.jumlah))}</td><td data-label="${esc(t("umu.r.waktu"))}">${esc(tgl(b.dibuat))}${b.oleh_nama ? `<br><small>${esc(b.oleh_nama)}</small>` : ""}</td><td data-label="${esc(t("umu.r.status"))}">${pilHtml("umu.s.", b.status)}</td><td>${b.status === "aktif" ? tombolHtml("umu.batalkan", b.id, "silang", "batal") : ""}</td></tr>`).join("")}</tbody></table></div>` : `<p class="jm-bantu">${esc(t("umu.riwayat_kosong"))}</p>`;
    } catch (e) { riw.innerHTML = keadaan(e.kode || "umum"); }
  }
  d.addEventListener("unggah:ubah", (e) => pratinjau(e.detail));
  d.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-batal]");
    if (e.target.closest("[data-tutup]")) d.close();
    else if (b && confirm(t("umu.batalkan_tanya"))) {
      b.disabled = true;
      try { const r = await api(`/api/admin/muat/${jenis}/${b.dataset.batal}/batal`, { metode: "POST", badan: {} }); st.innerHTML = pesanHtml("ok", t("umu.dibatalkan", { n: angka(r.dibatalkan), m: angka(r.dipertahankan) })); selesai?.(); }
      catch (x) { st.innerHTML = pesanHtml("galat", galatTeks(x.kode || "jaringan")); }
      riwayat();
    }
  });
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!badan) return;
    kirim.disabled = true; kirim.setAttribute("aria-busy", "true");
    try { const r = await api("/api/admin/muat/" + jenis, { metode: "POST", badan: { ...badan, pratinjau: false } }); badan = null; hasil.innerHTML = ""; st.innerHTML = pesanHtml("ok", t("umu.tersimpan", { n: angka(r.baru) })); selesai?.(); riwayat(); }
    catch (x) { st.innerHTML = pesanHtml("galat", galatTeks(x.kode || "jaringan")); kirim.disabled = false; }
    kirim.removeAttribute("aria-busy");
  });
  d.addEventListener("close", () => d.remove());
  document.body.append(d); d.showModal(); riwayat();
}
async function unggah(url, file, bersih) {
  const badan = bersih ? await gambarBersih(file).catch(() => file) : file;
  const r = await fetch(url, { method: "POST", credentials: "same-origin", headers: { "x-pb": "1", "content-type": badan.type || "application/octet-stream" }, body: badan }).catch(() => null);
  if (!r?.ok) throw { teks: t(r?.status === 409 ? "apm.logo.tanpa_izin" : "apm.gagal_berkas") };
}
// Kerangka bersama: pendengar klik, tombol tambah dan muat, muat ulang.
function kerangka(panel, { jenisMuat, muat, tambah, buka, bagian }) {
  const host = panel.querySelector("[data-host]");
  panel.addEventListener("click", (e) => {
    const s = e.target.closest("[data-bagian]"), b = e.target.closest("[data-buka]");
    if (s) { for (const x of panel.querySelectorAll("[data-bagian]")) x.setAttribute("aria-selected", String(x === s)); bagian?.(s.dataset.bagian); }
    else if (e.target.closest("[data-tambah]")) tambah();
    else if (e.target.closest("[data-muat]")) bukaMuat(jenisMuat, muat);
    else if (b) buka(Number(b.dataset.buka), b);
    else if (e.target.closest('[data-aksi="ulang"]')) { host.innerHTML = hantuHtml(4); nanti(muat); }
  });
  nanti(muat);
  return host;
}

/* ---------- tab Mitra: permintaan masuk, mitra, hubungan ---------- */
export function panelMitra(panel) {
  let bagian = "masuk", D = null;
  panel.innerHTML = kepalaTab("sambung", "apm.mt.ey", "apm.mt.j", "apm.mt.d") + kepalaBar(panel, { lihat: ["/mitra", "apm.mt.lihat"], tabs: [["masuk", "surel"], ["mitra", "gedung"], ["hubungan", "sambung"]], label: "apm.mt.tab" });
  const tambah = panel.querySelector("[data-tambah]");
  const namaMitra = (id) => D.mitra.find((m) => m.id === id)?.nama || "";
  const KOLOM = {
    masuk: () => [
      K("batas", (r) => `<span class="spo-adm-sel"><b>${esc(tgl(r.batas_jawab))}</b>${r.lewat ? `<small><span class="jm-pil jm-pil-bad">${esc(t("apm.lewat"))}</span></small>` : ""}</span>`, { nilai: (r) => r.batas_jawab, kls: "jm-nowrap" }),
      K("lembaga", (r) => selHtml(r.lembaga, [r.nama, r.jabatan, r.negara].filter(Boolean).join(", ")), { teks: (r) => `${r.lembaga} ${r.nama}` }),
      K("kontak", (r) => `<span class="spo-adm-sel"><a href="mailto:${esc(r.surel)}">${esc(r.surel)}</a>${r.telepon ? `<small>${esc(r.telepon)}</small>` : ""}</span>`, { nilai: (r) => r.surel }),
      K("bentuk", (r) => esc(t("mtr.j." + r.bentuk)), { nilai: (r) => r.bentuk }),
      K("penanggung", (r) => esc(r.penanggung_nama || t("apm.belum_ditunjuk")), { nilai: (r) => r.penanggung_nama || "" }),
      K("status", (r) => pilHtml("apm.ms.", r.status), { saring: true, pilihan: ["baru", "ditinjau", "dijawab", "ditolak", "selesai"], label: (v) => t("apm.ms." + v) }), kAksi("apm.tindak"),
    ],
    mitra: () => [
      K("nama", (r) => selHtml(r.nama, r.negara), { teks: (r) => `${r.nama} ${r.negara || ""}` }),
      K("hubungan", (r) => esc(angka(D.hubungan.filter((h) => h.mitra_id === r.id).length)), { nilai: (r) => D.hubungan.filter((h) => h.mitra_id === r.id).length, num: true }),
      K("logo", (r) => (r.ada_logo && r.status === "terbit" ? `<img class="spo-adm-logo" src="/api/mitra/logo/${Number(r.id)}" alt="" width="96" height="32" loading="lazy">` : esc(t(r.ada_logo ? "apm.ada" : r.logo_izin ? "apm.logo.berizin" : "apm.logo.belum_izin"))), { nilai: (r) => (r.ada_logo ? 2 : r.logo_izin ? 1 : 0) }),
      K("status", (r) => pilHtml("apm.s.", r.status), { saring: true, pilihan: ["draf", "terbit", "arsip"], label: (v) => t("apm.s." + v) }), kAksi(),
    ],
    hubungan: () => [
      K("nama", (r) => selHtml(namaMitra(r.mitra_id), r.lingkup === "internasional" ? t("apm.internasional") : ""), { nilai: (r) => namaMitra(r.mitra_id) }),
      K("jenis", (r) => selHtml(r.jenis ? t("mtr.j." + r.jenis) : t("mtr.j.penjajakan"), r.bentuk), { nilai: (r) => r.jenis || "", saring: true, pilihan: JENIS, label: (v) => t("mtr.j." + v) }),
      K("mulai", (r) => esc(r.mulai || "-"), { kls: "jm-nowrap" }),
      K("bukti", (r) => (r.bukti_url ? `<a href="${esc(r.bukti_url)}" target="_blank" rel="noopener noreferrer">${esc(t("mtr.sumber.buka"))}</a>` : esc(t(r.sah ? "apm.disahkan" : "apm.tanpa_bukti"))), { nilai: (r) => (r.bukti_url ? 2 : r.sah ? 1 : 0) }),
      K("hstatus", (r) => pilHtml("mtr.s.", r.status), { nilai: (r) => r.status, saring: true, pilihan: ["penjajakan", "berjalan", "selesai", "berhenti"], label: (v) => t("mtr.s." + v) }),
      K("tampil", (r) => pilHtml("apm.tp.", r.tampil), { nilai: (r) => r.tampil, saring: true, pilihan: ["publik", "internal"], label: (v) => t("apm.tp." + v) }), kAksi(),
    ],
  };
  const MEDAN = {
    mitra: (r) => [
      { nama: "nama", label: "apm.k.nama", jenis: "teks", wajib: true, min: 2, maks: 160, nilai: r?.nama, penuh: true },
      { nama: "negara", label: "apm.f.negara", jenis: "teks", maks: 60, nilai: r?.negara }, { nama: "situs", label: "apm.f.situs", jenis: "tautan", maks: 300, nilai: r?.situs },
      { nama: "ringkas", label: "apm.f.ringkas", jenis: "panjang", maks: 600, nilai: r?.ringkas },
      { nama: "logo_izin", label: "apm.f.logo_izin", jenis: "panjang", min: 5, maks: 500, nilai: r?.logo_izin, bantu: "apm.b.logo_izin" },
      { nama: "status", label: "apm.k.status", jenis: "pilih", wajib: true, opsi: opsi(["draf", "terbit", "arsip"], "apm.s."), nilai: r?.status ?? "draf", bantu: "apm.b.status_mitra" },
    ],
    hubungan: (r) => [
      { nama: "mitra_id", label: "apm.k.nama", jenis: "pilih", nomor: true, wajib: true, opsi: [["", t("apm.pilih_mitra")], ...D.mitra.filter((m) => m.status !== "arsip").map((m) => [m.id, m.nama])], nilai: r?.mitra_id ?? "", penuh: true },
      { nama: "jenis", label: "apm.k.jenis", jenis: "pilih", opsi: opsi(JENIS, "mtr.j.", "apm.jenis_belum"), nilai: r?.jenis ?? "", bantu: "apm.b.jenis" },
      { nama: "lingkup", label: "apm.f.lingkup", jenis: "pilih", wajib: true, opsi: opsi(["nasional", "internasional"], "apm.lk."), nilai: r?.lingkup ?? "nasional" },
      { nama: "status", label: "apm.k.hstatus", jenis: "pilih", wajib: true, opsi: opsi(["penjajakan", "berjalan", "selesai", "berhenti"], "mtr.s."), nilai: r?.status ?? "penjajakan" },
      { nama: "mulai", label: "apm.k.mulai", jenis: "teks", maks: 10, nilai: r?.mulai, bantu: "apm.b.mulai" },
      { nama: "bentuk", label: "apm.f.bentuk", jenis: "panjang", maks: 600, nilai: r?.bentuk }, { nama: "tujuan", label: "apm.f.tujuan", jenis: "panjang", maks: 600, nilai: r?.tujuan },
      { nama: "kegiatan", label: "apm.f.kegiatan", jenis: "panjang", maks: 1000, nilai: r?.kegiatan },
      { nama: "bukti_url", label: "apm.f.bukti_url", jenis: "tautan", maks: 600, nilai: r?.bukti_url, bantu: "apm.b.bukti_url", penuh: true },
      { nama: "bukti_periksa", label: "apm.f.bukti_periksa", jenis: "tanggal", nilai: r?.bukti_periksa }, { nama: "bukti_catatan", label: "apm.f.bukti_catatan", jenis: "panjang", maks: 500, nilai: r?.bukti_catatan },
      { nama: "sah", teks: t("apm.f.sah"), jenis: "cek", nilai: !!r?.sah },
      { nama: "tampil", label: "apm.k.tampil", jenis: "pilih", wajib: true, opsi: opsi(["internal", "publik"], "apm.tp."), nilai: r?.tampil ?? "internal", bantu: "apm.b.tampil" },
    ],
  };
  function gambar() {
    ubinKepala(panel, [
      { ikon: "peringatan", nilai: D.perlu_tindakan, label: t("apm.u.lewat") }, { ikon: "surel", nilai: D.masuk.filter((m) => ["baru", "ditinjau"].includes(m.status)).length, label: t("apm.u.terbuka") },
      { ikon: "gedung", nilai: D.mitra.filter((m) => m.status === "terbit").length, label: t("apm.u.mitra") }, { ikon: "sambung", nilai: D.hubungan.filter((h) => h.tampil === "publik").length, label: t("apm.u.hubungan") },
    ]);
    pasangTabel(host, { baris: D[bagian], kolom: KOLOM[bagian](), per: 10, cari: true, kosong: "apm.kosong." + bagian, galatHtml: keadaan, awal: bagian === "masuk" ? null : { k: "nama", arah: 1 } });
  }
  async function muat() {
    try { D = await api("/api/admin/mitra"); } catch (e) { host.innerHTML = keadaan(e.kode || "umum"); return; }
    nanti(gambar);
  }
  function label() { tambah.hidden = bagian === "masuk"; if (bagian !== "masuk") tambah.lastElementChild.textContent = t("apm.tambah." + bagian); }
  function bukaIsi(tabel, r) {
    let id = r?.id ?? null;
    const d = jendelaBorang({
      judul: t(`apm.${r ? "ubah" : "tambah"}.${tabel}`), tombol: t("jm.simpan"), medan: MEDAN[tabel](r),
      isiHtml: () => (tabel === "mitra" ? unggahHtml({ id: "apmLogo", terima: "image/jpeg,image/png,image/webp", maks: 2 * 1024 * 1024, bantu: t("apm.b.logo"), ikon: "gambar" }) : `<p class="jm-bantu">${esc(t("apm.hubungan.d"))}</p>`),
      kirim: async (isi) => {
        id = (await api(`/api/admin/mitra/${tabel}/${id ?? "baru"}`, { metode: "PUT", badan: isi })).id;
        const file = d.querySelector("#apmLogo")?.files[0];
        try { if (file) await unggah(`/api/admin/mitra/${id}/logo`, file, true); } finally { muat(); }
      },
    });
  }
  function bukaMasuk(r) {
    jendelaBorang({
      judul: t("apm.tindak.j"), tombol: t("jm.simpan"),
      isiHtml: () => `<div class="spo-adm-rinci"><b>${esc(r.lembaga)}</b><span>${esc([r.nama, r.jabatan, r.negara].filter(Boolean).join(", "))}</span><span><a href="mailto:${esc(r.surel)}">${esc(r.surel)}</a>${r.telepon ? `, ${esc(r.telepon)}` : ""}</span><span>${esc(t("mtr.j." + r.bentuk))}, ${esc(t("apm.masuk_pada", { tanggal: tgl(r.dibuat) }))}</span><p>${esc(r.pesan)}</p></div>`,
      medan: [
        { nama: "status", label: "apm.k.status", jenis: "pilih", wajib: true, opsi: opsi(["baru", "ditinjau", "dijawab", "ditolak", "selesai"], "apm.ms."), nilai: r.status },
        { nama: "penanggung_jawab", label: "apm.k.penanggung", jenis: "pilih", nomor: true, opsi: [["", t("apm.belum_ditunjuk")], ...D.penanggung.map((p) => [p.id, p.nama])], nilai: r.penanggung_jawab ?? "" },
        { nama: "batas_jawab", label: "apm.k.batas", jenis: "tanggal", wajib: true, nilai: new Date((r.batas_jawab + 7 * 3600) * 1000).toISOString().slice(0, 10), bantu: "apm.b.batas" },
        { nama: "catatan", label: "apm.f.catatan", jenis: "panjang", maks: 1000, nilai: r.catatan },
      ],
      kirim: async (isi) => { await api(`/api/admin/mitra/masuk/${r.id}`, { metode: "POST", badan: isi }); muat(); },
    });
  }
  const host = kerangka(panel, {
    jenisMuat: "mitra", muat, tambah: () => bukaIsi(bagian, null),
    buka: (id) => { const r = D?.[bagian].find((x) => x.id === id); if (r) (bagian === "masuk" ? bukaMasuk(r) : bukaIsi(bagian, r)); },
    bagian: (k) => { bagian = k; label(); if (D) { host.innerHTML = hantuHtml(4); nanti(gambar); } },
  });
  label();
}

/* ---------- tab Naskah kebijakan ---------- */
const NK_JENIS = ["naskah_kebijakan", "kajian", "kertas_kerja"], NK_ASAL = ["pusat", "bidang", "wilayah", "komite", "institute", "energi_muda"];
export function panelNaskahKebijakan(panel) {
  let baris = null;
  panel.innerHTML = kepalaTab("kajian", "apm.nk.ey", "apm.nk.j", "apm.nk.d") + kepalaBar(panel, { lihat: ["/pustaka?tab=kebijakan", "apm.nk.lihat"] });
  panel.querySelector("[data-tambah]").lastElementChild.textContent = t("apm.tambah.naskah");
  const kolom = () => [
    K("judul", (r) => selHtml(r.judul, [r.penulis, r.nomor_seri].filter(Boolean).join(", ")), { teks: (r) => `${r.judul} ${r.penulis}` }),
    K("asal", (r) => esc([t("nkb.asal." + r.asal), r.asal_rinci].filter(Boolean).join(", ")), { nilai: (r) => r.asal, saring: true, pilihan: NK_ASAL, label: (v) => t("nkb.asal." + v) }),
    K("tanggal", (r) => esc(r.tanggal ? tanggal(r.tanggal) : "-"), { kls: "jm-nowrap" }),
    K("berkas", (r) => esc(t(r.ada_berkas ? "apm.ada" : "apm.belum")), { nilai: (r) => (r.ada_berkas ? 1 : 0) }),
    K("izin", (r) => pilHtml("nkb.izin.", r.izin), { saring: true, pilihan: ["belum", "diberikan", "ditolak", "dicabut"], label: (v) => t("nkb.izin." + v) }),
    K("aksi", (r) => `${tombolHtml("apm.nk.izin", r.id, "centang", "izin")} ${tombolHtml("apm.ubah", r.id)}`, { urut: false, cari: false, kls: "jm-nowrap" }),
  ];
  const medan = (r) => [
    { nama: "judul", label: "apm.k.judul", jenis: "teks", wajib: true, min: 5, maks: 300, nilai: r?.judul, penuh: true },
    { nama: "penulis", label: "apm.f.penulis", jenis: "teks", wajib: true, min: 2, maks: 300, nilai: r?.penulis, penuh: true },
    { nama: "jenis", label: "apm.k.jenis", jenis: "pilih", wajib: true, opsi: opsi(NK_JENIS, "nkb.jenis."), nilai: r?.jenis ?? "naskah_kebijakan" },
    { nama: "kedudukan", label: "apm.f.kedudukan", jenis: "pilih", wajib: true, opsi: opsi(["pandangan_penulis", "posisi_resmi"], "nkb.kd."), nilai: r?.kedudukan ?? "pandangan_penulis", bantu: "apm.b.kedudukan" },
    { nama: "asal", label: "apm.k.asal", jenis: "pilih", wajib: true, opsi: opsi(NK_ASAL, "nkb.asal."), nilai: r?.asal ?? "pusat" },
    { nama: "asal_rinci", label: "apm.f.asal_rinci", jenis: "teks", maks: 120, nilai: r?.asal_rinci, bantu: "apm.b.asal_rinci" },
    { nama: "kode_prov", label: "apm.f.kode_prov", jenis: "teks", maks: 2, nilai: r?.kode_prov, bantu: "apm.b.kode_prov" },
    { nama: "tanggal", label: "apm.k.tanggal", jenis: "tanggal", nilai: r?.tanggal },
    { nama: "tema", label: "apm.f.tema", jenis: "teks", maks: 80, nilai: r?.tema },
    { nama: "bahasa", label: "apm.f.bahasa", jenis: "pilih", wajib: true, opsi: opsi(["id", "en"], "nkb.bahasa."), nilai: r?.bahasa ?? "id" },
    { nama: "ringkas", label: "apm.f.ringkas", jenis: "panjang", maks: 2000, nilai: r?.ringkas, bantu: "apm.b.ringkas_naskah" },
    { nama: "berkas_jalur", label: "apm.f.berkas_jalur", jenis: "teks", maks: 300, nilai: r?.berkas_jalur, bantu: "apm.b.berkas_jalur", penuh: true },
    ...(r ? [{ nama: "status", label: "apm.k.status", jenis: "pilih", wajib: true, opsi: opsi(["aktif", "ditarik"], "apm.ns."), nilai: r.status }] : []),
  ];
  async function muat() {
    try { baris = (await semuaHalaman((hal) => "/api/naskah-kebijakan?hal=" + hal)).baris; } catch (e) { host.innerHTML = keadaan(e.kode || "umum"); return; }
    nanti(() => {
      ubinKepala(panel, ["belum", "diberikan"].map((s) => ({ ikon: s === "belum" ? "jam" : "centang", nilai: baris.filter((r) => r.izin === s).length, label: t("apm.nk.u." + s) })));
      pasangTabel(host, { baris, kolom: kolom(), per: 10, cari: true, kosong: "apm.kosong.naskah", galatHtml: keadaan });
    });
  }
  function bukaIsi(r) {
    let id = r?.id ?? null;
    const d = jendelaBorang({
      judul: t(r ? "apm.ubah.naskah" : "apm.tambah.naskah"), tombol: t("jm.simpan"), medan: medan(r),
      isiHtml: () => unggahHtml({ id: "apmNaskah", terima: ".pdf,application/pdf", maks: 20 * 1024 * 1024, bantu: t("apm.b.naskah_pdf"), ikon: "pdf" }),
      kirim: async (isi) => {
        id = (await api(id ? `/api/admin/naskah-kebijakan/${id}` : "/api/admin/naskah-kebijakan", { metode: id ? "PATCH" : "POST", badan: isi })).id;
        const file = d.querySelector("#apmNaskah")?.files[0];
        try { if (file) await unggah(`/api/admin/naskah-kebijakan/${id}/berkas?nama=${encodeURIComponent(file.name)}`, file, false); } finally { muat(); }
      },
    });
  }
  // Catatan izin hanya bertambah: pilihan mengikuti izin yang sedang berlaku.
  function bukaIzin(r) {
    const pilihan = r.izin === "diberikan" ? ["dicabut"] : ["diberikan", "ditolak"].filter((s) => s !== r.izin);
    jendelaBorang({
      judul: t("apm.nk.izin.j"), tombol: t("apm.nk.izin.catat"),
      isiHtml: () => `<div class="spo-adm-rinci"><b>${esc(r.judul)}</b><span>${esc(r.penulis)}</span><span>${esc(t("apm.nk.izin.kini"))} ${pilHtml("nkb.izin.", r.izin)}${r.nomor_seri ? `, ${esc(r.nomor_seri)}` : ""}</span><p>${esc(t("apm.nk.izin.d"))}</p></div>`,
      medan: [
        { nama: "status", label: "apm.nk.izin.status", jenis: "pilih", wajib: true, opsi: opsi(pilihan, "apm.iz."), nilai: pilihan[0] },
        { nama: "tanggal", label: "apm.nk.izin.tanggal", jenis: "tanggal", wajib: true, nilai: hariIni() },
        { nama: "bukti", label: "apm.nk.izin.bukti", jenis: "panjang", wajib: true, min: 5, maks: 500, bantu: "apm.b.izin_bukti" },
      ],
      kirim: async (isi) => { await api(`/api/admin/naskah-kebijakan/${r.id}/izin`, { metode: "POST", badan: isi }); muat(); },
    });
  }
  panel.addEventListener("click", (e) => { const b = e.target.closest("[data-izin]"), r = b && baris?.find((x) => x.id === Number(b.dataset.izin)); if (r) bukaIzin(r); });
  const host = kerangka(panel, { jenisMuat: "naskah-kebijakan", muat, tambah: () => bukaIsi(null), buka: (id) => { const r = baris?.find((x) => x.id === id); if (r) bukaIsi(r); } });
}

/* ---------- tab Kliping ---------- */
export function panelKliping(panel) {
  let baris = null;
  panel.innerHTML = kepalaTab("berita", "apm.kl.ey", "apm.kl.j", "apm.kl.d") + kepalaBar(panel, {});
  panel.querySelector("[data-tambah]").lastElementChild.textContent = t("apm.tambah.kliping");
  const kolom = () => [
    K("judul", (r) => `<span class="spo-adm-sel"><b><a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.judul)}</a></b><small>${esc(r.media)}</small></span>`, { teks: (r) => `${r.judul} ${r.media}` }),
    K("kegiatan", (r) => selHtml(r.kegiatan, r.acara ? t("apm.kl.acara", { acara: r.acara }) : ""), { nilai: (r) => r.kegiatan, saring: true }),
    K("tanggal", (r) => esc(r.tanggal ? tanggal(r.tanggal) : "-"), { kls: "jm-nowrap" }),
    K("status", (r) => pilHtml("apm.ks.", r.status), { saring: true, pilihan: ["tayang", "sembunyi"], label: (v) => t("apm.ks." + v) }), kAksi(),
  ];
  const medan = (r) => [
    { nama: "url", label: "apm.f.url", jenis: "tautan", wajib: true, maks: 600, nilai: r?.url, bantu: "apm.b.url", penuh: true },
    { nama: "judul", label: "apm.k.judul", jenis: "teks", wajib: true, min: 5, maks: 300, nilai: r?.judul, penuh: true },
    { nama: "media", label: "apm.f.media", jenis: "teks", wajib: true, min: 2, maks: 80, nilai: r?.media }, { nama: "tanggal", label: "apm.k.tanggal", jenis: "tanggal", nilai: r?.tanggal },
    { nama: "kegiatan", label: "apm.k.kegiatan", jenis: "teks", wajib: true, min: 3, maks: 160, nilai: r?.kegiatan, bantu: "apm.b.kegiatan" },
    { nama: "acara", label: "apm.f.acara", jenis: "teks", maks: 120, nilai: r?.acara, bantu: "apm.b.acara" },
    ...(r ? [{ nama: "status", label: "apm.k.status", jenis: "pilih", wajib: true, opsi: opsi(["tayang", "sembunyi"], "apm.ks."), nilai: r.status }] : []),
  ];
  async function muat() {
    let d;
    try { d = await semuaHalaman((hal) => "/api/kliping?hal=" + hal); } catch (e) { host.innerHTML = keadaan(e.kode || "umum"); return; }
    baris = d.baris;
    nanti(() => {
      ubinKepala(panel, [{ ikon: "berita", nilai: baris.length, label: t("apm.kl.u.tautan") }, { ikon: "kalender-bintang", nilai: d.kegiatan?.length ?? 0, label: t("apm.kl.u.kegiatan") }]);
      pasangTabel(host, { baris, kolom: kolom(), per: 10, cari: true, kosong: "apm.kosong.kliping", galatHtml: keadaan, awal: { k: "tanggal", arah: -1 } });
    });
  }
  const bukaIsi = (r) => jendelaBorang({
    judul: t(r ? "apm.ubah.kliping" : "apm.tambah.kliping"), tombol: t("jm.simpan"), medan: medan(r), isiHtml: () => `<p class="jm-bantu">${esc(t("apm.kl.aturan"))}</p>`,
    kirim: async (isi) => { await api(r ? `/api/admin/kliping/${r.id}` : "/api/admin/kliping", { metode: r ? "PATCH" : "POST", badan: isi }); muat(); },
  });
  const host = kerangka(panel, { jenisMuat: "kliping", muat, tambah: () => bukaIsi(null), buka: (id) => { const r = baris?.find((x) => x.id === id); if (r) bukaIsi(r); } });
}
