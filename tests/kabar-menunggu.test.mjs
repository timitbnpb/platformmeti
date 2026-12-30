// REKOMENDASI-150 butir 50 sampai 53 dan 57: antrean admin, putusan untuk pengaju, disposisi/tugas/perwakilan, "Yang menunggu Anda", acara batal atau berubah.
// worker.fetch utuh + D1 lokal nyata; tiap kabar diuji juga TIDAK sampai ke akun lain.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv } from "./_bantu.mjs";
import { semuaPeran, buatAkun, buatSesi, buatKta, panggil } from "./fixture/gelombang4.mjs";

let E, tutup, P, lain;
const q = (s, ...b) => E.DB.prepare(s).bind(...b);
const isi = async (s, ...b) => (await q(s, ...b).run()).meta.last_row_id;
const api = async (a, jalur, metode, badan) => { const r = await panggil(E, a?.cookie ?? null, jalur, { metode, badan }); return { ...(r.json ?? {}), status: r.status, teks: r.teks }; };
const lonceng = async (a) => (await api(a, "/api/pemberitahuan")).butir;
const satu = async (a, jenis) => (await lonceng(a)).find((x) => x.jenis === jenis);
const tgl = (d) => new Date(Date.now() + 7 * 3600e3 + d * 86400e3).toISOString().slice(0, 10);
const kini = () => Math.floor(Date.now() / 1000);

before(async () => {
  ({ env: E, tutup } = await buatEnv());
  P = await semuaPeran(E);
  lain = await buatAkun(E, "anggota"); lain.cookie = await buatSesi(E, lain);
});
after(async () => { await tutup?.(); });

const lowongan = (akun, status = "menunggu") => isi("INSERT INTO lowongan (akun_id, organisasi_id, organisasi_nama, judul, teknologi, jenjang, tautan, status, diputus_pada, diputus_oleh) VALUES (?1, 'org-uji', 'Org Uji', 'Teknisi surya', 'surya', 'pemula', 'https://uji.test', ?2, CASE WHEN ?2 <> 'menunggu' THEN 1 END, CASE WHEN ?2 <> 'menunggu' THEN ?3 END)", akun.id, status, P.admin.id);

test("50: tiap antrean baru menaikkan angka lonceng admin; bukan admin tidak menerimanya", async () => {
  const jumlah = async (jenis) => (await satu(P.admin, jenis))?.jumlah ?? 0;
  const kta = await buatKta(E, P.kurator, { status: "tertunda", berlaku_sampai: null }).then((x) => x.id ?? x);
  const kalimat = "uraian uji yang cukup panjang";
  const antrean = {
    klaim_kta: null,
    bukti_iuran: () => isi("INSERT INTO iuran_bayar (akun_id, kta_id, jalur, bukti_kunci, jenis, gross) VALUES (?, ?, 'bukti', 'iuran/uji', 'individu', 1000)", P.kurator.id, kta),
    tagihan_bukti: () => isi("INSERT INTO iuran_tagihan (nomor, anggota_id, akun_id, tahun, kategori, nominal, status) VALUES ('TG-UJI-1', 'a-1', ?, 2026, 'individu', 1000, 'menunggu')", lain.id),
    lowongan: () => lowongan(lain),
    usul_acara: () => q("UPDATE event_usul SET status = 'menunggu', dikirim_pada = unixepoch() WHERE id = ?", 1).run(),
    minat_sponsor: () => isi("INSERT INTO sponsor_minat (lembaga, nama, surel, setuju) VALUES ('PT Uji', 'Narahubung', 'n@uji.test', 1)"),
    ajakan_mitra: () => isi("INSERT INTO mitra_masuk (lembaga, nama, surel, bentuk, pesan, setuju) VALUES ('PT Uji', 'Narahubung', 'n@uji.test', 'sponsor', ?, 1)", kalimat),
    lapor_diskusi: async () => {
      const k = await isi("INSERT INTO diskusi_komentar (jenis, sasaran_id, akun_id, isi) VALUES ('isu', 'isu-uji', ?, ?)", lain.id, kalimat);
      await isi("INSERT INTO diskusi_lapor (komentar_id, akun_id, alasan) VALUES (?, ?, ?)", k, P.anggota.id, kalimat);
    },
    minta_arsip: () => isi("INSERT INTO arsip_minta (jenis, akun_id) VALUES ('sk', ?)", lain.id),
  };
  await isi("INSERT INTO event_usul (id, slug, akun_id, judul, jenis, tanggal, akhir, mode, lokasi, uraian) VALUES (1, 'u-acara-antre-abcdef', ?, 'Acara antre', 'seminar', '2099-01-01', '2099-01-01', 'tatap_muka', 'Gedung', ?)", lain.id, kalimat);
  assert.equal(await jumlah("klaim_kta"), 1);
  for (const [jenis, buat] of Object.entries(antrean)) {
    if (!buat) continue;
    const sebelum = await jumlah(jenis);
    await buat();
    assert.equal(await jumlah(jenis), sebelum + 1, jenis);
  }
  for (const k of ["anggota", "pengurus", "kurator", "wilayah"]) assert.ok(!(await lonceng(P[k])).some((x) => Object.keys(antrean).includes(x.jenis)), k);
  assert.equal((await satu(P.admin, "bukti_iuran")).tautan, "/admin?tab=iuran");
  // Antrean bukti tagihan: waktu = kirim bukti (jejak), bukan id tagihan; bukti baru pada tagihan lama mengubah kunci.
  const t = (await q("SELECT id FROM iuran_tagihan WHERE nomor = 'TG-UJI-1'").first()).id;
  const unggah = (kapan) => isi("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, kapan) VALUES (?, 'anggota', 'ubah', 'iuran_tagihan', ?, ?)", lain.id, String(t), kapan);
  await unggah(1900000000);
  const lama = await satu(P.admin, "tagihan_bukti");
  assert.equal(lama.waktu, 1900000000);
  await unggah(1900000100);
  assert.notEqual((await satu(P.admin, "tagihan_bukti")).kunci, lama.kunci);
});

