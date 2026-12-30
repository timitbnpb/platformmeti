// Berita dan terbitan resmi yang diambil Worker sendiri tiap jam (src/kabar_langsung.js): bergilir, menghormati penolakan, tidak pernah merusak isi lama, dan tergabung saat disajikan.
import test from "node:test";
import assert from "node:assert/strict";
import { gabungBerita, gabungSiaran, giliran, jalankanKabar, MAKS_BERITA, SUMBER, tambahBaru } from "../src/kabar_langsung.js";
import { sajiData } from "../src/isian_saji.js";

const KINI = Date.parse("2026-12-30T03:00:00Z"), JAM = 3600e3;
const gudang = (isi) => { let teks = isi === undefined ? null : JSON.stringify(isi); return { get: async () => (teks === null ? null : { json: async () => JSON.parse(teks) }), put: async (k, v) => { teks = v; }, baca: () => JSON.parse(teks) }; };
const item = (judul, url, tgl = "Tue, 29 Dec 2026 10:00:00 +0700") => `<item><title><![CDATA[${judul}]]></title><link>${url}</link><pubDate>${tgl}</pubDate><description>isi artikel yang tidak boleh disimpan</description></item>`;
const DE = "https://www.dunia-energi.com/";
/* jawab: { potongan url: [status, teks, header] }; selain itu robots kosong dan umpan kosong */
const jaringan = (jawab, catat = []) => async (url, o) => { catat.push([url, o]); const k = Object.keys(jawab).find((x) => url.includes(x)); const [st, t, h] = k ? jawab[k] : url.endsWith("/robots.txt") ? [404, ""] : [200, "<rss></rss>"]; return new Response(t, { status: st, headers: h }); };
const hanya = (...k) => ({ v: 1, sumber: Object.fromEntries(SUMBER.filter((s) => !k.includes(s.k)).map((s) => [s.k, { cek: KINI }])), robots: {}, berita: [], resmi: [] });

