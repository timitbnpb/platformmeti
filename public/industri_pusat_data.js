/* /industri tab Pusat data: kebutuhan listrik, pasokan 24 jam, contoh 50 MW, biaya per kWh, jalur hukum, contoh nyata.
   Dimuat saat tab dibuka. Data /data/pusat_data.json (scripts/pipa/karbon_pusat_data.mjs). */
import { t, tanggal } from "/i18n.js";
import { esc, galatHtml } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { hlHtml } from "/inti/aksi_ex.js";
import { batangHtml, pasangBar, pil } from "/analisis.js";
import { L, N, Na, srcHtml, ketHtml, lipatHtml, tabelHtml, butirHtml, kosongAngkaHtml, gambarRentang } from "/inti/riset_ui.js";

const angkaBaris = (x) => (x.nilai == null ? kosongAngkaHtml(x.alasan) : `${esc(Na(x.nilai))} ${esc(L(x.satuan))}${x.bukti === "EST" ? " (EST)" : ""}${x.tahun ? `, ${esc(String(x.tahun))}` : ""}`);
const daftarAngka = (arr) => tabelHtml([t("rs.pd.butir"), t("rs.nilai"), t("rs.sumber")], arr.map((x) => [esc(L(x.label)), angkaBaris(x) + (x.catatan ? ketHtml(L(x.catatan)) : "") + (x.cara ? ketHtml(L(x.cara)) : ""), srcHtml(x.sumber)]));

