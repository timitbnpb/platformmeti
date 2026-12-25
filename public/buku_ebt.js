/* /pustaka: rekomendasi buku EBT (P12). Data /data/buku_ebt.json, tiap butir bertaut ke halaman perpustakaan atau penerbit yang sudah diperiksa. */
import { t, tanggal, bahasaData } from "/i18n.js";
import { esc } from "/inti/umum.js";

export async function pasangBuku(el) {
  const r = await fetch("/data/buku_ebt.json", { credentials: "same-origin" });
  if (!r.ok) return;
  const d = await r.json();
  const gambar = () => {
    const kol = ["judul", "penulis", "tahun", "penerbit", "isbn", "tautan"].map((k) => t("pu.bk." + k));
    el.innerHTML = `<section class="jm-ex" aria-labelledby="puBkJ"><header class="jm-ex-hd"><div class="jm-ex-teks"><h2 class="jm-ex-j" id="puBkJ">${esc(t("pu.bk.judul_bagian", { n: d.buku.length }))}</h2><p class="jm-ex-sub">${esc(t("pu.bk.sub", { tanggal: tanggal(d.diperiksa) }))}</p></div></header>
<div class="jm-ex-bd"><div class="jm-gulir"><table class="jm-tabel"><thead><tr>${kol.map((k) => `<th>${esc(k)}</th>`).join("")}</tr></thead><tbody>${d.buku.map((b) => `<tr><td data-label="${esc(kol[0])}"><b lang="${esc(b.bahasa)}">${esc(b.judul)}</b><br><small>${esc(b.bidang[bahasaData()])}${b.lisensi ? ", " + esc(b.lisensi) : ""}</small></td><td data-label="${esc(kol[1])}">${esc(b.penulis)}</td><td data-label="${esc(kol[2])}">${esc(b.tahun)}</td><td data-label="${esc(kol[3])}">${esc(b.penerbit)}</td><td data-label="${esc(kol[4])}">${esc(b.isbn || t("pu.bk.kosong"))}</td><td data-label="${esc(kol[5])}"><a href="${esc(b.url)}" target="_blank" rel="noopener noreferrer">${esc(t(b.url.includes("openlibrary") ? "pu.bk.perpustakaan" : "pu.bk.laman_penerbit"))}</a></td></tr>`).join("")}</tbody></table></div></div></section>`;
  };
  gambar();
  document.addEventListener("jm:bahasa", gambar);
}
