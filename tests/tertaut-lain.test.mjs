// Blok tautan antarhalaman: tiap blok muncul untuk id yang punya data, dan tidak muncul untuk yang tidak (data nyata public/data).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { pathToFileURL, fileURLToPath } from "node:url";

const PUBLIK = fileURLToPath(new URL("../public", import.meta.url));
registerHooks({ resolve: (s, c, lanjut) => lanjut(s.startsWith("/") && !s.startsWith(PUBLIK) && s.endsWith(".js") ? pathToFileURL(PUBLIK + s).href : s, c) });
const el = () => ({ addEventListener() {}, setAttribute() {}, append() {}, classList: { add() {} }, style: {}, dataset: {} });
globalThis.document = { body: el(), head: el(), documentElement: { lang: "id", dataset: {} }, addEventListener() {}, dispatchEvent() {}, querySelectorAll: () => [], querySelector: () => null, getElementById: () => null, createElement: el };
globalThis.window = globalThis;
globalThis.addEventListener = () => {};
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
globalThis.MutationObserver = class { observe() {} };
globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.location = { search: "", pathname: "/", hash: "", origin: "" };
globalThis.fetch = async (u) => { try { const d = readFileSync(PUBLIK + String(u).split("?")[0], "utf8"); return { ok: true, json: async () => JSON.parse(d) }; } catch { return { ok: false, status: 404, json: async () => ({}) }; } };

const i18n = await import("../public/i18n.js");
await i18n.mulaiBahasa();
const M = await import("../public/tertaut_lain.js");
const data = (n) => JSON.parse(readFileSync(PUBLIK + "/data/" + n + ".json", "utf8"));
const ada = (html, id) => new RegExp(`id="${id}"`).test(html);
const cek = (html, id, harus, ket) => assert.equal(ada(html, id), harus, `${ket}: blok ${id}`);

test("profil proyek: risiko air dan transaksi", async () => {
  const air = data("air_energi").pembangkit.find((p) => p.skor != null && p.profil !== false), trx = data("transaksi").baris.find((b) => b.proyek_id?.length);
  cek(await M.bagianProyekLain(air.id), "air", true, air.id);
  cek(await M.bagianProyekLain(trx.proyek_id[0]), "transaksi", true, trx.id);
  assert.equal(await M.bagianProyekLain("tidak-ada"), "");
});

test("profil provinsi: tiap blok ada bila sumbernya punya baris, hilang bila tidak", async () => {
  const sumber = {
    kinerja: (k) => data("kinerja_pembangkit").wilayah.some((w) => w.kode === k && Object.values(w.tek).some((v) => v.kap_mw > 0)),
    indeks: (k) => data("indeks").provinsi.some((b) => b.kode === k && b.skor != null),
    dpr: (k) => data("dpr_energi").anggota.some((a) => a.kode_provinsi === k),
    "karbon-prov": (k, n) => data("karbon_registri").baris.some((b) => b.lokasi?.provinsi === n),
    risiko: (k) => data("risiko_proyek").baris.some((b) => b.prov_kode === k && b.skor != null && !["ditunda", "dibatalkan"].includes(b.status)),
    "energi-laut": (k) => data("energi_laut").indonesia.some((b) => b.prov === k),
    hidrogen: (k) => data("hidrogen").lokasi.some((b) => b.prov === k),
  };
  const muncul = new Set(), hilang = new Set();
  for (const w of data("kinerja_pembangkit").wilayah) {
    const html = await M.bagianWilayahLain(w.kode, w.provinsi);
    for (const [id, punya] of Object.entries(sumber)) { const p = punya(w.kode, w.provinsi); cek(html, id, p, w.provinsi); (p ? muncul : hilang).add(id); }
  }
  assert.equal(muncul.size, Object.keys(sumber).length);
  for (const id of ["dpr", "karbon-prov", "energi-laut", "hidrogen"]) assert.ok(hilang.has(id), id + " tidak pernah diuji kosong");
  assert.equal(await M.bagianWilayahLain("00", "Tidak Ada"), "");
});

