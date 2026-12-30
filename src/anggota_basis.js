// anggota_basis.js: muat basis anggota dan calon dari Excel (diurai di peramban), sunting baris, calon anggota dan tautan lengkapi data,
// angka resmi, akun massal (SURAT-ANGGOTA-UNIT.md). D1 hanya lewat hak.js. Surel dan telepon orang lain hanya untuk admin dan super.
import * as hak from "./hak.js";
import { gabungAnggota, bentukBasis, periksaAnggota } from "./direktori.js";
import { pengelola } from "./akun_kelola.js";
import { acak, bacaBody, Galat, gagal, ipHash, json, perlu, PRIVAT, RE_EMAIL, sha } from "./util.js";

const ADM = ["admin", "super"];
const RE_ID = /^\d{1,12}$/, RE_TOKEN = /^[0-9a-f]{64}$/, RE_TANGGAL = /^\d{4}-\d{2}-\d{2}$/;
const JENIS = ["individu", "utama", "perusahaan", "organisasi", "koperasi", "baru-registrasi"];
const STATUS = ["aktif", "pasif", "nonaktif", "tidak-ditemukan", "wafat"];
const TANDA = ["ganda", "bukan-orang", "hapus"];
const PERAN_BANYAK = ["anggota", "pengurus"]; // admin, super, kurator, dan wilayah tidak pernah diberikan lewat jalur massal
const MAKS_BARIS = 5000, MAKS_MASSAL = 50, BERLAKU_AKTIVASI = 72 * 3600, BERLAKU_CALON = 14 * 86400;
const SALAH = () => new Galat("masukan_salah", 422);

/* ---------- pembersihan baris (murni) ---------- */
const teks = (v, maks) => (typeof v === "string" || typeof v === "number" ? String(v).replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, maks) || null : null);
const surelBersih = (v) => String(v ?? "").split(/[\s,;/]+/).map((s) => s.toLowerCase()).find((s) => s.length >= 5 && s.length <= 120 && RE_EMAIL.test(s)) ?? null;
const telBersih = (v) => String(v ?? "").split(/[,;/]+/).map((s) => s.trim()).find((s) => /^[0-9+()\-\s.]{5,25}$/.test(s)) ?? null;
const pilihan = (v, daftar) => { const s = teks(v, 40)?.toLowerCase().replace(/\s+/g, "-"); return daftar.includes(s) ? s : null; };
const situsBersih = (v) => { const s = teks(Array.isArray(v) ? v[0] : v, 200); try { return s && new URL(s).protocol === "https:" ? s : null; } catch { return null; } };
const iuranBersih = (o) => Object.fromEntries(Object.entries(o && typeof o === "object" ? o : {}).filter(([t]) => /^20(2\d|30)$/.test(t))
  .map(([t, v]) => [t, v === true || v === 1 || v === "1" ? "1" : "0"]));

// Mengembalikan { data, masalah:[..] } atau null bila tanpa nama.
export function periksaBaris(b) {
  if (!b || typeof b !== "object") return null;
  const nama = teks(b.nama, 200);
  if (!nama) return null;
  const masalah = [];
  const catat = (kunci, asal, hasil) => { if (teks(Array.isArray(asal) ? asal[0] : asal, 500) && !hasil) masalah.push(kunci); return hasil; };
  const th = Number(b.tahun_masuk);
  const data = {
    nama, no_anggota: teks(b.no_anggota, 40), gelar_depan: teks(b.gelar_depan, 60), gelar_belakang: teks(b.gelar_belakang, 80),
    jenis: catat("jenis", b.jenis, pilihan(b.jenis, JENIS)), status: catat("status", b.status, pilihan(b.status, STATUS)),
    instansi: teks(b.instansi, 200), jabatan: teks(b.jabatan, 200),
    surel: catat("surel", b.surel, surelBersih(b.surel)), telepon: catat("telepon", b.telepon, telBersih(b.telepon)), situs: catat("situs", b.situs, situsBersih(b.situs)),
    provinsi: teks(b.provinsi, 100), wilayah: teks(b.wilayah, 100),
    tahun_masuk: Number.isInteger(th) && th >= 1999 && th <= 2100 ? th : null,
    iuran: iuranBersih(b.iuran), kirim: teks(b.kirim, 40), tanda: pilihan(b.tanda, TANDA), ganda_dari: teks(b.ganda_dari, 80), catatan: teks(b.catatan, 500),
  };
  return { data, masalah };
}

