/* Pembantu bersama layar arsip, berkas resmi, dan album galeri (ARSIP-GALERI). Daftar jenis dan akses mengikuti src/hak/arsip.js; server tetap hakimnya. */
import { t, angka } from "/i18n.js";
import { esc } from "/inti/umum.js";
import { PROV } from "/inti/prov_singkat.js";

export const JENIS = ["profil", "sk", "struktur", "logo", "templat", "adart", "surat", "notulen", "laporan", "materi", "data", "foto", "lainnya"];
export const AKSES = ["semua", "pengurus", "admin", "terbatas"];
export const PIL_AKSES = { semua: "jm-pil-ok", pengurus: "", admin: "jm-pil-warn", terbatas: "jm-pil-bad" };
export const MAKS_ARSIP = 20 * 1024 * 1024;

export const ukuranTeks = (b) => (b >= 1048576 ? angka(b / 1048576, { desimal: 1 }) + " MB" : angka(Math.max(1, Math.round(b / 1024))) + " KB");
export const namaProv = (k) => PROV[k]?.[0] || k || "";
export const opsiProv = () => Object.entries(PROV).map(([k, v]) => [k, v[0]]).sort((a, b) => a[1].localeCompare(b[1]));
export const opsiHtml = (daftar, nilai, kosong) => (kosong != null ? `<option value="">${esc(kosong)}</option>` : "") + daftar.map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(nilai ?? "") ? " selected" : ""}>${esc(l)}</option>`).join("");
export const opsiJenis = () => JENIS.map((k) => [k, t("ars.j." + k)]);
export const opsiAkses = () => AKSES.map((k) => [k, t("ars.a." + k)]);

/** Dialog modal sekali pakai: judul di dalam isi memakai id "arsDlgJ". Tutup lewat Esc, tombol batal (submit method=dialog), atau ketuk di luar. */
export function bukaDialog(html, kelas = "") {
  const d = document.createElement("dialog");
  d.className = "jm-dlg " + kelas;
  d.setAttribute("aria-labelledby", "arsDlgJ");
  d.setAttribute("closedby", "any");
  d.innerHTML = html;
  document.body.append(d);
  d.addEventListener("close", () => d.remove());
  // Peramban tanpa closedby: ketuk di luar kotak menutup dialog.
  if (!("closedBy" in HTMLDialogElement.prototype)) d.addEventListener("click", (e) => {
    if (e.target !== d) return;
    const r = d.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
  });
  d.showModal();
  return d;
}

// Kategori album foto (sama dengan CHECK kategori di 0091): [kunci, ikon].
export const KATEGORI_ALBUM = [["pelantikan", "orang"], ["seminar", "siaran"], ["pameran", "gedung"], ["rapat", "diskusi"], ["kunjungan", "lokasi"], ["publikasi", "berita"], ["lainnya", "gambar"]];
