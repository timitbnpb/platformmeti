/* /admin tab Pengumuman (0065): buat, lihat jumlah pembaca, cabut. */
import { PROV } from "/inti/prov_singkat.js";
import { t, angka, tanggal, tanggalDariUnix, jam } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml, kosongHtml } from "/inti/umum.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";
import { kepalaTab, keadaan } from "/admin_umum.js";
import { jendelaBorang } from "/inti/borang.js";

const PER = 10, PIL = { tayang: "jm-pil-ok", nanti: "jm-pil-warn", habis: "", dicabut: "jm-pil-bad" };
const waktu = (u) => `${tanggal(tanggalDariUnix(u))}, ${jam(u)}`;
const opsi = (awalan, daftar) => daftar.map((k) => [k, t(awalan + k)]);
const keadaanKini = (x, w = Date.now() / 1000) => (x.dicabut_pada ? "dicabut" : w < x.mulai ? "nanti" : w < x.selesai ? "tayang" : "habis");
const butirHtml = (x, prov) => { const k = keadaanKini(x); return `<li class="bo-butir"><h3>${esc(x.judul)}</h3><p class="bo-meta"><span class="jm-pil ${esc(PIL[k])}">${esc(t("apn.st." + k))}</span><span>${esc(t("apn.t." + x.tingkat))}</span>${prov ? "" : `<span>${esc(x.kode_prov ? PROV[x.kode_prov]?.[0] || x.kode_prov : t("apn.s." + x.sasaran))}</span>`}${x.wa ? `<span>${esc(t("apn.lewat_wa"))}</span>` : ""}<span>${esc(t("sv.masa", { a: waktu(x.mulai), b: waktu(x.selesai) }))}</span><span>${esc(t("apn.dibaca", { n: angka(x.dibaca) }))}</span></p><p class="bo-isi">${esc(x.isi)}</p>${["tayang", "nanti"].includes(k) ? `<div class="bo-aksi"><button type="button" class="jm-tbl" data-cabut="${Number(x.id)}">${ikon("silang", 16)}<span>${esc(t("apn.cabut"))}</span></button></div>` : ""}</li>`; };
const keadaanHtml = (k) => keadaan(k, true);

/** prov = pengumuman satu provinsi (admin METI Wilayah): tanpa sasaran dan WhatsApp, alamat API dari dasar. */
export function panelPengumuman(panel, { dasar = "/api/admin/pengumuman", prov = false, kepala = ["apn.ey", "apn.j", "apn.d"] } = {}) {
  let baris = [], hal = 1;
  panel.innerHTML = kepalaTab("siaran", ...kepala) + `<div class="bo-saring"><button type="button" class="jm-tbl jm-tbl-utama" data-baru>${ikon("tambah", 16)}<span>${esc(t("apn.baru"))}</span></button></div><div id="apnDaftar">${hantuHtml(4)}</div>`;
  const el = panel.querySelector("#apnDaftar");
  const gambar = () => { el.innerHTML = baris.length ? `<ul class="bo-daftar">${baris.slice((hal - 1) * PER, hal * PER).map((x) => butirHtml(x, prov)).join("")}</ul>${paginasiHtml({ hal, total: baris.length, per: PER })}` : kosongHtml("apn.kosong"); };
  const muat = async () => { try { baris = (await api(dasar)).baris; nanti(gambar); } catch (e) { el.innerHTML = keadaanHtml(e.kode); } };
  const kirim = (jalur, badan) => api(dasar + jalur, { metode: "POST", badan }).then(muat);
  panel.onclick = (e) => {
    const h = e.target.closest("[data-hal]"), c = e.target.closest("[data-cabut]");
    if (h && !h.disabled) { hal = Number(h.dataset.hal); sorotHalaman(h, hal); nanti(gambar); }
    if (c) jendelaBorang({ judul: t("apn.cabut_t"), tombol: t("apn.cabut"), ikonTombol: "silang", kirim: () => kirim(`/${Number(c.dataset.cabut)}/cabut`, {}) });
    if (e.target.closest("[data-baru]")) jendelaBorang({ judul: t("apn.baru"), tombol: t("apn.baru"), ikonTombol: "siaran", medan: [
      { nama: "judul", label: "apn.f.judul", jenis: "teks", wajib: true, min: 5, maks: 140, penuh: true }, { nama: "isi", label: "apn.f.isi", jenis: "panjang", wajib: true, min: 10, maks: 1500 }, { nama: "tautan", label: "apn.f.tautan", jenis: "teks", maks: 300, penuh: true, bantu: "apn.f.tautan_b" },
      { nama: "tingkat", label: "apn.f.tingkat", jenis: "pilih", wajib: true, opsi: opsi("apn.t.", ["info", "penting", "mendesak"]) }, { nama: "sasaran", label: "apn.f.sasaran", jenis: "pilih", wajib: true, opsi: opsi("apn.s.", ["semua", "anggota", "pengelola", "wilayah"]) },
      { nama: "mulai", label: "apn.f.mulai", jenis: "waktu" }, { nama: "selesai", label: "apn.f.selesai", jenis: "waktu", wajib: true }, { nama: "wa", label: "apn.f.wa", jenis: "cek" }].filter((m) => !prov || !["sasaran", "wa"].includes(m.nama)), kirim: (d) => kirim("", d) });
  };
  muat();
}
