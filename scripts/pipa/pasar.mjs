// Pusat data pasar (/pasar): satu berkas kecil public/data/pasar.json dari sumber yang sudah ada, plus kurs harian acuan ECB.
// node scripts/pipa/pasar.mjs [--kurs] --tanggal=YYYY-MM-DD   (--kurs menarik kurs terbaru; tanpa itu kurs lama dipertahankan)
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { kanonik } from "../../public/inti/agregat_proyek.js";

const D = "public/data/", baca = (f) => JSON.parse(readFileSync(D + f, "utf8"));
export const rataBulan = (rates) => {
  const m = {};
  for (const [tgl, r] of Object.entries(rates)) (m[tgl.slice(0, 7)] ||= []).push(r.IDR);
  return Object.entries(m).map(([bulan, v]) => ({ bulan, nilai: Math.round(v.reduce((a, b) => a + b, 0) / v.length) }));
};
/** MW beroperasi dan konstruksi per provinsi dari proyek terlacak (tanpa dugaan kembar). */
export function perProvinsi(terpadu) {
  const o = {}, kosong = () => ({ n: 0, mw: 0 });
  for (const r of kanonik(terpadu)) {
    if (!["beroperasi", "konstruksi"].includes(r.status)) continue;
    const x = (o[r.prov_kode || "-"] ||= { nama: r.prov || null, beroperasi: kosong(), konstruksi: kosong() }), s = x[r.status];
    s.n++; s.mw = Math.round((s.mw + (r.mw || 0)) * 100) / 100;
  }
  return o;
}
/** Kapasitas terpasang dan potensi panas bumi resmi per provinsi; provinsi tanpa angka tidak ditulis (bukan nol). */
export function resmi(baris) {
  const ambil = (k) => {
    const ada = baris.filter((b) => b[k]?.nilai != null), s = ada[0]?.[k];
    return { tahun: s?.tahun, sumber: { penerbit: "Kementerian ESDM", judul: `${s?.sumber}, ${s?.halaman}`, url: s?.url }, per_prov: Object.fromEntries(ada.map((b) => [b.kode, { nama: b.nama, mw: b[k].nilai }])) };
  };
  return { terpasang: ambil("terpasang_mw"), panas_bumi: ambil("potensi_panas_bumi") };
}
async function kurs() {
  const u = "https://api.frankfurter.dev/v1/2021-01-01..?base=USD&symbols=IDR", r = await fetch(u, { headers: { "user-agent": "renewable-news-research/0.1" } });
  if (!r.ok) throw new Error("kurs " + r.status);
  const d = await r.json(), tgl = Object.keys(d.rates).sort().at(-1);
  return { terakhir: { tanggal: tgl, nilai: d.rates[tgl].IDR }, bulanan: rataBulan(d.rates).filter((x) => x.bulan >= "2021-01"), sumber: { penerbit: "European Central Bank via Frankfurter", judul: "Euro foreign exchange reference rates (USD/IDR)", url: "https://frankfurter.dev/" } };
}
/** Turunkan kurs terakhir ke modul rumus (public/inti/kurs.js) dan asumsi kalkulator (alat_asumsi.json). */
export function tulisKurs({ tanggal, nilai }) {
  const ganti = (f, pola, baru) => writeFileSync(f, readFileSync(f, "utf8").replace(pola, baru));
  ganti("public/inti/kurs.js", /KURS_USD_IDR = \d+/, `KURS_USD_IDR = ${nilai}`);
  ganti("public/inti/kurs.js", /KURS_TANGGAL = "[^"]*"/, `KURS_TANGGAL = "${tanggal}"`);
  ganti(D + "alat_asumsi.json", /"kurs": \{[^}]*\}/, `"kurs": ${JSON.stringify({ nilai, satuan: "Rp/USD", sumber: `Bank Sentral Eropa, kurs acuan ${tanggal}`, tahun: tanggal.slice(0, 4), url: "https://frankfurter.dev/", tingkat: "resmi" })}`);
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split("="))), lama = (() => { try { return baca("pasar.json"); } catch { return {}; } })();
  const terpadu = baca("proyek_terpadu.json"), hk = baca("harga_komponen.json"), kb = baca("karbon_pasar.json"), tr = baca("target_realisasi.json");
  const deret = (id) => { const s = hk.deret.find((x) => x.id === id), src = hk.sumber.find((x) => x.id === s.titik.at(-1).sumber_id); return { satuan: s.satuan, titik: s.titik.toSorted((a, b) => a.x - b.x).filter((p) => p.x >= 2010).map((p) => ({ x: p.x, y: p.y })), sumber: { penerbit: src.penerbit, judul: src.judul, url: src.url } }; };
  const bauran = ["ken-2030", "rukn-2030", "rukn-2034", "jetp-ebt"].map((id) => { const x = tr.target.find((y) => y.id === id), a = x.terbaru; // realisasi yang sama dengan /target (ESDM)
    return { id, nama: x.nama, nilai: x.nilai, tahun: x.tahun, kini: a.v, kini_tahun: Math.floor(a.t), url: x.url, dokumen: x.dokumen, pembanding: x.sumberRealisasi }; });
  const k = kb.idxcarbon.bulanan, sk = kb.sumber.find((x) => x.id === kb.idxcarbon.sumber_id);
  const o = {
    lapis: "publik", dibangun_pada: arg.tanggal ?? new Date().toISOString().slice(0, 10), resmi: resmi(baca("wilayah.json").baris), proyek: { per_prov: perProvinsi(terpadu), dibangun_pada: terpadu.dibangun_pada },
kapasitas_gw: (({ nilai, tahun, sumber }) => ({ nilai: nilai / 1000, tahun, sumber: { penerbit: "Kementerian ESDM", judul: sumber.nama, url: sumber.url } }))(baca("angka_kunci.json").angka.find((x) => x.id === "kapasitas_terbarukan")),
    bauran, modul: deret("modul"), baterai: deret("pack"), sistem_baterai: deret("sistem-baterai"),
    karbon: { satuan: "Rp/tCO2e", titik: k.map((x) => ({ bulan: x.periode, nilai: x.harga_rata, volume: x.volume })), sumber: { penerbit: sk.penerbit, judul: sk.judul, url: sk.url } },
    kurs: "kurs" in arg ? await kurs().catch((e) => { console.error("kurs lama dipakai:", e.message); return lama.kurs; }) : lama.kurs,
  };
  writeFileSync(D + "pasar.json", JSON.stringify(o) + "\n");
  if (o.kurs?.terakhir) tulisKurs(o.kurs.terakhir);
  console.log("pasar.json", JSON.stringify(o).length, o.kurs?.terakhir, Object.keys(o.proyek.per_prov).length, "provinsi", o.kapasitas_gw);
}