/* ---------- pencocokan id (murni). Yang meragukan ditanyakan, tidak ditebak (P-6). ---------- */
const normal = (s) => String(s ?? "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, " ").trim();
const mirip = (a, b) => {
  const x = normal(a), y = normal(b);
  if (!x || !y) return false;
  if (x === y) return true;
  const p = new Set(x.split(" ")), q = new Set(y.split(" "));
  return [...p].filter((k) => q.has(k)).length / Math.max(p.size, q.size) >= 0.6;
};
const kelompok = (baris, fn) => baris.reduce((m, r) => { const k = fn(r); if (k) m.set(k, [...(m.get(k) || []), r]); return m; }, new Map());

// masuk: [{kunci, data}], lama: [{id, nama, jenis, no_anggota, surel, ...}], padan: {kunci: id|"baru"|"lewati"}.
export function cocokkan(masuk, lama, padan = {}) {
  const hasil = new Map(), ragu = new Map(), dipakai = new Set();
  const perId = new Map(lama.map((r) => [r.id, r]));
  const ambil = (m, r) => { hasil.set(m.kunci, r.id); dipakai.add(r.id); };
  const tanya = (m, calon) => ragu.set(m.kunci, calon.slice(0, 5).map((r) => ({ id: r.id, nama: r.nama, instansi: r.instansi ?? null, jenis: r.jenis ?? null, no_anggota: r.no_anggota ?? null })));
  for (const m of masuk) {
    const p = padan[m.kunci];
    if (p === undefined) continue;
    if (p === "baru" || p === "lewati") hasil.set(m.kunci, p);
    else if (perId.has(p) && !dipakai.has(p)) ambil(m, perId.get(p));
    else tanya(m, []);
  }
  const lintas = [
    [(r) => teks(r.no_anggota, 40), (m, r) => mirip(m.data.nama, r.nama)],
    [(r) => surelBersih(r.surel), (m, r) => mirip(m.data.nama, r.nama)],
    [(r) => normal(r.nama), (m, r) => (!m.data.jenis || !r.jenis || m.data.jenis === r.jenis) && (!m.data.no_anggota || !r.no_anggota || m.data.no_anggota === r.no_anggota)],
  ];
  for (const [kunci, cocok] of lintas) {
    const l = kelompok(lama, kunci), k = kelompok(masuk.map((m) => m), (m) => kunci(m.data));
    for (const m of masuk) {
      if (hasil.has(m.kunci) || ragu.has(m.kunci)) continue;
      const calon = l.get(kunci(m.data)) || [];
      if (!calon.length) continue;
      const bebas = calon.filter((r) => !dipakai.has(r.id));
      if (calon.length === 1 && bebas.length === 1 && k.get(kunci(m.data)).length === 1 && cocok(m, calon[0])) ambil(m, calon[0]);
      else tanya(m, bebas.length ? bebas : calon);
    }
  }
  for (const m of masuk) if (!hasil.has(m.kunci) && !ragu.has(m.kunci)) hasil.set(m.kunci, "baru");
  return { hasil, ragu };
}

/* ---------- basis lama: D1 bila terisi, kalau tidak potret R2 + log ---------- */
async function basisLama(env, akun) {
  if (await hak.basisAda(env)) return { d1: true, lama: (await hak.basisSemua(env, akun)).map(bentukBasis) };
  const o = env.BERKAS ? await env.BERKAS.get("potret/pengurus/anggota_meti.json").catch(() => null) : null;
  if (!o) return { d1: false, lama: [] };
  const d = await o.json(), dasar = Array.isArray(d) ? d : d.baris || [], log = (await hak.anggotaLog(env, akun)) ?? [];
  const lama = gabungAnggota(dasar, log), ada = new Set(lama.map((r) => r.id));
  // yang disembunyikan admin tetap ikut sebagai baris bertanda hapus supaya tidak muncul lagi
  for (const r of gabungAnggota(dasar, [])) if (!ada.has(r.id)) lama.push({ ...r, tanda: "hapus", diubah: true });
  return { d1: false, lama };
}
const isi = (o) => Object.fromEntries(Object.entries(o).filter(([k, v]) => (k === "iuran" ? false : v !== null && v !== undefined && v !== "")));
const gabung = (bawah, atas) => ({ ...bawah, ...isi(atas), iuran: { ...bawah.iuran, ...atas.iuran } });
const KOSONG = Object.fromEntries(hak.KOLOM_BASIS.map((k) => [k, k === "iuran" ? {} : null]));

// Murni. Baris siap tulis + ringkasan. kta: Set id yang punya kartu.
export function susunMuatan(masuk, lama, padan, { d1, kta = new Set(), idBaru = () => "am_" + acak(6) }) {
  const { hasil, ragu } = cocokkan(masuk, lama, padan);
  const perId = new Map(lama.map((r) => [r.id, r])), terpakai = new Set();
  const baris = [], r = { berkas: masuk.length, baru: 0, ubah: 0, dijaga: 0, lewati: 0, dipertahankan: 0, tidak_ada_di_berkas: 0, ragu: ragu.size };
  const bersih = (x) => ({ ...KOSONG, ...periksaBaris(x)?.data });
  for (const m of masuk) {
    const id = hasil.get(m.kunci);
    if (id === undefined) continue;
    if (id === "lewati") { r.lewati++; continue; }
    if (id === "baru") { r.baru++; baris.push({ ...m.data, id: idBaru(), dijaga: 0 }); continue; }
    const asal = perId.get(id), a = bersih(asal);
    terpakai.add(id);
    if (asal.diubah || asal.dijaga) {
      r.dijaga++;
      if (!d1) baris.push({ ...gabung(m.data, a), id, dijaga: 1 }); // suntingan admin menang atas berkas
      continue;
    }
    r.ubah++;
    baris.push({ ...gabung(a, m.data), id, dijaga: 0 });
  }
  for (const x of lama) {
    if (terpakai.has(x.id)) continue;
    if (!d1 && (x.diubah || kta.has(x.id)) && periksaBaris(x)) { r.dipertahankan++; baris.push({ ...bersih(x), id: x.id, dijaga: x.diubah ? 1 : 0 }); }
    else r.tidak_ada_di_berkas++;
  }
  return { baris, ringkas: r, ragu: masuk.filter((m) => ragu.has(m.kunci)).map((m) => ({ kunci: m.kunci, nama: m.data.nama, instansi: m.data.instansi, calon: ragu.get(m.kunci) })) };
}

async function badanMuatan(req) {
  const b = await bacaBody(req, 3 * 1024 * 1024);
  if (!Array.isArray(b.baris) || !b.baris.length || b.baris.length > MAKS_BARIS) throw SALAH();
  const nama_berkas = teks(b.nama_berkas, 160);
  if (!nama_berkas || typeof b.sha256 !== "string" || !RE_TOKEN.test(b.sha256)) throw SALAH();
  return { ...b, nama_berkas };
}
const gandaDicurigai = (masuk) => [kelompok(masuk, (m) => m.data.no_anggota), kelompok(masuk, (m) => normal(m.data.nama) + "|" + (m.data.jenis || ""))]
  .flatMap((k) => [...k.values()]).filter((v) => v.length > 1).map((v) => v.map((m) => m.kunci)).slice(0, 200);

async function muatAnggota(req, env, ctx, p) {
  const akun = perlu(p, ADM);
  const b = await badanMuatan(req);
  const padan = b.padan && typeof b.padan === "object" && !Array.isArray(b.padan) ? b.padan : {};
  const masuk = [], ditolak = [], masalah = {};
  b.baris.forEach((x, i) => {
    const kunci = typeof x?.kunci === "string" && x.kunci.length <= 40 ? x.kunci : String(i);
    const v = periksaBaris(x);
    if (!v) return ditolak.push({ kunci, alasan: "tanpa nama" });
    for (const m of v.masalah) masalah[m] = (masalah[m] || 0) + 1;
    masuk.push({ kunci, data: v.data });
  });
  const { d1, lama } = await basisLama(env, akun);
  const s = susunMuatan(masuk, lama, padan, { d1, kta: new Set(await hak.anggotaKtaId(env, akun)) });
  const jawab = { ringkas: s.ringkas, ragu: s.ragu.slice(0, 500), ditolak: ditolak.slice(0, 200), masalah, ganda_dicurigai: gandaDicurigai(masuk) };
  if (b.pratinjau !== false) return json({ pratinjau: true, ...jawab }, 200, PRIVAT);
  if (s.ragu.length) return json({ galat: "Masih ada baris yang perlu dipastikan.", kode: "ragu_belum_dijawab", ...jawab }, 409, PRIVAT);
  if (!s.baris.length) return gagal("konflik", 409, PRIVAT);
  const muatan_id = await hak.muatanAnggota(env, akun, { nama_berkas: b.nama_berkas, sha256: b.sha256 }, s.baris);
  return json({ muatan_id, ...jawab }, 201, PRIVAT);
}

/* ---------- calon anggota ---------- */
export function periksaCalon(x) {
  const nama = teks(x?.nama, 120);
  if (!nama || nama.length < 2) return null;
  return { nama, gelar_depan: teks(x.gelar_depan, 60), gelar_belakang: teks(x.gelar_belakang, 80), jabatan: teks(x.jabatan, 160), unit: teks(x.unit, 120),
    prioritas: ["A", "B", "C", "D"].includes(x.prioritas) ? x.prioritas : null, no_usulan: teks(x.no_usulan, 40), surel: surelBersih(x.surel), telepon: telBersih(x.telepon) };
}
async function muatCalon(req, env, ctx, p) {
  const akun = perlu(p, ADM);
  const b = await badanMuatan(req);
  const ada = new Set((await hak.calonDaftar(env, akun)).map((c) => normal(c.nama)));
  const baris = [], ditolak = [], kembar = [];
  b.baris.forEach((x, i) => {
    const v = periksaCalon(x);
    if (!v) return ditolak.push({ kunci: String(i), alasan: "tanpa nama" });
    const n = normal(v.nama);
    if (ada.has(n)) return kembar.push({ kunci: String(i), nama: v.nama });
    ada.add(n);
    baris.push(v);
  });
  const jawab = { ringkas: { berkas: b.baris.length, baru: baris.length, sudah_ada: kembar.length, ditolak: ditolak.length, tanpa_kontak: baris.filter((r) => !r.surel && !r.telepon).length }, sudah_ada: kembar.slice(0, 500), ditolak: ditolak.slice(0, 200) };
  if (b.pratinjau !== false) return json({ pratinjau: true, ...jawab }, 200, PRIVAT);
  if (!baris.length) return gagal("konflik", 409, PRIVAT);
  const muatan_id = await hak.muatanCalon(env, akun, { nama_berkas: b.nama_berkas, sha256: b.sha256 }, baris);
  return json({ muatan_id, ...jawab }, 201, PRIVAT);
}
const ruteMuatan = (jenis) => ({
  [`GET /api/admin/muat/${jenis}`]: async (req, env, ctx, p) => json({ baris: await hak.muatanDaftar(env, perlu(p, ADM), jenis) }, 200, PRIVAT),
  [`POST /api/admin/muat/${jenis}/:id/batal`]: async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    if (!RE_ID.test(p.params.id)) return gagal("tidak_ditemukan");
    return json(await hak.muatanBatal(env, akun, jenis, Number(p.params.id)), 200, PRIVAT);
  },
});

