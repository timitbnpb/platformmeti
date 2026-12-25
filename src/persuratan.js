// persuratan.js: register surat bernomor, surat masuk, disposisi, templat, arsip, dan muat surat lama (0080, docs/perencanaan/SURAT-ANGGOTA-UNIT.md).
// Admin dan super mengelola; pengurus membaca yang dibuka untuknya dan disposisinya. D1 hanya lewat hak.js.
import * as hak from "./hak.js";
import { adaMetadata, disposisi, tglSah, tipeDokumen, tipeGambar } from "./agenda.js";
import { selCsv } from "./event.js";
import { isiTemplat, medanKurang, ROMAWI } from "../public/inti/surat_templat.js";
import { TEMPLAT, templatBawaan } from "./surat_templat_isi.js";
import { acak, bacaBiner, bacaBody, gagal, json, KATALOG, perlu, PRIVAT, sha, tipeBerkas } from "./util.js";

const ADM = ["admin", "super"], BACA = ["pengurus", "admin", "super"];
const MAKS_BERKAS = 15 * 1024 * 1024, MAKS_MUAT = 2000;
const RE_ID = /^\d{1,12}$/;
const KONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/;
const JENIS = ["surat", "undangan", "permohonan", "tugas", "sk", "notulen", "rundown", "lain"];
const DERET_SURAT = ["KU", "EXE", "ACARA", "SK", "NTL"];
const DERET_JENIS = { sk: "SK", notulen: "NTL" }; // jenis yang deretnya terkunci, dan sebaliknya
const TANPA_KEPADA = ["sk", "notulen", "rundown", "lain"];
const SIFAT = ["biasa", "penting", "segera", "rahasia"], AKSES = ["admin", "pengurus"];
const CT = { pdf: "application/pdf", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", png: "image/png", jpg: "image/jpeg", webp: "image/webp" };
const AMAN = { "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; sandbox" };

const hariIni = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); // WIB
const tolak = (status, kode, galat, lain) => json({ galat, kode, ...lain }, status, PRIVAT);
const salah = (medan) => tolak(422, "masukan_salah", KATALOG.masukan_salah[1], { medan });
const konflik = (kode, galat) => tolak(409, kode, galat);
const lajuLewat = async (env, akun) => (await hak.catatLaju(env, "koreksi:srt" + akun.id, 3600)) > 600;

/* Pemeriksa medan: nilai bersih, null = kosong, undefined = tidak sah. */
const teks = (maks, baris = false) => (v) => {
  if (v == null) return null;
  if (typeof v !== "string") return undefined;
  const s = v.replace(/\r\n?/g, "\n").trim();
  if (!s) return null;
  return s.length > maks || KONTROL.test(s) || (!baris && /[\n\t]/.test(s)) ? undefined : s;
};
const daftarTeks = (v) => {
  if (v == null) return [];
  const d = Array.isArray(v) && v.length <= 100 ? v.map(teks(300)) : [undefined];
  return d.includes(undefined) ? undefined : d.filter(Boolean);
};
const tanggal = (v) => (v == null || v === "" ? null : tglSah(v) && v >= "1999" && v < "2101" ? v : undefined);
const pilih = (opsi, bawaan) => (v) => (v == null || v === "" ? bawaan : opsi.includes(v) ? v : undefined);
const benar = (v) => (v == null ? 0 : typeof v === "boolean" || v === 0 || v === 1 ? Number(v) : undefined);
const penanda = (v) => {
  if (v == null) return [];
  if (!Array.isArray(v) || v.length > 4) return undefined;
  const d = v.map((x) => ({ nama: teks(160)(x?.nama), jabatan: teks(160)(x?.jabatan) ?? null }));
  return d.some((x) => !x.nama || x.jabatan === undefined) ? undefined : d;
};
function periksa(spek, b, wajib = []) {
  const d = {}, medan = [];
  for (const [k, f] of Object.entries(spek)) {
    d[k] = f(b[k]);
    if (d[k] === undefined || (d[k] === null && wajib.includes(k))) medan.push(k);
  }
  return { d, medan };
}
const KELUAR = { tanggal, perihal: teks(300), kepada: daftarTeks, tembusan: daftarTeks, penanda, sifat: pilih(SIFAT, "biasa"), akses: pilih(AKSES, "admin"), acara: teks(120), unit: teks(80), perlu_jawab: benar, batas_jawab: tanggal };
const MASUK = { pengirim: teks(200), nomor: teks(80), tanggal, diterima: tanggal, perihal: teks(300), jenis: teks(40), sifat: pilih(SIFAT, "biasa"), ringkas: teks(2000, true), perlu_jawab: benar, batas_jawab: tanggal, akses: pilih(AKSES, "admin") };

