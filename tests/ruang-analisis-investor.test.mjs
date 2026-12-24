// Paket investor: bentuk katalog dengan data asli, lalu nilai dengan data kecil yang dihitung tangan.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { rumah } from "../public/inti/peta_situs.js";
import { hitung, tarifSetara, tanpaUlang, grupPemilik } from "../public/analisis/paket_investor.js";

const R = new URL("../public/", import.meta.url);
const baca = (f) => JSON.parse(fs.readFileSync(new URL("data/" + f, R)));
const K = baca("ruang_analisis_investor.json").baris;
const KINI = "2026-12-24";
const lain = fs.readdirSync(new URL("data/", R)).filter((f) => /^ruang_analisis.*\.json$/.test(f) && f !== "ruang_analisis_investor.json").flatMap((f) => baca(f).baris);
const angkaBaris = (a, h, r) => ({ dumbbell: [r.a, r.b], tabel: h.kolom && [r[h.kolom[0].k]], tumpuk: h.seri?.map((s) => r[s.k] ?? 0), garis: h.seri?.map((s) => r[s.k]) })[a.bentuk] ?? [r.v];
const tanpaNaN = (x, j) => {
  if (typeof x === "number") assert.ok(Number.isFinite(x), j);
  else if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) tanpaNaN(v, `${j}.${k}`);
  else assert.notEqual(x, undefined, j);
};

test("katalog: 24 entri, id dan judul unik lintas paket, lengkap, sumber dan tautan nyata", () => {
  assert.equal(K.length, 24);
  assert.deepEqual(K.map((a) => a.id).toSorted(), Object.keys(hitung).toSorted());
  assert.ok(K.filter((a) => a.sumber.length > 1).length >= 14);
  for (const k of ["id", "judul"]) {
    const x = [...K, ...lain].map((a) => (k === "id" ? a.id : a.judul.id));
    for (const a of K) assert.equal(x.filter((v) => v === (k === "id" ? a.id : a.judul.id)).length, 1, `${a.id}.${k}`);
  }
  for (const a of K) {
    assert.ok(a.modul === "paket_investor" && ["teknologi", "proyek"].includes(a.grup), a.id);
    assert.ok(["resmi", "turunan", "hipotesis"].includes(a.bukti), a.id);
    for (const k of ["judul", "tanya", "satuan", "inti"]) for (const l of ["id", "en", "zh"]) assert.ok(a[k][l], `${a.id}.${k}.${l}`);
    assert.ok(a.metode.id && a.metode.en, a.id);
    assert.doesNotMatch(JSON.stringify(a), /[\u2014\u2013\u00b7]|\bEBET\b|\p{Extended_Pictographic}/u, a.id);
    for (const f of a.sumber) assert.ok(fs.existsSync(new URL("data/" + f, R)), `${a.id}: ${f}`);
    for (const j of a.tautan) assert.equal(rumah(j)?.jalur, j, `${a.id}: ${j}`);
  }
});

for (const a of K) test(`data asli: ${a.id}`, () => {
  const d = Object.fromEntries(a.sumber.map((f) => [f, baca(f)]));
  for (const [i, param] of [{}, ...(a.pilihan ?? []).flatMap((p) => p.opsi.map(([v]) => ({ [p.k]: v })))].entries()) {
    const h = hitung[a.id](d, { kini: KINI, ...param });
    tanpaNaN(h, a.id);
    assert.ok(Number.isFinite(h.ringkas.nilai), a.id);
    for (const r of h.baris) assert.ok(r.label && angkaBaris(a, h, r).every(Number.isFinite), a.id);
    if (!i) assert.ok(h.baris.length >= 3, `${a.id}: ${h.baris.length} baris`);
  }
});

/* ---------- nilai, dihitung tangan ---------- */
const pt = (...b) => ({ "proyek_terpadu.json": { baris: b } });
const P = (tek, mw, x = {}) => ({ tek, mw, status: "rencana", ...x });
const kamus = JSON.parse(fs.readFileSync(new URL("i18n/id.json", R)));
const teks = (l) => (l?.k ? l.k.split(".").reduce((o, k) => o?.[k], kamus) ?? kamus[l.k] : l?.id ?? l);
const cari = (h, label) => h.baris.find((r) => teks(r.label) === label);
const p = { kini: KINI };

test("pipa COD: lewat jadwal, tahun, dan tanpa tahun dipisah", () => {
  const h = hitung["inv-pipa-cod"](pt(P("surya", 1000, { cod_rencana: 2025 }), P("surya", 2000, { cod_rencana: 2030, cod_terbaru: 2028 }), P("hidro", 1000), P("hidro", 9000, { status: "beroperasi" })), p);
  assert.equal(cari(h, "Lewat jadwal").surya, 1);
  assert.equal(cari(h, "2028").surya, 2);
  assert.equal(cari(h, "Tanpa tahun").hidro, 1);
  assert.equal(h.ringkas.nilai, 25);
});

