#!/usr/bin/env node
// public/data/panduan_energi.json: panduan interaktif satu pola untuk delapan energi (K-3 PENGETAHUAN-MITRA):
// cek kelayakan awal, data yang dibutuhkan, langkah, izin, biaya, risiko, pemeliharaan.
// Tidak menambah angka baru: hitungan dijalankan mesin /hitung (alat di cek.alat), biaya dibaca dari hitung_asumsi.json,
// daftar dokumen dari teks alat hitung, langkah umum dari panduan.json, izin dari izin_kontrak.json (lewat inti/izin_alur.js di layar),
// energi laut dari energi_laut.json. Butir kurasi di bawah diringkas dengan kata sendiri beserta halaman sumbernya.
// Tanpa jaringan. Jalankan: node scripts/pipa/panduan_energi.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { labelReg } from "./sejarah_bangun.mjs";

const TGL = "2026-12-25";
const J = (f) => JSON.parse(readFileSync(new URL("../../public/data/" + f, import.meta.url), "utf8"));
const b = (id, en, ...s) => ({ t: { id, en }, s });   // butir: teks dua bahasa + rujukan [sumber_id, halaman]
const T = (hal) => ["tdc", hal], P = (hal) => ["pfs", hal], K = (hal) => ["k264", hal];

export const SUMBER = [
  { id: "tdc", judul: "Technology Data for the Indonesian Power Sector 2024 (katalog teknologi)", penerbit: "Kementerian ESDM, Danish Energy Agency, Ea Energy Analyses", tahun: 2024, url: "https://www.ea-energianalyse.dk/wp-content/uploads/2025/05/technology-data-for-the-indonesian-power-sector-2024.pdf", catatan: "Nomor halaman adalah halaman PDF. Diringkas dengan kata sendiri." },
  { id: "pfs", judul: "PLTS untuk Semua: Panduan Praktis Implementasi Listrik Tenaga Surya (ISBN 978-634-7864-11-6)", penerbit: "Yayasan Mitra Hijau dan Institut Teknologi Kalimantan; Azzia Karya Bersama", tahun: 2026, url: null, catatan: "Buku berhak cipta. Diringkas dengan kata sendiri beserta halaman PDF, tidak disalin." },
  { id: "k264", judul: "Keputusan Menteri ESDM Nomor 264.K/EK.01/MEM.E/2026 tentang Pedoman Pelaksanaan Pembelian Tenaga Listrik dari Pembangkit Listrik Tenaga Hibrida", penerbit: "Kementerian ESDM", tahun: 2026, url: null, catatan: "Salinan sesuai aslinya, 7 halaman." },
  { id: "gsa", judul: "Global Solar Atlas 2.0, data jangka panjang", penerbit: "World Bank Group dan ESMAP, data Solargis", tahun: 2026, url: "https://globalsolaratlas.info/" },
  { id: "power", judul: "NASA POWER, klimatologi radiasi permukaan", penerbit: "NASA Langley Research Center", tahun: 2026, url: "https://power.larc.nasa.gov/" },
];
const REG = ["permen-esdm-2-2024", "perpres-112-2022", "uu-21-2014", "permen-esdm-19-2025", "permen-esdm-5-2025", "pp-28-2025"];   // dirujuk sebagai ["reg:<id>"]
const R = (id) => ["reg:" + id];

