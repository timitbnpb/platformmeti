/* Tempel teks undangan lalu dapatkan usulan isian (POST /api/persuratan/urai). Server tidak menyimpan apa pun dan hasilnya hanya usulan:
   pemanggil membuka formulirnya sendiri dengan nilai usulan, pengguna memeriksa, baru menyimpan. Dipakai surat masuk dan perwakilan rapat. */
import { t, tanggal } from "/i18n.js";
import { esc } from "/inti/umum.js";
import { kirim, jendela, catatHtml, tanpaKosong, hariIni } from "/sekretariat_umum.js";

const KUNCI = ["perihal", "tanggal", "selesai", "jam", "zona", "tempat", "batas_jawab"];
const nilaiTeks = (k, v) => (["tanggal", "selesai", "batas_jawab"].includes(k) ? tanggal(v) : String(v));
/** Catatan di atas formulir: apa yang terbaca dari teks, apa yang tidak, dan tanggal lain yang perlu dipilih sendiri. */
export function usulanHtml(u) {
  const ada = KUNCI.filter((k) => u[k]), tiada = KUNCI.filter((k) => !u[k]);
  return `${catatHtml("pst.u.periksa")}<ul class="sek-usul">${ada.map((k) => `<li><b>${esc(t("pst.u.k." + k))}</b><span>${esc(nilaiTeks(k, u[k]))}</span></li>`).join("")}</ul>
    ${tiada.length ? `<p class="jm-bantu">${esc(t("pst.u.tiada", { medan: tiada.map((k) => t("pst.u.k." + k)).join(", ") }))}</p>` : ""}
    ${u.tanggal_lain?.length ? `<p class="jm-bantu">${esc(t("pst.u.tanggal_lain", { daftar: u.tanggal_lain.map((v) => tanggal(v)).join(", ") }))}</p>` : ""}`;
}
/** Buka dialog tempel; lanjut(usulan, teks) dipanggil sesudah dialog menutup. */
export function tempelUndangan(lanjut) {
  let hasil = null, asal = "";
  const d = jendela({ judul: "pst.u.judul", tombol: "pst.u.baca", ik: "cari", awalan: "pst.g.",
    medan: [{ nama: "teks", label: "pst.u.teks", jenis: "panjang", wajib: true, min: 10, maks: 20000, bantu: "pst.u.teks_bantu" }],
    isiHtml: () => `<p>${esc(t("pst.u.isi"))}</p>`,
    jalan: async (v) => { asal = v.teks; hasil = (await kirim("/api/persuratan/urai", "POST", { teks: v.teks })).usulan; } });
  d.addEventListener("close", () => { if (hasil) setTimeout(() => lanjut(hasil, asal), 0); });
}
/** Surat masuk dari teks undangan: usulan tampil di atas formulir, pengguna memeriksa lalu menyimpan. selesai(id) dipanggil sesudah tersimpan.
    Bila tanggal rapat terbaca, rapatnya bisa sekaligus dicatat di Perwakilan rapat (/sekretariat) dan tertaut ke surat ini. */
export const masukDariUndangan = (selesai) => tempelUndangan((u, teks) => jendela({ judul: "pst.u.masuk", awalan: "pst.g.", isiHtml: () => usulanHtml(u), medan: [
  { nama: "pengirim", label: "pst.u.pengirim", jenis: "teks", wajib: true, maks: 200, penuh: true },
  { nama: "perihal", label: "pst.u.k.perihal", jenis: "teks", wajib: true, maks: 300, nilai: u.perihal, penuh: true },
  { nama: "diterima", label: "pst.u.diterima", jenis: "tanggal", nilai: hariIni() },
  { nama: "batas_jawab", label: "pst.u.k.batas_jawab", jenis: "tanggal", nilai: u.batas_jawab },
  { nama: "perlu_jawab", label: "pst.u.perlu_jawab", jenis: "cek", nilai: !!u.batas_jawab },
  { nama: "ringkas", label: "pst.u.ringkas", jenis: "panjang", maks: 2000, nilai: teks.slice(0, 2000), bantu: "pst.u.ringkas_bantu" },
  ...(u.tanggal ? [{ nama: "wakil", label: "pst.u.wakil", jenis: "cek", nilai: true }] : [])],
  jalan: async ({ wakil, ...d }) => {
    const h = await kirim("/api/persuratan/masuk/baru", "PUT", tanpaKosong(d));
    // rapat gagal dicatat tidak membatalkan surat yang sudah tersimpan; orangnya bisa mencatatnya dari /sekretariat
    if (wakil) await kirim("/api/sekretariat/perwakilan", "POST", tanpaKosong({ judul: d.perihal, tanggal: u.tanggal, selesai: u.selesai, jam: u.jam, zona: u.zona, tempat: u.tempat, batas_jawab: d.batas_jawab, masuk_id: h.id })).catch(() => {});
    selesai(h.id);
  } }));
