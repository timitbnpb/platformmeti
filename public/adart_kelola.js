/* Kewajiban organisasi dan pengelolaan AD dan ART (SURAT-ANGGOTA-UNIT.md §2, §4). panelKewajiban dipakai /ad-art (pengurus membaca) dan tab Unit di /admin;
   panelAdart hanya di /admin. Isi hanya di D1. Tombol tulis hanya tampil bila server menyatakan boleh.kelola; server tetap hakimnya.
   INP: bagian aktif dan pilihan versi berubah seketika; tabel menyusul lewat nanti(). */
import { t, angka } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml } from "/inti/umum.js";
import { KEWAJIBAN_KODE, batasKewajiban, geserHari } from "/inti/unit.js";
import { jendelaBorang } from "/inti/borang.js";
import { pilihHtml } from "/inti/komponen.js";
import { pasangTabel } from "/admin_tabel.js";
import { pilHtml, tgl, keadaanHtml, tombolHtml } from "/unit_umum.js";

const bukaMuat = (jenis, opsi) => import("/admin_unit_muat.js").then((m) => m.bukaMuat(jenis, opsi));

const hariIni = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); // tanggal WIB, sama dengan server
const K = (awalan) => (k, tampil, lain = {}) => ({ k, judul: t(awalan + k), tampil, ...lain });
const selHtml = (utama, kecil) => `<span class="un-sel"><b>${esc(utama)}</b>${kecil ? `<small>${esc(kecil)}</small>` : ""}</span>`;

