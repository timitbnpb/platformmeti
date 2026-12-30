// CSV isian massal (public/admin_isian_csv.js): pengurai, templat, dan baris menjadi usulan yang lolos periksaIsian.
import test from "node:test";
import assert from "node:assert/strict";
import { uraiCsv, templatCsv, periksaKepala, samakanKepala, barisIsian, KOLOM_LUAR } from "../public/admin_isian_csv.js";
import { uraiTempelan } from "../public/inti/tempel_tabel.js";
import { SPEK, periksaIsian, cariJenis, jenisTerakhir, catatJenis } from "../public/inti/isian/spek.js";

test("uraiCsv: kutip, kutip ganda, baris baru di dalam kutip, CRLF, BOM, baris kosong", () => {
  assert.deepEqual(uraiCsv('\uFEFFa,b,c\r\n"x, y","dia bilang ""ya""","baris 1\nbaris 2"\r\n\r\n,,\r\n1,,3'), [
    ["a", "b", "c"], ["x, y", 'dia bilang "ya"', "baris 1\nbaris 2"], ["1", "", "3"],
  ]);
  assert.deepEqual(uraiCsv("a,b\rc,d\n"), [["a", "b"], ["c", "d"]]);
  assert.deepEqual(uraiCsv(""), []);
  assert.deepEqual(uraiCsv('a,b"c"'), [["a", 'b"c"']], "kutip di tengah sel adalah huruf biasa");
});

test("uraiCsv: titik koma sebagai pemisah, koma di dalam kutip tidak ikut dihitung", () => {
  assert.deepEqual(uraiCsv('nama;"ket, panjang";nilai\nA;"1,5";x'), [["nama", "ket, panjang", "nilai"], ["A", "1,5", "x"]]);
  assert.deepEqual(uraiCsv("satu\ndua;tiga"), [["satu"], ["dua;tiga"]], "pemisah ditentukan baris pertama");
});

test("templat: tiap spek terurai kembali, tanpa kolom gambar, kepala dikenal, sel berbahaya dinetralkan", () => {
  for (const s of SPEK.values()) {
    const [kepala, ...lain] = uraiCsv(templatCsv(s));
    assert.equal(lain.length, 0, s.kode);
    assert.deepEqual(periksaKepala(s, kepala), [], s.kode);
    assert.deepEqual(kepala, ["_sasaran", ...s.medan.filter((m) => m.jenis !== "gambar").map((m) => m.nama), "_sumber_url", "_catatan"]);
  }
  const palsu = { medan: [{ nama: "=cmd", jenis: "teks" }, { nama: "@a", jenis: "teks" }, { nama: "-b", jenis: "teks" }, { nama: "+c", jenis: "teks" }] };
  assert.match(templatCsv(palsu), /"'=cmd","'@a","'-b","'\+c"/);
});

test("periksaKepala: kolom asing dan ganda", () => {
  const s = SPEK.get("proyek");
  assert.deepEqual(periksaKepala(s, ["nama", " nama ", "telepon", ...KOLOM_LUAR]), [{ medan: "nama", kode: "ganda" }, { medan: "telepon", kode: "asing" }]);
});

test("barisIsian: baris proyek lolos periksaIsian; angka berkoma, nilai negatif dinetralkan, sel kosong dilewati", () => {
  const s = SPEK.get("proyek"), kepala = ["_sasaran", "nama", "teknologi", "status", "kapasitas", "prov", "lat", "lng", "_sumber_url", "_catatan"];
  const b = barisIsian(s, kepala, ["", " PLTS Uji ", "surya", "rencana", "12,5", "31", "'-6.2", "106.8", "https://contoh.go.id/a", ""]);
  assert.deepEqual(b, { cara: "baru", isi: { nama: "PLTS Uji", teknologi: "surya", status: "rencana", kapasitas: "12.5", prov: "31", lat: "-6.2", lng: "106.8" }, sumber_url: "https://contoh.go.id/a" });
  const p = periksaIsian("proyek", b.isi, b.cara);
  assert.deepEqual(p.galat, []);
  assert.equal(p.isi.kapasitas, 12.5);
  assert.equal(p.isi.lat, -6.2);
});

