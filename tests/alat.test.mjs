// Kotak alat (/alat): tiap rumus diuji dengan contoh yang dihitung tangan, tiap alat dihitung dengan data asli public/data dan kamus tiga bahasa.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mikrohidro, turbinAngin, cofiring, lahanPlts, lindungNilai, utangMaks, tkdnGabung, kebutuhanRec, emisiProduk, targetDaerah, offGrid, batasAtas, barisPatokan, hargaPatokan, lcoeCepat, konversi, biayaKendaraan, spklu, biogasTernak, biogasPome } from "../public/inti/alat_rumus.js";
import { ALAT, KELOMPOK, nilaiMedan } from "../public/alat/registri.js";
import { TAHUN_DATA } from "../public/hitung/rumus/bauran-daerah.js";

const baca = (n) => JSON.parse(readFileSync(`public/data/${n}.json`, "utf8"));
const dekat = (a, b, e = 0.01) => assert.ok(Math.abs(a - b) <= e, `${a} bukan ${b}`);
const data = (x) => Object.fromEntries(x.data.map((n) => [n, baca(n)]));
const hitung = (id, isian) => { const x = ALAT.find((a) => a.id === id), D = data(x); return x.hitung(nilaiMedan(x, D, isian), D); };
const angka = (r, k) => (r.utama[0] === k ? r.utama[1] : r.rinci.find((b) => b[0] === k)?.[1]);

test("B03 di luar jaringan: panel dan baterai", () => {
  // 100 kWh/hari; 1460 kWh/kWp/th = 4 per hari; x 0,8 = 3,2; panel 31,25 kWp. Baterai 100 x 2 / (0,8 x 0,8) = 312,5 kWh.
  const r = offGrid({ kwhHari: 100, pvout: 1460, hari: 2, dod: 0.8, effSistem: 0.8, effBaterai: 0.8 });
  dekat(r.kwp, 31.25); dekat(r.kwhBaterai, 312.5);
  assert.equal(offGrid({ kwhHari: null, pvout: 1460, hari: 2, dod: 0.8, effSistem: 0.8, effBaterai: 0.8 }), null);
});

test("B04 harga patokan: pita kapasitas, faktor lokasi, pengali, harga tetap", () => {
  assert.equal(batasAtas("s.d. 1 MW"), 1); assert.equal(batasAtas(">1-3 MW"), 3); assert.equal(batasAtas(">100 MW"), Infinity); assert.equal(batasAtas("semua"), Infinity);
  const B = baca("keuangan").baris;
  assert.equal(barisPatokan(B, "PLTS", "standar", 3).kapasitas, ">1-3 MW");
  assert.equal(barisPatokan(B, "PLTS", "standar", 3.5).kapasitas, ">3-5 MW");
  assert.equal(barisPatokan(B, "PLTS", "standar", 0), null);
  // PLTS ekspansi 10 MW di Sumatera (F 1,1): 8,26 x 1,1 x 0,8 = 7,2688 sen; kurs 18.429 -> Rp1.340
  const h = hargaPatokan(barisPatokan(B, "PLTS", "ekspansi", 10), 1.1);
  dekat(h.awal, 7.2688, 1e-9); dekat(h.lanjut, 3.968, 1e-9);
  dekat(angka(hitung("B04", { tek: "PLTS", varian: "ekspansi", mw: "10", prov: "12" }), "patokan_awal"), 1339.6, 0.1);
  const tetap = B.find((b) => b.kelompok === "tarif" && !b.pakai_faktor_f && b.teknologi === "PLTS");
  assert.equal(hargaPatokan(tetap, 1.5).awal, tetap.thn_1_10_dasar);
});