/* ---------- kewajiban organisasi ---------- */
const TIAP = ["", "batas", "tahun", "triwulan"];
const jenisAturan = (a) => (a?.batas ? "batas" : a?.tiap || "");
export function panelKewajiban(el) {
  let D = null;
  const kol = K("ukw.k.");
  el.innerHTML = `<div class="un-bar"><p class="jm-bantu">${esc(t("ukw.lead"))}</p><span data-alat></span></div><div data-host>${hantuHtml(4)}</div>`;
  const host = el.querySelector("[data-host]"), alat = el.querySelector("[data-alat]");
  const batas = (r) => (r.status === "batal" || (r.status === "selesai" && !r.aturan?.tiap) ? null : batasKewajiban(r, hariIni(), geserHari(hariIni(), 400))[0] ?? null);
  function gambar() {
    alat.innerHTML = D.boleh.kelola ? tombolHtml("muat", "", "csv", "umu.tombol") + tombolHtml("baru", "", "tambah", "ukw.tambah", "jm-tbl-utama") : "";
    pasangTabel(host, {
      baris: D.baris, per: 10, cari: true, kosong: "ukw.kosong", satuan: "ukw.satuan", galatHtml: keadaanHtml, awal: { k: "batas", arah: 1 }, atributHtml: (r) => ` id="kewajiban-${Number(r.id)}"`,
      kolom: [
        kol("judul", (r) => selHtml(r.judul, r.dasar), { teks: (r) => `${r.judul} ${r.dasar || ""}`, nilai: (r) => r.judul }),
        kol("kode", (r) => esc(t("ukw.kode." + r.kode)), { saring: true, pilihan: KEWAJIBAN_KODE, label: (v) => t("ukw.kode." + v), nilai: (r) => r.kode }),
        kol("tanggal", (r) => (r.tanggal ? esc(tgl(r.tanggal)) : `<span class="jm-bantu">${esc(t("ukw.belum_jadwal"))}</span>`), { nilai: (r) => r.tanggal || "", kls: "jm-nowrap" }),
        kol("batas", (r) => { const b = batas(r); return b ? esc(tgl(b)) : `<span class="jm-bantu">${esc(t("ukw.tanpa_batas"))}</span>`; }, { nilai: (r) => batas(r) || "9999", kls: "jm-nowrap" }),
        kol("status", (r) => pilHtml("ukw.s.", r.status) + (r.selesai ? `<br><small>${esc(tgl(r.selesai))}</small>` : ""), { saring: true, pilihan: ["terbuka", "selesai", "batal"], label: (v) => t("ukw.s." + v), nilai: (r) => r.status }),
        ...(D.boleh.kelola ? [kol("aksi", (r) => tombolHtml("ubah", Number(r.id), "ubah", "ukw.ubah"), { urut: false, cari: false })] : []),
      ],
    });
  }
  async function muat() {
    try { D = await api("/api/adart/kewajiban"); } catch (e) { host.innerHTML = keadaanHtml(e.kode || "umum"); return; }
    nanti(() => { gambar(); const s = /^#kewajiban-\d+$/.test(location.hash) && document.getElementById(location.hash.slice(1)); if (s) { s.scrollIntoView({ block: "center" }); s.classList.add("un-sorot"); } });
  }
  const bukaIsi = (r) => jendelaBorang({
    judul: t(r ? "ukw.ubah" : "ukw.tambah"), tombol: t("jm.simpan"),
    medan: [
      { nama: "kode", label: "ukw.k.kode", jenis: "pilih", wajib: true, opsi: KEWAJIBAN_KODE.map((k) => [k, t("ukw.kode." + k)]), nilai: r?.kode ?? "lain" },
      { nama: "judul", label: "ukw.k.judul", jenis: "teks", wajib: true, min: 3, maks: 200, nilai: r?.judul },
      { nama: "dasar", label: "ukw.f.dasar", jenis: "teks", maks: 300, nilai: r?.dasar, bantu: "ukw.b.dasar", penuh: true },
      { nama: "tiap", label: "ukw.f.tiap", jenis: "pilih", opsi: TIAP.map((x) => [x, t("ukw.tiap." + (x || "tanpa"))]), nilai: jenisAturan(r?.aturan), bantu: "ukw.b.tiap" },
      { nama: "batas", label: "ukw.f.batas", jenis: "tanggal", nilai: r?.aturan?.batas },
      { nama: "bulan", label: "ukw.f.bulan", jenis: "angka", bulat: true, min: 1, maks: 12, nilai: r?.aturan?.bulan }, { nama: "hari", label: "ukw.f.hari", jenis: "angka", bulat: true, min: 1, maks: 31, nilai: r?.aturan?.hari },
      { nama: "lewat_hari", label: "ukw.f.lewat", jenis: "angka", bulat: true, min: 0, maks: 90, nilai: r?.aturan?.lewat_hari, bantu: "ukw.b.lewat" },
      { nama: "tanggal", label: "ukw.f.tanggal", jenis: "tanggal", nilai: r?.tanggal, bantu: "ukw.b.tanggal" }, { nama: "selesai", label: "ukw.f.selesai", jenis: "tanggal", nilai: r?.selesai },
      { nama: "status", label: "ukw.k.status", jenis: "pilih", wajib: true, opsi: ["terbuka", "selesai", "batal"].map((s) => [s, t("ukw.s." + s)]), nilai: r?.status ?? "terbuka" },
      { nama: "bukti", label: "ukw.f.bukti", jenis: "teks", maks: 600, nilai: r?.bukti, penuh: true },
    ],
    kirim: async ({ tiap, batas: b, bulan, hari, lewat_hari: lewat, ...isi }) => {
      if (tiap === "batas" && !b) throw { teks: t("ukw.perlu_batas") };
      const ada = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v != null));
      isi.aturan = tiap === "batas" ? { batas: b } : tiap === "tahun" ? ada({ tiap, bulan, hari }) : tiap === "triwulan" ? ada({ tiap, lewat_hari: lewat }) : {};
      await api(`/api/adart/kewajiban/${r?.id ?? "baru"}`, { metode: "PUT", badan: isi }); muat();
    },
  });
  el.addEventListener("click", (e) => {
    const b = e.target.closest("[data-ubah]");
    if (b) bukaIsi(D.baris.find((r) => r.id === Number(b.dataset.ubah)));
    else if (e.target.closest("[data-baru]")) bukaIsi(null);
    else if (e.target.closest("[data-muat]")) bukaMuat("kewajiban", { selesai: muat });
    else if (e.target.closest('[data-aksi="ulang"]')) { host.innerHTML = hantuHtml(4); nanti(muat); }
  });
  nanti(muat);
}

