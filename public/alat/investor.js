/* Alat investor: B04, B05, B07, B11. */
import { barisPatokan, hargaPatokan, lcoeCepat, spklu, karbonBersih } from "../inti/alat_rumus.js";
import { alat as KARBON } from "../hitung/alat/karbon.js";
import { keRpKwh } from "../inti/kelayakan_rumus.js";
import { hitungHindar } from "../inti/karbon_rumus.js";
import { faktorF } from "../lelang_hitung.js";

const unik = (a) => [...new Set(a)];
const tarif = (D) => D.keuangan.baris.filter((b) => b.kelompok === "tarif" && b.teknologi);
export const grid = (D) => ({ k: "grid", nilai: "jawa-bali", opsi: D.karbon_pasar.faktor_emisi.grid_est.map((g) => ({ v: g.id, teks: g.nama })) });
export const faktorGrid = (D, id) => D.karbon_pasar.faktor_emisi.grid_est.find((g) => g.id === id);
export const SUMBER_GRID = (D) => [{ judul: "RUPTL PT PLN (Persero) 2025-2034", tahun: 2025, url: "https://gatrik.esdm.go.id/gatrik/gatrik-api//storage/migrasi/download_index/files/b967d-ruptl-pln-2025-2034-pub-.pdf" }];
/* preset LCOE: baris biaya_bangun.json yang capex-nya bersumber */
const asalHitung = (D, k) => {
  const a = D.hitung_asumsi.asumsi[k], s = D.hitung_asumsi.sumber.find((x) => x.id === a.sumber_id);
  return { nilai: a.nilai, asal: a.tingkat_bukti === "hipotesis" ? { hipotesis: true, tahun: a.tanggal.slice(0, 4) } : { sumber: s.judul, tahun: a.tanggal.slice(0, 4), url: s.url, tingkat: a.tingkat_bukti } };
};
const PRESET = ["plts-utilitas-dunia", "pltb-dunia", "pltp-indonesia", "plta-dunia", "pltm-asia-lain"];
const preset = (D, id) => D.biaya_bangun.skala.find((s) => s.id === id);
/* nilai yang tidak tertulis di sumber (titik tengah rentang, atau persen dikali biaya pasang) berlabel perkiraan, bukan resmi */
const turunan = (o) => o?.tengah == null;
const tengah = (o) => o?.tengah ?? (o?.rendah != null && o?.tinggi != null ? (o.rendah + o.tinggi) / 2 : null);

