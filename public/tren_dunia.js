/* Tren energi terbarukan dunia (P10), bagian bawah /teknologi, dimuat hanya saat mendekati layar. Data /data/tren_dunia.json (Ember, IRENA, IEA);
   teks /data/teks_tren.json. Deret dari Ember; target dan proyeksi adalah angka lembaga lain, bukan hitungan situs ini. */
import { garis } from "/grafik.js";
import { muatData, batangHtml, pasangBar } from "/analisis.js";
import { muatTeks, tt, num, seksi, catatan, sumber, saatBahasa } from "/info_kerangka.js";

export async function pasangTrenDunia(wadah) {
  const [d] = await Promise.all([muatData("tren_dunia.json"), muatTeks("tren")]);
  const butir = (k) => ({ sumber: d.sumber[k].judul, url: d.sumber[k].url, tanggal: d.sumber[k].tanggal_periksa });
  const awal = d.tahun[0], akhir = d.tahun.at(-1), labels = d.tahun.map(String);
  const bagan = (id, data, satuan, sorot) => ({
    html: garis(labels, Object.entries(data).map(([k, v]) => ({ nama: tt("s." + k), v, sorot: sorot.includes(k) })), { d: 1, label: tt(id + ".sub") }),
    csv: [[tt("tahun"), ...Object.keys(data).map((k) => `${tt("s." + k)} (${satuan})`)], ...d.tahun.map((t, i) => [t, ...Object.values(data).map((v) => v[i] ?? "")])],
  });
  const gambar = () => {
    const pangsa = bagan("pangsa", d.pangsa, "%", ["surya", "angin"]), kap = bagan("kap", d.kapasitas_gw, "GW", ["surya"]);
    const t = d.target, p = d.proyeksi, s = d.pangsa.surya, a = d.pangsa.angin;
    const par = { awal, akhir, a: num(s.at(-1) + a.at(-1), 1), b: num(s[0] + a[0], 1), g: num(d.kapasitas_gw.surya.at(-1)), t: num(t.terpasang_tw, 2), u: num(t.target_2030_tw, 1), th: t.akhir_tahun };
    wadah.innerHTML = seksi({ id: "tren-pangsa", ik: "analisis", topik: tt("topik"), judul: tt("pangsa.judul", par), turunan: false, sub: tt("pangsa.sub", par), csv: true, isi: `${pangsa.html}${sumber([butir("ember")])}` })
      + seksi({ id: "tren-kapasitas", ik: "petir", topik: tt("kap.topik"), judul: tt("kap.judul", par), turunan: false, sub: tt("kap.sub", par), csv: true, isi: `${kap.html}${sumber([butir("ember")])}` })
      + seksi({ id: "tren-2030", ik: "bendera", topik: tt("target.topik"), judul: tt("target.judul", par), turunan: false, sub: tt("target.sub"), csv: false,
        isi: `${batangHtml([{ label: tt("target.kini", par), teks: `${num(t.terpasang_tw, 2)} TW`, bagian: [{ nilai: t.terpasang_tw, kelas: "jm-an-c1" }] }, { label: tt("target.2030"), teks: `${num(t.target_2030_tw, 1)} TW`, bagian: [{ nilai: t.target_2030_tw, kelas: "jm-an-c1" }] }], { label: tt("target.judul", par), satuan: "TW" })}${catatan(tt("target.laju", { butuh: num(t.perlu_gw_per_tahun), kini: num(t.tambah_2025_gw), th: t.akhir_tahun }))}${catatan(tt("target.iea", { gw: num(p.tambah_2025_2030_gw), surya: p.porsi_surya_persen, vre: p.surya_angin_2030_persen }))}${sumber([butir("irena"), butir("iea")])}` });
    pasangBar(wadah);
    for (const [id, b] of [["tren-pangsa", pangsa], ["tren-kapasitas", kap]]) wadah.querySelector("#" + id).addEventListener("jm:csv", (e) => { e.detail.baris = b.csv; });
  };
  gambar();
  saatBahasa(gambar);
}