test("profil organisasi: kawasan, energi laut, PSN, pendanaan, AMDAL, pendana, alat, karier", async () => {
  const org = new Map(data("organisasi").baris.map((o) => [o.id, o])), K = M.kunciNama;
  const cari = (fn) => [...org.values()].find(fn);
  const namaSet = (f) => new Set(f.filter(Boolean).map(K));
  const amdal = namaSet(data("amdal").baris.map((b) => b.pemrakarsa)), profil = namaSet(data("pendana_profil").baris.map((b) => b.nama));
  const contoh = {
    kawasan: org.get(data("kawasan_industri").baris.find((b) => org.has(b.pengelola_org_id)).pengelola_org_id),
    "energi-laut": org.get(data("energi_laut").indonesia.flatMap((b) => b.org_id || []).find((i) => org.has(i))),
    psn: org.get(data("psn").baris.flatMap((b) => [...(b.pelaksana || []), ...(b.pemrakarsa || [])]).find((x) => org.has(x.org_id)).org_id),
    "dana-terima": org.get(data("pendanaan").pendanaan.find((b) => org.has(b.penerima_org_id)).penerima_org_id),
    "dana-beri": org.get(data("pendanaan").pendanaan.find((b) => org.has(b.lembaga_id) && b.jenis_entri === "proyek" && !["batal", "ditarik"].includes(b.status)).lembaga_id),
    amdal: cari((o) => K(o.nama).length > 3 && amdal.has(K(o.nama))),
    pendana: cari((o) => K(o.nama).length > 3 && profil.has(K(o.nama))),
    alat: org.get(data("alat").baris.flatMap((b) => b.pembuat_org || []).find((i) => org.has(i))),
    karier: org.get(data("kerja").halaman_karir.find((b) => org.has(b.organisasi_id)).organisasi_id),
  };
  for (const [id, o] of Object.entries(contoh)) { assert.ok(o, "tak ada contoh untuk " + id); cek(await M.bagianOrgLain(o), id, true, o.nama); }
  assert.equal(await M.bagianOrgLain({ id: "tidak-ada", nama: "Lembaga Uji Tanpa Data" }), "");
  assert.equal(K("PT. Contoh Energi (Persero) Tbk"), K("Contoh Energi"));
});

test("label nilai data, hitungan dana tanpa skema, judul perizinan netral", async () => {
  const trx = data("transaksi").baris.find((b) => b.jenis === "ma" && b.proyek_id?.length);
  assert.match(await M.bagianProyekLain(trx.proyek_id[0]), />Akuisisi</);
  const id = data("kerja").halaman_karir.find((b) => b.bidang === "plts").organisasi_id;
  assert.match(await M.bagianOrgLain({ id, nama: "x" }), />Surya</);
  const semua = data("pendanaan").pendanaan, K = M.kunciNama;
  const skema = new Set(semua.filter((b) => b.jenis_entri === "skema" && b.pemberi).map((b) => K(b.pemberi)));
  const o = data("organisasi").baris.find((x) => skema.has(K(x.nama)) && semua.some((b) => b.jenis_entri === "proyek" && K(b.pemberi) === K(x.nama)));
  const nama = new Set([o.nama, ...(o.nama_lain || [])].map(K));
  const n = semua.filter((b) => (b.lembaga_id === o.id || (b.pemberi && nama.has(K(b.pemberi)))) && b.jenis_entri === "proyek" && !["batal", "ditarik"].includes(b.status)).length;
  const dana = (await M.bagianOrgLain(o)).split('id="dana-beri"')[1];
  assert.ok(dana.includes(`>${i18n.angka(n)}<`), o.nama + ": jumlah dana diberikan " + n);
  assert.doesNotMatch(i18n.t("tl.izin.j"), /dokumen/);
});