test("jatuh tempo: status yang hanya dari RUPTL atau tak tertaut belum terukur, bukan tidak jalan", () => {
  const r = (proyek_id, mw, th) => ({ teknologi: "surya", proyek_id, kapasitas_mw: mw, cod_tahun: [th] });
  const q = (id, status, jenis = "gem") => ({ id, status, status_sumber: { jenis } });
  const h = hitung["inv-jatuh-tempo"]({ ...pt(q("a", "beroperasi"), q("b", "rencana"), q("c", "konstruksi", "ruptl")), "ruptl.json": { baris: [r("a", 30, 2025), r("b", 50, 2025), r("c", 100, 2025), r("x", 20, 2025), r("b", 999, 2030)] } }, p);
  const x = h.baris[0];
  assert.deepEqual([x.beroperasi, x.rencana, x.rup, x.lain, x.konstruksi, h.ringkas.nilai], [30, 50, 100, 20, undefined, 60]);
});

test("lewat jadwal: tahun sudah lewat dan belum beroperasi, tanpa median tahun buatan", () => {
  const h = hitung["inv-telat"](pt(P("surya", 100, { cod_rencana: 2025 }), P("surya", 300, { cod_rencana: 2030 }), P("surya", 500), P("surya", 900, { cod_rencana: 2024, status: "beroperasi" })), p);
  assert.deepEqual([h.baris[0].mw, h.baris[0].pct, h.baris[0].jml, h.ringkas.nilai], [100, 25, 1, 25]);
  assert.ok(!h.kolom.some((k) => k.k === "th"));
});

test("macet: porsi terhadap yang dinilai", () => {
  const m = hitung["inv-macet"]({ ...pt(P("hidro", 25, { id: "a" }), P("hidro", 75, { id: "b" }), P("hidro", 55, { id: "op", status: "beroperasi" })), "proyek_macet.json": { baris: [{ id: "a", kelas: "waspada" }, { id: "b", kelas: "normal" }, { id: "z", kelas: "waspada" }, { id: "op", kelas: "waspada" }] } });
  assert.deepEqual([m.baris[0].mw, m.baris[0].nilai, m.ringkas.nilai], [25, 100, 25]);
});

test("umur status: tanggal panen bukan tanggal bukti", () => {
  const s = (jenis, tanggal) => P("surya", 100, { status_sumber: { jenis, tanggal } });
  const h = hitung["inv-kabar-basi"](pt(s("ruptl", "2026-11-07"), s("wikipedia", "2026-11-07"), s("berita", "2026-11-07"), s("berita", "2026-08-26"), s("gem", "2026-03")), p);
  const sel = (kolom) => h.baris.find((r) => r.kolom.id === kolom).v;
  assert.deepEqual(["0-6 bulan", "7-9 bulan", "Di atas 9 bulan", "Tanpa tanggal"].map(sel), [100, 100, 100, 200]);
});

test("AMDAL: pengumuman ulang dihitung sekali, proyek lain tetap", () => {
  const a = (nama_kegiatan, tanggal_mulai, x = {}) => ({ teknologi: "surya", kapasitas_mw: 100, nama_kegiatan, tanggal_mulai, lokasi: { provinsi: "Jawa Tengah" }, ...x });
  const u = tanpaUlang([a("PLTS Terapung Kedungombo 100 MW", "2023-03-29"), a("Pembangunan PLTS Terapung di Waduk Kedungombo", "2024-09-26"), a("PLTS Terapung Jatigede 100 MW", "2023-04-05"), a("Pembangunan PLTS Terapung Kedungombo", "2022-01-01", { kapasitas_mw: 50 })]);
  assert.deepEqual(u.map((x) => x.tanggal_mulai), ["2024-09-26", "2023-04-05", "2022-01-01"]);
  // kata umum "untuk" bukan bukti dua kegiatan sama
  const pb = { teknologi: "panas-bumi", kapasitas_mw: 40, lokasi: { provinsi: "Nusa Tenggara Timur" } };
  assert.equal(tanpaUlang([a("Penambahan Wellpad dan Access Road Eksplorasi Panas Bumi untuk PLTP Ulumbu 5-6", "2023-01-01", pb), a("Pembangunan PLTP Nage untuk listrik di Kabupaten Ngada", "2024-01-01", pb)]).length, 2);
});