/* ---------- templat dan isian ---------- */
// "kode" atau "kode:0" = bawaan; "kode:N" = salinan admin versi N.
async function cariTemplat(env, akun, rujukan) {
  const x = typeof rujukan === "string" ? rujukan.match(/^([a-z0-9_]{2,40})(?::(\d{1,6}))?$/) : null;
  if (!x) return null;
  const versi = Number(x[2] || 0);
  return versi ? hak.surTemplatVersi(env, akun, x[1], versi) : templatBawaan(x[1]);
}
// Isian menurut medan templat; null = ada medan asing atau bentuknya salah.
function bersihIsi(t, v) {
  if (v == null) return {};
  if (typeof v !== "object" || Array.isArray(v)) return null;
  const peta = new Map((t ? t.medan : [{ id: "badan", jenis: "panjang" }]).map((x) => [x.id, x]));
  const hasil = {};
  for (const [k, isi] of Object.entries(v)) {
    const x = peta.get(k);
    if (!x) return null;
    let s;
    if (x.jenis === "daftar") s = daftarTeks(isi);
    else if (x.jenis === "baris") {
      if (!Array.isArray(isi) || isi.length > 200) return null;
      s = isi.map((b) => {
        const o = {};
        for (const [kk, vv] of Object.entries(b && typeof b === "object" ? b : { "?": 1 })) { o[kk] = x.kolom.some(([id]) => id === kk) ? teks(500)(vv) ?? "" : undefined; }
        return Object.values(o).includes(undefined) ? undefined : o;
      });
      if (s.includes(undefined)) return null;
    } else if (x.jenis === "tanggal") s = tanggal(isi);
    else s = teks(x.jenis === "panjang" ? 8000 : 300, x.jenis === "panjang")(isi);
    if (s === undefined) return null;
    if (s !== null) hasil[k] = s;
  }
  return JSON.stringify(hasil).length > 28000 ? null : hasil;
}
export async function susunKeluar(env, akun, b) {
  const { d, medan } = periksa(KELUAR, b, ["perihal"]);
  const t = b.templat ? await cariTemplat(env, akun, b.templat) : null;
  if (b.templat && (!t || t.jenis === "disposisi")) medan.push("templat");
  d.templat = t ? `${t.kode}:${t.versi}` : null;
  d.jenis = b.jenis ?? t?.jenis ?? "surat";
  if (!JENIS.includes(d.jenis) || (t && d.jenis !== t.jenis)) medan.push("jenis");
  d.deret = b.deret ?? DERET_JENIS[d.jenis] ?? t?.deret ?? "KU"; // salinan templat admin tidak membawa deret
  const kunci = Object.values(DERET_JENIS);
  if (!DERET_SURAT.includes(d.deret) || (DERET_JENIS[d.jenis] ? d.deret !== DERET_JENIS[d.jenis] : kunci.includes(d.deret))) medan.push("deret");
  d.isi = bersihIsi(t, b.isi);
  if (!d.isi) medan.push("isi");
  else d.teks = t ? isiTemplat(t, d.isi) : d.isi.badan ?? "";
  return { d, medan };
}
// Kelengkapan sebelum diperiksa atau diberi nomor.
async function kurang(env, akun, r) {
  const t = r.templat ? await cariTemplat(env, akun, r.templat) : null;
  const k = t ? medanKurang(t, r.isi).map((x) => "isi." + x) : r.isi.badan ? [] : ["isi.badan"];
  if (!r.kepada.length && !TANPA_KEPADA.includes(r.jenis)) k.push("kepada");
  return k;
}