test("barisIsian: _sasaran membuat pembetulan; banyak dan daftar dipisah |; sel pendek tidak melempar", () => {
  const s = SPEK.get("regulasi");
  const b = barisIsian(s, ["_sasaran", "topik", "status", "_sumber_url", "_catatan"], ["reg-1", "surya | angin", "dicabut", "https://contoh.go.id/b", "cek ulang"]);
  assert.deepEqual(b, { cara: "ubah", sasaran: "reg-1", isi: { topik: ["surya", "angin"], status: "dicabut" }, sumber_url: "https://contoh.go.id/b", catatan: "cek ulang" });
  assert.deepEqual(periksaIsian("regulasi", b.isi, "ubah").galat, []);
  assert.deepEqual(barisIsian(s, ["judul", "_sumber_url"], ["x"]), { cara: "baru", isi: { judul: "x" }, sumber_url: "" });
  const daftar = [...SPEK.values()].find((x) => x.medan.some((m) => m.jenis === "daftar")), m = daftar.medan.find((x) => x.jenis === "daftar");
  assert.deepEqual(barisIsian(daftar, [m.nama], ["satu|dua\ntiga"]).isi[m.nama], ["satu", "dua", "tiga"]);
});

test("tempelan dari Excel: tab, label kolom, nama provinsi, label pilihan, dan tanggal Indonesia menjadi kode", () => {
  const s = SPEK.get("proyek"), label = (n) => ({ nama: "Nama proyek", prov: "Provinsi" })[n] ?? n, opsi = (m, o) => (m === "teknologi" && o === "surya" ? "Tenaga surya" : o);
  const [kepala, sel] = uraiTempelan("Nama Proyek\tteknologi\tstatus\tProvinsi\t_sumber_url\nPLTS Uji\tTenaga Surya\tRENCANA\tJawa Timur\thttps://contoh.go.id/a");
  const b = barisIsian(s, samakanKepala(s, kepala, label), sel, opsi);
  assert.deepEqual(b.isi, { nama: "PLTS Uji", teknologi: "surya", status: "rencana", prov: "35" });
  assert.deepEqual(periksaIsian("proyek", b.isi, "baru").galat, []);
  assert.deepEqual(samakanKepala(s, ["telepon"], label), ["telepon"], "kolom asing tetap dilaporkan");
  const tgl = { medan: [{ nama: "tanggal", jenis: "tanggal" }] }, ke = (v) => barisIsian(tgl, ["tanggal"], [v]).isi.tanggal;
  assert.deepEqual(["31/12/2026", "31 Desember 2026", "1 Mei 2027", "2026-12-31"].map(ke), ["2026-12-31", "2026-12-31", "2027-05-01", "2026-12-31"]);
  assert.deepEqual(["31/02/2026", "sekitar 1 Mei 2027", "Mei 2027"].map(ke), ["31/02/2026", "sekitar 1 Mei 2027", "Mei 2027"], "tanggal salah dibiarkan supaya ditolak");
});

test("pencarian jenis: label dan sinonim; terakhir dipakai paling banyak empat", () => {
  assert.deepEqual(cariJenis("tender", (k) => k), ["lelang"]);
  assert.ok(cariJenis("pabrik", (k) => k).includes("tkdn_produk"));
  assert.equal(cariJenis("", (k) => k).length, SPEK.size);
  const m = new Map(), toko = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  for (const k of ["proyek", "lelang", "regulasi", "orang", "libur", "lelang", "tidak_ada"]) catatJenis(toko, k);
  assert.deepEqual(jenisTerakhir(toko), ["lelang", "libur", "orang", "regulasi"]);
});
