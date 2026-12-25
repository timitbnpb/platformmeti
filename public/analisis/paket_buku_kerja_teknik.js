/* Paket buku talenta dan teknisi (/pengetahuan). Fungsi hitung murni; katalog di data/ruang_analisis_buku_kerja_teknik.json. */
import { n, PROV, TEK, nama, num, jumlah, bagi, persen, turun, kelompok } from "./alat.js";

const ring = (nilai, extra) => ({ nilai, ...(extra !== undefined && { nama: String(extra) }) });
const KJ = (d) => d["kerja.json"];
const TAHAP = [{ k: "konstruksi", nama: n("Konstruksi", "Construction", "建设") }, { k: "om", nama: { k: "gbk.operasi_dan_perawatan" } }];
/* jumlah satu tahap pada satu tahun, lintas semua kunci peta {kunci: {tahun: {konstruksi, om}}} */
const setahun = (peta, th, k) => jumlah(Object.values(peta), (x) => x[th]?.[k]);
const LSP = (d) => d["prodi_pelatihan.json"].lsp.filter((x) => x.status_lisensi === "Aktif");
const TEKNOLOGI = [["surya", /surya|PLTS|sel surya/i], ["hidro", /hidro|PLTM|PLTA/i], ["bayu", /bayu|PLTB(?![a-z])/i], ["bioenergi", /biogas|PLTBg|PLTBm|biomassa/i], ["panas-bumi", /panas bumi|geothermal|steam field/i]];
const PERAN = [["pasang", n("Pasang", "Install", "安装"), /pasang|instalasi|pembangunan|teknisi/i], ["rawat", { k: "gbk.operasi_dan_rawat" }, /operasi|operator|pelihara|pemeliharaan/i],
  ["rancang", n("Rancang", "Design", "设计"), /perancang|perencanaan|engineer|drafter|surveyor/i], ["periksa", { k: "gbk.periksa_dan_awasi" }, /inspektur|pengawas|supervisor|auditor/i]];
/* teknologi yang namanya terbaca di judul skema; Manajer Energi dan Auditor Energi umum tidak masuk kelompok mana pun */
const skema = (l) => l.skema_ebt.flatMap((s) => TEKNOLOGI.filter(([, r]) => r.test(s)).map(([t]) => ({ tek: t, s })));
const kwhBaterai = (kw, jam, a) => (kw * jam) / ((a.dod.nilai / 100) * (a.eff_baterai.nilai / 100));
const ALAT = { modul: n("Modul surya", "Solar modules", "光伏组件"), inverter: n("Inverter", "Inverters", "逆变器"), baterai: n("Baterai", "Batteries", "电池"), kabel: n("Kabel", "Cables", "电缆"), trafo: n("Trafo", "Transformers", "变压器"), struktur: n("Struktur penyangga", "Mounting structures", "支架"), turbin: n("Turbin", "Turbines", "涡轮机") };