/* ---------- angka resmi (P-10) ---------- */
export const DEFINISI_ANGKA = "Anggota terdaftar: baris basis keanggotaan selain yang wafat, tanpa baris ganda dan tanpa baris yang bukan orang atau lembaga; pengurus wilayah yang belum bernomor tidak dihitung. Anggota aktif: terdaftar dan iuran tahun berjalan atau tahun sebelumnya tercatat lunas.";
export function hitungAngka(baris, lunas, tahun) {
  const daftar = baris.filter((r) => !r.tanda && r.status !== "wafat" && !(r.wilayah && normal(r.wilayah) !== "pusat" && !r.no_anggota));
  const aktif = daftar.filter((r) => lunas.has(r.id) || r.iuran?.[tahun] === "1" || r.iuran?.[tahun - 1] === "1");
  const jenis = {};
  for (const r of daftar) jenis[r.jenis || "lain"] = (jenis[r.jenis || "lain"] || 0) + 1;
  return { terdaftar: daftar.length, aktif: aktif.length, rinci: { jenis } };
}
const hariIni = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
async function hitung(env, akun) {
  if (!(await hak.basisAda(env))) throw new Galat("konflik", 409);
  const tahun = Number(hariIni().slice(0, 4));
  return { ...hitungAngka((await hak.basisSemua(env, akun)).map(bentukBasis), new Set(await hak.angkaLunas(env, akun, tahun)), tahun), tanggal: hariIni(), definisi: DEFINISI_ANGKA };
}