test("B05 LCOE", () => {
  // bunga 0: (1000/10 + 20) / (8760 x 0,5 = 4380) x 100 = 2,7397 sen; x 16000 / 100 = Rp438,36
  const r = lcoeCepat({ capex: 1000, opex: 20, fk: 50, umur: 10, wacc: 0, kurs: 16000 });
  dekat(r.sen, 2.7397, 1e-4); dekat(r.rp, 438.36);
  assert.equal(lcoeCepat({ capex: 1000, opex: 20, fk: 0, umur: 10, wacc: 8, kurs: 16000 }), null);
});

test("B06 dan B07: emisi dan nilai kredit", () => {
  // 10 MW x 8760 x 20% = 17.520 MWh; x 1,01 (Jawa-Bali) = 17.695,2 t; x Rp50.000 = Rp884,76 juta; x 10 th
  dekat(angka(hitung("B06", { mw: "10", fk: "20", grid: "jawa-bali" }), "tco2"), 17695.2);
  const r = hitung("B07", { mw: "10", fk: "20", grid: "jawa-bali", harga: "50000", umur: "10" });
  dekat(angka(r, "nilai_tahun"), 884760000, 1); dekat(angka(r, "nilai_umur"), 8847600000, 10);
});

test("B08 konversi energi", () => {
  assert.equal(konversi(1, "GWh", "GJ"), 3600);
  dekat(konversi(1, "TOE", "GJ"), 41.868, 1e-9);
  dekat(konversi(1, "SBM", "GJ"), 6.1193, 1e-4);
  dekat(konversi(1, "GWh", "SBM"), 588.3, 0.1);
  assert.equal(konversi(1, "GWh", "xx"), null);
});

test("B10 kendaraan listrik", () => {
  // 1000 km / 10 km per liter x Rp10.000 = Rp1.000.000; 150 kWh / 0,9 x Rp1.500 = Rp250.000
  const r = biayaKendaraan({ km: 1000, kmPerLiter: 10, bensin: 10000, kwh100: 15, tarif: 1500, rugi: 10 });
  assert.equal(r.bbm, 1000000); dekat(r.listrik, 250000); dekat(r.hemat, 750000);
  assert.equal(biayaKendaraan({ km: 1000, kmPerLiter: 0, bensin: 10000, kwh100: 15, tarif: 1500 }), null);
});

test("B11 stasiun pengisian", () => {
  // 1 unit Rp100 juta; 1 sesi x 100 kWh x 365 = 36.500 kWh; margin x Rp1.000 = Rp36,5 juta; tanpa O&M -> balik 2,74 th; npv tanpa diskonto 5 th = 82,5 juta
  const r = spklu({ unit: 1, capex: 1e8, sesi: 1, kwhSesi: 100, jual: 2500, beli: 1500, opexPersen: 0, umur: 5, diskonto: 0 });
  assert.equal(r.margin, 36500000); dekat(r.balik, 2.7397, 1e-3); dekat(r.npv, 82500000, 1);
});

test("B12 biogas", () => {
  // 10 ekor x 2 m3 = 20 m3; x 60% x 35,8 / 3,6 x 30% = 35,8 kWh/hari
  dekat(biogasTernak({ ekor: 10, gasPerEkor: 2, metana: 60, eff: 30 }).kwhHari, 35.8);
  // 60 t x 20 jam x 0,65 = 780 m3; x 0,328 GJ = 255,84 GJ = 71.066,7 kWh; x 38% = 27.005,3
  const r = biogasPome({ tph: 60, jam: 20, hari: 300, pomePerTbs: 0.65, gjPerM3: 0.328, eff: 38 });
  assert.equal(r.pome, 780); dekat(r.kwhHari, 27005.33); dekat(r.mwhTahun, 8101.6, 0.1);
});

