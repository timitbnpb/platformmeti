// REKOMENDASI-150 no 127, 128, 129, 131, 132, 134: fungsi murni yang dipakai layar.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pjbl } from "../public/inti/alat_rumus_buku.js";
import { hitungModel } from "../public/inti/model_keuangan_rumus.js";
import { keParam, bawaan, TEK, SKALA } from "../public/model_keuangan_data.js";
import { tautanModel, KUNCI_MODEL } from "../public/inti/model_tautan.js";
import { ALAT, nilaiMedan } from "../public/alat/registri.js";
import { alat as pltb } from "../public/hitung/alat/pltb.js";
import { buatD, nilaiAwal, jalankan, pakaiBpp } from "../public/hitung/nalar.js";
import { tambahTitik, barisBanding } from "../public/cek_lokasi_banding.js";
import { tambahSkenario, tabelSkenario, barisCsv } from "../public/hitung/skenario.js";
import { insentifProyek, hitungInsentif } from "../public/inti/insentif_rumus.js";
import { jalurHijau } from "../public/inti/jalur_hijau_rumus.js";

const baca = (n) => JSON.parse(readFileSync(`public/data/${n}.json`, "utf8"));
const dekat = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} bukan ${b}`);

/* baca tautan persis seperti model_keuangan.js: semua kunci model dari alamat */
const dariTaut = (href) => { const q = new URL(href, "http://x").searchParams; return Object.fromEntries(KUNCI_MODEL.concat("mw").map((k) => [k, Number(q.get(k))])); };

test("127: angka D03 sama dengan model keuangan untuk isian di tautannya; pajak dan degradasi ikut", () => {
  const d3 = ALAT.find((a) => a.id === "D03"), D = Object.fromEntries(d3.data.map((n) => [n, baca(n)]));
  const r = d3.hitung(nilaiMedan(d3, D, {}), D);
  const taut = r.taut[0][1];
  assert.match(taut, /^\/investasi\?tek=surya-utilitas&.*#model$/);
  const m = hitungModel(keParam(dariTaut(taut)).p).ringkas;
  const nilai = (k) => (r.utama[0] === k ? r.utama[1] : r.rinci.find((x) => x[0] === k)[1]);
  dekat(nilai("irr"), m.irrProyek * 100); dekat(nilai("irr_ekuitas"), m.irrEkuitas * 100); dekat(nilai("dscr_min"), m.dscrMin); dekat(nilai("npv"), m.npvProyek, 1);
  const p = { mw: 1, fk: 50, awal: 10, lanjut: 5, capex: 1000, opex: 0, kontrak: 20, utang: 50, bunga: 10, tenor: 10, kurs: 1000 };
  assert.ok(pjbl({ ...p, pajak: 22 }).irr < pjbl(p).irr);
  assert.ok(pjbl({ ...p, degr: 1 }).irr < pjbl(p).irr);
  assert.equal(pjbl({ ...p, pajak: 101 }), null);
});

test("128: hasil menyebut tahun BPP bila tarif bawaan BPP dipakai; tidak bila diisi sendiri atau tak dipakai", () => {
  const data = { potensi_atlas: baca("potensi_atlas"), peluang: baca("peluang") }, D = buatD(data, baca("hitung_asumsi"));
  const { m, info } = nilaiAwal(pltb, D, { tarif_mode: "sendiri" });
  assert.deepEqual(pakaiBpp(pltb, m, info, { tarif_mode: "sendiri" }).map((x) => [x.isian, x.tahun]), [["tarif", 2020]]);
  assert.equal(pakaiBpp(pltb, m, info, { tarif_mode: "sendiri", tarif: 900 }).length, 0);
  const patok = nilaiAwal(pltb, D, {});
  assert.equal(pakaiBpp(pltb, patok.m, patok.info, {}).length, 0);
});

test("129: paling banyak empat titik, ganda ditolak, tabel berisi komponen dan jarak", () => {
  const titik = (i) => ({ lat: -6 - i, lng: 107, tek: "surya", prov: "Jawa Barat", skor: 60 + i, kom: { sumber: 50 }, gardu_km: 3.2, saluran_km: null, proyek_km: 10, tanggal: "2026-12-29" });
  let d = [];
  for (let i = 0; i < 4; i++) d = tambahTitik(d, titik(i)).daftar;
  assert.equal(tambahTitik(d, titik(4)).galat, "penuh"); assert.equal(tambahTitik(d.slice(0, 2), titik(0)).galat, "ganda");
  const b = barisBanding(d.slice(0, 3), (k) => k, (n) => String(n));
  assert.ok(b.every((r) => r.length === 4));
  assert.equal(b.find((r) => r[0] === "cl.f.saluran (km)")[1], "cl.tanpa");
  assert.equal(b.find((r) => r[0] === "cl.lap.total")[3], "62");
});

test("131: paling banyak tiga skenario; dua skenario tampil dengan selisih", () => {
  const data = { potensi_atlas: baca("potensi_atlas"), peluang: baca("peluang") }, D = buatD(data, baca("hitung_asumsi"));
  const hitung = (m) => jalankan(pltb, nilaiAwal(pltb, D, m).m, D);
  const a = nilaiAwal(pltb, D, {}).m, b = { ...a, skema: "tunai" };
  let d = tambahSkenario([], a).daftar;
  assert.equal(tambahSkenario(d, a).galat, "ganda");
  d = tambahSkenario(d, b).daftar;
  const tab = tabelSkenario(d, hitung), capex = tab.baris.find((x) => x.kunci === "hasil.capex"), irr = tab.baris.find((x) => x.kunci === "ukuran.irr");
  assert.equal(tab.baris.filter((x) => /capex|balik/.test(x.kunci)).length, 2, "baris hasil utama tidak digandakan");
  assert.equal(tab.jumlah, 2); dekat(capex.selisih[0], 0); dekat(irr.selisih[0], irr.nilai[1] - irr.nilai[0]); assert.notEqual(irr.selisih[0], 0);
  assert.equal(barisCsv(tab, (k) => k)[0].length, 4);
  d = tambahSkenario(d, { ...a, angin: 7 }).daftar;
  assert.equal(tambahSkenario(d, { ...a, angin: 8 }).galat, "penuh");
});

test("132: hanya insentif bernilai dan berlaku yang dihitung; dengan insentif IRR naik", () => {
  const ins = baca("insentif").baris, peluang = baca("peluang"), atap = baca("plts_atap_hitung"), bangun = baca("biaya_bangun");
  const v = bawaan(TEK.find((x) => x.id === "surya-utilitas"), "ipp", { skalaRow: bangun.skala.find((r) => r.id === SKALA["surya-utilitas"][0]), peluang, atap, bangun, karbon: baca("karbon_pasar"), faktorLokasi: 1, prov: 1400 }).nilai;
  const surya = insentifProyek(ins, "surya-utilitas");
  assert.deepEqual(surya.filter((r) => r.berNilai).map((r) => r.id).sort(), ["ins_bea_masuk_pembangkit", "ins_tax_allowance_pp78"]);
  assert.ok(surya.every((r) => r.status_berlaku === "berlaku" && r.sumber_url.startsWith("https://peraturan.bpk.go.id/")));
  assert.equal(surya.find((r) => r.id === "ins_tax_holiday").berNilai, false);
  const h = hitungInsentif(v, ins, "surya-utilitas", { porsiImpor: 60, beaMasuk: 10 });
  dekat(h.tanpa.capex, h.dengan.capex * 1.06, 1);
  assert.ok(h.dengan.irrProyek > h.tanpa.irrProyek);
  /* tanpa porsi impor, bea tidak diada-adakan; tanpa insentif terpilih hasilnya sama */
  const k = hitungInsentif(v, ins, "surya-utilitas", { pilih: [] });
  dekat(k.tanpa.irrProyek, k.dengan.irrProyek, 1e-12);
  const pb = insentifProyek(ins, "panas-bumi").map((r) => r.id);
  assert.ok(pb.includes("ins_ppn_panas_bumi") && !surya.some((r) => r.id === "ins_ppn_panas_bumi"));
  /* PP 49/2022 Pasal 28 ayat (3): PPN tidak dipungut hanya bila bea masuk ikut dibebaskan */
  assert.equal(ins.find((r) => r.id === "ins_ppn_panas_bumi").nilai.pasal, "Pasal 28 ayat (3) huruf h");
  const pbm = (pilih) => hitungInsentif(v, ins, "panas-bumi", { porsiImpor: 60, beaMasuk: 10, pilih }).dengan.v.capexUsdKw;
  dekat(pbm(["ins_ppn_panas_bumi"]), pbm([]), 1e-9);
  dekat(pbm(["ins_ppn_panas_bumi", "ins_bea_masuk_pembangkit"]), v.capexUsdKw, 1e-9);
  assert.ok(pbm(["ins_bea_masuk_pembangkit"]) > v.capexUsdKw);
  const link = dariTaut(tautanModel("surya-utilitas", h.dengan.v));
  dekat(hitungModel(keParam(link).p).ringkas.irrProyek, h.dengan.irrProyek, 1e-12);
});

test("134: tiga jalur memberi biaya per tahun; masukan kosong ditolak", () => {
  const plts = { harga: 11e6, om: 1, susut: 0.5, umur: 27, diskonto: 5, inverterTahun: 12, inverterPersen: 8 };
  const r = jalurHijau({ kwh: 1e6, tarif: 1444.7, tarifPpa: 1228, hargaRec: 35000, pvout: 1300, plts });
  assert.deepEqual(r.jalur.map((j) => j.id), ["rec", "atap", "ppa"]);
  dekat(r.jalur[0].biaya, 35e6); dekat(r.jalur[0].total, 1444.7e6 + 35e6); dekat(r.jalur[2].total, 1228e6);
  assert.ok(r.jalur[1].biaya > 0 && r.jalur[1].biaya < r.pln);
  assert.equal(jalurHijau({ kwh: 0, tarif: 1444.7, pvout: 1300, plts }), null);
  assert.equal(jalurHijau({ kwh: 1e6, tarif: 1444.7, tarifPpa: 0, hargaRec: 35000, pvout: 1300, plts }).jalur[2].biaya, null);
});
