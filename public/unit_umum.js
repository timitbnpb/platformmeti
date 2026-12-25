/* Pembantu bersama layar unit organisasi (SURAT-ANGGOTA-UNIT.md §4): nama unit, pil status, tombol kecil, dan unggah badan mentah.
   Dipakai /bidang, /program-kerja, /ad-art, dan tab Unit di /admin. Hak ditegakkan server; layar hanya tidak menampilkan yang bukan haknya. */
import { t, tanggal } from "/i18n.js";
import { esc, ikon, galatTeks } from "/inti/umum.js";
import { UNIT } from "/inti/unit.js";
import { keadaan } from "/admin_umum.js";

export const namaUnit = (kode) => { const u = UNIT.find((x) => x.kode === kode); return u ? t(u.kunci) : kode || ""; };
export const opsiUnit = (kode = UNIT.map((u) => u.kode)) => UNIT.filter((u) => kode.includes(u.kode)).map((u) => [u.kode, t(u.kunci)]);
const PIL = { terbit: "jm-pil-ok", berlaku: "jm-pil-ok", selesai: "jm-pil-ok", berjalan: "jm-pil-ok", aktif: "jm-pil-ok", disahkan: "", lama: "", draf: "jm-pil-warn", usulan: "jm-pil-warn", tertunda: "jm-pil-warn", terbuka: "jm-pil-warn", batal: "jm-pil-bad", dibatalkan: "jm-pil-bad" };
export const pilHtml = (awalan, s) => `<span class="jm-pil ${PIL[s] || ""}">${esc(t(awalan + s))}</span>`;
export const tgl = (s) => (s ? tanggal(s) : "-");
export const rentang = (a, b) => (a && b && b !== a ? `${tanggal(a)} - ${tanggal(b)}` : a || b ? tanggal(a || b) : "-");
export const waktu = (detik) => tanggal(new Date(detik * 1000).toISOString().slice(0, 10));
export const paragrafHtml = (s) => String(s || "").split(/\n+/).filter((x) => x.trim()).map((x) => `<p>${esc(x)}</p>`).join("");
export const keadaanHtml = keadaan;
/** Tombol kecil berikon dengan satu atribut data-<nama>. */
export const tombolHtml = (nama, nilai, ik, kunci, kelas = "jm-tbl-kecil") => `<button type="button" class="jm-tbl ${esc(kelas)}" data-${esc(nama)}="${esc(nilai)}">${ikon(ik, 14)}<span>${esc(t(kunci))}</span></button>`;

/** Kirim berkas apa adanya (badan mentah). Melempar { teks } supaya kirimBorang menampilkannya. */
export async function kirimMentah(url, berkas) {
  const r = await fetch(url, { method: "POST", credentials: "same-origin", headers: { "x-pb": "1", "content-type": berkas.type || "application/octet-stream" }, body: berkas }).catch(() => null);
  if (!r?.ok) throw { teks: galatTeks(r?.status === 415 || r?.status === 422 ? "salah-masukan" : r?.status === 413 ? "terlalu-besar" : r?.status === 503 ? "fitur_belum_aktif" : "jaringan") };
}