test("tombol alat di halaman energi berlabel dari kamus hitung, bukan kunci", () => {
  const u = data("hitung/_umum");
  for (const b of ["id", "en"]) assert.ok(u[b]["tautan.alat"], b);
  assert.doesNotMatch(readFileSync(PUBLIK + "/hitung_tautan.js", "utf8"), /tl\.alat/);
});

test("profil kawasan: smelter penyewa", async () => {
  const b = data("hilirisasi").baris.find((x) => x.kawasan_id);
  cek(await M.bagianKawasanLain(b.kawasan_id), "smelter", true, b.kawasan_id);
  assert.equal(await M.bagianKawasanLain("tidak-ada"), "");
  const profil = new Set(data("kawasan_industri").baris.map((x) => x.id));
  for (const x of data("hilirisasi").baris) if (x.kawasan_id) assert.ok(profil.has(x.kawasan_id), x.kawasan_id);
});

test("jejaring: transaksi dan pemilik proyek menjadi sisi", async () => {
  const { grafJejaring } = await import("../public/inti/tautan.js");
  const g = await grafJejaring(), peran = new Set(g.sisi.map((s) => s.r)), simpul = new Set(g.simpul.map((s) => s.k));
  for (const r of ["transaksi", "pemilik", "karbon"]) assert.ok(peran.has(r), r);
  assert.ok(g.sisi.every((s) => simpul.has(s.a) && simpul.has(s.b)));
});

test("alat: pembuat_org di indeks sama dengan isi tiap alat", async () => {
  const { pembuatOrg } = await import("../scripts/pipa/alat_pembuat.mjs");
  for (const b of data("alat").baris) assert.deepEqual(b.pembuat_org || [], pembuatOrg(data("alat/" + b.id)), b.id);
});

test("galeri: foto liputan METI ikut, tanpa ganda", async () => {
  const { fotoSiaran } = await import("../scripts/pipa/media_data.mjs");
  const s = { baris: [{ id: "a", media: "METI", foto: "/a.webp", judul: "A", tanggal: "2026-01-01", url_sumber: "u1" }, { id: "b", media: "METI", foto: "/b.webp", judul: "B", tanggal: "2026-01-02", url_sumber: "u2" }, { id: "c", media: "Antara", foto: "/c.webp", url_sumber: "u3" }] };
  assert.deepEqual(fotoSiaran({ baris: [{ id: "x", liputan: "u1" }] }, s).baris.map((f) => f.id), ["x", "b"]);
});

test("tautan tetap: kalkulator di kebutuhan, analisis lima, energi laut, ekosistem berlabel", async () => {
  const hitung = data("kebutuhan").kelompok.flatMap((g) => g.butir).flatMap((b) => b.lanjut).filter((x) => x.href.startsWith("/hitung#"));
  for (const x of hitung) assert.ok(readFileSync(PUBLIK + "/hitung/alat/" + x.href.slice(8) + ".js"), x.href);
  assert.ok(["baterai", "karbon"].every((a) => hitung.some((x) => x.href === "/hitung#" + a)));
  assert.doesNotMatch(JSON.stringify(data("kebutuhan")), /Belum ada kalkulator/);
  assert.match(readFileSync(PUBLIK + "/ruang-analisis.js", "utf8"), /\/analisis-lima\?a=/);
  assert.match(readFileSync(PUBLIK + "/teknologi.js", "utf8"), /href: "\/energi-laut"/);
  assert.match(i18n.t("mw.eko"), /bukan anggota METI/);
});

test("ekosistem METI Wilayah sama dengan isi direktori dan daftar LSP", async () => {
  const { ekosistem } = await import("../scripts/pipa/meti_ekosistem.mjs");
  const e = ekosistem(data("organisasi"), data("kerja_vokasi"));
  for (const p of data("meti-wilayah").provinsi) assert.deepEqual(p.eko, e.get(p.kode), p.nama);
  assert.equal(e.get("31").org, data("organisasi").baris.filter((o) => o.lokasi?.provinsi === "DKI Jakarta").length);
});
