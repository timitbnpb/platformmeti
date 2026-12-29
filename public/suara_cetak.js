/* Berita acara hasil pemungutan suara untuk dicetak (REKOMENDASI-150 nomor 59). Hanya angka agregat yang sudah dikirim server:
   tidak ada data kertas suara atau pemilih per orang. Nama penyusun dan pengesah dikosongkan untuk diisi tangan. */
import { t, angka, tanggal, tanggalDariUnix, jam } from "/i18n.js";
import { esc } from "/inti/umum.js";
import { cetakDokumen, tandaTanganHtml } from "/inti/cetak.js";

const waktu = (u) => `${tanggal(tanggalDariUnix(u), { gaya: "panjang" })}, ${jam(u)}`;
export function beritaAcaraHtml(a, kini = Math.floor(Date.now() / 1000)) {
  const h = a.hasil;
  const persen = (x) => angka(x, { desimal: 1 }) + "%";
  const tabelHtml = (baris) => `<table><tbody>${baris.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join("")}</tbody></table>`;
  return `<p class="cd-kop">${esc(t("iu.bb.org"))}</p><h1>${esc(t("sv.ba.judul"))}<br>${esc(a.judul)}</h1>
    ${tabelHtml([[t("sv.ba.jenis"), t("sv.jns." + a.jenis)], [t("sv.ba.mulai"), waktu(a.mulai)], [t("sv.ba.selesai"), waktu(a.selesai)], [t("sv.dpt"), angka(h.dpt)], [t("sv.memilih"), angka(h.memilih)], [t("sv.partisipasi"), persen(h.partisipasi)],
      [t("sv.ba.kuorum"), h.kuorum_tercapai === null ? t("sv.ba.tanpa_kuorum") : t(h.kuorum_tercapai ? "sv.kuorum_ya" : "sv.kuorum_tidak", { n: a.kuorum })], ...(h.abstain != null ? [[t("sv.abstain"), angka(h.abstain)]] : [])])}
    ${h.cocok ? "" : `<p><strong>${esc(t("sv.tak_cocok"))}</strong></p>`}
    ${h.terlalu_sedikit ? `<p>${esc(t("sv.sedikit"))}</p>` : `<table><thead><tr><th scope="col">${esc(t("sv.ba.calon"))}</th><th scope="col">${esc(t("sv.ba.suara"))}</th><th scope="col">%</th></tr></thead><tbody>${h.calon.toSorted((x, y) => y.suara - x.suara).map((c) => `<tr><td>${esc(a.calon.find((x) => x.id === c.id)?.nama)}</td><td>${esc(angka(c.suara))}</td><td>${esc(persen(h.kertas ? (c.suara / h.kertas) * 100 : 0))}</td></tr>`).join("")}</tbody></table>`}
    <p>${esc(t("sv.ba.dicetak", { waktu: waktu(kini) }))} ${esc(t("sv.ba.sumber", { tanggal: tanggal(tanggalDariUnix(a.selesai)) }))}</p>
    ${tandaTanganHtml(t("sv.ba.penyusun"), t("sv.ba.pengesah"))}`;
}
export const cetakBeritaAcara = (a) => cetakDokumen(beritaAcaraHtml(a));
