/* Hasil kosong (B41): ejaan terdekat, sinonim, tautan ke Tanya, dan "Catat kebutuhan data" lewat rute koreksi data yang sudah ada
   (entitas "dataset", kolom kebutuhan_data: masuk antrean kurator, tanpa tabel baru). */
import { t, bahasa } from "/i18n.js";
import { esc, ikon, api, galatTeks, pesanHtml } from "/inti/umum.js";
import { kata, satuan, saranEjaan } from "/inti/cari_rumus.js";

async function kirim(e) {
  e.preventDefault();
  const f = e.target, isi = f.querySelector("textarea").value.trim(), pesan = f.querySelector("[data-pesan]"), tbl = f.querySelector("[type=submit]"), q = f.dataset.q;
  if (!isi) { pesan.innerHTML = pesanHtml("galat", galatTeks("salah-masukan")); return; }
  tbl.disabled = true;
  try {
    await api("/api/koreksi", { metode: "POST", badan: { entitas: "dataset", entitas_id: "angka_kunci.json", kolom: "kebutuhan_data", nilai_tampil: q.slice(0, 500), nilai_usulan: isi, alasan: t("cari.butuh.alasan", { q }).slice(0, 1000) } });
    f.innerHTML = pesanHtml("ok", t("cari.butuh.terkirim"));
  } catch (err) {
    tbl.disabled = false;
    pesan.innerHTML = pesanHtml("galat", err.status === 429 ? t("kor.laju") : galatTeks(err.kode || "umum"));
  }
}

/** Elemen keadaan kosong. Tombol saran memakai [data-q] (ditangani pemanggil). */
export function kosongCari(indeks, q) {
  q = q.trim();
  const el = document.createElement("div");
  el.className = "jm-cari-kosong";
  const ejaan = saranEjaan(indeks, q);
  const lain = [...new Set(satuan(kata(q)).flatMap((u) => u.lain))].filter((x) => bahasa() === "zh" || !/\p{Script=Han}/u.test(x)).slice(0, 6);
  const chipHtml = (label, isi) => (isi.length ? `<div class="jm-cari-contoh jm-cari-saran"><span class="jm-cari-saran-l">${esc(label)}</span>${isi.map((x) => `<button type="button" data-q="${esc(x)}">${esc(x)}</button>`).join("")}</div>` : "");
  el.innerHTML = `<p class="jm-cari-info">${ikon("cari2", 28)}<span>${esc(t("cari.kosong", { q }))}</span></p>
    ${chipHtml(t("cari.maksud"), ejaan ? [ejaan] : [])}${chipHtml(t("cari.sinonim"), lain)}
    <div class="jm-cari-contoh jm-cari-lanjut"><a class="jm-tbl" href="/tanya?q=${encodeURIComponent(q)}">${ikon("bintang", 16)}<span>${esc(t("cari.tanya"))}</span></a><button type="button" class="jm-tbl" data-butuh aria-expanded="false">${ikon("ubah", 16)}<span>${esc(t("cari.butuh.tombol"))}</span></button></div>
    <form class="jm-cari-butuh" data-q="${esc(q)}" hidden><label>${esc(t("cari.butuh.label"))}<textarea class="jm-isian" rows="3" maxlength="1000" required></textarea></label><div data-pesan></div><button type="submit" class="jm-tbl jm-tbl-utama">${esc(t("kor.kirim"))}</button></form>`;
  const form = el.querySelector("form");
  el.querySelector("[data-butuh]").addEventListener("click", (e) => { form.hidden = !form.hidden; e.currentTarget.setAttribute("aria-expanded", String(!form.hidden)); if (!form.hidden) form.querySelector("textarea").focus(); });
  form.addEventListener("submit", kirim);
  return el;
}
