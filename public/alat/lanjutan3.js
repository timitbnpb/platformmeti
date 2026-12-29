/* Alat lanjutan: D01 tagihan B-3 dan I-3, D02 faktor daya, D03 kelayakan PJBL, D04 PLTS desa produktif, D05 tenaga kerja, D06 modul impor sampai lokasi. */
import { tagihanWaktu, faktorDaya, pjbl, desaBeban, tenagaKerja, sampaiLokasi } from "../inti/alat_rumus_buku.js";
import { barisPatokan, hargaPatokan } from "../inti/alat_rumus.js";
import { faktorF } from "../lelang_hitung.js";
import { tautanModel } from "../inti/model_tautan.js";
import { dari, prov, pvout, GSA } from "./lanjutan.js";

/* id teknologi Perpres 112 ke id /investasi#model */
const TEK_MODEL = { PLTS: "surya-utilitas", PLTA: "plta", PLTB: "bayu", PLTP: "panas-bumi", PLTM: "pltm", PLTBm: "biomassa", PLTBg: "biogas-pome" };
const UU_HPP = { sumber: "UU 7/2021 HPP", tahun: "2021", url: "https://peraturan.bpk.go.id/Details/185162" };
const PERMEN_TARIF = { judul: "Permen ESDM 7/2024", tahun: 2024, url: "https://jdih.esdm.go.id/common/dokumen-external/Permen%20ESDM%20Nomor%207%20Tahun%202024.pdf" };
/* tarif I-3 sama dengan B-3 di atas 200 kVA */
const i3 = (D) => D["kembaran/deret"].tarif.golongan.find((g) => /^I-3/.test(g.kode));
const asalPln = (D) => ({ sumber: "PLN, B-3, I-3", tahun: String(D["kembaran/deret"].tarif.berlaku.tahun), url: "https://www.pln.co.id/webapi/media/file/webkorp/asset/TARIFF-ADJUSTMENT-Okt-Des-2026.pdf" });
/* tarif resmi per barang (alat_asumsi: PMK 26/2022, 131/2024, 51/2025); "lain" tetap kosong untuk diisi sendiri */
const BM_BARANG = { modul: "bm_modul", inverter: "bm_inverter", baterai: "bm_baterai" };
const tarifImpor = (D, barang) => ["bm", "ppn", "pph"].map((k) => (BM_BARANG[barang]
  ? dari(D.alat_asumsi.asumsi, k, k === "bm" ? BM_BARANG[barang] : k + "_impor", "persen", { maks: 100, ikut: "barang" })
  : { k, nilai: null, sat: "persen", maks: 100, ikut: "barang" }));
const BEBAN = [["giling", 7.5, 6, 0], ["pompa", 3, 5, 0], ["dingin", 2, 8, 8]];
/* hanya patokan dua tahap; excess power dan hibah tidak punya harga tahun ke-11 */
const patokan = (D) => D.keuangan.baris.filter((b) => b.kelompok === "tarif" && b.teknologi && b.thn_11_dst != null);