/* ---------- akun dan undangan ---------- */
async function tautanAktivasi(req) {
  const token = acak(32), sampai = Math.floor(Date.now() / 1000) + BERLAKU_AKTIVASI;
  return { hash: await sha(token), sampai, tautan: `${new URL(req.url).origin}/aktivasi#t=${token}` };
}
const nomorWa = (t) => { let d = String(t || "").replace(/\D/g, ""); if (d.startsWith("0")) d = "62" + d.slice(1); else if (d.startsWith("8")) d = "62" + d; return /^\d{8,15}$/.test(d) ? d : null; };
export function pesanWa(telepon, pesan) {
  const n = nomorWa(telepon);
  return { pesan_wa: pesan, url_wa: n ? `https://wa.me/${n}?text=${encodeURIComponent(pesan)}` : null };
}
const pesanAkun = (nama, tautan, jenis = "anggota ") => `Halo ${nama}, akun ${jenis}METI Anda sudah dibuat. Buat sandi Anda lewat tautan ini dalam 72 jam: ${tautan}`;
async function batasMassal(env, akun, biaya = "am", maks = 10) {
  if ((await hak.catatLaju(env, `koreksi:${biaya}${akun.id}`, 3600)) > maks) throw new Galat("laju_terlampaui");
}

async function akunMassal(req, env, ctx, p) {
  const akun = await pengelola(env, p);
  const b = await bacaBody(req, 8192);
  const ids = Array.isArray(b.ids) ? [...new Set(b.ids)] : [];
  if (!ids.length || ids.length > MAKS_MASSAL || ids.some((x) => typeof x !== "string" || !x || x.length > 80)) throw SALAH();
  await batasMassal(env, akun);
  const sasaran = new Map((await hak.massalSasaran(env, akun, ids)).map((r) => [r.id, r]));
  const ip = await ipHash(env, req).catch(() => null), hasil = [], surelJadi = new Set();
  for (const id of ids) {
    const s = sasaran.get(id), nama = s?.nama.slice(0, 120);
    const lewat = !s ? "tidak_ada" : s.tanda || s.status === "wafat" ? "tidak_layak" : s.akun_id ? "sudah_punya_akun" : !s.surel || !RE_EMAIL.test(s.surel) ? "tanpa_surel" : surelJadi.has(s.surel.toLowerCase()) ? "surel_ganda" : null;
    if (lewat) { hasil.push({ anggota_id: id, nama: nama ?? null, status: lewat }); continue; }
    surelJadi.add(s.surel.toLowerCase());
    if (s.akun_surel) {
      await hak.massalTaut(env, akun, id, s.akun_surel, false);
      hasil.push({ anggota_id: id, nama, status: "ditautkan", akun_id: s.akun_surel });
      continue;
    }
    const t = await tautanAktivasi(req);
    const { id: akunId } = await hak.tulis(env, akun, "akun", "tambah", { surel: s.surel.toLowerCase(), nama, peran: "anggota" }, null, { aktivasi_hash: t.hash, aktivasi_sampai: t.sampai, ipHash: ip });
    await hak.massalTaut(env, akun, id, akunId, true);
    hasil.push({ anggota_id: id, nama, status: "dibuat", akun_id: akunId, tautan: t.tautan, berlaku_sampai: t.sampai, ...pesanWa(s.telepon, pesanAkun(nama, t.tautan)) });
  }
  return json({ hasil }, 201, PRIVAT);
}