test("konsentrasi: 3 terbesar dari MW bernama, kurang dari 4 pemilik dilewati", () => {
  const o = (tek, mw, nama) => P(tek, mw, nama ? { pemilik: { nama } } : {});
  const h = hitung["inv-konsentrasi-tek"](pt(o("surya", 40, "a"), o("surya", 30, "b"), o("surya", 20, "c"), o("surya", 10, "d"), o("surya", 100), o("bayu", 5, "a")));
  assert.deepEqual([h.baris.length, h.baris[0].top, h.baris[0].pemilik, h.baris[0].gelap], [1, 90, 4, 50]);
});

test("konsentrasi: anak usaha dan ejaan berbeda satu grup", () => {
  for (const nm of ["PLN", "PT PLN (Persero)", "PT Indonesia Power", "PT PLN Nusantara Power", "PT. Pembangkitan Jawa Bali"]) assert.equal(grupPemilik(nm), "PLN", nm);
  assert.equal(grupPemilik("PT Barito Renewables Energy Tbk"), grupPemilik("Barito Renewables"));
  assert.notEqual(grupPemilik("PT Medco Power Indonesia"), grupPemilik("PT Poso Energy"));
  const o = (mw, nama) => P("surya", mw, { pemilik: { nama } });
  const h = hitung["inv-konsentrasi-tek"](pt(o(20, "PLN"), o(20, "PT Indonesia Power"), o(20, "A"), o(20, "B"), o(10, "C"), o(10, "D")));
  assert.deepEqual([h.baris[0].top, h.baris[0].pemilik], [80, 5]);
});

test("modal lawan dana: rata-rata 5 tahun penuh, porsi energi, tanpa multinegara", () => {
  const d = (nama, tahun, nilai_usd) => ({ nama, tahun, nilai_usd, porsi_energi_persen: 50, pemberi: "X" });
  const h = hitung["inv-modal-dana"]({ "investasi.json": { baris: [{ tek: "surya", model: { capex_usd_juta: 3000 } }, { tek: "hidro", model: {} }] }, "pendanaan_internasional.json": { baris: [d("Indonesia a", 2021, 6e9), d("Indonesia b", 2025, 4e9), d("Indonesia lama", 2020, 9e9), d("ASEAN fund", 2024, 9e9)] } }, p);
  assert.deepEqual([h.baris[0].v, h.ref, h.ringkas.nilai], [3, 1, 3]);
});

test("laju bangun: tambahan 10 tahun lawan pipa sampai 2030", () => {
  const t = (tahun, kapasitas_mw) => ({ taksonomi: "surya", tahun, kapasitas_mw });
  const h = hitung["inv-laju-bangun"]({ "kapasitas_tren.json": { baris: [t(2015, 100), t(2025, 1100)] }, ...pt(P("surya", 1200, { cod_rencana: 2030 }), P("surya", 800, { cod_rencana: 2033 })) }, p);
  assert.deepEqual([cari(h, "Surya").a, cari(h, "Surya").b, h.ringkas.nilai], [100, 300, 3]);
});

test("impor lawan pabrikan: tahun terakhir, pabrikan unik, kosong bukan 0", () => {
  const t = (komponen, alir, tahun, usd) => ({ komponen, alir, tahun, usd });
  const s = (pabrikan, tkdn_persen) => ({ kategori: "modul", aktif: true, pabrikan, tkdn_persen });
  const h = hitung["inv-impor-pabrik"]({ "dagang_komponen.json": { tahunan: [t("surya", "impor", 2024, 5e6), t("surya", "impor", 2023, 9e6), t("surya", "ekspor", 2024, 1e6)] }, "tkdn_produk.json": { baris: [s("A", 30), s("A", 40), s("B", 50)] } });
  assert.deepEqual([h.baris[0].impor, h.baris[0].ekspor, h.baris[0].pabrik, h.baris[0].tkdn], [5, 1, 2, 40]);
  assert.equal(cari(h, "Inverter").tkdn, null);
  const air = { kategori: "turbin", aktif: true, pabrikan: "C", tkdn_persen: 46, tipe: "Francis Turbin", spesifikasi: ["PLTA Bakaru"] };
  const w = hitung["inv-impor-pabrik"]({ "dagang_komponen.json": { tahunan: [t("angin", "impor", 2024, 1e6)] }, "tkdn_produk.json": { baris: [air] } });
  assert.deepEqual([cari(w, "Turbin angin").pabrik, cari(w, "Turbin angin").tkdn], [0, null]);
});