test("51: putusan sampai ke pengaju saja, alasan penolakan hanya ke orangnya", async () => {
  const a = P.anggota;
  const kta = await buatKta(E, a).then((x) => x.id ?? x);
  const bayar = await isi("INSERT INTO iuran_bayar (akun_id, kta_id, jalur, bukti_kunci, jenis, gross) VALUES (?, ?, 'bukti', 'iuran/a', 'individu', 1000)", a.id, kta);
  assert.ok(!(await satu(a, "iuran_ditolak")), "belum diputus");
  assert.equal((await api(P.admin, `/api/admin/iuran/${bayar}`, "POST", { aksi: "tolak", alasan: "Nominal tidak cocok" })).status, 200);
  const l = await lowongan(a);
  assert.equal((await api(P.admin, `/api/admin/kerja/${l}`, "POST", { aksi: "tolak", catatan: "Tautan mati" })).status, 200);
  await isi("INSERT INTO acara_bayar (event_id, akun_id, jumlah, kunci, tipe, status, alasan, diputus_pada) VALUES ('ruang-rapat-x', ?, 1000, 'b/x', 'image/png', 'tolak', 'Buram', unixepoch())", a.id);
  const t = await isi("INSERT INTO iuran_tagihan (nomor, anggota_id, akun_id, tahun, kategori, nominal, status, bukti_kunci) VALUES ('TG-UJI-2', 'a-2', ?, 2026, 'individu', 1000, 'menunggu', 'iuran/t')", a.id);
  assert.equal((await api(P.admin, `/api/iuran-tagihan/${t}`, "PATCH", { aksi: "tolak", catatan: "Bukti terpotong" })).status, 200);
  const punya = async (x) => (await lonceng(x)).filter((b) => /^(iuran_|lowongan_|bayar_acara_|klaim_(setuju|ditolak))/.test(b.jenis));
  const b = await punya(a);
  assert.deepEqual(b.map((x) => [x.jenis, x.alasan]).sort(), [["bayar_acara_tolak", "Buram"], ["iuran_ditolak", "Bukti terpotong"], ["iuran_ditolak", "Nominal tidak cocok"], ["lowongan_tolak", "Tautan mati"]]);
  assert.equal(b.find((x) => x.jenis === "bayar_acara_tolak").tautan, "/acara/rapat-x");
  for (const x of [lain, P.admin]) assert.deepEqual(await punya(x), []);

  // klaim KTA: disetujui dan ditolak (baris KTA terhapus, pemilik dikenali dari jejak pengajuannya)
  const s = await buatAkun(E, "anggota"), d = await buatAkun(E, "anggota");
  for (const x of [s, d]) x.cookie = await buatSesi(E, x);
  const klaim = async (x, anggotaId) => {
    const id = await isi("INSERT INTO kta (akun_id, anggota_id, jenis, nama_cetak, status, nonce) VALUES (?, ?, 'individu', 'Uji', 'tertunda', 'abcdefgh12345678')", x.id, anggotaId);
    await q("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, 'anggota', 'tambah', 'kta', ?, ?)", x.id, String(id), JSON.stringify({ ringkas: "klaim keanggotaan " + anggotaId })).run();
    return id;
  };
  const ks = await klaim(s, "a-s"), kd = await klaim(d, "a-d");
  assert.equal((await api(P.admin, `/api/admin/kta/${ks}`, "PATCH", { aksi: "setujui", jenis: "individu", berlaku_sampai: tgl(300) })).status, 200);
  assert.equal((await api(P.admin, `/api/admin/kta/${kd}`, "PATCH", { aksi: "tolak" })).status, 200);
  assert.deepEqual((await punya(s)).map((x) => x.jenis), ["klaim_setuju"]);
  assert.deepEqual((await punya(d)).map((x) => x.jenis), ["klaim_ditolak"]);
});

