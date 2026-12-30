// ikuti.js: akun mengikuti proyek/organisasi/provinsi/regulasi/tender (migrasi 0019) + "Ringkasan minggu ini" dari data yang sudah ada.
// D1 hanya lewat hak.js. Surel belum ada: ringkasanMingguan(env, akun) disiapkan agar cron surel kelak memanggil fungsi yang sama.
import * as hak from "./hak.js";
import { namaProvinsi } from "./meti_wilayah.js";
import { bacaGabung } from "./isian_saji.js";
import { bacaPotret, bacaBody, gagal, json, perlu, PRIVAT } from "./util.js";

const NONAKTIF = () => json({ galat: "Fitur belum aktif.", kode: "fitur_belum_aktif" }, 503, PRIVAT);
const HARI = 7 * 86400, BATAS_KIRIM_JAM = 120;
const RE_REF = /^[A-Za-z0-9_.:-]{1,80}$/;
// Kode teknologi (NAMA_TEKNOLOGI) -> nilai `topik` di potret regulasi bila namanya berbeda.
const TOPIK_REGULASI = { bayu: "angin", "panas-bumi": "panas_bumi", "biomassa-sampah": "bioenergi", sampah: "bioenergi" };
const sahJenisRef = (jenis, ref) => hak.JENIS_IKUTI.includes(jenis) && typeof ref === "string" && RE_REF.test(ref) && (jenis !== "provinsi" || /^\d{2}$/.test(ref));

// Data potret statis lewat ASSETS (sama dengan profil.js); gagal baca = daftar kosong, ringkasan tetap jalan dari D1.
// ponytail: berita.json (~200 KB) di-parse per panggilan ringkasan; cache isolate bila CPU menjadi masalah.
async function muatBaris(env, nama) {
  return (await bacaGabung(env, "https://aset.internal", nama))?.baris || [];
}

