/* Seksi "Emisi per sektor" di profil provinsi (/wilayah?prov=XX#emisi-sektor), dimuat malas sesudah profil tercat.
   Data: /data/emisi_provinsi.json larik provinsi (perkiraan model Climate TRACE, BUKAN inventarisasi resmi; emisi, bukan mitigasi).
   Beda dengan seksi #emisi (per pembangkit, wilayah_profil_kartu.js). Provinsi tanpa baris (pemekaran Papua): seksi tidak tampil.
   total_semua_sektor juga memuat lahan, limbah, pertanian dan bisa lebih kecil dari jumlah lima batang (bahkan negatif): ditulis sebagai keterangan, tidak digambar. */
import { esc } from "/inti/umum.js";
import { t } from "/i18n.js";
import { muatData, num, pil, pasangBar, batangHtml } from "/analisis.js";
import { hlHtml } from "/inti/aksi_ex.js";

const SEKTOR = [["listrik", "listrik_tco2e"], ["transportasi", "transportasi_tco2e"], ["bangunan", "bangunan_tco2e"], ["fosil", "operasi_bahan_bakar_fosil_tco2e"], ["manufaktur", "manufaktur_tco2e_termasuk_proses"]];
const GABUNG = new Set(["91", "92"]); // batas GADM lama: Papua dan Papua Barat masih memuat provinsi pemekarannya
const jt = (v) => num(v / 1e6, Math.abs(v) < 1e6 ? 2 : 1);

/** Hitungan murni: batang terurut, jumlah lima sektor, dan selisih ke total semua sektor. */
export function hitungSektor(b) {
  const baris = SEKTOR.map(([k, kol]) => ({ k, v: b[kol] })).filter((x) => Number.isFinite(x.v) && x.v > 0).sort((x, y) => y.v - x.v);
  const jumlah = baris.reduce((s, x) => s + x.v, 0), total = Number.isFinite(b.total_semua_sektor_tco2e) ? b.total_semua_sektor_tco2e : null;
  return { baris, jumlah, total, lain: total == null ? null : total - jumlah };
}

export async function pasangEmisiSektor(el, p, { seksi, sumberDari, aksiHtml = "" }) {
  if (!el) return;
  const d = await muatData("emisi_provinsi.json").catch(() => null), b = d?.provinsi?.find((x) => x.kode === String(p.kode));
  const h = b && hitungSektor(b);
  if (!h?.baris.length) { el.remove(); return; }
  const S = d.provinsi_sumber || {}, nilai = (v) => t("wp.ems.nilai", { n: jt(v) });
  const catatan = [
    h.total == null ? "" : t(h.lain < 0 ? "wp.ems.total_min" : "wp.ems.total", { total: nilai(h.total), lain: nilai(h.lain) }),
    GABUNG.has(b.kode) ? t("wp.ems.papua", { nama: p.nama }) : "",
  ].filter(Boolean).map((x) => `<p class="jm-bantu">${esc(x)}</p>`).join("");
  el.outerHTML = seksi({ id: "emisi-sektor", ikon: "analisis", topik: t("wp.ey.ems"),
    judulHtml: hlHtml("wp.j.ems", nilai(h.jumlah), { nama: p.nama, tahun: b.tahun, sektor: t("wp.ems.s." + h.baris[0].k).toLowerCase() }),
    subHtml: esc(t("wp.ems.sub", { sumber: S.nama, lisensi: S.lisensi, tahun: b.tahun })) + " " + pil("an.est"),
    aksiHtml: aksiHtml + sumberDari({ sumber: [S.nama, S.lisensi].filter(Boolean).join(", "), url: b.sumber_url || S.url, tahun: b.tahun, tanggal: S.tanggal_ambil }),
    isiHtml: batangHtml(h.baris.map((x) => ({ label: t("wp.ems.s." + x.k), bagian: [{ nilai: x.v / 1e6, kelas: "jm-an-b1" }], teks: jt(x.v) })), { label: t("wp.ems.grafik") }) + catatan });
  const baru = document.getElementById("emisi-sektor");
  pasangBar(baru);
  if (location.hash === "#emisi-sektor") baru.scrollIntoView(); // seksi lahir sesudah peramban mencari jangkar
}
