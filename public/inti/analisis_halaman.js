/* Analisis di kaki halaman: satu daftar jalur ke id analisis Ruang Analisis (KEPUTUSAN-METI E-35). Dipanggil kepala.js; jalur tanpa entri tidak memuat apa pun.
   Id diuji tests/analisis-halaman.test.mjs (ada di katalog, tidak kembar per halaman, paling banyak 6). */
export const SISIP = {
  "/surya": ["st-surya-kurung", "st-tornado-lcoe", "lp-iesr-surya-100gwp-jalur", "lp-iesr-harga-modul-tkdn", "lp-tt-jamali-surya", "lp-pwcbk-plts-apung"],
  "/angin": ["st-lcoe-bpp", "lp-dea-lcoe-2023-2050", "lp-asean-surya-bayu-negara", "lp-mck-lahan-angin", "lp-mck-hemat-capex-eropa", "lp-gep26-lahan"],
  "/hidro": ["st-kapasitas-teknologi", "st-ruptl-biaya", "lp-iesr-biaya-simpan", "lp-tt-investasi-jenis", "lp-iea-hidro-asean"],
  "/panas-bumi": ["st-patokan", "st-teknologi-kuadran", "lp-irn-panasbumi-negara", "lp-irn-lelang-panasbumi", "lp-bd-panasbumi-tahap"],
  "/teknologi": ["st-kapasitas-teknologi", "st-teknologi-kuadran", "st-harga-dunia", "lp-dea-modal-rentang", "lp-pln-biaya-operasi-kwh"],
  "/wilayah": ["st-provinsi-kuadran", "st-harvey-siap", "st-pulau-teknologi", "lp-iesr-apbd-terbarukan", "lp-iesr-rentan-batubara"],
  "/peta": ["st-aliran-pulau"],
  "/sistem": ["st-bpp-sistem", "st-seratus-kwh", "lp-iea-surya-bayu-porsi", "lp-iea-listrik-asean-2050", "lp-lr-investasi-jaringan", "lp-pwcbk-kapasitas"],
  "/proyek": ["st-mekko-tahap", "st-linimasa-provinsi", "st-susut-proyek", "lp-tt-proyek-layak", "lp-irn-lelang-asean", "lp-pwcsv-kpbu"],
  "/investasi": ["st-tornado-irr", "st-aliran-dana", "st-patokan", "lp-iesr-biaya-batal-pltu", "lp-tt-investasi-pembangun", "lp-pwcsv-irr"],
  "/karbon": ["st-biaya-emisi", "lp-klhk-aksi-emisi", "lp-iea-harga-karbon-nze", "lp-bd-industri-biaya-tekan", "lp-bain-sea-emisi-sektor-2023", "lp-bain-sea-potensi-kredit-alam"],
  "/target": ["st-kipas-bauran", "st-jembatan-kapasitas", "st-jembatan-rencana", "lp-iesr-permintaan-2035", "lp-tt-celah-teknologi", "lp-bain-sea-jembatan-emisi-2030"],
  "/insight": ["st-seratus-kwh", "st-produksi-sumber", "st-peringkat-asean"],
  "/pasar": ["st-ruptl-biaya", "st-bpp-sistem", "lp-lr-ekspor-singapura"],
  "/bioenergi": ["lp-irn-bahan-biomassa", "lp-irn-pekerjaan-bbn", "lp-iea-biodiesel-produsen", "lp-pwcbk-bioenergi-bahan"],
  "/hidrogen": ["lp-giz-hidrogen-pupuk", "lp-mck-hidrogen-biaya", "lp-mck-celah-hidrogen"],
  "/baterai-ev": ["lp-bd-mineral-asean", "lp-iesr-biaya-simpan", "lp-bain-sea-mobil-listrik-2030", "lp-bain-sea-motor-listrik-2024", "lp-bain-sea-margin-rantai-ev", "lp-mck-cadangan-nikel"],
  "/jaringan": ["lp-tt-siap-dagang-listrik", "lp-pln-susut-jaringan", "lp-irn-investasi-asean-2030", "lp-iea-surya-beban-harian", "lp-bd-tambang-saringan", "lp-pwcbk-transmisi"],
  "/keandalan": ["lp-pln-susut-jaringan", "lp-bain-sea-susut-listrik", "lp-pwcbk-cadangan-2022", "lp-mck-gangguan-trafo"],
  "/lelang": ["lp-irn-lelang-asean", "lp-irn-lelang-panasbumi", "lp-pwcsv-hambatan-pjbl", "lp-pwcsv-mekanisme-harga", "lp-pwcsv-saran-pjbl"],
  "/regulasi": ["lp-tt-proyek-layak", "lp-pwcsv-dampak-harga", "lp-pwcsv-insentif"],
  "/kebijakan": ["lp-iea-paparan-batu-bara", "lp-iklim-dukungan-energi", "lp-iklim-subsidi-bbm-lpg", "lp-lr-empat-rencana", "lp-lr-eti-asean", "lp-pwcsv-prioritas"],
  "/transisi-pltu": ["lp-jetp-investasi-fokus", "lp-iea-batu-bara-ekspor", "lp-bd-rentan-batubara", "lp-iklim-pdrb-tambang-tutup", "lp-asean-kesehatan-pltu", "lp-bcg-pltu-dunia"],
  "/banding": ["lp-mck-sea-kapasitas-terbarukan", "lp-mck-sea-permintaan", "lp-bain-sea-investasi-hijau-negara", "lp-mck-laju-surya"],
  "/rantai-global": ["lp-iea-nikel-proyeksi", "lp-bd-mineral-asean", "lp-bcg-rantai-pasok", "lp-gep26-premi-fragmentasi"],
  "/industri": ["lp-iesr-biaya-produksi-industri", "lp-bd-industri-investasi", "lp-asean-captive-kawasan", "lp-iesr-harga-modul-tkdn", "lp-iesr-permintaan-2035", "lp-gep25-industri-asean"],
  "/kawasan": ["lp-bain-sea-daya-pusat-data", "lp-bain-sea-pangsa-pusat-data"],
  "/akses-energi": ["lp-irn-surya-lepas-jaringan", "lp-iklim-kompor-induksi", "lp-pwcbk-kapita-asean", "lp-gep25-energi-orang"],
  "/pasar-listrik-hijau": ["lp-tt-sulit-listrik-hijau", "lp-tt-rec-pln", "lp-lr-beli-listrik-hijau", "lp-mck-ppa-per-jam"],
  "/kerja": ["lp-jetp-pekerjaan", "lp-irn-pekerjaan-asean", "lp-asean-kerja-2060", "lp-irn-pekerjaan-bbn", "lp-mck-tenaga-surya-angin"],
  "/gas": ["lp-iea-impor-bahan-bakar", "lp-iklim-subsidi-bbm-lpg", "lp-iklim-kompor-induksi", "lp-pwcbk-gas-pipa-asean", "lp-bcg-gas-tambahan"],
  "/pemda": ["lp-tt-bauran-provinsi", "lp-iesr-apbd-terbarukan"],
  "/desa-energi": ["lp-tt-siap-desa"],
  "/kinerja": ["lp-pln-susut-jaringan"],
  "/transaksi": ["lp-irn-sumber-dana", "lp-bd-dana-program-pln"],
  "/sampah-energi": ["lp-irn-bahan-biomassa"],
};

export async function pasangAnalisisHalaman(jalur) {
  const ids = SISIP[jalur], isi = document.querySelector("main");
  if (!ids || !isi || document.getElementById("anHal")) return;
  const [{ tanamAnalisis }, { t }, { esc, ikon }] = await Promise.all([import("/inti/terpadu.js"), import("/i18n.js"), import("/inti/umum.js")]);
  const kepalaHtml = () => `<h2 id="anHalJ">${esc(t("ra.hal.j"))}</h2><a class="jm-tbl jm-tbl-kecil" href="/ruang-analisis">${ikon("kalkulator", 16)}<span>${esc(t("ra.hal.semua"))}</span></a>`;
  const el = document.createElement("section"), kp = document.createElement("div"), badan = document.createElement("div");
  el.id = "anHal"; el.className = "jm-gab tp-an-hal"; el.setAttribute("aria-labelledby", "anHalJ"); kp.className = "tp-an-kp";
  el.append(kp, badan); isi.append(el);
  const tulis = () => { kp.innerHTML = kepalaHtml(); };
  tulis(); document.addEventListener("jm:bahasa", tulis);
  await tanamAnalisis(badan, ids.map((id) => [id, {}]));
}
