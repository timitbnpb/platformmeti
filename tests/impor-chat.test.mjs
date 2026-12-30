// Impor chat WhatsApp (public/inti/impor_chat.js, SISTEM-ISIAN I-10): zip dibaca dengan batas, percakapan iPhone dan Android diurai, pola diringkas, butir dikenali, dan data pribadi disamarkan.
// Semua nama, nomor, dan isi di bawah ini karangan untuk uji; bukan ekspor chat sungguhan.
import { test } from "node:test";
import assert from "node:assert/strict";
import { deflateRawSync } from "node:zlib";
import { bacaZip, pilihChat, teksDokumen, uraiChat, ringkas, kenali, butirTempel, samarkan, tanggalDi, namaPengirim } from "../public/inti/impor_chat.js";

/* ---------- pembuat zip kecil untuk uji ---------- */
const enc = new TextEncoder();
const u16 = (n) => [n & 255, n >> 8], u32 = (n) => [n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >>> 24) & 255];
function zip(berkas, { bohong = 0, bendera = 0, metode } = {}) {
  const lokal = [], pusat = [];
  let letak = 0;
  for (const [nama, isi] of berkas) {
    const n = enc.encode(nama), mentah = typeof isi === "string" ? enc.encode(isi) : isi, m = metode ?? 8, padat = m === 8 ? deflateRawSync(mentah) : mentah;
    const kepala = [...u16(20), ...u16(bendera), ...u16(m), 0, 0, 0, 0, ...u32(0), ...u32(padat.length), ...u32(bohong || mentah.length), ...u16(n.length), ...u16(0)];
    lokal.push(Uint8Array.from([...u32(0x04034b50), ...kepala, ...n, ...padat]));
    pusat.push(Uint8Array.from([...u32(0x02014b50), ...u16(20), ...kepala, ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(letak), ...n]));
    letak += lokal.at(-1).length;
  }
  const cd = pusat.reduce((a, x) => a + x.length, 0);
  return Buffer.concat([...lokal, ...pusat, Uint8Array.from([...u32(0x06054b50), 0, 0, 0, 0, ...u16(berkas.length), ...u16(berkas.length), ...u32(cd), ...u32(letak), 0, 0])]);
}
const kode = (fn) => assert.rejects(async () => fn(), (e) => { assert.match(e.kode, /^zip|^tanpa/); return true; });

const IPHONE = [
  "\u200e[20/12/26 08.00.01] Grup Uji Rekaan: \u200ePesan dan panggilan terenkripsi secara end-to-end.",
  "[20/12/26 08.01.10] Tokoh Fiktif Satu: Rekan, ada Webinar Energi Terbarukan Desa pada 14 Januari 2027 pukul 09.30 lewat daring.",
  "Daftar di https://acara.example.org/webinar-desa",
  "[20/12/26 08.05.00] ~\u202fUji Rekaan Dua: Perpres No. 112 Tahun 2022 sudah diubah? Narahubung di 0800-0000-0001 atau uji@example.org",
  "\u200e[20/12/26 09.15.00] Tokoh Fiktif Satu: \u200e<lampiran: 00000007-Kajian Rekaan.docx>",
  "\u200e[20/12/26 09.16.00] Tokoh Fiktif Satu: \u200e<attached: 00000008-PHOTO-2026-12-20-09-16-00.jpg>",
  "[21/12/26 21.00.00] Uji Rekaan Dua: Pesan ini telah dihapus",
  "[21/12/26 21.02.00] Uji Rekaan Dua: Ada tender PLTS atap kantor rekaan, lihat https://lelang.example.org/t/1",
  "[21/12/26 21.03.00] Tokoh Fiktif Satu: Boleh minta kontak Uji Rekaan Dua? https://wa.me/628000000001",
  "[23/12/26 10.00.00] Tokoh Fiktif Satu: Berita uji tentang tarif energi terbarukan https://berita.example.org/a",
  "[23/12/26 10.01.00] Uji Rekaan Dua: Berita uji tentang tarif energi terbarukan https://berita.example.org/a",
].join("\r\n");
const ANDROID = [
  "12/20/26, 8:00 AM - Messages and calls are end-to-end encrypted.",
  "12/20/26, 8:01 AM - Tokoh Fiktif Satu: Good morning",
  "second line",
  "12/20/26, 2:05 PM - Uji Rekaan Dua: IMG-20261220-WA0001.jpg (file attached)",
  "caption rekaan",
  "12/20/26, 11:59 PM - Uji Rekaan Dua: <Media omitted>",
  "12/21/26, 12:10 AM - Tokoh Fiktif Satu: You deleted this message",
  "12/21/26, 12:15 AM - Uji Rekaan Dua added Tokoh Fiktif Tiga",
].join("\n");

