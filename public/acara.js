/* /acara (daftar ruang) dan /acara/<kode> (satu ruang acara), RUANG-ACARA-WILAYAH.md R-1..R-10 dan §3.
   Satu susunan untuk semua templat; bagian yang dimatikan atau tidak berhak dilihat tidak digambar (server juga tidak mengirim isinya).
   Paling banyak enam tab: Ringkas, Agenda, Peserta, Bahan dan risalah, Kerja sama, Kelola. /acara/<kode>/hadir membuka tab Kelola di bagian daftar hadir.
   Hitung mundur hanya bila server mengirim ruang.hitung_mundur; kata "sah" hanya untuk risalah yang statusnya sah dari server.
   Formulir pengelola ada di /acara_kelola.js dan baru dimuat saat tombolnya ditekan.
   INP: tab dan tombol berubah seketika; isi panel digambar saat tab pertama dibuka; tabel berpaginasi (admin_tabel.js). */
import { mulaiHalaman } from "/inti/kepala.js";
import { t, angka, tanggal, tanggalDariUnix } from "/i18n.js";
import { api, esc, ikon, hantuHtml, kosongHtml, galatTeks, pesanHtml, rupiah, kodeTiket } from "/inti/umum.js";
import { tabHalaman } from "/inti/tab_halaman.js";
import { khSisi } from "/inti/kh.js";
import { exHtml } from "/inti/komponen.js";
import { pasangTabel } from "/admin_tabel.js";
import { UNIT, geserHari } from "/inti/unit.js";
import { paragrafHtml, namaUnit, keadaanHtml } from "/unit_umum.js";
import { tombolIngatHtml, pasangIngat } from "/inti/ingatkan.js";
import { tombolDrafHtml } from "/berita_draf.js";
import { pilHtml, tk, waktuTeks, tglRuang, tigaZonaTeks, borang } from "/acara_umum.js";

const saya = await mulaiHalaman();
const $ = (id) => document.getElementById(id);
const jalur = location.pathname.match(/^\/acara\/([a-z0-9-]{2,60})(\/hadir)?\/?$/);
const KODE = jalur?.[1] ?? null, EV_ID = "ruang-" + KODE;
let L = null, D = null, EV = null, SP = null, PN = null, TM = null, tab = null, detak = 0;
const sudah = new Set();

/* ---------- pembantu tampilan ---------- */
const tbl = (aksi, ik, kunci, kelas = "jm-tbl-kecil") => `<button type="button" class="jm-tbl ${esc(kelas)}" data-ac="${esc(aksi)}">${ikon(ik, 14)}<span>${esc(t(kunci))}</span></button>`;
const ubahHapusHtml = (bagian, id, boleh) => (boleh ? `<span class="ac-aksi">${tbl(`ubah:${bagian}:${id}`, "ubah", "acr.ubah")}${tbl(`hapus:${bagian}:${id}`, "silang", "acr.hapus")}</span>` : "");
const K = (k, tampil, lain = {}) => ({ k, judul: t("acr.k." + k), tampil, ...lain });
const AKSI = { urut: false, cari: false };
const BISA_SETOR = ["belum", "perbaikan"];   // status setoran yang masih boleh disetor pimpinan unit
const kartu = (id, ik, kunci, isiHtml, aksiHtml = "", subHtml = "") => exHtml({ id, ikon: ik, judulHtml: esc(t(kunci)), isiHtml, aksiHtml, subHtml });
const bantuHtml = (kunci, p) => `<p class="jm-bantu">${esc(t(kunci, p))}</p>`;
const ukuran = (n) => (n >= 1048576 ? `${angka(n / 1048576, { desimal: 1 })} MB` : `${angka(Math.max(1, Math.round(n / 1024)))} KB`);
const kabari = (jenis, teks) => { const s = $("acStatus"); if (s) { s.innerHTML = teks ? pesanHtml(jenis, teks) : ""; if (teks) s.scrollIntoView({ block: "nearest" }); } };
const punya = (b) => D.ruang.bagian.includes(b);
/** Pasang tabel berpaginasi ke [data-tabel=<nama>] di dalam panel. */
function tabel(panel, nama, baris, kolom, kosong, opsi = {}) {
  const el = panel.querySelector(`[data-tabel="${nama}"]`);
  if (el) pasangTabel(el, { baris, kolom, per: 10, kosong, galatHtml: keadaanHtml, ...opsi });
}

/* ---------- daftar ruang ---------- */
// acara mendatang menurut tanggal, lalu yang belum bertanggal menurut nama, lalu yang sudah selesai atau batal
const lewat = (r) => ["selesai", "batal"].includes(r.status);
const urutRuang = (x, y) => lewat(x) - lewat(y) || (lewat(x) ? String(y.mulai || "").localeCompare(x.mulai || "") : (x.mulai || "9").localeCompare(y.mulai || "9")) || x.nama.localeCompare(y.nama, "id", { numeric: true });
function gambarDaftar() {
  const b = [...L.baris].sort(urutRuang);
  khSisi($("kh"), { ubin: [{ ikon: "kalender-bintang", nilai: angka(b.length), label: t("acr.u.ruang") }, { ikon: "centang", nilai: angka(b.filter((r) => ["dikonfirmasi", "berlangsung"].includes(r.status)).length), label: t("acr.u.pasti") },
    { ikon: "jejak", nilai: angka(b.filter((r) => r.status === "selesai").length), label: t("acr.u.selesai") }] });
  $("isi").innerHTML = `<div class="bo-status" id="acStatus" aria-live="polite"></div>${L.admin ? `<div class="un-bar">${bantuHtml("acr.admin_ket")}<span>${tbl("buat", "tambah", "acr.buat", "jm-tbl-utama")}<a class="jm-tbl" href="/admin?tab=ruangacara">${ikon("kunci", 16)}<span>${esc(t("acr.ke_admin"))}</span></a></span></div>` : ""}
    <div id="acDaftar"></div>`;
  pasangTabel($("acDaftar"), { baris: b, per: 10, cari: true, kosong: L.admin ? "acr.kosong_admin" : "acr.kosong", idBaris: (r) => r.kode, galatHtml: keadaanHtml, satuan: "acr.satuan", kolom: [
    K("acara", (r) => `<span class="un-sel"><a href="/acara/${esc(r.kode)}"><b>${esc(r.nama)}</b></a>${r.tema ? `<small>${esc(r.tema)}</small>` : ""}${r.induk ? `<small>${esc(t("acr.bagian_dari"))} <a href="/acara/${esc(r.induk)}">${esc(b.find((x) => x.kode === r.induk)?.nama ?? r.induk)}</a></small>` : ""}</span>`, { nilai: (r) => r.nama }),
    K("templat", (r) => esc(t("acr.templat." + r.templat)), { nilai: (r) => t("acr.templat." + r.templat) }),
    K("tanggal", (r) => esc(tglRuang(r)), { nilai: (r) => r.mulai || "" }),
    K("tempat", (r) => (r.tempat ? esc(r.tempat) : `<span class="jm-bantu">${esc(t("acr.belum_pasti"))}</span>`), { nilai: (r) => r.tempat || "" }),
    K("status", (r) => pilHtml("acr.status.", r.status), { nilai: (r) => t("acr.status." + r.status) }),
  ] });
}
async function muatDaftar() {
  $("isi").innerHTML = hantuHtml(5);
  try { L = await api("/api/acara-ruang"); } catch (e) { return gagal(e, muatDaftar); }
  gambarDaftar();
  // /acara#buat (dari tab admin Ruang acara): langsung buka formulir buat ruang
  if (L.admin && location.hash === "#buat") { history.replaceState(null, "", location.pathname); $("isi").querySelector('[data-ac="buat"]')?.click(); }
}
function gagal(e, ulang) {
  $("ruang").hidden = true;
  $("isi").innerHTML = e.status === 404 ? `${kosongHtml("acr.tidak_ada")}<p class="ac-tengah"><a class="jm-tbl" href="/acara">${ikon("panah-kiri", 16)}<span>${esc(t("acr.ke_daftar"))}</span></a></p>` : keadaanHtml(e.kode || "umum");
  $("isi").querySelector("[data-aksi=ulang]")?.addEventListener("click", ulang);
}

