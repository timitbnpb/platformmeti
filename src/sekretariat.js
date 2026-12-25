// sekretariat.js: surat serial, perlu tindakan, persetujuan Ketua Umum, kode verifikasi, urai undangan, perwakilan, barang,
// laporan triwulan, ringkasan, akun resmi (0086, SURAT-ANGGOTA-UNIT.md §7). D1 hanya lewat hak.js.
import * as hak from "./hak.js";
import { susunKeluar } from "./persuratan.js";
import { uraiUndangan } from "./urai_undangan.js";
import { ADM, angka, periksa, pilih, RE_ID, salahMedan, tanggal, tautan, teks } from "./unit.js";
import { acak, bacaBody, gagal, ipHash, json, perlu, PRIVAT } from "./util.js";

const DALAM = ["pengurus", "admin", "super"];
const MAKS_SERIAL = 40, MAKS_ID = 999999999999;
const hariIni = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); // WIB
const ya = (ok, data) => (ok ? json(data ?? { ok: true }, 200, PRIVAT) : gagal("konflik"));
const laju = async (env, akun) => (await hak.catatLaju(env, "koreksi:sk" + akun.id, 3600)) > 300;
const idRute = (p, k = "id") => (RE_ID.test(p.params[k]) ? Number(p.params[k]) : null);
// Kerangka tulis: peran, batas laju, badan.
const tulis = (peran, fn, maks = 8192) => async (req, env, ctx, p) => {
  const akun = perlu(p, peran);
  if (p.params.id !== undefined && !RE_ID.test(p.params.id)) return gagal("tidak_ditemukan");
  if (await laju(env, akun)) return gagal("laju_terlampaui");
  return fn({ req, env, akun, p, id: idRute(p), b: await bacaBody(req, maks) });
};

/* ---------- rahasia tidak boleh tersimpan (butir 96) ---------- */
const MEDAN_RAHASIA = /sandi|pass|token|kode|pin|secret|otp|kunci|recovery/i;
const ISI_RAHASIA = /\b(?:kata sandi|sandi|password|passwd|pwd|pin|token|api[ _-]?key|secret|kode pemulihan|kode cadangan|recovery code|backup code|otp)\b\s*(?:[:=]|adalah\s)\s*\S+/i;
// ponytail: tebakan kasar (label diikuti nilai, atau untaian panjang campur huruf besar, kecil, angka); tidak menangkap semua sandi.
export const tampakRahasia = (s) => ISI_RAHASIA.test(s) || /:\/\/[^/\s]*:[^/\s]*@/.test(s)
  || s.split(/\s+/).some((k) => k.length >= 20 && !/^https?:|@/.test(k) && /[a-z]/.test(k) && /[A-Z]/.test(k) && /\d/.test(k));
const AKUN = { layanan: teks(2, 80), pengenal: teks(2, 160), url: tautan, pemegang: teks(2, 160), cadangan: teks(1, 160), dua_langkah: pilih(["belum", "aplikasi", "kunci", "sms", "surel"]),
  pemulihan: teks(1, 2000, true), catatan: teks(1, 500, true), diperiksa: tanggal, aktif: (v) => (v === true || v === 1 ? 1 : v === false || v === 0 ? 0 : undefined) };
const akunResmi = (baru) => tulis(ADM, async ({ env, akun, id, b }) => {
  const tolak = Object.entries(b).filter(([k, v]) => (!Object.hasOwn(AKUN, k) && MEDAN_RAHASIA.test(k)) || (typeof v === "string" && tampakRahasia(v))).map(([k]) => k.slice(0, 40));
  if (tolak.length) return json({ galat: "Sandi, kode pemulihan, dan token tidak boleh disimpan di sini.", kode: "rahasia_ditolak", medan: tolak }, 422, PRIVAT);
  const { d, medan } = periksa(AKUN, b, { wajib: baru ? ["layanan", "pengenal", "pemegang"] : [], takKosong: ["layanan", "pengenal", "pemegang", "dua_langkah", "aktif"] });
  if (medan.length || !Object.keys(d).length) return salahMedan(medan);
  const hasil = await hak.akunResmiSimpan(env, akun, baru ? null : id, d);
  return hasil ? json({ id: hasil }, baru ? 201 : 200, PRIVAT) : gagal("tidak_ditemukan");
});

/* ---------- perwakilan ---------- */
const jam = (v) => (v == null || v === "" ? null : /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : undefined);
const orang = angka(1, MAKS_ID);
const WAKIL = { judul: teks(3, 200), masuk_id: orang, tanggal, selesai: tanggal, jam, zona: pilih(["WIB", "WITA", "WIT"]), tempat: teks(1, 200), batas_jawab: tanggal,
  wakil_akun: orang, wakil_nama: teks(2, 160), cadangan_akun: orang, cadangan_nama: teks(2, 160), tugas_id: orang, status: pilih(["rencana", "ditugaskan", "batal"]) };