test("zip: isi dibaca, berkas percakapan dipilih, docx diurai jadi teks", async () => {
  const docx = zip([["word/document.xml", "<w:document><w:p><w:r><w:t>Kajian &amp; rekaan</w:t></w:r></w:p><w:p><w:t>Baris dua</w:t></w:p></w:document>"]]);
  const entri = bacaZip(zip([["_chat.txt", IPHONE], ["00000007-Kajian Rekaan.docx", docx], ["folder/catatan.txt", "x"]]));
  assert.deepEqual(entri.map((x) => x.nama), ["_chat.txt", "00000007-Kajian Rekaan.docx", "folder/catatan.txt"]);
  assert.equal(pilihChat(entri).nama, "_chat.txt");
  assert.equal(new TextDecoder().decode(await entri[0].baca()), IPHONE);
  assert.equal(await teksDokumen(await entri[1].baca(), entri[1].nama), "Kajian & rekaan\nBaris dua");
  assert.equal(await teksDokumen(new Uint8Array(4), "x.pdf"), "");
  const simpan = bacaZip(zip([["a.txt", "tanpa kempa"]], { metode: 0 }));
  assert.equal(new TextDecoder().decode(await simpan[0].baca()), "tanpa kempa");
  assert.equal(pilihChat(bacaZip(zip([["WhatsApp Chat with Grup Rekaan.txt", ANDROID], ["lain.txt", "x"]]))).nama, "WhatsApp Chat with Grup Rekaan.txt");
});

test("zip: bom, zip64, sandi, metode asing, dan berkas rusak ditolak dengan kode", async () => {
  const nol = new Uint8Array(3 * 1024 * 1024);
  await kode(() => bacaZip(zip([["bom.bin", nol]]), { maksRasio: 100 })); // 3 MB nol mengempis lebih dari 1000 kali
  await kode(() => bacaZip(zip([["a.txt", "x"], ["b.txt", "y"]]), { maksTotal: 1 }));
  await kode(() => bacaZip(zip([["a.txt", "x"]]), { maksJumlah: 0 }));
  // ukuran dinyatakan lebih kecil daripada hasil sebenarnya: berhenti saat mengembang
  await kode(() => bacaZip(zip([["a.txt", "isi yang lebih panjang daripada yang dinyatakan"]], { bohong: 5 }))[0].baca());
  await kode(() => bacaZip(zip([["a.txt", "x"]], { bendera: 1 })));
  await kode(() => bacaZip(zip([["a.txt", "x"]], { metode: 12 })));
  await kode(() => bacaZip(new Uint8Array(40)));
  const z64 = zip([["a.txt", "x"]]); z64.writeUInt16LE(0xffff, z64.length - 12);
  assert.throws(() => bacaZip(z64), (e) => e.kode === "zip64");
  const besar = bacaZip(zip([["a.txt", "xxxxxxxxxx"]]), { maksEntri: 4 })[0];
  assert.equal(besar.besar, true);
  await kode(() => besar.baca());
});

