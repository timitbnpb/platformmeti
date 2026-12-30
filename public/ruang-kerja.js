/* /ruang-kerja: tugas, KPI, linimasa, pendataan, verifikasi, dan kelompok kerja (pokja.js). Hak diputus server; layar hanya menampilkan tombol yang memang boleh dipakai. */
import { t, angka, tanggal } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml, galatHtml, kosongHtml } from "/inti/umum.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { exHtml, pilihHtml } from "/inti/komponen.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";
import { tabHalaman, pasangSekali } from "/inti/tab_halaman.js";
import { batangHtml, jendelaBorang, medanHtml } from "/inti/borang.js";

const saya = await mulaiHalaman();
const akar = document.getElementById("isi");
const STATUS = ["rencana", "jalan", "tinjau", "selesai", "batal"], PRI = ["tinggi", "sedang", "rendah"], BIDANG = ["organisasi", "advokasi", "sdm", "pendanaan", "umkm", "esg", "komunikasi", "internasional", "data"];
const PIL = { rencana: "", jalan: "jm-pil-warn", tinjau: "jm-pil-warn", selesai: "jm-pil-ok", batal: "jm-pil-bad", baru: "jm-pil-warn", sah: "jm-pil-ok", tolak: "jm-pil-bad" };
const PER = 10, TAB = ["ringkas", "tugas", "kpi", "lini", "data", "cek"];
const hariIni = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60e3).toISOString().slice(0, 10);
const S = { tugas: { hal: 1, status: "", orang: "" }, data: { id: null, status: "sah", hal: 1 } };
let D = null;