/* ---------- satu ruang: kepala ---------- */
function kepala() {
  const r = D.ruang;
  for (const id of ["judul", "ey", "lead"]) $(id).removeAttribute("data-i18n");
  $("judul").textContent = r.nama;
  $("ey").textContent = t("acr.templat." + r.templat);
  $("lead").textContent = r.tema || t("acr.lead_ruang");
  const jam = tigaZonaTeks(r.mulai, r.selesai, r.zona);
  khSisi($("kh"), { fakta: [{ ikon: "kalender", label: t("acr.k.tanggal"), nilai: tglRuang(r) }, ...(jam ? [{ ikon: "jam", label: t("acr.k.jam"), nilai: jam }] : []),
    { ikon: "lokasi", label: t("acr.k.tempat"), nilai: [r.tempat, r.ruang_rapat].filter(Boolean).join(", ") || t("acr.belum_pasti") },
    { ikon: "status", label: t("acr.k.status"), nilai: t("acr.status." + r.status) }], aksi: `${r.mulai && ["dikonfirmasi", "berlangsung"].includes(r.status) ? tombolIngatHtml(KODE) : ""}<a class="jm-tbl" href="/acara">${ikon("daftar", 18)}<span>${esc(t("acr.ke_daftar"))}</span></a>` });
}