/** Perubahan 7 hari terakhir pada entitas yang diikuti. Item: { tipe: portal|koreksi|berita|regulasi, jenis, ref, waktu(detik), judul?, url?, kolom?, jenis_ajuan? }. null = fitur belum aktif. */
export async function ringkasanMingguan(env, akun, kini = Date.now()) {
  const d = await hak.ikutiDaftar(env, akun);
  if (!d) return null;
  const sejak = Math.floor(kini / 1000) - HARI, sejakIso = new Date(sejak * 1000).toISOString();
  const ikut = (j) => new Set(d.baris.filter((x) => x.jenis === j).map((x) => x.ref));
  const org = ikut("organisasi"), pro = ikut("proyek"), reg = ikut("regulasi"), prov = new Map([...ikut("provinsi")].map((k) => [namaProvinsi(k), k]).filter(([n]) => n)); // nama -> kode
  const item = [];
  for (const x of (await hak.ikutiPerubahan(env, akun, sejak)) ?? []) {
    if (x.tipe === "portal") item.push({ tipe: "portal", jenis: x.proyek_id && pro.has(x.proyek_id) ? "proyek" : "organisasi", ref: x.proyek_id && pro.has(x.proyek_id) ? x.proyek_id : x.organisasi_id, jenis_ajuan: x.jenis, waktu: x.waktu });
    else if (x.tipe === "konsultasi") item.push({ tipe: "konsultasi", jenis: "regulasi", ref: "kons:" + x.dokumen_id, sub: x.sub, waktu: x.waktu });
    else if (x.tipe === "regstatus") item.push({ tipe: "regulasi_status", jenis: "regulasi", ref: x.ref, dari: x.status_lama, ke: x.status, waktu: x.waktu });
    else item.push({ tipe: "koreksi", jenis: x.entitas, ref: x.entitas_id, kolom: x.kolom, waktu: x.waktu });
  }
  if (org.size || pro.size || prov.size) {
    for (const b of await muatBaris(env, "berita")) {
      if (!(b.terbit >= sejakIso)) continue;
      const o = (b.organisasi_ids || []).find((i) => org.has(i)), p = (b.proyek_ids || []).find((i) => pro.has(i));
      const w = prov.size ? (b.wilayah || []).find((v) => prov.has(v.prov)) : null;
      const cocok = p ? ["proyek", p] : o ? ["organisasi", o] : w ? ["provinsi", prov.get(w.prov)] : null;
      if (cocok) item.push({ tipe: "berita", jenis: cocok[0], ref: cocok[1], judul: b.judul, url: b.url, media: b.media, waktu: Math.floor(Date.parse(b.terbit) / 1000) });
    }
  }
  // Topik: butir bila tanggal "diperbarui" berkas topik jatuh dalam 7 hari (hanya topik yang diikuti dibaca).
  for (const id of ikut("topik")) {
    if (!/^[a-z0-9-]{1,40}$/.test(id)) continue;
    try {
      const t = await bacaPotret(env, "https://aset.internal", "topik/" + id);
      if (t?.diperbarui >= sejakIso.slice(0, 10)) item.push({ tipe: "topik", jenis: "topik", ref: id, judul: t.judul?.id, waktu: Math.floor(Date.parse(t.diperbarui) / 1000) });
    } catch { /* abaikan */ }
  }
  // Teknologi yang diikuti (0053): kode NAMA_TEKNOLOGI; regulasi bertopik teknologi itu, proyek berteknologi itu (macet naik, peristiwa berita).
  const tek = ikut("teknologi"), tekReg = new Map([...tek].map((k) => [TOPIK_REGULASI[k] ?? k, k])), tekPro = new Map([...tek].map((k) => [k === "sampah" ? "biomassa-sampah" : k, k]));
  if (reg.size || pro.size || tek.size) {
    const tgl = sejakIso.slice(0, 10);
    for (const r of await muatBaris(env, "regulasi")) {
      if (!(r.tanggal_ditetapkan >= tgl)) continue;
      const p = (r.proyek_ids || []).find((i) => pro.has(i)), t = tekReg.size ? (r.topik || []).find((x) => tekReg.has(x)) : null;
      if (reg.has(r.id) || p) item.push({ tipe: "regulasi", jenis: reg.has(r.id) ? "regulasi" : "proyek", ref: reg.has(r.id) ? r.id : p, regulasi_id: r.id, judul: r.judul, waktu: Math.floor(Date.parse(r.tanggal_ditetapkan) / 1000) });
      else if (t) item.push({ tipe: "regulasi", jenis: "teknologi", ref: tekReg.get(t), regulasi_id: r.id, judul: r.judul, waktu: Math.floor(Date.parse(r.tanggal_ditetapkan) / 1000) });
    }
  }
  if (tekPro.size) {
    // Peristiwa proyek dari berita (potret kecil); proyek.json (besar) hanya dibaca bila ada peristiwa dalam jendela.
    const tgl = sejakIso.slice(0, 10);
    const pe = (await muatBaris(env, "proyek_peristiwa")).filter((x) => typeof x.tanggal === "string" && x.tanggal >= tgl && !pro.has(x.proyek_id));
    if (pe.length) {
      const tekOf = new Map((await muatBaris(env, "proyek")).map((x) => [x.id, x.teknologi]));
      const sudah = new Set();
      for (const x of pe) {
        const k = tekPro.get(tekOf.get(x.proyek_id));
        if (k && !sudah.has(x.proyek_id + x.peristiwa)) { sudah.add(x.proyek_id + x.peristiwa); item.push({ tipe: "peristiwa", jenis: "teknologi", ref: k, proyek_id: x.proyek_id, judul: x.proyek_nama, peristiwa: x.peristiwa, url: x.sumber_url, waktu: Math.floor(Date.parse(x.tanggal) / 1000) }); }
      }
    }
  }
  // Tender yang diikuti: butir bila peristiwa terakhir putaran lelangnya jatuh dalam 7 hari. Ref lama "tdw_x" sama dengan putaran "lel_tdw_x". Data lelang tidak punya kolom tenggat, jadi tidak ada pengingat "tenggat mendekat".
  const tdr = ikut("tender");
  if (tdr.size) {
    const tgl = sejakIso.slice(0, 10);
    for (const x of (await bacaPotret(env, "https://aset.internal", "lelang"))?.putaran || []) {
      const ref = [x.id, x.id.replace(/^lel_/, "")].find((r) => tdr.has(r));
      if (ref && x.tanggal >= tgl) item.push({ tipe: "tender", jenis: "tender", ref, judul: x.nama, tahap: x.tahap, waktu: Math.floor(Date.parse(x.tanggal) / 1000) });
    }
  }
  // Peringatan proyek macet (fitur 71, G45-507): butir HANYA bagi pengikut proyek. Sumber: potret harian proyek_macet.json (pipa); butir bila `naik` (kelas naik terhadap potret
  // sebelumnya) dan potret dibangun dalam jendela 7 hari. Putusan kurator (D1): abaikan yang masih berlaku dan selesai menyembunyikan; pantau tetap tampil. Satu butir per proyek per ringkasan;
  // batas sekali per 30 hari dijaga `naik` yang hanya menyala pada potret saat kelas naik (tanpa penyimpan status, pola ringkasanMingguan).
  if (pro.size || tekPro.size) {
    const mc = await bacaPotret(env, "https://aset.internal", "proyek_macet");
    if (typeof mc?.dibangun_pada === "string" && mc.dibangun_pada >= sejakIso.slice(0, 10)) {
      const sembunyi = new Set(((await hak.macetTinjauDaftar(env, akun, new Date(kini + 7 * 3600e3).toISOString().slice(0, 10))) ?? []).filter((x) => x.putusan !== "pantau").map((x) => x.proyek_id));
      for (const b of mc.baris ?? []) {
        if (b.naik !== true || sembunyi.has(b.id)) continue;
        if (pro.has(b.id)) item.push({ tipe: "macet", jenis: "proyek", ref: b.id, judul: b.nama, kelas: b.kelas, waktu: Math.floor(Date.parse(mc.dibangun_pada) / 1000) });
        else if (tekPro.has(b.teknologi)) item.push({ tipe: "macet", jenis: "teknologi", ref: tekPro.get(b.teknologi), proyek_id: b.id, judul: b.nama, kelas: b.kelas, waktu: Math.floor(Date.parse(mc.dibangun_pada) / 1000) });
      }
    }
  }
  // Tenggat konsultasi (fitur 84, G45-603): dokumen terbit yang diikuti (ref "kons:<id>"); butir hanya saat sisa hari tepat 14, 7, 3, atau 1, dihitung saat dibaca (ALGORITMA 6).
  if ([...ikut("regulasi")].some((r) => r.startsWith("kons:"))) {
    for (const d of (await hak.konsTenggatIkut(env, akun)) ?? []) {
      const sisa = hak.sisaTenggat(d.tenggat, kini);
      if (hak.TITIK_TENGGAT.includes(sisa)) item.push({ tipe: "tenggat", jenis: "regulasi", ref: "kons:" + d.id, judul: d.judul, tenggat: d.tenggat, sisa, waktu: Math.floor(Date.parse(d.tenggat + "T23:59:00+07:00") / 1000) - sisa * 86400 });
    }
  }
  item.sort((a, b) => b.waktu - a.waktu);
  return { sejak, item: item.slice(0, 80), baru: item.filter((x) => x.waktu > d.lihat).length };
}