test("LCOE dan tarif setara", () => {
  const skala = (id, tengah) => ({ id, capex_usd_kw: { tengah } });
  const d = { "biaya_bangun.json": { skala: [skala("plts-utilitas-dunia", 876)] }, "investasi.json": { baris: [{ model: { id: "surya-utilitas", fk: 100, opex_usd_kw_thn: 0, umur: 1 } }] } };
  /* umur 1, FK 100%: 876 * 1,06 / 8760 kWh = 10,6 sen */
  assert.ok(Math.abs(hitung["inv-bunga"](d).baris[0].surya - 10.6) < 1e-9);
  assert.ok(Math.abs(tarifSetara({ diskonto: 8, umur: 10, tarif: 100, tarif11: 50 }) - 100) < 1e-9);
  const s = tarifSetara({ diskonto: 8, umur: 30, tarif: 100, tarif11: 50 });
  assert.ok(s > 75 && s < 100);
});

const PEL = JSON.parse(fs.readFileSync(new URL("data/peluang.json", R)));

test("harga turun: angka utama satu deret bernama beserta tahunnya, bukan median lintas rentang", () => {
  const deret = (id, a, z, y) => ({ id, titik: [{ x: a, y: 100 }, { x: z, y }] });
  const h = hitung["inv-harga-turun"]({ "harga_komponen.json": { deret: [deret("modul", 1975, 2025, 1), deret("pack", 2018, 2025, 60), deret("tic-bayu", 2010, 2024, 50)] } });
  assert.equal(h.ringkas.nilai, 99);
  assert.equal(h.ringkas.nama.id, "Modul surya 1975-2025");
});

test("tarif lawan BPP: patokan dikali faktor lokasi sistem, kurs tahun BPP", () => {
  const tar = (teknologi, thn_1_10_dasar) => ({ kelompok: "tarif", teknologi, varian: "standar", pakai_faktor_f: true, pengali: 1, thn_1_10_dasar });
  const h = hitung["inv-tarif-bpp"]({ "keuangan.json": { baris: ["PLTS", "PLTB", "PLTA", "PLTP", "PLTBm", "PLTBg"].flatMap((t) => [tar(t, 6), tar(t, 11)]) }, "biaya_listrik.json": { bpp_nasional: [{ tahun: 2020, kurs_rp_usd: 10000 }], bpp_sistem: [{ provinsi: ["31"], rp_kwh: { 2020: 500 } }, { provinsi: ["32"], rp_kwh: { 2020: 700 } }, { provinsi: ["91"], rp_kwh: { 2020: 800 } }] }, "peluang.json": PEL });
  /* sistem Papua 8 sen di bawah 6 x 1,5 */
  assert.deepEqual([h.baris[0].lewat, Math.round(h.baris[0].pct), h.baris[0].rendah, h.baris[0].tinggi], [1, 33, 6, 11]);
});

const kotakWil = (kode, [s, w, n, e]) => ({ properties: { kode }, geometry: { type: "Polygon", coordinates: [[[w, s], [e, s], [e, n], [w, n], [w, s]]] } });
test("gardu: hanya titik cukup tepat, di cakupan, di provinsinya, dan di luar celah peta", () => {
  const titik = (lat, x = {}) => P("surya", 10, { prov: "A", prov_kode: "32", presisi: "titik_persis", lat, lng: 107, ...x });
  const h = hitung["inv-gardu"]({ ...pt(titik(-6), titik(-7), titik(-6, { presisi: "provinsi" }), titik(5), titik(-6, { prov_kode: "73" }), titik(-6, { prov: "K", prov_kode: "21" })),
    "../geo/gardu.json": { meta: { cakupan_bbox: [[-8, 100, -5, 110]] }, gardu: [{ lat: -6, lng: 107 }] },
    "../geo/provinsi.json": { features: [kotakWil("32", [-8, 105, -5, 110]), kotakWil("73", [-6, 119, -2, 121]), kotakWil("21", [-8, 105, -5, 110])] } });
  assert.deepEqual([h.baris[0].dekat, h.baris[0].total, h.baris.length, h.ringkas.nilai], [10, 20, 1, 50]);
});

test("gardu: angka utama mencakup provinsi di luar 15 baris tampil, dan celah Batam masih ada", () => {
  const b = Array.from({ length: 16 }, (_, i) => P("surya", 10, { prov: `p${i}`, prov_kode: "32", presisi: "titik_persis", lat: i === 15 ? -7.9 : -6, lng: 107 }));
  const h = hitung["inv-gardu"]({ ...pt(...b), "../geo/gardu.json": { meta: { cakupan_bbox: [[-8, 100, -5, 110]] }, gardu: [{ lat: -6, lng: 107 }] }, "../geo/provinsi.json": { features: [kotakWil("32", [-8, 105, -5, 110])] } });
  assert.deepEqual([h.baris.length, h.ringkas.nilai], [15, 93.75]);
  /* begitu gardu Batam terpetakan, keluarkan Kepulauan Riau dari CELAH_GARDU */
  assert.ok(!baca("../geo/gardu.json").gardu.some((g) => g.lat > 1 && g.lat < 1.25 && g.lng > 103.8 && g.lng < 104.2));
});