test("bergilir: yang belum pernah dicek dulu, lalu yang paling lama; yang belum waktunya atau ditunda dilewati", () => {
  assert.equal(giliran({ sumber: {} }, KINI).length, 2);
  const st = { sumber: Object.fromEntries(SUMBER.map((s, i) => [s.k, { cek: KINI - (i + 1) * JAM }])) };
  st.sumber.cnn.tunda = KINI + JAM; const g = giliran(st, KINI, 99).map((s) => s.k);
  assert.ok(!g.includes("dunia-energi"), "baru sejam lalu"); assert.ok(!g.includes("cnn"), "ditunda"); assert.deepEqual(g.slice(0, 1), ["kurs"], "paling lama");
});
test("berita: hanya judul energi dari domainnya sendiri yang masuk; isi artikel, Antara, tanggal aneh, dan tautan luar DITOLAK", async () => {
  const B = gudang(hanya("dunia-energi")), xml = "<rss>" + [item("PLTS atap 10 MW beroperasi di Bekasi", DE + "a"), item("Resep kue lebaran", DE + "b"), item("PLTP baru dibangun", "https://jahat.example/x"), item("PLTA tua", DE + "c", "Mon, 05 Jan 2026 10:00:00 +0700"), item("PLTB masa depan", DE + "d", "Fri, 05 Feb 2027 10:00:00 +0700"), item("Harga BBM solar naik lagi", DE + "e")].join("") + "</rss>";
  const r = await jalankanKabar({ BERKAS: B }, { kini: KINI, ambil: jaringan({ "dunia-energi.com/feed": [200, xml, { etag: '"x1"' }] }) }), s = B.baca();
  assert.deepEqual(r.dicek, ["dunia-energi: ok"]); assert.deepEqual(s.berita.map((b) => b.judul), ["PLTS atap 10 MW beroperasi di Bekasi"]);
  assert.match(s.berita[0].id, /^[0-9a-f]{10}$/); assert.deepEqual(s.berita[0].kepakaran, ["surya"]); assert.doesNotMatch(JSON.stringify(s), /isi artikel/);
  const catat = []; await jalankanKabar({ BERKAS: B }, { kini: KINI + 4 * JAM, n: 1, ambil: jaringan({ "dunia-energi.com/feed": [304, null] }, catat) });
  assert.equal(catat.at(-1)[1].headers["if-none-match"], '"x1"'); assert.equal(B.baca().berita.length, 1, "304 tidak menghapus apa pun");
});
test("penolakan dihormati: robots melarang = umpan tidak diminta; 403 dan 429 ditunda sehari; umpan rusak dan jaringan putus tidak menyentuh isi lama", async () => {
  const lama = [{ id: "a", judul: "lama", url: DE + "z", terbit: "2026-12-01T00:00:00.000Z" }], jalan = async (jawab, kini = KINI) => { const B = gudang({ ...hanya("dunia-energi"), berita: lama }), c = []; await jalankanKabar({ BERKAS: B }, { kini, ambil: typeof jawab === "function" ? jawab : jaringan(jawab, c) }); return [B.baca(), c]; };
  let [s, c] = await jalan({ "dunia-energi.com/robots.txt": [200, "User-agent: *\nDisallow: /feed/"] });
  assert.equal(s.sumber["dunia-energi"].status, "robots"); assert.ok(s.sumber["dunia-energi"].tunda > KINI); assert.ok(!c.some(([u]) => u.endsWith("/feed/")));
  for (const st of [403, 429]) { [s] = await jalan({ "dunia-energi.com/feed": [st, ""] }); assert.ok(s.sumber["dunia-energi"].tunda >= KINI + 24 * JAM, String(st)); }
  [s] = await jalan({ "dunia-energi.com/feed": [200, "<html>pemeliharaan</html>"] }); assert.equal(s.sumber["dunia-energi"].status, "kosong"); assert.deepEqual(s.berita, lama);
  [s] = await jalan(async () => { throw new Error("putus"); }); assert.match(s.sumber["dunia-energi"].status, /^gagal: putus/); assert.deepEqual(s.berita, lama);
});
test("tiga hari tanpa satu pun sumber berita yang menjawab = tugasnya tercatat gagal (alarm); satu saja menjawab = tidak", async () => {
  const st = { ...hanya("cnn"), mulai: KINI - 10 * 24 * JAM }, putus = async () => { throw new Error("putus"); };
  for (const s of Object.values(st.sumber)) s.ok = KINI - 4 * 24 * JAM;
  await assert.rejects(jalankanKabar({ BERKAS: gudang(st) }, { kini: KINI, ambil: putus }), /lebih dari 3 hari/);
  st.sumber.detik.ok = KINI - 2 * JAM; await jalankanKabar({ BERKAS: gudang(st) }, { kini: KINI, ambil: putus });
});
test("terbitan resmi dan kurs: peraturan non-energi dan kurs tidak wajar DITOLAK", async () => {
  const go = (n, j) => `<p>Peraturan Menteri ESDM Nomor ${n} Tahun 2026</p>\n<p><a href="/id/permen-${n}" title="lihat detail">${j}</a>`;
  const B = gudang(hanya("permen")); await jalankanKabar({ BERKAS: B }, { kini: KINI, ambil: jaringan({ "peraturan.go.id/permen": [200, go(14, "Pembangkit Listrik Tenaga Surya Atap") + go(15, "Seragam Dinas Harian")] }) });
  assert.deepEqual(B.baca().resmi.map((x) => [x.nomor, x.tahun, x.aturan]), [["14", 2026, 1]]);
  const H = gudang(hanya("ebtke")), art = (id, judul, konten) => ({ id, judul, slug: "s" + id, tgl_upload: "2026-12-02 00:00:00", kategori_artikel: { slug: "pengumuman" }, konten });
  await jalankanKabar({ BERKAS: H }, { kini: KINI, ambil: jaringan({ "ebtke.esdm.go.id/api": [200, JSON.stringify({ data: [art(1, "HIP BBN Jenis Biodiesel Bulan Desember 2026", "<p>Harga Indeks Pasar Bahan Bakar Nabati (HIP BBN) Jenis Biodiesel bulan Desember 2026 sebesar Rp14.043 /liter ditambah ongkos</p>"), art(2, "Rapat koordinasi", "sebesar Rp1.000 miliar")] })] }) });
  assert.deepEqual(H.baca().resmi.map((x) => x.nilai), ["Rp14.043/liter", undefined]); assert.doesNotMatch(JSON.stringify(H.baca()), /ditambah ongkos/);
  const K = gudang(hanya("kurs")), kurs = (n) => jaringan({ "frankfurter.dev/v1": [200, JSON.stringify({ date: "2026-12-29", rates: { IDR: n } })] });
  await jalankanKabar({ BERKAS: K }, { kini: KINI, ambil: kurs(18471.4) }); assert.deepEqual(K.baca().kurs, { usd_idr: 18471, tanggal: "2026-12-29" });
  await jalankanKabar({ BERKAS: K }, { kini: KINI + 13 * JAM, n: 1, ambil: kurs(18) }); assert.deepEqual(K.baca().kurs, { usd_idr: 18471, tanggal: "2026-12-29" }, "nilai ngawur tidak menimpa");
});
test("gabungan: tanpa ganda walau alamat berbeda garis miring atau www, terbaru di depan, dibatasi, dan tanpa kabar isinya persis asli", () => {
  const arsip = { dibangun_pada: "2026-12-24", jumlah: 1, baris: [{ id: "x", judul: "A", url: "https://www.dunia-energi.com/a/", terbit: "2026-12-20T00:00:00.000Z" }] };
  assert.equal(gabungBerita(arsip, null), arsip);
  const h = gabungBerita(arsip, { diperbarui: "2026-12-30T03:00:00.000Z", berita: [{ id: "y", judul: "A lagi", url: "https://dunia-energi.com/a", terbit: "2026-12-29T00:00:00.000Z" }, { id: "z", judul: "B", url: DE + "b", terbit: "2026-12-29T00:00:00.000Z" }] });
  assert.deepEqual(h.baris.map((b) => b.id), ["z", "x"]); assert.equal(h.jumlah, 2); assert.equal(h.dibangun_pada, "2026-12-30"); assert.equal(arsip.baris.length, 1);
  assert.equal(tambahBaru([], Array.from({ length: MAKS_BERITA + 50 }, (_, i) => ({ id: "i" + i, url: DE + i, terbit: String(i).padStart(4, "0") })), MAKS_BERITA, (b) => b.terbit).length, MAKS_BERITA);
});
test("berita dari situs METI masuk ke daftar siaran pers tanpa ganda; suntingan di sana terbaca, dan tautan luar DITOLAK", async () => {
  const a = (title, extra = {}) => ({ slug: title.toLowerCase().replace(/ /g, "-"), title, category: "Advokasi", date: "2026-12-28", excerpt: "Ringkas.", contentText: "Jakarta, 27 Desember 2026 - Kalimat pertama yang cukup panjang untuk jadi paragraf.", tags: [{ name: "PLTS" }], ...extra });
  const B = gudang(hanya("meti")), jalan = (list, kini) => jalankanKabar({ BERKAS: B }, { kini, n: 1, ambil: jaringan({ "metiires.or.id/api/news": [200, JSON.stringify({ featured: a("PLTS Atap Baru"), list })] }) });
  await jalan([a("PLTS Atap Baru"), a("Siaran Pers METI", { category: "Siaran Pers", contentText: "tanpa baris tanggal" }), { title: "tanpa slug" }], KINI);
  assert.deepEqual(B.baca().meti.map((x) => [x.id, x.jenis, x.tanggal, x.kota]), [["plts-atap-baru", "liputan_kegiatan", "2026-12-27", "Jakarta"], ["siaran-pers-meti", "siaran_pers", "2026-12-28", ""]]);
  const arsip = { dibangun_pada: "2026-12-25", jumlah: 1, baris: [{ id: "plts-atap-baru", tanggal: "2026-12-27", url_sumber: "https://metiires.or.id/news/plts-atap-baru" }] }, h = gabungSiaran(arsip, B.baca());
  assert.deepEqual(h.baris.map((x) => x.id), ["siaran-pers-meti", "plts-atap-baru"]); assert.equal(h.jumlah, 2); assert.equal(h.dibangun_pada, "2026-12-30");
  const v = B.baca().versi_meti; await jalan([a("PLTS Atap Baru"), a("Siaran Pers METI", { category: "Siaran Pers", contentText: "tanpa baris tanggal" })], KINI + 7 * JAM); assert.equal(B.baca().versi_meti, v, "isi sama = versi tetap");
});
test("/data/berita.json menyajikan berita langsung dengan ETag yang berganti hanya bila ada berita baru; R2 mati = berkas asli", async () => {
  const ASSETS = { fetch: async (r) => new Response(r.method === "HEAD" ? null : JSON.stringify({ dibangun_pada: "2026-12-24", jumlah: 0, baris: [] }), { headers: { etag: '"asli"', "content-type": "application/json" } }) };
  const url = new URL("https://uji.example/data/berita.json"), minta = (env, h = {}) => sajiData(new Request(url, { headers: h }), env, null, url, "berita");
  const env = { ASSETS, BERKAS: gudang({ v: 1, versi_berita: "v1", diperbarui: "2026-12-30T03:00:00.000Z", berita: [{ id: "z", judul: "B", url: DE + "b", terbit: "2026-12-29T00:00:00.000Z" }] }) };
  const r = await minta(env); assert.equal((await r.json()).jumlah, 1); const tag = r.headers.get("etag"); assert.equal((await minta(env, { "if-none-match": tag })).status, 304);
  const mati = await minta({ ASSETS: { fetch: ASSETS.fetch }, BERKAS: { get: async () => { throw new Error("R2 mati"); } } }); assert.equal((await mati.json()).jumlah, 0);
});
