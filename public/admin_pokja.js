/* /admin tab Pokja (0070): buat dan ubah kelompok kerja, lihat keaktifan 90 hari. Anggota diatur di ruang pokja. */
import { t, angka } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml } from "/inti/umum.js";
import { kepalaTab, keadaan } from "/admin_umum.js";
import { pasangTabel } from "/admin_tabel.js";
import { jendelaBorang } from "/inti/borang.js";

const BIDANG = ["surya", "bayu", "hidro", "panas-bumi", "bioenergi", "biomassa-sampah", "penyimpanan", "hidrogen", "nuklir", "kebijakan", "jaringan", "pembiayaan", "umum"];
export function panelPokja(panel) {
  let baris = [];
  panel.innerHTML = `${kepalaTab("sambung", "pokja.adm.ey", "pokja.adm.j", "pokja.adm.d")}<div class="bo-aksi"><button type="button" class="jm-tbl jm-tbl-utama" data-baru>${ikon("tambah", 16)}<span>${esc(t("pokja.adm.baru"))}</span></button></div><div class="pokja-tabel">${hantuHtml(4)}</div>`;
  let el = panel.querySelector(".pokja-tabel");
  const kolom = () => [
    { k: "nama", judul: t("pokja.f.nama"), tampil: (r) => `<a href="/ruang-kerja?id=${Number(r.id)}#pokja">${esc(r.nama)}</a>` },
    { k: "bidang", judul: t("pokja.f.bidang"), nilai: (r) => t("pokja.bd." + r.bidang), tampil: (r) => esc(t("pokja.bd." + r.bidang)) },
    ...[["anggota", "pokja.anggota"], ["minta", "pokja.adm.minta"], ["rapat90", "pokja.adm.rapat90"], ["dok90", "pokja.adm.dok90"]].map(([k, j]) => ({ k, judul: t(j), num: true, tampil: (r) => esc(angka(r[k])) })),
    { k: "aktif", judul: t("pokja.adm.status"), tampil: (r) => esc(t(r.aktif ? "pokja.adm.aktif" : "pokja.adm.tutup")) },
    { k: "id", judul: t("pokja.adm.aksi"), urut: false, tampil: (r) => `<button type="button" class="jm-tbl jm-tbl-kecil" data-ubah="${Number(r.id)}">${ikon("ubah", 16)}<span>${esc(t("pokja.adm.ubah"))}</span></button>` },
  ];
  const muat = async () => {
    try {
      baris = (await api("/api/admin/pokja")).baris;
      nanti(() => { const baru = el.cloneNode(false); el.replaceWith(baru); el = baru; pasangTabel(el, { kolom: kolom(), baris, kosong: "pokja.kosong" }); });
    } catch (e) { el.innerHTML = keadaan(e.kode, true); }
  };
  panel.onclick = (e) => {
    const u = e.target.closest("[data-ubah]"), x = u && baris.find((y) => y.id === Number(u.dataset.ubah));
    if (!x && !e.target.closest("[data-baru]")) return;
    jendelaBorang({ judul: x ? x.nama : t("pokja.adm.baru"), tombol: t("pokja.simpan"), kirim: (d) => api("/api/admin/pokja" + (x ? "/" + Number(x.id) : ""), { metode: "POST", badan: d }).then(muat), medan: [
      { nama: "nama", label: "pokja.f.nama", jenis: "teks", wajib: true, min: 3, maks: 120, nilai: x?.nama }, { nama: "bidang", label: "pokja.f.bidang", jenis: "pilih", wajib: true, nilai: x?.bidang, opsi: BIDANG.map((k) => [k, t("pokja.bd." + k)]) },
      { nama: "uraian", label: "pokja.f.uraian", jenis: "panjang", wajib: true, min: 5, maks: 1500, nilai: x?.uraian }, { nama: "aktif", label: "pokja.f.aktif", jenis: "cek", nilai: x ? x.aktif : true }] });
  };
  muat();
}