test("lelang lawan RUPTL: rencana, batal, dan penunjukan bukan tender; tanpa persentase gabungan", () => {
  const l = (tahun, kapasitas_mw, tahap = "pemenang", skema) => ({ teknologi: "surya", tahun, kapasitas_mw, tahap, skema });
  const d = { "ruptl.json": { baris: [{ teknologi: "surya", kapasitas_mw: 200, cod_tahun: [2030] }, { teknologi: "surya", kapasitas_mw: 900, cod_tahun: [2031] }] }, "lelang.json": { putaran: [l(2024, 50), l(2019, 500), l(2024, 500, "batal"), l(2026, 1800, "rencana"), l(2025, 500, "pengumuman", "penunjukan_langsung")] } };
  const h = hitung["inv-lelang-ruptl"](d);
  assert.deepEqual([h.baris[0].a, h.baris[0].b, h.ringkas.nilai], [200, 50, 50]);
  assert.equal(hitung["inv-lelang-terbuka"](d).ringkas.nama, "2");
});

test("sistem dan captive: provinsi dipetakan, penyimpanan tidak ikut", () => {
  const q = pt(P("surya", 300, { prov_kode: "72" }), P("penyimpanan", 999, { prov_kode: "72" }), P("hidro", 100, { prov_kode: "11" }));
  const s = hitung["inv-sistem-beban"]({ ...q, "sistem_pln.json": { baris: [{ singkat: "S", provinsi: [{ kode: "72" }], beban_puncak_mw: [100, 250] }] } });
  assert.deepEqual([s.baris[0].a, s.baris[0].b, s.ringkas.nilai], [150, 300, 2]);
  const c = hitung["inv-captive"]({ ...q, "captive_power.json": { kawasan: [{ kode: "72", mw_operasi: 500 }, { kode: "72", mw_operasi: 100 }] } });
  assert.deepEqual([c.baris[0].a, c.baris[0].b, c.ringkas.nilai], [600, 300, 1]);
});

test("modal RUPTL: MW kali USD/kW", () => {
  const h = hitung["inv-modal-ruptl"]({ "ruptl.json": { baris: [{ teknologi: "surya", kapasitas_mw: 2000 }] }, "biaya_bangun.json": { skala: [{ id: "plts-utilitas-dunia", capex_usd_kw: { tengah: 700 } }] } });
  assert.deepEqual([h.baris.length, h.ringkas.nilai], [1, 1.4]);
});

test("cakupan sempit tertulis di kalimat inti, angkanya cocok dengan data", () => {
  const i = (id) => K.find((a) => a.id === id).inti.id;
  const gw = (x) => x.reduce((s, r) => s + (r.kapasitas_mw || 0), 0) / 1000;
  const bernama = gw(baca("ruptl.json").baris.filter((r) => !["penyimpanan", "nuklir"].includes(r.teknologi)));
  assert.match(i("inv-modal-ruptl"), new RegExp(`sekitar ${Math.round(bernama)} GW dari 42,6 GW`));
  // pembanding lelang disaring sampai 2030, jadi angkanya bukan 11 GW seluruh periode
  const p30 = (ks) => gw(baca("ruptl.json").baris.filter((r) => r.cod_tahun?.[0] <= 2030 && ks.includes(r.teknologi))).toFixed(1).replace(".", ",");
  assert.ok(i("inv-lelang-ruptl").includes(`sekitar ${p30(["surya", "hidro", "panas-bumi", "bayu"])} GW energi terbarukan dan ${p30(["penyimpanan"])} GW penyimpanan`));
  assert.match(i("inv-modal-dana"), /tercatat di IATI/);
  assert.match(i("inv-gardu"), /tanpa Kepulauan Riau/);
  assert.match(i("inv-sistem-beban"), /Sumatera/);
  assert.deepEqual(baca("sistem_pln.json").baris.filter((x) => !(x.beban_puncak_mw?.length > 1)).map((x) => x.provinsi[0].kode[0]), ["1", "1"]);
  const th = Math.max(...baca("biaya_listrik.json").bpp_nasional.map((x) => x.tahun));
  assert.match(K.find((a) => a.id === "inv-tarif-bpp").judul.id, new RegExp(String(th)));
});