// Akun dari tempelan spreadsheet: { peran: "anggota" | "pengurus", butir: [{ nama, surel }] }. Peran hanya dari daftar tetap; peran per baris diabaikan.
async function akunTempel(req, env, ctx, p) {
  const akun = await pengelola(env, p);
  const b = await bacaBody(req, 16384);
  const butir = Array.isArray(b.butir) ? b.butir : [];
  if (!PERAN_BANYAK.includes(b.peran) || !butir.length || butir.length > MAKS_MASSAL) throw SALAH();
  await batasMassal(env, akun);
  const ip = await ipHash(env, req).catch(() => null), hasil = [], surelJadi = new Set();
  for (const x of butir) {
    const nama = teks(x?.nama, 120), surel = String(x?.surel ?? "").trim().toLowerCase();
    const sah = surel.length <= 120 && RE_EMAIL.test(surel);
    const lewat = !nama ? "tanpa_nama" : !sah ? "tanpa_surel" : surelJadi.has(surel) ? "surel_ganda" : null;
    if (lewat) { hasil.push({ nama: nama ?? surel, status: lewat }); continue; }
    surelJadi.add(surel);
    const t = await tautanAktivasi(req);
    let id;
    try { ({ id } = await hak.tulis(env, akun, "akun", "tambah", { surel, nama, peran: b.peran }, null, { aktivasi_hash: t.hash, aktivasi_sampai: t.sampai, ipHash: ip })); }
    catch (e) { if (e?.kode !== "konflik") throw e; hasil.push({ nama, status: "sudah_punya_akun" }); continue; }
    hasil.push({ nama, status: "dibuat", akun_id: id, tautan: t.tautan, berlaku_sampai: t.sampai, pesan_wa: pesanAkun(nama, t.tautan, ""), url_wa: null });
  }
  return json({ hasil }, 201, PRIVAT);
}