// alat: alat /hitung untuk cek kelayakan; izin: jenis alur di izin_kontrak.json; panduan: panduan langkah umum di /panduan;
// biaya: kunci hitung_asumsi.json; dok: alat yang daftar dokumennya dipakai sebagai kebutuhan data.
const ENERGI = [
  {
    id: "surya", ikon: "tek-surya", halaman: "/surya", izin: "surya", alat: ["plts-rumah", "plts-usaha", "plts-darat"], dok: ["plts-rumah", "plts-darat"], panduan: ["plts-rumah", "plts-usaha", "izin-ipp"],
    nama: ["Surya", "Solar"], ringkas: ["PLTS atap rumah dan usaha sampai PLTS darat yang menjual ke PLN.", "Rooftop solar for homes and businesses up to ground-mounted plants selling to PLN."],
    rumus: ["Produksi setahun = kapasitas (kWp) x hasil per kWp di lokasi (Global Solar Atlas) x koreksi arah dan bayangan. PLTS darat memakai radiasi bidang miring dikali rantai rugi: suhu sel, kotor, bayangan, kabel, inverter, pemangkasan, sisi AC, ketersediaan. Hemat = listrik yang terpakai sendiri x tarif; listrik yang diekspor tidak dihargai.", "Annual output = capacity (kWp) x specific yield at the site (Global Solar Atlas) x orientation and shading correction. Ground-mounted plants use tilted irradiation times a loss chain: cell temperature, soiling, shading, cabling, inverter, clipping, AC side, availability. Savings = self-consumed energy x tariff; exported energy is not credited."],
    syarat: [
      b("Ada tagihan atau catatan pemakaian listrik 12 bulan terakhir.", "You have the last 12 months of electricity bills or usage records.", P("49-50")),
      b("Atap atau lahan bebas bayangan pada siang hari dan strukturnya kuat menahan beban panel.", "The roof or land is free of midday shading and the structure can carry the panels.", P("59")),
      b("Untuk PLTS atap di jaringan PLN: paham bahwa pemasangan mengikuti kuota dan listrik ekspor tidak mengurangi tagihan.", "For rooftop solar on the PLN grid: you know installs follow a quota and exports do not reduce the bill.", R("permen-esdm-2-2024"), P("20-21")),
      b("Sebagian besar pemakaian terjadi siang hari, atau ada rencana baterai.", "Most consumption happens in daytime, or a battery is planned.", ["alat:plts-rumah"]),
    ],
    langkah: [
      b("Ukur atau kumpulkan profil beban, lalu tentukan kapasitas dari beban siang, daya tersambung, dan luas atap.", "Measure or collect the load profile, then size the system from daytime load, connected capacity and roof area.", P("49-50")),
      b("Periksa bayangan dan kekuatan atap sebelum memilih tata letak.", "Check shading and roof strength before choosing a layout.", P("59")),
      b("Untuk PLTS atap, ajukan permohonan ke pemegang izin wilayah usaha pada periode pendaftaran. Kapasitas dihitung dari total inverter.", "For rooftop solar, apply to the business-area holder during the registration window. Capacity is counted from total inverter rating.", P("94-95"), R("permen-esdm-2-2024")),
      b("Uji dan periksa instalasi sebelum operasi, lalu urus sertifikat laik operasi.", "Test and inspect the installation before operation, then obtain the operation-worthiness certificate.", P("109")),
    ],
    risiko: [
      b("Kuota PLTS atap per sistem kelistrikan bisa habis; listrik yang tidak terpakai sendiri tidak dihargai.", "Rooftop quota per power system can run out; energy not self-consumed is not credited.", R("permen-esdm-2-2024"), P("99")),
      b("Produksi turun karena suhu, debu, bayangan, dan rugi kabel serta inverter. Rasio kinerja yang lazim di bawah 100 persen.", "Output drops with heat, dust, shading and cable and inverter losses. Typical performance ratio is below 100 percent.", P("60")),
      b("Daya modul menyusut tiap tahun dan inverter perlu diganti sekali atau dua kali selama umur sistem.", "Module power degrades each year and inverters need replacing once or twice over the system life.", P("61"), T("57")),
      b("PLTS yang menjual ke PLN harus masuk rencana PLN dan memakai harga patokan tertinggi sebagai batas, bukan harga pasti.", "Plants selling to PLN must be in PLN's plan and use the ceiling benchmark price as a limit, not a fixed price.", R("perpres-112-2022")),
    ],
    pemeliharaan: [
      b("Bersihkan panel secara berkala pada pagi sebelum matahari tinggi atau sore hari.", "Clean panels regularly in the early morning or late afternoon.", P("113-120")),
      b("Periksa sambungan, kabel, proteksi, dan pentanahan menurut jadwal tiga bulanan dan tahunan.", "Inspect connections, cabling, protection and earthing on quarterly and annual schedules.", P("118-120")),
      b("Pantau produksi dan rasio kinerja; penurunan mendadak menandakan modul kotor, rusak, atau inverter bermasalah.", "Monitor output and performance ratio; a sudden drop signals dirty or faulty modules or an inverter problem.", P("109")),
      b("Simpan dokumen garansi modul, inverter, dan pemasangan; masa garansinya berbeda-beda.", "Keep module, inverter and workmanship warranties; their terms differ.", P("116")),
      b("Pemeliharaan PLTS sederhana karena tidak ada bagian bergerak selain pelacak matahari.", "Solar maintenance is simple because there are no moving parts apart from trackers.", T("57")),
    ],
    biaya: [["plts_rumah_harga_kwp", "Harga pasang PLTS atap rumah", "Home rooftop installed price"], ["plts_usaha_capex", "Harga pasang PLTS atap usaha", "Business rooftop installed price"], ["plts_darat_capex", "Biaya bangun PLTS darat", "Ground-mounted plant capital cost"], ["plts_darat_opex", "Biaya operasi PLTS darat", "Ground-mounted plant operating cost"], ["plts_umur", "Umur teknis", "Technical lifetime"]],
  },
  {
    id: "angin", ikon: "angin", halaman: "/angin", izin: "umum", alat: ["pltb"], dok: ["pltb"], panduan: ["izin-ipp"],
    nama: ["Angin", "Wind"], ringkas: ["PLTB darat yang menjual listrik ke PLN.", "Onshore wind selling power to PLN."],
    rumus: ["Produksi setahun = jumlah turbin x daya turbin x faktor kapasitas x 8.760 jam. Faktor kapasitas dihitung dari sebaran kecepatan angin di tinggi poros dan kurva daya turbin, lalu dikurangi rugi bayangan antar turbin dan rugi listrik.", "Annual output = number of turbines x turbine rating x capacity factor x 8,760 hours. The capacity factor comes from the wind speed distribution at hub height and the turbine power curve, less wake and electrical losses."],
    syarat: [
      b("Ada data angin hasil ukur di lokasi paling sedikit satu tahun, di ketinggian dekat poros turbin.", "You have at least one year of on-site wind measurements near hub height.", ["alat:pltb"]),
      b("Lahan cukup luas dan terbuka; pembukaan hutan dan jarak ke permukiman sudah dipertimbangkan.", "The land is large and open enough; forest clearing and distance to homes have been considered.", T("81")),
      b("Ada jalur angkut bilah dan menara dari pelabuhan ke lokasi.", "There is a transport route for blades and towers from port to site.", ["alat:pltb"]),
      b("Jaringan PLN di dekat lokasi mampu menerima daya yang berubah-ubah.", "The nearby PLN grid can absorb variable output.", T("81")),
    ],
    langkah: [
      b("Pasang tiang ukur angin dan kumpulkan data paling sedikit satu tahun.", "Install a met mast and collect at least one year of data.", ["alat:pltb"]),
      b("Susun tata letak turbin dengan memperhitungkan kebisingan, bayangan berkedip, dan jarak antar turbin.", "Lay out turbines accounting for noise, shadow flicker and turbine spacing.", T("81")),
      b("Kerjakan studi kelayakan dan studi penyambungan jaringan, lalu ikuti pengadaan PLN.", "Do the feasibility and grid connection studies, then follow PLN procurement.", R("perpres-112-2022")),
    ],
    risiko: [
      b("Produksi mengikuti cuaca, sehingga sumbangannya ke daya pasti lebih kecil daripada pembangkit termal.", "Output follows the weather, so its contribution to firm capacity is smaller than thermal plants.", T("81")),
      b("Dampak pandangan, kebisingan, dan gangguan pada satwa bisa memicu keberatan warga.", "Visual impact, noise and effects on wildlife can trigger local objections.", T("81")),
      b("Pembukaan lahan untuk turbin dan jalan dapat menyentuh kawasan hutan.", "Clearing land for turbines and roads can affect forest areas.", T("81")),
      b("Harga patokan adalah batas tertinggi; harga hasil perundingan bisa lebih rendah.", "The benchmark price is a ceiling; the negotiated price can be lower.", R("perpres-112-2022")),
    ],
    pemeliharaan: [
      b("Biaya operasi rendah dan tanpa bahan bakar, sehingga pengeluaran tahunan relatif stabil dan dapat diperkirakan.", "Operating cost is low with no fuel, so yearly spending is relatively stable and predictable.", T("81")),
      b("Kebisingan kadang diatasi dengan menurunkan putaran atau sudut bilah, yang mengurangi produksi.", "Noise is sometimes handled by reducing rotor speed or pitch, which lowers output.", T("81")),
      b("Siapkan anggaran operasi tetap per MW per tahun seperti di tab Biaya.", "Budget a fixed operating cost per MW per year as shown in the Cost tab.", T("75")),
    ],
    biaya: [["pltb_capex", "Biaya bangun PLTB darat", "Onshore wind capital cost"], ["pltb_opex", "Biaya operasi tetap", "Fixed operating cost"], ["pltb_umur", "Umur teknis", "Technical lifetime"]],
  },
  {
    id: "air", ikon: "hidro", halaman: "/hidro", izin: "hidro", alat: ["pltmh"], dok: ["pltmh"], panduan: ["desa-komunal", "izin-ipp"],
    nama: ["Air skala kecil", "Small hydropower"], ringkas: ["Mikrohidro dan minihidro untuk desa atau dijual ke PLN.", "Micro and mini hydro for villages or for sale to PLN."],
    rumus: ["Daya = massa jenis air x gravitasi x debit rancang x tinggi jatuh bersih x efisiensi turbin dan generator. Tinggi jatuh bersih = tinggi jatuh kotor dikurangi rugi gesek pipa pesat. Produksi setahun mengikuti kurva debit, bukan debit rancang sepanjang tahun.", "Power = water density x gravity x design flow x net head x turbine and generator efficiency. Net head = gross head less penstock friction loss. Annual output follows the flow duration curve, not the design flow all year."],
    syarat: [
      b("Ada data debit hasil ukur paling sedikit satu tahun penuh, termasuk musim kemarau.", "You have at least one full year of measured flow, including the dry season.", ["alat:pltmh"]),
      b("Ada beda tinggi yang cukup antara bendung dan rumah pembangkit, dengan peta dan profilnya.", "There is enough head between intake and powerhouse, with a map and profile.", ["alat:pltmh"]),
      b("Warga dan pemilik lahan sepakat, dan pemakaian air lain di hilir tidak terganggu.", "Residents and landowners agree, and other downstream water uses are not disturbed.", T("38")),
      b("Jarak ke beban atau jaringan PLN masih terjangkau.", "The distance to load or the PLN grid is manageable.", ["alat:pltmh"]),
    ],
    langkah: [
      b("Ukur debit dan tinggi jatuh, lalu buat kurva debit setahun.", "Measure flow and head, then build a one-year flow duration curve.", ["alat:pltmh"]),
      b("Pilih debit rancang dan jenis turbin sesuai tinggi jatuh dan debit.", "Pick the design flow and turbine type for the head and flow.", ["alat:pltmh"]),
      b("Rancang bangunan sipil dengan memperhitungkan sedimen dan aliran untuk ikan serta lingkungan sungai.", "Design civil works accounting for sediment and flows for fish and the river environment.", T("38")),
      b("Urus izin pemanfaatan sumber daya air dan persetujuan lingkungan.", "Obtain the water resource use permit and environmental approval.", ["alat:pltmh"]),
    ],
    risiko: [
      b("Kemarau menurunkan produksi; saat air tidak ada, pembangkit berhenti.", "Drought cuts output; with no water the plant stops.", T("38")),
      b("Sedimen mengurangi daya tampung, mengganggu keamanan bendung, dan menurunkan produksi.", "Sediment reduces storage, affects dam safety and lowers output.", T("38")),
      b("Bendung dapat menghalangi ikan dan mengubah mutu serta aliran air.", "Weirs can block fish and change water quality and flow.", T("38")),
      b("Harga patokan adalah batas tertinggi; harga hasil perundingan bisa lebih rendah.", "The benchmark price is a ceiling; the negotiated price can be lower.", R("perpres-112-2022")),
    ],
    pemeliharaan: [
      b("Kendalikan sedimen di bendung, bak pengendap, dan saluran supaya daya tampung dan produksi terjaga.", "Control sediment at the weir, settling basin and channel to protect capacity and output.", T("38")),
      b("Pantau mutu air dan aliran di hilir sebagai bagian dari operasi.", "Monitor downstream water quality and flow as part of operation.", T("38")),
      b("Siapkan anggaran operasi tetap dan biaya per MWh seperti di tab Biaya; umur teknisnya panjang.", "Budget fixed and per-MWh operating cost as in the Cost tab; the technical lifetime is long.", T("35")),
    ],
    biaya: [["pltmh_capex", "Biaya bangun mikrohidro", "Micro hydro capital cost"], ["pltm_capex", "Biaya bangun minihidro", "Mini hydro capital cost"], ["pltmh_opex", "Biaya operasi tetap mikrohidro", "Micro hydro fixed operating cost"], ["pltmh_umur", "Umur teknis", "Technical lifetime"]],
  },
  {
    id: "panas-bumi", ikon: "panas-bumi", halaman: "/panas-bumi", izin: "panas-bumi", alat: ["pltp"], dok: ["pltp"], panduan: ["izin-ipp"],
    nama: ["Panas bumi", "Geothermal"], ringkas: ["PLTP dari wilayah kerja panas bumi, dengan risiko eksplorasi di depan.", "Geothermal power from a working area, with exploration risk up front."],
    rumus: ["Kapasitas = jumlah sumur produksi x daya per sumur. Biaya sumur eksplorasi dan produksi dikeluarkan sebelum ada pendapatan. NPV dengan risiko = peluang sumber daya terbukti x NPV proyek berhasil, dikurangi biaya eksplorasi bila gagal.", "Capacity = number of production wells x output per well. Exploration and production wells are paid for before any revenue. Risked NPV = probability of proving the resource x NPV of the successful project, less exploration cost if it fails."],
    syarat: [
      b("Lokasi berada di wilayah kerja panas bumi atau sudah ada penugasan survei.", "The site is in a geothermal working area or a survey assignment exists.", R("uu-21-2014")),
      b("Ada hasil studi geologi, geokimia, dan geofisika yang menunjukkan suhu reservoir cukup tinggi untuk listrik.", "Geology, geochemistry and geophysics studies indicate a reservoir hot enough for power.", ["alat:pltp"]),
      b("Tersedia modal untuk pengeboran eksplorasi yang bisa hilang bila sumur gagal.", "Capital is available for exploration drilling that may be lost if wells fail.", T("22")),
      b("Ada permintaan beban dasar di sistem kelistrikan setempat.", "There is base-load demand in the local power system.", T("22")),
    ],
    langkah: [
      b("Lakukan survei pendahuluan dan eksplorasi di wilayah kerja.", "Carry out preliminary survey and exploration in the working area.", R("uu-21-2014")),
      b("Bor sumur eksplorasi dan uji reservoir; kepastian baru ada sesudah sumur pertama diuji.", "Drill exploration wells and test the reservoir; certainty only comes after the first well is tested.", T("22")),
      b("Susun studi kelayakan dan rundingkan perjanjian jual beli listrik dengan PLN.", "Prepare the feasibility study and negotiate the power purchase agreement with PLN.", R("perpres-112-2022")),
      b("Bor sumur produksi dan injeksi, lalu bangun pembangkit dan pipa uap.", "Drill production and injection wells, then build the plant and steam pipelines.", ["alat:pltp"]),
    ],
    risiko: [
      b("Tidak ada kepastian berhasil sebelum sumur pertama dibor dan reservoir diuji; risiko terbesar ada di tahap awal.", "Success is not certain before the first well is drilled and the reservoir tested; the biggest risk is in the early phases.", T("22")),
      b("Biaya awal tinggi dan pendapatan baru masuk bertahun-tahun kemudian.", "Upfront cost is high and revenue only starts years later.", T("22"), ["alat:pltp"]),
      b("Reservoir terbaik sering jauh dari kota dan bisa berada di kawasan hutan.", "The best reservoirs are often far from cities and may lie in forest areas.", T("22"), ["alat:pltp"]),
      b("Uap membawa gas seperti hidrogen sulfida yang berbahaya dan harus dipantau.", "Steam carries gases such as hydrogen sulphide that are hazardous and must be monitored.", T("22")),
    ],
    pemeliharaan: [
      b("Injeksikan kembali air buangan ke reservoir supaya hampir tidak ada limbah cair.", "Reinject waste fluids into the reservoir so there is almost no liquid discharge.", T("22")),
      b("Pantau gas tak terkondensasi, terutama hidrogen sulfida, selama operasi.", "Monitor non-condensable gases, especially hydrogen sulphide, during operation.", T("22")),
      b("Ketersediaan pembangkit tinggi; siapkan anggaran operasi tetap seperti di tab Biaya.", "Plant availability is high; budget the fixed operating cost shown in the Cost tab.", T("22"), T("31")),
    ],
    biaya: [["pltp_capex", "Biaya bangun PLTP", "Geothermal plant capital cost"], ["pltp_biaya_sumur", "Biaya per sumur", "Cost per well"], ["pltp_opex", "Biaya operasi tetap", "Fixed operating cost"], ["pltp_umur", "Umur teknis", "Technical lifetime"]],
  },
  {
    id: "bioenergi", ikon: "bioenergi", halaman: "/bioenergi", izin: "bioenergi", alat: ["biogas", "biomassa"], dok: ["biogas", "biomassa"], panduan: ["izin-ipp"],
    nama: ["Bioenergi dan biogas", "Bioenergy and biogas"], ringkas: ["Biogas dari limbah ternak atau pabrik, dan pembangkit biomassa.", "Biogas from livestock or mill waste, and biomass power."],
    rumus: ["Biogas: gas per hari = bahan per hari x hasil gas per satuan bahan; listrik = gas x kadar metana x nilai kalor metana x efisiensi mesin. Biomassa: listrik = bahan x nilai kalor x efisiensi pembangkit; kebutuhan bahan dihitung dari kapasitas dan jam operasi.", "Biogas: gas per day = feedstock per day x gas yield per unit; power = gas x methane share x methane heating value x engine efficiency. Biomass: power = fuel x heating value x plant efficiency; fuel need follows capacity and operating hours."],
    syarat: [
      b("Pasokan bahan ada sepanjang tahun, dengan catatan jumlah ternak atau olahan pabrik.", "Feedstock is available all year, with records of livestock numbers or mill throughput.", T("192"), ["alat:biogas"]),
      b("Sudah ada uji laboratorium: potensi metana untuk biogas, nilai kalor dan kadar air untuk biomassa.", "Lab tests exist: methane potential for biogas, heating value and moisture for biomass.", ["alat:biogas"], ["alat:biomassa"]),
      b("Ada pemakai gas, panas, atau listrik di dekat lokasi, atau jaringan PLN untuk menjual.", "There is a user of gas, heat or power nearby, or a PLN grid to sell to.", ["alat:biogas"]),
      b("Bahan tidak bersaing dengan pangan atau pemakaian lain yang sudah berjalan.", "The feedstock does not compete with food or other established uses.", T("192")),
    ],
    langkah: [
      b("Petakan sumber bahan, jarak angkut, dan musimnya.", "Map feedstock sources, haul distance and seasonality.", ["alat:biomassa"]),
      b("Uji bahan di laboratorium sebelum memilih teknologi dan ukuran.", "Test the feedstock in a lab before choosing technology and size.", ["alat:biogas"]),
      b("Amankan kontrak pasokan jangka panjang sebelum membangun.", "Secure long-term supply contracts before building.", ["alat:biomassa"]),
      b("Urus persetujuan lingkungan; untuk penjualan ke PLN ikuti pengadaan PLN.", "Obtain environmental approval; for sales to PLN follow PLN procurement.", R("perpres-112-2022")),
    ],
    risiko: [
      b("Ketersediaan bahan bergantung lokasi dan bersaing dengan pemakaian lain seperti industri dan memasak.", "Feedstock availability depends on location and competes with other uses such as industry and cooking.", T("192")),
      b("Biomassa dari kebun energi hanya netral karbon bila tanamannya tumbuh kembali.", "Biomass from energy plantations is only carbon neutral if the crops grow back.", T("193")),
      b("Metana dapat lolos dari digester biogas bila tidak dijaga.", "Methane can slip from a biogas digester if not managed.", T("217")),
      b("Harga bahan naik bila pembeli bertambah, sehingga biaya operasi sulit dipastikan.", "Feedstock prices rise as buyers multiply, making operating cost hard to fix.", ["alat:biomassa"]),
    ],
    pemeliharaan: [
      b("Jaga pasokan dan mutu bahan setiap hari; digester perlu masukan yang ajek.", "Keep feedstock supply and quality steady every day; digesters need consistent input.", ["alat:biogas"]),
      b("Periksa kebocoran gas dan kelola lumpur keluaran sebagai pupuk.", "Check for gas leaks and manage digestate as fertiliser.", T("217")),
      b("Siapkan anggaran operasi tetap dan biaya per MWh seperti di tab Biaya.", "Budget fixed and per-MWh operating cost as in the Cost tab.", T("185"), T("215")),
    ],
    biaya: [["pltbg_capex", "Biaya bangun pembangkit biogas", "Biogas plant capital cost"], ["pltbg_opex", "Biaya operasi tetap biogas", "Biogas fixed operating cost"], ["pltbm_capex", "Biaya bangun pembangkit biomassa", "Biomass plant capital cost"], ["pltbm_opex", "Biaya operasi tetap biomassa", "Biomass fixed operating cost"]],
  },
  {
    id: "laut", ikon: "kapal", halaman: "/energi-laut", izin: null, alat: [], dok: [], panduan: ["izin-ipp"], laut: true,
    nama: ["Energi laut", "Ocean energy"], ringkas: ["Ombak dan arus laut. Masih tahap percontohan, jadi cek berupa daftar periksa.", "Waves and tidal currents. Still at pilot stage, so the check is a checklist."],
    rumus: ["Belum ada alat hitung energi laut di sini karena belum ada pembangkit komersial di Indonesia untuk dijadikan patokan. Cek di bawah berupa daftar periksa. Angka biaya di tab Biaya berasal dari kajian internasional yang dirangkum di halaman Energi laut.", "There is no ocean energy calculator here yet because Indonesia has no commercial plant to benchmark against. The check below is a checklist. Cost figures in the Cost tab come from international studies summarised on the Ocean energy page."],
    syarat: [
      b("Ada data ombak atau arus hasil ukur di lokasi paling sedikit satu tahun.", "You have at least one year of measured wave or current data at the site.", ["laut:tindakan"]),
      b("Tujuannya percontohan atau mengganti diesel di pulau, bukan listrik murah untuk jaringan besar.", "The goal is a pilot or replacing diesel on an island, not cheap power for a large grid.", ["laut:penilaian"]),
      b("Dampak pada pelayaran, perikanan, dan biota laut sudah dipetakan.", "Effects on shipping, fisheries and marine life have been mapped.", T("104")),
      b("Sudah dibandingkan dengan surya berbaterai untuk lokasi yang sama.", "It has been compared with solar plus battery for the same site.", ["laut:penilaian"]),
    ],
    langkah: [], risiko: [
      b("Teknologinya masih tahap awal, sehingga kelayakan komersial harus dinilai kasus per kasus.", "The technology is at an early stage, so commercial viability must be judged case by case.", T("104")),
      b("Biaya awal tinggi dan produksinya sulit diatur mengikuti permintaan.", "Upfront cost is high and output is hard to regulate against demand.", T("104")),
      b("Dampak lingkungan bergantung lokasi: perubahan arus dan pasang, biota, perikanan, pariwisata, dan alur pelayaran.", "Environmental impact depends on location: changes in currents and tides, biodiversity, fisheries, tourism and shipping lanes.", T("104")),
    ],
    pemeliharaan: [
      b("Perangkat di laut terkena korosi, penempelan biota, dan badai; perawatannya memerlukan kapal.", "Devices at sea face corrosion, biofouling and storms; maintenance needs service vessels.", ["laut:lingkungan"]),
      b("Ukur kebisingan dan pantau biota sebelum pemasangan dan selama operasi.", "Measure noise and monitor marine life before installation and during operation.", ["laut:lingkungan"]),
    ],
    biaya: [],
  },
  {
    id: "hibrida", ikon: "desa", halaman: "/desa-energi", izin: "umum", alat: ["desa-mandiri", "tarif"], dok: ["desa-mandiri"], panduan: ["desa-komunal", "izin-ipp"],
    nama: ["Hibrida", "Hybrid"], ringkas: ["Gabungan surya, baterai, dan pembangkit lain untuk desa, pulau, dan pengganti diesel.", "Solar, battery and other plants combined for villages, islands and diesel replacement."],
    rumus: ["Alat listrik desa mencocokkan beban tiap jam dengan surya, baterai, dan genset, lalu menghitung jam padam, solar terpakai, dan iuran impas. Alat harga patokan memakai Keputusan Menteri ESDM 264/2026: harga patokan tertinggi = angka Lampiran I x faktor lokasi F; terendah = 0,8 x tertinggi.", "The village power tool matches hourly load with solar, battery and genset, then computes outage hours, diesel used and break-even fee. The benchmark price tool uses Minister of Energy Decree 264/2026: ceiling = Appendix I figure x location factor F; floor = 0.8 x ceiling."],
    syarat: [
      b("Daerahnya punya potensi energi terbarukan setempat.", "The area has local renewable potential.", K("2")),
      b("Biaya pokok pembangkitan setempat jauh di atas biaya pokok nasional.", "Local generation cost of supply is far above the national figure.", K("2")),
      b("Ada hambatan infrastruktur dan pengiriman bahan bakar minyak ke lokasi.", "There are infrastructure and fuel delivery constraints at the site.", K("2")),
      b("Pembangkit diesel yang ada sudah tua atau boros.", "The existing diesel plant is old or inefficient.", K("2")),
    ],
    langkah: [
      b("Ukur beban harian desa atau pulau sebelum memilih ukuran surya, baterai, dan genset.", "Measure the village or island daily load before sizing solar, battery and genset.", ["alat:desa-mandiri"]),
      b("Tentukan gabungan pembangkit dan porsi energi terbarukan; harga patokan berbeda menurut gabungan, kapasitas, dan porsi itu.", "Choose the plant combination and renewable share; the benchmark price differs by combination, capacity and share.", K("4-6")),
      b("Hitung harga patokan tertinggi dan terendah dengan faktor lokasi wilayahnya.", "Compute ceiling and floor benchmark prices with the region's location factor.", K("7")),
      b("Ikuti pengadaan PLN atau pemegang wilayah usaha setempat.", "Follow procurement by PLN or the local business-area holder.", R("permen-esdm-19-2025"), K("3")),
    ],
    risiko: [
      b("Harga patokan adalah batas atas dan bawah menurut peraturan, bukan harga kontrak.", "Benchmark prices are regulatory upper and lower bounds, not a contract price.", K("3")),
      b("Tanpa genset tidak ada cadangan saat hujan berhari-hari; dengan genset, biaya solar tetap ada.", "Without a genset there is no backup in long rainy spells; with one, diesel cost remains.", ["alat:desa-mandiri"]),
      b("Baterai menua lebih cepat bila sering diisi berlebih atau dikosongkan terlalu dalam.", "Batteries age faster when repeatedly overcharged or deeply discharged.", T("257")),
      b("Iuran warga bisa di bawah iuran impas, sehingga perlu hibah atau anggaran daerah.", "Resident fees may fall below break-even, so grants or local budget are needed.", ["alat:desa-mandiri"]),
    ],
    pemeliharaan: [
      b("Tetapkan pengelola dan iuran yang menutup biaya operasi serta penggantian baterai.", "Set up an operator and fees that cover operation and battery replacement.", ["alat:desa-mandiri"]),
      b("Rawat genset cadangan dan sediakan bahan bakarnya; mesin diesel modular sehingga sebagian unit tetap bisa jalan saat perawatan.", "Maintain the backup genset and keep fuel in stock; diesel engines are modular so some units can run during maintenance.", T("223")),
      b("Ikuti butir pemeliharaan surya dan penyimpanan untuk komponennya.", "Follow the solar and storage maintenance points for those components.", P("113-120"), T("257")),
    ],
    biaya: [["plts_darat_capex", "Biaya bangun PLTS", "Solar plant capital cost"], ["bess_capex", "Biaya baterai", "Battery cost"], ["pltd_capex", "Biaya bangun PLTD", "Diesel plant capital cost"], ["harga_solar_industri", "Harga solar industri", "Industrial diesel price"]],
  },
  {
    id: "penyimpanan", ikon: "baterai", halaman: "/baterai-ev", izin: null, alat: ["baterai"], dok: ["baterai"], panduan: [],
    nama: ["Penyimpanan", "Storage"], ringkas: ["Baterai untuk memotong beban puncak, cadangan padam, dan menyimpan listrik surya.", "Batteries for peak shaving, outage backup and storing solar power."],
    rumus: ["Kapasitas terpakai = kapasitas terpasang x kedalaman pengosongan x efisiensi pulang-pergi. Hemat = energi yang digeser dari waktu puncak x selisih tarif, ditambah biaya daya puncak yang terhindar. Modul diganti saat siklus atau umur kalender habis.", "Usable capacity = installed capacity x depth of discharge x round-trip efficiency. Savings = energy shifted out of peak hours x tariff spread, plus avoided peak demand charge. Modules are replaced when cycles or calendar life run out."],
    syarat: [
      b("Ada profil beban per 15 menit atau per jam, bukan hanya tagihan bulanan.", "You have a 15-minute or hourly load profile, not just monthly bills.", ["alat:baterai"]),
      b("Tujuannya jelas: memotong puncak, cadangan padam, atau menyimpan kelebihan surya.", "The purpose is clear: peak shaving, outage backup or storing surplus solar.", ["alat:baterai"]),
      b("Ada ruang berpendingin dan rencana proteksi kebakaran.", "There is a cooled space and a fire protection plan.", T("257"), ["alat:baterai"]),
      b("Tarif Anda membedakan waktu puncak atau mengenakan biaya daya, atau padam sering terjadi.", "Your tariff has peak hours or a demand charge, or outages are frequent.", ["alat:baterai"]),
    ],
    langkah: [
      b("Rekam profil beban, lalu tentukan daya dan lama pengosongan yang dibutuhkan.", "Record the load profile, then set the power and discharge duration needed.", ["alat:baterai"]),
      b("Pilih baterai dengan sistem manajemen yang mencegah pengisian berlebih dan pengosongan terlalu dalam.", "Choose a battery with a management system that prevents overcharge and deep discharge.", T("257")),
      b("Siapkan diagram satu garis, proteksi kebakaran, dan persetujuan sambungan sebelum operasi.", "Prepare the single-line diagram, fire protection and connection approval before operation.", ["alat:baterai"]),
    ],
    risiko: [
      b("Bahan elektroda rusak bila sering diisi berlebih dan dikosongkan terlalu dalam; sistem manajemen baterai mengurangi masalah ini.", "Electrode materials degrade with repeated overcharge and deep discharge; a battery management system mitigates this.", T("257")),
      b("Siklus terus-menerus memendekkan umur baterai.", "Continuous cycling shortens battery life.", T("257")),
      b("Panas berlebih dapat memicu pelepasan energi tak terkendali; pendinginan dan proteksi kebakaran wajib ada.", "Excess heat can trigger thermal runaway; cooling and fire protection are essential.", T("257")),
      b("Sebagian baterai memuat kobalt dan nikel yang beracun sehingga harus didaur ulang dengan benar.", "Some batteries contain toxic cobalt and nickel and must be properly recycled.", T("258")),
    ],
    pemeliharaan: [
      b("Modul litium tidak memerlukan perawatan khusus, sehingga biaya operasinya terbatas.", "Lithium modules need no particular maintenance, so operating cost is contained.", T("256")),
      b("Jaga pendinginan tetap bekerja; listrik untuk pendingin bisa cukup besar.", "Keep cooling working; the power it uses can be sizeable.", T("257")),
      b("Pantau sisa kapasitas dan rencanakan penggantian modul serta daur ulangnya.", "Track remaining capacity and plan module replacement and recycling.", T("257"), T("258")),
    ],
    biaya: [["bess_capex", "Biaya baterai skala besar", "Utility-scale battery cost"], ["baterai_harga_kwh", "Harga baterai untuk pelanggan", "Customer-side battery price"], ["bess_opex", "Biaya operasi tetap", "Fixed operating cost"], ["baterai_umur", "Umur teknis", "Technical lifetime"]],
  },
];

