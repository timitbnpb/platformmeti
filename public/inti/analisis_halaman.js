/* Analisis di kaki halaman: satu daftar jalur ke id analisis Ruang Analisis (KEPUTUSAN-METI E-35). Dipanggil kepala.js; jalur tanpa entri tidak memuat apa pun.
   Id diuji tests/analisis-halaman.test.mjs (ada di katalog, tidak kembar per halaman, paling banyak 6). */
export const SISIP = {
  "/surya": ["st-surya-kurung", "st-tornado-lcoe", "rk35-sistem", "rk35-tiga-versi", "rk47-performa", "lp-iesr-surya-100gwp-jalur"],
  "/angin": ["st-lcoe-bpp", "lp-dea-lcoe-2023-2050", "lp-asean-surya-bayu-negara", "lp-gep26-lahan", "rk49-angin-provinsi", "rk49-angin-lahan-terbuka"],
  "/hidro": ["st-kapasitas-teknologi", "st-ruptl-biaya", "lp-tt-investasi-jenis", "rk45-cukup", "rk45-provinsi", "rk45-ukuran"],
  "/panas-bumi": ["st-patokan", "st-teknologi-kuadran", "lp-bd-panasbumi-tahap", "rk32-porsi", "lp-irn-panasbumi-negara", "rk25-dirawat"],
  "/teknologi": ["st-kapasitas-teknologi", "st-teknologi-kuadran", "st-harga-dunia", "lp-dea-modal-rentang", "lp-pln-biaya-operasi-kwh"],
  "/wilayah": ["st-provinsi-kuadran", "st-harvey-siap", "st-pulau-teknologi", "lp-iesr-rentan-batubara", "lp-iesr-apbd-terbarukan", "rk32-porsi"],
  "/peta": ["st-aliran-pulau", "rk45-provinsi", "rk46-banjir-longsor"],
  "/sistem": ["st-bpp-sistem", "st-seratus-kwh", "lp-lr-investasi-jaringan", "lp-pwcbk-kapasitas", "rk1-pembangkit", "rk42-beban-puncak"],
  "/proyek": ["st-mekko-tahap", "st-linimasa-provinsi", "st-susut-proyek", "lp-tt-proyek-layak", "rk20-temuan-audit", "rk28-rumah"],
  "/investasi": ["st-tornado-irr", "st-aliran-dana", "st-patokan", "rk8-wacc-negara", "rk9-pendapatan", "rk8-wacc-teknologi"],
  "/karbon": ["st-biaya-emisi", "rk2-resmi-turunan", "rk3-satu-tambang", "rk11-jcm-status", "rk11-jcm-proyek", "rk11-pintu-pembeli"],
  "/target": ["st-kipas-bauran", "st-jembatan-kapasitas", "st-jembatan-rencana", "rk4-porsi-2030", "rk4-ken", "rk4-kapasitas-2060"],
  "/insight": ["st-seratus-kwh", "st-produksi-sumber", "st-peringkat-asean", "rk7-beban-surya-angin", "rk7-beban-sisa"],
  "/pasar": ["st-ruptl-biaya", "st-bpp-sistem", "lp-lr-ekspor-singapura"],
  "/bioenergi": ["lp-irn-bahan-biomassa", "lp-pwcbk-bioenergi-bahan", "rk34-filter", "rk34-e10", "rk38-pasokan-biomassa", "rk38-aturan-pemasok"],
  "/hidrogen": ["lp-giz-hidrogen-pupuk", "lp-mck-hidrogen-biaya", "lp-mck-celah-hidrogen"],
  "/baterai-ev": ["lp-iesr-biaya-simpan", "lp-bain-sea-mobil-listrik-2030", "lp-bain-sea-motor-listrik-2024", "rk42-mobil-listrik", "rk50-neraca-mineral", "rk50-provinsi-teratas"],
  "/jaringan": ["lp-tt-siap-dagang-listrik", "lp-pln-susut-jaringan", "lp-irn-investasi-asean-2030", "lp-iea-surya-beban-harian", "lp-bd-tambang-saringan", "lp-pwcbk-transmisi"],
  "/keandalan": ["lp-pln-susut-jaringan", "rk37-padam", "rk48-suhu", "rk48-cadangan", "rk6-beban-minimum", "rk6-start"],
  "/lelang": ["lp-pwcsv-hambatan-pjbl", "lp-pwcsv-mekanisme-harga", "lp-pwcsv-saran-pjbl", "rk15-harga", "rk18-tanggal-tahap", "rk21-lama-tahap"],
  "/regulasi": ["lp-tt-proyek-layak", "lp-pwcsv-dampak-harga", "rk16-putusan", "rk16-pokok-perkara", "rk17-amanat", "rk38-aturan-pemasok"],
  "/kebijakan": ["lp-lr-empat-rencana", "rk10-serapan", "rk12-apbn", "rk12-fosil-ebt", "rk4-ken", "rk17-amanat"],
  "/transisi-pltu": ["lp-jetp-investasi-fokus", "rk24-mati", "rk24-mw", "rk24-hindar", "rk26-rentan", "rk3-resmi-lawan-estimasi"],
  "/banding": ["lp-mck-sea-kapasitas-terbarukan", "lp-mck-sea-permintaan", "lp-bain-sea-investasi-hijau-negara", "lp-mck-laju-surya"],
  "/rantai-global": ["lp-iea-nikel-proyeksi", "lp-bcg-rantai-pasok", "lp-gep26-premi-fragmentasi", "rk50-neraca-mineral", "rk50-provinsi-teratas", "rk50-cadangan-terpusat"],
  "/industri": ["lp-iesr-biaya-produksi-industri", "lp-bd-industri-investasi", "lp-asean-captive-kawasan", "lp-iesr-permintaan-2035", "rk44-energi-baja", "rk44-suhu-proses"],
  "/kawasan": ["lp-bain-sea-daya-pusat-data", "lp-bain-sea-pangsa-pusat-data"],
  "/akses-energi": ["lp-iklim-kompor-induksi", "rk30-gas-tren", "rk30-gas-provinsi", "rk31-usd", "rk31-belanja", "rk31-penerima"],
  "/pasar-listrik-hijau": ["lp-tt-sulit-listrik-hijau", "lp-tt-rec-pln", "lp-lr-beli-listrik-hijau", "rk19-ekspor-tahap", "rk19-kabar", "lp-mck-ppa-per-jam"],
  "/kerja": ["lp-jetp-pekerjaan", "lp-irn-pekerjaan-asean", "lp-asean-kerja-2060", "lp-irn-pekerjaan-bbn", "rk26-rentan", "rk26-hilang"],
  "/gas": ["lp-iea-impor-bahan-bakar", "lp-iklim-subsidi-bbm-lpg", "lp-iklim-kompor-induksi", "lp-pwcbk-gas-pipa-asean", "lp-bcg-gas-tambahan"],
  "/pemda": ["lp-tt-bauran-provinsi", "lp-iesr-apbd-terbarukan", "rk22-rued"],
  "/desa-energi": ["lp-tt-siap-desa", "rk33-prospek", "rk33-dana", "rk20-temuan-audit"],
  "/kinerja": ["lp-pln-susut-jaringan"],
  "/transaksi": ["lp-irn-sumber-dana", "lp-bd-dana-program-pln", "rk9-piutang", "rk9-pos", "rk13-pinjaman"],
  "/sampah-energi": ["lp-irn-bahan-biomassa"],
  "/data": ["rk1-pembangkit", "rk1-akhir", "rk1-pasokan", "rk1-porsi-listrik", "rk5-dataset"],
  "/sektor": ["rk1-akhir", "rk1-porsi-listrik"],
  "/kalkulator-dampak": ["rk2-resmi-turunan", "rk2-daftar"],
  "/potensi": ["rk4-kapasitas-2060", "rk49-angin-provinsi", "rk49-angin-lahan-terbuka", "rk49-surya-pengecualian", "rk45-cukup", "rk7-angin-siang-malam"],
  "/alat": ["rk14-bunga", "rk14-syarat", "rk40-pendingin", "rk40-skem", "rk40-label-ac"],
  "/perizinan": ["rk21-lama-tahap"],
  "/risiko": ["rk46-banjir-longsor", "rk46-rob", "rk46-cadangan", "rk25-dirawat", "rk25-korban", "rk28-rumah"],
  "/air-energi": ["rk48-suhu"],
  "/dpr-energi": ["rk10-serapan", "rk10-keluaran", "rk12-apbn"],
  "/isu": ["rk23-bersih", "rk23-batubara", "rk23-nuklir"],
  "/nuklir": ["rk23-nuklir"],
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
