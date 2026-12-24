/* Kendaraan listrik (armada) dan SPKLU. Murni. Satuan: energi kWh, daya kW, jarak km, BBM liter, uang Rp; "persen" 0..100.
   Armada: biaya per km EV dibanding bensin, jumlah pengisi daya dari jam isi yang tersedia, hemat per tahun.
   SPKLU: pendapatan = kWh terjual x tarif jual + biaya layanan per sesi (50 kW ke atas); sesi impas dicari dari NPV
   yang linear terhadap jumlah sesi. Tanpa pajak penghasilan. Baterai armada diganti tiap `ganti_tahun` (kalender saja;
   ponytail: tambah batas siklus bila jarak harian sangat jauh). Batas fisik: motor hanya diisi sampai 7 kW; satu pengisi dipakai paling lama 18 jam sehari. */
import { arusKas } from "../uang.js";

export const JAM_PAKAI_MAKS = 18;
/* kode provinsi -> sistem faktor emisi (asumsi faktor_emisi_grid_<sistem>), menurut data/sistem_pln.json */
const SISTEM_EMISI = {
  31: "jawa_bali", 32: "jawa_bali", 33: "jawa_bali", 34: "jawa_bali", 35: "jawa_bali", 36: "jawa_bali", 51: "jawa_bali",
  52: "lombok", 53: "timor", 61: "kalbar", 62: "kalseltengtimra", 63: "kalseltengtimra", 64: "kalseltengtimra", 65: "kalseltengtimra",
  71: "sulbagut", 72: "sulbagut", 75: "sulbagut", 73: "sulbagsel", 74: "sulbagsel", 76: "sulbagsel", 81: "ambon", 82: "halmahera",
  91: "jayapura", 92: "manokwari", 93: "merauke", 94: "nabire", 95: "wamena", 96: "sorong",
};
export const kunciEmisi = (prov) => "faktor_emisi_grid_" + (SISTEM_EMISI[prov] ?? (prov < "30" ? "sumatera" : "jawa_bali"));
const tambahRugi = (kwh, rugi) => kwh * (1 + rugi / 100);

/** Jam mengisi satu kendaraan dan jumlah pengisi untuk armada (satu pengisi dipakai bergantian dalam jendela isi). */
export function pengisiArmada({ jumlah, kwhKendaraan, daya, jamIsi }) {
  const jam = kwhKendaraan / daya;
  if (jam > jamIsi + 1e-9) return { jam, pengisi: null };
  const perPengisi = jam > 0 ? Math.max(1, Math.floor(jamIsi / jam + 1e-9)) : jumlah;
  return { jam, pengisi: Math.ceil(jumlah / perPengisi) };
}