// Tautan lama mati, status kembali "belum dikirim".
async function kirimUlang(req, env, ctx, p) {
  const akun = await pengelola(env, p);
  if (!RE_ID.test(p.params.id)) return gagal("tidak_ditemukan");
  const id = Number(p.params.id);
  const s = await hak.massalMenunggu(env, akun, id);
  if (!s) return gagal("tidak_ditemukan");
  await batasMassal(env, akun, "au", 100);
  const t = await tautanAktivasi(req);
  await hak.tulis(env, akun, "akun", "ubah", {}, id, { aktivasi_hash: t.hash, aktivasi_sampai: t.sampai, jejakKe: { ringkas: "kirim ulang undangan akun" }, ipHash: await ipHash(env, req).catch(() => null) });
  await hak.massalTandai(env, akun, id, true);
  return json({ akun_id: id, tautan: t.tautan, berlaku_sampai: t.sampai, ...pesanWa(s.telepon, pesanAkun(s.nama, t.tautan)) }, 200, PRIVAT);
}

/* ---------- sunting basis ---------- */
export function periksaSunting(b) {
  const v = periksaAnggota({ ...b, status: undefined, jenis: undefined, iuran: b?.iuran }, false), { data, kolom } = v;
  if (!b || typeof b !== "object") return v;
  if (data.situs === undefined && b.situs === "") data.situs = "";
  for (const [k, daftar] of [["jenis", JENIS], ["status", STATUS], ["tanda", TANDA]]) {
    if (b[k] === undefined) continue;
    if (b[k] === null || b[k] === "") data[k] = "";
    else if (daftar.includes(b[k])) data[k] = b[k]; else kolom[k] = "Pilihan tidak dikenal.";
  }
  for (const [k, maks] of [["no_anggota", 40], ["gelar_depan", 60], ["gelar_belakang", 80], ["kirim", 40], ["ganda_dari", 80], ["catatan", 500]])
    if (b[k] !== undefined) data[k] = teks(b[k], maks) ?? "";
  if (b.tahun_masuk !== undefined) {
    if (b.tahun_masuk === null || b.tahun_masuk === "") data.tahun_masuk = "";
    else if (Number.isInteger(b.tahun_masuk) && b.tahun_masuk >= 1999 && b.tahun_masuk <= 2100) data.tahun_masuk = b.tahun_masuk; else kolom.tahun_masuk = "Tahun antara 1999 dan 2100.";
  }
  if (data.iuran) data.iuran = iuranBersih(data.iuran);
  return v;
}

