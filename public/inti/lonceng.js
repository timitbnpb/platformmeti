/* Lonceng di kepala (hanya pengguna masuk). Dimuat malas oleh kepala.js sesudah halaman siap; tombolnya sudah ada di kepala supaya tidak ada geser.
   Panel = <dialog> modal: Esc bawaan, klik latar menutup, fokus kembali ke tombol; di HP jadi lembar bawah (lonceng.css).
   INP: buka, tandai dibaca, dan angka berubah seketika; ambil data menyusul lewat nanti(). */
import { t, ada, angka, tanggal, tanggalDariUnix, jam, kamusMalas } from "/i18n.js";
import { esc, api, ikon, nanti, galatHtml, kosongHtml, hantuHtml } from "/inti/umum.js";
import { rapikanDibaca, belumDibaca, jumlahBelum, teksLencana } from "/inti/pesan_umum.js";

const IKON = { koreksi: "ubah", pendaftaran: "orang", bukti: "kartu", portal: "centang", surel: "surel", gantisurel: "surel", pesan: "info", pesan_balasan: "info", perkenalan: "sambung", perkenalan_masuk: "sambung", minat_lowongan: "koper", mentor_minta: "orang", wil_pendaftaran: "orang", wil_acara: "tiket", wil_dokumen: "unduh", wil_lowongan: "koper", bukti_iuran: "kartu", tagihan_bukti: "kartu", klaim_kta: "kartu", lowongan: "koper", usul_acara: "tiket", minat_sponsor: "berlian", ajakan_mitra: "sambung", lapor_diskusi: "diskusi", minta_arsip: "salin", event_tutup: "tiket",
  iuran_lunas: "kartu", iuran_ditolak: "peringatan", klaim_setuju: "kartu", klaim_ditolak: "peringatan", lowongan_terbit: "koper", lowongan_tolak: "koper", bayar_acara_setuju: "tiket", bayar_acara_tolak: "peringatan",
  disposisi: "surel", disposisi_tenggat: "jam", tugas_baru: "daftar", tugas_tenggat: "jam", wakil_tugas: "orang", wakil_tenggat: "jam", acara_ingat: "tiket", acara_batal: "peringatan", acara_ubah: "tiket", suara_buka: "centang", suara_tutup: "centang", naskah: "daftar", ikuti: "lonceng",
  diskusi_balas: "diskusi", surat_baru: "surel", usul_diterima: "centang", usul_ditolak: "peringatan", usul_digabung: "sambung" };
const ikonJenis = (j) => IKON[j] || (j.startsWith("surel_") || j.startsWith("gantisurel_") ? "surel" : j.startsWith("ajuan_") ? "centang" : j.startsWith("tulisan") ? "daftar" : "info");
const nama = (j) => (ada("lc.j." + j) ? t("lc.j." + j) : t("lc.j.lain"));

/* Nama kabar ada di kamus sendiri (malasHal di bangun.mjs): diambil hanya bila ada kabar atau panel dibuka. */
let kamus;
const teks = () => (kamus ??= kamusMalas("/inti/lonceng.js"));

