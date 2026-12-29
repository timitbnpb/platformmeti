// anggota_layanan.js: tagihan iuran dan teguran, hak suara, manfaat mitra, peran anggota, calon pengurus dan SK (SURAT-ANGGOTA-UNIT.md). D1 hanya lewat hak.js.
import { adaMetadata, tglSah } from "./agenda.js";
import * as hak from "./hak.js";
import { rekeningMeti, tarifTahunan } from "./iuran.js";
import { acak, bacaBiner, bacaBody, Galat, gagal, json, perlu, PRIVAT, tipeBerkas } from "./util.js";

const ADM = ["admin", "super"];
const RE_ID = /^\d{1,12}$/;
const hariIni = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); // WIB
const MAKS_BUKTI = 3 * 1024 * 1024, MAKS_LOGO = 500 * 1024;
export const PERAN_ANGGOTA = ["penyedia-teknologi", "pengembang", "pembeli", "pemberi-dana", "kontraktor", "konsultan", "periset", "pelatih", "pemerintah", "komunitas"];
const LINGKUP = ["pusat", "wilayah", "muda", "institute", "komite"];
const SALAH = () => new Galat("masukan_salah", 422);

const teks = (v, maks, min = 0) => {
  const s = typeof v === "string" ? v.replace(/[\u0000-\u0009\u000b-\u001f\u007f<>]/g, " ").trim() : "";
  if (v != null && typeof v !== "string") throw SALAH();
  if (s.length > maks || (min && s.length < min)) throw SALAH();
  return s || null;
};
const tanggal = (v) => { if (v == null || v === "") return null; if (!tglSah(v)) throw SALAH(); return v; };
const tanggalLampau = (v) => { const s = tanggal(v); if (s > hariIni()) throw SALAH(); return s; }; // teguran dan pembayaran tidak di masa depan
const tahunSah = (v) => { if (!Number.isInteger(v) || v < 2020 || v > 2100) throw SALAH(); return v; };
const idRute = (p, k = "id") => { if (!RE_ID.test(p.params[k])) throw new Galat("tidak_ditemukan"); return Number(p.params[k]); };
const daftarTeks = (v, pola, maks) => { const a = v ?? []; if (!Array.isArray(a) || a.length > maks || a.some((x) => typeof x !== "string" || !pola.test(x))) throw SALAH(); return [...new Set(a)]; };
const ya = (n) => (n ? json({ ok: true }, 200, PRIVAT) : gagal("konflik"));

// Berkas dari badan mentah; tipe dicek dari byte.
async function unggah(req, env, awalan, maks, jenis, tanpaMeta = false) {
  if (!env.BERKAS) throw new Galat("layanan");
  const b = await bacaBiner(req, maks), t = tipeBerkas(b);
  if (!t || !jenis.includes(t[1])) throw SALAH();
  if (tanpaMeta && adaMetadata(b, t[1])) throw SALAH(); // EXIF atau GPS tidak boleh tersimpan
  const kunci = `${awalan}/${acak(16)}.${t[1]}`;
  await env.BERKAS.put(kunci, b, { httpMetadata: { contentType: t[0] } });
  return kunci;
}
async function alirkan(env, kunci, header = {}) {
  const o = kunci && env.BERKAS ? await env.BERKAS.get(kunci) : null;
  if (!o) return gagal("tidak_ditemukan");
  return new Response(o.body, { headers: { "content-type": o.httpMetadata?.contentType || "application/octet-stream", "x-content-type-options": "nosniff", ...header, ...PRIVAT } });
}

/* ---------- tagihan ---------- */
const KATEGORI_JENIS = { individu: "individu", utama: "utama", organisasi: "ngo", "baru-registrasi": "individu" }; // perusahaan dan koperasi harus dipilih admin
const JENIS_KATEGORI = { pelajar: ["individu"], individu: ["individu"], utama: ["utama"], ngo: ["organisasi", "koperasi"], usaha_kecil: ["perusahaan", "koperasi"], usaha_besar: ["perusahaan", "koperasi"] };
/** Kategori tagihan satu anggota. r = { jenis, daftar, lalu }; kategori yang tidak cocok lagi dengan jenis di basis (diubah admin) diabaikan. Tagihan terakhir menang atas jenis pendaftaran
    (bekas pelajar yang sudah dikoreksi admin). cadangan = pilihan admin untuk seluruh jenis itu, bagi yang tanpa data pendaftaran. */