test("52: disposisi, tugas, dan perwakilan ke penerimanya saja, tanpa perihal", async () => {
  const a = P.pengurus, RAHASIA = "Perihal sangat rahasia";
  const m = await isi("INSERT INTO srt_masuk (pengirim, diterima, perihal, sifat, pembuat) VALUES ('Instansi', '2026-01-01', ?, 'rahasia', ?)", RAHASIA, P.admin.id);
  await isi("INSERT INTO srt_disposisi (masuk_id, nomor, kepada_akun, kepada_nama, isi, batas, oleh) VALUES (?, 'D-1', ?, 'Penerima', ?, ?, ?)", m, a.id, RAHASIA, tgl(1), P.admin.id);
  await isi("INSERT INTO rk_tugas (judul, akun_id, mulai, tenggat, dibuat_oleh) VALUES (?, ?, ?, ?, ?)", RAHASIA, a.id, tgl(0), tgl(30), P.admin.id);
  await isi("INSERT INTO srt_wakil (judul, tanggal, wakil_akun, status, oleh) VALUES (?, ?, ?, 'ditugaskan', ?)", RAHASIA, tgl(2), a.id, P.admin.id);
  const jenis = ["disposisi", "disposisi_tenggat", "tugas_baru", "tugas_tenggat", "wakil_tugas", "wakil_tenggat"];
  const b = await api(a, "/api/pemberitahuan");
  assert.deepEqual(b.butir.filter((x) => jenis.includes(x.jenis)).map((x) => x.jenis), ["disposisi", "disposisi_tenggat", "tugas_baru", "wakil_tugas", "wakil_tenggat"], "tenggat tugas masih 30 hari");
  assert.ok(!b.teks.includes(RAHASIA));
  for (const x of [lain, P.admin, P.kurator]) assert.ok(!(await lonceng(x)).some((y) => jenis.includes(y.jenis)), x.peran);
  await q("UPDATE rk_tugas SET tenggat = ? WHERE akun_id = ?", tgl(2), a.id).run();
  assert.equal((await satu(a, "tugas_tenggat")).jumlah, 1);
});

test("53: 'yang menunggu' hanya milik sendiri; tanpa butir kosong", async () => {
  const a = await buatAkun(E, "anggota"); a.cookie = await buatSesi(E, a);
  const menunggu = async (x) => (await api(x, "/api/beranda/saya")).menunggu;
  assert.deepEqual(await menunggu(a), []);
  assert.equal((await api(P.admin, "/api/acara-ruang", "POST", { kode: "rapat-tunggu", nama: "Rapat tunggu", templat: "rapat", mulai: tgl(3) + "T09:00", akses: "semua", status: "dikonfirmasi" })).status, 201);
  assert.equal((await api(P.admin, "/api/acara-ruang/rapat-tunggu/isi/undangan", "POST", { kelompok: "pengurus", akun_id: a.id, jawaban: "belum" })).status, 201);
  await isi("INSERT INTO rk_tugas (judul, akun_id, mulai, tenggat, dibuat_oleh) VALUES ('Susun notula', ?, ?, ?, ?)", a.id, tgl(0), tgl(4), P.admin.id);
  const sa = await isi("INSERT INTO suara_acara (jenis, judul, uraian, pemilih, mulai, selesai, dibuat_oleh) VALUES ('jajak', 'Jajak tunggu', 'uraian cukup panjang', 'akun', ?, ?, ?)", kini() - 60, kini() + 3 * 86400, P.admin.id);
  await q("INSERT INTO suara_pemilih (acara_id, akun_id, anggota_kunci) VALUES (?, ?, ?)", sa, a.id, "akun:" + a.id).run();
  await q("UPDATE suara_acara SET status = 'sah', dpt_pada = ?1, disahkan_pada = ?1, disahkan_oleh = ?2 WHERE id = ?3", kini(), P.super.id, sa).run();
  assert.deepEqual((await menunggu(a)).map((x) => [x.jenis, x.tautan]), [["undangan", "/acara/rapat-tunggu"], ["suara", "/pemungutan-suara"], ["tugas", "/ruang-kerja"]]);
  await q("UPDATE acara_undangan SET jawaban = 'hadir' WHERE akun_id = ?", a.id).run();
  assert.deepEqual((await menunggu(a)).map((x) => x.jenis), ["acara", "suara", "tugas"]);
  assert.deepEqual(await menunggu(lain), []);
  assert.equal((await api(null, "/api/beranda/saya")).status, 401);
});

