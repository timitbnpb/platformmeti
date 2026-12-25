/* Panas industri. Murni. Satuan: suhu derajat C, energi kWh (panas berguna), daya kWth, massa kg atau ton, uang Rp.
   Kalor = massa x beda entalpi. Air panas: cp 4,186 kJ/kg.K. Uap jenuh: entalpi uap (kJ/kg) = 2467 + 2,546 T - 0,004583 T^2
   (pas ke tabel uap di 100, 150, 180 C; selisih di bawah 1 persen sampai 200 C) dikurangi entalpi air umpan.
   Pompa kalor: COP = fraksi Carnot x T_lepas / (T_lepas - T_ambil), pendekatan penukar 5 K di tiap sisi.
   Kolektor surya: efisiensi Hottel-Whillier eta0 - a1 (T_rata - T_udara) / G; jenis (datar atau tabung) yang hasilnya tertinggi.
   Biomassa: bahan = kalor / efisiensi / nilai kalor bawah; harga di tempat = harga beli + jarak x ongkos angkut. */
import { arusKas } from "../uang.js";
import { kunciEmisi } from "./kendaraan.js";
import { crf } from "../../inti/kelayakan_rumus.js";

const KWH_PER_GJ = 1000 / 3.6, KWH_PER_MMBTU = 293.071;
export const TEKNOLOGI = ["pompa", "surya", "biomassa"];

export const entalpiUap = (t) => 2467 + 2.546 * t - 0.004583 * t * t;

/** Kebutuhan panas termasuk rugi distribusi: { kwh per tahun, puncak kW, massa kg per tahun } */
export function kebutuhanPanas({ jenis, air_m3, uap_ton, suhu_pakai, suhu_masuk, jam_hari, hari, rugi }) {
  const uap = jenis === "uap";
  const perJam = uap ? uap_ton * 1000 : (air_m3 * 1000) / jam_hari;
  const dh = uap ? entalpiUap(suhu_pakai) - 4.186 * suhu_masuk : 4.186 * (suhu_pakai - suhu_masuk);
  const puncak = ((perJam * dh) / 3600) * (1 + rugi / 100);
  return { puncak, kwh: puncak * jam_hari * hari, massa: perJam * jam_hari * hari };
}

export function copPompaKalor(suhuPakai, suhuSumber, fraksi) {
  const lepas = suhuPakai + 5 + 273.15, ambil = suhuSumber - 5 + 273.15;
  // ponytail: COP dibatasi 6; di atas itu katalog pabrikan yang menentukan
  return lepas > ambil ? Math.min(6, (fraksi * lepas) / (lepas - ambil)) : 6;
}

export const efisiensiKolektor = ({ eta0, a1 }, suhuRata, suhuUdara, g) => Math.max(0, eta0 - (a1 * Math.max(0, suhuRata - suhuUdara)) / g);

