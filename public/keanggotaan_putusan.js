/* Keputusan keanggotaan di /kta (SURAT-ANGGOTA-UNIT.md §7): keputusan nonaktif atau berhenti atas keanggotaan akun ini, keberatan
   selama tenggatnya belum lewat, dan permintaan berhenti menjadi anggota. Keputusan tidak pernah dihapus; server yang menegakkan tenggat. */
import { t, tanggal, tanggalDariUnix } from "/i18n.js";
import { api, esc, ikon, nanti, galatHtml, pesanHtml } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { jendelaBorang } from "/inti/borang.js";

export const PIL_PUTUSAN = { diberitahukan: "jm-pil-warn", keberatan: "", ditetapkan: "jm-pil-bad", dibatalkan: "jm-pil-mati" };
export const hariIni = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); // tanggal WIB, sama dengan server
const waktu = (w) => tanggal(tanggalDariUnix(Number(w)), { gaya: "panjang" });
const terbuka = (r) => ["diberitahukan", "keberatan"].includes(r.status);
const bisaKeberatan = (r) => r.asal === "admin" && r.status === "diberitahukan" && r.batas_keberatan >= hariIni();
const barisHtml = (r) => `<li><div class="kg-bar"><span class="kg-sel"><b>${esc(t(r.asal === "anggota" ? "kpt.j.minta" : "kpt.j." + r.jenis))}</b><small>${esc(t("kpt.pada", { tanggal: waktu(r.dibuat) }))}</small></span><span class="jm-pil ${PIL_PUTUSAN[r.status] ?? ""}">${esc(t((r.asal === "anggota" && r.status === "diberitahukan" ? "kpt.s.diproses" : "kpt.s." + r.status)))}</span></div>
  <dl class="kg-dl"><div><dt>${esc(t("kpt.alasan"))}</dt><dd>${esc(r.alasan)}</dd></div>${r.asal === "admin" && r.batas_keberatan ? `<div><dt>${esc(t("kpt.batas"))}</dt><dd>${esc(tanggal(r.batas_keberatan, { gaya: "panjang" }))}</dd></div>` : ""}
  ${r.keberatan ? `<div><dt>${esc(t("kpt.keberatan_anda", { tanggal: waktu(r.keberatan_pada) }))}</dt><dd>${esc(r.keberatan)}</dd></div>` : ""}${r.putusan ? `<div><dt>${esc(t("kpt.putusan", { tanggal: waktu(r.diputus_pada) }))}</dt><dd>${esc(r.putusan)}</dd></div>` : ""}</dl>
  ${bisaKeberatan(r) ? `<p class="jm-bantu">${esc(t("kpt.keberatan_d"))}</p><div class="jm-aksi"><button type="button" class="jm-tbl jm-tbl-kecil jm-tbl-utama" data-keberatan="${Number(r.id)}">${ikon("kutip", 16)}<span>${esc(t("kpt.keberatan"))}</span></button></div>` : ""}</li>`;

/** Bagian keputusan di halaman keanggotaan. Tidak tampil sama sekali bila fiturnya belum aktif di server. */
export function pasangPutusan(el) {
  if (!el) return;
  let baris = [], anggota = true, kabar = "";
  const kartuHtml = (isiHtml) => exHtml({ id: "keputusan", ikon: "palu", topik: t("kgu.ey"), judulHtml: esc(t("kpt.j")), subHtml: esc(t("kpt.d")), isiHtml });
  function gambar() {
    if (!anggota && !baris.length) { el.innerHTML = ""; return; } // akun tanpa keanggotaan: tidak ada yang bisa diputus atau dihentikan
    const minta = baris.some((r) => terbuka(r) && r.jenis === "berhenti");
    el.innerHTML = kartuHtml(`<div class="bo-susun" aria-live="polite">${kabar ? pesanHtml("ok", kabar) : ""}${baris.length ? `<ul class="kg-tautan">${baris.map((r) => barisHtml(r)).join("")}</ul>` : `<p class="jm-bantu">${esc(t("kpt.kosong"))}</p>`}
      ${minta || !anggota ? "" : `<div class="jm-aksi"><button type="button" class="jm-tbl jm-tbl-kecil" data-berhenti>${ikon("keluar", 16)}<span>${esc(t("kpt.berhenti"))}</span></button></div>`}</div>`);
  }
  async function muat() {
    try { ({ baris, anggota } = await api("/api/keanggotaan/keputusan-saya")); } catch (e) { el.innerHTML = e.kode === "fitur_belum_aktif" ? "" : kartuHtml(galatHtml(e.kode || "umum")); return; }
    nanti(gambar);
  }
  const kirim = (jalur, badan, pesan, galat) => async () => {
    try { await api(jalur, { metode: "POST", badan }); } catch (x) { throw galat[x.status] ? { teks: t(galat[x.status]) } : x; }
    kabar = t(pesan); await muat();
  };
  el.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.aksi === "ulang") muat();
    else if (b.dataset.keberatan) {
      const r = baris.find((x) => x.id === Number(b.dataset.keberatan));
      jendelaBorang({ judul: t("kpt.keberatan_j"), tombol: t("kpt.keberatan_kirim"), isiHtml: () => `<p>${esc(t("kpt.keberatan_isi", { tanggal: tanggal(r.batas_keberatan, { gaya: "panjang" }) }))}</p>`,
        medan: [{ nama: "keberatan", label: "kpt.keberatan_f", jenis: "panjang", wajib: true, min: 10, maks: 2000, bantu: "kpt.keberatan_b" }],
        kirim: (d) => kirim(`/api/keanggotaan/keputusan/${Number(r.id)}/keberatan`, d, "kpt.keberatan_ok", { 409: "kpt.keberatan_lewat" })() });
    } else if ("berhenti" in b.dataset) {
      const d = jendelaBorang({ judul: t("kpt.berhenti_j"), tombol: t("kpt.berhenti_ya"), ikonTombol: "keluar", isiHtml: () => pesanHtml("galat", t("kpt.berhenti_awas")) + `<p>${esc(t("kpt.berhenti_isi"))}</p>`,
        medan: [{ nama: "alasan", label: "kpt.berhenti_f", jenis: "panjang", wajib: true, min: 10, maks: 1000, bantu: "kpt.berhenti_b" }],
        kirim: (v) => kirim("/api/keanggotaan/berhenti", v, "kpt.berhenti_ok", { 404: "kpt.bukan_anggota", 409: "kpt.berhenti_sudah" })() });
      d.querySelector("[data-tutup]").focus(); // tindakan berat: fokus awal di Batal
    }
  });
  document.addEventListener("jm:bahasa", () => { if (el.firstElementChild) gambar(); });
  muat();
}
