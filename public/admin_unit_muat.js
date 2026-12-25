/* Muat banyak baris dari CSV untuk tab Unit di /admin (SURAT-ANGGOTA-UNIT.md §3): program kerja, naskah AD dan ART, catatan pasal, kewajiban.
   Hanya admin (server hakimnya). Berkas dibaca di peramban dan tidak diunggah; yang dikirim barisnya dan sidik berkasnya. Pratinjau dulu, baru simpan; muatan bisa dibatalkan. */
import { t, angka } from "/i18n.js";
import { api, esc, ikon, galatTeks, pesanHtml, hantuHtml } from "/inti/umum.js";
import { unggahHtml } from "/inti/unggah.js";
import { MUAT, barisMuat } from "/inti/unit_muat.js";
import { namaUnit, pilHtml, waktu, keadaanHtml } from "/unit_umum.js";

const heksa = async (buf) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", buf))].map((b) => b.toString(16).padStart(2, "0")).join("");
function unduhTeks(nama, isi) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\uFEFF" + isi], { type: "text/csv;charset=utf-8" })); a.download = nama;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/** Dialog muat data. tambahan(form) -> medan lain badan (versi untuk adart, versi_id untuk catatan); medanHtml = isian tambahan di atas zona unggah. */
export function bukaMuat(jenis, { selesai, tambahan = () => ({}), medanHtml = () => "" } = {}) {
  const d = document.createElement("dialog");
  d.className = "jm-dlg jm-dlg-lebar un-muat"; d.setAttribute("aria-labelledby", "unMuatJ");
  d.innerHTML = `<form class="jm-form"><h2 id="unMuatJ">${esc(t("umu.j." + jenis))}</h2>
    <p class="jm-bantu">${esc(t("umu.cara"))} <b>${esc(MUAT[jenis].kolom.join(", "))}</b>. ${esc(t("umu.k." + jenis))}</p>
    <div class="jm-aksi"><button type="button" class="jm-tbl jm-tbl-kecil" data-templat>${ikon("unduh", 14)}<span>${esc(t("umu.templat"))}</span></button></div>
    ${medanHtml()}${unggahHtml({ id: "unMuatBerkas", terima: ".csv,text/csv", maks: 1 << 20, bantu: t("umu.bantu"), ikon: "csv" })}
    <div class="un-muat-hasil" aria-live="polite"></div><div class="bo-status" aria-live="polite"></div>
    <div class="jm-aksi"><button type="submit" class="jm-tbl jm-tbl-utama" disabled>${ikon("centang", 16)}<span>${esc(t("umu.simpan"))}</span></button><button type="button" class="jm-tbl" data-tutup>${esc(t("jm.batal"))}</button></div></form>
    <section class="un-muat-riwayat"><h3>${esc(t("umu.riwayat"))}</h3><div data-riwayat>${hantuHtml(2)}</div></section>`;
  const form = d.querySelector("form"), hasil = d.querySelector(".un-muat-hasil"), st = d.querySelector(".bo-status"), kirim = form.querySelector("[type=submit]"), riw = d.querySelector("[data-riwayat]");
  let badan = null;
  const galatBarisHtml = (g) => `<li>${esc(t("umu.baris_galat", { n: angka(g.baris), medan: g.medan.join(", ") }))}</li>`;
  const ringkas = (r, asing) => `<div class="un-muat-angka"><span><b>${esc(angka(r.jumlah))}</b>${esc(t("umu.n.jumlah"))}</span><span><b>${esc(angka(r.baru))}</b>${esc(t("umu.n.baru"))}</span><span><b>${esc(angka(r.ganda.length))}</b>${esc(t("umu.n.ganda"))}</span><span><b>${esc(angka(r.galat.length))}</b>${esc(t("umu.n.galat"))}</span></div>
    ${asing.length ? pesanHtml("galat", t("umu.asing", { kolom: asing.join(", ") })) : ""}${r.galat.length ? `<ul class="un-muat-galat">${r.galat.slice(0, 20).map((g) => galatBarisHtml(g)).join("")}</ul>${r.galat.length > 20 ? `<p class="jm-bantu">${esc(t("umu.galat_lain", { n: angka(r.galat.length - 20) }))}</p>` : ""}` : ""}
    ${!r.galat.length && !r.baru ? pesanHtml("galat", t("umu.tak_baru")) : ""}`;
  async function pratinjau(f) {
    badan = null; kirim.disabled = true; st.innerHTML = "";
    if (!f) { hasil.innerHTML = ""; return; }
    hasil.innerHTML = hantuHtml(2);
    try {
      const buf = await f.arrayBuffer(), { baris, asing } = barisMuat(jenis, new TextDecoder().decode(buf), namaUnit);
      if (!baris.length || baris.length > 1000) { hasil.innerHTML = pesanHtml("galat", t(baris.length ? "umu.terlalu_banyak" : "umu.kosong_berkas")); return; }
      const isi = { nama_berkas: f.name.slice(0, 160), sha256: await heksa(buf), baris, ...tambahan(form) };
      const r = await api("/api/admin/muat/" + jenis, { metode: "POST", badan: { ...isi, pratinjau: true } });
      hasil.innerHTML = ringkas(r, asing);
      if (!r.galat.length && r.baru) { badan = isi; kirim.disabled = false; }
    } catch (e) { hasil.innerHTML = e.kode === "fitur_belum_aktif" ? keadaanHtml(e.kode) : pesanHtml("galat", galatTeks(e.kode || "jaringan")); }
  }
  async function riwayat() {
    try {
      const { baris } = await api("/api/admin/muat/" + jenis);
      riw.innerHTML = baris.length ? `<div class="jm-gulir"><table class="jm-tabel" data-urut="tidak"><thead><tr><th scope="col">${esc(t("umu.r.berkas"))}</th><th scope="col">${esc(t("umu.r.jumlah"))}</th><th scope="col">${esc(t("umu.r.waktu"))}</th><th scope="col">${esc(t("umu.r.status"))}</th><th scope="col"><span class="sr">${esc(t("umu.r.aksi"))}</span></th></tr></thead><tbody>${baris.map((b) =>
        `<tr><td data-label="${esc(t("umu.r.berkas"))}">${esc(b.nama_berkas)}</td><td data-label="${esc(t("umu.r.jumlah"))}">${esc(angka(b.jumlah))}</td><td data-label="${esc(t("umu.r.waktu"))}">${esc(waktu(b.dibuat))}${b.oleh_nama ? `<br><small>${esc(b.oleh_nama)}</small>` : ""}</td><td data-label="${esc(t("umu.r.status"))}">${pilHtml("umu.s.", b.status)}</td><td>${b.status === "aktif" ? `<button type="button" class="jm-tbl jm-tbl-kecil" data-batal="${Number(b.id)}">${ikon("silang", 14)}<span>${esc(t("umu.batalkan"))}</span></button>` : ""}</td></tr>`).join("")}</tbody></table></div>` : `<p class="jm-bantu">${esc(t("umu.riwayat_kosong"))}</p>`;
    } catch (e) { riw.innerHTML = keadaanHtml(e.kode || "umum"); }
  }
  d.addEventListener("unggah:ubah", (e) => pratinjau(e.detail));
  d.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-batal]");
    if (e.target.closest("[data-tutup]")) d.close();
    else if (e.target.closest("[data-templat]")) unduhTeks(`templat-${jenis}.csv`, MUAT[jenis].kolom.join(",") + "\r\n");
    else if (b && confirm(t("umu.batalkan_tanya"))) {
      b.disabled = true;
      try { const r = await api(`/api/admin/muat/${jenis}/${b.dataset.batal}/batal`, { metode: "POST", badan: {} }); st.innerHTML = pesanHtml("ok", t("umu.dibatalkan", { n: angka(r.dibatalkan), m: angka(r.dipertahankan) })); selesai?.(); }
      catch (x) { st.innerHTML = pesanHtml("galat", galatTeks(x.kode || "jaringan")); }
      riwayat();
    }
  });
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!badan) return;
    kirim.disabled = true; kirim.setAttribute("aria-busy", "true");
    try { const r = await api("/api/admin/muat/" + jenis, { metode: "POST", badan: { ...badan, ...tambahan(form), pratinjau: false } }); badan = null; hasil.innerHTML = ""; st.innerHTML = pesanHtml("ok", t("umu.tersimpan", { n: angka(r.baru) })); selesai?.(); riwayat(); }
    catch (x) { st.innerHTML = pesanHtml("galat", galatTeks(x.kode || "jaringan")); kirim.disabled = false; }
    kirim.removeAttribute("aria-busy");
  });
  d.addEventListener("close", () => d.remove());
  document.body.append(d); d.showModal(); riwayat();
  return d;
}
