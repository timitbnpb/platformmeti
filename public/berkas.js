/* /berkas: berkas resmi yang paling sering diminta (ARSIP-GALERI G-4). Selalu versi berlaku; jenis yang belum ada bisa diminta.
   Server yang memutuskan apa yang boleh dilihat; layar hanya menampilkan jawabannya. */
import { t, tanggal } from "/i18n.js";
import { esc, api, ikon, hantuHtml, galatHtml, galatTeks, pesanHtml } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { ukuranTeks, bukaDialog } from "/arsip_umum.js";

await mulaiHalaman();
const isi = document.getElementById("isi");
const IKON = { profil: "gedung", sk: "palu", struktur: "sambung", logo: "gambar", templat: "teks", adart: "buku" };
// Struktur diambil dari data pengurus dan templat surat dari modul persuratan, bukan salinan berkas (G-4).
const TAUT = { struktur: ["/tentang", "bks.ke.struktur"], templat: ["/persuratan", "bks.ke.templat"], adart: ["/ad-art", "bks.ke.adart"] };
let D = null;

const rincian = (r) => [r.nomor, r.ditandatangani ? t("bks.ttd", { tgl: tanggal(r.ditandatangani) }) : r.tanggal ? tanggal(r.tanggal) : "", String(r.tipe).toUpperCase() + " " + ukuranTeks(r.ukuran), t("bks.versi", { n: Number(r.versi) })].filter(Boolean).join(", ");
const barisHtml = (r) => `<li class="ars-berkas"><span class="jm-ringkas-sel"><b>${esc(r.judul)}</b><small>${esc(rincian(r))}</small></span>
  <a class="jm-tbl jm-tbl-kecil jm-tbl-utama" href="${r.kode_resmi ? "/api/berkas-resmi/" + encodeURIComponent(r.kode_resmi) : `/api/arsip/${Number(r.id)}/unduh`}" download>${ikon("unduh", 16)}<span>${esc(t("ars.unduh"))}</span></a></li>`;

function kartuHtml(j) {
  const baris = D.baris.filter((r) => r.jenis === j), diminta = D.diminta.includes(j), taut = TAUT[j];
  return exHtml({ kelas: "ars-kartu", judulHtml: `${ikon(IKON[j], 22)}<span>${esc(t("ars.j." + j))}</span>`, subHtml: esc(t("bks.ket." + j)), isiHtml: `${baris.length ? `<ul class="ars-daftar">${baris.map((r) => barisHtml(r)).join("")}</ul>` : `<p class="ars-belum">${ikon("info", 18)}<span>${esc(t(diminta ? "bks.diminta" : "bks.belum"))}</span></p>`}
    <div class="jm-aksi">${taut ? `<a class="jm-tbl jm-tbl-kecil" href="${esc(taut[0])}">${ikon("tautan", 16)}<span>${esc(t(taut[1]))}</span></a>` : ""}${baris.length || diminta ? "" : `<button type="button" class="jm-tbl jm-tbl-kecil" data-minta="${esc(j)}">${ikon("surel", 16)}<span>${esc(t("bks.minta"))}</span></button>`}</div>` });
}
function gambar() {
  isi.innerHTML = `<div class="ars-kisi">${D.jenis.map((j) => kartuHtml(j)).join("")}</div><p class="ars-kaki"><a class="jm-tbl" href="/arsip">${ikon("cari", 18)}<span>${esc(t("bks.ke.arsip"))}</span></a></p>`;
}
async function muat() {
  isi.innerHTML = hantuHtml(6);
  try { D = await api("/api/berkas-resmi"); } catch (e) { isi.innerHTML = galatHtml(e.kode || "umum"); return; }
  gambar();
}
function minta(jenis) {
  const d = bukaDialog(`<form class="jm-form" method="dialog"><h2 id="arsDlgJ">${esc(t("bks.minta.j", { jenis: t("ars.j." + jenis) }))}</h2>
    <div class="jm-medan"><label for="bksPesan">${esc(t("bks.minta.pesan"))}</label><textarea class="jm-isian ars-area" id="bksPesan" maxlength="500" rows="3"></textarea><small class="jm-bantu">${esc(t("bks.minta.bantu"))}</small></div>
    <div id="bksGalat" aria-live="polite"></div>
    <div class="jm-aksi"><button type="button" class="jm-tbl jm-tbl-utama" data-kirim>${ikon("surel", 16)}<span>${esc(t("bks.minta.kirim"))}</span></button><button type="submit" class="jm-tbl">${esc(t("jm.batal"))}</button></div></form>`);
  d.querySelector("[data-kirim]").addEventListener("click", async (e) => {
    const b = e.currentTarget;
    b.disabled = true;
    try {
      await api("/api/berkas-resmi/minta", { metode: "POST", badan: { jenis, pesan: d.querySelector("#bksPesan").value.trim() || undefined } });
      d.close(); D.diminta.push(jenis); gambar();
    } catch (x) {
      if (x.status === 409) { d.close(); D.diminta.push(jenis); gambar(); return; } // sudah menunggu
      b.disabled = false; d.querySelector("#bksGalat").innerHTML = pesanHtml("galat", galatTeks(x.kode));
    }
  });
}
isi.addEventListener("click", (e) => {
  if (e.target.closest("[data-aksi=ulang]")) return void muat();
  const b = e.target.closest("[data-minta]");
  if (b) minta(b.dataset.minta);
});
document.addEventListener("jm:bahasa", () => D && gambar());
muat();