export function pasangLonceng(kepala, saya) {
  const tombol = kepala.querySelector("#lonceng");
  if (!tombol) return;
  const KUNCI = "jm-lonceng:" + saya.id;
  try { localStorage.removeItem("jm-lonceng:" + saya.nama); } catch { /* kunci lama memakai nama */ }
  const baca = () => { try { const a = JSON.parse(localStorage.getItem(KUNCI) || "[]"); return Array.isArray(a) ? a : []; } catch { return []; } };
  const simpan = (a) => { dibaca = a; try { localStorage.setItem(KUNCI, JSON.stringify(a)); } catch { /* penyimpanan dilarang: hanya di memori */ } };
  let butir = null, dibaca = baca(), galat = null, diambil = 0, dlg = null;

  const lencana = () => {
    const n = butir ? jumlahBelum(butir, dibaca) : 0, l = tombol.querySelector("#lcN");
    l.textContent = teksLencana(n); l.hidden = !n;
    const label = n ? t("lc.jumlah", { n: teksLencana(n) }) : t("lc.judul");
    tombol.setAttribute("aria-label", label); tombol.title = label;
  };
  const satuHtml = (b) => {
    const isiHtml = () => `${ikon(ikonJenis(b.jenis), 20)}<span class="jm-lc-teks"><b>${esc(nama(b.jenis))}</b>${b.alasan ? `<small>${esc(t("lc.alasan", { a: b.alasan }))}</small>` : ""}${b.waktu ? `<small>${esc(tanggal(tanggalDariUnix(b.waktu)))}, ${esc(jam(b.waktu))}</small>` : ""}</span><span class="jm-lc-n">${esc(angka(b.jumlah))}</span>`;
    return `<li>${b.tautan ? `<a href="${esc(b.tautan)}">${isiHtml()}</a>` : `<div>${isiHtml()}</div>`}<button type="button" class="iconbtn" data-lc="${esc(b.kunci)}" aria-label="${esc(t("lc.baca_satu", { j: nama(b.jenis) }))}" title="${esc(t("lc.baca"))}">${ikon("centang", 18)}</button></li>`;
  };
  const gambar = () => {
    lencana();
    if (!dlg) return;
    const sisa = butir ? belumDibaca(butir, dibaca) : [];
    dlg.setAttribute("aria-label", t("lc.judul"));
    dlg.querySelector("h2").textContent = t("lc.judul");
    dlg.querySelector("[data-lc-tutup]").setAttribute("aria-label", t("lc.tutup"));
    const semua = dlg.querySelector("[data-lc-semua]");
    semua.querySelector("span").textContent = t("lc.baca_semua"); semua.hidden = !sisa.length;
    dlg.querySelector(".jm-lc-isi").innerHTML = !butir ? (galat ? galatHtml(galat) : hantuHtml(3))
      : sisa.length ? `<ul>${sisa.map((b) => satuHtml(b)).join("")}</ul>` : kosongHtml("lc.kosong");
  };
  const muat = async () => {
    if (Date.now() - diambil < 20000) return;
    diambil = Date.now();
    try {
      butir = (await api("/api/pemberitahuan")).butir; galat = null;
      simpan(rapikanDibaca(butir, baca()));
      if (butir.length) await teks();
    } catch (e) { galat = e.kode || "umum"; diambil = 0; }
    gambar();
  };
  const bangun = () => {
    const l = document.createElement("link");
    l.rel = "stylesheet"; l.href = "/inti/lonceng.css"; document.head.append(l);
    dlg = document.createElement("dialog");
    dlg.className = "jm-lc"; dlg.id = "dlgLonceng";
    dlg.innerHTML = `<div class="jm-lc-wadah"><header><h2></h2><button type="button" class="jm-lc-semua" data-lc-semua hidden>${ikon("centang", 16)}<span></span></button><button type="button" class="iconbtn" data-lc-tutup>${ikon("tutup", 20)}</button></header><div class="jm-lc-isi" aria-live="polite"></div></div>`;
    document.body.append(dlg);
    dlg.addEventListener("close", () => { tombol.setAttribute("aria-expanded", "false"); tombol.focus(); });
    dlg.addEventListener("click", (e) => {
      if (e.target === dlg || e.target.closest("[data-lc-tutup]")) return dlg.close();
      if (e.target.closest("[data-aksi=ulang]")) { galat = null; gambar(); return nanti(muat); }
      if (e.target.closest("a")) return dlg.close();
      const satu = e.target.closest("[data-lc]"), semua = e.target.closest("[data-lc-semua]");
      if (!satu && !semua) return;
      simpan(semua ? butir.map((b) => b.kunci) : [...dibaca, satu.dataset.lc]);
      gambar();
      (dlg.querySelector("[data-lc]") || dlg.querySelector("[data-lc-tutup]")).focus();
    });
  };
  tombol.addEventListener("click", () => {
    if (!dlg) bangun();
    dibaca = baca(); // tab lain mungkin sudah menandai
    tombol.setAttribute("aria-expanded", "true");
    dlg.setAttribute("aria-label", t("lc.judul"));
    dlg.showModal();
    teks().then(() => { gambar(); nanti(muat); });
  });
  document.addEventListener("jm:bahasa", () => nanti(gambar));
  muat();
}