test("balasan pesan menaut ke panel pesan, bukan /saya polos", async () => {
  const a = await buatAkun(E, "anggota"); a.cookie = await buatSesi(E, a);
  await isi("INSERT INTO pesan_utas (id, akun_id, topik, dibaca_akun) VALUES ('00000000000000ab', ?, 'umum', 0)", a.id);
  const r = await api(a, "/api/pemberitahuan");
  assert.equal(r.butir?.find((x) => x.jenis === "pesan_balasan")?.tautan, "/saya#pesan", r.teks);
});

test("57: batal atau geser jadwal = satu kabar per peserta, tanpa dobel; ICS memuat STATUS:CANCELLED", async () => {
  const hadir = await buatAkun(E, "anggota"), tidak = await buatAkun(E, "anggota");
  for (const x of [hadir, tidak]) x.cookie = await buatSesi(E, x);
  assert.equal((await api(P.admin, "/api/acara-ruang", "POST", { kode: "rapat-geser", nama: "Rapat geser", templat: "rapat", mulai: tgl(20) + "T09:00", akses: "semua", status: "dikonfirmasi" })).status, 201);
  for (const [x, jawaban] of [[hadir, "hadir"], [tidak, "tidak"]]) assert.equal((await api(P.admin, "/api/acara-ruang/rapat-geser/isi/undangan", "POST", { kelompok: "pengurus", akun_id: x.id, jawaban })).status, 201);
  await q("INSERT OR REPLACE INTO event_atur (event_id, terbuka) VALUES ('ruang-rapat-geser', 1), ('u-acara-batal-abcdef', 1)").run();
  // peserta yang juga terdaftar lewat formulir tetap satu kabar
  await isi("INSERT INTO event_daftar (event_id, akun_id) VALUES ('ruang-rapat-geser', ?)", hadir.id);
  const acara = async (x) => (await lonceng(x)).filter((b) => b.jenis === "acara_batal" || b.jenis === "acara_ubah");
  const ubah = (d) => api(P.admin, "/api/acara-ruang/rapat-geser", "PUT", d);
  assert.equal((await ubah({ nama: "Rapat geser baru", mulai: tgl(20) + "T09:00" })).status, 200);
  assert.deepEqual(await acara(hadir), [], "nama saja berubah, jadwal sama");
  assert.equal((await ubah({ tempat: "Gedung B" })).status, 200);
  assert.equal((await ubah({ mulai: tgl(21) + "T10:00" })).status, 200);
  let b = await acara(hadir);
  assert.deepEqual(b.map((x) => [x.jenis, x.tautan, x.jumlah]), [["acara_ubah", "/acara/rapat-geser", 1]]);
  const kunciLama = b[0].kunci;
  assert.equal((await ubah({ status: "batal" })).status, 200);
  assert.equal((await ubah({ status: "batal" })).status, 200);
  b = await acara(hadir);
  assert.deepEqual(b.map((x) => x.jenis), ["acara_batal"]);
  assert.notEqual(b[0].kunci, kunciLama);
  for (const x of [tidak, lain]) assert.deepEqual(await acara(x), []);
  const ics = await api(hadir, "/api/acara-ruang/rapat-geser/acara.ics");
  assert.match(ics.teks, /STATUS:CANCELLED/);
  assert.doesNotMatch(ics.teks, /VALARM/);
  const langganan = await api(hadir, "/api/pengingat/langganan", "POST", {});
  assert.match((await api(null, new URL(langganan.url).pathname)).teks, /STATUS:CANCELLED/);

  // event anggota: pendaftar dikabari saat pembuat membatalkan
  const u = await isi("INSERT INTO event_usul (slug, akun_id, judul, jenis, tanggal, akhir, mode, lokasi, uraian) VALUES ('u-acara-batal-abcdef', ?, 'Acara batal', 'seminar', ?, ?, 'tatap_muka', 'Gedung', 'uraian uji yang cukup panjang')", lain.id, tgl(5), tgl(5));
  await q("UPDATE event_usul SET status = 'menunggu', dikirim_pada = unixepoch() WHERE id = ?", u).run();
  await q("UPDATE event_usul SET status = 'tayang', diputus_oleh = ?, diputus_pada = unixepoch() WHERE id = ?", P.admin.id, u).run();
  await isi("INSERT INTO event_daftar (event_id, akun_id) VALUES ('u-acara-batal-abcdef', ?)", tidak.id);
  assert.equal((await api(hadir, `/api/event-usul/${u}/batal`, "POST", {})).status, 404, "bukan pembuat");
  assert.deepEqual(await acara(tidak), []);
  assert.equal((await api(lain, `/api/event-usul/${u}/batal`, "POST", {})).status, 200);
  assert.deepEqual((await acara(tidak)).map((x) => [x.jenis, x.tautan]), [["acara_batal", "/kalender#acara-u-acara-batal-abcdef"]]);
});
