// Paket ekosistem: bentuk katalog, jalan dengan data asli, dan nilai dengan data kecil yang dihitung tangan.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { rumah } from "../public/inti/peta_situs.js";
import { hitung } from "../public/analisis/paket_ekosistem.js";

const R = new URL("../public/", import.meta.url);
const baca = (f) => JSON.parse(fs.readFileSync(new URL("data/" + f, R)));
const K = baca("ruang_analisis_ekosistem.json").baris;
const angkaBaris = (a, h, r) => ({ sebar: [r.x, r.y], dumbbell: [r.a, r.b], tabel: h.kolom && [r[h.kolom[0].k]], tumpuk: h.seri?.map((s) => r[s.k] ?? 0), garis: h.seri?.map((s) => r[s.k]) })[a.bentuk] ?? [r.v];
const nil = (h, label) => h.baris.find((r) => (r.label?.id ?? r.label) === label);

test("katalog: 24 entri lengkap, id unik lintas berkas, minimal 14 menyilangkan data", () => {
  assert.equal(K.length, 24);
  assert.deepEqual(K.map((a) => a.id).toSorted(), Object.keys(hitung).toSorted());
  const lain = fs.readdirSync(new URL("data/", R)).filter((f) => /^ruang_analisis.*\.json$/.test(f) && f !== "ruang_analisis_ekosistem.json").flatMap((f) => baca(f).baris);
  const ids = [...lain, ...K].map((a) => a.id);
  for (const a of K) assert.equal(ids.filter((x) => x === a.id).length, 1, a.id);
  assert.ok(K.filter((a) => a.sumber.length > 1).length >= 14);
  for (const a of K) {
    assert.ok(["pelaku", "data", "kabar", "meti"].includes(a.grup) && a.modul === "paket_ekosistem", a.id);
    assert.ok(["resmi", "turunan", "hipotesis"].includes(a.bukti), a.id);
    for (const k of ["judul", "tanya", "satuan", "inti"]) for (const l of ["id", "en", "zh"]) assert.ok(a[k]?.[l], `${a.id}.${k}.${l}`);
    assert.ok(a.metode.id && a.metode.en, a.id);
    assert.doesNotMatch(JSON.stringify(a), /[\u2014\u2013\u00b7]|\bEBET\b|\p{Extended_Pictographic}/u, a.id);
    for (const f of a.sumber) assert.ok(fs.existsSync(new URL("data/" + f, R)), `${a.id}: ${f}`);
    for (const j of a.tautan) assert.equal(rumah(j)?.jalur, j, `${a.id}: ${j}`);
  }
});

for (const a of K) test(`data asli: ${a.id}`, () => {
  const h = hitung[a.id](Object.fromEntries(a.sumber.map((f) => [f, baca(f)])), { kini: "2026-12-24" });
  assert.ok(Number.isFinite(h.ringkas.nilai));
  assert.ok(h.baris.length >= 3, `${h.baris.length} baris`);
  for (const r of h.baris) { assert.ok(r.label); assert.ok(angkaBaris(a, h, r).every(Number.isFinite), JSON.stringify(r)); }
  if (a.bentuk === "sebar") assert.ok(h.sumbu?.x && h.sumbu?.y);
  if (a.bentuk === "dumbbell") assert.ok(h.kepA && h.kepB);
});

/* ---------- nilai, data kecil ---------- */
const org = (id, kode, lain = {}) => ({ id, nama: id, kategori: { kode }, ...lain });
const orang = (...ids) => ({ jabatan: ids.map((organisasi_id) => ({ organisasi_id })) });
const P = (tek, mw, lain = {}) => ({ tek, mw, status: "rencana", ...lain });
const jejaring = { "organisasi.json": { baris: [org("a", "asosiasi"), org("b", "bumn"), org("c", "swasta")] }, "orang.json": { baris: [orang("a", "b"), orang("a", "a"), orang("c"), orang("a", "x")] } };

test("jejaring: jabatan ganda di lembaga yang sama dan di luar direktori tidak dihitung", () => {
  const h = hitung["jembatan-lembaga"](jejaring);
  assert.equal(h.ringkas.nilai, 1);
  assert.equal(h.baris.find((r) => r.label.id === "Asosiasi" && r.kolom.id === "BUMN").v, 1);
  const s = hitung["lembaga-berbagi-orang"](jejaring);
  assert.deepEqual([nil(s, "a").v, nil(s, "a").total, s.ringkas.nilai], [1, 3, 2]);
});

test("pendana: MW pipeline per pendana, proyek beroperasi tidak dihitung", () => {
  const h = hitung["pendana-teknologi"]({ "pendana_profil.json": { baris: [{ teknologi: ["surya", "hidro"] }, { teknologi: ["surya"] }] }, "proyek_terpadu.json": { baris: [P("surya", 100), P("hidro", 300), P("surya", 999, { status: "beroperasi" })] } });
  assert.deepEqual([h.ringkas.nama.id, h.ringkas.nilai], ["Hidro", 300]);
  assert.deepEqual([nil(h, "Surya").x, nil(h, "Surya").y], [2, 100]);
});

