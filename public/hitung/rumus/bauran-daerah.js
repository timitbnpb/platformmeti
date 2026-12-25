/* Rencana energi daerah (provinsi). Murni. Satuan: energi GWh per tahun, daya MW, capex USD/kW x kurs = Rp, "persen" 0..100.
   Beban dari penjualan PLN tahun dasar, tumbuh tetap, dikurangi hemat yang naik lurus sampai tahun target.
   Bangkitan yang diperlukan = beban / (1 - rugi jaringan). EBT lama tetap; EBT baru = target x bangkitan akhir - EBT lama,
   dibangun rata tiap tahun sejak 2026 (tahun 0 arus kas) sampai tahun target, lalu beroperasi 20 tahun.
   Bagian energi baterai dibeli lagi tiap baterai_umur tahun sejak tahapnya dipasang.
   ponytail: satu laju bangun rata dan satu horizon untuk semua teknologi; jadwal per proyek bila data COD per unit dipakai. */
import { arusKas, npv, irr, balikModal } from "../uang.js";
import { sistemProv } from "./karbon.js";

export const TAHUN_DATA = 2024, TAHUN_MULAI = 2026, OPERASI = 20;
export const TEK = ["surya", "hidro", "bumi", "bayu", "bio"];
const EBT_PLN = ["PLTA", "PLTM", "PLTMH", "PLTP", "PLTS", "PLTB", "PLTBm", "PLTBg", "PLTSa"];
const RUPTL_TEK = { surya: "surya", hidro: "hidro", bayu: "bayu", "panas-bumi": "bumi", bioenergi: "bio", "biomassa-sampah": "bio" };

/** Penjualan PLN provinsi (GWh). Wilayah PLN gabungan dibagi menurut jumlah rumah tangga berlistrik (turunan). */
export function bebanDasar(kode, { statistik_pln, kelistrikan }) {
  const k = kelistrikan.baris.find((b) => b.kode === kode);
  if (k?.penjualan_pln_gwh != null) return { gwh: k.penjualan_pln_gwh, dibagi: false };
  const ids = statistik_pln.baris.find((b) => b.kode === kode).wilayah_pln;
  const gwh = ids.reduce((s, id) => {
    const w = statistik_pln.wilayah_pln.find((x) => x.id === id);
    const rt = (nama) => kelistrikan.baris.find((b) => b.provinsi === nama)?.rumah_tangga_berlistrik_jumlah ?? 0;
    const total = w.provinsi.reduce((a, p) => a + rt(p), 0);
    return s + (total ? (w.penjualan_gwh * rt(k.provinsi)) / total : w.penjualan_gwh / w.provinsi.length);
  }, 0);
  return { gwh, dibagi: true };
}

/** Porsi energi EBT pada produksi PLN dan beli IPP di provinsi (persen). */
export function ebtAwal(kode, { statistik_pln }) {
  const p = statistik_pln.baris.find((b) => b.kode === kode).produksi_pln_gwh;
  return p.total > 0 ? Math.min(100, (EBT_PLN.reduce((s, k) => s + (p[k] || 0), 0) / p.total) * 100) : 0;
}

/** MW EBT yang tercantum di RUPTL untuk provinsi, per teknologi. */
export function ruptlMw(provinsi, { ruptl }) {
  const mw = Object.fromEntries(TEK.map((t) => [t, 0]));
  for (const b of ruptl.baris) if (b.provinsi === provinsi && RUPTL_TEK[b.teknologi]) mw[RUPTL_TEK[b.teknologi]] += b.kapasitas_mw || 0;
  return mw;
}