const wakil = (baru) => tulis(ADM, async ({ env, akun, id, b }) => {
  const { d, medan } = periksa(WAKIL, b, { wajib: baru ? ["judul", "tanggal"] : [], takKosong: ["judul", "tanggal", "zona", "status"] });
  if (d.selesai && d.tanggal && d.selesai < d.tanggal) medan.push("selesai");
  if (medan.length || !Object.keys(d).length) return salahMedan(medan);
  const hasil = await hak.wakilSimpan(env, akun, baru ? null : id, d);
  return hasil ? json({ id: hasil }, baru ? 201 : 200, PRIVAT) : gagal("tidak_ditemukan");
});

/* ---------- laporan dan ringkasan ---------- */
export const rentangTriwulan = (tahun, t) => [`${tahun}-${String(t * 3 - 2).padStart(2, "0")}-01`, new Date(Date.UTC(tahun, t * 3, 0)).toISOString().slice(0, 10)];
const angkaRingkas = (r) => [
  r.masuk && `Surat masuk: ${r.masuk.n}, belum selesai ${r.masuk.terbuka}`,
  r.keluar && `Surat keluar bernomor: ${r.keluar.n}`,
  r.disposisi && `Disposisi belum selesai: ${r.disposisi.n}`,
  r.tunggu && `Surat terkirim belum dijawab lebih dari 7 hari: ${r.tunggu.n}`,
  r.tugas && `Tugas acara belum selesai: ${r.tugas.n}, lewat tenggat ${r.tugas.lewat}`,
  `Kegiatan: ${r.acara.length + r.agenda.length}`,
  `Program kerja selesai: ${r.proker.length}`,
].filter(Boolean);
const bagian = (judul, baris) => (baris.length ? `\n\n${judul}\n${baris.join("\n")}` : "");
/** Untuk disalin ke WhatsApp: angka dan nama ruang acara saja. Perihal surat, judul agenda, dan nama orang tidak ikut. */
export const susunRingkasan = (r, dari, sampai) => `Ringkasan sekretariat METI, ${dari} sampai ${sampai}\n\n${angkaRingkas(r).join("\n")}${bagian("Acara:", r.acara.map((a) => `${a.tanggal} ${a.judul}`))}`;
/** Draf laporan triwulan; disunting admin sebelum terbit. Surat rahasia sudah tersaring di rekap. */
export const susunLaporan = (r, tahun, t) => `Laporan triwulan ${t} tahun ${tahun}\n\n${angkaRingkas(r).join("\n")}`
  + bagian("Kegiatan", [...r.acara, ...r.agenda].sort((a, b) => a.tanggal.localeCompare(b.tanggal)).map((a) => `${a.tanggal} ${a.judul}`))
  + bagian("Program kerja selesai", r.proker.map((x) => `${x.unit}: ${x.judul}`))
  + bagian("Surat keluar", r.perihal.map((x) => `${x.tanggal} ${x.nomor} ${x.perihal}`));

const periode = (p) => {
  const tahun = Number(p.tahun), t = Number(p.triwulan);
  return Number.isInteger(tahun) && tahun >= 2020 && tahun <= 2100 && [1, 2, 3, 4].includes(t) ? { tahun, t } : null;
};