test("B01, B02, B09 memakai mesin yang ada dan data asli", () => {
  // ukuran mengikuti pemakaian siang (bawaan contoh 40%); daya tersambung hanya peringatan; pada 100% atap 40 m2 membatasi 12 panel 550 Wp
  const r = hitung("B01", { tagihan: "1500000", daya: "1300", siang: "100" });
  dekat(angka(hitung("B01", { tagihan: "1500000" }), "hemat_bulan"), 600000, 1);
  dekat(angka(r, "kwp"), 6.6); assert.ok(r.catatan.some((c) => c[0] === "lewat_daya"));
  assert.ok(angka(hitung("B02", {}), "hemat_bulan") > 0);
  // 500 kWh/hari: diesel 20000 x 0,28 + 500 = 6.100; EBT 2.880; hemat (3.220) x 182.500 = 587,65 juta
  dekat(angka(hitung("B09", { kwh: "500", solar: "20000", sfc: "0.28", om: "500", ebt: "2880" }), "hemat_tahun"), 587650000, 1);
});

test("isian kosong bukan 0; pilihan asing kembali ke bawaan; bawaan mengikuti pilihan", () => {
  assert.equal(hitung("B01", { tagihan: "" }), null);
  for (const id of ["B01", "B02"]) for (const k of ["harga", "porsi", "daya"]) for (const n of ["", "0", "-5"]) assert.equal(hitung(id, { [k]: n }), null, `${id} ${k}=${n}`);
  for (const n of ["", "-3"]) assert.equal(angka(hitung("B07", { umur: n }), "nilai_umur"), null);
  // umur dipakai sebagai panjang deret: angka besar ditolak, bukan membekukan layar
  for (const id of ["B05", "B11"]) assert.equal(hitung(id, { umur: "1e15" }), null, id);
  // elpiji mengikuti kadar metana
  assert.equal(angka(hitung("B12", { metana: "0" }), "lpg_setara"), 0);
  assert.equal(hitung("B01", { tagihan: "-5" }), null);
  const x = ALAT.find((a) => a.id === "B05"), D = data(x);
  assert.equal(nilaiMedan(x, D, { tek: "abc" }).tek, "plts-utilitas-dunia");
  assert.equal(nilaiMedan(x, D, { tek: "pltp-indonesia" }).capex, 6042);
});

test("tiap alat: hasil dari bawaan, kamus lengkap tiga bahasa, asumsi berasal-usul", () => {
  assert.deepEqual(ALAT.map((x) => x.id).slice(0, 24), Array.from({ length: 24 }, (_, i) => "B" + String(i + 1).padStart(2, "0")));
  assert.equal(new Set(ALAT.map((x) => x.id)).size, ALAT.length);
  for (const [k, a] of Object.entries(baca("alat_asumsi").asumsi)) {
    assert.ok(Number.isFinite(a.nilai) && a.satuan && a.tahun, k);
    assert.ok(a.sumber ? a.url : a.tingkat === "hipotesis", `${k}: tanpa sumber wajib hipotesis`);
  }
  const kamus = ["id", "en", "zh"].map((b) => JSON.parse(readFileSync(`public/i18n/${b}.json`, "utf8")));
  for (const x of ALAT.filter((a) => !a.periksa)) {
    assert.ok(KELOMPOK.includes(x.untuk), x.id);
    const D = data(x), pilihan = x.medan(D, {}).find((m) => m.opsi?.some((o) => o.k?.startsWith("jenis_")));
    for (const isian of pilihan ? pilihan.opsi.map((o) => ({ [pilihan.k]: o.v })) : [{}]) {
      const v = nilaiMedan(x, D, isian), r = x.hitung(v, D);
      assert.ok(r && Number.isFinite(r.utama[1]), `${x.id}: bawaan tanpa hasil`);
      const perlu = ["judul", "ringkas", ...Array.from({ length: x.rumus }, (_, i) => "r" + (i + 1))].map((s) => `alat.${x.id}.${s}`);
      for (const m of x.medan(D, v)) {
        perlu.push("alat.m." + m.k);
        if (m.sat && m.sat !== "") perlu.push("alat.sat." + m.sat);
        for (const o of m.opsi || []) if (o.k) perlu.push("alat.o." + o.k);
      }
      for (const [k, , sat] of [r.utama, ...r.rinci]) {
        if (k[0] !== "=") perlu.push("alat.h." + k);
        if (sat && sat !== "teks" && sat[0] !== "=") perlu.push("alat.sat." + sat);
      }
      if (r.batang) perlu.push("alat.h." + r.batang.judul, ...r.batang.baris.map((b) => "alat.h." + b[0]));
      for (const [c] of r.catatan) perlu.push("alat.c." + c);
      for (const d of kamus) assert.deepEqual(perlu.filter((k) => !d[k]), [], x.id);
    }
  }
});

