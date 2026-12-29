/* /admin tab Kotak aman (KEPUTUSAN-METI E-70, ARSIP-GALERI.md G-10): catatan berkas identitas semua akun. Admin hanya membuka berkas
   dengan masuk dua langkah aktif dan alasan tertulis; pemilik berkas melihat siapa yang membuka, kapan, dan alasannya.
   Isi berkas tidak pernah disimpan di peramban: hanya diunduh saat diminta (unduhKotak di kotak_aman.js mencabut alamat sementaranya). */
import { t, angka, tanggal, tanggalDariUnix } from "/i18n.js";
import { esc, api, ikon, galatHtml, pesanHtml } from "/inti/umum.js";
import { kepalaTab, ubinKepala } from "/admin_umum.js";
import { pasangTabel } from "/admin_tabel.js";
import { jendelaBorang } from "/inti/borang.js";
import { unduhKotak, namaUnduh, ukuranTeks, kapan, sisaHari } from "/kotak_aman.js";

const selHtml = (utama, kecil) => `<span class="kg-sel"><b>${esc(utama)}</b>${kecil ? `<small>${esc(kecil)}</small>` : ""}</span>`;
const kunciHtml = (kunci, kunciIsi, aksiHtml = "") => `<div class="jm-kosong" role="status">${ikon("kunci", 32)}<p><strong>${esc(t(kunci))}</strong></p><p class="jm-bantu">${esc(t(kunciIsi))}</p>` + aksiHtml + "</div>";
/* 503 = kunci penyandian belum dipasang; totp_wajib = admin ini belum memasang masuk dua langkah */
const keadaanHtml = (kode) => (kode === "fitur_belum_aktif" ? kunciHtml("aka.mati", "aka.mati_d")
  : kode === "totp_wajib" ? kunciHtml("aka.totp", "aka.totp_d", `<a class="jm-tbl jm-tbl-utama" href="/profil-saya#keamanan">${ikon("perisai", 16)}<span>${esc(t("aka.totp_buka"))}</span></a>`) : galatHtml(kode, true));

export function panelKotakAman(panel) {
  let baris = [], tabel = null;
  panel.innerHTML = `${kepalaTab("kunci", "aka.ey", "aka.j", "aka.d")}<div class="kg-papan"><div data-st aria-live="polite"></div><div data-tabel></div></div>`;
  const st = panel.querySelector("[data-st]");
  const K = (k, tampil, lain = {}) => ({ k, judul: t("aka.k." + k), tampil, urut: false, ...lain });
  tabel = pasangTabel(panel.querySelector("[data-tabel]"), {
    per: 20, kosong: "aka.kosong", satuan: "aka.u.berkas", galatHtml: keadaanHtml, idBaris: (r) => r.id,
    muat: async ({ hal }) => {
      const d = await api("/api/admin/kotak-aman?hal=" + Number(hal || 1));
      baris = d.berkas;
      ubinKepala(panel, [{ ikon: "kunci", nilai: d.total, label: t("aka.u.aktif") }]);
      return { baris, total: d.total };
    },
    kolom: [
      K("pemilik", (r) => selHtml(r.pemilik, kapan(r.dibuat))),
      K("berkas", (r) => selHtml(t("kba.jns." + r.jenis), `${r.tipe.toUpperCase()}, ${ukuranTeks(r.ukuran)}`)),
      K("keperluan", (r) => esc(r.keperluan)),
      K("hapus", (r) => selHtml(tanggal(tanggalDariUnix(Number(r.hapus_pada))), t("aka.sisa", { n: angka(sisaHari(r.hapus_pada)) }))),
      K("dibuka", (r) => (r.dibuka ? `<span class="jm-pil jm-pil-warn">${esc(t("kba.dibuka_n", { n: angka(r.dibuka) }))}</span>` : esc(t("kba.belum_dibuka")))),
      K("aksi", (r) => `<button type="button" class="jm-tbl jm-tbl-kecil" data-buka="${esc(r.id)}">${ikon("unduh", 16)}<span>${esc(t("aka.buka"))}</span></button>`),
    ],
  });
  panel.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-buka]");
    if (!b) return;
    const r = baris.find((x) => x.id === b.dataset.buka);
    jendelaBorang({
      judul: t("aka.buka_j"), tombol: t("aka.buka_ya"), ikonTombol: "unduh",
      isiHtml: () => `<p><b>${esc(r.pemilik)}</b>, ${esc(t("kba.jns." + r.jenis))}</p>` + pesanHtml("galat", t("aka.buka_awas")),
      medan: [{ nama: "alasan", label: "aka.f.alasan", jenis: "panjang", wajib: true, min: 10, maks: 300, bantu: "aka.f.alasan_b" }],
      kirim: async (v) => {
        try { await unduhKotak(`/api/admin/kotak-aman/${encodeURIComponent(r.id)}/buka`, v, namaUnduh(r)); } catch (x) { throw x.kode === "totp_wajib" ? { teks: t("aka.totp_d") } : x; }
        st.innerHTML = pesanHtml("ok", t("aka.dibuka", { nama: r.pemilik })); tabel.muatUlang();
      },
    });
  });
}