export const rute = {
  "POST /api/admin/muat/anggota": muatAnggota,
  "POST /api/admin/muat/calon": muatCalon,
  ...ruteMuatan("anggota"),
  ...ruteMuatan("calon"),

  "GET /api/admin/anggota-basis": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    const baris = (await hak.basisSemua(env, akun)).map(bentukBasis);
    return json({ aktif: baris.length > 0, jumlah: baris.length, baris }, 200, PRIVAT);
  },
  "PATCH /api/admin/anggota-basis/:id": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    const v = periksaSunting(await bacaBody(req, 16384));
    if (Object.keys(v.kolom).length) return json({ galat: "Masukan tidak sah.", kode: "masukan_salah", kolom: v.kolom }, 422, PRIVAT);
    return (await hak.basisSimpan(env, akun, p.params.id, v.data)) ? json({ ok: true }, 200, PRIVAT) : gagal("tidak_ditemukan");
  },

  "GET /api/admin/anggota-calon": async (req, env, ctx, p) => json({ baris: await hak.calonDaftar(env, perlu(p, ADM)) }, 200, PRIVAT),
  "PATCH /api/admin/anggota-calon/:id": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    if (!RE_ID.test(p.params.id)) return gagal("tidak_ditemukan");
    const b = await bacaBody(req, 2048), data = {};
    if (b.surel !== undefined) { data.surel = b.surel ? surelBersih(b.surel) : null; if (b.surel && !data.surel) throw SALAH(); }
    if (b.telepon !== undefined) { data.telepon = b.telepon ? telBersih(b.telepon) : null; if (b.telepon && !data.telepon) throw SALAH(); }
    if (b.status !== undefined) { if (!["menunggu", "dihubungi", "ditolak"].includes(b.status)) throw SALAH(); data.status = b.status; }
    if (b.alasan !== undefined) data.alasan = teks(b.alasan, 300);
    if (!Object.keys(data).length || (data.status === "ditolak" && !data.alasan)) throw SALAH();
    return (await hak.calonUbah(env, akun, Number(p.params.id), data)) ? json({ ok: true }, 200, PRIVAT) : gagal("tidak_ditemukan");
  },
  "POST /api/admin/anggota-calon/:id/tautan": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    if (!RE_ID.test(p.params.id)) return gagal("tidak_ditemukan");
    const token = acak(32), sampai = Math.floor(Date.now() / 1000) + BERLAKU_CALON;
    const c = await hak.calonTaut(env, akun, Number(p.params.id), await sha(token), sampai);
    if (!c) return gagal("konflik"); // sudah terdaftar atau ditolak, atau belum ada surel dan telepon
    const tautan = `${new URL(req.url).origin}/daftar#undangan=${token}`;
    return json({ tautan, berlaku_sampai: sampai, surel: c.surel, ...pesanWa(c.telepon, `Halo ${c.nama}, silakan lengkapi data pendaftaran anggota METI Anda lewat tautan ini dalam 14 hari: ${tautan}`) }, 200, PRIVAT);
  },
  // Publik: isian awal formulir pendaftaran bagi pemegang tautan.
  "POST /api/daftar/undangan": async (req, env) => {
    const b = await bacaBody(req, 512);
    if (typeof b.token !== "string" || !RE_TOKEN.test(b.token)) return gagal("tidak_ditemukan");
    if ((await hak.sistem.catatLaju(env, "koreksi:dundang-" + (await ipHash(env, req)), 3600)) > 30) return gagal("laju_terlampaui");
    const c = await hak.calonBuka(env, await sha(b.token));
    return c ? json(c, 200, PRIVAT) : gagal("tidak_ditemukan");
  },

  "GET /api/anggota-angka": async (req, env, ctx, p) => {
    const r = await hak.angkaTerakhir(env, perlu(p));
    return json({ angka: r ? { ...r, rinci: JSON.parse(r.rinci) } : null }, 200, PRIVAT);
  },
  "GET /api/anggota-angka/hitung": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    return json({ ...(await hitung(env, akun)), riwayat: await hak.angkaRiwayat(env, akun) }, 200, PRIVAT);
  },
  // Angka selalu dihitung server; admin hanya menayangkan (definisi boleh dilengkapi).
  "POST /api/anggota-angka": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    const b = await bacaBody(req, 4096);
    const a = await hitung(env, akun);
    if (b.definisi !== undefined) { a.definisi = teks(b.definisi, 1000); if (!a.definisi || a.definisi.length < 20) throw SALAH(); }
    if (b.tanggal !== undefined) { if (!RE_TANGGAL.test(b.tanggal)) throw SALAH(); a.tanggal = b.tanggal; }
    await hak.angkaTayangkan(env, akun, a);
    return json(a, 201, PRIVAT);
  },

  "GET /api/admin/akun-massal": async (req, env, ctx, p) => json({ baris: await hak.massalDaftar(env, perlu(p, ADM)) }, 200, PRIVAT),
  "POST /api/admin/akun-massal": akunMassal,
  "POST /api/admin/akun-massal/pengurus": akunTempel,
  "POST /api/admin/akun-massal/:id/ulang": kirimUlang,
  "POST /api/admin/akun-massal/:id/dikirim": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    if (!RE_ID.test(p.params.id)) return gagal("tidak_ditemukan");
    return (await hak.massalTandai(env, akun, Number(p.params.id), false)) ? json({ ok: true }, 200, PRIVAT) : gagal("tidak_ditemukan");
  },
  // Publik: halaman /aktivasi memberi tahu bahwa tautannya sudah dibuka. Jawaban selalu sama.
  "POST /api/aktivasi/dibuka": async (req, env) => {
    const b = await bacaBody(req, 512);
    if (typeof b.token === "string" && RE_TOKEN.test(b.token) && (await hak.sistem.catatLaju(env, "koreksi:abuka-" + (await ipHash(env, req)), 3600)) <= 30) await hak.undanganDibuka(env, await sha(b.token));
    return json({ ok: true }, 200, PRIVAT);
  },
};