export function kategoriTagihan(r, cadangan = null) {
  if (!r) return null;
  const cocok = (k) => (k && (!r.jenis || r.jenis === "baru-registrasi" || JENIS_KATEGORI[k]?.includes(r.jenis)) ? k : null);
  return (cocok(r.daftar) && cocok(r.lalu)) ?? cocok(r.daftar) ?? cadangan ?? cocok(r.lalu) ?? KATEGORI_JENIS[r.jenis] ?? null;
}
async function buatTagihan(req, env, ctx, p) {
  const akun = perlu(p, ADM);
  const b = await bacaBody(req, 32768);
  const tahun = tahunSah(b.tahun), jatuh = tanggal(b.jatuh_tempo);
  if (!Array.isArray(b.butir) || !b.butir.length || b.butir.length > 200) throw SALAH();
  for (const x of b.butir) {
    if (!x || typeof x.anggota_id !== "string" || x.anggota_id.length > 80) throw SALAH();
    for (const k of [x.kategori, x.kategori_cadangan]) if (k != null && !hak.JENIS_DAFTAR.includes(k)) throw SALAH();
  }
  const tarif = await tarifTahunan(env, req), bahan = await hak.tagihanKategori(env, akun, b.butir.map((x) => x.anggota_id)), butir = [], tanpaTarif = [];
  for (const x of b.butir) {
    const kategori = x.kategori ?? kategoriTagihan(bahan.get(x.anggota_id), x.kategori_cadangan);
    const nominal = x.nominal ?? tarif[kategori];
    if (!kategori || !Number.isInteger(nominal) || nominal <= 0 || nominal > 1e10) { tanpaTarif.push(x.anggota_id); continue; }
    butir.push({ anggota_id: x.anggota_id, kategori, nominal });
  }
  const dibuat = await hak.tagihanBuat(env, akun, tahun, jatuh, butir);
  return json({ dibuat, dilewati: butir.length - dibuat, tanpa_tarif: tanpaTarif }, 201, PRIVAT);
}

/* ---------- manfaat ---------- */
export function periksaManfaat(b, baru) {
  const d = {}, ada = (k) => b[k] !== undefined;
  for (const [k, maks] of [["nama", 160], ["isi", 2000], ["potongan", 80], ["syarat", 1000], ["cara_pakai", 1000]]) if (ada(k)) d[k] = teks(b[k], maks);
  if (baru || ada("judul")) d.judul = teks(b.judul, 160, 3);
  if (ada("situs")) { d.situs = teks(b.situs, 200); if (d.situs && !/^https:\/\/[^\s]+$/.test(d.situs)) throw SALAH(); }
  if (ada("mulai")) d.mulai = tanggal(b.mulai);
  if (ada("selesai")) d.selesai = tanggal(b.selesai);
  for (const [k, daftar] of [["jenis", ["semua", "individu", "utama", "perusahaan", "organisasi", "koperasi"]], ["status", ["draf", "terbit", "arsip"]]])
    if (ada(k)) { if (!daftar.includes(b[k])) throw SALAH(); d[k] = b[k]; }
  if (!Object.keys(d).length) throw SALAH();
  return d;
}