test("urai iPhone bahasa Indonesia: 24 jam, d/m/yy, banyak baris, sistem, lampiran, terhapus", () => {
  const { pesan, urutan } = uraiChat(IPHONE);
  assert.equal(urutan, "dmy");
  assert.equal(pesan.length, 10);
  assert.deepEqual(pesan.map((p) => p.jenis), ["sistem", "teks", "teks", "lampiran", "lampiran", "hapus", "teks", "teks", "teks", "teks"]);
  assert.equal(new Date(pesan[1].waktu).toISOString(), "2026-12-20T08:01:10.000Z");
  assert.match(pesan[1].teks, /\nDaftar di https:\/\/acara/);
  assert.equal(pesan[2].pengirim, "Uji Rekaan Dua"); // awalan "~" kontak tak tersimpan dibuang
  assert.equal(pesan[3].berkas, "00000007-Kajian Rekaan.docx");
  assert.equal(pesan[4].berkas, "00000008-PHOTO-2026-12-20-09-16-00.jpg");
  assert.deepEqual(namaPengirim(pesan).sort(), ["Grup Uji Rekaan", "Tokoh Fiktif Satu", "Uji Rekaan Dua"]);
});

test("urai Android bahasa Inggris: 12 jam, m/d/yy, keterangan lampiran, media tak disertakan", () => {
  const { pesan, urutan } = uraiChat(ANDROID);
  assert.equal(urutan, "mdy");
  assert.deepEqual(pesan.map((p) => p.jenis), ["sistem", "teks", "lampiran", "tanpa_media", "hapus", "sistem"]);
  assert.equal(pesan[1].teks, "Good morning\nsecond line");
  assert.equal(new Date(pesan[2].waktu).toISOString(), "2026-12-20T14:05:00.000Z");
  assert.deepEqual([pesan[2].berkas, pesan[2].teks], ["IMG-20261220-WA0001.jpg", "caption rekaan"]);
  assert.equal(new Date(pesan[3].waktu).getUTCHours(), 23);
  assert.equal(new Date(pesan[4].waktu).toISOString(), "2026-12-21T00:10:00.000Z"); // 12:10 AM
  assert.equal(pesan[5].pengirim, null);
  // Android bahasa Indonesia, 24 jam, tanda arah di tengah baris
  const id = uraiChat("25/12/26 14.03 - Tokoh Fiktif Satu: Dok\u200e Rekaan.pdf (file terlampir)\n25/12/26 14.04 - Tokoh Fiktif Satu: <Media tidak disertakan>").pesan;
  assert.deepEqual(id.map((p) => [p.jenis, p.berkas]), [["lampiran", "Dok Rekaan.pdf"], ["tanpa_media", null]]);
});

test("samarkan: telepon, surel, sebutan, tautan kontak, dan nama pengirim hilang; angka biasa dan tautan lain utuh", () => {
  const s = samarkan("Hubungi Tokoh Fiktif Satu di +62 800-0000-0001, 0800 0000 0002, uji@example.org, @628000000003 https://wa.me/628000000001. Nilai Rp 1.500.000.000 pada 2026-12-25, lihat https://data.example.org/0800000000", ["Tokoh Fiktif Satu"]);
  assert.equal(s, "Hubungi [anggota] di [nomor], [nomor], [surel], [anggota] [tautan kontak] Nilai Rp 1.500.000.000 pada 2026-12-25, lihat https://data.example.org/0800000000");
});

test("ringkas: jam ramai, jenis berkas, tautan berulang, pertanyaan tanpa balasan 24 jam", () => {
  const r = ringkas(uraiChat(IPHONE).pesan);
  assert.equal(r.jumlah, 10);
  assert.equal(r.jamRamai[0].jam, 8);
  assert.equal(r.perJam[21], 3);
  assert.deepEqual(r.jenisBerkas, [{ jenis: "docx", n: 1 }, { jenis: "jpg", n: 1 }]);
  assert.deepEqual(r.tautan, [{ url: "https://berita.example.org/a", n: 2 }]);
  assert.deepEqual([r.hapus, r.sistem, r.lampiran], [1, 1, 2]);
  // pertanyaan Perpres dijawab orang lain dalam 24 jam; permintaan kontak baru dibalas 37 jam kemudian
  assert.equal(r.tanpaBalasan.length, 1);
  assert.match(r.tanpaBalasan[0].teks, /^Boleh minta kontak \[anggota\]\? \[tautan kontak\]$/);
  assert.ok(r.topik.every((x) => !/fiktif|rekaan/.test(x.kata) || x.n >= 3));
  const ulang = ringkas(uraiChat(Array.from({ length: 3 }, (_, i) => `[2${i}/12/26 08.00.00] Tokoh Fiktif Satu: bahas interkoneksi lagi`).join("\n")).pesan);
  assert.deepEqual(ulang.topik.map((x) => x.kata), ["bahas", "interkoneksi", "lagi"].filter((k) => k.length >= 4));
});

