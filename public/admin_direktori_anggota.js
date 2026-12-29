/* /admin: periksa sertifikat kompetensi yang diajukan anggota. */
import { t, tanggal } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml, galatTeks, pesanHtml } from "/inti/umum.js";
import { kepalaTab, keadaan } from "/admin_umum.js";
import { pasangTabel } from "/admin_tabel.js";

const tbl = (id, status, ik) => `<button type="button" class="jm-tbl jm-tbl-kecil" data-dang="${esc(status)}" data-id="${Number(id)}">${ikon(ik, 16)}<span>${esc(t("dang.a." + status))}</span></button>`;

export function panelDirektoriAnggota(panel) {
  panel.innerHTML = `${kepalaTab("direktori", "dang.a.ey", "dang.a.j", "dang.a.d")}<div id="dangStatus" aria-live="polite"></div><div id="dangTabel">${hantuHtml(4)}</div>`;
  const muat = async () => {
    const lama = panel.querySelector("#dangTabel"), el = lama.cloneNode(false); // wadah baru: pasangTabel memasang pendengarnya sendiri
    lama.replaceWith(el);
    let baris;
    try { baris = (await api("/api/admin/direktori-anggota/sertifikat")).baris; } catch (e) { el.innerHTML = keadaan(e.kode, true); return; }
    nanti(() => pasangTabel(el, { baris, per: 15, kosong: "dang.a.kosong", kolom: [
      { k: "pemilik", judul: t("dang.a.pemilik") }, { k: "nama", judul: t("dang.s.nama") }, { k: "penerbit", judul: t("dang.s.penerbit") }, { k: "nomor", judul: t("dang.s.nomor") },
      { k: "berlaku_sampai", judul: t("dang.s.sampai"), tampil: (r) => (r.berlaku_sampai ? esc(tanggal(r.berlaku_sampai)) : "-") },
      { k: "id", judul: t("dang.a.aksi"), urut: false, tampil: (r) => tbl(r.id, "diperiksa", "centang") + " " + tbl(r.id, "ditolak", "silang") },
    ] }));
  };
  panel.onclick = async (e) => {
    const b = e.target.closest("[data-dang]");
    if (!b) return;
    b.disabled = true;
    try { await api("/api/admin/direktori-anggota/sertifikat/" + Number(b.dataset.id), { metode: "POST", badan: { status: b.dataset.dang } }); await muat(); }
    catch (x) { panel.querySelector("#dangStatus").innerHTML = pesanHtml("galat", galatTeks(x.kode || "umum")); b.disabled = false; }
  };
  muat();
}
