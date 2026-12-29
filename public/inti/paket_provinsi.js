// "Unduh paket data" di profil provinsi: satu XLSX berisi Ringkasan, Proyek, Regulasi, Analisis, Sumber.
// Hanya data wilayah publik; kontak dan daftar orang tidak dibaca. Nilai kosong tetap kosong, bukan 0.
import { t, ada, angka, tanggal } from "/i18n.js";
import { esc, ikon } from "/inti/umum.js";
import { kabar, unduhBlob } from "/inti/aksi_ex.js";
import { kodeBukti } from "/inti/bukti.js";
import { buatXlsx } from "/inti/xlsx.js";
import { katalog, analisisPenuh, hitungAnalisis } from "/inti/analisis_kartu.js";
import { tabelData, L } from "/inti/analisis_grafik.js";
import { katalogData } from "/inti/papan_sumber.js";
import { muatData } from "/analisis.js";

export const tombolPaketHtml = (kode) => `<button type="button" class="jm-tbl" data-paket="${esc(kode)}">${ikon("unduh", 16)}<span>${esc(t("pp.unduh"))}</span></button><button type="button" class="jm-tbl" data-paket-csv="${esc(kode)}">${ikon("csv", 16)}<span>${esc(t("pp.csv"))}</span></button>`;
document.addEventListener("click", async (e) => {
  const b = e.target.closest?.("button[data-paket-csv]");
  if (!b || b.disabled) return;
  b.disabled = true;
  try {
    const { keCsv, paketProvinsi } = await import("/data_unduh.js");
    const [w, capaian, emisi, kelistrikan, terpadu] = await Promise.all(["wilayah", "rued_capaian", "emisi_provinsi", "kelistrikan", "proyek_terpadu"].map((f) => muatData(f + ".json")));
    const p = w.baris.find((x) => x.kode === b.dataset.paketCsv);
    unduhBlob(new Blob([keCsv(paketProvinsi(p, { capaian, emisi, kelistrikan, terpadu }, (k) => t("pp.lis." + k)))], { type: "text/csv;charset=utf-8" }), `meti-provinsi-${p.kode}.csv`);
    kabar(t("aksi.selesai"));
  } catch (x) { console.error(x); kabar(t("pp.gagal")); }
  b.disabled = false;
});
document.addEventListener("click", async (e) => {
  const b = e.target.closest?.("button[data-paket]");
  if (!b || b.disabled) return;
  b.disabled = true;
  try {
    const d = await muatData("wilayah.json"), p = d.baris.find((x) => x.kode === b.dataset.paket);
    const isi = buatXlsx(await isiPaket(p, d.dibangun_pada));
    unduhBlob(new Blob([isi], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `meti-provinsi-${p.kode}.xlsx`);
    kabar(t("aksi.selesai"));
  } catch (x) { console.error(x); kabar(t("pp.gagal")); }
  b.disabled = false;
});

const nama = (awalan, k) => (k && ada(awalan + k) ? t(awalan + k) : k || "");
const URL_PENUH = (u) => (u ? new URL(u, location.origin).href : "");

async function isiPaket(p, dibangun) {
  const id = p.identitas || {}, li = p.listrik || {}, kj = li.kapasitas_jenis_mw, rs = p.rasio_elektrifikasi, desa = li.desa_berlistrik;
  const tp = p.terpasang_mw, pb = p.potensi_panas_bumi;
  const judul = [`${t("pp.judul")}: ${p.nama}`, t("pp.disusun", { tgl: tanggal(dibangun), url: `${location.origin}/wilayah?prov=${p.kode}` })];
  const r = (label, nilai, sat = "", tahun = "") => [label, nilai ?? "", sat, nilai == null ? "" : tahun ?? ""];
  const ringkasan = [
    r(t("wp.k.ibu"), id.ibu_kota), r(t("wp.k.luas"), id.luas_km2, "km²"),
    r(t("pp.kab"), id.kabupaten), r(t("pp.kota"), id.kota),
    r(t("wp.k.pend"), id.penduduk, t("pp.jiwa"), id.penduduk_tahun),
    r(t("wp.k.pdrb"), id.pdrb?.triliun, t("wp.triliun"), id.pdrb?.tahun),
    r(`${t("wp.k.pdrbk")} (${t("an.est")})`, id.pdrb_per_kapita_juta, t("wp.jt_rp"), id.pdrb?.tahun),
    r(t("wp.k.rasio"), rs?.nilai, "%", rs?.tahun), r(t("wp.k.desa"), desa?.jumlah, t("wp.u.desa_sat"), desa?.tahun),
    r(t("wp.k.kapt"), kj?.total, "MW", kj?.tahun),
    ...(kj ? Object.entries(kj).filter(([k]) => ada("wp.jenis." + k)).map(([k, v]) => r(t("wp.jenis." + k), v, "MW", kj.tahun)) : []),
    r(t("wp.u.mw_l"), tp?.nilai, "MW", tp?.tahun), r(t("wp.u.pot_l"), pb?.nilai, "MW", pb?.tahun),
    r(t("wp.ey.rued"), p.rued?.perda), r(t("wp.u.proyek_l"), p.jumlah_proyek),
  ];
  const proyek = p.proyek.map((x) => [x.nama, nama("an.tek.", x.teknologi), nama("pj.st.", x.status), x.mw ?? "", x.mw == null ? "" : x.satuan || "MW",
    (x.program || []).map((g) => nama("pj.pn.", g)).join(", "), x.peng?.nama || "", x.profil === false ? "" : URL_PENUH("/p/" + encodeURIComponent(x.id))]);
  const regulasi = p.perda.toSorted((a, z) => (z.tahun || 0) - (a.tahun || 0)).map((x) => [x.nomor, x.tahun ?? "", x.judul, x.status || "", URL_PENUH(x.url)]);

  const pakai = await Promise.all((await katalog()).filter((a) => a.pilihan?.some((q) => q.opsi === "provinsi")).map((a) => analisisPenuh(a.id)));
  const analisis = [], berkas = new Map();
  for (const a of pakai) {
    const k = a.pilihan.find((q) => q.opsi === "provinsi").k, h = await hitungAnalisis(a, { [k]: p.kode });
    analisis.push([L(a.judul), t("met.tb." + kodeBukti(a.bukti) + ".j"), URL_PENUH(`/ruang-analisis?a=${a.id}&${k}=${p.kode}`)]);
    if (h.baris.length) analisis.push([`${angka(h.ringkas.nilai, { desimal: h.ringkas.d ?? a.desimal })} ${L(a.satuan)}: ${L(a.inti)}`], ...tabelData(a.bentuk, h, L(a.satuanNilai || a.satuan)));
    else analisis.push([t("ra.belum")]);
    analisis.push([]);
    for (const f of [...a.sumber, ...(h.sumber_tambahan || [])]) berkas.set(f, L(a.judul));
  }

  const kat = await katalogData(), sumber = [], lihat = new Set();
  const catat = (untuk, s, lisensi = "") => {
    if (!s) return;
    const baris = [untuk, s.sumber || "", s.tahun ?? "", s.tanggal || s.tanggal_periksa || "", URL_PENUH(s.url || s.sumber_url), lisensi];
    const k = baris.slice(1).join("|");
    if (!lihat.has(k)) { lihat.add(k); sumber.push(baris); }
  };
  const dariKatalog = (f) => { const b = kat.get(f); return [{ sumber: b?.sumber?.nama || f, url: b?.sumber?.url || "/data/" + f, tanggal: b?.dibangun }, b?.lisensi || ""]; };
  catat(t("pp.identitas"), id.sumber); catat(t("wp.k.pdrb"), id.pdrb);
  catat(t("wp.k.kapt"), kj); catat(t("wp.k.rasio"), rs); catat(t("wp.k.desa"), desa);
  catat(t("wp.u.mw_l"), tp); catat(t("wp.u.pot_l"), pb);
  catat(t("wp.ey.rued"), p.rued?.perda && { sumber: t("wl.sumber_rued"), url: p.rued.url, tanggal: p.rued.tanggal });
  catat(t("pp.l.proyek"), { sumber: t("wl.sumber_proyek"), url: "/data/wilayah.json", tanggal: dibangun });
  catat(t("pp.l.regulasi"), { sumber: t("wl.sumber_perda"), url: "https://peraturan.bpk.go.id/", tanggal: dibangun });
  for (const [f, untuk] of berkas) catat(untuk, ...dariKatalog(f));
  sumber.push([], [t("pp.lisensi_kosong")]);

  const lembar = (kunci, kol, lebar, baris) => ({ nama: t("pp.l." + kunci), judul, kol: kol.map((k) => t(k)), lebar, baris });
  return { lembar: [
    lembar("ringkasan", ["pp.k.butir", "pp.k.nilai", "pp.k.satuan", "pp.k.tahun"], [40, 22, 14, 12], ringkasan),
    lembar("proyek", ["wl.col.proyek", "wl.col.tek", "wl.col.status", "wl.col.kap", "pp.k.satuan", "wp.col.program", "wp.col.peng", "pp.k.tautan"], [52, 16, 16, 12, 10, 24, 34, 40], proyek),
    lembar("regulasi", ["pp.k.nomor", "pp.k.tahun", "pp.k.judul", "pp.k.status", "pp.k.tautan"], [10, 10, 90, 14, 46], regulasi),
    lembar("analisis", ["pp.k.analisis", "pp.k.bukti", "pp.k.tautan"], [48, 18, 40], analisis),
    lembar("sumber", ["pp.k.butir", "pp.k.sumber", "pp.k.tahun", "pp.k.diambil", "pp.k.tautan", "pp.k.lisensi"], [34, 60, 12, 16, 50, 30], sumber),
  ] };
}