export const hitung = {
  "kt-kerja-tahun": (d) => {
    const k = KJ(d), p = k.analisis.per_teknologi;
    const baris = k.tahun.map((th) => ({ label: String(th), konstruksi: setahun(p, th, "konstruksi"), om: setahun(p, th, "om") }));
    const puncak = turun(baris, (r) => r.konstruksi)[0];
    return { baris, seri: TAHAP, ringkas: ring(puncak.konstruksi, puncak.label) };
  },
  "kt-kerja-tek": (d) => {
    const k = KJ(d);
    const baris = Object.entries(k.analisis.per_teknologi).map(([t, x]) => ({ label: nama(TEK, t === "hidro" ? "hidro" : t), konstruksi: jumlah(k.tahun, (th) => x[th]?.konstruksi), om: jumlah(k.tahun, (th) => x[th]?.om) })).filter((r) => r.konstruksi + r.om > 0);
    const total = (r) => r.konstruksi + r.om, urut = turun(baris, total);
    return { baris: urut, seri: TAHAP, ringkas: ring(persen(total(urut[0]), jumlah(urut, total)), urut[0].label.id ?? urut[0].label) };
  },
  "kt-kerja-provinsi": (d) => {
    const k = KJ(d);
    const baris = Object.entries(k.analisis.per_provinsi).filter(([kode]) => PROV[kode]).map(([kode, x]) => ({ kode, label: PROV[kode], v: jumlah(k.tahun, (th) => num(x[th]?.konstruksi) + num(x[th]?.om)) })).filter((r) => r.v > 0);
    const urut = turun(baris);
    return { baris: urut, ringkas: ring(persen(jumlah(urut.filter((r) => !/^3/.test(r.kode)), (r) => r.v), jumlah(urut, (r) => r.v))) };
  },
  "kt-kerja-tetap": (d) => {
    const k = KJ(d), akhir = k.tahun.at(-1);
    const baris = Object.entries(k.analisis.per_provinsi).filter(([kode]) => PROV[kode]).map(([kode, x]) => ({ label: PROV[kode], puncak: Math.max(...k.tahun.map((th) => num(x[th]?.konstruksi))), om: num(x[akhir]?.om) })).filter((r) => r.puncak + r.om > 0);
    const urut = turun(baris, (r) => r.om);
    return { baris: urut, kolom: [{ k: "om", judul: { k: "gbk.operasi_dan_perawatan_2034" } }, { k: "puncak", judul: n("Puncak konstruksi setahun", "Peak construction year", "建设峰值年") }], ringkas: ring(urut[0].om, urut[0].label) };
  },
  "kt-lsp-peran": (d) => {
    const b = LSP(d).flatMap((l) => skema(l).map((x) => ({ ...x, lsp: l.slug })));
    const baris = TEKNOLOGI.flatMap(([t]) => PERAN.map(([, label, r]) => ({ label: TEK[t], kolom: label, v: new Set(b.filter((x) => x.tek === t && r.test(x.s)).map((x) => x.lsp)).size })));
    return { baris, ringkas: ring(new Set(b.filter((x) => x.tek === "surya").map((x) => x.lsp)).size) };
  },
  "kt-lsp-habis": (d, p) => {
    const b = d["prodi_pelatihan.json"].lsp.filter((x) => x.berlaku_sampai);
    const baris = [...kelompok(b, (x) => x.berlaku_sampai.slice(0, 4))].toSorted(([a], [z]) => a.localeCompare(z)).map(([label, r]) => ({ label, v: r.length }));
    return { baris, ringkas: ring(b.filter((x) => x.berlaku_sampai < p.kini).length, b.length) };
  },
  "tk-iradiasi": (d) => {
    const baris = turun(d["plts_atap_hitung.json"].provinsi.filter((x) => x.pvout_kwh_per_kwp_tahun > 0).map((x) => ({ kode: x.kode, label: x.provinsi, v: x.pvout_kwh_per_kwp_tahun })));
    return { baris, ringkas: ring(persen(baris[0].v - baris.at(-1).v, baris.at(-1).v), baris[0].label) };
  },
  "tk-baterai-jam": (d) => {
    const a = d["alat_asumsi.json"].asumsi;
    const baris = [2, 4, 8, 12, 24, 48].map((j) => ({ label: n(`${j} jam`, `${j} h`, `${j}小时`), v: kwhBaterai(1, j, a) }));
    return { baris, ringkas: ring(kwhBaterai(1, 4, a)) };
  },
  "tk-biaya-rawat": (d) => {
    const s = d["biaya_bangun.json"].skala, ambil = (id) => s.find((x) => x.id === id);
    const jalur = [["rumah", ambil("plts-atap-rumah")], ["industri", ambil("plts-atap-industri")]];
    /* data industri tidak memuat ganti inverter: dipakai asumsi yang sama dengan rumah, seperti kalkulator PLTS atap */
    const ganti = jalur[0][1].opex.ganti_inverter_persen_capex;
    const biaya = (x, th) => { const capex = x.capex_rp_juta_kw.tengah;
      return (capex / 100) * (x.opex.persen_capex_per_tahun.nilai * th + (ganti && th >= 12 ? ganti.nilai : 0)); };
    const baris = Array.from({ length: 25 }, (_, i) => ({ label: String(i + 1), ...Object.fromEntries(jalur.map(([k, x]) => [k, biaya(x, i + 1)])) }));
    return { baris, seri: [{ k: "rumah", nama: n("Atap rumah", "Home rooftop", "住宅屋顶") }, { k: "industri", nama: n("Atap industri", "Industrial rooftop", "工业屋顶") }],
      ringkas: ring(persen(baris.at(-1).rumah, jalur[0][1].capex_rp_juta_kw.tengah)) };
  },
  "tk-tkdn-alat": (d, p) => {
    const b = d["tkdn_produk.json"].baris;
    const baris = turun([...kelompok(b, (x) => x.kategori)].map(([k, r]) => {
      const aktif = r.filter((x) => x.berlaku_sampai >= p.kini).length;
      return { label: nama(ALAT, k), aktif, habis: r.filter((x) => x.berlaku_sampai && x.berlaku_sampai < p.kini).length, kosong: r.filter((x) => !x.berlaku_sampai).length };
    }), (r) => r.aktif + r.habis + r.kosong);
    return { baris, seri: [{ k: "aktif", nama: n("Masih berlaku", "Still valid", "仍有效") }, { k: "habis", nama: { k: "gbk.sudah_lewat" } }, { k: "kosong", nama: n("Tanpa tanggal akhir", "No end date", "无截止日期") }],
      ringkas: ring(persen(jumlah(baris, (r) => r.habis), b.length), b.length) };
  },
  "tk-diesel-beban": (d) => {
    const baris = turun(d["kinerja_pembangkit.json"].wilayah.flatMap((x) => { const t = x.tek.pltd; return t?.kap_mw >= 20 && t.prod_gwh > 0 && Number.isFinite(t.fk) && PROV[x.kode] ? [{ label: PROV[x.kode], v: t.fk, mw: t.kap_mw, gwh: t.prod_gwh }] : []; }));
    return { baris, ringkas: ring(bagi(jumlah(baris, (r) => r.gwh) * 1000 * 100, jumlah(baris, (r) => r.mw) * d["kinerja_pembangkit.json"].jam_setahun)) };
  },
  "tk-simpanan-sistem": (d) => {
    const b = d["keandalan.json"].sistem.filter((x) => x.penyimpanan_ruptl_mw > 0);
    const baris = turun(b.map((x) => ({ label: x.nama, v: x.penyimpanan_ruptl_mw })));
    return { baris, ringkas: ring(persen(baris[0].v, jumlah(baris, (r) => r.v)), baris[0].label) };
  },
};