const opsi = (awalan, daftar) => daftar.map((k) => [k, t(awalan + k)]);
const pilHtml = (s) => `<span class="jm-pil ${esc(PIL[s])}">${esc(t("rk.st." + s))}</span>`;
const terbuka = (x) => !["selesai", "batal"].includes(x.status), lewat = (x) => terbuka(x) && x.tenggat < hariIni();
const tombolHtml = (aksi, ik, kunci, { id = 0, utama = false } = {}) => `<button type="button" class="jm-tbl${utama ? " jm-tbl-utama" : ""}" data-aksi="${esc(aksi)}" data-id="${Number(id)}">${ikon(ik, 16)}<span>${esc(t(kunci))}</span></button>`;
const buktiHtml = (u) => (/^https:\/\//.test(u || "") ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t("rk.bukti"))}</a>` : "");
const orangOpsi = () => D.orang.map((o) => [o.id, o.nama]);

/* Capaian KPI hanya dari angka yang sudah disahkan; yang terbaru menurut tanggal. */
function capaian(k) {
  const c = D.capaian.find((x) => x.kpi_id === k.id && x.status === "sah");
  if (!c) return { ada: false, persen: 0 };
  return { ada: true, nilai: c.nilai, tanggal: c.tanggal, persen: k.arah === "naik" ? (c.nilai / k.sasaran) * 100 : c.nilai <= k.sasaran ? 100 : (k.sasaran / c.nilai) * 100 };
}

/* ---------- panel ---------- */
const ubinHtml = (k, v) => `<div><dt>${esc(t(k))}</dt><dd>${angka(v)}</dd></div>`;
const barisTugasHtml = (x) => `<li class="bo-butir"><h3>${esc(x.judul)}</h3><p class="bo-meta">${pilHtml(x.status)}${lewat(x) ? `<span class="jm-pil jm-pil-bad">${esc(t("rk.lewat"))}</span>` : ""}<span>${esc(x.penanggung)}</span>${x.bidang ? `<span>${esc(t("rk.bd." + x.bidang))}</span>` : ""}<span>${esc(t("rk.pri", { p: t("rk.pr." + x.prioritas) }))}</span><span>${esc(t("rk.tenggat_pada", { t: tanggal(x.tenggat) }))}</span></p>
  ${x.uraian ? `<p class="bo-isi">${esc(x.uraian)}</p>` : ""}<div><p class="bo-meta">${esc(t("rk.maju_n", { n: angka(x.kemajuan) }))}</p>${batangHtml(x.kemajuan)}</div>
  <div class="bo-aksi">${terbuka(x) && (x.akun_id === D.saya.id || D.saya.kelola) ? tombolHtml("maju", "ubah", "rk.perbarui", { id: x.id }) : ""}${tombolHtml("catatan", "linimasa", "rk.riwayat", { id: x.id })}</div><div id="rkc-${Number(x.id)}"></div></li>`;
function panelRingkas() {
  const b = D.tugas.filter(terbuka), saya = b.filter((x) => x.akun_id === D.saya.id), aktif = D.kpi.filter((k) => k.aktif), c = aktif.map(capaian);
  const dekat = b.toSorted((x, y) => x.tenggat.localeCompare(y.tenggat)).slice(0, 5);
  return `<dl class="bo-angka">${ubinHtml("rk.u.terbuka", b.length)}${ubinHtml("rk.u.saya", saya.length)}${ubinHtml("rk.u.lewat", b.filter(lewat).length)}${ubinHtml("rk.u.tinjau", b.filter((x) => x.status === "tinjau").length)}${ubinHtml("rk.u.kpi", c.filter((x) => x.persen >= 100).length)}${D.saya.periksa ? ubinHtml("rk.u.cek", D.isian_baru + D.capaian.filter((x) => x.status === "baru" && x.akun_id !== D.saya.id).length) : ""}</dl>
    ${exHtml({ id: "dekat", ikon: "jam", judulHtml: esc(t("rk.dekat")), isiHtml: dekat.length ? `<ul class="bo-daftar">${dekat.map((x) => barisTugasHtml(x)).join("")}</ul>` : kosongHtml("rk.kosong_tugas") })}`;
}
function panelTugas() {
  const f = S.tugas, isi = D.tugas.filter((x) => (!f.status || (f.status === "terbuka" ? terbuka(x) : f.status === "lewat" ? lewat(x) : x.status === f.status)) && (!f.orang || String(x.akun_id) === f.orang)).toSorted((a, b) => terbuka(b) - terbuka(a) || a.tenggat.localeCompare(b.tenggat));
  const orang = [...new Map(D.tugas.map((x) => [x.akun_id, x.penanggung]))];
  return `<div class="bo-saring">${pilihHtml({ id: "rkStatus", ikon: "centang", label: t("rk.f.status"), nilai: f.status, opsi: [["", t("rk.semua_status")], ["terbuka", t("rk.st.terbuka")], ["lewat", t("rk.lewat")], ...opsi("rk.st.", STATUS)] })}${orang.length > 1 ? pilihHtml({ id: "rkOrang", ikon: "orang", label: t("rk.f.orang"), nilai: f.orang, opsi: [["", t("rk.semua_orang")], ...orang] }) : ""}${D.saya.kelola ? tombolHtml("tugas-baru", "tambah", "rk.tugas_baru", { utama: true }) : ""}</div>
    ${isi.length ? `<ul class="bo-daftar">${isi.slice((f.hal - 1) * PER, f.hal * PER).map((x) => barisTugasHtml(x)).join("")}</ul>${paginasiHtml({ hal: f.hal, total: isi.length, per: PER })}` : kosongHtml("rk.kosong_tugas")}`;
}
const capaianHtml = (c, k) => `<li><p class="bo-meta">${pilHtml(c.status)}<span>${esc(tanggal(c.tanggal))}</span><span>${angka(c.nilai, { desimal: 2 })} ${esc(k.satuan)}</span><span>${esc(c.pengisi)}</span>${buktiHtml(c.bukti_url)}${c.catatan ? `<span>${esc(c.catatan)}</span>` : ""}</p></li>`;
const kpiHtml = (k) => { const c = capaian(k), riwayat = D.capaian.filter((x) => x.kpi_id === k.id).slice(0, 6); return `<li class="bo-butir"><h3>${esc(k.nama)}</h3><p class="bo-meta"><span>${esc(k.penanggung)}</span><span>${esc(t("rk.sasaran_n", { n: angka(k.sasaran, { desimal: 2 }), s: k.satuan }))}</span><span>${esc(t("rk.arah." + k.arah))}</span><span>${esc(tanggal(k.mulai))} - ${esc(tanggal(k.tenggat))}</span></p>
  <div><p class="bo-meta">${esc(c.ada ? t("rk.capai_n", { n: angka(c.nilai, { desimal: 2 }), s: k.satuan, p: angka(c.persen, { desimal: 0 }) }) : t("rk.capai_belum"))}</p>${c.ada ? batangHtml(c.persen) : ""}</div><p class="jm-bantu">${esc(k.cara_ukur)}</p>
  ${riwayat.length ? `<ul class="bo-titik">${riwayat.map((x) => capaianHtml(x, k)).join("")}</ul>` : ""}${k.aktif && (k.akun_id === D.saya.id || D.saya.kelola) ? `<div class="bo-aksi">${tombolHtml("capaian", "tambah", "rk.isi_capaian", { id: k.id })}</div>` : ""}</li>`; };
const panelKpi = () => `${D.saya.kelola ? `<div class="bo-saring">${tombolHtml("kpi-baru", "tambah", "rk.kpi_baru", { utama: true })}</div>` : ""}${D.kpi.length ? `<ul class="bo-daftar">${D.kpi.map((k) => kpiHtml(k)).join("")}</ul>` : kosongHtml("rk.kosong_kpi")}`;

/* Linimasa: tugas, KPI, dan pendataan yang masih berjalan pada satu sumbu waktu. */
function panelLini() {
  const isi = [...D.tugas.filter(terbuka).map((x) => ({ n: x.judul, a: x.mulai, b: x.tenggat, j: "tugas", o: x.penanggung })), ...D.kpi.filter((k) => k.aktif).map((x) => ({ n: x.nama, a: x.mulai, b: x.tenggat, j: "kpi", o: x.penanggung })), ...D.data.filter((x) => x.terbuka).map((x) => ({ n: x.judul, a: x.tenggat, b: x.tenggat, j: "data", o: "" }))].toSorted((x, y) => x.b.localeCompare(y.b));
  if (!isi.length) return kosongHtml("rk.kosong_lini");
  const awal = isi.reduce((m, x) => (x.a < m ? x.a : m), hariIni()), akhir = isi.reduce((m, x) => (x.b > m ? x.b : m), hariIni()), u = (d) => Date.parse(d + "T00:00:00Z"), lebar = Math.max(u(akhir) - u(awal), 864e5), x100 = (d) => ((u(d) - u(awal)) / lebar) * 100;
  return `<p class="bo-lini-sumbu"><span>${esc(tanggal(awal))}</span><span>${esc(tanggal(akhir))}</span></p><ul class="bo-lini">${isi.slice(0, 60).map((x) => `<li><div><b>${esc(x.n)}</b><small>${esc(t("rk.jl." + x.j))}${x.o ? ", " + esc(x.o) : ""}, ${esc(t("rk.tenggat_pada", { t: tanggal(x.b) }))}</small></div>${batangHtml(x100(x.b) - x100(x.a) + 1, Math.min(x100(x.a), 98.5))}</li>`).join("")}</ul>${isi.length > 60 ? `<p class="jm-bantu">${esc(t("rk.lini_batas", { n: angka(60), total: angka(isi.length) }))}</p>` : ""}`;
}
const dataHtml = (d) => `<li class="bo-butir"><h3>${esc(d.judul)}</h3><p class="bo-meta"><span class="jm-pil ${d.terbuka ? "jm-pil-ok" : ""}">${esc(t(d.terbuka ? "rk.data_buka" : "rk.data_tutup"))}</span><span>${esc(t("rk.tenggat_pada", { t: tanggal(d.tenggat) }))}</span><span>${esc(d.sasaran ? t("rk.sah_dari", { n: angka(d.sah), s: angka(d.sasaran) }) : t("rk.sah_n", { n: angka(d.sah) }))}</span>${D.saya.periksa ? `<span>${esc(t("rk.tunggu_n", { n: angka(d.baru) }))}</span>` : ""}</p><p class="bo-isi">${esc(d.petunjuk)}</p>${d.sasaran ? batangHtml((d.sah / d.sasaran) * 100) : ""}
  <div class="bo-aksi">${d.terbuka ? tombolHtml("isi-data", "tambah", "rk.isi_data", { id: d.id, utama: true }) : ""}${tombolHtml("lihat-data", "tabel", "rk.lihat_data", { id: d.id })}${d.terbuka && D.saya.periksa ? tombolHtml("tutup-data", "silang", "rk.tutup_data", { id: d.id }) : ""}</div>${S.data.id === d.id ? `<div id="rkIsian">${hantuHtml(3)}</div>` : ""}</li>`;
const panelData = () => `${D.saya.periksa ? `<div class="bo-saring">${tombolHtml("data-baru", "tambah", "rk.data_baru", { utama: true })}</div>` : ""}${D.data.length ? `<ul class="bo-daftar">${D.data.map((d) => dataHtml(d)).join("")}</ul>` : kosongHtml("rk.kosong_data")}`;
const nilaiHtml = (v, k) => (v == null ? "-" : k.jenis === "angka" ? angka(v, { desimal: 2 }) : k.jenis === "tanggal" ? esc(tanggal(v)) : k.jenis === "tautan" ? buktiHtml(v) : esc(v));
const putusHtml = (jenis, id) => `<div class="bo-aksi"><button type="button" class="jm-tbl jm-tbl-kecil" data-putus="${esc(jenis)}:${Number(id)}:sah">${ikon("centang", 14)}<span>${esc(t("rk.sahkan"))}</span></button><button type="button" class="jm-tbl jm-tbl-kecil" data-putus="${esc(jenis)}:${Number(id)}:tolak">${ikon("silang", 14)}<span>${esc(t("rk.tolak"))}</span></button></div>`;
async function muatIsian() {
  const f = S.data, d = D.data.find((x) => x.id === f.id), el = document.getElementById("rkIsian");
  if (!d || !el) return;
  let r;
  try { r = await api(`/api/ruang-kerja/data/${Number(f.id)}/isian?status=${encodeURIComponent(f.status)}&hal=${Number(f.hal)}`); } catch (e) { el.innerHTML = galatHtml(e.kode || "umum"); return; }
  nanti(() => { el.innerHTML = `<div class="bo-saring">${pilihHtml({ id: "rkIsianSt", ikon: "centang", label: t("rk.f.status"), nilai: f.status, opsi: opsi("rk.st.", ["sah", "baru", "tolak"]) })}</div>${r.total ? `<div class="jm-gulir"><table class="jm-tabel" data-urut="tidak"><thead><tr>${d.kolom.map((k) => `<th scope="col">${esc(k.nama)}</th>`).join("")}<th scope="col">${esc(t("rk.pengisi"))}</th><th scope="col">${esc(t("rk.sumber"))}</th></tr></thead><tbody>${r.baris.map((b) => `<tr>${d.kolom.map((k, i) => `<td data-l="${esc(k.nama)}">${nilaiHtml(b.isi[i], k)}</td>`).join("")}<td data-l="${esc(t("rk.pengisi"))}">${esc(b.pengisi)}${b.catatan ? `<br><small>${esc(b.catatan)}</small>` : ""}</td><td data-l="${esc(t("rk.sumber"))}">${buktiHtml(b.sumber_url)}${b.status === "baru" && D.saya.periksa && !b.milik_saya ? putusHtml("isian", b.id) : ""}</td></tr>`).join("")}</tbody></table></div>${paginasiHtml({ hal: f.hal, total: r.total, per: r.per })}` : kosongHtml("rk.kosong_isian")}`; });
}
function panelCek() {
  const c = D.capaian.filter((x) => x.status === "baru" && x.akun_id !== D.saya.id), d = D.data.filter((x) => x.baru);
  return exHtml({ id: "cekKpi", ikon: "grafik", judulHtml: esc(t("rk.cek_kpi")), isiHtml: c.length ? `<ul class="bo-daftar">${c.map((x) => { const k = D.kpi.find((y) => y.id === x.kpi_id); return `<li class="bo-butir"><h3>${esc(k?.nama)}</h3><p class="bo-meta"><span>${angka(x.nilai, { desimal: 2 })} ${esc(k?.satuan)}</span><span>${esc(tanggal(x.tanggal))}</span><span>${esc(x.pengisi)}</span>${buktiHtml(x.bukti_url)}</p>${putusHtml("capaian", x.id)}</li>`; }).join("")}</ul>` : kosongHtml("rk.kosong_cek") })
    + exHtml({ id: "cekData", ikon: "tabel", judulHtml: esc(t("rk.cek_data")), isiHtml: d.length ? `<ul class="bo-daftar">${d.map((x) => `<li class="bo-butir"><h3>${esc(x.judul)}</h3><p class="bo-meta">${esc(t("rk.tunggu_n", { n: angka(x.baru) }))}</p><div class="bo-aksi">${tombolHtml("periksa-data", "tabel", "rk.periksa", { id: x.id })}</div></li>`).join("")}</ul>` : kosongHtml("rk.kosong_cek") });
}
const PANEL = { ringkas: panelRingkas, tugas: panelTugas, kpi: panelKpi, lini: panelLini, data: panelData, cek: panelCek };
const panelHtml = (k) => PANEL[k]();
const gambar = (k) => { document.getElementById("rkp-" + k).innerHTML = panelHtml(k); if (k === "data" && S.data.id) muatIsian(); };
const kini = () => document.querySelector("#rkTab [aria-selected=true]")?.dataset.tab || "ringkas";
async function segarkan() { D = await api("/api/ruang-kerja"); nanti(() => gambar(kini())); }
const kirim = (jalur, badan) => api("/api/ruang-kerja" + jalur, { metode: "POST", badan }).then(segarkan);

/* ---------- formulir ---------- */
const rentang = () => [{ nama: "mulai", label: "rk.f.mulai", jenis: "tanggal", wajib: true, nilai: hariIni() }, { nama: "tenggat", label: "rk.f.tenggat", jenis: "tanggal", wajib: true }];
const FORM = {
  "tugas-baru": () => jendelaBorang({ judul: t("rk.tugas_baru"), tombol: t("rk.simpan"), kirim: (d) => kirim("/tugas", d), medan: [
    { nama: "judul", label: "rk.f.judul", jenis: "teks", wajib: true, min: 3, penuh: true }, { nama: "akun_id", label: "rk.f.orang", jenis: "pilih", wajib: true, nomor: true, opsi: orangOpsi() }, { nama: "bidang", label: "rk.f.bidang", jenis: "pilih", opsi: [["", "-"], ...opsi("rk.bd.", BIDANG)] },
    { nama: "prioritas", label: "rk.f.prioritas", jenis: "pilih", wajib: true, nilai: "sedang", opsi: opsi("rk.pr.", PRI) }, { nama: "kpi_id", label: "rk.f.kpi", jenis: "pilih", nomor: true, opsi: [["", "-"], ...D.kpi.filter((k) => k.aktif).map((k) => [k.id, k.nama])] }, ...rentang(), { nama: "uraian", label: "rk.f.uraian", jenis: "panjang", maks: 2000 }] }),
  maju: (id) => { const x = D.tugas.find((y) => y.id === id), selesai = D.saya.kelola && x.akun_id !== D.saya.id; return jendelaBorang({ judul: x.judul, tombol: t("rk.simpan"), kirim: (d) => kirim(`/tugas/${id}/maju`, d), medan: [
    { nama: "status", label: "rk.f.status", jenis: "pilih", wajib: true, nilai: x.status, opsi: opsi("rk.st.", STATUS.filter((s) => (s === "selesai" ? selesai : s === "batal" ? D.saya.kelola : true))), bantu: selesai ? undefined : "rk.f.status_b" }, { nama: "kemajuan", label: "rk.f.kemajuan", jenis: "angka", wajib: true, bulat: true, min: 0, maks: 100, nilai: x.kemajuan },
    { nama: "isi", label: "rk.f.catatan", jenis: "panjang", maks: 1000 }, { nama: "bukti_url", label: "rk.f.bukti", jenis: "tautan", maks: 600, penuh: true }] }); },
  "kpi-baru": () => jendelaBorang({ judul: t("rk.kpi_baru"), tombol: t("rk.simpan"), kirim: (d) => kirim("/kpi", d), medan: [
    { nama: "nama", label: "rk.f.kpi_nama", jenis: "teks", wajib: true, min: 3, penuh: true }, { nama: "akun_id", label: "rk.f.orang", jenis: "pilih", wajib: true, nomor: true, opsi: orangOpsi() }, { nama: "arah", label: "rk.f.arah", jenis: "pilih", wajib: true, opsi: opsi("rk.arah.", ["naik", "turun"]) },
    { nama: "sasaran", label: "rk.f.sasaran", jenis: "angka", wajib: true, min: 0 }, { nama: "satuan", label: "rk.f.satuan", jenis: "teks", wajib: true, maks: 40 }, ...rentang(), { nama: "cara_ukur", label: "rk.f.cara", jenis: "panjang", wajib: true, min: 5, maks: 500 }] }),
  capaian: (id) => jendelaBorang({ judul: D.kpi.find((k) => k.id === id).nama, tombol: t("rk.simpan"), kirim: (d) => kirim(`/kpi/${id}/capaian`, d), medan: [
    { nama: "tanggal", label: "rk.f.tanggal", jenis: "tanggal", wajib: true, nilai: hariIni() }, { nama: "nilai", label: "rk.f.nilai", jenis: "angka", wajib: true, min: 0 }, { nama: "bukti_url", label: "rk.f.bukti", jenis: "tautan", wajib: true, maks: 600, penuh: true, bantu: "rk.f.bukti_b" }] }),
  "isi-data": (id) => { const d = D.data.find((x) => x.id === id), medan = [...d.kolom.map((k, i) => ({ nama: "k" + i, teks: k.nama, jenis: k.jenis, wajib: k.wajib, maks: k.jenis === "tautan" ? 600 : k.jenis === "teks" ? 500 : undefined })), { nama: "sumber_url", label: "rk.f.sumber", jenis: "tautan", wajib: true, maks: 600, penuh: true, bantu: "rk.f.sumber_b" }];
    return jendelaBorang({ judul: d.judul, tombol: t("rk.simpan"), medan, kirim: (h) => kirim(`/data/${id}/isian`, { isi: d.kolom.map((k, i) => h["k" + i]), sumber_url: h.sumber_url }) }); },
  "data-baru": () => dataBaru(),
};
const kolomHtml = (n) => `<div class="bo-kolom" data-kolom>${medanHtml({ nama: "kn" + n, label: "rk.f.kolom", jenis: "teks", wajib: true, min: 2, maks: 80 })}${medanHtml({ nama: "kj" + n, label: "rk.f.kolom_jenis", jenis: "pilih", wajib: true, opsi: opsi("rk.kj.", ["teks", "angka", "tanggal", "tautan"]) })}${medanHtml({ nama: "kw" + n, label: "rk.f.kolom_wajib", jenis: "cek" })}<button type="button" class="jm-tbl jm-tbl-kecil" data-hapus-kolom>${ikon("silang", 14)}<span>${esc(t("rk.hapus"))}</span></button></div>`;
function dataBaru() {
  let n = 1;
  const medan = [{ nama: "judul", label: "rk.f.judul", jenis: "teks", wajib: true, min: 3, penuh: true }, { nama: "tenggat", label: "rk.f.tenggat", jenis: "tanggal", wajib: true }, { nama: "sasaran", label: "rk.f.jumlah", jenis: "angka", bulat: true, min: 1, maks: 100000 }, { nama: "petunjuk", label: "rk.f.petunjuk", jenis: "panjang", wajib: true, min: 5, maks: 1500 }];
  const d = jendelaBorang({ judul: t("rk.data_baru"), tombol: t("rk.simpan"), medan, kirim: (h, f) => kirim("/data", { ...h, kolom: [...f.querySelectorAll("[data-kolom]")].map((x) => ({ nama: x.querySelector("input:not([type=checkbox])").value.trim(), jenis: x.querySelector("select").value, wajib: x.querySelector("[type=checkbox]").checked })) }) });
  d.querySelector(".bo-status").insertAdjacentHTML("beforebegin", `<fieldset class="bo-pilih"><legend>${esc(t("rk.f.kolom_j"))}</legend><div id="rkKolom" class="jm-kisi">${kolomHtml(1)}</div><button type="button" class="jm-tbl" data-tambah-kolom>${ikon("tambah", 16)}<span>${esc(t("rk.f.kolom_tambah"))}</span></button></fieldset>`);
  d.addEventListener("click", (e) => {
    const w = d.querySelector("#rkKolom");
    if (e.target.closest("[data-tambah-kolom]") && w.children.length < 12) { w.insertAdjacentHTML("beforeend", kolomHtml(++n)); w.lastElementChild.querySelector("input").focus(); }
    if (e.target.closest("[data-hapus-kolom]") && w.children.length > 1) e.target.closest("[data-kolom]").remove();
  });
}
async function catatan(id) {
  const el = document.getElementById("rkc-" + id);
  if (el.firstElementChild) { el.innerHTML = ""; return; }
  el.innerHTML = hantuHtml(2);
  try { const r = (await api("/api/ruang-kerja/tugas/" + Number(id))).baris; el.innerHTML = r.length ? `<ul class="bo-titik">${r.map((c) => `<li><p class="bo-meta">${pilHtml(c.status)}<span>${esc(tanggal(new Date(c.dibuat * 1000).toISOString().slice(0, 10)))}</span><span>${esc(c.nama)}</span><span>${angka(c.kemajuan)}%</span>${buktiHtml(c.bukti_url)}</p>${c.isi ? `<p class="bo-isi">${esc(c.isi)}</p>` : ""}</li>`).join("")}</ul>` : kosongHtml("rk.kosong_catatan"); }
  catch (e) { el.innerHTML = galatHtml(e.kode || "umum"); }
}

akar.addEventListener("click", async (e) => {
  if (e.target.closest("#rkp-pokja")) return; // tab Kelompok kerja menangani tombolnya sendiri (pokja.js)
  const h = e.target.closest("[data-hal]"), p = e.target.closest("[data-putus]"), b = e.target.closest("[data-aksi]");
  if (h && !h.disabled) { sorotHalaman(h, Number(h.dataset.hal)); if (h.closest("#rkIsian")) { S.data.hal = Number(h.dataset.hal); nanti(muatIsian); } else { S.tugas.hal = Number(h.dataset.hal); nanti(() => gambar("tugas")); } return; }
  if (p) {
    const [jenis, id, aksi] = p.dataset.putus.split(":");
    jendelaBorang({ judul: t(aksi === "sah" ? "rk.sahkan_tanya" : "rk.tolak_tanya"), tombol: t(aksi === "sah" ? "rk.sahkan" : "rk.tolak"), medan: [{ nama: "catatan", label: "rk.f.catatan", jenis: "panjang", maks: 500, wajib: aksi === "tolak", min: aksi === "tolak" ? 5 : 0 }], kirim: (d) => kirim(`/verifikasi/${jenis}/${Number(id)}`, { aksi, catatan: d.catatan }) });
    return;
  }
  if (!b) return;
  const id = Number(b.dataset.id), a = b.dataset.aksi;
  if (a === "ulang") return void mulai();
  if (FORM[a]) return void FORM[a](id);
  if (a === "catatan") return void catatan(id);
  if (a === "lihat-data") { S.data = { id: S.data.id === id ? null : id, status: "sah", hal: 1 }; nanti(() => gambar("data")); }
  if (a === "periksa-data") { S.data = { id, status: "baru", hal: 1 }; T.buka("data"); }
  if (a === "tutup-data") jendelaBorang({ judul: t("rk.tutup_tanya"), tombol: t("rk.tutup_data"), kirim: () => kirim(`/data/${id}/tutup`, {}) });
});
akar.addEventListener("change", (e) => {
  if (e.target.id === "rkStatus" || e.target.id === "rkOrang") { S.tugas[e.target.id === "rkStatus" ? "status" : "orang"] = e.target.value; S.tugas.hal = 1; nanti(() => gambar("tugas")); }
  if (e.target.id === "rkIsianSt") { S.data.status = e.target.value; S.data.hal = 1; nanti(muatIsian); }
});
let T;
async function mulai() {
  akar.innerHTML = hantuHtml(5);
  let galat = "";
  try { D = await api("/api/ruang-kerja"); } catch (e) { D = null; galat = e.kode === "fitur_belum_aktif" ? kosongHtml("sv.nonaktif") : galatHtml(e.kode || "umum"); }
  const ada = D ? TAB.filter((k) => k !== "cek" || D.saya.periksa) : ["ringkas"], IK = { ringkas: "beranda", tugas: "centang", kpi: "grafik", lini: "linimasa", data: "tabel", cek: "perisai" };
  akar.innerHTML = [...ada, "pokja"].map((k) => `<div id="rkp-${esc(k)}" class="jm-kisi" hidden></div>`).join("");
  // tugas gagal dimuat tidak menutup tab Kelompok kerja: datanya dari rute lain
  T = tabHalaman("rkTab", { label: "rk.judul", tab: [...ada.map((k) => ({ k, ikon: IK[k], teks: "rk.tab." + k, panel: "rkp-" + k, muat: async () => { if (D) gambar(k); else document.getElementById("rkp-" + k).innerHTML = galat; } })),
    { k: "pokja", ikon: "sambung", teks: "rk.tab.pokja", panel: "rkp-pokja", muat: pasangSekali("/pokja.js", "rkp-pokja", saya) }] });
}
document.addEventListener("jm:bahasa", mulai);
mulai();