export function hitung(m, D) {
  const A = (k) => D.asumsi(k).nilai;
  const rugi = A("ev_rugi_isi"), pasang = A("spklu_pemasangan") / 100, sewa = A("spklu_sewa_opex") / 100;
  const daya = Number(m.daya_pengisi), umur = Math.round(m.umur), naik = m.naik / 100, faktor = (y) => (1 + naik) ** (y - 1);
  const skema = m.porsi_utang > 0 ? { utang: m.porsi_utang / 100, bunga: m.bunga / 100, tenor: m.tenor } : {};
  const diskonto = m.diskonto / 100;
  const rancanganPengisi = (n) => [
    { id: "pengisi", jumlah: n, satuan: "unit", nilai: `${daya} kW`, ket: daya >= 50 ? "ket.pengisi_dc" : "ket.pengisi_ac" },
    { id: "daya", jumlah: Math.ceil((n * daya) / 0.9), satuan: "kVA", nilai: null, ket: "ket.daya" },
    { id: "proteksi", jumlah: n, satuan: "set", nilai: null, ket: "ket.proteksi" },
  ];

  if (m.mode === "spklu") {
    const jamSesi = m.kwh_sesi / daya;
    if (m.sesi_hari * jamSesi > JAM_PAKAI_MAKS + 1e-9) return { tolak: [{ isian: "sesi_hari", kunci: "tolak.sesi" }] };
    const layanan = daya >= 150 ? A("spklu_biaya_ultrafast") : daya >= 50 ? A("spklu_biaya_fast") : 0;
    const capexBaris = [
      { id: "pengisi", nilai: m.pengisi * m.harga_pengisi, asumsi: "spklu_capex_sedang" },
      { id: "pasang", nilai: m.pengisi * m.harga_pengisi * pasang, asumsi: "spklu_pemasangan" },
    ];
    const capex = capexBaris.reduce((s, b) => s + b.nilai, 0), tetap = capex * sewa;
    const tahunan = (sesiHari) => {
      const sesi = m.pengisi * sesiHari * 365, terjual = sesi * m.kwh_sesi;
      return { sesi, terjual, pendapatan: terjual * m.tarif_jual + sesi * layanan, listrik: tambahRugi(terjual, rugi) * m.tarif_beli };
    };
    const kas = (s) => {
      const t = tahunan(s);
      return arusKas({ capex, umur, skema, diskonto, kwh: t.terjual, opexTahun: (y) => tetap + t.listrik * faktor(y), manfaatTahun: (y) => t.pendapatan * faktor(y) });
    };
    const t = tahunan(m.sesi_hari), { arus, ukuran } = kas(m.sesi_hari);
    const nol = kas(0).ukuran.npv, satu = kas(1).ukuran.npv;
    const impas = satu > nol ? Math.max(0, -nol / (satu - nol)) : null;
    // grafik memakai nilai tahunan yang diratakan, supaya titik potongnya sama dengan sesi impas
    const nilaiKini = (f) => Array.from({ length: umur }, (_, i) => f(i + 1) / (1 + diskonto) ** (i + 1)).reduce((s, x) => s + x, 0);
    const pvSatu = nilaiKini(() => 1), rata = nilaiKini(faktor) / pvSatu, modalTetap = -nol / pvSatu;
    const xSesi = [1, 2, 4, 6, 8, 12, 16, 20].filter((s) => s * jamSesi <= JAM_PAKAI_MAKS);
    const x = xSesi.length ? xSesi : [m.sesi_hari];
    const peringatan = [{ kunci: "ingat.tarif_spklu", nilai: {} }, { kunci: "ingat.pajak", nilai: {} }];
    if (impas == null) peringatan.push({ kunci: "ingat.rugi_sesi", nilai: {} });
    else if (impas * jamSesi > JAM_PAKAI_MAKS) peringatan.push({ kunci: "ingat.impas_mustahil", nilai: {} });
    return {
      tolak: [],
      utama: [
        { id: "margin", nilai: t.pendapatan - t.listrik - tetap, satuan: "Rp" },
        { id: "impas", nilai: impas, satuan: "sesi/hari" },
        { id: "capex", nilai: capex, satuan: "Rp" },
        { id: "balik", nilai: ukuran.balik, satuan: "tahun" },
      ],
      rancangan: [...rancanganPengisi(m.pengisi), { id: "jam", jumlah: m.sesi_hari * jamSesi, satuan: "jam/hari", nilai: null, ket: "ket.jam" }],
      produksi: null,
      capex: { total: capex, baris: capexBaris },
      opex: { total: tetap + t.listrik, baris: [{ id: "listrik", nilai: t.listrik, asumsi: "tarif_b2" }, { id: "sewa", nilai: tetap, asumsi: "spklu_sewa_opex" }] },
      arus,
      ukuran,
      emisi: null,
      grafik: [
        { id: "impas", bentuk: "garis", x: x.map(String), satuan: "jtrp", seri: [
          { id: "pendapatan", y: x.map((s) => (tahunan(s).pendapatan * rata) / 1e6) },
          { id: "biaya", y: x.map((s) => (tahunan(s).listrik * rata + modalTetap) / 1e6) },
        ] },
        { id: "biaya_tahun", bentuk: "donat", x: ["porsi.listrik", "porsi.sewa", "porsi.modal"], satuan: "Rp", seri: [{ id: "biaya", y: [t.listrik * rata, tetap, Math.max(0, modalTetap - tetap)] }] },
      ],
      peringatan,
    };
  }

  const motor = m.kendaraan === "motor";
  if (motor && daya > 7) return { tolak: [{ isian: "daya_pengisi", kunci: "tolak.motor" }] };
  const kwhKendaraan = tambahRugi(m.km_hari * m.konsumsi_ev, rugi);
  const p = pengisiArmada({ jumlah: m.jumlah, kwhKendaraan, daya, jamIsi: m.jam_isi });
  if (p.pengisi == null) return { tolak: [{ isian: "daya_pengisi", kunci: "tolak.lambat" }] };
  const km = m.jumlah * m.km_hari * m.hari, kwh = m.jumlah * kwhKendaraan * m.hari, liter = km / m.konsumsi_bbm;
  const rawatEv = m.rawat_bbm * (1 - A("ev_perawatan_hemat") / 100);
  const capexBaris = [
    { id: "kendaraan", nilai: m.jumlah * m.harga_selisih },
    { id: "pengisi", nilai: p.pengisi * m.harga_pengisi, asumsi: "spklu_capex_lambat" },
    { id: "pasang", nilai: p.pengisi * m.harga_pengisi * pasang, asumsi: "spklu_pemasangan" },
  ];
  const capex = capexBaris.reduce((s, b) => s + b.nilai, 0);
  const listrik = kwh * m.tarif_beli, rawat = km * rawatEv, om = (capexBaris[1].nilai + capexBaris[2].nilai) * sewa;
  const biayaBbm = liter * m.harga_bbm + km * m.rawat_bbm;
  const ganti = [];
  for (let y = Math.round(m.ganti_tahun) + 1; y <= umur; y += Math.round(m.ganti_tahun)) ganti.push({ tahun: y, nilai: m.jumlah * m.harga_ganti * faktor(y) });
  const { arus, ukuran } = arusKas({ capex, umur, ganti, skema, diskonto, opexTahun: (y) => (listrik + rawat + om) * faktor(y), manfaatTahun: (y) => biayaBbm * faktor(y) });
  const perKmEv = (listrik + rawat) / km, perKmBbm = biayaBbm / km;
  const tahun = Array.from({ length: umur + 1 }, (_, i) => i);
  let ev = capex, bbm = 0;
  const kumEv = [], kumBbm = [];
  for (const y of tahun) {
    if (y) { ev += (listrik + rawat + om) * faktor(y) + (ganti.find((g) => g.tahun === y)?.nilai ?? 0); bbm += biayaBbm * faktor(y); }
    kumEv.push(ev / 1e6);
    kumBbm.push(bbm / 1e6);
  }
  const peringatan = [{ kunci: "ingat.selisih", nilai: {} }];
  if (kwhKendaraan > (motor ? 1.5 : 45)) peringatan.push({ kunci: "ingat.jarak", nilai: { kwh: kwhKendaraan } });
  if (ganti.length) peringatan.push({ kunci: "ingat.ganti", nilai: { tahun: Math.round(m.ganti_tahun) } });
  return {
    tolak: [],
    utama: [
      { id: "hemat", nilai: biayaBbm - listrik - rawat - om, satuan: "Rp" },
      { id: "km_ev", nilai: perKmEv, satuan: "Rp/km" },
      { id: "km_bbm", nilai: perKmBbm, satuan: "Rp/km" },
      { id: "capex", nilai: capex, satuan: "Rp" },
      { id: "balik", nilai: ukuran.balik, satuan: "tahun" },
    ],
    rancangan: [
      { id: "armada", jumlah: m.jumlah, satuan: "unit", nilai: "pilihan.kendaraan." + m.kendaraan, ket: "ket.armada" },
      ...rancanganPengisi(p.pengisi),
      { id: "jam", jumlah: p.jam, satuan: "jam", nilai: null, ket: "ket.jam_armada" },
    ],
    produksi: null,
    capex: { total: capex, baris: capexBaris },
    opex: { total: listrik + rawat + om, baris: [{ id: "listrik", nilai: listrik, asumsi: "tarif_b2" }, { id: "rawat", nilai: rawat, asumsi: "ev_perawatan_hemat" }, { id: "sewa", nilai: om, asumsi: "spklu_sewa_opex" }] },
    arus,
    ukuran,
    emisi: { ton_per_tahun: (liter * A("faktor_emisi_bensin")) / 1000 - (kwh * A(kunciEmisi(m.prov))) / 1000, asumsi: kunciEmisi(m.prov) },
    grafik: [
      { id: "per_km", bentuk: "batang", x: ["banding.ev", "banding.bbm"], satuan: "Rp/km", seri: [{ id: "biaya", y: [perKmEv, perKmBbm] }] },
      { id: "kumulatif_biaya", bentuk: "garis", x: tahun.map(String), satuan: "jtrp", seri: [{ id: "bbm", y: kumBbm }, { id: "ev", y: kumEv }] },
    ],
    peringatan,
  };
}