export const ALAT_INVESTOR = [
  {
    id: "B04", ikon: "palu", untuk: "investor", data: ["keuangan", "peluang", "plts_atap_hitung", "alat_asumsi"], rumus: 3,
    medan: (D, v) => {
      const T = tarif(D), A = D.alat_asumsi.asumsi;
      const tek = v.tek ?? "PLTS", varian = unik(T.filter((b) => b.teknologi === tek).map((b) => b.varian));
      return [
        { k: "tek", nilai: "PLTS", opsi: unik(T.map((b) => b.teknologi)).map((x) => ({ v: x, teks: x })) },
        { k: "varian", nilai: varian.includes("standar") ? "standar" : varian[0], ikut: "tek", opsi: varian.map((x) => ({ v: x, teks: x })) },
        { k: "mw", nilai: 10, sat: "mw" },
        { k: "prov", nilai: "31", opsi: D.plts_atap_hitung.provinsi.map((p) => ({ v: p.kode, teks: p.provinsi })) },
        { k: "kurs", nilai: A.kurs.nilai, sat: "rp_usd", asal: A.kurs },
      ];
    },
    hitung: (v, D) => {
      const b = barisPatokan(D.keuangan.baris, v.tek, v.varian, v.mw), F = faktorF(D.peluang, v.prov), h = hargaPatokan(b, F);
      if (!h || !(v.kurs > 0)) return null;
      return {
        utama: ["patokan_awal", keRpKwh(h.awal, v.kurs), "rp_kwh", 0],
        rinci: [
          ["sen_awal", h.awal, "sen_kwh", 2], ["sen_lanjut", h.lanjut, "sen_kwh", 2], ["rp_lanjut", h.lanjut == null ? null : keRpKwh(h.lanjut, v.kurs), "rp_kwh", 0],
          ["dasar", b.thn_1_10_dasar, "sen_kwh", 2], ["faktor_f", b.pakai_faktor_f ? F : null, "kali", 2], ["pengali", b.pakai_faktor_f ? b.pengali : null, "kali", 2],
          ["pita", b.kapasitas, "teks"],
        ],
        catatan: [["patokan_batas"], !b.pakai_faktor_f && ["harga_tetap"]].filter(Boolean),
      };
    },
    sumber: (D) => [{ k: "perpres112", tahun: 2022, url: tarif(D)[0].sumber_url }],
  },
  {
    id: "B05", ikon: "kalkulator", untuk: "investor", data: ["biaya_bangun", "alat_asumsi"], rumus: 3,
    medan: (D, v) => {
      const A = D.alat_asumsi.asumsi, s = preset(D, v.tek ?? PRESET[0]);
      const asal = (o, est) => { const src = D.biaya_bangun.sumber.find((x) => x.id === o?.sumber_id); return src ? { sumber: src.judul, tahun: String(src.tanggal_terbit).slice(0, 4), url: src.url, tingkat: est ? "est" : o.tingkat_bukti } : { hipotesis: true }; };
      const capex = tengah(s.capex_usd_kw), opexKw = tengah(s.opex?.usd_kw_tahun), persen = tengah(s.opex?.persen_capex_per_tahun);
      return [
        { k: "tek", nilai: PRESET[0], opsi: PRESET.map((id) => ({ v: id, k: "tek_" + id })) },
        { k: "capex", nilai: capex, sat: "usd_kw", ikut: "tek", asal: asal(s.capex_usd_kw) },
        { k: "opex", nilai: opexKw == null && persen == null ? null : Math.round((opexKw ?? (capex * persen) / 100) * 10) / 10, sat: "usd_kw_tahun", ikut: "tek", asal: asal(s.opex?.usd_kw_tahun || s.opex?.persen_capex_per_tahun, turunan(s.opex?.usd_kw_tahun)) },
        { k: "fk", nilai: tengah(s.cf_persen) ?? A.fk_pltm.nilai, sat: "persen", maks: 100, ikut: "tek", asal: s.cf_persen ? asal(s.cf_persen) : A.fk_pltm },
        { k: "umur", nilai: A.umur.nilai, sat: "tahun", maks: 100, asal: A.umur },
        { k: "wacc", nilai: A.wacc.nilai, sat: "persen", asal: A.wacc },
        { k: "kurs", nilai: A.kurs.nilai, sat: "rp_usd", asal: A.kurs },
      ];
    },
    hitung: (v) => {
      const r = lcoeCepat(v);
      return r && { utama: ["lcoe_rp", r.rp, "rp_kwh", 0], rinci: [["lcoe_sen", r.sen, "sen_kwh", 2], ["kwh_per_kw", r.kwhPerKw, "kwh_kw", 0]], catatan: [["lcoe_sederhana"]] };
    },
    sumber: () => [],
  },
  {
    id: "B07", ikon: "karbon", untuk: "investor", data: ["karbon_pasar", "alat_asumsi", "hitung_asumsi"], rumus: 4,
    medan: (D) => {
      const b = D.karbon_pasar.idxcarbon.bulanan.at(-1), A = D.alat_asumsi.asumsi;
      return [
        { k: "mw", nilai: 10, sat: "mw" }, { k: "fk", nilai: A.fk_plts.nilai, sat: "persen", maks: 100, asal: A.fk_plts }, grid(D),
        { k: "harga", nilai: b.harga_rata, sat: "rp_t", asal: { sumber: "IDXCarbon, " + b.periode, tahun: b.periode.slice(0, 4), url: b.url } },
        { k: "umur", nilai: A.umur_kredit.nilai, sat: "tahun", maks: 100, asal: A.umur_kredit },
        { k: "dokumen", nilai: KARBON.isian.find((i) => i.id === "dokumen").asal().nilai, sat: "usd", asal: { hipotesis: true, tahun: D.hitung_asumsi.dibangun_pada.slice(0, 4) } },
        { k: "verifikator", ...asalHitung(D, "karbon_biaya_verifikator"), sat: "usd" },
      ];
    },
    hitung: (v, D) => {
      const g = faktorGrid(D, v.grid), r = hitungHindar({ mw: v.mw, fk: v.fk, fe: g?.intensitas_t_per_mwh, hargaKarbon: v.harga });
      const H = D.hitung_asumsi.asumsi, biaya = (k) => H["karbon_biaya_" + k].nilai;
      const b = r.nilaiKarbon == null ? null : karbonBersih({
        mw: v.mw, fk: v.fk, fe: g.intensitas_t_per_mwh, harga: v.harga, umur: v.umur, kurs: D.alat_asumsi.asumsi.kurs.nilai,
        periode: H.karbon_periode_verifikasi.nilai, buffer: H.karbon_buffer.nilai,
        biaya: { dokumen: v.dokumen, verifikator: v.verifikator, tinjau: biaya("tinjau_awal"), registrasi: biaya("registrasi"), akun: biaya("akun"), kinerja: biaya("kinerja"), terbit: biaya("terbit") },
      });
      /* masa kredit kosong: biaya sekali tidak bisa dibagi, hanya nilai kotor */
      if (!b && !(v.umur > 0) && r.nilaiKarbon != null) return { utama: ["nilai_tahun", r.nilaiKarbon, "rp"], rinci: [["tco2", r.tco2, "t_tahun", 0], ["nilai_umur", null, "rp"]], catatan: [["kredit_syarat"]] };
      if (!b) return null;
      return {
        utama: ["nilai_bersih", b.bersih, "rp"],
        rinci: [["nilai_tahun", r.nilaiKarbon, "rp"], ["biaya_tahun", b.biaya, "rp"], ["impas_mw", b.impasMw, "mw", 2], ["mwh", r.mwh, "mwh_tahun", 0], ["tco2", r.tco2, "t_tahun", 0], ["fe", g.intensitas_t_per_mwh, "tco2_mwh", 2], ["nilai_umur", r.nilaiKarbon * v.umur, "rp"]],
        batang: { judul: "per_tahun", sat: "rp", baris: [["nilai_tahun", r.nilaiKarbon], ["biaya_tahun", b.biaya]] },
        catatan: [["kredit_syarat"], ["biaya_karbon"], b.bersih < 0 && ["karbon_rugi"], b.impasMw == null && ["karbon_tak_impas"]].filter(Boolean),
      };
    },
    sumber: (D) => [...SUMBER_GRID(D), ...D.hitung_asumsi.sumber.filter((s) => s.id === D.hitung_asumsi.asumsi.karbon_biaya_akun.sumber_id)],
  },
  {
    id: "B11", ikon: "mobil", untuk: "investor", data: ["alat_asumsi"], rumus: 3,
    medan: (D) => {
      const A = D.alat_asumsi.asumsi, f = (k, a, sat, lain) => ({ k, nilai: A[a].nilai, sat, asal: A[a], ...lain });
      return [
        { k: "unit", nilai: 2, sat: "unit" }, f("capex", "spklu_capex", "rp_unit"), f("sesi", "spklu_sesi", "sesi_hari"), f("kwhsesi", "spklu_kwh", "kwh_sesi"),
        f("jual", "spklu_jual", "rp_kwh"), f("beli", "spklu_beli", "rp_kwh"), f("om", "spklu_om", "persen"), f("umur", "spklu_umur", "tahun"), f("disk", "wacc", "persen"),
      ];
    },
    hitung: (v) => {
      const r = spklu({ unit: v.unit, capex: v.capex, sesi: v.sesi, kwhSesi: v.kwhsesi, jual: v.jual, beli: v.beli, opexPersen: v.om, umur: v.umur, diskonto: v.disk });
      return r && {
        utama: ["npv", r.npv, "rp"],
        rinci: [
          ["modal", r.modal, "rp"], ["energi_jual", r.kwh, "kwh_tahun", 0], ["margin", r.margin, "rp_tahun"], ["om_tahun", r.om, "rp_tahun"], ["arus_bersih", r.bersih, "rp_tahun"],
          ["irr", r.irr == null ? null : r.irr * 100, "persen", 1], ["balik", r.balik, "tahun", 1],
        ],
        batang: { judul: "per_tahun", sat: "rp", baris: [["margin", r.margin], ["om_tahun", r.om]] },
        catatan: [["spklu_tanpa"], r.balik == null && ["tak_balik"]].filter(Boolean),
      };
    },
    sumber: () => [],
  },
];