export const rute = {
  // { ...medan draf surat, penerima: [{ kepada, isi? }] }. Tiap penerima satu draf; nomor diberikan satu per satu lewat alur biasa.
  "POST /api/persuratan/serial": tulis(ADM, async ({ env, akun, b }) => {
    const { penerima, ...dasar } = b;
    if (!Array.isArray(penerima) || !penerima.length || penerima.length > MAKS_SERIAL) return salahMedan(["penerima"]);
    const drafs = [], galat = [];
    for (const [i, x] of penerima.entries()) {
      const nama = teks(2, 300)(x?.kepada);
      if (!nama || Object.keys(x).some((k) => !["kepada", "isi"].includes(k)) || (x.isi !== undefined && (!x.isi || typeof x.isi !== "object"))) { galat.push({ baris: i + 1, medan: ["kepada"] }); continue; }
      const { d, medan } = await susunKeluar(env, akun, { ...dasar, kepada: [nama], isi: { ...dasar.isi, ...x.isi } });
      if (medan.length) galat.push({ baris: i + 1, medan }); else drafs.push(d);
    }
    if (galat.length) return salahMedan(["penerima"], { galat });
    return json(await hak.surSerialBuat(env, akun, drafs[0].perihal, drafs), 201, PRIVAT);
  }, 262144),
  "GET /api/persuratan/serial": async (req, env, ctx, p) => json({ baris: await hak.surSerialDaftar(env, perlu(p, ADM)) }, 200, PRIVAT),
  "GET /api/persuratan/serial/:id": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), id = idRute(p);
    const baris = id ? await hak.surSerialSurat(env, akun, id) : [];
    return baris.length ? json({ baris }, 200, PRIVAT) : gagal("tidak_ditemukan");
  },
  "PUT /api/persuratan/serial/:id/tanggal": tulis(ADM, async ({ env, akun, id, b }) => {
    const { d, medan } = periksa({ tanggal }, b, { wajib: ["tanggal"] });
    return medan.length ? salahMedan(medan) : json(await hak.surSerialTanggal(env, akun, id, d.tanggal), 200, PRIVAT);
  }),

  "GET /api/persuratan/tindakan": async (req, env, ctx, p) => json(await hak.surTindakan(env, perlu(p, ADM)), 200, PRIVAT),

  "GET /api/persuratan/wewenang": async (req, env, ctx, p) => json(await hak.wewenangDaftar(env, perlu(p, DALAM)), 200, PRIVAT),
  "POST /api/persuratan/wewenang": tulis(DALAM, async ({ env, akun, b }) => {
    const { d, medan } = periksa({ jenis: pilih(["utama", "pengganti"]), akun_id: orang, mulai: tanggal, selesai: tanggal, alasan: teks(3, 300, true) }, b, { wajib: ["jenis", "akun_id", "mulai"] });
    // Pengganti ditunjuk lebih dulu (tidak berlaku surut) dan selalu punya batas.
    if (d.jenis === "pengganti" && (!d.selesai || d.mulai < hariIni())) medan.push(d.selesai ? "mulai" : "selesai");
    if (d.selesai && d.mulai && d.selesai < d.mulai) medan.push("selesai");
    if (medan.length) return salahMedan(medan);
    return json(await hak.wewenangTambah(env, akun, { selesai: null, alasan: null, ...d }), 201, PRIVAT);
  }),
  "POST /api/persuratan/wewenang/:id/cabut": tulis(DALAM, async ({ env, akun, id }) => ya(await hak.wewenangCabut(env, akun, id))),
  "GET /api/persuratan/persetujuan": async (req, env, ctx, p) => json(await hak.setujuAntrean(env, perlu(p, DALAM)), 200, PRIVAT),
  "POST /api/persuratan/persetujuan/:id": tulis(DALAM, async ({ env, akun, id, b }) => {
    const { d, medan } = periksa({ versi: angka(1, MAKS_ID), putusan: pilih(["setuju", "tolak"]), catatan: teks(3, 500, true) }, b, { wajib: ["versi", "putusan"] });
    if (d.putusan === "tolak" && !d.catatan) medan.push("catatan");
    if (medan.length) return salahMedan(medan);
    const r = await hak.setujuPutus(env, akun, id, d.versi, d.putusan, d.catatan ?? null);
    if (r?.sendiri) return json({ galat: "Surat yang Anda buat atau tulis disetujui orang lain.", kode: "setujui_sendiri" }, 403, PRIVAT);
    return r ? json(r, 200, PRIVAT) : gagal("konflik");
  }),

  "POST /api/persuratan/keluar/:id/kode": tulis(ADM, async ({ req, env, akun, id }) => {
    const kode = await hak.surKode(env, akun, id, acak(16));
    return kode ? json({ kode, url: new URL("/surat/v/" + kode, req.url).href }, 200, PRIVAT) : gagal("tidak_ditemukan");
  }),
  // Publik (pemindai QR). Kode salah = 404 seragam. Bukan tanda tangan elektronik.
  "GET /api/surat-verifikasi/:kode": async (req, env, ctx, p) => {
    if ((await hak.sistem.catatLaju(env, "koreksi:srtv-" + (await ipHash(env, req)), 3600)) > 60) return gagal("laju_terlampaui");
    const r = /^[0-9a-f]{32}$/.test(p.params.kode) && (await hak.surVerifikasi(env, p.params.kode));
    return r ? json(r, 200, PRIVAT) : gagal("tidak_ditemukan");
  },

  // Tidak menyimpan apa pun.
  "POST /api/persuratan/urai": tulis(ADM, async ({ b }) => {
    if (typeof b.teks !== "string" || b.teks.length < 10 || b.teks.length > 20000 || Object.keys(b).length > 1) return salahMedan(["teks"]);
    return json({ usulan: uraiUndangan(b.teks), perlu_konfirmasi: true }, 200, PRIVAT);
  }, 65536),

  "GET /api/sekretariat/perwakilan": async (req, env, ctx, p) => {
    const status = new URL(req.url).searchParams.get("status") || null;
    return json({ baris: await hak.wakilDaftar(env, perlu(p, DALAM), status) }, 200, PRIVAT);
  },
  "POST /api/sekretariat/perwakilan": wakil(true),
  "PATCH /api/sekretariat/perwakilan/:id": wakil(false),
  "POST /api/sekretariat/perwakilan/:id/laporan": tulis(DALAM, async ({ env, akun, id, b }) => {
    const { d, medan } = periksa({ laporan: teks(10, 4000, true) }, b, { wajib: ["laporan"] });
    if (medan.length) return salahMedan(medan);
    return (await hak.wakilLapor(env, akun, id, d.laporan)) ? json({ ok: true }, 200, PRIVAT) : gagal("tidak_ditemukan");
  }, 16384),

  "GET /api/sekretariat/barang": async (req, env, ctx, p) => json({ baris: await hak.barangDaftar(env, perlu(p, ADM)) }, 200, PRIVAT),
  "GET /api/sekretariat/barang/:id": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), id = idRute(p);
    const r = id && (await hak.barangMutasi(env, akun, id));
    return r ? json(r, 200, PRIVAT) : gagal("tidak_ditemukan");
  },
  "POST /api/sekretariat/barang": tulis(ADM, async ({ env, akun, b }) => {
    const { d, medan } = periksa({ nama: teks(2, 160), satuan: teks(1, 30), catatan: teks(1, 500, true) }, b, { wajib: ["nama", "satuan"] });
    return medan.length ? salahMedan(medan) : json({ id: await hak.barangTambah(env, akun, d) }, 201, PRIVAT);
  }),
  "POST /api/sekretariat/barang/:id/mutasi": tulis(ADM, async ({ env, akun, id, b }) => {
    const { d, medan } = periksa({ jenis: pilih(["masuk", "keluar"]), jumlah: angka(1, 1000000), penerima: teks(2, 160), tanggal, catatan: teks(1, 500, true) }, b, { wajib: ["jenis", "jumlah", "tanggal"] });
    if (d.jenis === "keluar" && !d.penerima) medan.push("penerima");
    if (medan.length) return salahMedan(medan);
    return (await hak.mutasiTambah(env, akun, id, d)) ? json({ ok: true }, 201, PRIVAT) : gagal("tidak_ditemukan");
  }),

  "GET /api/sekretariat/laporan": async (req, env, ctx, p) => json({ baris: await hak.laporanDaftar(env, perlu(p, DALAM)) }, 200, PRIVAT),
  "GET /api/sekretariat/laporan/rakit": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), x = periode(Object.fromEntries(new URL(req.url).searchParams));
    if (!x) return salahMedan(["tahun", "triwulan"]);
    const [dari, sampai] = rentangTriwulan(x.tahun, x.t);
    return json({ dari, sampai, isi: susunLaporan(await hak.rekapRentang(env, akun, dari, sampai), x.tahun, x.t) }, 200, PRIVAT);
  },
  "PUT /api/sekretariat/laporan/:tahun/:triwulan": tulis(ADM, async ({ env, akun, p, b }) => {
    const x = periode(p.params);
    const { d, medan } = periksa({ isi: teks(10, 40000, true), status: pilih(["draf", "terbit"]) }, b, { wajib: ["isi", "status"] });
    if (!x || medan.length) return salahMedan(x ? medan : ["tahun", "triwulan"]);
    return ya(await hak.laporanSimpan(env, akun, x.tahun, x.t, d.isi, d.status));
  }, 131072),
  // ?hari=1..31 (bawaan 7). Teks siap salin.
  "GET /api/sekretariat/ringkasan": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), hari = Number(new URL(req.url).searchParams.get("hari") || 7);
    if (!Number.isInteger(hari) || hari < 1 || hari > 31) return salahMedan(["hari"]);
    const sampai = hariIni(), dari = new Date(Date.parse(sampai) - (hari - 1) * 86400e3).toISOString().slice(0, 10);
    return json({ dari, sampai, teks: susunRingkasan(await hak.rekapRentang(env, akun, dari, sampai), dari, sampai) }, 200, PRIVAT);
  },

  "GET /api/sekretariat/akun-resmi": async (req, env, ctx, p) => json({ baris: await hak.akunResmiDaftar(env, perlu(p, ADM)) }, 200, PRIVAT),
  "POST /api/sekretariat/akun-resmi": akunResmi(true),
  "PATCH /api/sekretariat/akun-resmi/:id": akunResmi(false),
};