/* ---------- tab Ringkas ---------- */
function mundurHtml() {
  const ms = Date.parse(D.ruang.hitung_mundur) - Date.now();
  if (!(ms > 0)) return `<p class="ac-mundur-teks">${esc(t("acr.mundur.mulai"))}</p>`;
  const u = [[Math.floor(ms / 864e5), "hari"], [Math.floor((ms % 864e5) / 36e5), "jam"], [Math.floor((ms % 36e5) / 6e4), "menit"]];
  return `<div class="ac-mundur">${u.map(([n, k]) => `<div><b>${esc(angka(n))}</b><span>${esc(t("acr.mundur." + k))}</span></div>`).join("")}</div>`;
}
const pilihanHtml = (r) => `<div class="un-kisi">${r.pilihan.map((p) => `<div class="ac-pilihan"><h3>${esc(p.nama)}</h3><dl class="un-butir">${[["tanggal", p.mulai && waktuTeks(p.mulai, null, r.zona)], ["tempat", p.tempat], ["peserta", p.peserta], ["biaya", p.biaya], ["syarat", p.syarat], ["risiko", p.risiko]].filter(([, v]) => v).map(([k, v]) => `<div><dt>${esc(t("acr.k." + k))}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl></div>`).join("")}</div>`;
function sayaRingkas() {
  const u = D.saya, daftar = EV?.saya?.find((x) => x.event_id === EV_ID && x.status === "terdaftar");
  if (!u && !daftar) return "";
  return `<p class="un-pils">${u ? `<span>${esc(t("acr.saya.diundang"))}</span>${pilHtml("acr.jawab.", u.jawaban)}` : ""}${daftar ? `<span class="jm-pil jm-pil-ok">${esc(t("acr.saya.terdaftar"))}</span>` : ""}${punya("peserta") ? tbl("tab:peserta", "orang", "acr.buka_peserta") : ""}</p>`;
}
function gambarRingkas(p) {
  const r = D.ruang, mundur = r.hitung_mundur && punya("hitung_mundur");
  p.innerHTML = [
    kartu("acRingkas", "info", "acr.j.ringkas", `${r.status === "rancangan" ? `<p class="ac-catatan">${ikon("info", 18)}<span>${esc(t("acr.rancangan_ket"))}</span></p>` : r.status === "batal" ? pesanHtml("galat", t("acr.batal_ket")) : ""}
      ${r.ringkas ? paragrafHtml(r.ringkas) : bantuHtml("acr.ringkas_kosong")}${r.induk ? `<p>${esc(t("acr.bagian_dari"))} <a href="/acara/${esc(r.induk)}">${esc(t("acr.acara_puncak"))}</a></p>` : ""}${sayaRingkas()}`),
    mundur ? kartu("acMundur", "jam", "acr.j.mundur", `<div id="acMundurIsi" role="timer" aria-live="off">${mundurHtml()}</div>`) : "",
    r.pilihan?.length && (r.status === "rancangan" || D.hak.panitia) ? kartu("acPilihan", "banding", "acr.j.pilihan", bantuHtml(r.status === "rancangan" ? "acr.pilihan_ket" : "acr.pilihan_lama") + pilihanHtml(r)) : "",
    r.tautan_daring && punya("daring") ? kartu("acDaring", "video", "acr.j.daring", `${bantuHtml("acr.daring_ket")}<p><a class="jm-tbl jm-tbl-utama" href="${esc(r.tautan_daring)}" target="_blank" rel="noopener noreferrer">${ikon("video", 18)}<span>${esc(t("acr.daring_buka"))}</span></a></p>`) : "",
    r.pasca_ringkasan || r.pasca_tindak || (D.hak.kelola && ["berlangsung", "selesai"].includes(r.status)) ? kartu("acPasca", "ringkasan", "acr.j.pasca", `${r.pasca_ringkasan || r.pasca_tindak ? "" : bantuHtml("acr.pasca_kosong")}${paragrafHtml(r.pasca_ringkasan)}${r.pasca_tindak ? `<h3>${esc(t("acr.k.tindak"))}</h3>${paragrafHtml(r.pasca_tindak)}` : ""}`,
      D.hak.kelola ? tbl("pasca", "ubah", "acr.pasca_isi") : "") : "",
  ].join("");
  clearInterval(detak);
  if (mundur) detak = setInterval(() => { const el = $("acMundurIsi"); if (el) el.innerHTML = mundurHtml(); else clearInterval(detak); }, 30000);
}

/* ---------- tab Agenda ---------- */
function gambarAgenda(p) {
  const kel = D.hak.kelola, bicara = (id) => D.pembicara.filter((x) => x.sesi_id === id);
  const sesiHtml = D.sesi.length ? `<ol class="ac-sesi">${D.sesi.map((s) => `<li><div class="ac-sesi-w">${s.mulai ? esc(waktuTeks(s.mulai, s.selesai, D.ruang.zona)) : `<span class="jm-bantu">${esc(t("acr.jam_belum"))}</span>`}</div>
      <div class="un-sel"><b>${esc(s.judul)}</b><small>${esc([s.jenis, s.tempat, s.moderator && t("acr.moderator", { nama: s.moderator })].filter(Boolean).join(", "))}</small>
      ${bicara(s.id).length ? `<ul class="ac-orang">${bicara(s.id).map((x) => `<li>${ikon("mikrofon", 14)}<span>${esc(x.nama)}${x.peran || x.instansi ? ` <small>${esc([x.peran, x.instansi].filter(Boolean).join(", "))}</small>` : ""}</span></li>`).join("")}</ul>` : ""}</div>
      ${ubahHapusHtml("sesi", s.id, kel)}</li>`).join("")}</ol>` : kosongHtml(kel ? "acr.sesi_kosong_kelola" : "acr.sesi_kosong");
  p.innerHTML = kartu("acSesi", "kalender", "acr.j.agenda", sesiHtml, kel ? `${D.sesi.length ? "" : tbl("templat:sesi", "daftar2", "acr.dari_templat")}${tbl("tambah:sesi", "tambah", "acr.tambah")}` : "")
    + kartu("acPembicara", "mikrofon", "acr.j.pembicara", `${D.hak.panitia ? "" : bantuHtml("acr.pembicara_ket")}<div data-tabel="pembicara"></div>`, kel ? tbl("tambah:pembicara", "tambah", "acr.tambah") : "");
  tabel(p, "pembicara", D.pembicara, [
    K("nama", (x) => `<span class="un-sel"><b>${esc(x.nama)}</b>${x.instansi ? `<small>${esc(x.instansi)}</small>` : ""}</span>`, { nilai: (x) => x.nama }),
    K("peran", (x) => esc(x.peran || "-"), { nilai: (x) => x.peran || "" }),
    K("sesi", (x) => esc(D.sesi.find((s) => s.id === x.sesi_id)?.judul || "-"), { nilai: (x) => D.sesi.find((s) => s.id === x.sesi_id)?.judul || "" }),
    ...(D.hak.panitia ? [K("status", (x) => pilHtml("acr.pb.", x.status), { nilai: (x) => t("acr.pb." + x.status) })] : []),
    ...(kel ? [K("aksi", (x) => ubahHapusHtml("pembicara", x.id, true), AKSI)] : []),
  ], D.hak.panitia ? "acr.pembicara_kosong_kelola" : "acr.pembicara_kosong");
}

/* ---------- tab Peserta ---------- */
const kursiTeks = (u) => (u?.blok ? t("acr.kursi_no", { blok: u.blok, nomor: angka(u.nomor) }) : "");
function sayaHtml() {
  const u = D.saya, baris = u && D.undangan.find((x) => x.id === u.id), tutup = ["selesai", "batal"].includes(D.ruang.status);
  const atur = EV?.atur?.[EV_ID], daftar = EV?.saya?.find((x) => x.event_id === EV_ID && x.status === "terdaftar");
  const undang = u ? `<div class="ac-blok"><h3>${esc(t("acr.saya.undangan"))}</h3><p class="un-pils"><span>${esc(t("acr.saya.kelompok", { kelompok: tk(u.kelompok) }))}</span>${pilHtml("acr.jawab.", u.jawaban)}${u.jawaban === "wakil" && u.wakil ? `<span>${esc(t("acr.saya.wakil", { nama: u.wakil }))}</span>` : ""}${kursiTeks(baris) ? `<span class="jm-pil">${esc(kursiTeks(baris))}</span>` : ""}</p>
      ${D.ruang.batas_jawab && u.jawaban === "belum" ? bantuHtml("acr.saya.batas", { tgl: tanggal(D.ruang.batas_jawab) }) : ""}
      ${tutup ? bantuHtml("acr.saya.tutup") : `<div class="jm-aksi ac-jawab" role="group" aria-label="${esc(t("acr.saya.jawab"))}">${tbl("jawab:hadir", "centang", "acr.jawab.hadir", u.jawaban === "hadir" ? "jm-tbl-utama" : "")}${tbl("jawab:wakil", "orang", "acr.jawab.wakil", u.jawaban === "wakil" ? "jm-tbl-utama" : "")}${tbl("jawab:tidak", "silang", "acr.jawab.tidak", u.jawaban === "tidak" ? "jm-tbl-utama" : "")}</div>`}</div>` : "";
  const reg = `<div class="ac-blok"><h3>${esc(t("acr.saya.pendaftaran"))}</h3>${daftar
    ? `<p class="un-pils"><span class="jm-pil jm-pil-ok">${esc(t("acr.saya.terdaftar"))}</span>${daftar.hadir_pada ? `<span class="jm-pil jm-pil-ok">${esc(t("acr.saya.hadir_tercatat"))}</span>` : ""}</p><div id="acTiket" class="ac-tiket">${hantuHtml(2)}</div>${tutup || daftar.hadir_pada ? "" : `<p>${tbl("batal-daftar", "silang", "acr.saya.batal_daftar")}</p>`}`
    : atur?.terbuka && !tutup ? `${bantuHtml(atur.batas ? "acr.saya.buka_batas" : "acr.saya.buka", { tgl: atur.batas ? tanggal(atur.batas) : "" })}<p>${tbl("daftar", "tiket", "acr.saya.daftar", "jm-tbl-utama")}</p>`
    : bantuHtml(tutup ? "acr.saya.tutup" : "acr.saya.belum_buka")}</div>`;
  return undang + reg;
}
async function muatTiket() {
  const el = $("acTiket"); if (!el) return;
  let d;
  try { d = await api(`/api/event/${EV_ID}/tiket`); } catch (e) { el.innerHTML = e.kode === "fitur_belum_aktif" ? bantuHtml("acr.tiket_belum_aktif") : ""; return; }
  if (!el.isConnected) return;
  if (!d.terdaftar) { el.innerHTML = d.belum_lunas ? bantuHtml("acr.tiket_belum_lunas") : ""; return; }
  el.innerHTML = `<div class="ac-qr" id="acQr" role="img" aria-label="${esc(t("acr.tiket_qr"))}"></div><div class="un-sel"><b>${esc(t("acr.tiket"))}</b><small>${esc(t("acr.tiket_ket"))}</small><code class="ac-kode">${esc(d.kode)}</code>
    ${d.hadir_pada ? `<small>${esc(t("acr.tiket_hadir", { tgl: tanggal(tanggalDariUnix(d.hadir_pada)) }))}</small>` : ""}${d.sertifikat ? `<a class="jm-tbl jm-tbl-kecil" href="${esc(d.sertifikat)}">${ikon("medali", 14)}<span>${esc(t("acr.sertifikat"))}</span></a>` : ""}</div>`;
  import("/event_umum.js").then((m) => m.qrSvg(d.kode)).then((svg) => { const q = $("acQr"); if (q) q.innerHTML = svg; }, () => {});
}
function gambarPeserta(p) {
  const h = D.hitung, kel = D.hak.kelola, pan = D.hak.panitia;
  const ubin = [["diundang", h.diundang], ["menjawab_hadir", h.menjawab_hadir], ["hadir_tercatat", h.hadir_tercatat], ...(h.kuorum ? [["kuorum", h.kuorum]] : [])];
  const blok = [...new Set(D.kursi.map((k) => k.blok))];
  p.innerHTML = kartu("acSaya", "tiket", "acr.j.saya", sayaHtml())
    + kartu("acHitung", "grafik", "acr.j.hitung", `<div class="un-muat-angka">${ubin.map(([k, n]) => `<span><b>${esc(angka(n))}</b>${esc(t("acr.h." + k))}</span>`).join("")}</div>`)
    + (pan ? kartu("acUndangan", "orang", "acr.j.undangan", `${bantuHtml("acr.undangan_ket")}<div data-tabel="undangan"></div>`, kel ? `${D.undangan.some((u) => u.ditahan) ? tbl("lepas", "kunci", "acr.lepas") : ""}${tbl("tambah:undangan", "tambah", "acr.tambah")}` : "") : "")
    + (pan && punya("kursi") ? kartu("acKursi", "denah", "acr.j.kursi", blok.length ? `<ul class="un-daftar">${blok.map((b) => { const k = D.kursi.filter((x) => x.blok === b); return `<li><span class="un-sel"><b>${esc(t("acr.blok", { blok: b }))}</b><small>${esc(t("acr.kursi_isi", { isi: angka(k.filter((x) => x.undangan_id).length), n: angka(k.length) }))}</small></span></li>`; }).join("")}</ul>${bantuHtml("acr.kursi_ket")}` : kosongHtml("acr.kursi_kosong"), kel ? tbl("kursi", "tambah", "acr.kursi_buat") : "") : "");
  if (pan) tabel(p, "undangan", D.undangan, [
    K("nama", (u) => `<span class="un-sel"><b>${esc(u.nama_tampil || "-")}</b>${u.instansi ? `<small>${esc(u.instansi)}</small>` : ""}</span>`, { nilai: (u) => u.nama_tampil || "" }),
    K("kelompok", (u) => esc(tk(u.kelompok)), { nilai: (u) => tk(u.kelompok) }),
    K("jawaban", (u) => `${pilHtml("acr.jawab.", u.jawaban)}${u.wakil ? ` <small>${esc(u.wakil)}</small>` : ""}`, { nilai: (u) => t("acr.jawab." + u.jawaban) }),
    ...(punya("kursi") ? [K("kursi", (u) => esc(kursiTeks(u) || "-"), { nilai: (u) => kursiTeks(u) })] : []),
    K("catatan", (u) => (u.ditahan ? `<span class="jm-pil jm-pil-warn">${esc(t("acr.ditahan"))}</span>${u.syarat ? ` <small>${esc(u.syarat)}</small>` : ""}` : u.syarat_bukti ? `<small>${esc(t("acr.syarat_ok", { bukti: u.syarat_bukti }))}</small>` : "-"), { nilai: (u) => (u.ditahan ? t("acr.ditahan") : "") }),
    ...(kel ? [K("aksi", (u) => ubahHapusHtml("undangan", u.id, true), AKSI)] : []),
  ], "acr.undangan_kosong", { cari: true });
  muatTiket();
}

/* ---------- tab Bahan dan risalah ---------- */
function risalahHtml(r) {
  const kel = D.hak.kelola, milik = r.putusan.find((x) => x.akun_id === D.akun_id);
  const putusanHtml = () => r.putusan.length ? `<ul class="un-daftar">${r.putusan.map((x) => `<li><span class="un-sel"><b>${esc(x.nama || t("acr.saya.anda"))}</b>${x.alasan ? `<small>${esc(x.alasan)}</small>` : ""}</span>${x.putusan ? pilHtml("acr.pt.", x.putusan) : `<span class="jm-pil jm-pil-warn">${esc(t("acr.pt.belum"))}</span>`}</li>`).join("")}</ul>` : "";
  return `<article class="ac-risalah"><p class="un-pils"><b>${esc(t("acr.revisi", { n: angka(r.revisi) }))}</b>${pilHtml("acr.rs.", r.status)}${r.status === "sah" && r.sah_pada ? `<span>${esc(t("acr.sah_pada", { tgl: tanggal(tanggalDariUnix(r.sah_pada)) }))}</span>` : ""}</p>
    ${r.status === "diajukan" ? bantuHtml("acr.diajukan_ket") : r.status === "draf" ? bantuHtml("acr.draf_ket") : r.status === "direvisi" ? bantuHtml("acr.direvisi_ket") : ""}
    <details class="ac-isi"><summary>${esc(t("acr.baca_isi"))}</summary><div class="ac-teks">${paragrafHtml(r.isi)}</div>${r.sidik ? `<p class="jm-bantu">${esc(t("acr.sidik", { sidik: r.sidik.slice(0, 16) }))}</p>` : ""}</details>${putusanHtml()}
    ${r.status === "diajukan" && milik && !milik.putusan ? `<div class="jm-aksi">${tbl(`putus:setuju:${r.id}`, "centang", "acr.pt.setuju_tbl", "jm-tbl-utama")}${tbl(`putus:keberatan:${r.id}`, "silang", "acr.pt.keberatan_tbl", "")}</div>` : ""}
    ${kel && r.status === "draf" ? `<div class="jm-aksi">${tbl(`ubah:risalah:${r.id}`, "ubah", "acr.ubah")}${tbl(`ajukan:risalah:${r.id}`, "unggah", "acr.ajukan")}</div>` : ""}
    ${r.status === "sah" && ["admin", "super"].includes(saya.peran) ? `<div class="jm-aksi">${tombolDrafHtml("risalah", r.id)}</div>` : ""}</article>`;
}
function gambarBahan(p) {
  const kel = D.hak.kelola, pan = D.hak.panitia, terbuka = D.risalah.some((r) => ["draf", "diajukan"].includes(r.status));
  p.innerHTML = (punya("bahan") ? kartu("acDokumen", "buku", "acr.j.dokumen", `<div data-tabel="dokumen"></div>`, kel ? tbl("unggah", "unggah", "acr.unggah") : "") : "")
    + (punya("setoran") ? kartu("acSetoran", "bendera", "acr.j.setoran", `${bantuHtml("acr.setoran_ket")}<div data-tabel="setoran"></div>`) : "")
    + (punya("risalah") ? kartu("acRisalah", "teks", "acr.j.risalah", D.risalah.length ? D.risalah.map(risalahHtml).join("") : kosongHtml(kel ? "acr.risalah_kosong_kelola" : "acr.risalah_kosong"), kel && !terbuka ? tbl("tambah:risalah", "tambah", "acr.risalah_tulis") : "") : "")
    + (punya("rekomendasi") ? kartu("acRekom", "kutip", "acr.j.rekomendasi", D.rekomendasi.length ? `<ol class="ac-rekom">${D.rekomendasi.map((x) => `<li><div>${paragrafHtml(x.isi)}${pan ? `<p class="un-pils">${pilHtml("acr.rk.", x.status)}${x.sesi_id ? `<small>${esc(D.sesi.find((s) => s.id === x.sesi_id)?.judul || "")}</small>` : ""}</p>` : ""}</div>${ubahHapusHtml("rekomendasi", x.id, kel)}</li>`).join("")}</ol>` : kosongHtml(pan ? "acr.rekom_kosong_kelola" : "acr.rekom_kosong"), `${D.rekomendasi.some((x) => x.status === "disahkan") ? tbl("buku", "unduh", "acr.buku") : ""}${kel ? tbl("tambah:rekomendasi", "tambah", "acr.tambah") : ""}`) : "");
  tabel(p, "dokumen", D.dokumen, [
    K("judul", (d) => `<span class="un-sel"><b>${esc(d.judul)}</b><small>${esc(t("acr.versi", { n: angka(d.versi) }))}, ${esc(d.tipe.toUpperCase())}, ${esc(ukuran(d.ukuran))}</small></span>`, { nilai: (d) => d.judul }),
    K("jenis", (d) => esc(t("acr.dok." + d.jenis)), { nilai: (d) => t("acr.dok." + d.jenis) }),
    ...(pan ? [K("akses", (d) => esc(t("acr.da." + d.akses)), { nilai: (d) => t("acr.da." + d.akses) })] : []),
    K("tanggal", (d) => esc(tanggal(tanggalDariUnix(d.dibuat))), { nilai: (d) => d.dibuat }),
    K("aksi", (d) => `<span class="ac-aksi"><a class="jm-tbl jm-tbl-kecil" href="${esc(d.unduh)}" download>${ikon("unduh", 14)}<span>${esc(t("acr.unduh"))}</span></a>${kel ? tbl(`hapus:dokumen:${d.id}`, "silang", "acr.hapus") : ""}</span>`, AKSI),
  ], kel ? "acr.dokumen_kosong_kelola" : "acr.dokumen_kosong");
  const setor = UNIT.map((u) => ({ unit: u.kode, status: "belum", catatan: null, ...D.setoran.find((s) => s.unit === u.kode), n: D.proker.filter((x) => x.unit === u.kode).length }));
  tabel(p, "setoran", setor, [
    K("unit", (s) => `<span class="un-sel"><b>${esc(namaUnit(s.unit))}</b>${s.catatan ? `<small>${esc(s.catatan)}</small>` : ""}</span>`, { nilai: (s) => namaUnit(s.unit) }),
    K("program", (s) => esc(angka(s.n)), { num: true, nilai: (s) => s.n }),
    K("status", (s) => pilHtml("acr.st.", s.status), { nilai: (s) => t("acr.st." + s.status) }),
    K("aksi", (s) => `<span class="ac-aksi">${D.pimpin.includes(s.unit) && BISA_SETOR.includes(s.status) ? tbl(`setor:${s.unit}`, "unggah", "acr.setor") : ""}${kel ? tbl(`tinjau:setoran:${s.unit}`, "ubah", "acr.tinjau") : ""}</span>`, AKSI),
  ], "acr.kosong", { idBaris: (s) => s.unit });
}

/* ---------- tab Kerja sama ---------- */
function gambarKerja(p) {
  const kel = D.hak.kelola, uang = D.hak.keuangan;
  const mou = D.hak.panitia && punya("mou"), sponsor = uang && (punya("sponsor") || punya("booth"));
  const sumHtml = () => (SP?.ringkas ?? []).map((x) => `<span><b>${esc(angka(x.n))}</b>${esc(t("acr.sp." + x.status))}<small>${esc(rupiah(x.nilai_idr, { ringkas: true }))}</small></span>`).join("");
  p.innerHTML = (mou ? kartu("acMou", "sambung", "acr.j.mou", `${bantuHtml("acr.mou_ket")}<div data-tabel="mou"></div>`, kel ? tbl("tambah:mou", "tambah", "acr.tambah") : "") : "")
    + (sponsor ? (!SP ? kartu("acSponsor", "berlian", "acr.j.sponsor", hantuHtml(4))
      : kartu("acSponsor", "berlian", "acr.j.sponsor", `${bantuHtml("acr.sponsor_ket")}${SP?.ringkas?.length ? `<div class="un-muat-angka ac-uang">${sumHtml()}</div>` : ""}<div data-tabel="sponsor"></div>`, tbl("tambah:sponsor", "tambah", "acr.tambah"))
        + (punya("booth") ? kartu("acBooth", "denah", "acr.j.booth", `<div data-tabel="booth"></div>`, tbl("tambah:booth", "tambah", "acr.tambah")) : "")
        + kartu("acKewajiban", "centang", "acr.j.kewajiban", `${bantuHtml("acr.kewajiban_ket")}<div data-tabel="kewajiban"></div>`, SP.sponsor.length ? tbl("tambah:kewajiban", "tambah", "acr.tambah") : "")
        + (SP.minat.length ? kartu("acMinat", "surel", "acr.j.minat", `${bantuHtml("acr.minat_ket")}<ul class="un-daftar">${SP.minat.map((m) => `<li><span class="un-sel"><b>${esc(m.lembaga)}</b><small>${esc(tanggal(tanggalDariUnix(m.dibuat)))}</small></span>${tbl(`minat:${m.id}`, "tambah", "acr.minat_jadikan")}</li>`).join("")}</ul>`) : "")) : "");
  if (adaNilai()) { p.insertAdjacentHTML("beforeend", nilaiHtml()); pasangNilai(p); }
  if (adaTemu()) { p.insertAdjacentHTML("beforeend", temuHtml()); pasangTemu(p); }
  if (mou) tabel(p, "mou", D.mou, [
    K("pihak", (m) => `<span class="un-sel"><b>${esc(m.pihak)}</b>${m.perihal ? `<small>${esc(m.perihal)}</small>` : ""}</span>`, { nilai: (m) => m.pihak }),
    K("status", (m) => `${pilHtml("acr.mou.", m.status)}${m.tanggal_ttd ? ` <small>${esc(tanggal(m.tanggal_ttd))}</small>` : ""}`, { nilai: (m) => t("acr.mou." + m.status) }),
    ...[30, 90].map((n) => K("tindak" + n, (m) => `<span class="un-sel">${esc(m["tindak_" + n] || "-")}${m.tanggal_ttd ? `<small>${esc(t("acr.mou_batas", { tgl: tanggal(geserHari(m.tanggal_ttd, n)) }))}</small>` : ""}</span>`, { nilai: (m) => m["tindak_" + n] || "" })),
    ...(kel ? [K("aksi", (m) => ubahHapusHtml("mou", m.id, true), AKSI)] : []),
  ], "acr.mou_kosong");
  if (!sponsor || !SP) return;
  const nmSponsor = (id) => SP.sponsor.find((s) => s.id === id)?.nama || "-";
  tabel(p, "sponsor", SP.sponsor, [
    K("sponsor", (s) => `<span class="un-sel"><b>${esc(s.nama)}</b>${s.paket || s.catatan ? `<small>${esc([s.paket, s.catatan].filter(Boolean).join(", "))}</small>` : ""}</span>`, { nilai: (s) => s.nama }),
    K("nilai", (s) => esc(s.nilai_idr == null ? "-" : rupiah(s.nilai_idr)), { num: true, nilai: (s) => s.nilai_idr ?? -1 }),
    K("status", (s) => pilHtml("acr.sp.", s.status), { nilai: (s) => t("acr.sp." + s.status) }),
    K("aksi", (s) => ubahHapusHtml("sponsor", s.id, true), AKSI),
  ], "acr.sponsor_kosong", { cari: SP.sponsor.length > 10 });
  tabel(p, "booth", SP.booth, [
    K("booth", (b) => `<span class="un-sel"><b>${esc(b.nomor)}</b>${b.ukuran ? `<small>${esc(b.ukuran)}</small>` : ""}</span>`, { nilai: (b) => b.nomor }),
    K("sponsor", (b) => esc(b.sponsor_id ? nmSponsor(b.sponsor_id) : "-"), { nilai: (b) => (b.sponsor_id ? nmSponsor(b.sponsor_id) : "") }),
    K("nilai", (b) => esc(b.nilai_idr == null ? "-" : rupiah(b.nilai_idr)), { num: true, nilai: (b) => b.nilai_idr ?? -1 }),
    K("status", (b) => pilHtml("acr.bt.", b.status), { nilai: (b) => t("acr.bt." + b.status) }),
    K("aksi", (b) => ubahHapusHtml("booth", b.id, true), AKSI),
  ], "acr.booth_kosong");
  tabel(p, "kewajiban", SP.kewajiban, [
    K("kewajiban", (k) => `<span class="un-sel"><b>${esc(k.uraian)}</b><small>${esc(nmSponsor(k.sponsor_id))}</small></span>`, { nilai: (k) => k.uraian }),
    K("tenggat", (k) => esc(k.tenggat ? tanggal(k.tenggat) : "-"), { nilai: (k) => k.tenggat || "9" }),
    K("status", (k) => `${pilHtml("acr.kw.", k.status)}${k.bukti ? ` <small>${esc(k.bukti)}</small>` : ""}`, { nilai: (k) => t("acr.kw." + k.status) }),
    K("aksi", (k) => ubahHapusHtml("kewajiban", k.id, true), AKSI),
  ], "acr.kewajiban_kosong");
}
/* Penilaian (butir 69) dan temu proyek dengan pemodal (butir 76): hanya untuk admin acara dan orang yang terlibat; isinya dari rute tersendiri, bukan dari data ruang. */
const adaNilai = () => punya("penilaian") && (D.hak.kelola || D.hak.penilai), adaTemu = () => punya("temu") && (D.hak.kelola || D.hak.temu);
function nilaiHtml() {
  if (!PN) return kartu("acNilai", "piala", "acr.j.penilaian", keadaanHtml("umum"));
  const kel = PN.kelola, buka = kel && !PN.terkunci;
  const ket = PN.hasil ? "acr.pn.ket_hasil" : PN.terkunci ? "acr.pn.ket_kunci" : PN.bobot === 100 ? "acr.pn.ket_siap" : "acr.pn.ket_bobot";
  return kartu("acNilai", "piala", "acr.j.penilaian", `${bantuHtml(ket, { n: angka(PN.bobot), selesai: angka(PN.selesai), perlu: angka(PN.perlu) })}
    <h3>${esc(t("acr.pn.kriteria"))}</h3><div data-tabel="kriteria"></div><h3>${esc(t("acr.pn.calon"))}</h3><div data-tabel="calon"></div>${kel ? `<h3>${esc(t("acr.pn.penilai"))}</h3><div data-tabel="penilai"></div>` : ""}`,
    kel ? `${buka ? tbl("tambah:kriteria", "tambah", "acr.pn.t_kriteria") : ""}${tbl("tambah:calon", "tambah", "acr.pn.t_calon")}${tbl("tambah:penilai", "tambah", "acr.pn.t_penilai")}` : "");
}
function pasangNilai(p) {
  if (!PN) return;
  const kel = PN.kelola, saya = PN.penilai_id, buka = kel && !PN.terkunci;
  tabel(p, "kriteria", PN.kriteria, [
    K("nama", (k) => esc(k.nama), { nilai: (k) => k.nama }),
    K("bobot", (k) => esc(t("acr.pn.persen", { n: angka(k.bobot) })), { num: true, nilai: (k) => k.bobot }),
    ...(buka ? [K("aksi", (k) => ubahHapusHtml("kriteria", k.id, true), AKSI)] : []),
  ], kel ? "acr.pn.kriteria_kosong" : "acr.kosong");
  const milik = (c) => PN.nilai.filter((n) => n.calon_id === c.id), mundur = (c) => PN.mundur.some((m) => m.calon_id === c.id && m.penilai_id === saya);
  const skor = (c) => PN.hasil?.find((h) => h.calon_id === c.id);
  tabel(p, "calon", PN.calon, [
    K("nama", (c) => `<span class="un-sel"><b>${esc(c.nama)}</b>${c.keterangan ? `<small>${esc(c.keterangan)}</small>` : ""}</span>`, { nilai: (c) => c.nama }),
    ...(saya ? [K("nilai_saya", (c) => (milik(c).length ? `<span class="un-sel"><span><span class="jm-pil jm-pil-ok">${esc(t("acr.pn.sudah"))}</span></span><small>${esc(milik(c).map((n) => `${PN.kriteria.find((k) => k.id === n.kriteria_id)?.nama ?? ""} ${angka(n.skor)}`).join(", "))}</small></span>`
      : mundur(c) ? `<span class="jm-pil jm-pil-warn">${esc(t("acr.pn.mundur"))}</span>`
      : PN.bobot === 100 ? `<span class="ac-aksi">${tbl(`nilai:${c.id}`, "ubah", "acr.pn.isi", "jm-tbl-kecil jm-tbl-utama")}${tbl(`mundur:${c.id}`, "silang", "acr.pn.mundur_tbl")}</span>` : `<span class="jm-bantu">${esc(t("acr.pn.tunggu_bobot"))}</span>`), AKSI)] : []),
    ...(PN.hasil ? [K("skor", (c) => (skor(c)?.skor == null ? `<span class="jm-bantu">${esc(t("acr.pn.tanpa_nilai"))}</span>` : `<span class="un-sel"><b>${esc(angka(skor(c).skor, { desimal: 2 }))}</b><small>${esc(t("acr.pn.dari_penilai", { n: angka(skor(c).penilai) }))}</small></span>`), { num: true, nilai: (c) => skor(c)?.skor ?? -1 })] : []),
    ...(kel ? [K("aksi", (c) => ubahHapusHtml("calon", c.id, true), AKSI)] : []),
  ], kel ? "acr.pn.calon_kosong" : "acr.kosong");
  if (kel) tabel(p, "penilai", PN.penilai, [
    K("nama", (x) => { const m = PN.mundur.filter((y) => y.penilai_id === x.id); return `<span class="un-sel"><b>${esc(x.nama)}</b>${m.map((y) => `<small>${esc(t("acr.pn.mundur_dari", { calon: PN.calon.find((c) => c.id === y.calon_id)?.nama ?? "", alasan: y.alasan }))}</small>`).join("")}</span>`; }, { nilai: (x) => x.nama }),
    K("kemajuan", (x) => esc(t("acr.pn.kemajuan", { n: angka(x.dinilai + PN.mundur.filter((y) => y.penilai_id === x.id).length), dari: angka(PN.calon.length) })), { nilai: (x) => x.dinilai }),
    K("aksi", (x) => `<span class="ac-aksi">${tbl(`hapus:penilai:${x.id}`, "silang", "acr.hapus")}</span>`, AKSI),
  ], "acr.pn.penilai_kosong");
}
const jawabTemuHtml = (m, sisi) => `<span class="un-sel"><small>${esc(t("acr.tm." + sisi))}</small><span>${pilHtml("acr.tm.j.", m["jawab_" + sisi])}</span>${m["catatan_" + sisi] ? `<small>${esc(m["catatan_" + sisi])}</small>` : ""}</span>`;
function temuHtml() {
  if (!TM) return kartu("acTemu", "sambung", "acr.j.temu", keadaanHtml("umum"));
  return kartu("acTemu", "sambung", "acr.j.temu", `${bantuHtml(TM.kelola ? "acr.tm.ket_kelola" : "acr.tm.ket")}<div data-tabel="temu"></div>`, TM.kelola ? tbl("tambah:temu", "tambah", "acr.tambah") : "");
}
function pasangTemu(p) {
  if (!TM) return;
  tabel(p, "temu", TM.baris, [
    K("proyek", (m) => `<span class="un-sel"><b>${esc(m.proyek)}</b>${m.proyek_nama ? `<small>${esc(m.proyek_nama)}</small>` : ""}</span>`, { nilai: (m) => m.proyek }),
    K("pemodal", (m) => `<span class="un-sel"><b>${esc(m.pemodal)}</b>${m.pemodal_nama ? `<small>${esc(m.pemodal_nama)}</small>` : ""}</span>`, { nilai: (m) => m.pemodal }),
    K("jadwal", (m) => (m.jadwal ? `<span class="un-sel">${esc(waktuTeks(m.jadwal, null, TM.zona))}${m.tempat ? `<small>${esc(m.tempat)}</small>` : ""}</span>` : `<span class="jm-bantu">${esc(t("acr.tm.belum_jadwal"))}</span>`), { nilai: (m) => m.jadwal || "9" }),
    K("jawaban", (m) => `<span class="ac-aksi">${jawabTemuHtml(m, "proyek")}${jawabTemuHtml(m, "pemodal")}</span>`, AKSI),
    K("hasil", (m) => esc(m.hasil || "-"), { nilai: (m) => m.hasil || "" }),
    K("aksi", (m) => `<span class="ac-aksi">${m.pihak && m.jadwal ? `${tbl(`temu-jawab:setuju:${m.id}`, "centang", "acr.tm.j.setuju")}${tbl(`temu-jawab:tolak:${m.id}`, "silang", "acr.tm.j.tolak")}` : ""}${TM.kelola ? ubahHapusHtml("temu", m.id, true) : ""}</span>`, AKSI),
  ], TM.kelola ? "acr.tm.kosong_kelola" : "acr.kosong");
}
/** Data tab Kerja sama: sponsor (hak keuangan), penilaian, dan temu. Baris penilaian dan temu ditaruh juga di D supaya formulir ubah menemukannya. */
async function muatKerja() {
  const ambil = (boleh, jalurApi) => (boleh ? api(jalurApi).catch((e) => { kabari("galat", galatTeks(e.kode || "jaringan")); return null; }) : null);
  const [sp, pn, tm] = await Promise.all([ambil(D.hak.keuangan && (punya("sponsor") || punya("booth")), "/api/acara-sponsor/" + KODE), ambil(adaNilai(), `/api/acara-ruang/${KODE}/penilaian`), ambil(adaTemu(), `/api/acara-ruang/${KODE}/temu`)]);
  SP = sp ?? { sponsor: [], booth: [], kewajiban: [], ringkas: [], minat: [] }; PN = pn; TM = tm;
  Object.assign(D, { kriteria: PN?.kriteria ?? [], calon: PN?.calon ?? [], penilai: PN?.penilai ?? [], temu: TM?.baris ?? [] });
}

/* ---------- tab Kelola ---------- */
function gambarKelola(p) {
  const r = D.ruang, kel = D.hak.kelola, adm = saya.masuk && ["admin", "super"].includes(saya.peran), atur = EV?.atur?.[EV_ID];
  const butir = [["status", t("acr.status." + r.status)], ["akses", t("acr.akses." + r.akses)], ["bagian", r.bagian.map((b) => t("acr.bagian." + b)).join(", ")], ["batas_jawab", r.batas_jawab ? tanggal(r.batas_jawab) : "-"], ["kuorum", r.kuorum ? angka(r.kuorum) : "-"]];
  p.innerHTML = kartu("acAtur", "ubah", "acr.j.atur", `<dl class="un-butir ac-butir">${butir.map(([k, v]) => `<div><dt>${esc(t("acr.k." + k))}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>`, kel ? `${D.hak.keuangan ? tbl("ubah:pilihan", "banding", "acr.pilihan_ubah") : ""}${tbl("ubah:ruang", "ubah", "acr.ubah_ruang")}` : "")
    + kartu("acTim", "orang", "acr.j.tim", `${bantuHtml("acr.tim_ket")}<div data-tabel="tim"></div>`, adm ? tbl("tambah:tim", "tambah", "acr.tambah") : "")
    + (punya("tugas") ? kartu("acTugas", "daftar", "acr.j.tugas", `${bantuHtml("acr.tugas_ket")}<div data-tabel="tugas"></div>`, kel ? tbl("tambah:tugas", "tambah", "acr.tambah") : "") : "")
    + (kel && punya("peserta") ? kartu("acHadir", "qr", "acr.j.hadir", `${bantuHtml("acr.hadir_ket")}
        <form class="ac-hadir" id="acHadirForm" novalidate><div class="jm-medan"><label for="acKode">${esc(t("acr.hadir_kode"))}</label><input class="jm-isian" id="acKode" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="300" enterkeyhint="send"></div>
          <button type="submit" class="jm-tbl jm-tbl-utama">${ikon("centang", 16)}<span>${esc(t("acr.hadir_catat"))}</span></button></form>
        <div id="acHadirHasil" class="bo-status" aria-live="polite"></div><p class="jm-bantu">${esc(t("acr.hadir_n", { n: angka(D.hitung.hadir_tercatat) }))}</p>
        ${adm ? `<div class="ac-blok"><h3>${esc(t("acr.saya.pendaftaran"))}</h3><p class="un-pils">${atur?.terbuka ? `<span class="jm-pil jm-pil-ok">${esc(t("acr.daftar_buka"))}</span>` : `<span class="jm-pil jm-pil-warn">${esc(t("acr.daftar_tutup"))}</span>`}<span>${esc(t("acr.daftar_n", { n: angka(atur?.terdaftar ?? 0) }))}</span></p>
          <div class="jm-aksi">${tbl("atur-daftar", "tiket", "acr.daftar_atur", "")}${tbl("tutup-acara:1", "medali", "acr.tutup_acara", "")}${tbl("tutup-acara:0", "daur", "acr.buka_acara", "")}</div>${bantuHtml("acr.tutup_ket")}</div>` : bantuHtml("acr.daftar_admin")}`) : "");
  tabel(p, "tim", D.tim, [
    K("nama", (x) => `<span class="un-sel"><b>${esc(x.nama)}</b>${x.tugas ? `<small>${esc(x.tugas)}</small>` : ""}</span>`, { nilai: (x) => x.nama }),
    K("hak", (x) => `<span class="jm-pil">${esc(t("acr.hak." + x.hak))}</span>`, { nilai: (x) => t("acr.hak." + x.hak) }),
    ...(adm ? [K("aksi", (x) => ubahHapusHtml("tim", x.id, true), AKSI)] : []),
  ], "acr.tim_kosong");
  tabel(p, "tugas", D.tugas, [
    K("tugas", (x) => `<span class="un-sel"><b>${esc(tk(x.judul))}</b>${x.pj ? `<small>${esc(x.pj)}</small>` : ""}</span>`, { nilai: (x) => tk(x.judul) }),
    K("tenggat", (x) => esc(x.tenggat ? tanggal(x.tenggat) : "-"), { nilai: (x) => x.tenggat || "9" }),
    K("status", (x) => pilHtml("acr.tg.", x.status), { nilai: (x) => t("acr.tg." + x.status) }),
    ...(kel ? [K("aksi", (x) => ubahHapusHtml("tugas", x.id, true), AKSI)] : []),
  ], "acr.tugas_kosong");
}
async function catatHadir(e) {
  e.preventDefault();
  const inp = $("acKode"), out = $("acHadirHasil"), kode = kodeTiket(inp.value);
  if (!kode) return;
  try {
    const r = await api(`/api/event/${EV_ID}/hadir`, { metode: "POST", badan: { kode } });
    out.innerHTML = pesanHtml("ok", t(r.baru ? "acr.hadir_ok" : "acr.hadir_sudah", { nama: r.nama, n: angka(r.jumlah) }));
    if (r.baru) D.hitung.hadir_tercatat++;
    inp.value = "";
  } catch (x) { out.innerHTML = pesanHtml("galat", x.status === 404 ? t("acr.hadir_salah") : x.kode === "belum_lunas" ? t("acr.tiket_belum_lunas") : galatTeks(x.kode || "jaringan")); }
  inp.focus();
}