// Kerangka aksi surat keluar: admin, id dan versi sah, status asal cocok.
const aksi = (dari, jalankan) => async (req, env, ctx, p) => {
  const akun = perlu(p, ADM);
  if (!RE_ID.test(p.params.id)) return gagal("tidak_ditemukan");
  if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
  const b = await bacaBody(req, 65536), id = Number(p.params.id);
  const r = await hak.surKeluarAmbil(env, akun, id);
  if (!r) return gagal("tidak_ditemukan");
  if (b.versi !== r.versi) return konflik("versi_usang", "Surat ini sudah diubah. Muat ulang lalu coba lagi.");
  if (!dari.includes(r.status)) return konflik("status_salah", "Status surat tidak memungkinkan tindakan ini.");
  const h = await jalankan({ env, akun, id, r, b });
  if (h instanceof Response) return h;
  return h ? json({ ok: true, versi: r.versi + 1, ...(typeof h === "object" && h) }, 200, PRIVAT) : konflik("versi_usang", "Surat ini sudah diubah. Muat ulang lalu coba lagi.");
};

const unggah = (induk) => async (req, env, ctx, p) => {
  const akun = perlu(p, ADM);
  if (!RE_ID.test(p.params.id)) return gagal("tidak_ditemukan");
  if (!env.BERKAS) return gagal("layanan");
  if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
  const id = Number(p.params.id);
  if (!(await hak.surIndukAda(env, akun, induk, id))) return gagal("tidak_ditemukan");
  const q = new URL(req.url).searchParams, label = q.get("label") || "surat";
  if (!["surat", "lampiran", "bukti"].includes(label)) return salah(["label"]);
  const badan = await bacaBiner(req, MAKS_BERKAS);
  const namaAsli = (q.get("nama") || "").replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069/\\]/g, " ").trim().slice(-150);
  // Tipe dari isi berkas, bukan dari klien; docx juga menuntut akhiran .docx.
  const gambar = tipeGambar(badan)?.[1];
  const tipe = gambar ?? (tipeBerkas(badan)?.[1] === "pdf" ? "pdf" : tipeDokumen(badan, namaAsli) === "docx" ? "docx" : null);
  if (!tipe) return gagal("masukan_salah", 415);
  if (gambar && adaMetadata(badan, gambar)) return tolak(422, "ada_metadata", "Gambar masih memuat data lokasi atau kamera. Hapus dulu, lalu unggah ulang.");
  const nama = (namaAsli.replace(/\.[a-z0-9]{1,5}$/i, "").trim().slice(0, 150) || "berkas") + "." + tipe;
  const kunci = "surat/" + acak(16);
  const sidik = [...new Uint8Array(await crypto.subtle.digest("SHA-256", badan))].map((x) => x.toString(16).padStart(2, "0")).join("");
  await env.BERKAS.put(kunci, badan, { httpMetadata: { contentType: CT[tipe] } });
  try {
    const no = await hak.surBerkasPasang(env, akun, induk, id, { kunci, nama, tipe, ukuran: badan.length, sha256: sidik, label });
    return json({ id: no, nama, tipe }, 201, PRIVAT);
  } catch (e) { await env.BERKAS.delete(kunci).catch(() => {}); throw e; }
};

const saringArsip = (req) => {
  const q = new URL(req.url).searchParams, ambil = (k) => (q.get(k) || "").slice(0, 100) || undefined;
  const f = Object.fromEntries(["cari", "sumber", "jenis", "status", "tahun", "hal"].map((k) => [k, ambil(k)]));
  for (const k of ["dari", "sampai"]) f[k] = tglSah(ambil(k)) ? ambil(k) : undefined;
  return f;
};

/* ---------- muat surat lama ---------- */
function susunMuat(baris) {
  const keluar = [], masuk = [], ditolak = [], nomor = new Set();
  baris.forEach((b, i) => {
    const arah = b?.arah;
    if (arah !== "keluar" && arah !== "masuk") return ditolak.push({ baris: i + 1, medan: ["arah"] });
    const x = { ...b, kepada: typeof b.kepada === "string" ? [b.kepada] : b.kepada };
    if (arah === "keluar") {
      const { d, medan } = periksa({ nomor: teks(80), tanggal, perihal: teks(300), kepada: daftarTeks, sifat: pilih(SIFAT, "biasa"), akses: pilih(AKSES, "admin"), acara: teks(120), jenis: pilih(JENIS, "surat") }, x, ["nomor", "tanggal", "perihal"]);
      if (d.nomor && nomor.has(d.nomor)) medan.push("nomor");
      nomor.add(d.nomor);
      if (medan.length) return ditolak.push({ baris: i + 1, medan });
      keluar.push({ ...d, kepada: JSON.stringify(d.kepada), i: i + 1 });
    } else {
      const { d, medan } = periksa({ ...MASUK, hasil: teks(1000, true) }, { ...x, diterima: x.diterima || x.tanggal }, ["pengirim", "perihal", "diterima"]);
      if (medan.length) return ditolak.push({ baris: i + 1, medan });
      masuk.push({ ...d, hasil: d.hasil ?? "arsip lama" });
    }
  });
  return { keluar, masuk, ditolak };
}