/* ---------- AD dan ART: versi, pasal, catatan (admin) ---------- */
const BAGIAN = [["pasal", "buku"], ["catatan", "peringatan"]];
export function panelAdart(el) {
  let D = null, versi = "", bagian = "pasal";
  const kp = K("uak.k.");
  el.innerHTML = `<div class="un-bar"><div class="jm-saring" data-versi></div><span data-alat></span></div>
    <div class="jm-tab jm-tab-rata" role="tablist" aria-label="${esc(t("uak.tab"))}">${BAGIAN.map(([k, ik]) => `<button type="button" role="tab" data-bagian="${esc(k)}" aria-selected="${esc(k === bagian)}">${ikon(ik, 16)}<span>${esc(t("uak.t." + k))}</span></button>`).join("")}</div>
    <div data-host>${hantuHtml(4)}</div>`;
  const host = el.querySelector("[data-host]"), alat = el.querySelector("[data-alat]"), pilihVersi = el.querySelector("[data-versi]");
  const kini = () => D.versi.find((v) => v.id === D.aktif);
  const rujuk = (c) => c.pasal.map((id) => D.pasal.find((p) => p.id === id)).filter(Boolean).map((p) => `${p.bagian} ${p.pasal}`).join(", ");
  function gambar() {
    const v = kini();
    pilihVersi.innerHTML = D.versi.length ? pilihHtml({ id: "uakVersi", ikon: "tahun", label: t("uaa.versi"), opsi: D.versi.map((x) => [x.id, `${x.judul} (${t("uaa.v." + x.status)})`]), nilai: D.aktif ?? "" }) : "";
    alat.innerHTML = tombolHtml("muat", "", "csv", bagian === "pasal" ? "uak.muat_naskah" : "uak.muat_catatan") + (v ? tombolHtml("versi-ubah", "", "ubah", "uak.versi_ubah") : "") + tombolHtml("versi-baru", "", "tambah", "uak.versi_baru")
      + (v ? tombolHtml("baru", "", "tambah", "uak.tambah." + bagian, "jm-tbl-utama") : "");
    if (!v) { host.innerHTML = `<div class="jm-kosong">${ikon("info", 32)}<p>${esc(t("uak.kosong_versi"))}</p></div>`; return; }
    pasangTabel(host, bagian === "pasal" ? {
      baris: D.pasal, per: 10, cari: true, kosong: "uak.kosong.pasal", satuan: "uak.satuan.pasal", galatHtml: keadaanHtml, awal: { k: "urut", arah: 1 },
      kolom: [
        kp("pasal", (r) => selHtml(`${r.bagian} ${t("uaa.pasal_n", { n: r.pasal })}`, r.judul), { nilai: (r) => r.urut, teks: (r) => `${r.bagian} ${r.pasal} ${r.judul || ""}` }),
        kp("bagian", (r) => esc(r.bagian), { saring: true, pilihan: ["AD", "ART"], nilai: (r) => r.bagian }), kp("bab", (r) => esc(r.bab || "-"), { nilai: (r) => r.bab || "" }),
        kp("isi", (r) => `<span class="un-potong">${esc(r.isi)}</span>`, { urut: false, teks: (r) => r.isi }), kp("urut", (r) => esc(angka(r.urut)), { num: true, nilai: (r) => r.urut }),
        kp("aksi", (r) => tombolHtml("ubah", Number(r.id), "ubah", "uak.ubah") + (v.status === "draf" ? tombolHtml("hapus", Number(r.id), "silang", "uak.hapus") : ""), { urut: false, cari: false }),
      ],
    } : {
      baris: D.catatan, per: 10, cari: true, kosong: "uak.kosong.catatan", satuan: "uak.satuan.catatan", galatHtml: keadaanHtml,
      kolom: [
        kp("judul", (r) => selHtml(r.judul, r.uraian.slice(0, 140)), { teks: (r) => `${r.judul} ${r.uraian}`, nilai: (r) => r.judul }), kp("rujuk", (r) => esc(rujuk(r) || "-"), { nilai: rujuk }),
        kp("status", (r) => pilHtml("uaa.c.s.", r.status), { saring: true, pilihan: ["terbuka", "selesai"], label: (x) => t("uaa.c.s." + x), nilai: (r) => r.status }),
        kp("aksi", (r) => tombolHtml("ubah", Number(r.id), "ubah", "uak.ubah"), { urut: false, cari: false }),
      ],
    });
  }
  async function muat() {
    try { D = await api("/api/adart" + (versi ? "?versi=" + encodeURIComponent(versi) : "")); } catch (e) { host.innerHTML = keadaanHtml(e.kode || "umum"); return; }
    nanti(gambar);
  }
  const simpan = (jenis, id, isi) => api(`/api/adart/${jenis}/${id ?? "baru"}`, { metode: "PUT", badan: isi });
  const bukaVersi = (v) => jendelaBorang({
    judul: t(v ? "uak.versi_ubah" : "uak.versi_baru"), tombol: t("jm.simpan"),
    isiHtml: () => `<p class="jm-bantu">${esc(t("uak.b.berlaku"))}</p>`,
    medan: [{ nama: "judul", label: "uak.f.judul_versi", jenis: "teks", wajib: true, min: 3, maks: 200, nilai: v?.judul, penuh: true }, { nama: "tahun", label: "uak.f.tahun", jenis: "angka", bulat: true, min: 1999, maks: 2100, nilai: v?.tahun },
      { nama: "status", label: "uak.k.status", jenis: "pilih", wajib: true, opsi: ["draf", "berlaku", "lama"].map((s) => [s, t("uaa.v." + s)]), nilai: v?.status ?? "draf" }, { nama: "keterangan", label: "uak.f.keterangan", jenis: "panjang", maks: 1000, nilai: v?.keterangan }],
    kirim: async (isi) => { versi = String((await simpan("versi", v?.id, isi)).id); muat(); },
  });
  const bukaPasal = (r) => jendelaBorang({
    judul: t(r ? "uak.ubah" : "uak.tambah.pasal"), tombol: t("jm.simpan"),
    medan: [{ nama: "bagian", label: "uak.k.bagian", jenis: "pilih", wajib: true, opsi: [["AD", t("uaa.bagian.AD")], ["ART", t("uaa.bagian.ART")]], nilai: r?.bagian ?? "AD" }, { nama: "pasal", label: "uak.f.nomor", jenis: "angka", bulat: true, min: 1, maks: 300, wajib: true, nilai: r?.pasal },
      { nama: "bab", label: "uak.k.bab", jenis: "teks", maks: 160, nilai: r?.bab }, { nama: "judul", label: "uak.f.judul_pasal", jenis: "teks", maks: 200, nilai: r?.judul },
      { nama: "isi", label: "uak.k.isi", jenis: "panjang", wajib: true, maks: 12000, nilai: r?.isi }, { nama: "urut", label: "uak.k.urut", jenis: "angka", bulat: true, min: 0, maks: 100000, wajib: true, nilai: r?.urut ?? (D.pasal.length ? Math.max(...D.pasal.map((p) => p.urut)) + 1 : 1), bantu: "uak.b.urut" }],
    kirim: async (isi) => { await simpan("pasal", r?.id, { ...isi, versi_id: D.aktif }); muat(); },
  });
  const bukaCatatan = (r) => jendelaBorang({
    judul: t(r ? "uak.ubah" : "uak.tambah.catatan"), tombol: t("jm.simpan"),
    medan: [{ nama: "judul", label: "uak.k.judul", jenis: "teks", wajib: true, min: 3, maks: 200, nilai: r?.judul, penuh: true }, { nama: "uraian", label: "uak.f.uraian", jenis: "panjang", wajib: true, min: 3, maks: 3000, nilai: r?.uraian },
      { nama: "rujuk", label: "uak.k.rujuk", jenis: "teks", maks: 300, nilai: r ? rujuk(r) : "", bantu: "uak.b.rujuk", penuh: true },
      { nama: "status", label: "uak.k.status", jenis: "pilih", wajib: true, opsi: ["terbuka", "selesai"].map((s) => [s, t("uaa.c.s." + s)]), nilai: r?.status ?? "terbuka" }, { nama: "putusan", label: "uak.f.putusan", jenis: "panjang", maks: 2000, nilai: r?.putusan }],
    kirim: async ({ rujuk: teks, ...isi }) => {
      const pasal = (teks || "").split(",").map((x) => x.trim()).filter(Boolean).map((x) => { const m = /^(AD|ART) ?(\d{1,3})$/i.exec(x); return m && D.pasal.find((p) => p.bagian === m[1].toUpperCase() && p.pasal === Number(m[2]))?.id; });
      if (pasal.some((x) => !x)) throw { teks: t("uak.rujuk_salah") };
      await simpan("catatan", r?.id, { ...isi, pasal, versi_id: D.aktif }); muat();
    },
  });
  const medanVersi = () => `<div class="jm-form-grid"><div class="jm-medan"><label for="uakMuatJ">${esc(t("uak.f.judul_versi"))}</label><input class="jm-isian" id="uakMuatJ" name="versi_judul" maxlength="200" value="${esc(t("uak.muat_judul"))}"></div>
    <div class="jm-medan"><label for="uakMuatT">${esc(t("uak.f.tahun"))}</label><input class="jm-isian" id="uakMuatT" name="versi_tahun" type="number" min="1999" max="2100" inputmode="numeric"></div></div><p class="jm-bantu">${esc(t("uak.b.muat_naskah"))}</p>`;
  el.addEventListener("click", async (e) => {
    const q = (s) => e.target.closest(s), s = q("[data-bagian]"), u = q("[data-ubah]"), h = q("[data-hapus]");
    if (s) { bagian = s.dataset.bagian; for (const b of el.querySelectorAll("[data-bagian]")) b.setAttribute("aria-selected", String(b === s)); if (D) { host.innerHTML = hantuHtml(4); nanti(gambar); } }
    else if (q("[data-versi-baru]")) bukaVersi(null);
    else if (q("[data-versi-ubah]")) bukaVersi(kini());
    else if (q("[data-baru]")) (bagian === "pasal" ? bukaPasal : bukaCatatan)(null);
    else if (u && D) (bagian === "pasal" ? bukaPasal : bukaCatatan)(D[bagian].find((r) => r.id === Number(u.dataset.ubah)));
    else if (h && confirm(t("uak.hapus_tanya"))) { h.disabled = true; try { await api("/api/adart/pasal/" + h.dataset.hapus, { metode: "DELETE" }); } catch (x) { h.disabled = false; } muat(); }
    else if (q("[data-muat]")) {
      if (bagian === "pasal") bukaMuat("adart", { selesai: () => { versi = ""; muat(); }, medanHtml: medanVersi, tambahan: (f) => ({ versi: { judul: f.elements.versi_judul.value.trim(), ...(f.elements.versi_tahun.value ? { tahun: Number(f.elements.versi_tahun.value) } : {}) } }) });
      else if (D?.aktif) bukaMuat("catatan", { selesai: muat, tambahan: () => ({ versi_id: D.aktif }) });
    } else if (q('[data-aksi="ulang"]')) { host.innerHTML = hantuHtml(4); nanti(muat); }
  });
  el.addEventListener("change", (e) => { if (e.target.id === "uakVersi") { versi = e.target.value; host.innerHTML = hantuHtml(4); muat(); } });
  nanti(muat);
}