/* ---------- rangka tab ---------- */
const TAB = [
  { k: "ringkas", ikon: "info", panel: "panelRingkas", gambar: gambarRingkas, ada: () => true },
  { k: "agenda", ikon: "kalender", panel: "panelAgenda", gambar: gambarAgenda, ada: () => punya("agenda") },
  { k: "peserta", ikon: "orang", panel: "panelPeserta", gambar: gambarPeserta, ada: () => punya("peserta") },
  { k: "bahan", ikon: "buku", panel: "panelBahan", gambar: gambarBahan, ada: () => ["bahan", "risalah", "setoran", "rekomendasi"].some(punya) },
  { k: "kerja", ikon: "sambung", panel: "panelKerja", gambar: gambarKerja, ada: () => (D.hak.panitia && punya("mou")) || (D.hak.keuangan && (punya("sponsor") || punya("booth"))) || adaNilai() || adaTemu(), siap: muatKerja },
  { k: "kelola", ikon: "ubah", panel: "panelKelola", gambar: gambarKelola, ada: () => D.hak.panitia },
];
const gambarTab = (d) => d.gambar($(d.panel));
function pasangTab() {
  const pakai = TAB.filter((d) => d.ada());
  for (const d of TAB) if (!pakai.includes(d)) $(d.panel).hidden = true;
  document.title = `${D.ruang.nama} | ${t("acr.judul")}`;
  tab = tabHalaman("tabHal", { label: "acr.tab", tab: pakai.map((d) => ({ k: d.k, ikon: d.ikon, teks: "acr.tab." + d.k, panel: d.panel, muat: async () => {
    if (sudah.has(d.k)) return;
    sudah.add(d.k);
    if (d.siap && !SP) { $(d.panel).innerHTML = hantuHtml(5); await d.siap(); }
    gambarTab(d);
  } })) });
  if (jalur[2] && pakai.some((d) => d.k === "kelola")) tab.buka("kelola").then(() => { $("acHadir")?.scrollIntoView({ block: "start" }); $("acKode")?.focus(); });
}
/** Muat ulang data ruang lalu gambar kembali tab yang sudah pernah dibuka. */
async function muat() {
  try {
    [D, EV] = await Promise.all([api("/api/acara-ruang/" + KODE), api("/api/event").catch(() => null)]);
  } catch (e) { return gagal(e, muat); }
  $("isi").innerHTML = "";
  $("ruang").hidden = false;
  kepala();
  if (!tab) { $("tabHal").insertAdjacentHTML("beforebegin", '<div class="bo-status" id="acStatus" aria-live="polite"></div>'); pasangTab(); return; }
  if (sudah.has("kerja")) await muatKerja();
  for (const d of TAB) if (sudah.has(d.k)) gambarTab(d);
}

