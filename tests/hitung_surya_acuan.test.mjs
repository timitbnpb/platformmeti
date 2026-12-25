// K-4: kalkulator surya diperiksa terhadap acuan luar. Angka acuan dicatat 25 Des 2026:
//  - Global Solar Atlas (api.globalsolaratlas.info/data/lta) di lima titik ibu kota provinsi;
//  - NASA POWER klimatologi ALLSKY_SFC_SW_DWN (kWh/m2/hari) di titik yang sama (PVGIS sedang ditutup sementara);
//  - rasio kinerja 78 sampai 83 persen dan contoh ekonomi 100 kWp dari buku "PLTS untuk Semua" (2026), halaman PDF 60 dan 86 sampai 88.
// Selisih yang ditemukan dijelaskan di public/data/panduan_energi.json (periksa_surya) dan dikunci di sini.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { arusKas } from "../public/hitung/uang.js";
import { rantaiRugi } from "../public/hitung/rumus/plts-darat.js";
import { alat as usaha } from "../public/hitung/alat/plts-usaha.js";
import { alat as rumah } from "../public/hitung/alat/plts-rumah.js";
import { buatD, nilaiAwal, jalankan } from "../public/hitung/nalar.js";

const J = (f) => JSON.parse(readFileSync(new URL("../public/data/" + f, import.meta.url), "utf8"));
const atlas = J("potensi_atlas.json"), berkas = J("hitung_asumsi.json");
const prov = (kode) => atlas.baris.find((p) => p.kode === kode);
const dalam = (a, b, persen, pesan) => assert.ok(Math.abs(a / b - 1) * 100 <= persen, `${pesan}: ${a} vs ${b}`);

// [kode provinsi, PVOUT kWh/kWp, GHI, GTI optimum kWh/m2 (Global Solar Atlas), GHI NASA POWER kWh/m2/hari]
const TITIK = [["31", 1319.6, 1648.9, 1663.5, 4.8324], ["51", 1626.9, 1998.3, 2036.4, 5.5642], ["53", 1687.9, 2091.1, 2154.4, 5.9189], ["12", 1298.3, 1632.0, 1633.3, 4.6865], ["91", 1432.7, 1799.2, 1803.2, 4.8334]];

test("sumber daya surya di alat sama dengan Global Solar Atlas (selisih di bawah 1 persen)", () => {
  for (const [kode, pvout, ghi, gti] of TITIK) {
    const p = prov(kode);
    dalam(p.pvout_kwh_per_kwp_tahun, pvout, 1, kode + " PVOUT");
    dalam(p.ghi_kwh_per_m2_tahun, ghi, 1, kode + " GHI");
    dalam(p.gti_optimal_kwh_per_m2_tahun, gti, 1, kode + " GTI");
  }
});

test("radiasi mendatar NASA POWER berbeda paling banyak 8 persen dari angka alat (petak NASA POWER lebih kasar)", () => {
  const beda = TITIK.map(([kode, , , , harian]) => ((harian * 365) / prov(kode).ghi_kwh_per_m2_tahun - 1) * 100);
  for (const b of beda) assert.ok(Math.abs(b) <= 8, String(b));
  assert.ok(Math.min(...beda) > -2.5 && Math.max(...beda) < 7.5, beda.join(" "));
});

test("rasio kinerja PLTS darat: di rentang buku 78 sampai 83 persen (dataran rendah) dan 2 sampai 4,5 persen di atas Global Solar Atlas", () => {
  const A = (k) => berkas.asumsi[k].nilai;
  for (const p of atlas.baris) {
    const { pr } = rantaiRugi({ suhu: p.suhu_udara_c, rasio: A("plts_rasio_dc_ac"), kotor: A("plts_rugi_kotor"), bayangan: 1 }, A);
    // dataran rendah: di rentang buku; lokasi sejuk (Papua Pegunungan) lebih tinggi karena rugi suhu kecil
    if (p.suhu_udara_c >= 22) assert.ok(pr >= 0.78 && pr <= 0.83, `${p.provinsi} PR ${pr}`);
    else assert.ok(pr > 0.83 && pr < 0.86, `${p.provinsi} PR ${pr}`);
    const gsa = p.pvout_kwh_per_kwp_tahun / p.gti_optimal_kwh_per_m2_tahun;
    assert.ok(pr / gsa > 1.02 && pr / gsa < 1.045, `${p.provinsi} PR alat ${pr} vs GSA ${gsa}`);
  }
});