test("kenali: acara, regulasi, dokumen, foto, tender, kontak, berita; tanpa pengirim dan tanpa data pribadi", () => {
  const butir = kenali(uraiChat(IPHONE).pesan), per = (j) => butir.filter((b) => b.jenis === j);
  assert.deepEqual(butir.map((b) => b.jenis), ["acara", "regulasi", "dokumen", "foto", "tender", "kontak", "berita"]);
  assert.deepEqual([per("acara")[0].tanggal, per("acara")[0].jam, per("acara")[0].tautan], ["2027-01-14", "09:30", "https://acara.example.org/webinar-desa"]);
  assert.deepEqual(per("regulasi")[0].isi, { jenis: "perpres", nomor: "112", tahun: 2022 });
  assert.equal(per("dokumen")[0].berkas, "00000007-Kajian Rekaan.docx");
  assert.equal(per("tender")[0].tautan, "https://lelang.example.org/t/1");
  assert.equal(per("berita").length, 1); // tautan yang sama dari dua orang hanya sekali
  const semua = JSON.stringify(butir);
  assert.doesNotMatch(semua, /Tokoh Fiktif|Uji Rekaan Dua|0800-0000|example\.org"?\s*atau|uji@|wa\.me|pengirim/);
  assert.match(per("regulasi")[0].teks, /\[nomor\] atau \[surel\]/);
});

test("tanggalDi: nama bulan dua bahasa, rentang, d/m/yyyy, tanggal mustahil ditolak", () => {
  assert.equal(tanggalDi("Rabu, 3-4 Feb 2027 di Jakarta", 2026), "2027-02-03");
  assert.equal(tanggalDi("on 5 August", 2026), "2026-08-05");
  assert.equal(tanggalDi("batas 07/01/2027", 2026), "2027-01-07");
  assert.equal(tanggalDi("31 Februari 2027", 2026), "");
  assert.equal(tanggalDi("tanpa tanggal", 2026), "");
});

test("tempel satu pesan: jenis dikenali, yang tidak dikenali menjadi acara atau berita, surel dan telepon tersamar", () => {
  const w = Date.UTC(2026, 11, 30, 10);
  assert.equal(butirTempel("Perpres 112 Tahun 2022 sudah terbit, mohon dibaca", w).jenis, "regulasi");
  const a = butirTempel("Undangan rapat anggota 12 Januari 2027 pukul 09.00, konfirmasi ke ani@example.org atau 081234567890", w);
  assert.deepEqual([a.jenis, a.tanggal, a.jam], ["acara", "2027-01-12", "09:00"]);
  assert.doesNotMatch(a.teks + a.judul, /example\.org|0812/);
  assert.equal(butirTempel("Halo semua, ada kabar baru", w).jenis, "berita");
});

test("undangan panjang: tanggal dan tautan di paruh kedua tetap terbaca, uraiannya saja yang dibatasi", () => {
  const a = butirTempel("Undangan seminar energi. " + "Uraian acara. ".repeat(180) + "Jadwal 12 Januari 2027 pukul 09.00, daftar di https://contoh.or.id/daftar", Date.UTC(2026, 11, 30, 10));
  assert.deepEqual([a.jenis, a.tanggal, a.jam, a.tautan], ["acara", "2027-01-12", "09:00", "https://contoh.or.id/daftar"]);
  assert.equal(a.teks.length, 2000);
});