/* ---------- aksi peserta (ringan); aksi pengelola dimuat malas ---------- */
const kirim = async (jalurApi, metode, badan, berhasil) => {
  try { await api(jalurApi, { metode, badan }); await muat(); kabari("ok", t(berhasil)); }
  catch (e) { kabari("galat", e.kode === "kuota_penuh" ? t("acr.kuota_penuh") : e.kode === "pendaftaran_tutup" ? t("acr.saya.tutup") : galatTeks(e.kode || "jaringan")); }
};
/* Butir 66: buku rekomendasi dirakit dari rekomendasi yang sudah disahkan, dikelompokkan per sesi menurut urutan agenda; berkas teks dibuat di peramban. */
function bukuRekomendasi() {
  const sah = D.rekomendasi.filter((x) => x.status === "disahkan"), r = D.ruang;
  const bab = [...D.sesi.map((s) => [s.judul, sah.filter((x) => x.sesi_id === s.id)]), [t("acr.buku_umum"), sah.filter((x) => !D.sesi.some((s) => s.id === x.sesi_id))]].filter(([, isi]) => isi.length);
  let n = 0;
  const teks = [t("acr.buku_judul", { acara: r.nama }), [waktuTeks(r.mulai, r.selesai, r.zona), r.tempat].filter(Boolean).join(", "), t("acr.buku_jumlah", { n: angka(sah.length) }), "",
    ...bab.flatMap(([judul, isi]) => [judul, ...isi.map((x) => `${++n}. ${x.isi}`), ""])].join("\n");
  const a = document.createElement("a"), url = URL.createObjectURL(new Blob([teks], { type: "text/plain;charset=utf-8" }));
  a.href = url; a.download = `rekomendasi-${KODE}.txt`; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const LOKAL = {
  buku: bukuRekomendasi,
  tab: (b, k) => tab.buka(k).then(() => $("tab-" + k)?.focus()),
  jawab: (b, j) => (j === "wakil" ? borang({ judul: t("acr.jawab.wakil"), tombol: t("jm.simpan"), medan: [{ nama: "wakil", label: "acr.saya.nama_wakil", jenis: "teks", wajib: true, min: 2, maks: 160, nilai: D.saya?.wakil, penuh: true }],
    kirim: async (d) => { await api(`/api/acara-ruang/${KODE}/jawab`, { metode: "POST", badan: { jawaban: "wakil", wakil: d.wakil } }); await muat(); kabari("ok", t("acr.saya.jawab_ok")); } })
    : kirim(`/api/acara-ruang/${KODE}/jawab`, "POST", { jawaban: j }, "acr.saya.jawab_ok")),
  daftar: () => kirim(`/api/event/${EV_ID}/daftar`, "POST", { jumlah: 1 }, "acr.saya.daftar_ok"),
  "batal-daftar": () => kirim(`/api/event/${EV_ID}/daftar`, "DELETE", undefined, "acr.saya.batal_ok"),
  setor: (b, unit) => kirim(`/api/acara-ruang/${KODE}/setoran/${unit}`, "PUT", { status: "disetor" }, "acr.setor_ok"),
  putus: (b, putusan, id) => {
    const r = D.risalah.find((x) => x.id === Number(id)), jalurApi = `/api/acara-risalah/${Number(id)}/putusan`;
    if (putusan === "setuju") return kirim(jalurApi, "POST", { putusan, sidik: r.sidik }, "acr.pt.tercatat");
    borang({ judul: t("acr.pt.keberatan_tbl"), tombol: t("acr.pt.kirim"), isiHtml: () => bantuHtml("acr.pt.keberatan_ket"), medan: [{ nama: "alasan", label: "acr.pt.alasan", jenis: "panjang", wajib: true, min: 3, maks: 1000 }],
      kirim: async (d) => { await api(jalurApi, { metode: "POST", badan: { putusan, alasan: d.alasan, sidik: r.sidik } }); await muat(); kabari("ok", t("acr.pt.tercatat")); } });
  },
};
$("main").addEventListener("click", async (e) => {
  const b = e.target.closest("[data-ac]"); if (!b) return;
  const [kata, a, c] = b.dataset.ac.split(":");
  kabari();
  if (LOKAL[kata]) return LOKAL[kata](b, a, c);
  b.setAttribute("aria-busy", "true");
  try { (await import("/acara_kelola.js")).aksi({ KODE, D, SP, PN, TM, EV, L, tombol: b, segarkan: KODE ? muat : muatDaftar, kabari }, kata, a, c); }
  catch (x) { kabari("galat", galatTeks("jaringan")); }
  b.removeAttribute("aria-busy");
});
$("main").addEventListener("submit", (e) => { if (e.target.id === "acHadirForm") catatHadir(e); });
pasangIngat($("main"), () => D?.ruang.nama ?? "");
document.addEventListener("jm:bahasa", () => { if (KODE && D) { kepala(); for (const d of TAB) if (sudah.has(d.k)) gambarTab(d); } else if (L) gambarDaftar(); });

if (!saya.masuk) location.replace("/masuk?ke=" + encodeURIComponent(location.pathname));
else if (KODE) { $("isi").innerHTML = hantuHtml(6); muat(); }
else muatDaftar();