export function pusatHtml(d) {
  const c = d.contoh_50mw, campur = c.skenario.find((s) => s.id === "panasbumi-surya-baterai"), tarif = d.biaya_per_kwh[0];
  const contoh = exHtml({ id: "ex-pd-contoh", ikon: "petir", topik: L(c.judul), judulHtml: hlHtml("rs.pd.j", `${N(campur.porsi_jam_dari_pembangkit_sendiri_pct.nilai, 0)}%`, { a: N(campur.biaya_rp_kwh.rendah), b: N(campur.biaya_rp_kwh.tinggi) }), subHtml: esc(t("rs.pd.sub")),
    isiHtml: `<p class="kb-est">${pil("an.est")}<span>${esc(L(c.asumsi))}</span></p><div data-grafik="skenario"></div>` + ketHtml(`${t("rs.pd.tarif")}: Rp ${N(tarif.nilai, 2)}/kWh. ${L(tarif.catatan)}`)
      + batangHtml(c.skenario.map((s) => ({ id: s.id, label: L(s.nama), bagian: [{ nilai: s.porsi_jam_terbarukan_termasuk_bauran_jaringan_pct.nilai, kelas: "in3-s-firm" }], teks: `${N(s.porsi_jam_terbarukan_termasuk_bauran_jaringan_pct.nilai, 1)}%` })), { label: t("rs.pd.porsi"), maks: 100 })
      + ketHtml(`${t("rs.pd.porsi")}. ${L(c.asumsi_hitung.arti_porsi_jam)}`) + c.skenario.map((s) => ketHtml(L(s.catatan))).join("")
      + lipatHtml(t("rs.pd.masukan"), daftarAngka(c.masukan) + ketHtml(L(c.asumsi_hitung.catatan)) + ketHtml(L(c.asumsi_hitung.catatan_capex_surya))) });
  const rp = d.biaya_per_kwh.filter((x) => x.satuan === "Rp/kWh");
  const biaya = exHtml({ id: "ex-pd-biaya", ikon: "tag", topik: t("rs.pd.biaya"), judulHtml: hlHtml("rs.pd.biaya_j", N(d.biaya_per_kwh[2].nilai)), subHtml: srcHtml(d.biaya_per_kwh[2].sumber),
    isiHtml: `<div data-grafik="biaya"></div>` + lipatHtml(t("rs.rincian"), daftarAngka(d.biaya_per_kwh)) });
  const butuh = exHtml({ id: "ex-pd-butuh", ikon: "grafik", topik: t("rs.pd.butuh"), judulHtml: hlHtml("rs.pd.butuh_j", `${N(d.antrean.nilai)} ${d.antrean.satuan}`), subHtml: esc(L(d.antrean.label)) + " " + srcHtml(d.antrean.sumber),
    isiHtml: daftarAngka([...d.kebutuhan_kini, ...d.sebaran])
      + lipatHtml(t("rs.pd.proyeksi"), tabelHtml([t("rs.pd.lembaga"), t("rs.pd.deret"), t("rs.sumber")], d.proyeksi.map((p) => [esc(L(p.lembaga)), Object.entries(p.deret).map(([y, v]) => esc(`${y}: ${Na(v)} ${L(p.besaran)}`)).join("<br>") + (p.catatan ? ketHtml(L(p.catatan)) : ""), srcHtml(p.sumber)]))) });
  const pasok = exHtml({ id: "ex-pd-pasok", ikon: "petir", topik: t("rs.pd.pasok"), judulHtml: esc(t("rs.pd.pasok_j")), isiHtml:
    tabelHtml([t("rs.pd.sumber24"), t("rs.pd.sifat"), t("rs.pd.lokasi"), t("rs.pd.batas")], d.sumber_24_jam.map((s) => [esc(t("rs.pd.s." + s.sumber)), esc(L(s.golongan)), esc(L(s.lokasi)), esc(L(s.batas))]))
    + lipatHtml(t("rs.pd.provinsi"), ketHtml(L(d.pasokan_per_provinsi.cara)) + tabelHtml([t("rs.pd.prov"), ...["panas-bumi", "hidro", "surya", "penyimpanan"].map((k) => t("rs.pd.s." + k) + " (MW)")], d.pasokan_per_provinsi.baris.map((r) => [esc(r.prov), ...["panas-bumi", "hidro", "surya", "penyimpanan"].map((k) => esc(`${N(r[k].beroperasi_mw)} + ${N(r[k].konstruksi_mw)}`))])) + ketHtml(t("rs.pd.tambah")))
    + lipatHtml(t("rs.pd.wilayah"), `<p class="jm-bantu">${esc(t("rs.analisis"))}</p>` + tabelHtml([t("rs.us.pilihan"), t("rs.us.untung"), t("rs.us.rugi")], d.pewilayahan.baris.map((r) => [esc(L(r.pilihan)), esc(L(r.untung)), esc(L(r.rugi))])) + `<p class="jm-bantu">${srcHtml(...d.pewilayahan.sumber)}</p>`) });
  const hukum = exHtml({ id: "ex-pd-hukum", ikon: "palu", topik: t("rs.pd.hukum"), judulHtml: hlHtml("rs.pd.hukum_j", String(d.jalur_hukum.length)), isiHtml:
    butirHtml(d.jalur_hukum.map((j) => `<li><b>${esc(L(j.nama))}.</b> ${j.isi ? esc(L(j.isi)) : kosongAngkaHtml(j.alasan)} ${srcHtml(j.sumber, j.sumber_lain)}</li>`)) });
  const nyata = exHtml({ id: "ex-pd-nyata", ikon: "gedung", topik: t("rs.pd.nyata"), judulHtml: hlHtml("rs.pd.nyata_j", String(d.contoh_nyata.length)), isiHtml:
    tabelHtml([t("rs.pd.pihak"), t("rs.at.negara"), t("rs.pd.jenis"), t("rs.at.isi"), t("rs.sumber")], d.contoh_nyata.map((x) => [esc(L(x.nama)), esc(L(x.negara)), esc(t("rs.pd.j." + x.jenis)), esc(L(x.isi)), srcHtml(x.sumber, x.sumber_lain)]))
    + lipatHtml(t("rs.pd.batasan"), butirHtml(d.batas.map((b) => `<li>${esc(L(b))}</li>`)))
    + ketHtml(`${t("rs.diperiksa")} ${tanggal(d.dibangun_pada)}`) + `<p><a class="jm-tbl" href="/pasar-listrik-hijau#wtp">${esc(t("rs.pd.wtp"))}</a></p>` });
  return contoh + biaya + butuh + pasok + hukum + nyata;
}

export async function pasang(el) {
  let d;
  try { d = await fetch("/data/pusat_data.json").then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }); } catch { el.innerHTML = galatHtml("layanan", true); return; }
  const gambar = async () => {
    el.innerHTML = pusatHtml(d); pasangBar(el);
    const tarif = d.biaya_per_kwh[0].nilai, ref = { ref: tarif, refNama: t("rs.pd.tarif") };
    await gambarRentang(el.querySelector('[data-grafik="skenario"]'), { ...ref, baris: d.contoh_50mw.skenario.filter((s) => s.biaya_rp_kwh).map((s) => ({ label: L(s.label_pendek ?? s.nama), a: s.biaya_rp_kwh.rendah, b: s.biaya_rp_kwh.tinggi })) }, { satuan: "Rp/kWh", judul: t("rs.pd.biaya") });
    await gambarRentang(el.querySelector('[data-grafik="biaya"]'), { ...ref, baris: d.biaya_per_kwh.filter((x) => x.satuan === "Rp/kWh").map((x) => ({ label: L(x.label_pendek ?? x.label), a: [x.nilai].flat()[0], b: [x.nilai].flat().at(-1) })) }, { satuan: "Rp/kWh", judul: t("rs.pd.biaya") });
  };
  await gambar();
  document.addEventListener("jm:bahasa", gambar);
}