export function bangun() {
  const asumsi = J("hitung_asumsi.json"), panduan = new Map(J("panduan.json").panduan.map((p) => [p.id, p])), reg = new Map(J("regulasi.json").baris.map((r) => [r.id, r])), laut = J("energi_laut.json");
  const galat = [];
  for (const id of REG) if (!reg.has(id)) galat.push("regulasi " + id);
  const dua = ([id, en]) => ({ id, en });
  const energi = ENERGI.map((e) => {
    const teks = Object.fromEntries([...new Set([...e.alat, ...e.dok])].map((a) => [a, J(`hitung/${a}.json`)]));
    const data = e.dok.flatMap((a) => { const id = teks[a].id.dokumen.split("|"), en = teks[a].en.dokumen.split("|"); return id.map((x, i) => b(x, en[i] ?? x, ["alat:" + a])); });
    const unik = data.filter((x, i) => data.findIndex((y) => y.t.id === x.t.id) === i);
    for (const [k] of e.biaya) if (!asumsi.asumsi[k]) galat.push(`${e.id}: asumsi ${k}`);
    for (const p of e.panduan) if (!panduan.has(p)) galat.push(`${e.id}: panduan ${p}`);
    const keluar = {
      id: e.id, ikon: e.ikon, halaman: e.halaman, nama: dua(e.nama), ringkas: dua(e.ringkas),
      cek: { alat: e.alat, rumus: dua(e.rumus), syarat: e.syarat },
      data: unik, langkah: e.langkah, panduan: e.panduan.map((p) => ({ id: p, judul: panduan.get(p)?.judul })),
      izin: { jenis: e.izin, butir: [] }, biaya: { asumsi: e.biaya.map(([kunci, id, en]) => ({ kunci, nama: { id, en } })), butir: [] },
      risiko: e.risiko, pemeliharaan: e.pemeliharaan,
    };
    if (e.laut) {
      keluar.data = [b("Data ombak atau arus hasil ukur paling sedikit satu tahun", "At least one year of measured wave or current data", ["laut:tindakan"]), b("Data hidro-oseanografi dan sosial untuk persetujuan ruang laut", "Hydro-oceanographic and social data for the marine space approval", ["laut:izin"]), b("Rona awal kebisingan dan biota laut", "Baseline noise and marine life survey", ["laut:lingkungan"])];
      keluar.langkah = laut.tindakan.swasta.map((x) => b(x.isi.id, x.isi.en, ["laut:tindakan"]));
      keluar.izin.butir = laut.izin.map((x) => b(`${x.nama.id} (${x.instansi.id}). ${x.ket.id}`, `${x.nama.en} (${x.instansi.en}). ${x.ket.en}`, ["laut:izin"]));
      keluar.biaya.butir = laut.biaya.map((x) => b(x.catatan.id, x.catatan.en, ["laut:biaya"]));
    }
    if (e.id === "hibrida") keluar.izin.butir = [b("Pembelian listrik dari pembangkit hibrida oleh PLN memakai harga patokan tertinggi dan terendah menurut jenis, kapasitas, dan faktor lokasi.", "PLN purchases from hybrid plants use ceiling and floor benchmark prices by type, capacity and location factor.", K("3"))];
    if (e.id === "penyimpanan") keluar.izin.butir = [b("Baterai di sisi pelanggan mengikuti ketentuan instalasi dan sambungan PLN: persetujuan sambungan dan sertifikat laik operasi. Tidak ada alur izin pembangkit tersendiri di data izin situs ini.", "Customer-side batteries follow PLN installation and connection rules: connection approval and the operation-worthiness certificate. This site's permit data has no separate generation permit flow for them.", ["alat:baterai"])];
    for (const bag of ["syarat", "langkah", "risiko", "pemeliharaan"]) { const n = (bag === "syarat" ? keluar.cek.syarat : keluar[bag]).length; if (n < 2) galat.push(`${e.id}: ${bag} ${n}`); }
    return keluar;
  });
  const idSumber = new Set(SUMBER.map((s) => s.id));
  const semuaButir = energi.flatMap((e) => [...e.cek.syarat, ...e.data, ...e.langkah, ...e.izin.butir, ...e.biaya.butir, ...e.risiko, ...e.pemeliharaan]);
  for (const x of semuaButir) {
    if (!x.s.length) galat.push("tanpa sumber: " + x.t.id);
    for (const [s] of x.s) if (!(idSumber.has(s) || /^(alat|laut|reg):/.test(s))) galat.push("sumber tak dikenal " + s);
    if (/[\u2013\u2014\u00b7]|\bEBT\b/.test(x.t.id + x.t.en)) galat.push("tanda atau istilah terlarang: " + x.t.id);
  }
  if (galat.length) throw new Error("panduan_energi:\n" + galat.join("\n"));
  return {
    lapis: "publik", dibangun_pada: TGL, jumlah: energi.length,
    penafian: { id: "Panduan ini informasi umum dan perkiraan awal, bukan studi kelayakan, nasihat hukum, atau nasihat keuangan. Periksa peraturan yang berlaku dan data lokasi Anda sendiri.", en: "This guide is general information and a first estimate, not a feasibility study or legal or financial advice. Check current regulations and your own site data." },
    energi,
    regulasi: REG.map((id) => ({ id, nama: labelReg(reg.get(id)), judul: reg.get(id).judul })),
    sumber: SUMBER,
    // K-4: kalkulator surya terhadap acuan luar; angkanya dikunci di tests/hitung_surya_acuan.test.mjs
    periksa_surya: {
      tanggal: TGL,
      butir: [
        b("Hasil per kWp dan radiasi yang dipakai alat sama dengan Global Solar Atlas pada lima titik yang diperiksa ulang (Jakarta, Denpasar, Kupang, Medan, Jayapura): selisih di bawah 1 persen.", "The specific yield and irradiation used by the tools match Global Solar Atlas at five rechecked points (Jakarta, Denpasar, Kupang, Medan, Jayapura): differences under 1 percent.", ["gsa"]),
        b("Radiasi mendatar NASA POWER di lima titik itu berbeda 2 persen lebih rendah sampai 7 persen lebih tinggi dari Global Solar Atlas. Selisih ini wajar karena petak NASA POWER jauh lebih kasar; alat tetap memakai Global Solar Atlas.", "NASA POWER horizontal irradiation at those five points is 2 percent lower to 7 percent higher than Global Solar Atlas. This is expected because NASA POWER cells are much coarser; the tools keep Global Solar Atlas.", ["power"], ["gsa"]),
        b("Rasio kinerja PLTS darat dari rantai rugi alat 81,5 sampai 82,9 persen di 37 provinsi dataran rendah, berada di rentang 78 sampai 83 persen menurut buku panduan, dan 84,5 persen di Papua Pegunungan yang sejuk. Angka ini 2 sampai 4 persen di atas rasio hasil per kWp terhadap radiasi bidang miring Global Solar Atlas, sehingga produksi PLTS darat di alat lebih tinggi sebesar itu. Nilai tiap rugi dapat diubah di mode rinci.", "The ground-mounted loss chain gives a performance ratio of 81.5 to 82.9 percent in the 37 lowland provinces, inside the handbook range of 78 to 83 percent, and 84.5 percent in cool Highland Papua. This is 2 to 4 percent above the Global Solar Atlas ratio of specific yield to tilted irradiation, so ground-mounted output in the tool is higher by that much. Each loss value can be changed in detailed mode.", P("60"), ["gsa"]),
        b("Mesin arus kas menghasilkan angka yang sama dengan contoh 100 kWp di buku panduan: NPV, IRR 14,84 persen, balik modal 6,34 tahun, biaya listrik teratakan Rp965 per kWh terpakai, serta skenario kredit dengan DSCR 1,14.", "The cash-flow engine reproduces the handbook's 100 kWp example: NPV, IRR 14.84 percent, payback 6.34 years, levelised cost of Rp965 per kWh used, and the loan scenario with DSCR 1.14.", P("86-88")),
        b("Dengan isian yang sama, alat PLTS usaha memberi IRR 16,0 persen dan balik modal 5,9 tahun, lebih baik dari buku. Penyebabnya anggapan yang berbeda dan terlihat di alat: umur teknis 27 tahun, biaya operasi tidak dinaikkan 3 persen per tahun, penggantian inverter dihitung, dan porsi terpakai sendiri dihitung dari beban per jam, bukan dipatok 95 persen.", "With the same inputs the business rooftop tool gives IRR 16.0 percent and payback 5.9 years, better than the handbook. The cause is different, visible assumptions: 27-year technical life, operating cost not escalated 3 percent a year, inverter replacement included, and self-consumption computed from hourly load rather than fixed at 95 percent.", P("86-87"), T("57")),
      ],
    },
    celah: [
      "Energi laut belum punya alat hitung; ceknya berupa daftar periksa.",
      "PVGIS tidak dapat diakses pada 25 Des 2026 (layanan ditutup sementara), jadi pembanding radiasi kedua memakai NASA POWER.",
      "Butir langkah dan pemeliharaan adalah ringkasan; rancangan rinci tetap memerlukan perencana bersertifikat.",
    ],
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const d = bangun();
  writeFileSync(new URL("../../public/data/panduan_energi.json", import.meta.url), JSON.stringify(d) + "\n");
  console.log("panduan_energi.json", d.jumlah, "energi");
}