export const ALAT_LANJUTAN3 = [
  {
    id: "D01", ikon: "gedung", untuk: "industri", data: ["kembaran/deret"], rumus: 4,
    medan: (D) => {
      const g = i3(D), asal = asalPln(D);
      return [
        { k: "wbp_kwh", nilai: 20000, sat: "kwh_bulan" }, { k: "lwbp_kwh", nilai: 100000, sat: "kwh_bulan" },
        { k: "k_wbp", nilai: 1.4, sat: "kali", min: 1.4, maks: 2, asal: { hipotesis: true, tahun: asal.tahun } }, { k: "lwbp", nilai: g.lwbp_rp_per_kwh, sat: "rp_kwh", asal },
        { k: "kvarh", nilai: 80000, sat: "kvarh_bulan" }, { k: "tarif_kvarh", nilai: g.kvarh_rp_per_kvarh, sat: "rp_kvarh", asal },
        { k: "plts_siang", nilai: 25000, sat: "kwh_bulan" },
      ];
    },
    hitung: (v) => {
      const r = tagihanWaktu({ wbp: v.wbp_kwh, lwbp: v.lwbp_kwh, k: v.k_wbp, tarif: v.lwbp, kvarh: v.kvarh, tarifKvarh: v.tarif_kvarh, plts: v.plts_siang });
      return r && {
        utama: ["tagihan_plts", r.dengan.total, "rp_bulan"],
        rinci: [
          ["tagihan_tanpa", r.tanpa.total, "rp_bulan"], ["hemat_bulan", r.hemat, "rp_bulan"], ["biaya_wbp", r.dengan.puncak, "rp_bulan"], ["biaya_lwbp", r.dengan.luar, "rp_bulan"],
          ["denda_tanpa", r.tanpa.reaktif, "rp_bulan"], ["denda_plts", r.dengan.reaktif, "rp_bulan"], ["fd_sebelum", r.tanpa.fd, "kali", 3], ["fd_sesudah", r.dengan.fd, "kali", 3],
        ],
        batang: { judul: "tagihan_banding", sat: "rp_bulan", baris: [["tagihan_tanpa", r.tanpa.total], ["tagihan_plts", r.dengan.total]] },
        catatan: [["tagihan_belum"], ["kvarh_ambang"], r.pltsLebih > 0 && ["plts_lebih"]].filter(Boolean),
      };
    },
    sumber: () => [PERMEN_TARIF],
  },
  {
    id: "D02", ikon: "petir", untuk: "industri", data: ["kembaran/deret"], rumus: 3,
    medan: (D) => [
      { k: "kwh_bln", nilai: 100000, sat: "kwh_bulan", lb: "pakai_bln" }, { k: "kvarh", nilai: 55000, sat: "kvarh_bulan" }, { k: "plts_siang", nilai: 25000, sat: "kwh_bulan" },
      { k: "tarif_kvarh", nilai: i3(D).kvarh_rp_per_kvarh, sat: "rp_kvarh", asal: asalPln(D) },
    ],
    hitung: (v) => {
      const r = faktorDaya({ kwh: v.kwh_bln, kvarh: v.kvarh, plts: v.plts_siang, tarif: v.tarif_kvarh });
      return r && {
        utama: ["fd_sesudah", r.sesudah.fd, "kali", 3],
        rinci: [["fd_sebelum", r.sebelum.fd, "kali", 3], ["kvarh_kena_sebelum", r.sebelum.lebih, "kvarh_bulan", 0], ["kvarh_kena_sesudah", r.sesudah.lebih, "kvarh_bulan", 0], ["denda_tanpa", r.biayaSebelum, "rp_bulan"], ["denda_plts", r.biayaSesudah, "rp_bulan"]],
        catatan: [["kvarh_ambang"], ["fd_inverter"], r.sesudah.lebih > 0 && ["fd_kapasitor"]].filter(Boolean),
      };
    },
    sumber: () => [PERMEN_TARIF],
  },
  {
    id: "D03", ikon: "transaksi", untuk: "investor", data: ["keuangan", "peluang", "plts_atap_hitung", "biaya_bangun", "alat_asumsi"], rumus: 4,
    medan: (D, v) => {
      const A = D.alat_asumsi.asumsi, T = patokan(D), tek = v.tek ?? "PLTS";
      const varian = [...new Set(T.filter((b) => b.teknologi === tek).map((b) => b.varian))];
      /* biaya bawaan hanya untuk PLTS; teknologi lain diisi sendiri */
      const s = tek === "PLTS" ? D.biaya_bangun.skala.find((x) => x.id === "plts-utilitas-dunia") : null;
      const asal = (o, tingkat) => { const src = D.biaya_bangun.sumber.find((x) => x.id === o?.sumber_id); return src ? { sumber: src.judul, tahun: String(src.tanggal_terbit).slice(0, 4), url: src.url, tingkat: tingkat ?? o.tingkat_bukti } : undefined; };
      const tengah = (o) => o?.tengah ?? (o?.rendah != null && o?.tinggi != null ? (o.rendah + o.tinggi) / 2 : null);
      const capex = tengah(s?.capex_usd_kw), persenOm = tengah(s?.opex?.persen_capex_per_tahun);
      const opex = tengah(s?.opex?.usd_kw_tahun) ?? (capex != null && persenOm != null ? Math.round(capex * persenOm) / 100 : null);
      /* lama patokan tahap 2 per teknologi: 30, 25, atau 20 tahun */
      const t = T.find((b) => b.teknologi === tek), sd = t?.thn_11_sd ?? null;
      return [
        { k: "tek", nilai: "PLTS", opsi: [...new Set(T.map((b) => b.teknologi))].map((x) => ({ v: x, teks: x })) },
        { k: "varian", nilai: varian.includes("standar") ? "standar" : varian[0], ikut: "tek", opsi: varian.map((x) => ({ v: x, teks: x })) },
        { k: "mw", nilai: 10, sat: "mw" }, prov(D),
        { k: "fk", nilai: s ? A.fk_plts.nilai : null, sat: "persen", maks: 100, ikut: "tek", asal: s ? A.fk_plts : undefined },
        { k: "capex", nilai: capex, sat: "usd_kw", ikut: "tek", asal: asal(s?.capex_usd_kw) },
        { k: "opex", nilai: opex, sat: "usd_kw_tahun", ikut: "tek", asal: asal(s?.opex?.usd_kw_tahun || s?.opex?.persen_capex_per_tahun, "est") },
        { k: "kontrak", nilai: sd, sat: "tahun", min: 1, maks: sd ?? 100, ikut: "tek", asal: t && { sumber: t.dasar_hukum, tahun: "2022", url: t.sumber_url, tingkat: t.tingkat_bukti } }, dari(A, "porsi_utang", "porsi_utang", "persen", { maks: 100 }),
        dari(A, "bunga", "wacc", "persen"), dari(A, "tenor_utang", "tenor_utang", "tahun", { min: 1, maks: 100 }), dari(A, "kurs", "kurs", "rp_usd"),
        { k: "degr", nilai: tek === "PLTS" ? D.plts_atap_hitung.asumsi.umum.degradasi_persen_per_tahun.nilai : 0, sat: "persen_tahun", maks: 100, ikut: "tek", asal: tek === "PLTS" ? { hipotesis: true, tahun: D.plts_atap_hitung.dibangun_pada.slice(0, 4) } : undefined },
        { k: "pajak_badan", nilai: 22, sat: "persen", maks: 100, asal: UU_HPP },
      ];
    },
    hitung: (v, D) => {
      const b = barisPatokan(D.keuangan.baris, v.tek, v.varian, v.mw), h = hargaPatokan(b, faktorF(D.peluang, v.prov));
      if (!h) return null;
      const r = pjbl({ mw: v.mw, fk: v.fk, awal: h.awal, lanjut: h.lanjut, capex: v.capex, opex: v.opex, kontrak: v.kontrak, utang: v.porsi_utang, bunga: v.bunga, tenor: v.tenor_utang, kurs: v.kurs, degr: v.degr, pajak: v.pajak_badan });
      return r && {
        utama: ["irr", r.irr, "persen", 1],
        taut: TEK_MODEL[v.tek] ? [["model", tautanModel(TEK_MODEL[v.tek], r.v)]] : [],
        rinci: [["irr_ekuitas", r.irrEkuitas, "persen", 1], ["dscr_min", r.dscr, "kali", 2], ["tahap1_sen", h.awal, "sen_kwh", 2], ["tahap2_sen", h.lanjut, "sen_kwh", 2], ["modal", r.modal, "rp"], ["pendapatan_awal", r.pendapatan, "rp_tahun"], ["pendapatan_lanjut", r.pendapatanLanjut, "rp_tahun"], ["om_tahun", r.om, "rp_tahun"], ["cicilan", r.cicilan, "rp_tahun"], ["npv", r.npv, "rp"]],
        catatan: [["patokan_batas"], ["pjbl_sederhana"]],
      };
    },
    sumber: (D) => [{ k: "perpres112", tahun: 2022, url: patokan(D)[0].sumber_url }],
  },
  {
    id: "D04", ikon: "desa", untuk: "desa", data: ["plts_atap_hitung", "alat_asumsi"], rumus: 4,
    medan: (D) => {
      const A = D.alat_asumsi.asumsi;
      return [
        ...BEBAN.flatMap(([b, kw, siang, malam]) => [{ k: b + "_kw", nilai: kw, sat: "kw" }, { k: b + "_siang", nilai: siang, sat: "jam_hari", maks: 24 }, { k: b + "_malam", nilai: malam, sat: "jam_hari", maks: 24 }]),
        { k: "kk", nilai: 50, sat: "kk", lb: "kk_desa" }, dari(A, "kwh_kk", "kwh_kk_hari", "kwh_hari"), dari(A, "rumah_malam", "rumah_malam", "persen", { maks: 100 }), prov(D),
        dari(A, "hari", "otonomi", "hari"), dari(A, "dod", "dod", "persen", { maks: 100 }), dari(A, "effs", "eff_kendali", "persen", { lb: "effk", maks: 100 }), dari(A, "effb", "eff_baterai", "persen", { maks: 100 }),
      ];
    },
    hitung: (v, D) => {
      const r = desaBeban({ beban: BEBAN.map(([b]) => ({ kw: v[b + "_kw"], siang: v[b + "_siang"], malam: v[b + "_malam"] })), kk: v.kk, kwhKk: v.kwh_kk, rumahMalam: v.rumah_malam, pvout: pvout(D, v.prov), hari: v.hari, dod: v.dod, effs: v.effs, effb: v.effb });
      return r && {
        utama: ["kwp", r.kwp, "kwp", 1],
        rinci: [["baterai", r.baterai, "kwh", 1], ["listrik_hari", r.harian, "kwh_hari", 1], ["beban_produktif", r.produktif, "kwh_hari", 1], ["beban_rumah", r.rumah, "kwh_hari", 1], ["beban_malam", r.malam, "kwh_hari", 1]],
        batang: { judul: "susunan_beban", sat: "kwh_hari", baris: [["beban_produktif", r.produktif], ["beban_rumah", r.rumah]] },
        catatan: [["desa_start"], ["desa_ukur"]],
      };
    },
    sumber: () => [GSA],
  },
  {
    id: "D05", ikon: "orang", untuk: "umum", data: ["kerja"], rumus: 3,
    medan: (D, v) => {
      const K = D.kerja.faktor, f = K.tabel[v.tek ?? "surya"], s = D.kerja.sumber.find((x) => x.id === "rutovitz-2015");
      const asal = { sumber: "Rutovitz, Dominish, Downes (UTS)", tahun: String(s.tahun), url: s.url, tingkat: "est" };
      return [
        { k: "tek", nilai: "surya", opsi: Object.keys(K.tabel).map((x) => ({ v: x, k: "kerja_" + x })) },
        { k: "mw", nilai: 100, sat: "mw" }, { k: "tahun_om", nilai: 25, sat: "tahun", maks: 100 },
        { k: "f_bangun", nilai: f.konstruksi, sat: "orang_tahun_mw", ikut: "tek", asal }, { k: "f_om", nilai: f.om, sat: "orang_mw", ikut: "tek", asal },
        { k: "pengali_kerja", nilai: K.pengali_asia, sat: "kali", asal },
      ];
    },
    hitung: (v) => {
      const r = tenagaKerja({ mw: v.mw, konstruksi: v.f_bangun, om: v.f_om, pengali: v.pengali_kerja, tahunOm: v.tahun_om });
      return r && {
        utama: ["kerja_bangun", r.bangun, "orang_tahun", 0],
        rinci: [["kerja_om", r.tetap, "orang", 0], ["kerja_om_umur", r.omTahun, "orang_tahun", 0], ["kerja_total", r.total, "orang_tahun", 0]],
        catatan: [["kerja_est"], ["kerja_pabrik"]],
      };
    },
    sumber: () => [],
  },
  {
    id: "D06", ikon: "kapal", untuk: "industri", data: ["alat_asumsi"], rumus: 3,
    medan: (D, v) => [
      { k: "barang", nilai: "lain", opsi: ["lain", ...Object.keys(BM_BARANG)].map((x) => ({ v: x, k: "imp_" + x })) },
      { k: "harga_usd", nilai: 100000, sat: "usd" }, { k: "ongkos_usd", nilai: 8000, sat: "usd" }, dari(D.alat_asumsi.asumsi, "kurs", "kurs", "rp_usd"),
      ...tarifImpor(D, v?.barang),
      { k: "biaya_lokal", nilai: 0, sat: "rp" }, { k: "ukuran_kwp", nilai: 1000, sat: "kwp" },
    ],
    hitung: (v) => {
      const r = sampaiLokasi({ harga: v.harga_usd, ongkos: v.ongkos_usd, kurs: v.kurs, bm: v.bm, ppn: v.ppn, pph: v.pph, lokal: v.biaya_lokal, kwp: v.ukuran_kwp });
      if (!r) return null;
      if (!r.lengkap) return { utama: ["cif", r.cif, "rp"], rinci: [], catatan: [["impor_isi"]] };
      return {
        utama: ["sampai_lokasi", r.total, "rp"],
        rinci: [["cif", r.cif, "rp"], ["bea_masuk", r.bea, "rp"], ["nilai_impor", r.nilai, "rp"], ["ppn_impor", r.ppn, "rp"], ["pph_impor", r.pph, "rp"], ["biaya_lokal", r.lokal, "rp"], ["per_wp", r.perWp, "rp_wp", 0]],
        batang: { judul: "susunan_biaya", sat: "rp", baris: [["cif", r.cif], ["bea_masuk", r.bea], ["ppn_impor", r.ppn], ["pph_impor", r.pph], ["biaya_lokal", r.lokal]] },
        catatan: [BM_BARANG[v.barang] && ["impor_tarif"], ["impor_kredit"], ["impor_periksa"]].filter(Boolean),
      };
    },
    sumber: () => [],
  },
];
