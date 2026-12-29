/* /karbon tab Pasar energi: bursa karbon dari hulu ke hilir (tahunan IDXCarbon, tahapan unit, aturan, hambatan, pembanding).
   Dimuat saat tab dibuka. Data /data/karbon_bursa.json (scripts/pipa/karbon_pusat_data.mjs). */
import { t, tanggal, namaBulan } from "/i18n.js";
import { esc, galatHtml } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { hlHtml } from "/inti/aksi_ex.js";
import { batangHtml, pasangBar } from "/analisis.js";
import { L, N, srcHtml, ketHtml, lipatHtml, tabelHtml, butirHtml, kosongAngkaHtml } from "/inti/riset_ui.js";

const selHtml = (x, d = 0) => (x.nilai == null ? kosongAngkaHtml(x.alasan) : `${esc(typeof x.nilai === "object" ? Object.values(x.nilai).map((v) => N(v, 2)).join(" - ") : N(x.nilai, d))} ${esc(L(x.satuan))}${x.tanda === "EST" ? " (EST)" : ""}`);
const harga = (x) => (typeof x.nilai === "object" && x.nilai ? `${N(x.nilai.bawah)} - ${N(x.nilai.atas)}` : N(x.nilai, Number.isInteger(x.nilai) ? 0 : 2));

export function bursaHtml(d) {
  const k = d.kumulatif_terbaru, th = d.idxcarbon_tahunan;
  const tahunan = exHtml({ id: "ex-bursa", ikon: "grafik", topik: t("rs.br.ey"), judulHtml: hlHtml("rs.br.j", `${N(k.volume_tco2e.nilai / 1e6, 2)} ${t("kb2.juta")}`, { tgl: tanggal(k.sampai) }), subHtml: srcHtml(k.volume_tco2e.sumber),
    isiHtml: batangHtml(th.map((r) => ({ id: String(r.tahun), label: `${r.tahun} (${L(r.cakupan)})`, bagian: [{ nilai: r.volume_tco2e.nilai, kelas: "kb-b-gr" }], teks: `${N(r.volume_tco2e.nilai)} tCO2e${r.volume_tco2e.tanda === "EST" ? " (EST)" : ""}` })), { label: t("rs.br.label") })
      + tabelHtml([t("rs.tahun"), t("rs.br.nilai"), t("rs.br.harga"), t("rs.br.frek"), t("rs.br.pengguna"), t("rs.sumber")], th.map((r) => [esc(`${r.tahun}, ${L(r.cakupan)}`), selHtml(r.nilai_rp), selHtml(r.harga_rata_rp), selHtml(r.frekuensi), selHtml(r.pengguna_jasa_kumulatif), srcHtml(r.nilai_rp.sumber, r.volume_tco2e.sumber.url === r.nilai_rp.sumber.url ? null : r.volume_tco2e.sumber)]))
      + `<p class="jm-bantu">${esc(`${t("rs.br.unit")}: ${N(d.unit.tersedia.nilai)} tCO2e (${namaBulan(d.unit.tersedia.periode + "-01", "panjang")} ${d.unit.tersedia.periode.slice(0, 4)})`)} ${srcHtml(d.unit.tersedia.sumber)}</p>`
      + `<p class="jm-bantu">${esc(`${t("rs.br.pensiun")}: ${N(d.unit.dipensiunkan_2026_jan_okt.nilai)} tCO2e (EST)`)} ${srcHtml(d.unit.dipensiunkan_2026_jan_okt.sumber)}</p>` });
  const rantai = exHtml({ id: "ex-rantai", ikon: "rantai", topik: t("rs.rt.ey"), judulHtml: hlHtml("rs.rt.j", String(d.rantai.length)), isiHtml:
    tabelHtml([t("rs.rt.tahap"), t("rs.rt.pelaku"), t("rs.rt.lama"), t("rs.rt.biaya"), t("rs.rt.risiko")], d.rantai.map((r) => [`${r.urut}. ${esc(L(r.tahap))}`, esc(L(r.pelaku)), r.lama.nilai == null ? kosongAngkaHtml(r.lama.alasan) : selHtml(r.lama) + `<small> ${esc(L(r.lama.cakupan))}</small>`, r.biaya.nilai == null ? kosongAngkaHtml(r.biaya.alasan) : `${selHtml(r.biaya)} ${srcHtml(r.biaya.sumber)}`, `${esc(L(r.risiko))} ${srcHtml(r.sumber)}`])) });
  const lain = exHtml({ id: "ex-bursa-aturan", ikon: "palu", topik: t("rs.at.ey"), judulHtml: hlHtml("rs.at.j", String(d.hambatan.length)), isiHtml:
    butirHtml(d.hambatan.map((h) => `<li><b>${esc(L(h.judul))}.</b> ${esc(L(h.isi))} ${srcHtml(h.sumber)}</li>`))
    + lipatHtml(t("rs.at.aturan"), tabelHtml([t("rs.at.nama"), t("rs.at.berlaku"), t("rs.at.isi"), t("rs.sumber")], d.aturan.map((a) => [esc(a.nama), esc(tanggal(a.berlaku_sejak)), esc(L(a.isi)), srcHtml(a.sumber)])))
    + lipatHtml(t("rs.at.banding"), tabelHtml([t("rs.at.negara"), t("rs.at.instrumen"), t("rs.at.harga"), t("rs.at.pelajaran")], d.pembanding.map((p) => [esc(L(p.negara)), esc(L(p.instrumen)), `${esc(harga(p.harga))} ${esc(L(p.harga.satuan))}${p.harga.tanda === "EST" ? " (EST)" : ""} (${esc(String(p.harga.tahun))}) ${srcHtml(p.harga.sumber)}${p.harga.catatan ? ketHtml(L(p.harga.catatan)) : ""}`, `${esc(L(p.pelajaran))} ${srcHtml(p.sumber_pelajaran)}`]))) });
  return tahunan + rantai + lain;
}

export async function pasang(el) {
  let d;
  const gambar = () => { el.innerHTML = bursaHtml(d); pasangBar(el); };
  try { d = await fetch("/data/karbon_bursa.json").then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }); } catch { el.innerHTML = galatHtml("layanan", true); return; }
  gambar();
  document.addEventListener("jm:bahasa", gambar);
}
