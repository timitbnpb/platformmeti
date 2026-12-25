#!/usr/bin/env node
// E-19: lima analisis besar. Membaca public/data/*.json, menulis public/data/analisis_{proyeksi,finansial,macet,siap,dampak}.json.
// Rumus hanya di public/inti/*_rumus.js (sama dengan layar). Deterministik, tanpa jaringan dan tanpa jam.
//   node scripts/pipa/analisis_lima.mjs
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { lajuHistoris } from "./target_realisasi.mjs";
import { tahunTercapai, ujiBalik } from "../../public/inti/proyeksi_rumus.js";
import { PENDANAAN, hitung } from "../../public/inti/finansial_rumus.js";
import { ujiMacet } from "../../public/inti/macet_rumus.js";
import { kepekaan } from "../../public/inti/siap_rumus.js";
import { jendela, kebiasaan, proyekMulai } from "../../public/inti/dampak_rumus.js";

const AKAR = fileURLToPath(new URL("../../public/data/", import.meta.url));
export const baca = (n) => JSON.parse(fs.readFileSync(AKAR + n + ".json", "utf8"));
const bulat = (x, d = 2) => (x == null || !Number.isFinite(x) ? null : +x.toFixed(d));
const tanggalData = (d) => d.dibangun_pada || d.tanggal || d.meta?.diperbarui || null;
const sumber = (judul, url, tanggal) => ({ judul, url, tanggal });

/* ---------- 1. proyeksi ----------
   E-15: titik awal dan garis utama memakai angka ESDM (kapasitas per teknologi dari target.json = seri angka_kunci;
   bauran dari angka_kunci). IRENA dan Energy Institute hanya pembanding bernama. Laju = cara /target (lajuHistoris, E-36),
   dihitung dari Statistik Ketenagalistrikan saja; titik 2025 (Laporan Kinerja) dipakai sebagai titik awal, bukan untuk laju. */
export const TEK_PROYEKSI = { surya: "surya_mw", hidro: "hidro_mw", bayu: "bayu_mw", "panas-bumi": "panas_bumi_mw", bioenergi: "bioenergi_mw" };
export function deretKapasitas(tren, teknologi) {
  const m = new Map();
  for (const b of tren.baris) if (teknologi.includes(b.teknologi) && Number.isFinite(b.kapasitas_mw)) m.set(b.tahun, (m.get(b.tahun) ?? 0) + b.kapasitas_mw);
  return [...m].sort((a, b) => a[0] - b[0]).map(([t, v]) => [t, bulat(v)]);
}
export function proyeksiData({ tren, target, kapasitas, angka }) {
  const T = (id) => target.target.find((x) => x.id === id), A = (id) => angka.angka.find((x) => x.id === id);
  const ruptl = T("ruptl-ebt-2034"), ken30 = T("ken-2030"), ken50 = T("ken-2050");
  const tek = Object.fromEntries(Object.entries(TEK_PROYEKSI).map(([k, f]) => [k, kapasitas.map((r) => [r.tahun, bulat(r[f])])]));
  const dariStat = new Set(kapasitas.filter((r) => String(r.sumber_id).startsWith("stat-")).map((r) => r.tahun));
  const stat = Object.fromEntries(Object.entries(tek).map(([k, d]) => [k, d.filter((x) => dariStat.has(x[0]))]));
  const laju1 = (d) => lajuHistoris(d.map(([t, v]) => ({ t, v })));
  const total = kapasitas.map((r) => [r.tahun, bulat(r.total_ebt_mw)]), irenaDeret = deretKapasitas(tren, ["total_ebt"]);
  const primer = A("bauran_energi_primer"), kap = A("kapasitas_terbarukan"), ei = ken30.seri.map((s) => [s.t, s.v]);
  const uji = (d) => { const u = ujiBalik(d, 5, 3); return { h: u.h, n: u.n, galat: bulat(u.galat), galatNaif: bulat(u.galatNaif), cakupan: bulat(u.cakupan), lolos: u.lolos }; };
  const irena = tren.sumber[0];
  const ken = [ken30, ken50].map((k) => ({ tahun: k.tahun, persen: k.nilai }));
  const lajuEi = laju1(ei), eiAkhir = ei.at(-1);
  return {
    lapis: "publik", dibangun_pada: tanggalData(target), tek, total, irena: irenaDeret,
    bauran: [primer.tahun, primer.nilai], bauranEi: ei,
    laju: Object.fromEntries(Object.entries(stat).map(([k, d]) => [k, bulat(laju1(d))])), lajuBauran: bulat(lajuEi, 3),
    // pembanding: hitungan /target (awal Energy Institute), supaya beda tahun capaian bisa dijelaskan di layar
    tahunEi: ken.map((k) => tahunTercapai(k.persen - eiAkhir[1], lajuEi, eiAkhir[0])),
    target: {
      ruptl: { tambah_mw: bulat(ruptl.nilai - ruptl.dasar), dari: kapasitas.find((r) => Math.abs(r.total_ebt_mw - ruptl.dasar) < 1).tahun, tahun: ruptl.tahun, dokumen: ruptl.dokumen },
      ken, dokumenKen: ken30.dokumen,
    },
    uji: { total: uji(Object.values(stat)), bauran: uji([ei]) },
    sumber: [sumber(kap.sumber.nama, kap.sumber.url, kap.sumber.tanggal_periksa), sumber(primer.sumber.nama, primer.sumber.url, primer.sumber.tanggal_periksa),
      sumber(irena.judul, irena.url, tren.dibangun_pada), sumber(ken30.sumberRealisasi.judul, ken30.sumberRealisasi.url, ken30.sumberRealisasi.tgl),
      sumber(ruptl.dokumen, ruptl.url, tanggalData(target)), sumber(ken30.dokumen, ken30.url, tanggalData(target)), sumber("Pelacak target METI", "/target", tanggalData(target))],
  };
}