test("APLSI: nama dicocokkan tanpa PT dan Tbk, MW kosong bukan 0", () => {
  const h = hitung["anggota-aplsi"]({ "anggota_asosiasi.json": { baris: { aplsi: { anggota: ["Satu Energi", "Dua"] } } }, "organisasi.json": { baris: [org("1", "swasta", { nama: "PT Satu Energi Tbk", kepakaran: ["surya"] })] },
    "proyek_terpadu.json": { baris: [P("surya", 50, { pemilik: { nama: "Satu Energi" } })] } });
  assert.deepEqual([h.ringkas.nilai, h.baris[0].belum, h.baris[0].operasi, h.baris[0].v], [1, 50, null, 1]);
});

test("sertifikasi: skema ganda dihitung sekali, tanpa skema tidak dibagi", () => {
  const h = hitung["sertifikasi-teknologi"]({ "kerja.json": { analisis: { per_teknologi: { surya: { 2025: { konstruksi: 40 }, 2026: { konstruksi: 100 } }, bayu: { 2025: { konstruksi: 10 } } } } },
    "kerja_vokasi.json": { lsp: [{ skema_ebt: ["Teknisi PLTS", "Manajer Energi"] }, { skema_ebt: ["TEKNISI PLTS", "Pemasangan Surya"] }] } });
  assert.deepEqual([nil(h, "Surya").v, nil(h, "Surya").skema, nil(h, "Surya").per, nil(h, "Bayu").per], [100, 2, 50, null]);
});

test("cakupan: proyek beroperasi lawan ESDM", () => {
  const h = hitung["cakupan-terlacak"]({ "angka_kunci.json": { angka: [{ id: "kapasitas_surya", nilai: 200 }, { id: "kapasitas_hidro", nilai: 300 }] },
    "proyek_terpadu.json": { baris: [P("surya", 50, { status: "beroperasi" }), P("surya", 900), P("hidro", 200, { status: "beroperasi" })] } });
  assert.deepEqual([h.baris.length, h.ringkas.nilai, nil(h, "Surya").a], [2, 50, 50]);
});

test("isu tanpa aturan: aturan dicabut tetap terhitung tertaut tetapi bukan yang belum dicabut", () => {
  const isu = (regulasi_ids) => ({ tema: "proyek", status: "aktif", regulasi_ids });
  const h = hitung["isu-aturan"]({ "isu.json": { baris: [isu([]), isu(["r1"]), isu(["r2"]), { ...isu([]), status: "mereda" }] }, "regulasi.json": { baris: [{ id: "r1", status: "berlaku" }, { id: "r2", status: "dicabut" }] } });
  assert.deepEqual([h.baris[0].v, h.baris[0].total, h.baris[0].berlaku], [1, 3, 1]);
  assert.equal(Math.round(h.ringkas.nilai), 33);
});

test("berita lawan isu: nama provinsi dipetakan ke kode, sekali per berita", () => {
  const b = (...p) => ({ wilayah: p.map((prov) => ({ prov })) });
  const h = hitung["berita-isu"]({ "berita.json": { baris: [b("Riau", "Riau"), b("Riau"), b("Riau"), b("Bali"), b("Aceh")] }, "isu.json": { baris: [{ status: "aktif", prov: ["51"] }] } });
  assert.deepEqual([nil(h, "Riau").x, nil(h, "Bali").y, h.ringkas.nilai, h.ringkas.nama], [3, 1, 0 + 1, "Riau"]);
});

test("laju roadmap: GW per tahun", () => {
  const h = hitung["laju-roadmap"]({ "roadmap.json": { NASIONAL: { tahun: [2026, 2030], historis: [10, 12], ruptl: [10, 18], ambisi: [10, 30] } },
    "kapasitas_tren.json": { baris: [{ teknologi: "total_ebt", tahun: 2020, kapasitas_mw: 5000 }, { teknologi: "total_ebt", tahun: 2025, kapasitas_mw: 10000 }] } });
  assert.deepEqual(h.baris.map((r) => r.v), [1, 0.5, 2, 5]);
  assert.equal(h.ringkas.nilai, 5);
});

test("siaran lawan berita: solar diesel bukan surya", () => {
  const h = hitung["siaran-berita"]({ "siaran_pers.json": { baris: [{ topik: ["surya"] }, { topik: ["hidro"] }] }, "berita.json": { baris: [{ judul: "Antre solar di SPBU" }, { judul: "PLTS baru" }, { judul: "PLTA baru" }, { judul: "lain" }] } });
  assert.deepEqual([nil(h, "Surya").a, nil(h, "Surya").b], [50, 25]);
});

/* ---------- temuan pemeriksa ---------- */
test("program per kuartal: indeks mulai dan selesai dari 0", () => {
  const h = hitung["program-kuartal"]({ "roadmap.json": { KUARTAL: ["K4 2026", "K1 2027", "K2 2027"], PROGRAM: [{ kelas: "Pasti", mulai: 0, selesai: 0 }, { kelas: "Pasti", mulai: 2, selesai: 2 }, { kelas: "Bersyarat", mulai: 2, selesai: 2 }] } });
  assert.deepEqual(h.baris.map((r) => [r.label, r.Pasti, r.Bersyarat]), [["K4 26", 1, 0], ["K2 27", 1, 1]]);
  assert.deepEqual(h.ringkas, { nilai: 2, nama: "K2 27" });
});

