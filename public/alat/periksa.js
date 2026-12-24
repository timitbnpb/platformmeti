/* B20 dan B21: daftar periksa. Teks butir di kamus alat.<ID>.k.<kunci>; dasar = [nama aturan atau standar, id di regulasi.json bila ada].
   Centangan disimpan di perangkat oleh /alat.js. */
const UU = (t, id) => [t, id];
const PS = (n) => [`IFC Performance Standard ${n} (2012)`];
const IFC = { judul: "IFC Performance Standards on Environmental and Social Sustainability", tahun: 2012, url: "https://www.ifc.org/en/insights-reports/2012/ifc-performance-standards" };
const EP4 = { judul: "Equator Principles EP4", tahun: 2020, url: "https://equator-principles.com/" };

export const ALAT_PERIKSA = [
  {
    id: "B20", ikon: "daftar2", untuk: "investor", data: [], rumus: 2,
    periksa: [
      ["badan", [
        ["akta", [UU("UU 40/2007")]],
        ["pemilik", [UU("Perpres 13/2018")]],
        ["nib", [UU("PP 28/2025", "pp-28-2025")]],
      ]],
      ["izin", [
        ["iuptl", [UU("UU 30/2009", "uu-30-2009"), UU("Permen ESDM 11/2021", "permen-esdm-11-2021")]],
        ["ruang", [UU("PP 21/2021")]],
        ["lingkungan", [UU("PP 22/2021")]],
        ["lahan", [UU("UU 5/1960")]],
      ]],
      ["teknis", [
        ["kelayakan", []],
        ["jaringan", [UU("Permen ESDM 20/2020")]],
        ["slo", [UU("UU 30/2009", "uu-30-2009")]],
        ["tkdn", [UU("Permen ESDM 11/2024"), UU("Permenperin 34/2024", "permen-kemenperin-34-2024")]],
      ]],
      ["uang", [
        ["pjbl", [UU("Perpres 112/2022", "perpres-112-2022")]],
        ["laporan", [UU("UU 40/2007")]],
        ["model", []],
        ["berkelanjutan", [UU("POJK 51/POJK.03/2017")]],
        ["pribadi", [UU("UU 27/2022")]],
      ]],
    ],
    sumber: () => [],
  },
  {
    id: "B21", ikon: "survei", untuk: "investor", data: [], rumus: 2,
    periksa: [
      ["kajian", [
        ["penapisan", [UU("PP 22/2021"), UU("Permen LHK 4/2021"), PS(1)]],
        ["pantau", [UU("PP 22/2021"), PS(1)]],
        ["aduan", [PS(1)]],
      ]],
      ["kerja", [
        ["tenaga", [UU("UU 13/2003"), PS(2)]],
        ["k3", [UU("UU 1/1970"), UU("PP 50/2012"), PS(2)]],
        ["limbah", [UU("UU 32/2009", "uu-32-2009"), UU("PP 22/2021"), PS(3)]],
      ]],
      ["warga", [
        ["keselamatan", [PS(4)]],
        ["tanah", [UU("UU 2/2012"), PS(5)]],
        ["adat", [PS(7)]],
        ["budaya", [UU("UU 11/2010"), PS(8)]],
      ]],
      ["alam", [
        ["hutan", [UU("UU 41/1999"), PS(6)]],
        ["hayati", [UU("UU 5/1990"), PS(6)]],
      ]],
    ],
    sumber: () => [IFC, EP4],
  },
];