export const rute = {
  // Daftar yang diikuti + jumlah pembaruan sejak terakhir dilihat (lonceng; hanya D1: portal dan koreksi yang disetujui).
  "GET /api/ikuti": async (req, env, ctx, p) => {
    const akun = perlu(p);
    const d = await hak.ikutiDaftar(env, akun);
    if (!d) return NONAKTIF();
    const dari = Math.max(d.lihat, Math.floor(Date.now() / 1000) - HARI);
    const baru = ((await hak.ikutiPerubahan(env, akun, dari + 1, 100)) ?? []).length;
    return json({ baris: d.baris, baru }, 200, PRIVAT);
  },

  "POST /api/ikuti": async (req, env, ctx, p) => {
    const akun = perlu(p);
    const b = await bacaBody(req, 512);
    if (!sahJenisRef(b.jenis, b.ref)) return gagal("masukan_salah", 422);
    if ((await hak.catatLaju(env, "koreksi:ik" + akun.id, 3600)) > BATAS_KIRIM_JAM) return gagal("laju_terlampaui");
    const r = await hak.ikutiSet(env, akun, b.jenis, b.ref, true);
    return r ? json({ ok: true }, 201, PRIVAT) : NONAKTIF();
  },

  "DELETE /api/ikuti/:jenis/:ref": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!sahJenisRef(p.params.jenis, p.params.ref)) return gagal("masukan_salah", 422);
    if ((await hak.catatLaju(env, "koreksi:ik" + akun.id, 3600)) > BATAS_KIRIM_JAM) return gagal("laju_terlampaui");
    const r = await hak.ikutiSet(env, akun, p.params.jenis, p.params.ref, false);
    return r ? json({ ok: true }, 200, PRIVAT) : NONAKTIF();
  },

  // Pilihan "kirimi saya surel" untuk satu hal yang diikuti {jenis, ref, aktif}. Bawaan mati. Bukan hal yang diikuti = 404.
  "PUT /api/ikuti/surel": async (req, env, ctx, p) => {
    const akun = perlu(p);
    const b = await bacaBody(req, 512);
    if (!b || Object.keys(b).some((k) => !["jenis", "ref", "aktif"].includes(k)) || !sahJenisRef(b.jenis, b.ref) || typeof b.aktif !== "boolean") return gagal("masukan_salah", 422);
    if ((await hak.catatLaju(env, "koreksi:ik" + akun.id, 3600)) > BATAS_KIRIM_JAM) return gagal("laju_terlampaui");
    const r = await hak.ikutiSurelSet(env, akun, b.jenis, b.ref, b.aktif);
    if (!r) return NONAKTIF();
    return r.ada ? json({ ok: true, aktif: b.aktif }, 200, PRIVAT) : gagal("tidak_ditemukan");
  },

  "GET /api/ikuti/ringkasan": async (req, env, ctx, p) => {
    const akun = perlu(p);
    const r = await ringkasanMingguan(env, akun);
    return r ? json(r, 200, PRIVAT) : NONAKTIF();
  },

  // Menandai ringkasan sudah dilihat (menurunkan lonceng). Bukan GET: menulis.
  "POST /api/ikuti/lihat": async (req, env, ctx, p) => {
    const akun = perlu(p);
    const r = await hak.ikutiLihat(env, akun);
    return r ? json({ ok: true }, 200, PRIVAT) : NONAKTIF();
  },
};

/** Cron harian (sisa audit 83): catat perubahan status regulasi yang diikuti dari potret regulasi. Potret tak terbaca = tidak menulis apa pun. */
export async function catatStatusRegulasi(env) {
  const baris = await muatBaris(env, "regulasi");
  if (!baris.length) return null;
  return hak.regulasiStatusCatat(env, new Map(baris.filter((r) => r?.id).map((r) => [r.id, r.status])));
}
