/* /pasar-listrik-hijau#wtp: kesediaan membayar per kWh. Niat survei dan pembelian nyata dipisah. Dimuat saat lipatan dibuka.
   Data /data/wtp.json (scripts/pipa/karbon_pusat_data.mjs). */
import { t, tanggal } from "/i18n.js";
import { esc, galatHtml } from "/inti/umum.js";
import { batangHtml, pasangBar } from "/analisis.js";
import { L, N, Na, srcHtml, ketHtml, lipatHtml, tabelHtml, butirHtml, kosongAngkaHtml, gambarRentang } from "/inti/riset_ui.js";

export function wtpHtml(d) {
  const p = d.pembelian_nyata, s = d.sikap_perusahaan, rp = (x) => (x.nilai == null ? kosongAngkaHtml(x.alasan) : `Rp ${esc(Na(x.nilai))}/kWh (EST)${ketHtml(x.cara ? L(x.cara) : "")}`);
  return `<p>${esc(L(d.jawab))}</p><div data-grafik="wtp"></div>`
    + tabelHtml([t("rs.pd.butir"), "Rp/kWh"], d.banding.map((b) => [esc(L(b.butir)), b.rp_kwh ? esc(`${Na(b.rp_kwh)} (${L(b.jenis)})`) : esc(`${Na(b.persen)}% (EST)`)]))
    + `<h3>${esc(t("rs.wtp.survei"))}</h3>${ketHtml(t("rs.wtp.pisah"))}`
    + tabelHtml([t("rs.wtp.siapa"), t("rs.wtp.hasil"), "Rp/kWh", t("rs.sumber")], d.niat_survei.map((x) => [esc(`${L(x.wilayah)}, ${L(x.kelompok)}${x.responden ? `, n=${x.responden}` : ""}`), esc(L(x.hasil)) + x.batas.map((b) => ketHtml(L(b))).join(""), rp(x.rp_kwh), srcHtml(x.sumber)]))
    + `<h3>${esc(t("rs.wtp.nyata"))}</h3>`
    + batangHtml(p.volume_rec.map((v) => ({ id: String(v.tahun), label: String(v.tahun), bagian: [{ nilai: v.nilai / 1e6, kelas: "ih-ebt" }], teks: `${N(v.nilai / 1e6, 2)} TWh` })), { label: t("rs.wtp.rec") })
    + `<p class="jm-bantu">${esc(t("rs.wtp.rec"))}. ${srcHtml(p.volume_rec.at(-1).sumber)}</p>`
    + butirHtml([p.harga_rp_kwh, p.nilai_2025_rp_miliar, p.kumulatif_rec].map((x) => `<li>${esc(L(x.label))}: <b>${esc(Na(x.nilai))} ${esc(L(x.satuan))}</b>${x.bukti === "EST" ? " (EST)" : ""} (${esc(String(x.tahun))}) ${srcHtml(x.sumber)}</li>`))
    + lipatHtml(L(s.judul), `<p>${esc(t("rs.wtp.sikap", { a: s.hasil.biaya_pertimbangan_utama_pct, b: s.hasil.kemudahan_izin_pct, c: s.hasil.pakai_rec_lepas_kini_pct }))} ${srcHtml(s.sumber)}</p>`)
    + lipatHtml(t("rs.wtp.belum"), butirHtml(d.belum_ada_data.map((x) => `<li>${esc(`${L(x.wilayah)}, ${L(x.kelompok)}`)}: ${kosongAngkaHtml(x.alasan)}</li>`)))
    + ketHtml(`${t("rs.diperiksa")} ${tanggal(d.dibangun_pada)}`) + `<p><a class="jm-tbl" href="/industri#pusat-data">${esc(t("rs.wtp.pd"))}</a></p>`;
}

export async function pasang(el) {
  let d;
  try { d = await fetch("/data/wtp.json").then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }); } catch { el.innerHTML = galatHtml("layanan", true); return; }
  const gambar = async () => {
    el.innerHTML = wtpHtml(d); pasangBar(el);
    await gambarRentang(el.querySelector('[data-grafik="wtp"]'), { baris: d.banding.filter((b) => b.rp_kwh).map((b) => ({ label: L(b.label_pendek ?? b.butir), a: b.rp_kwh[0], b: b.rp_kwh.at(-1) })) }, { satuan: "Rp/kWh", judul: "Rp/kWh" });
  };
  await gambar(); // ganti bahasa: pasar_hijau.js menggambar ulang lalu memanggil pasang() lagi
}