export function hitung(m, D) {
  const A = (k) => D.asumsi(k).nilai;
  const uap = m.jenis === "uap";
  if (m.suhu_pakai <= m.suhu_masuk) return { tolak: [{ isian: "suhu_pakai", kunci: "tolak.suhu" }] };
  if (uap && m.suhu_pakai < 100) return { tolak: [{ isian: "suhu_pakai", kunci: "tolak.uap" }] };
  const q = kebutuhanPanas(m), kurs = A("kurs_rp_usd"), eur = A("kurs_rp_eur");
  const udara = D.data.potensi_atlas.baris.find((p) => p.kode === m.prov)?.suhu_udara_c ?? 26;

  /* boiler yang sekarang */
  const gas = m.lama === "gas";
  const bahanLama = q.kwh / A(gas ? "boiler_gas_efisiensi" : "boiler_batubara_efisiensi"); // kWh bahan bakar
  const jumlahLama = gas ? bahanLama / KWH_PER_MMBTU : bahanLama / KWH_PER_GJ / A("nilai_kalor_batubara"); // MMBTU atau ton
  const biayaLama = jumlahLama * (gas ? m.harga_gas : m.harga_batubara) * kurs;
  const emisiLama = ((bahanLama / KWH_PER_GJ) * A(gas ? "faktor_emisi_gas" : "faktor_emisi_batubara")) / 1000;
  const kontingensi = A("panas_kontingensi") / 100, diskonto = m.diskonto / 100;
  const listrikEmisi = kunciEmisi(m.prov);

  /* tiap teknologi: capex peralatan dan penunjang, biaya energi dan rawat per tahun, porsi panas yang diganti */
  const rancang = {
    pompa() {
      if (m.suhu_pakai > A("pompa_kalor_suhu_maks")) return { tolak: { isian: "suhu_pakai", kunci: "tolak.pompa" } };
      const cop = copPompaKalor(m.suhu_pakai, m.suhu_sumber, A("pompa_kalor_fraksi_carnot"));
      if (cop <= 1) return { tolak: { isian: "suhu_sumber", kunci: "tolak.cop" } };
      const listrik = q.kwh / cop;
      const alatCapex = (q.puncak / 1000) * (A("pompa_kalor_capex") + (uap ? A("pompa_kalor_uap_tambahan") : 0)) * 1e6 * eur;
      return {
        porsi: 1, alatCapex, penunjang: 0, energi: listrik * m.harga_listrik, rawat: alatCapex * (A("pompa_kalor_om") / 100), umur: A("pompa_kalor_umur"),
        emisi: (listrik * A(listrikEmisi)) / 1000, cop, listrik,
        rancangan: [
          { id: "pompa", jumlah: q.puncak, satuan: "kWth", nilai: null, ket: "ket.pompa" },
          { id: "cop", jumlah: cop, satuan: "x", nilai: null, ket: "ket.cop" },
          { id: "daya_listrik", jumlah: q.puncak / cop, satuan: "kW", nilai: null, ket: "ket.daya_listrik" },
          { id: "listrik", jumlah: listrik, satuan: "kWh", nilai: null, ket: "ket.listrik" },
        ],
      };
    },
    surya() {
      const rata = uap ? m.suhu_pakai + 10 : (m.suhu_pakai + m.suhu_masuk) / 2, g = A("kolektor_iradiasi_kerja");
      const jenis = ["datar", "tabung"].map((j) => ({ j, eta: efisiensiKolektor({ eta0: A(`kolektor_eta0_${j}`), a1: A(`kolektor_a1_${j}`) }, rata, udara, g) }));
      const k = jenis[1].eta > jenis[0].eta ? jenis[1] : jenis[0];
      const hasil = m.ghi * k.eta * (1 - A("kolektor_rugi_sistem") / 100); // kWh panas per m2 kolektor per tahun
      if (hasil < 100) return { tolak: { isian: "suhu_pakai", kunci: "tolak.surya" } };
      const porsi = m.porsi_surya / 100, luas = (porsi * q.kwh) / hasil, tandon = (luas * A("tandon_panas_l_m2")) / 1000;
      const alatCapex = luas * A("kolektor_surya_capex") * eur;
      return {
        porsi, alatCapex, penunjang: tandon * A("tandon_panas_harga"), energi: 0, rawat: luas * A("kolektor_surya_opex") * eur, umur: A("kolektor_umur"),
        emisi: 0, luas, hasil,
        rancangan: [
          { id: "kolektor", jumlah: luas, satuan: "m2", nilai: "kolektor." + k.j, ket: "ket.kolektor" },
          { id: "hasil_kolektor", jumlah: hasil, satuan: "kWh/m2", nilai: null, ket: "ket.hasil_kolektor" },
          { id: "lahan", jumlah: luas * A("kolektor_faktor_lahan"), satuan: "m2", nilai: null, ket: "ket.lahan" },
          { id: "tandon", jumlah: tandon, satuan: "m3", nilai: null, ket: "ket.tandon" },
          { id: "cadangan_boiler", jumlah: 1, satuan: "set", nilai: null, ket: "ket.cadangan_boiler" },
        ],
      };
    },
    biomassa() {
      const lhv = A("lhv_" + m.bahan), kw = q.puncak * A("boiler_margin");
      const ton = q.kwh / A("boiler_biomassa_efisiensi") / (lhv * KWH_PER_GJ);
      const hargaTiba = m.harga_biomassa + m.jarak * A("angkut_biomassa");
      const alatCapex = kw * A("boiler_biomassa_capex");
      const gudang = ((ton / m.hari) * A("biomassa_stok_hari")) / (A("biomassa_densitas") / 1000);
      return {
        porsi: 1, alatCapex, penunjang: gudang * A("gudang_harga"), energi: ton * hargaTiba, rawat: alatCapex * (A("boiler_biomassa_om") / 100), umur: A("boiler_biomassa_umur"),
        emisi: 0, ton,
        rancangan: [
          { id: "boiler", jumlah: kw, satuan: "kWth", nilai: null, ket: "ket.boiler" },
          { id: "bahan", jumlah: ton, satuan: "ton_thn", nilai: "pilihan.bahan." + m.bahan, ket: "ket.bahan" },
          { id: "truk", jumlah: ton / 12 / A("truk_muatan"), satuan: "rit_bln", nilai: null, ket: "ket.truk" },
          { id: "gudang", jumlah: gudang, satuan: "m3", nilai: null, ket: "ket.gudang" },
        ],
      };
    },
  };
  const semua = Object.fromEntries(TEKNOLOGI.map((t) => [t, rancang[t]()]));
  const p = semua[m.tek];
  if (p.tolak) return { tolak: [p.tolak] };

  const capexDari = (x) => (x.alatCapex + x.penunjang) * (1 + kontingensi);
  /** Biaya panas per kWh yang diganti: capex dianuitaskan ditambah biaya tahunan, tanpa eskalasi. */
  const biayaPanas = (x) => (capexDari(x) * crf(diskonto, x.umur) + x.energi + x.rawat) / (x.porsi * q.kwh);
  const baris = [
    { id: "alat_" + m.tek, nilai: p.alatCapex, asumsi: { pompa: "pompa_kalor_capex", surya: "kolektor_surya_capex", biomassa: "boiler_biomassa_capex" }[m.tek] },
    ...(p.penunjang ? [{ id: "penunjang", nilai: p.penunjang, asumsi: m.tek === "surya" ? "tandon_panas_harga" : "gudang_harga" }] : []),
    { id: "kontingensi", nilai: (p.alatCapex + p.penunjang) * kontingensi, asumsi: "panas_kontingensi" },
  ];
  const capex = capexDari(p), umur = p.umur, naik = m.naik / 100, diganti = q.kwh * p.porsi;
  const opex = p.energi + p.rawat;
  const pinjam = m.skema === "pinjaman";
  const { arus, ukuran } = arusKas({
    capex, umur, diskonto,
    manfaatTahun: (y) => p.porsi * biayaLama * (1 + naik) ** (y - 1),
    opexTahun: (y) => p.energi * (1 + naik) ** (y - 1) + p.rawat,
    skema: pinjam ? { utang: A("porsi_pinjaman") / 100, bunga: m.bunga / 100, tenor: m.tenor } : {},
    pajak: { tarif: A("pajak_badan") / 100 }, kwh: diganti,
  });
  const hemat = p.porsi * biayaLama - opex;
  const banding = [["lama", biayaLama / q.kwh], ...TEKNOLOGI.filter((t) => !semua[t].tolak).map((t) => [t, biayaPanas(semua[t])])];
  const emisi = emisiLama * p.porsi - p.emisi;

  const peringatan = [{ kunci: "ingat.profil", nilai: {} }];
  if (hemat <= 0 || ukuran.npv < 0) peringatan.push({ kunci: "ingat.rugi", nilai: {} });
  if (emisi < 0) peringatan.push({ kunci: "ingat.emisi_naik", nilai: {} });
  if (m.tek === "surya") peringatan.push({ kunci: "ingat.surya", nilai: {} });
  if (m.tek === "biomassa") peringatan.push({ kunci: "ingat.pasok", nilai: {} });
  if (m.tek === "pompa") peringatan.push({ kunci: "ingat.sambungan", nilai: { kw: q.puncak / p.cop } });

  return {
    tolak: [],
    utama: [
      { id: "hemat", nilai: hemat, satuan: "Rp" },
      { id: "biaya_panas", nilai: biayaPanas(p), satuan: "Rp/kWh" },
      { id: "capex", nilai: capex, satuan: "Rp" },
      { id: "balik", nilai: ukuran.balik, satuan: "tahun" },
    ],
    rancangan: [
      { id: "puncak", jumlah: q.puncak, satuan: "kWth", nilai: null, ket: "ket.puncak" },
      { id: "kalor", jumlah: q.kwh, satuan: "kWh", nilai: null, ket: "ket.kalor" },
      { id: gas ? "gas_lama" : "batubara_lama", jumlah: jumlahLama, satuan: gas ? "MMBTU" : "ton_thn", nilai: null, ket: "ket.lama" },
      ...p.rancangan,
    ],
    produksi: { tahunan_kwh: diganti, bulanan_kwh: [] },
    capex: { total: capex, baris },
    opex: { total: opex, baris: [...(p.energi ? [{ id: "energi_" + m.tek, nilai: p.energi, asumsi: m.tek === "biomassa" ? "harga_biomassa" : null }] : []), { id: "rawat", nilai: p.rawat }] },
    arus,
    // lcoe arusKas memakai eskalasi; satu definisi saja di layar: utama.biaya_panas
    ukuran: { ...ukuran, lcoe: null },
    emisi: { ton_per_tahun: emisi, asumsi: m.tek === "pompa" ? listrikEmisi : gas ? "faktor_emisi_gas" : "faktor_emisi_batubara" },
    grafik: [
      { id: "banding", bentuk: "batang", x: banding.map(([t]) => "banding." + t), seri: [{ id: "biaya_panas", y: banding.map(([, v]) => v) }], satuan: "Rp/kWh" },
      {
        id: "tahunan", bentuk: "tumpuk", x: ["banding.lama", "banding." + m.tek], satuan: "Rp", seri: [
          { id: "boiler_lama", y: [biayaLama, biayaLama * (1 - p.porsi)] },
          { id: "energi_baru", y: [0, p.energi] },
          { id: "rawat", y: [0, p.rawat] },
          { id: "cicil_modal", y: [0, capex * crf(diskonto, umur)] },
        ],
      },
    ],
    peringatan,
  };
}