/* ---------- 2. finansial ---------- */
export function finansialData({ investasi, peluang, biayaListrik }) {
  const bpp = new Map(peluang.baris.map((p) => [p.kode, p.bpp]));
  const baris = investasi.baris.filter((b) => b.model?.lcoe > 0).map((b) => {
    const m = b.model;
    const v = { mw: b.mw, capexUsdKw: m.capex_usd_kw, opexUsdKwThn: m.opex_usd_kw_thn, kurs: m.kurs, fk: m.fk, degr: b.tek === "surya" ? 0.5 : 0, umur: m.umur, tarif: m.tarif, tarif11: m.tarif11, diskonto: m.diskonto, ...PENDANAAN };
    const r = hitung(v);
    return { id: b.id, nama: b.nama, tek: b.tek, prov: b.prov, status: b.status, v, diisi: m.diisi ?? [], bpp: bpp.get(b.prov_kode)?.nilai_rp_kwh ?? null, bppTahun: bpp.get(b.prov_kode)?.tahun_bpp ?? null,
      hasil: { irr: bulat(r.irrProyek, 4), irrRentang: m.irr_rentang ?? null, irrEkuitas: bulat(r.irrEkuitas, 4), npv: bulat(r.npvProyek / 1e9, 1), dscr: bulat(r.dscrMin), lcoe: bulat(r.lcoe, 0) } };
  }).sort((a, b) => b.v.mw - a.v.mw || a.id.localeCompare(b.id));
  const idn = biayaListrik.lcoe.filter((x) => x.iso3 === "IDN").sort((a, b) => a.tahun - b.tahun);
  const banding = [...new Map(idn.map((x) => [x.teknologi, { teknologi: x.teknologi, tahun: x.tahun, sen: x.sen_usd_kwh }])).values()];
  return {
    lapis: "publik", dibangun_pada: tanggalData(investasi), pendanaan: PENDANAAN, capex: investasi.metode.capex, baris, banding, tanpaModel: investasi.baris.length - baris.length,
    sumber: [sumber("Ruang investasi METI (asumsi biaya dan harga per proyek)", "/investasi", tanggalData(investasi)),
      sumber("Technology Data for the Indonesian Power Sector 2024, ESDM dan DEA (biaya pasang)", "https://www.ea-energianalyse.dk/wp-content/uploads/2025/05/technology-data-for-the-indonesian-power-sector-2024.pdf", "2024"),
      ...peluang.sumber.filter((s) => s.id === "perpres112" || s.id === "kepmen-bpp").map((s) => sumber(s.judul, s.url, String(s.tahun))),
      ...biayaListrik.sumber.slice(0, 1).map((s) => sumber(s.judul, s.url, String(s.tahun)))],
  };
}

/* ---------- 3. macet ---------- */
export function macetData({ macet, proyek, terpadu, risiko }) {
  const st = new Map(terpadu.baris.map((b) => [b.id, b.status])), skorRisiko = new Map(risiko.baris.map((r) => [r.id, r.skor]));
  const BURUK = ["ditunda", "dibatalkan"], BELUM = ["rencana", "konstruksi", "izin", "tidak-diketahui", ...BURUK];
  const uji = proyek.baris.map((p) => ({ p, s: st.get(p.id) ?? p.status?.[0]?.nilai })).filter((x) => BELUM.includes(x.s))
    .map(({ p, s }) => ({ id: p.id, buruk: BURUK.includes(s), cod_target: p.cod_target ?? [], risiko: skorRisiko.get(p.id) ?? null }));
  const burukTerpadu = terpadu.baris.filter((b) => BURUK.includes(b.status));
  return {
    lapis: "publik", dibangun_pada: tanggalData(macet), uji: ujiMacet(uji, proyek.dibangun_pada),
    luar: { buruk: burukTerpadu.length, adaCod: burukTerpadu.filter((b) => b.cod_rencana).length },
    baris: macet.baris.map((b) => ({ id: b.id, nama: b.nama, tek: b.teknologi, prov: b.provinsi, status: b.status, skor: b.skor, kelas: b.kelas, komponen: b.komponen })),
    bobot: macet.meta.bobot,
    sumber: [sumber("Peringatan proyek macet METI (skor dan komponennya)", "/proyek#peringatan", tanggalData(macet)), sumber("Pelacak proyek terpadu (status terbaru)", "/proyek", tanggalData(terpadu))],
  };
}