test("umur isu: tanggal tahun atau bulan dipakai tengahnya, kosong tidak dihitung", () => {
  const isu = (mulai) => ({ tema: "proyek", status: "aktif", mulai });
  const h = hitung["umur-isu"]({ "isu.json": { baris: [isu("2025"), isu("2025-07"), isu(""), isu("2027")] } }, { kini: "2026-07-01" });
  assert.equal(h.ringkas.nama, "2");
  assert.ok(h.ringkas.nilai > 11 && h.ringkas.nilai < 12, String(h.ringkas.nilai));
});

test("agenda: terbitnya regulasi tidak dihitung, METI dipisah dari asosiasi lain", () => {
  const h = hitung["penggerak-agenda"]({ "organisasi.json": { baris: [org("m", "asosiasi", { nama: "Masyarakat Energi Terbarukan Indonesia" }), org("a", "asosiasi")] },
    "kalender.json": { baris: [{ jenis: "regulasi" }, { jenis: "seminar", organisasi_ids: ["m"] }, { jenis: "seminar", penyelenggara: ["METI"] }, { jenis: "seminar", organisasi_ids: ["a"] }, { jenis: "seminar" }] } });
  assert.deepEqual([nil(h, "METI").v, nil(h, "Asosiasi").v, h.ringkas.nilai, h.ringkas.nama], [2, 1, 50, "4"]);
});

test("LSP: jumlah yang belum berprovinsi disebut", () => {
  const h = hitung["lsp-provinsi"]({ "kerja_vokasi.json": { lsp: [{ provinsi: "" }, { provinsi: "31" }] }, "kerja.json": { analisis: { per_provinsi: { 31: { 2026: { konstruksi: 5 } }, 51: { 2026: { konstruksi: 9 } } } } } });
  assert.equal(h.ringkas.nilai, 1);
  assert.match(h.ringkas.nama.id, /total 2 provinsi; LSP tanpa provinsi: 1/);
});

test("sertifikasi: awalan skema dan spasi ganda tidak membuat skema baru", () => {
  const h = hitung["sertifikasi-teknologi"]({ "kerja.json": { analisis: { per_teknologi: { surya: { 2026: { konstruksi: 100 } } } } },
    "kerja_vokasi.json": { lsp: [{ skema_ebt: ["Skema Sertifikasi Klaster Pemasangan  PLTS", "Pemasangan PLTS", "SKEMA SERTIFIKASI OKUPASI  Pemasangan PLTS"] }] } });
  assert.equal(nil(h, "Surya").skema, 1);
});

test("cakupan: kelebihan satu teknologi tidak menutup kekurangan lain", () => {
  const h = hitung["cakupan-terlacak"]({ "angka_kunci.json": { angka: [{ id: "kapasitas_surya", nilai: 100 }, { id: "kapasitas_hidro", nilai: 300 }] },
    "proyek_terpadu.json": { baris: [P("surya", 500, { status: "beroperasi" }), P("hidro", 100, { status: "beroperasi" })] } });
  assert.equal(h.ringkas.nilai, 50);
});

test("APLSI: ejaan tanpa kata Indonesia pada Utomo tetap cocok", () => {
  const h = hitung["anggota-aplsi"]({ "anggota_asosiasi.json": { baris: { aplsi: { anggota: ["Utomo Juragan Atap Surya"] } } }, "organisasi.json": { baris: [org("u", "swasta", { nama: "PT Utomo Juragan Atap Surya Indonesia" })] }, "proyek_terpadu.json": { baris: [] } });
  assert.equal(h.ringkas.nilai, 0);
});

test("tema: posisi METI selalu tampil, sisanya jadi Lainnya, jumlah utuh", () => {
  const baris = "abcdefghij".split("").flatMap((t, i) => Array.from({ length: 11 - i }, () => ({ tema: t, status: "aktif", bukti: "media", posisi_meti: t === "j" ? "ya" : "" })));
  const h = hitung["posisi-isu"]({ "isu.json": { baris } });
  assert.equal(nil(h, "j").ada, 2);
  for (const x of [h, hitung["isu-bukti"]({ "isu.json": { baris } })]) {
    assert.ok(nil(x, "Lain"));
    assert.equal(x.baris.reduce((s, r) => s + (r.ada ?? 0) + (r.belum ?? 0) + (r.media ?? 0), 0), baris.length);
  }
});

test("tren berita: bulan dengan judul sedikit dibuang", () => {
  const b = (terbit, n) => Array.from({ length: n }, () => ({ judul: "PLTS", terbit }));
  const h = hitung["tren-berita"]({ "berita.json": { baris: [...b("2026-10-01", 100), ...b("2026-11-05", 27)] } });
  assert.deepEqual(h.baris.map((r) => r.label), ["10/26"]);
  assert.match(h.ringkas.nama.id, /10\/26 100/);
});