test("B05 hidro kecil: biaya operasi tidak ada di sumber, jadi kosong dan bukan 0", () => {
  const x = ALAT.find((a) => a.id === "B05"), D = data(x);
  assert.equal(nilaiMedan(x, D, { tek: "pltm-asia-lain" }).opex, null);
  assert.equal(hitung("B05", { tek: "pltm-asia-lain" }), null);
  assert.ok(hitung("B05", { tek: "pltm-asia-lain", opex: "50" }));
});

test("B13 sampai B16: mikrohidro, angin, cofiring, lahan", () => {
  // 9,81 x 0,5 x 20 x 0,7 = 68,67 kW; x 8760 x 50% = 300,77 MWh
  const h = mikrohidro({ debit: 0.5, head: 20, eta: 70, fk: 50 }); dekat(h.kw, 68.67); dekat(h.mwh, 300.77);
  const a = turbinAngin({ mw: 1, v: 6, ukur: 100, hub: 100, rugi: 0 });
  dekat(a.vHub, 6, 1e-9); assert.ok(a.fk > 15 && a.fk < 30); dekat(a.mwh, 87.6 * a.fk);
  // 100 MW x 8760 x 50% = 438.000 MWh; x 3,6 / 0,36 = 4.380.000 GJ; x 10% / 12 GJ/t = 36.500 t
  dekat(cofiring({ mw: 100, fk: 50, eff: 36, persen: 10, lhv: 12 }).ton, 36500);
  assert.deepEqual(lahanPlts({ mwp: 1, wp: 500, haPerMwp: 1.2, pvout: 1400 }), { panel: 2000, ha: 1.2, mwh: 1400 });
  assert.equal(mikrohidro({ debit: null, head: 20, eta: 70, fk: 50 }), null);
});

test("B17 sampai B19: lindung nilai, utang, TKDN", () => {
  // 100 USD, 4 th, 10% x Rp10: premi th1 = 100, saldo 100/75/50/25 -> total 250
  assert.equal(lindungNilai({ pinjaman: 100, tenor: 4, premi: 10, porsi: 100, kurs: 10 }).total, 250);
  // bunga 0: cicilan maks 130/1,3 = 100; x 5 th = 500; utang 250 -> cicilan 50 -> DSCR 2,6
  const u = utangMaks({ cfads: 130, dscr: 1.3, bunga: 0, tenor: 5, utang: 250 }); dekat(u.maks, 500); dekat(u.dscrUtang, 2.6);
  dekat(utangMaks({ cfads: 110, dscr: 1, bunga: 10, tenor: 1 }).maks, 100);
  dekat(tkdnGabung([{ nilai: 60, persen: 50 }, { nilai: 40, persen: 25 }, { nilai: null, persen: null }]).persen, 40);
  assert.equal(tkdnGabung([{ nilai: 60, persen: null }]), null);
});

