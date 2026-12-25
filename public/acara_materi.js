/* Di /event/<slug>: tarif anggota dan umum, unggah bukti bayar, serta materi dan rekaman. Hak dan tagihan dihitung server. */
import { t } from "/i18n.js";
import { api, esc, ikon, nanti, galatTeks, pesanHtml, rupiah } from "/inti/umum.js";

const harga = (v) => (v === null || v === undefined ? t("acm.belum_diumumkan") : v === 0 ? t("acm.gratis") : rupiah(v));
const materiHtml = (m) => `<li><p><b>${esc(m.judul)}</b><br><small class="jm-bantu">${esc(t("acm.akses." + m.akses))}</small></p>${!m.boleh ? ""
  : m.jenis === "video" ? `<a class="jm-tbl jm-tbl-kecil" href="${esc(m.url)}" target="_blank" rel="noopener noreferrer">${ikon("video", 16)}<span>${esc(t("acm.tonton"))}</span></a>`
  : `<a class="jm-tbl jm-tbl-kecil" href="/api/acara/materi/${Number(m.id)}/berkas" download>${ikon("unduh", 16)}<span>${esc(t("acm.unduh"))}</span></a>`}</li>`;

function statusHtml(d) {
  const b = d.bayar;
  return !d.orang ? `<p class="jm-bantu">${esc(t("acm.daftar_dulu"))}</p>`
    : d.lunas ? `<p role="status">${esc(t("acm.lunas"))}</p>`
    : d.per === null ? `<p class="jm-bantu">${esc(t("acm.tarif_menyusul"))}</p>`
    : b?.status === "baru" ? `<p role="status">${esc(t("acm.menunggu"))}</p>`
    : `${b?.status === "tolak" ? pesanHtml("galat", t("acm.ditolak", { a: b.alasan || "-" })) : ""}<p><b>${esc(t("acm.tagihan", { n: rupiah(d.kurang) }))}</b></p><p class="jm-bantu">${esc(t("acm.bayar_cara"))}</p>
      <div class="jm-medan"><label for="acmBukti">${esc(t("acm.bukti"))}</label><input class="jm-isian" type="file" id="acmBukti" accept="application/pdf,image/jpeg,image/png,image/webp"></div>
      <button type="button" class="jm-tbl jm-tbl-utama" data-acm="bayar">${ikon("unggah", 16)}<span>${esc(t("acm.kirim"))}</span></button>`;
}
function bayarHtml(d) {
  if (!d.berbayar) return "";
  return `<div class="ev-blok"><h3>${esc(t("acm.biaya"))}</h3><dl class="bo-angka"><div><dt>${esc(t("acm.anggota"))}</dt><dd>${esc(harga(d.tarif.anggota))}</dd></div><div><dt>${esc(t("acm.umum"))}</dt><dd>${esc(harga(d.tarif.umum))}</dd></div></dl>
    <p class="jm-bantu">${esc(t(d.anggota ? "acm.berlaku_anggota" : "acm.berlaku_umum"))}</p>${statusHtml(d)}<div data-acm-pesan aria-live="polite"></div></div>`;
}

export async function pasangAcara(el, slug) {
  if (!el) return;
  let d;
  try { d = await api("/api/acara/" + encodeURIComponent(slug)); } catch { el.replaceChildren(); return; } // tamu atau fitur belum aktif
  el.innerHTML = bayarHtml(d) + (d.materi.length ? `<div class="ev-blok"><h3>${esc(t("acm.materi"))}</h3><ul class="bo-daftar">${d.materi.map((m) => materiHtml(m)).join("")}</ul></div>` : "");
  el.onclick = async (e) => {
    const b = e.target.closest("[data-acm=bayar]");
    if (!b) return;
    const f = el.querySelector("#acmBukti").files[0], pesan = el.querySelector("[data-acm-pesan]");
    if (!f) { pesan.innerHTML = pesanHtml("galat", t("acm.pilih_berkas")); return; }
    b.disabled = true;
    try {
      const r = await fetch(`/api/acara/${encodeURIComponent(slug)}/bayar`, { method: "POST", credentials: "same-origin", headers: { "x-pb": "1", "content-type": f.type || "application/octet-stream" }, body: f });
      if (!r.ok) throw Object.assign(new Error(), { kode: (await r.json().catch(() => ({}))).kode });
      nanti(() => pasangAcara(el, slug));
    } catch (err) { pesan.innerHTML = pesanHtml("galat", galatTeks(err.kode || "umum")); b.disabled = false; }
  };
}
