/* /cek-lokasi: baris laporan pra-studi (dipakai CSV dan cetak). Murni: t dan N diberikan pemanggil; dimuat saat tombol ditekan. */
import { BOBOT } from "./cek_lokasi_hitung.js";

/** Mengembalikan [[bagian, butir, nilai, sumber dan tanggal], ...] berawalan baris kepala. Nilai kosong ditulis "tidak ada data". */
export function barisLaporan({ t, N, tek, H, x, r, kab, prov, bpp, tgl }) {
  const nihil = t("cl.tanpa"), atau = (v, f) => (v == null ? nihil : f(v));
  const out = [["cl.lap.k.bagian", "cl.lap.k.butir", "cl.lap.k.nilai", "cl.lap.k.sumber"].map((k) => t(k))];
  const b = (bagian, butir, nilai, sumber = "") => out.push([bagian, butir, nilai, sumber]);
  const lok = t("cl.kom.wilayah"), skor = t("cl.ey.skor"), sb = t("cl.kom.sumber") + ": " + t("pj.tek." + tek);
  b(lok, t("iv.csv.lat"), H.p.lat);
  b(lok, t("iv.csv.lng"), H.p.lng);
  b(lok, t("cl.kom.wilayah"), `${prov} (${H.kode})`, "BPS 2020");
  b(lok, t("cl.kab.pilih"), kab?.nama ?? nihil, "BPS 2020");
  b(lok, t("cl.lap.dibuat"), tgl.hari, tgl.alamat);

  b(skor, t("cl.lap.total"), atau(r.skor, (v) => N(v)), t("cl.skor.peringatan"));
  for (const k of Object.keys(BOBOT)) b(skor, `${t("cl.kom." + k)} (${t("cl.bobot", { n: BOBOT[k] })})`, atau(r.kom[k]?.skor, (v) => N(v)), t("cl.rumus." + k));
  b(skor, t("cl.lap.rumus"), t("cl.m.r1"), t("cl.s.metode"));

  const atlas = `Global Solar Atlas, ${tgl.atlas}`, angin = `Global Wind Atlas, ${tgl.angin ?? "-"}`;
  if (tek === "surya") {
    b(sb, t("cl.sat.pvout"), atau(x.atlas?.pvout_kwh_per_kwp_tahun, (v) => N(v)), atlas);
    b(sb, t("cl.f.ghi"), atau(x.atlas?.ghi_kwh_per_m2_tahun, (v) => N(v) + " kWh/m2"), atlas);
  }
  if (tek === "surya" || tek === "bayu") b(sb, t("cl.f.angin"), atau(x.angin, (a) => `${N(a.ms, 1)} m/s (${a.kab})`), angin);
  else b(sb, t("cl.sat.potensi"), atau(x.potensi, (v) => N(v)), `RUEN 2015, Badan Geologi 2025, ${tgl.potensi}`);
  if (tek === "panas-bumi") b(sb, t("cl.f.wkp"), atau(x.wkp, (w) => `${w.nama}, ${N(w.km, 1)} km`), `EBTKE, ${tgl.wkp ?? "-"}`);

  const jar = t("cl.kom.jaringan"), osm = "OpenStreetMap", titik = (v) => `${N(v.km, 1)} km, ${v.item.nama || t("cl.f.tanpa_nama")} (${v.item.teg_kv} kV)`;
  b(jar, t("cl.f.gardu"), atau(H.j.gardu, titik), osm);
  b(jar, t("cl.f.saluran"), atau(H.j.saluran, titik), H.j.tercakup === false ? `${osm}. ${t("cl.jaringan.luar")}` : osm);

  const lahan = t("cl.kom.lahan");
  b(lahan, lahan, H.l.galat ? nihil : H.l.kelas.length ? H.l.kelas.map((k) => t("cl.lahan." + k)).join(", ") : t("cl.lahan.bersih"), "KLHK 2017, GFW 2021, mangrove 2016");
  b(t("cl.kom.bahaya"), t("cl.sat.indeks"), atau(H.b.galat ? null : H.b.indeks, (v) => N(v * 100)), "InaRISK BNPB");
  b(t("cl.kom.bpp"), "Rp/kWh", atau(bpp?.rp_kwh, (v) => N(v)), bpp ? `${(bpp.sistem || []).join(", ")} ${bpp.tahun}` : "");

  const pj = t("cl.kom.proyek"), sumberPj = `/proyek, ${tgl.proyek ?? "-"}`;
  if (!H.pj.daftar?.length) b(pj, pj, H.pj.galat ? nihil : t("cl.proyek.tanpa"), sumberPj);
  for (const { item, km } of H.pj.daftar ?? []) b(pj, item.nama, `${N(km, 1)} km${item.kapasitas?.[0]?.nilai != null ? `, ${N(item.kapasitas[0].nilai)} MW` : ""} (${t("cl.presisi." + item.lokasi.presisi)})`, sumberPj);

  for (const i of [1, 2, 3, 4, 5]) b(t("cl.celah"), String(i), t("cl.celah." + i));
  return out;
}