test("B22 sampai B24: REC, emisi produk, target daerah", () => {
  assert.equal(kebutuhanRec({ mwh: 1000, target: 50, sendiri: 100, harga: 10 }).biaya, 4000);
  // listrik (100-50) x 1 = 50 t; solar 1000 liter x 0,0361 GJ x 74,1 / 1000 = 2,675 t; proses 7,325 -> 60 t / 10 t = 6
  dekat(emisiProduk({ produksi: 10, listrik: 100, bersih: 50, fe: 1, bahan: "solar", pakai: 1000, proses: 7.325 }).perTon, 6, 1e-3);
  // 1000 MW tetap; 20% = 200; kini 100; 10 tahun -> 10 MW/th
  // 900 GWh terjual, rugi 10% -> 1000 GWh dibangkitkan; 20% = 200; kini 10% = 100; tambahan 100 GWh, separuh surya (cf 20%) separuh air (cf 50%)
  const td = targetDaerah({ persen: 20, tahun: 2034, dasar: 2024, beban: 900, ebtAwal: 10, tumbuh: 0, rugi: 10, porsi: { surya: 50, hidro: 50, bumi: 0 }, cf: { surya: 20, hidro: 50 } });
  dekat(td.tambahMwh, 100000, 1e-6); dekat(td.tek[0].mw, 50000 / 1752, 1e-6); dekat(td.tek[1].mw, 50000 / 4380, 1e-6); dekat(td.perTahun, td.mw / 10, 1e-9);
  const dasarTd = { persen: 20, tahun: 2034, dasar: 2024, beban: 900, ebtAwal: 10, tumbuh: 0, rugi: 10, porsi: { surya: 100 }, cf: { surya: 20 } };
  assert.equal(targetDaerah({ ...dasarTd, porsi: { surya: 0 } }), null);
  assert.equal(targetDaerah({ ...dasarTd, cf: { surya: 0 } }), null);
  assert.equal(targetDaerah({ ...dasarTd, tahun: 2024 }), null);
  const b24 = hitung("B24", { prov: "32" });
  assert.ok(b24.rinci.some(([k]) => k.startsWith("mwh_")) && b24.rinci.some(([k]) => k.startsWith("mw_")) && angka(b24, "tambah_mwh") > 0);
  assert.ok(hitung("B24", { prov: "32", cf_surya: "25" }).utama[1] !== b24.utama[1] || b24.rinci.every(([k]) => k !== "mw_surya"), "faktor kapasitas bisa diubah");
  assert.match(b24.taut[0][1], /^\/hitung#bauran-daerah\?prov=32&target=/);
  const x = ALAT.find((a) => a.id === "B24"), D = data(x);
  /* isian yang sama harus memberi hasil yang sama di /hitung#bauran-daerah, termasuk tahun dasar */
  const bawa = Object.fromEntries(new URLSearchParams(b24.taut[0][1].split("?")[1]));
  const dasarHitung = TAHUN_DATA, vb = nilaiMedan(x, D, { prov: "32" });
  assert.equal(b24.rinci.find(([k]) => k === "dari_tahun")[1], String(dasarHitung));
  const lama = (+bawa.ebt_awal / 100) * (+bawa.beban / (1 - bawa.rugi / 100));
  const baru = (bawa.target / 100) * (+bawa.beban * (1 + bawa.tumbuh / 100) ** (bawa.tahun_akhir - dasarHitung) / (1 - bawa.rugi / 100)) - lama;
  dekat(angka(b24, "tambah_mwh"), baru * 1000, 1e-3);
  for (const k of ["surya", "bayu", "bio"]) assert.equal(+bawa["cf_" + k], vb["cf_" + k], k);
  for (const k of ["gwh_jual", "ebt_listrik"]) {
    const m = x.medan(D, vb).find((m) => m.k === k);
    assert.deepEqual([m.asal.tahun, m.asal.url], [String(D.statistik_pln.tahun), D.statistik_pln.url], k);
  }
  const catat = (isian) => hitung("B24", { prov: "32", ...isian }).catatan.some(([k]) => k === "target_cf");
  assert.ok(!catat({}) && catat({ cf_hidro: "40" }) && !catat({ cf_surya: "25" }));
  const tanpa = D.rued.baris.find((b) => b.realisasi && !b.target);
  assert.equal(nilaiMedan(x, D, { prov: tanpa.kode }).porsi_target, null);
  assert.equal(hitung("B24", { prov: tanpa.kode }), null);
});

test("B20 dan B21: tiap butir berkamus, tautan aturan ada di regulasi.json", () => {
  const ada = new Set(baca("regulasi").baris.map((b) => b.id));
  const kamus = ["id", "en", "zh"].map((b) => JSON.parse(readFileSync(`public/i18n/${b}.json`, "utf8")));
  for (const x of ALAT.filter((a) => a.periksa)) {
    const butir = x.periksa.flatMap(([, b]) => b);
    assert.equal(new Set(butir.map((b) => b[0])).size, butir.length, x.id);
    for (const [, dasar] of butir) for (const [, id] of dasar) assert.ok(!id || ada.has(id), `${x.id}: ${id}`);
    const perlu = ["judul", "ringkas", "r1", "r2", ...x.periksa.map(([g]) => "g." + g), ...butir.map((b) => "k." + b[0])].map((s) => `alat.${x.id}.${s}`);
    for (const d of kamus) assert.deepEqual(perlu.filter((k) => !d[k]), [], x.id);
  }
});

test("tiap alat memakai ikon yang ada di sprite", () => {
  const sprite = readFileSync("public/img/ikon.svg", "utf8");
  for (const x of ALAT) assert.ok(sprite.includes(`id="i-${x.ikon}"`), `${x.id}: ${x.ikon}`);
});

test("/alat dan /hitung: topik yang sama memakai angka yang sama", () => {
  const A = baca("alat_asumsi").asumsi, H = baca("hitung_asumsi").asumsi;
  /* [kunci /alat, kunci /hitung, faktor satuan] */
  for (const [a, h, f = 1] of [
    ["kurs", "kurs_rp_usd"], ["kurs_eur", "kurs_rp_eur"], ["bensin", "harga_bensin"], ["solar", "harga_solar_nonsubsidi"], ["dod", "baterai_dod"], ["eff_baterai", "baterai_efisiensi"],
    ["eff_pulang_pergi", "baterai_efisiensi"], ["umur_baterai", "baterai_umur"], ["fk_pltm", "pltmh_faktor_kapasitas", 100], ["eff_air", "pltmh_efisiensi", 100], ["eff_pltu", "pltu_efisiensi", 100],
    ["genset_eff", "genset_biogas_efisiensi", 100], ["pome_eff", "pltbg_efisiensi", 100], ["wacc", "diskonto"], ["umur_plts", "plts_umur"], ["tumbuh_listrik", "beban_tumbuh"],
    ["spklu_jual", "spklu_tarif"], ["spklu_beli", "tarif_l"], ["ev_kml", "bensin_mobil_konsumsi"], ["ev_kwh100", "ev_mobil_konsumsi", 100], ["ev_rugi", "ev_rugi_isi"],
    ["harga_rec", "rec_harga"], ["porsi_utang", "porsi_pinjaman"], ["tenor_utang", "tenor_pinjaman"],
  ]) assert.ok(Math.abs(A[a].nilai - H[h].nilai * f) < 1e-6, `${a}=${A[a].nilai}, /hitung ${h}=${H[h].nilai * f}`);
});

test("/alat dan /hitung saling tertaut: padanan topik hanya menyebut alat yang ada", async () => {
  const { PADANAN, terpandu } = await import("../public/alat/padanan.js");
  for (const [h, a] of Object.entries(PADANAN)) {
    assert.ok(readFileSync(`public/hitung/alat/${h}.js`, "utf8"), h);
    for (const id of a) assert.ok(ALAT.some((x) => x.id === id), id);
  }
  assert.equal(terpandu("B01"), "plts-rumah");
  assert.equal(terpandu("B08"), undefined);
});
