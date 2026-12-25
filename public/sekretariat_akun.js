/* Tab Akun resmi di /sekretariat: daftar akun layanan milik METI, siapa pemegangnya, dan cara memulihkannya. Hanya admin dan super.
   Sandi, kode pemulihan, dan token tidak pernah disimpan: server menolaknya (kode rahasia_ditolak) dan layar menjelaskan isian mana yang perlu diubah.
   Baris tidak dihapus; akun yang tidak dipakai lagi ditandai tidak aktif. */
import { t } from "/i18n.js";
import { esc, nanti, hantuHtml } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { kirim, daftar, jendela, gagalHtml, tglHtml, pilHtml, tombolHtml, tanpaKosong, catatHtml, pesanHtml } from "/sekretariat_umum.js";

const DUA = ["belum", "aplikasi", "kunci", "sms", "surel"];
const kecilHtml = (teks) => (teks ? `<small>${esc(teks)}</small>` : "");
const amanUrl = (u) => (/^https:\/\//.test(u || "") ? u : "");

export function pasang(el) {
  let baris = [];
  const w = () => el.querySelector("[data-daftar]"), st = () => el.querySelector("[data-st]");
  const rangka = () => {
    el.innerHTML = exHtml({ ikon: "kunci", topik: t("sek.tab.akun"), judulHtml: esc(t("sek.a.judul")), subHtml: esc(t("sek.a.sub")), aksiHtml: tombolHtml("sek-aksi", "baru", "sek.a.baru", "tambah", "jm-tbl-utama"),
      isiHtml: `${catatHtml("sek.a.catat")}<div class="sek-status" data-st aria-live="polite"></div><div data-daftar>${hantuHtml(4)}</div>` });
  };
  const lukis = () => daftar(w(), { baris, kosong: "sek.a.kosong", satuan: "sek.u.akun", kolom: [
    { j: t("sek.k.layanan"), h: (r) => `${amanUrl(r.url) ? `<a href="${esc(amanUrl(r.url))}" target="_blank" rel="noopener noreferrer">${esc(r.layanan)}</a>` : esc(r.layanan)}${kecilHtml(r.pengenal)}` },
    { j: t("sek.k.pemegang"), h: (r) => `${esc(r.pemegang)}${kecilHtml(r.cadangan ? t("sek.a.cadangan", { nama: r.cadangan }) : "")}` },
    { j: t("sek.k.dua_langkah"), h: (r) => pilHtml(r.dua_langkah === "belum" ? "jm-pil-bad" : "jm-pil-ok", t("sek.a.d." + (DUA.includes(r.dua_langkah) ? r.dua_langkah : "belum"))) },
    { j: t("sek.k.pemulihan"), h: (r) => (r.pemulihan ? `<span class="sek-kecil">${esc(r.pemulihan)}</span>` : `<span class="jm-bantu">${esc(t("sek.a.tanpa_pemulihan"))}</span>`) },
    { j: t("sek.k.diperiksa"), h: (r) => tglHtml(r.diperiksa) },
    { j: t("sek.k.status"), h: (r) => pilHtml(r.aktif ? "jm-pil-ok" : "jm-pil-mati", t(r.aktif ? "sek.a.aktif" : "sek.a.tidak_aktif")) },
    { j: t("sek.k.aksi"), h: (r) => tombolHtml("sek-ubah", r.id, "sek.ubah", "ubah", "jm-tbl-kecil") }] });
  async function muat() {
    try { baris = (await kirim("/api/sekretariat/akun-resmi")).baris || []; } catch (e) { if (w()) w().innerHTML = gagalHtml(e); return; }
    if (el.isConnected && w()) lukis();
  }
  const formulir = (r) => jendela({ judul: r ? "sek.a.ubah" : "sek.a.baru", awalan: "sek.a.g.", isiHtml: () => catatHtml("sek.a.catat_form"), medan: [
    { nama: "layanan", label: "sek.k.layanan", jenis: "teks", wajib: true, min: 2, maks: 80, nilai: r?.layanan, bantu: "sek.a.layanan_bantu" },
    { nama: "pengenal", label: "sek.k.pengenal", jenis: "teks", wajib: true, min: 2, maks: 160, nilai: r?.pengenal, bantu: "sek.a.pengenal_bantu" },
    { nama: "url", label: "sek.k.url", jenis: "tautan", maks: 300, nilai: r?.url, penuh: true },
    { nama: "pemegang", label: "sek.k.pemegang", jenis: "teks", wajib: true, min: 2, maks: 160, nilai: r?.pemegang },
    { nama: "cadangan", label: "sek.k.cadangan", jenis: "teks", maks: 160, nilai: r?.cadangan },
    { nama: "dua_langkah", label: "sek.k.dua_langkah", jenis: "pilih", wajib: true, nilai: r?.dua_langkah || "belum", opsi: DUA.map((d) => [d, t("sek.a.d." + d)]) },
    { nama: "diperiksa", label: "sek.k.diperiksa", jenis: "tanggal", nilai: r?.diperiksa, bantu: "sek.a.diperiksa_bantu" },
    { nama: "pemulihan", label: "sek.k.pemulihan", jenis: "panjang", maks: 2000, nilai: r?.pemulihan, bantu: "sek.a.pemulihan_bantu" },
    { nama: "catatan", label: "sek.k.catatan", jenis: "panjang", maks: 500, nilai: r?.catatan },
    { nama: "aktif", label: "sek.a.aktif_cek", jenis: "cek", nilai: r ? !!r.aktif : true }],
    jalan: async (d) => {
      if (r) await kirim("/api/sekretariat/akun-resmi/" + r.id, "PATCH", d); else await kirim("/api/sekretariat/akun-resmi", "POST", tanpaKosong(d));
      st().innerHTML = pesanHtml("ok", t("sek.tersimpan"));
      await muat();
    } });
  el.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.sekAksi === "baru") formulir(null);
    else if (b.dataset.sekUbah) formulir(baris.find((r) => String(r.id) === b.dataset.sekUbah));
    else if (b.dataset.aksi === "ulang") { w().innerHTML = hantuHtml(4); muat(); }
  });
  document.addEventListener("jm:bahasa", () => { if (el.isConnected) nanti(() => { rangka(); lukis(); }); });
  rangka();
  return muat();
}
