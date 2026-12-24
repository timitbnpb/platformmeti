/* /admin tab Apa yang baru (G45-1505; ALUR gelombang 4 §14): admin dan super menulis catatan rilis (Indonesia wajib, Inggris opsional berpasangan),
   menyimpan draf atau menerbitkan, mengubah, dan menghapus. Server (src/rilis.js) menolak surel, telepon, dan tautan ke luar situs; layar hanya memeriksa lebih dulu.
   Isi catatan tampil sebagai teks (esc). INP: tombol dimatikan seketika; tabel digambar ulang lewat nanti(). */
import { t, tanggal, tanggalDariUnix } from "/i18n.js";
import { api, esc, ikon, nanti, galatTeks, hantuHtml, pesanHtml } from "/inti/umum.js";
import { kepalaTab, ubinKepala, keadaan } from "/admin_umum.js";
import { pasangTabel } from "/admin_tabel.js";

const JENIS = ["fitur", "data", "dokumen"];
const RE_TAUTAN = /^\/[a-z0-9/_#?=&.-]{1,198}$/; // sama dengan server: jalur dalam situs saja
if (!document.querySelector('link[href="/baru.css"]')) document.head.insertAdjacentHTML("beforeend", '<link rel="stylesheet" href="/baru.css">');

export function panelRilis(panel) {
  const S = { baris: [], pilih: null, hapus: null };
  panel.innerHTML = `${kepalaTab("bintang", "ari.ey", "ari.j", "ari.d")}<div class="ari-bar"><button type="button" class="jm-tbl jm-tbl-utama" data-ari="baru">${ikon("tambah", 16)}<span>${esc(t("ari.tulis"))}</span></button></div>
    <div id="ariPesan" aria-live="polite"></div><div id="ariDaftar" aria-live="polite"></div><dialog class="jm-dlg ari-dlg" id="ariDlg" aria-labelledby="ariDlgJ"></dialog>`;
  const $ = (i) => panel.querySelector("#" + i), dlg = $("ariDlg");
  const kabari = (jenis, teks) => { $("ariPesan").innerHTML = teks ? pesanHtml(jenis, teks) : ""; };
  const tgl = (u) => (u ? `<span class="jm-nowrap">${esc(tanggal(tanggalDariUnix(u)))}</span>` : "-");

  async function muat() {
    $("ariDaftar").innerHTML = hantuHtml(4);
    try { S.baris = (await api("/api/admin/rilis")).baris || []; } catch (e) { $("ariDaftar").innerHTML = keadaan(e.kode || "umum"); return; }
    nanti(gambar);
  }
  function gambar() {
    ubinKepala(panel, [{ ikon: "centang", nilai: S.baris.filter((r) => r.status === "terbit").length, label: t("ari.u.terbit") }, { ikon: "ubah", nilai: S.baris.filter((r) => r.status === "draf").length, label: t("ari.u.draf") }]);
    const wadah = document.createElement("div"); $("ariDaftar").replaceChildren(wadah);
    pasangTabel(wadah, { baris: S.baris, per: 10, kosong: "ari.kosong", satuan: "br2.u", kolom: [
      { k: "judul", judul: t("ari.k.catatan"), tampil: (r) => `<strong>${esc(r.judul)}</strong><small class="ari-isi">${esc(r.isi)}</small>${r.tautan ? `<small>${esc(r.tautan)}</small>` : ""}` },
      { k: "jenis", judul: t("ari.k.jenis"), nilai: (r) => t("br2.j." + r.jenis), tampil: (r) => `<span class="jm-pil">${esc(t("br2.j." + r.jenis))}</span>` },
      { k: "en", judul: t("ari.k.en"), nilai: (r) => (r.judul_en ? 1 : 0), tampil: (r) => esc(t(r.judul_en ? "ari.en_ada" : "ari.en_tiada")) },
      { k: "status", judul: t("ari.k.status"), tampil: (r) => `<span class="jm-pil ${r.status === "terbit" ? "jm-pil-ok" : "jm-pil-warn"}">${esc(t("ari.s." + r.status))}</span>` },
      { k: "terbit_pada", judul: t("ari.k.terbit"), nilai: (r) => r.terbit_pada || 0, tampil: (r) => tgl(r.terbit_pada) },
      { k: "aksi", judul: t("ari.k.aksi"), urut: false, tampil: (r) => `<div class="jm-sel-aksi"><button type="button" class="jm-tbl jm-tbl-kecil" data-ari="ubah" data-id="${esc(r.id)}">${ikon("ubah", 16)}<span>${esc(t("ari.ubah"))}</span></button><button type="button" class="jm-tbl jm-tbl-kecil jm-tbl-bahaya" data-ari="hapus" data-id="${esc(r.id)}">${ikon("silang", 16)}<span>${esc(t("ari.hapus"))}</span></button></div>` }] });
  }

  const medanHtml = (id, kunci, isiFn, bantu = "") => `<div class="jm-medan"><label for="${esc(id)}">${esc(t(kunci))}</label>${isiFn()}${bantu ? `<small class="jm-bantu" id="${esc(id)}B">${esc(t(bantu))}</small>` : ""}</div>`;
  function bukaForm(r) {
    S.pilih = r || null; S.hapus = null;
    dlg.innerHTML = `<form class="jm-form" id="ariForm" novalidate><h2 id="ariDlgJ">${esc(t(r ? "ari.form_ubah" : "ari.form_baru"))}</h2>
      ${medanHtml("ariJenis", "ari.f.jenis", () => `<select class="jm-pilih" id="ariJenis" data-ikon="jenis">${JENIS.map((j) => `<option value="${esc(j)}"${r?.jenis === j ? " selected" : ""}>${esc(t("br2.j." + j))}</option>`).join("")}</select>`)}
      <div class="ari-dua">${medanHtml("ariJudul", "ari.f.judul", () => `<input class="jm-isian" id="ariJudul" maxlength="120" required autofocus>`)}${medanHtml("ariJudulEn", "ari.f.judul_en", () => `<input class="jm-isian" id="ariJudulEn" maxlength="120" lang="en">`)}</div>
      <div class="ari-dua">${medanHtml("ariIsi", "ari.f.isi", () => `<textarea class="jm-isian" id="ariIsi" rows="4" maxlength="600" required aria-describedby="ariIsiB"></textarea>`, "ari.f.isi_b")}${medanHtml("ariIsiEn", "ari.f.isi_en", () => `<textarea class="jm-isian" id="ariIsiEn" rows="4" maxlength="600" lang="en" aria-describedby="ariIsiEnB"></textarea>`, "ari.f.en_b")}</div>
      ${medanHtml("ariTautan", "ari.f.tautan", () => `<input class="jm-isian" id="ariTautan" maxlength="199" inputmode="url" autocapitalize="none" spellcheck="false" placeholder="/data?tab=lembar" aria-describedby="ariTautanB">`, "ari.f.tautan_b")}
      <label class="ari-cek"><input type="checkbox" id="ariTerbit"${r?.status === "terbit" ? " checked" : ""}><span>${esc(t("ari.f.terbit"))}</span></label>
      <div id="ariDlgPesan" aria-live="polite"></div>
      <div class="jm-aksi"><button type="submit" class="jm-tbl jm-tbl-utama">${ikon("centang", 16)}<span>${esc(t("jm.simpan"))}</span></button><button type="button" class="jm-tbl" data-aksi="tutup">${esc(t("jm.batal"))}</button></div></form>`;
    for (const [id, v] of [["ariJudul", r?.judul], ["ariJudulEn", r?.judul_en], ["ariIsi", r?.isi], ["ariIsiEn", r?.isi_en], ["ariTautan", r?.tautan]]) dlg.querySelector("#" + id).value = v ?? "";
    dlg.showModal();
  }
  function bukaHapus(r) {
    S.hapus = r; S.pilih = null;
    dlg.innerHTML = `<form class="jm-form" id="ariHapusForm"><h2 id="ariDlgJ">${esc(t("ari.hapus_j"))}</h2><p>${esc(t("ari.hapus_d", { judul: r.judul }))}</p><div id="ariDlgPesan" aria-live="polite"></div>
      <div class="jm-aksi"><button type="button" class="jm-tbl" data-aksi="tutup" autofocus>${esc(t("jm.batal"))}</button><button type="submit" class="jm-tbl jm-tbl-bahaya">${ikon("silang", 16)}<span>${esc(t("ari.hapus"))}</span></button></div></form>`;
    dlg.showModal();
  }

  panel.addEventListener("click", (e) => {
    if (e.target.closest("[data-aksi=tutup]")) return dlg.close();
    if (e.target.closest("[data-aksi=ulang]")) return muat();
    const b = e.target.closest("[data-ari]"); if (!b) return;
    const r = S.baris.find((x) => String(x.id) === b.dataset.id);
    if (b.dataset.ari === "baru") bukaForm(null); else if (r && b.dataset.ari === "ubah") bukaForm(r); else if (r) bukaHapus(r);
  });
  dlg.addEventListener("submit", async (e) => {
    e.preventDefault();
    const v = (id) => dlg.querySelector("#" + id).value.trim(), pesan = dlg.querySelector("#ariDlgPesan"), kirim = e.target.querySelector("button[type=submit]");
    const tolak = (kunci, id) => { pesan.innerHTML = pesanHtml("galat", t(kunci)); dlg.querySelector("#" + id)?.focus(); };
    if (S.hapus) {
      kirim.disabled = true;
      try { await api("/api/admin/rilis?id=" + encodeURIComponent(S.hapus.id), { metode: "DELETE" }); dlg.close(); await muat(); nanti(() => kabari("ok", t("ari.ok.hapus"))); }
      catch (er) { kirim.disabled = false; pesan.innerHTML = pesanHtml("galat", galatTeks(er.kode || "umum")); }
      return;
    }
    const badan = { jenis: v("ariJenis"), judul: v("ariJudul"), isi: v("ariIsi"), tautan: v("ariTautan") || null, judul_en: v("ariJudulEn") || null, isi_en: v("ariIsiEn") || null, terbit: dlg.querySelector("#ariTerbit").checked };
    if (badan.judul.length < 3) return tolak("ari.g.judul", "ariJudul");
    if (!badan.isi) return tolak("ari.g.isi", "ariIsi");
    if (!badan.judul_en !== !badan.isi_en || (badan.judul_en && badan.judul_en.length < 3)) return tolak("ari.g.en", badan.judul_en ? "ariIsiEn" : "ariJudulEn");
    if (badan.tautan && (!RE_TAUTAN.test(badan.tautan) || badan.tautan.startsWith("//"))) return tolak("ari.g.tautan", "ariTautan");
    kirim.disabled = true;
    try {
      await api("/api/admin/rilis", S.pilih ? { metode: "PATCH", badan: { id: S.pilih.id, ...badan } } : { metode: "POST", badan });
      dlg.close(); await muat(); nanti(() => kabari("ok", t(badan.terbit ? "ari.ok.terbit" : "ari.ok.draf")));
    } catch (er) { kirim.disabled = false; pesan.innerHTML = pesanHtml("galat", er.status === 422 ? t("ari.g.isian") : galatTeks(er.kode || "umum")); }
  });
  muat();
}
