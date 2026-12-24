/* /admin: tab Diskusi. Komentar yang dilaporkan atau disembunyikan; admin menyembunyikan (alasan wajib) atau menampilkan lagi. */
import { t, angka, tanggal } from "/i18n.js";
import { esc, api, nanti, hantuHtml, kosongHtml, galatHtml, galatTeks, ikon } from "/inti/umum.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";

const tglHtml = (u) => esc(tanggal(new Date(u * 1000).toISOString().slice(0, 10)));
const keadaan = (r) => (r.tersembunyi === 1 ? "ds.adm.tersembunyi" : r.tersembunyi === 2 ? "ds.adm.sementara" : "ds.adm.tampil");

export function panelDiskusi(el) {
  const S = { hal: 1 };
  el.innerHTML = `<header class="jm-adm-bhd"><div><h3>${esc(t("ds.adm.j"))}</h3><p class="jm-bantu">${esc(t("ds.adm.bantu"))}</p></div></header><div id="dsAdm"></div>`;
  const host = el.querySelector("#dsAdm");
  async function muat() {
    host.innerHTML = hantuHtml(4);
    let d;
    try { d = await api(`/api/admin/diskusi?hal=${S.hal}`); } catch (e) { host.innerHTML = galatHtml(e.kode || "umum"); return; }
    if (!d.baris.length && S.hal > 1) { S.hal = 1; return muat(); }
    host.innerHTML = d.baris.length ? `<div class="jm-gulir"><table class="jm-tabel" data-urut="tidak"><thead><tr><th scope="col">${esc(t("ds.adm.c.isi"))}</th><th scope="col">${esc(t("ds.adm.c.penulis"))}</th><th scope="col">${esc(t("ds.adm.c.laporan"))}</th><th scope="col">${esc(t("ds.adm.c.keadaan"))}</th><th scope="col">${esc(t("ds.adm.c.aksi"))}</th></tr></thead><tbody>${d.baris.map((r) => `<tr>
      <td data-l="${esc(t("ds.adm.c.isi"))}"><span>${esc(r.isi)}${r.dihapus ? `<small>${esc(t("ds.dihapus"))}</small>` : ""}<small><a href="/diskusi?jenis=${encodeURIComponent(r.jenis)}&amp;id=${encodeURIComponent(r.sasaran_id)}">${esc(t("ds.jenis." + r.jenis))}</a></small></span></td>
      <td data-l="${esc(t("ds.adm.c.penulis"))}"><span>${esc(r.nama)}<small>${tglHtml(r.dibuat)}</small></span></td>
      <td data-l="${esc(t("ds.adm.c.laporan"))}"><span>${angka(r.laporan)}<small>${esc(r.alasan_lapor || "")}</small></span></td>
      <td data-l="${esc(t("ds.adm.c.keadaan"))}"><span>${esc(t(keadaan(r)))}<small>${esc(r.alasan || "")}</small></span></td>
      <td data-l="${esc(t("ds.adm.c.aksi"))}"><span class="akr-aksi">${r.tersembunyi === 1 ? "" : `<button type="button" class="jm-tbl jm-tbl-kecil" data-id="${Number(r.id)}" data-sembunyi="1">${ikon("blokir", 14)}<span>${esc(t("ds.adm.sembunyikan"))}</span></button>`}<button type="button" class="jm-tbl jm-tbl-kecil jm-tbl-utama" data-id="${Number(r.id)}" data-sembunyi="0">${ikon("centang", 14)}<span>${esc(t("ds.adm.tampilkan"))}</span></button></span></td></tr>`).join("")}</tbody></table></div>${paginasiHtml({ hal: S.hal, total: d.total, per: d.per })}` : kosongHtml("ds.adm.kosong");
  }
  el.addEventListener("click", async (e) => {
    const h = e.target.closest(".jm-pag-b[data-hal]");
    if (h) { S.hal = +h.dataset.hal; sorotHalaman(h, S.hal); return void nanti(muat); }
    if (e.target.closest("[data-aksi=ulang]")) return void muat();
    const b = e.target.closest("[data-sembunyi]"); if (!b) return;
    const sembunyi = b.dataset.sembunyi === "1";
    let alasan;
    if (sembunyi) { alasan = prompt(t("ds.adm.alasan_tanya")); if (alasan == null) return; if (alasan.trim().length < 3) return alert(t("ds.adm.alasan_wajib")); }
    b.disabled = true;
    try { await api(`/api/admin/diskusi/${Number(b.dataset.id)}`, { metode: "POST", badan: sembunyi ? { sembunyi, alasan: alasan.trim() } : { sembunyi } }); await muat(); }
    catch (x) { b.disabled = false; alert(galatTeks(x.kode)); }
  });
  muat();
}