// Contoh buku: 100 kWp, Rp10,5 juta per kWp, 1.350 kWh/kWp, terpakai sendiri 95 persen, tarif Rp1.444,70, susut 0,5 persen per tahun,
// operasi 1,5 persen capex naik 3 persen per tahun, 25 tahun, diskonto 8 persen.
const capex = 1.05e9, kwhPakai = (y) => 135000 * 0.95 * (1 - 0.005) ** (y - 1);
const dasar = { capex, opexTahun: (y) => capex * 0.015 * 1.03 ** (y - 1), manfaatTahun: (y) => kwhPakai(y) * 1444.7, umur: 25, diskonto: 0.08 };

test("mesin arus kas menghasilkan angka contoh 100 kWp di buku", () => {
  const r = arusKas({ ...dasar, kwh: kwhPakai });
  assert.equal(Math.round(r.arus.proyek[1]), 169532775);            // arus kas tahun pertama
  assert.ok(Math.abs(r.ukuran.npv - 630300620) < 1000, String(r.ukuran.npv));
  assert.equal((r.ukuran.irr * 100).toFixed(2), "14.84");
  assert.equal(r.ukuran.balik.toFixed(2), "6.34");
  assert.equal(Math.round(r.ukuran.lcoe), 965);                      // per kWh terpakai
});

test("skenario kredit buku: 70 persen, bunga 8 persen, 7 tahun", () => {
  const r = arusKas({ ...dasar, skema: { utang: 0.7, bunga: 0.08, tenor: 7 } });
  assert.equal(Math.round(r.arus.proyek[1] - r.arus.ekuitas[1]), 141173215);   // cicilan per tahun
  assert.equal((r.ukuran.irr * 100).toFixed(2), "19.21");
  assert.equal(r.ukuran.dscr.toFixed(2), "1.14");
  assert.equal(r.ukuran.balik.toFixed(2), "7.92");
});

test("alat PLTS usaha pada isian buku: produksi sama; hasil lebih baik karena anggapan alat yang berbeda", () => {
  const D = buatD({ potensi_atlas: atlas }, berkas);
  const { m } = nilaiAwal(usaha, D, { pvout: 1350, tarif: 1444.7, luas: 600, modul_wp: 500, pakai_bulan: 200000, daya: 2000, bayangan: 0, harga_kwp: 10500000, om: 1.5, naik: 0, pajak: 0, diskonto: 8, siang: 60, hari: 7, libur: 100 });
  const h = jalankan(usaha, m, D);
  assert.deepEqual(h.tolak, []);
  assert.equal(h.utama.find((u) => u.id === "kwp").nilai, 100);
  assert.equal(h.produksi.tahunan_kwh, 135000);                      // 100 kWp x 1.350 kWh/kWp, sama dengan buku
  assert.equal(h.nilaiSistem, capex);
  // buku: IRR 14,84 persen, balik modal 6,34 tahun. Alat: umur 27 tahun, operasi tanpa kenaikan, inverter diganti, terpakai dari beban per jam.
  assert.ok(h.ukuran.irr > 0.1484 && h.ukuran.irr < 0.17, String(h.ukuran.irr));
  assert.ok(h.ukuran.balik < 6.34 && h.ukuran.balik > 5.5, String(h.ukuran.balik));
  assert.equal(berkas.asumsi.plts_umur.nilai, 27);
});

test("alat PLTS rumah: produksi = kWp x hasil per kWp x koreksi arah x (1 - bayangan)", () => {
  const D = buatD(Object.fromEntries([...new Set([...(rumah.data || []), "potensi_atlas"])].map((n) => [n, J(n + ".json")])), berkas);
  const { m } = nilaiAwal(rumah, D);
  const h = jalankan(rumah, m, D);
  assert.deepEqual(h.tolak, []);
  const kwp = h.utama.find((u) => u.id === "kwp").nilai;
  const perKwp = h.produksi.tahunan_kwh / kwp;
  // rumus acuan E = P x PVOUT; koreksi arah dan bayangan hanya mengurangi
  assert.ok(perKwp <= m.pvout + 1e-9 && perKwp >= m.pvout * 0.8, `${perKwp} vs ${m.pvout}`);
});