/* ---------- 4. siap ---------- */
export function siapData({ indeks }) {
  const komponen = indeks.metode.provinsi.komponen.map((k) => ({ id: k.id, bobot: k.bobot, deskripsi: k.deskripsi, sumber: k.sumber }));
  const baris = indeks.provinsi.map((p) => ({ kode: p.kode, nama: p.nama, komponen: p.komponen }));
  return {
    lapis: "publik", dibangun_pada: tanggalData(indeks), komponen, baris, kepekaan: kepekaan(baris, komponen.map((k) => k.id)),
    sumber: [sumber("Indeks kesiapan provinsi METI (komponen dan skor)", "/indeks", tanggalData(indeks))],
  };
}

/* ---------- 5. dampak ---------- */
export const ATURAN = [
  ["perpres-5-2006", "total_ebt"], ["perpres-4-2010", "total_ebt"], ["uu-21-2014", "panas_bumi"], ["pp-79-2014", "total_ebt"],
  ["perpres-4-2016", "total_ebt"], ["perpres-35-2018", "sampah_terbarukan"], ["permen-esdm-49-2018", "surya"], ["permen-esdm-26-2021", "surya"],
  ["perpres-112-2022", "total_ebt"], ["permen-esdm-2-2024", "surya"], ["pp-40-2025", "total_ebt"],
];
const TEK_PROYEK = { total_ebt: null, panas_bumi: ["panas-bumi"], sampah_terbarukan: ["biomassa-sampah", "sampah"], surya: ["surya"] };
export function dampakData({ regulasi, tren, proyek }) {
  const deret = Object.fromEntries([...new Set(ATURAN.map((a) => a[1]))].map((t) => [t, deretKapasitas(tren, [t])]));
  const mulai = (tek) => proyek.baris.filter((p) => !TEK_PROYEK[tek] || TEK_PROYEK[tek].includes(p.teknologi)).map((p) => p.cod_aktual?.[0]?.nilai).filter(Number.isFinite);
  const baris = [], kurang = [];
  for (const [id, tek] of ATURAN) {
    const r = regulasi.baris.find((x) => x.id === id);
    if (!r) continue;
    const tahun = Number((r.tanggal_ditetapkan || "").slice(0, 4)) || r.tahun;
    const nama = { id, nomor: r.nomor, jenis: r.jenis, tahun, judul: r.judul, url: r.url_sumber, tek };
    const j = jendela(deret[tek], tahun);
    const cod = mulai(tek);
    if (!j || !cod.length) { kurang.push(nama); continue; } // tanpa tahun operasi, hitungan proyek bukan 0 melainkan tidak diketahui
    baris.push({ ...nama, sebelum: bulat(j.sebelum), sesudah: bulat(j.sesudah), harapan: bulat(j.harapan), selisih: bulat(j.selisih), median: j.median, biasa: bulat(kebiasaan(deret[tek])), proyek: proyekMulai(cod, tahun) });
  }
  const irena = tren.sumber[0];
  return {
    lapis: "publik", dibangun_pada: tanggalData(tren), deret, baris, kurang,
    sumber: [sumber(irena.judul, irena.url, tren.dibangun_pada), sumber("Korpus regulasi METI (tanggal penetapan)", "/regulasi", tanggalData(regulasi)), sumber("Daftar proyek METI (tahun mulai operasi)", "/proyek", tanggalData(proyek))],
  };
}

export function bangun() {
  const tren = baca("kapasitas_tren"), peluang = baca("peluang"), proyek = baca("proyek");
  return {
    proyeksi: proyeksiData({ tren, target: baca("target_realisasi"), kapasitas: baca("target").kapasitas_ebt, angka: baca("angka_kunci") }),
    finansial: finansialData({ investasi: baca("investasi"), peluang, biayaListrik: baca("biaya_listrik") }),
    macet: macetData({ macet: baca("proyek_macet"), proyek, terpadu: baca("proyek_terpadu"), risiko: baca("risiko_proyek") }),
    siap: siapData({ indeks: baca("indeks") }),
    dampak: dampakData({ regulasi: baca("regulasi"), tren, proyek }),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [k, v] of Object.entries(bangun())) {
    fs.writeFileSync(`${AKAR}analisis_${k}.json`, JSON.stringify(v) + "\n");
    console.log(k, fs.statSync(`${AKAR}analisis_${k}.json`).size);
  }
}