// Nomor arsip yang cocok pola deret aktif di atas pencacah tahun itu akan dibuat lagi oleh server dan mengunci deretnya.
// Tahun lalu tanpa pencacah tidak diperiksa: deretnya tidak bisa dipakai sampai super mengisinya.
async function bentrokDeret(env, akun, keluar) {
  const { deret, nomor } = await hak.surRingkas(env, akun);
  const kini = Number(hariIni().slice(0, 4));
  const pola = deret.map((d) => ({ kode: d.kode, re: new RegExp("^" + d.pola.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace("{urut}", "(?<urut>\\d+)").replace("{romawi}", "[IVX]+").replace("{tahun}", "(?<tahun>\\d{4})") + "$") }));
  return keluar.filter((x) => pola.some(({ kode, re }) => {
    const g = x.nomor.match(re)?.groups;
    if (!g) return false;
    const terakhir = nomor.find((n) => n.kode === kode && n.tahun === Number(g.tahun))?.terakhir ?? (Number(g.tahun) >= kini ? 0 : Infinity);
    return Number(g.urut) > terakhir;
  }));
}

export const rute = {
  // Isian bersama layar: templat bawaan selalu; deret, penerima disposisi, dan salinan templat hanya admin.
  "GET /api/persuratan": async (req, env, ctx, p) => {
    const akun = perlu(p, BACA), r = await hak.surRingkas(env, akun);
    return json({ ...r, id: akun.id, ...(ADM.includes(akun.peran) && { templat: TEMPLAT, salinan: await hak.surTemplatDaftar(env, akun) }) }, 200, PRIVAT);
  },
  "PUT /api/persuratan/deret/:kode": async (req, env, ctx, p) => {
    const akun = perlu(p, ["super"]), b = await bacaBody(req, 2048);
    const { tahun, terakhir } = b;
    if (!Number.isInteger(tahun) || tahun < 1999 || tahun > 2100 || !Number.isInteger(terakhir) || terakhir < 0 || terakhir > 99999) return salah(["tahun", "terakhir"]);
    const ok = await hak.surDeretAwal(env, akun, p.params.kode, tahun, terakhir);
    if (ok === null) return gagal("tidak_ditemukan");
    return ok ? json({ ok: true }, 200, PRIVAT) : konflik("deret_terpakai", "Nomor deret hanya bisa dinaikkan.");
  },

  "GET /api/persuratan/keluar": async (req, env, ctx, p) => {
    const q = new URL(req.url).searchParams;
    return json(await hak.surKeluarDaftar(env, perlu(p, BACA), { status: q.get("status") || null, jenis: q.get("jenis") || null, cari: (q.get("cari") || "").slice(0, 100), hal: q.get("hal") }), 200, PRIVAT);
  },
  "GET /api/persuratan/keluar/:id": async (req, env, ctx, p) => {
    const akun = perlu(p, BACA);
    const r = RE_ID.test(p.params.id) && (await hak.surKeluarAmbil(env, akun, Number(p.params.id)));
    return r ? json(r, 200, PRIVAT) : gagal("tidak_ditemukan");
  },
  "POST /api/persuratan/keluar": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const { d, medan } = await susunKeluar(env, akun, await bacaBody(req, 65536));
    if (medan.length) return salah(medan);
    return json(await hak.surKeluarSimpan(env, akun, null, d), 201, PRIVAT);
  },
  "PUT /api/persuratan/keluar/:id": aksi(["draf", "diperiksa"], async ({ env, akun, id, r, b }) => {
    const { d, medan } = await susunKeluar(env, akun, b);
    if (medan.length) return salah(medan);
    return hak.surKeluarSimpan(env, akun, id, d, r.versi);
  }),
  "POST /api/persuratan/keluar/:id/periksa": aksi(["draf"], async ({ env, akun, id, r }) => {
    const k = await kurang(env, akun, r);
    if (k.length) return salah(k);
    if (await hak.surPeriksa(env, akun, id, r.versi)) return true;
    return r.penyunting === akun.id || r.pembuat === akun.id ? tolak(403, "periksa_sendiri", "Surat diperiksa oleh admin lain, bukan pembuat atau penulisnya.") : false;
  }),
  "POST /api/persuratan/keluar/:id/kembalikan": aksi(["diperiksa"], ({ env, akun, id, r }) => hak.surKembalikan(env, akun, id, r.versi)),
  // Nomor diberi server. Badan hanya { versi }; tanggal surat dari draf, kosong = hari ini.
  "POST /api/persuratan/keluar/:id/nomor": aksi(["diperiksa"], async ({ env, akun, id, r }) => {
    const tgl = r.tanggal || hariIni(), kini = Number(hariIni().slice(0, 4));
    if (Math.abs(Number(tgl.slice(0, 4)) - kini) > 1) return salah(["tanggal"]);
    const k = await kurang(env, akun, r);
    if (k.length) return salah(k);
    const tahun = Number(tgl.slice(0, 4));
    if (tahun < kini && !(await hak.surRingkas(env, akun)).nomor.some((n) => n.kode === r.deret && n.tahun === tahun))
      return tolak(422, "deret_tahun_lalu", "Nomor tahun lalu baru bisa diberikan sesudah super mengisi nomor deret tahun itu.", { medan: ["tanggal"] });
    if (await hak.surBelumDisetujui(env, akun, id, r.versi)) return konflik("belum_disetujui", "Surat ini menunggu persetujuan Ketua Umum atau penggantinya.");
    try {
      return await hak.surNomori(env, akun, id, r.versi, { tanggal: tgl, romawi: ROMAWI[Number(tgl.slice(5, 7)) - 1] });
    } catch (e) {
      if (e.status === 409) return konflik("nomor_bentrok", "Nomor berikutnya sudah dipakai arsip lama. Super perlu memeriksa nomor deret.");
      throw e;
    }
  }),
  "POST /api/persuratan/keluar/:id/kirim": aksi(["bernomor"], ({ env, akun, id, r, b }) => {
    const { d, medan } = periksa({ tgl_kirim: tanggal, cara_kirim: teks(80) }, b, ["tgl_kirim", "cara_kirim"]);
    if (medan.length || d.tgl_kirim < r.tanggal) return salah(medan.length ? medan : ["tgl_kirim"]);
    return hak.surKirim(env, akun, id, r.versi, d);
  }),
  "POST /api/persuratan/keluar/:id/dijawab": aksi(["terkirim"], async ({ env, akun, id, r, b }) =>
    Number.isInteger(b.jawaban_id) && (await hak.surMasukAmbil(env, akun, b.jawaban_id)) ? hak.surDijawab(env, akun, id, r.versi, b.jawaban_id) : salah(["jawaban_id"])),
  "POST /api/persuratan/keluar/:id/batal": aksi(["draf", "diperiksa", "bernomor", "terkirim", "dijawab"], ({ env, akun, id, r, b }) => {
    const alasan = teks(500, true)(b.alasan);
    return alasan ? hak.surBatal(env, akun, id, r.versi, alasan) : salah(["alasan"]);
  }),
  "POST /api/persuratan/keluar/:id/berkas": unggah("keluar"),

  "GET /api/persuratan/masuk": async (req, env, ctx, p) => {
    const q = new URL(req.url).searchParams;
    return json(await hak.surMasukDaftar(env, perlu(p, BACA), { status: q.get("status") || null, cari: (q.get("cari") || "").slice(0, 100), hal: q.get("hal") }), 200, PRIVAT);
  },
  "GET /api/persuratan/masuk/:id": async (req, env, ctx, p) => {
    const akun = perlu(p, BACA);
    const r = RE_ID.test(p.params.id) && (await hak.surMasukAmbil(env, akun, Number(p.params.id)));
    return r ? json(r, 200, PRIVAT) : gagal("tidak_ditemukan");
  },
  // :id = "baru" mencatat surat; selain itu mengganti seluruh isiannya.
  "PUT /api/persuratan/masuk/:id": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), baru = p.params.id === "baru";
    if (!baru && !RE_ID.test(p.params.id)) return gagal("tidak_ditemukan");
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const b = await bacaBody(req, 16384);
    const { d, medan } = periksa(MASUK, { ...b, diterima: b.diterima || hariIni() }, ["pengirim", "perihal", "diterima"]);
    if (d.tanggal && d.diterima && d.tanggal > d.diterima) medan.push("tanggal");
    if (medan.length) return salah(medan);
    const r = await hak.surMasukSimpan(env, akun, baru ? null : Number(p.params.id), d);
    return r ? json(r, baru ? 201 : 200, PRIVAT) : konflik("status_salah", "Surat ini sudah selesai atau tidak ada.");
  },
  "POST /api/persuratan/masuk/:id/selesai": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    if (!RE_ID.test(p.params.id)) return gagal("tidak_ditemukan");
    const b = await bacaBody(req, 8192), hasil = teks(1000, true)(b.hasil), balasan_id = b.balasan_id ?? null;
    if (!hasil || (balasan_id !== null && !Number.isInteger(balasan_id))) return salah([hasil ? "balasan_id" : "hasil"]);
    return (await hak.surMasukSelesai(env, akun, Number(p.params.id), { hasil, balasan_id }))
      ? json({ ok: true }, 200, PRIVAT)
      : konflik("belum_bisa_selesai", "Surat yang perlu dijawab membutuhkan surat balasan bernomor, atau surat ini sudah selesai.");
  },
  "POST /api/persuratan/masuk/:id/disposisi": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    if (!RE_ID.test(p.params.id)) return gagal("tidak_ditemukan");
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const b = await bacaBody(req, 8192), kepada_akun = b.kepada_akun ?? null;
    const { d, medan } = periksa({ kepada_nama: teks(160), isi: teks(1000, true), batas: tanggal }, b, ["isi"]);
    if (kepada_akun !== null && !Number.isInteger(kepada_akun)) medan.push("kepada_akun");
    else if (kepada_akun === null && !(d.kepada_nama?.length >= 2)) medan.push("kepada_nama");
    if (d.isi && d.isi.length < 2) medan.push("isi");
    if (medan.length) return salah(medan);
    const r = await hak.surDisposisiBuat(env, akun, Number(p.params.id), { ...d, kepada_akun }, hariIni());
    return r ? json(r, 201, PRIVAT) : konflik("disposisi_ditolak", "Surat sudah selesai, atau penerima bukan pengurus atau admin yang aktif.");
  },
  "POST /api/persuratan/masuk/:id/berkas": unggah("masuk"),

  "GET /api/persuratan/disposisi": async (req, env, ctx, p) => {
    const q = new URL(req.url).searchParams;
    return json(await hak.surDisposisiSaya(env, perlu(p, BACA), { status: q.get("status") || null, hal: q.get("hal") }), 200, PRIVAT);
  },
  "POST /api/persuratan/disposisi/:id": async (req, env, ctx, p) => {
    const akun = perlu(p, BACA);
    if (!RE_ID.test(p.params.id)) return gagal("tidak_ditemukan");
    const b = await bacaBody(req, 8192), hasil = teks(1000, true)(b.hasil);
    if (!["dikerjakan", "selesai"].includes(b.status) || hasil === undefined || (b.status === "selesai" && !hasil)) return salah(["status", "hasil"]);
    return (await hak.surDisposisiUbah(env, akun, Number(p.params.id), { status: b.status, hasil })) ? json({ ok: true }, 200, PRIVAT) : gagal("tidak_ditemukan");
  },

  "GET /api/persuratan/berkas/:id": async (req, env, ctx, p) => {
    const akun = perlu(p, BACA);
    const r = RE_ID.test(p.params.id) && env.BERKAS && (await hak.surBerkasAmbil(env, akun, Number(p.params.id)));
    const o = r && (await env.BERKAS.get(r.kunci));
    return o ? new Response(o.body, { headers: { ...PRIVAT, ...AMAN, "content-type": CT[r.tipe], "content-disposition": disposisi(r.nama) } }) : gagal("tidak_ditemukan");
  },

  // Salinan templat: tiap simpan menambah versi; surat lama tetap menunjuk versinya.
  "POST /api/persuratan/templat": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const b = await bacaBody(req, 32768);
    const { d, medan } = periksa({ kode: teks(40), jenis: pilih([...JENIS, "disposisi"], undefined), judul: teks(160), isi: teks(20000, true), status: pilih(["aktif", "arsip"], "aktif") }, b, ["kode", "judul", "isi"]);
    if (d.kode && !/^[a-z0-9_]{2,40}$/.test(d.kode)) medan.push("kode");
    const ID = /^[a-z0-9_]{1,30}$/, kolom = (k) => Array.isArray(k) && k.length > 0 && k.length <= 8 && k.every((c) => Array.isArray(c) && ID.test(c[0]) && teks(60)(c[1]));
    const sah = Array.isArray(b.medan) && b.medan.length <= 40 && b.medan.every((x) => ID.test(x?.id) && teks(80)(x.label) && ["teks", "panjang", "tanggal", "jam", "daftar", "baris"].includes(x.jenis)
      && typeof x.wajib === "boolean" && (x.jenis !== "baris" || kolom(x.kolom)) && (x.wajibKolom === undefined || (x.jenis === "baris" && Array.isArray(x.wajibKolom) && x.wajibKolom.every((w) => x.kolom.some(([id]) => id === w)))));
    if (!sah || JSON.stringify(b.medan).length > 8000) medan.push("medan");
    if (medan.length) return salah(medan);
    const versi = await hak.surTemplatSimpan(env, akun, { ...d, medan: b.medan.map(({ id, label, jenis, wajib, kolom, wajibKolom }) => ({ id, label, jenis, wajib, kolom, wajibKolom })) });
    return json({ kode: d.kode, versi }, 201, PRIVAT);
  },

  "GET /api/persuratan/arsip": async (req, env, ctx, p) => json(await hak.surArsip(env, perlu(p, BACA), saringArsip(req)), 200, PRIVAT),
  "GET /api/persuratan/arsip.csv": async (req, env, ctx, p) => {
    const akun = perlu(p, BACA);
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const { baris } = await hak.surArsip(env, akun, saringArsip(req), { csv: true });
    const kolom = ["sumber", "jenis", "nomor", "tanggal", "perihal", "pihak", "status", "sifat", "asal"];
    const csv = "﻿" + [kolom, ...baris.map((r) => kolom.map((k) => r[k]))].map((r) => r.map(selCsv).join(",")).join("\r\n") + "\r\n";
    return new Response(csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="arsip-surat.csv"', "x-content-type-options": "nosniff", ...PRIVAT } });
  },

  /* ---------- muat surat lama (P-2, P-4) ---------- */
  "GET /api/admin/muat/surat": async (req, env, ctx, p) => json({ muatan: await hak.surMuatDaftar(env, perlu(p, ADM)) }, 200, PRIVAT),
  // { nama_berkas, baris: [...], simpan?: true }. Tanpa simpan = pratinjau; simpan menolak bila ada baris yang salah.
  "POST /api/admin/muat/surat": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const b = await bacaBody(req, 2 * 1024 * 1024), nama_berkas = teks(160)(b.nama_berkas);
    if (!nama_berkas || !Array.isArray(b.baris) || !b.baris.length || b.baris.length > MAKS_MUAT) return salah([nama_berkas ? "baris" : "nama_berkas"]);
    const { keluar, masuk, ditolak } = susunMuat(b.baris);
    const ada = await hak.surNomorAda(env, akun, keluar.map((x) => x.nomor));
    for (const x of keluar) if (ada.has(x.nomor)) ditolak.push({ baris: x.i, medan: ["nomor"] });
    const bentrok = keluar.length ? await bentrokDeret(env, akun, keluar.filter((x) => !ada.has(x.nomor))) : [];
    for (const x of bentrok) { ada.add(x.nomor); ditolak.push({ baris: x.i, medan: ["nomor"] }); }
    const sidik = await sha(JSON.stringify(b.baris));
    const sudah = (await hak.surMuatDaftar(env, akun)).some((m) => m.status === "aktif" && m.nama_berkas === nama_berkas && m.jumlah === b.baris.length);
    const ringkas = { jumlah: b.baris.length, keluar: keluar.filter((x) => !ada.has(x.nomor)).length, masuk: masuk.length, ditolak: ditolak.sort((x, y) => x.baris - y.baris).slice(0, 200), mirip_sudah_dimuat: sudah };
    if (b.simpan !== true) return json(ringkas, 200, PRIVAT);
    if (ditolak.length) return tolak(422, "muat_ditolak", "Masih ada baris yang salah. Perbaiki berkas, lalu muat ulang.", ringkas);
    const id = await hak.surMuat(env, akun, { nama_berkas, sha256: sidik }, keluar, masuk);
    return json({ ...ringkas, id }, 201, PRIVAT);
  },
  "POST /api/admin/muat/surat/:id/batal": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    if (!RE_ID.test(p.params.id)) return gagal("tidak_ditemukan");
    return json(await hak.surMuatBatal(env, akun, Number(p.params.id)), 200, PRIVAT);
  },
};