export const rute = {
  "GET /api/iuran-tagihan": async (req, env, ctx, p) => {
    const akun = perlu(p), d = await hak.tagihanSaya(env, akun);
    const rekening = d.tagihan.some((t) => ["terbuka", "menunggu"].includes(t.status)) ? await rekeningMeti(env) : null;
    return json({ ...d, rekening, mode: await hak.modeHakSuara(env) }, 200, PRIVAT);
  },
  "GET /api/iuran-tagihan/admin": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), q = new URL(req.url).searchParams;
    const tahun = q.get("tahun") ? tahunSah(Number(q.get("tahun"))) : null, status = q.get("status") || null;
    if (status && !["terbuka", "menunggu", "lunas", "dibatalkan"].includes(status)) throw SALAH();
    return json(await hak.tagihanDaftar(env, akun, { tahun, status }), 200, PRIVAT);
  },
  "GET /api/iuran-tagihan/hak-suara": async (req, env, ctx, p) => {
    const akun = perlu(p), mode = await hak.modeHakSuara(env);
    return json({ mode, ...(ADM.includes(akun.peran) && { tanpa_hak: (await hak.tanpaHakSuara(env, akun)) ?? [] }) }, 200, PRIVAT);
  },
  // Penegakan hanya super (P-9).
  "PUT /api/iuran-tagihan/hak-suara": async (req, env, ctx, p) => {
    const akun = perlu(p, ["super"]);
    const b = await bacaBody(req, 256);
    if (!["keterangan", "tegakkan"].includes(b.mode)) throw SALAH();
    return json(await hak.aturHakSuara(env, akun, b.mode), 200, PRIVAT);
  },
  "POST /api/iuran-tagihan/buat": buatTagihan,
  "POST /api/iuran-tagihan/teguran": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    const b = await bacaBody(req, 1024);
    const d = { anggota_id: teks(b.anggota_id, 80, 1), tahun: tahunSah(b.tahun), tanggal: tanggalLampau(b.tanggal), cara: teks(b.cara, 80, 3) };
    // AD/ART: teguran sah hanya sesudah 30 Juni tahun berikutnya
    if (!d.tanggal || d.tanggal < `${d.tahun + 1}-07-01`) throw SALAH();
    return json(await hak.teguranCatat(env, akun, d), 201, PRIVAT);
  },
  "PATCH /api/iuran-tagihan/:id": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), id = idRute(p);
    const b = await bacaBody(req, 1024);
    if (!["lunas", "tolak", "batal", "kategori"].includes(b.aksi)) throw SALAH();
    let koreksi = {};
    if (b.aksi === "kategori") {
      koreksi = { kategori: b.kategori, nominal: hak.JENIS_DAFTAR.includes(b.kategori) ? (await tarifTahunan(env, req))[b.kategori] : null };
      if (!koreksi.nominal) throw SALAH();
    }
    const r = await hak.tagihanAksi(env, akun, id, b.aksi, { catatan: teks(b.catatan, 300), dibayar_pada: tanggalLampau(b.dibayar_pada), ...koreksi });
    return r.ubah ? json({ ok: true, ...(b.aksi === "lunas" && { kta_sampai: r.kta_sampai }) }, 200, PRIVAT) : gagal("konflik");
  },
  "PUT /api/iuran-tagihan/:id/bukti": async (req, env, ctx, p) => {
    const akun = perlu(p), id = idRute(p);
    const t = await hak.tagihanSatu(env, akun, id);
    if (!t) return gagal("tidak_ditemukan");
    if (!["terbuka", "menunggu"].includes(t.status)) return gagal("konflik");
    if ((await hak.catatLaju(env, "koreksi:tg" + akun.id, 3600)) > 10) return gagal("laju_terlampaui");
    const kunci = await unggah(req, env, "tagihan/bukti", MAKS_BUKTI, ["jpg", "png", "webp", "pdf"]);
    if (!(await hak.tagihanBukti(env, akun, id, kunci))) { await env.BERKAS.delete(kunci).catch(() => {}); return gagal("konflik"); }
    if (t.bukti_kunci) await env.BERKAS.delete(t.bukti_kunci).catch(() => {});
    return json({ ok: true }, 200, PRIVAT);
  },
  "GET /api/iuran-tagihan/:id/bukti": async (req, env, ctx, p) => {
    const t = await hak.tagihanSatu(env, perlu(p), idRute(p));
    return alirkan(env, t?.bukti_kunci, { "content-disposition": "attachment" });
  },

  /* ---------- manfaat dan mitra ---------- */
  "GET /api/manfaat": async (req, env, ctx, p) => {
    const akun = perlu(p), semua = new URL(req.url).searchParams.get("semua") === "1";
    return json({ baris: await hak.manfaatDaftar(env, akun, semua) }, 200, PRIVAT);
  },
  "POST /api/manfaat": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    return json({ id: await hak.manfaatSimpan(env, akun, null, periksaManfaat(await bacaBody(req, 16384), true)) }, 201, PRIVAT);
  },
  "PATCH /api/manfaat/:id": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), id = idRute(p);
    return (await hak.manfaatSimpan(env, akun, id, periksaManfaat(await bacaBody(req, 16384), false))) ? json({ ok: true }, 200, PRIVAT) : gagal("tidak_ditemukan");
  },
  "PUT /api/manfaat/:id/logo": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), id = idRute(p);
    const kunci = await unggah(req, env, "manfaat/logo", MAKS_LOGO, ["jpg", "png", "webp"], true);
    if (!(await hak.manfaatLogo(env, akun, id, kunci))) { await env.BERKAS.delete(kunci).catch(() => {}); return gagal("tidak_ditemukan"); }
    return json({ ok: true }, 200, PRIVAT);
  },
  "GET /api/manfaat/:id/logo": async (req, env, ctx, p) => alirkan(env, await hak.manfaatLogoKunci(env, perlu(p), idRute(p))),

  /* ---------- peran dan keahlian ---------- */
  "GET /api/anggota-peran": async (req, env, ctx, p) => {
    const akun = perlu(p), q = new URL(req.url).searchParams;
    const baris = await hak.peranDaftar(env, akun, { peran: q.get("peran") || null, teknologi: q.get("teknologi") || null, prov: q.get("prov") || null });
    return json({ baris: baris.map((r) => ({ ...r, teknologi: JSON.parse(r.teknologi), wilayah: JSON.parse(r.wilayah) })) }, 200, PRIVAT);
  },
  "GET /api/anggota-peran/saya": async (req, env, ctx, p) => {
    const baris = await hak.peranSaya(env, perlu(p));
    return json({ baris: baris.map((r) => ({ ...r, teknologi: JSON.parse(r.teknologi), wilayah: JSON.parse(r.wilayah), tampil: !!r.tampil })) }, 200, PRIVAT);
  },
  // Ganti seluruh daftar peran milik sendiri.
  "PUT /api/anggota-peran/saya": async (req, env, ctx, p) => {
    const akun = perlu(p);
    const b = await bacaBody(req, 16384);
    if (!Array.isArray(b.baris) || b.baris.length > PERAN_ANGGOTA.length) throw SALAH();
    const baris = b.baris.map((x) => {
      if (!x || !PERAN_ANGGOTA.includes(x.peran)) throw SALAH();
      return { peran: x.peran, uraian: teks(x.uraian, 500), teknologi: daftarTeks(x.teknologi, /^[a-z-]{2,30}$/, 10), wilayah: daftarTeks(x.wilayah, /^\d{2}$/, 38), mencari: teks(x.mencari, 300), tampil: x.tampil === true };
    });
    if (new Set(baris.map((x) => x.peran)).size !== baris.length) throw SALAH();
    await hak.peranSimpan(env, akun, baris);
    return json({ ok: true }, 200, PRIVAT);
  },

  /* ---------- calon pengurus dan SK ---------- */
  "GET /api/calon-pengurus/saya": async (req, env, ctx, p) => json(await hak.cpSaya(env, perlu(p)), 200, PRIVAT),
  "GET /api/calon-pengurus": async (req, env, ctx, p) => json({ baris: await hak.cpDaftar(env, perlu(p, ADM)) }, 200, PRIVAT),
  "POST /api/calon-pengurus": async (req, env, ctx, p) => {
    const akun = perlu(p);
    const b = await bacaBody(req, 4096);
    if (!LINGKUP.includes(b.lingkup)) throw SALAH();
    const kode_prov = b.kode_prov || null;
    if (kode_prov !== null && !/^\d{2}$/.test(kode_prov)) throw SALAH();
    const d = { lingkup: b.lingkup, unit: teks(b.unit, 80), kode_prov, jabatan: teks(b.jabatan, 120, 2), alasan: teks(b.alasan, 1000, 10), komitmen: teks(b.komitmen, 500) };
    if ((await hak.catatLaju(env, "koreksi:cp" + akun.id, 3600)) > 10) return gagal("laju_terlampaui");
    return json({ id: await hak.cpAjukan(env, akun, d) }, 201, PRIVAT);
  },
  "POST /api/calon-pengurus/:id/tarik": async (req, env, ctx, p) => ya(await hak.cpTarik(env, perlu(p), idRute(p))),
  "PATCH /api/calon-pengurus/:id": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), id = idRute(p);
    const b = await bacaBody(req, 2048);
    if (!["ditinjau", "diterima", "ditolak", "masuk_sk"].includes(b.status)) throw SALAH();
    if (b.status === "masuk_sk" && !Number.isInteger(b.sk_id)) throw SALAH();
    return ya(await hak.cpPutus(env, akun, id, b.status, teks(b.catatan, 500), b.sk_id));
  },
  "GET /api/calon-pengurus/sk/:sk": async (req, env, ctx, p) => json({ baris: await hak.skOrang(env, perlu(p, ADM), idRute(p, "sk")) }, 200, PRIVAT),
  "POST /api/calon-pengurus/sk/:sk": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), sk = idRute(p, "sk");
    const b = await bacaBody(req, 65536);
    if (!Array.isArray(b.orang) || !b.orang.length || b.orang.length > 300) throw SALAH();
    const orang = b.orang.map((o) => {
      if (!o || (o.akun_id != null && !Number.isInteger(o.akun_id))) throw SALAH();
      return { nama: teks(o.nama, 160, 2), akun_id: o.akun_id ?? null, jabatan: teks(o.jabatan, 120, 2), unit: teks(o.unit, 80), mulai: tanggal(o.mulai), selesai: tanggal(o.selesai) };
    });
    return json({ ditambah: await hak.skTambah(env, akun, sk, orang) }, 201, PRIVAT);
  },
  // Komitmen tertulis: hanya orang yang namanya tertaut ke akunnya.
  "POST /api/calon-pengurus/komitmen/:id": async (req, env, ctx, p) => ya(await hak.skKomitmen(env, perlu(p), idRute(p))),
};