export function hitung(m, D) {
  const A = (k) => D.asumsi(k).nilai;
  const T = Math.round(m.tahun_akhir), N = T - TAHUN_MULAI, kurs = m.kurs;
  const bobot = TEK.map((t) => m["porsi_" + t]), jumlahBobot = bobot.reduce((a, b) => a + b, 0);
  if (!(jumlahBobot > 0)) return { tolak: [{ isian: "porsi_surya", kunci: "tolak.porsi" }] };
  const beban = (y) => m.beban * (1 + m.tumbuh / 100) ** (y - TAHUN_DATA) * (1 - (m.hemat / 100) * Math.max(0, (y - TAHUN_MULAI) / N));
  const bangkit = (y) => beban(y) / (1 - m.rugi / 100);
  const ebtLama = (m.ebt_awal / 100) * (m.beban / (1 - m.rugi / 100));
  const baru = (m.target / 100) * bangkit(T) - ebtLama;
  if (!(baru > 0)) return { tolak: [{ isian: "target", kunci: "tolak.target" }] };

  const cf = { surya: m.cf_surya / 100, hidro: A("pltmh_faktor_kapasitas"), bumi: A("pltp_faktor_kapasitas"), bayu: m.cf_bayu / 100, bio: m.cf_bio / 100 };
  const capexKw = { surya: "plts_darat_capex", hidro: "pltm_capex", bumi: "pltp_capex", bayu: "pltb_capex", bio: "pltbm_capex" };
  const opexMw = { surya: "plts_darat_opex", hidro: "pltm_opex", bumi: "pltp_opex", bayu: "pltb_opex", bio: "pltbm_opex" };
  const tk = { surya: "tenaga_kerja_plts", hidro: "tenaga_kerja_hidro", bumi: "tenaga_kerja_pltp", bayu: "tenaga_kerja_pltb", bio: "tenaga_kerja_biomassa" };
  const tek = TEK.map((id, i) => {
    const gwh = (baru * bobot[i]) / jumlahBobot, mw = (gwh * 1000) / (8760 * cf[id]);
    const capex = mw > 0 ? mw * 1000 * A(capexKw[id]) * kurs : 0;
    // bahan bakar biomassa: GWh x 3600 GJ / efisiensi / nilai kalor = ton
    const ton = id === "bio" && gwh > 0 ? (gwh * 3600) / A("pltbm_efisiensi") / A("lhv_cangkang_sawit") : 0;
    const opex = mw > 0 ? mw * A(opexMw[id]) * kurs + (ton ? ton * A("harga_biomassa") + gwh * 1000 * A("pltbm_opex_variabel") * kurs : 0) : 0;
    return { id, gwh, mw, capex, opex, ton, orang: mw > 0 ? mw * A(tk[id]) : 0 };
  }).filter((x) => x.gwh > 0);
  const jumlah = (f) => tek.reduce((s, x) => s + f(x), 0);
  const mw = Object.fromEntries(TEK.map((t) => [t, tek.find((x) => x.id === t)?.mw ?? 0]));

  const mwBat = mw.surya * (m.baterai / 100), mwh = mwBat * m.baterai_jam;
  const capexBat = mwh > 0 ? (mwBat * A("bess_daya") + mwh * (A("bess_energi") + A("bess_proyek_lain"))) * 1000 * kurs : 0;
  const opexBat = mwh > 0 ? mwBat * A("bess_opex") * kurs : 0;
  const capexTrans = m.transmisi * A("transmisi_biaya") * 1e9;

  const baris = [
    ...tek.map((x) => ({ id: x.id, nilai: x.capex, asumsi: capexKw[x.id] })),
    ...(capexBat ? [{ id: "baterai", nilai: capexBat, asumsi: "bess_energi" }] : []),
    ...(capexTrans ? [{ id: "transmisi", nilai: capexTrans, asumsi: "transmisi_biaya" }] : []),
  ];
  const capex = baris.reduce((s, b) => s + b.nilai, 0), tahap = capex / N;
  const opexBaris = [...tek.map((x) => ({ id: x.id, nilai: x.opex, asumsi: opexMw[x.id] })), ...(opexBat ? [{ id: "baterai", nilai: opexBat, asumsi: "bess_opex" }] : [])];
  const opex = opexBaris.reduce((s, b) => s + b.nilai, 0);
  const umur = N + OPERASI;
  // bagian energi baterai tiap tahap diganti setelah umur pakainya; daya dan sambungan tetap dipakai
  // ponytail: harga ganti sama dengan harga pasang awal; tambah asumsi penurunan harga bila ada sumbernya
  const gantiBat = [];
  if (mwh > 0) {
    const nilai = (mwh * A("bess_energi") * 1000 * kurs) / N, L = Math.max(1, Math.round(A("baterai_umur")));
    for (let s = 0; s < N; s++) for (let t = s + L; t < umur; t += L) gantiBat.push({ tahun: t, nilai });
  }
  const jadi = (t) => Math.min(t, N) / N;
  const kwh = (t) => baru * 1e6 * jadi(t);
  const { arus, ukuran } = arusKas({
    capex: tahap, umur, opexTahun: (t) => opex * jadi(t), manfaatTahun: (t) => kwh(t) * m.nilai_listrik,
    ganti: [...Array.from({ length: N - 1 }, (_, i) => ({ tahun: i + 1, nilai: tahap })), ...gantiBat], diskonto: m.diskonto / 100, kwh,
  });
  // modal = seluruh investasi bertahap, bukan hanya tahap pertama
  const roi = arus.kumulatif[umur] / capex;

  const puncak = (bangkit(T) * 1000) / (8760 * (m.faktor_beban / 100));
  const variabel = (mw.surya + mw.bayu) / puncak;
  const faktor = A("faktor_emisi_grid_" + sistemProv(m.prov));
  const prov = D.data.potensi_atlas.baris.find((p) => p.kode === m.prov)?.provinsi;
  const rencana = Object.values(ruptlMw(prov, D.data)).reduce((a, b) => a + b, 0);
  const totalMw = jumlah((x) => x.mw), orang = jumlah((x) => x.orang);
  const tahunAda = Array.from({ length: T - TAHUN_DATA + 1 }, (_, i) => TAHUN_DATA + i);
  const ebt = tahunAda.map((y) => Math.min(bangkit(y), ebtLama + baru * Math.max(0, (y - TAHUN_MULAI) / N)));

  const peringatan = [{ kunci: "ingat.ruptl", nilai: { ruptl: rencana, butuh: totalMw } }];
  if (variabel > 0.3 && m.baterai < 25) peringatan.push({ kunci: "ingat.variabel", nilai: { porsi: variabel * 100 } });
  if (D.data.kelistrikan.baris.find((b) => b.kode === m.prov)?.penjualan_pln_gwh == null) peringatan.push({ kunci: "ingat.gabungan", nilai: {} });
  if (mw.bumi > 0 || mw.hidro > 0) peringatan.push({ kunci: "ingat.potensi", nilai: {} });

  return {
    tolak: [],
    utama: [
      { id: "mw", nilai: totalMw, satuan: "MW" },
      { id: "investasi", nilai: capex, satuan: "Rp" },
      { id: "bangkitan", nilai: baru, satuan: "GWh" },
      { id: "orang", nilai: orang, satuan: "orang-tahun" },
    ],
    rancangan: [
      ...tek.map((x) => ({ id: x.id, jumlah: x.mw, satuan: "MW", nilai: `${Math.round(x.gwh)} GWh`, ket: "ket.tek" })),
      { id: "laju", jumlah: totalMw / N, satuan: "MW", nilai: null, ket: "ket.laju" },
      ...(mwh > 0 ? [{ id: "baterai", jumlah: mwh, satuan: "MWh", nilai: `${Math.round(mwBat)} MW`, ket: "ket.baterai" }] : []),
      ...(mw.surya > 0 ? [{ id: "lahan", jumlah: (mw.surya * A("plts_luas_darat")) / 10000, satuan: "ha", nilai: null, ket: "ket.lahan" }] : []),
      ...(tek.some((x) => x.ton) ? [{ id: "biomassa", jumlah: jumlah((x) => x.ton), satuan: "ton", nilai: null, ket: "ket.biomassa" }] : []),
      { id: "puncak", jumlah: puncak, satuan: "MW", nilai: null, ket: "ket.puncak" },
    ],
    produksi: { tahunan_kwh: baru * 1e6, bulanan_kwh: [] },
    capex: { total: capex, baris },
    opex: { total: opex, baris: opexBaris },
    arus,
    ukuran: { ...ukuran, roi, irr: irr(arus.ekuitas), npv: npv(m.diskonto / 100, arus.ekuitas), balik: balikModal(arus.ekuitas) },
    emisi: { ton_per_tahun: baru * 1000 * faktor, asumsi: "faktor_emisi_grid" },
    grafik: [
      { id: "bauran", bentuk: "tumpuk", x: tahunAda.map(String), seri: [{ id: "ebt", y: ebt }, { id: "lain", y: tahunAda.map((y, i) => bangkit(y) - ebt[i]) }], satuan: "GWh" },
      { id: "mw", bentuk: "batang", x: tek.map((x) => "tek." + x.id), seri: [{ id: "mw", y: tek.map((x) => x.mw) }], satuan: "MW" },
      { id: "investasi", bentuk: "donat", x: baris.map((b) => "tek." + b.id), seri: [{ id: "investasi", y: baris.map((b) => b.nilai) }], satuan: "Rp" },
    ],
    peringatan,
  };
}
