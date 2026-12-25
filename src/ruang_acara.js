// ruang_acara.js: ruang acara (0084, RUANG-ACARA-WILAYAH.md R-1..R-6). Sponsor dan booth di acara_sponsor.js, pengingat dan kalender di pengingat.js. D1 hanya lewat hak.js.
import * as hak from "./hak.js";
import { adaMetadata, disposisi, tglSah } from "./agenda.js";
import { CT_SETORAN, tipeSetoran } from "./setoran.js";
import { TEMPLAT, TEMPLAT_KODE, BAGIAN } from "../public/inti/acara_templat.js";
import { UNIT_KODE } from "../public/inti/unit.js";
import { acak, bacaBiner, bacaBody, gagal, json, perlu, PRIVAT, sha } from "./util.js";
import { ADM, angka, bacaMuatan, balasMuatan, lajuLewat, periksa, periksaBaris, pilih, RE_ID, salahMedan, tanggal, tautan, teks } from "./unit.js";

const MAKS_DOKUMEN = 20 * 1024 * 1024;
export const RE_KODE = /^[a-z0-9-]{2,60}$/;
const objek = (v) => v && typeof v === "object" && !Array.isArray(v);
export const waktu = (v) => (v == null || v === "" ? null : typeof v === "string" && /^\d{4}-\d\d-\d\d(T([01]\d|2[0-3]):[0-5]\d)?$/.test(v) && tglSah(v.slice(0, 10)) ? v : undefined);
const id = angka(1, 999999999999);
const surel = (v) => (typeof v === "string" && v.length <= 160 && v.includes("@") ? v.trim() : v == null ? null : undefined);
const saklar = (v) => (v === true || v === 1 ? 1 : v === false || v === 0 ? 0 : undefined);
const PILIHAN = { nama: teks(1, 160), mulai: waktu, tempat: teks(1, 200), peserta: teks(1, 200), biaya: teks(1, 200), syarat: teks(1, 1000, true), risiko: teks(1, 1000, true) };
const pilihan = (v) => {
  if (!Array.isArray(v) || v.length > 4) return undefined;
  const d = v.map((x) => (objek(x) ? periksa(PILIHAN, x, { wajib: ["nama"] }) : { medan: ["x"] }));
  return d.some((x) => x.medan.length) ? undefined : d.map((x) => x.d);
};
const kuota = (v) => (objek(v) && Object.entries(v).every(([k, n]) => /^\d{2}$/.test(k) && Number.isInteger(n) && n >= 0 && n <= 10000) ? v : undefined);
const bagian = (v) => (Array.isArray(v) && v.every((x) => BAGIAN.includes(x)) ? [...new Set(v)] : undefined);

const RUANG = {
  nama: teks(3, 160), templat: pilih(TEMPLAT_KODE), induk_id: id, tema: teks(1, 200), ringkas: teks(1, 2000, true), mulai: waktu, selesai: waktu,
  zona: pilih(["WIB", "WITA", "WIT"]), tempat: teks(1, 200), ruang_rapat: teks(2, 80), pilihan, tautan_daring: tautan, batas_jawab: tanggal, kuorum: angka(1, 100000), kuota_wilayah: kuota,
  pasca_ringkasan: teks(1, 4000, true), pasca_tindak: teks(1, 4000, true), status: pilih(["rancangan", "dikonfirmasi", "berlangsung", "selesai", "batal"]),
  akses: pilih(["panitia", "pengurus", "anggota", "semua"]), bagian,
};
const TAK_KOSONG = ["nama", "templat", "zona", "pilihan", "kuota_wilayah", "status", "akses", "bagian"];

/* medan tiap bagian: [spek, wajib saat tambah, tak boleh dikosongkan] */
export const ANAK = {
  tim: [{ akun_id: id, surel, nama: teks(1, 160), tugas: teks(1, 200), hak: pilih(["kelola", "keuangan", "lihat"]) }, ["hak"], ["akun_id", "hak"]],
  sesi: [{ mulai: waktu, selesai: waktu, judul: teks(2, 200), jenis: teks(1, 40), tempat: teks(1, 200), moderator: teks(1, 160), urut: angka(0, 9999) }, ["judul"], ["judul", "urut"]],
  pembicara: [{ sesi_id: id, nama: teks(2, 160), peran: teks(1, 80), instansi: teks(1, 160), status: pilih(["diusulkan", "diundang", "pasti", "hadir", "batal"]) }, ["nama"], ["nama", "status"]],
  undangan: [{ kelompok: teks(1, 60), akun_id: id, surel, nama: teks(1, 160), instansi: teks(1, 160), kode_prov: (v) => (v == null || v === "" ? null : /^\d{2}$/.test(v) ? v : undefined),
    jawaban: pilih(["belum", "hadir", "tidak", "wakil"]), wakil: teks(1, 160), kursi_id: id, ditahan: saklar, syarat: teks(1, 300), syarat_bukti: teks(1, 300) }, ["kelompok"], ["kelompok", "jawaban", "ditahan"]],
  tugas: [{ judul: teks(2, 200), pj: teks(1, 160), hari_sebelum: angka(-365, 730), tenggat: tanggal, status: pilih(["belum", "dikerjakan", "selesai", "batal"]) }, ["judul"], ["judul", "status"]],
  mou: [{ pihak: teks(2, 300), perihal: teks(1, 300), status: pilih(["belum_dipastikan", "draf", "ditandatangani", "batal"]), tanggal_ttd: tanggal, bukti: teks(1, 600), tindak_30: teks(1, 1000, true), tindak_90: teks(1, 1000, true) }, ["pihak"], ["pihak", "status"]],
  // butir 69 dan 76 (E-69)
  kriteria: [{ nama: teks(2, 160), bobot: angka(1, 100), urut: angka(0, 9999) }, ["nama", "bobot"], ["nama", "bobot", "urut"]],
  calon: [{ nama: teks(2, 160), keterangan: teks(1, 300) }, ["nama"], ["nama"]],
  penilai: [{ akun_id: id, surel }, [], ["akun_id"]],
  temu: [{ proyek: teks(2, 200), surel_proyek: surel, pemodal: teks(2, 200), surel_pemodal: surel, jadwal: waktu, tempat: teks(1, 200), hasil: teks(1, 1000, true) }, ["proyek", "surel_proyek", "pemodal", "surel_pemodal"], ["proyek", "pemodal"]],
  rekomendasi: [{ sesi_id: id, isi: teks(5, 4000, true), status: pilih(["usulan", "disahkan", "ditolak"]), urut: angka(0, 9999) }, ["isi"], ["isi", "status", "urut"]],
};

const nomor = (s) => (RE_ID.test(s) ? Number(s) : null);
const tidakAda = () => gagal("tidak_ditemukan");
const balas = (r, status = 200) => (r ? json(r, status, PRIVAT) : tidakAda());
// penolakan aturan ruang acara (trigger dan pemeriksaan di src/hak/ruang_acara.js) dijawab 409 dengan kodenya sendiri
const TOLAK = {
  ruang_bentrok: "Ruang rapat itu sudah dipakai acara lain pada waktu yang sama.",
  syarat_belum: "Undangan bersyarat baru bisa dilepas sesudah bukti syaratnya diisi.",
  undangan_ditahan: "Undangan yang ditahan belum bisa diberi jawaban atau kursi.",
  kriteria_terkunci: "Kriteria dan bobot sudah terkunci karena nilai pertama sudah masuk.",
  nilai_tidak_sah: "Nilai belum bisa masuk: bobot kriteria harus berjumlah 100 dan penilai tidak sedang mundur dari calon itu.",
  mundur_tidak_sah: "Tidak bisa mundur dari calon yang sudah dinilai.",
};
const jaga = async (fn) => { try { return await fn(); } catch (e) { if (!Object.hasOwn(TOLAK, e?.kode)) throw e; return json({ galat: TOLAK[e.kode], kode: e.kode }, 409, PRIVAT); } };

/** Gerbang tulis bersama: laju. Peran dan hak ruang diperiksa hak.js. */
export async function tulisAnak(req, env, akun, kode, nama, rowId, [spek, wajib, takKosong]) {
  if (!RE_KODE.test(kode)) return tidakAda();
  if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
  const { d, medan } = periksa(spek, await bacaBody(req, 16384), { wajib: rowId == null ? wajib : [], takKosong });
  if (["tim", "penilai"].includes(nama) && rowId == null && !d.akun_id && !d.surel) medan.push("akun_id");
  if (medan.length || !Object.keys(d).length) return salahMedan(medan);
  if (d.akun_id === null) delete d.akun_id;
  return jaga(async () => balas(await hak.ruangAnakSimpan(env, akun, kode, nama, rowId, d), rowId == null ? 201 : 200));
}
export async function hapusAnak(env, akun, kode, nama, rowId) {
  if (!RE_KODE.test(kode) || !rowId) return tidakAda();
  if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
  return jaga(async () => balas(await hak.ruangAnakHapus(env, akun, kode, nama, rowId)));
}
const anakSah = (p) => Object.hasOwn(ANAK, p.params.bagian);
const badanTeks = async (req, spek, wajib, maks = 96000) => periksa(spek, await bacaBody(req, maks), { wajib, takKosong: wajib });
const ISI_RISALAH = { isi: teks(10, 40000, true) };

export const rute = {
  "GET /api/acara-ruang": async (req, env, ctx, p) => json({ baris: await hak.ruangDaftar(env, perlu(p)), admin: ADM.includes(p.akun.peran) }, 200, PRIVAT),
  "POST /api/acara-ruang": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const { d, medan } = periksa({ kode: (v) => (typeof v === "string" && RE_KODE.test(v) ? v : undefined), ...RUANG }, await bacaBody(req, 32768), { wajib: ["kode", "nama", "templat"], takKosong: TAK_KOSONG });
    if (medan.length) return salahMedan(medan);
    const t = TEMPLAT[d.templat];
    d.bagian ??= t.bagian;
    return jaga(async () => balas(await hak.ruangBuat(env, akun, d, t.tugas), 201));
  },
  "GET /api/acara-ruang/:kode": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!RE_KODE.test(p.params.kode)) return tidakAda();
    const r = await hak.ruangIsi(env, akun, p.params.kode, await hak.unitPimpin(env, akun));
    if (!r) return tidakAda();
    // hitung mundur hanya sesudah tanggal dikonfirmasi (R-4)
    const x = r.ruang, geser = { WIB: "+07:00", WITA: "+08:00", WIT: "+09:00" }[x.zona];
    x.hitung_mundur = ["dikonfirmasi", "berlangsung"].includes(x.status) && x.mulai ? `${x.mulai.slice(0, 10)}T${x.mulai.slice(11) || "09:00"}:00${geser}` : null;
    r.pimpin = [...await hak.unitPimpin(env, akun)];
    r.dokumen = r.dokumen.map((d) => ({ ...d, unduh: `/api/acara-ruang-dokumen/${d.id}` }));
    return json(r, 200, PRIVAT);
  },
  "PUT /api/acara-ruang/:kode": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!RE_KODE.test(p.params.kode)) return tidakAda();
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const { d, medan } = periksa(RUANG, await bacaBody(req, 32768), { takKosong: TAK_KOSONG });
    delete d.templat;
    if (medan.length || !Object.keys(d).length) return salahMedan(medan);
    return jaga(async () => balas(await hak.ruangUbah(env, akun, p.params.kode, d)));
  },

  "POST /api/acara-ruang/:kode/isi/:bagian": (req, env, ctx, p) => { const akun = perlu(p); return anakSah(p) ? tulisAnak(req, env, akun, p.params.kode, p.params.bagian, null, ANAK[p.params.bagian]) : tidakAda(); },
  "PUT /api/acara-ruang/:kode/isi/:bagian/:id": (req, env, ctx, p) => { const akun = perlu(p), i = nomor(p.params.id); return anakSah(p) && i ? tulisAnak(req, env, akun, p.params.kode, p.params.bagian, i, ANAK[p.params.bagian]) : tidakAda(); },
  "DELETE /api/acara-ruang/:kode/isi/:bagian/:id": (req, env, ctx, p) => { const akun = perlu(p); return anakSah(p) ? hapusAnak(env, akun, p.params.kode, p.params.bagian, nomor(p.params.id)) : tidakAda(); },

  // { jawaban: hadir|tidak|wakil, wakil? } atas undangan milik sendiri
  "POST /api/acara-ruang/:kode/jawab": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!RE_KODE.test(p.params.kode)) return tidakAda();
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const { d, medan } = periksa({ jawaban: pilih(["hadir", "tidak", "wakil"]), wakil: teks(2, 160) }, await bacaBody(req, 1024), { wajib: ["jawaban"] });
    if (d.jawaban === "wakil" && !d.wakil) medan.push("wakil");
    if (medan.length) return salahMedan(medan);
    return balas(await hak.ruangJawab(env, akun, p.params.kode, d.jawaban, d.jawaban === "wakil" ? d.wakil : null));
  },
  "POST /api/acara-ruang/:kode/kursi": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!RE_KODE.test(p.params.kode)) return tidakAda();
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const { d, medan } = periksa({ blok: teks(1, 20), dari: angka(1, 9999), sampai: angka(1, 9999) }, await bacaBody(req, 512), { wajib: ["blok", "dari", "sampai"], takKosong: ["blok", "dari", "sampai"] });
    if (!medan.length && (d.sampai < d.dari || d.sampai - d.dari >= 1000)) medan.push("sampai");
    if (medan.length) return salahMedan(medan);
    return balas(await hak.ruangKursiBuat(env, akun, p.params.kode, d.blok, d.dari, d.sampai), 201);
  },
  // butir 60: { kelompok, bukti } melepas semua undangan kelompok itu yang ditahan
  "POST /api/acara-ruang/:kode/lepas": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!RE_KODE.test(p.params.kode)) return tidakAda();
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const { d, medan } = periksa({ kelompok: teks(1, 60), bukti: teks(3, 300) }, await bacaBody(req, 1024), { wajib: ["kelompok", "bukti"], takKosong: ["kelompok", "bukti"] });
    return medan.length ? salahMedan(medan) : balas(await hak.ruangUndanganLepas(env, akun, p.params.kode, d.kelompok, d.bukti));
  },
  // butir 12 dan 50: ?dari=&sampai= jam, zona, dan ruang rapat tiap ruang berjadwal pasti yang terlihat akun ini
  "GET /api/acara-ruang-jadwal": async (req, env, ctx, p) => {
    const akun = perlu(p), q = new URL(req.url).searchParams, dari = q.get("dari") ?? "", sampai = q.get("sampai") ?? "";
    const medan = [!tglSah(dari) && "dari", (!tglSah(sampai) || sampai < dari) && "sampai"].filter(Boolean);
    return medan.length ? salahMedan(medan) : json({ baris: await hak.ruangJadwal(env, akun, dari, sampai) }, 200, PRIVAT);
  },

  /* penilaian (butir 69, E-69): 404 bagi yang bukan admin acara atau penilai */
  "GET /api/acara-ruang/:kode/penilaian": async (req, env, ctx, p) => {
    const akun = perlu(p);
    return RE_KODE.test(p.params.kode) ? balas(await hak.ruangPenilaian(env, akun, p.params.kode)) : tidakAda();
  },
  // { skor: { "<id kriteria>": 0..100, ... } } semua kriteria sekaligus, sekali saja per calon
  "PUT /api/acara-ruang/:kode/nilai/:calon": async (req, env, ctx, p) => {
    const akun = perlu(p), c = nomor(p.params.calon);
    if (!RE_KODE.test(p.params.kode) || !c) return tidakAda();
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const { skor } = await bacaBody(req, 8192), e = objek(skor) ? Object.entries(skor) : [];
    if (!e.length || e.length > 100 || e.some(([k, v]) => !RE_ID.test(k) || !Number.isInteger(v) || v < 0 || v > 100)) return salahMedan(["skor"]);
    return jaga(async () => balas(await hak.ruangNilaiKirim(env, akun, p.params.kode, c, skor), 201));
  },
  "POST /api/acara-ruang/:kode/nilai/:calon/mundur": async (req, env, ctx, p) => {
    const akun = perlu(p), c = nomor(p.params.calon);
    if (!RE_KODE.test(p.params.kode) || !c) return tidakAda();
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const { d, medan } = periksa({ alasan: teks(3, 300) }, await bacaBody(req, 1024), { wajib: ["alasan"], takKosong: ["alasan"] });
    return medan.length ? salahMedan(medan) : jaga(async () => balas(await hak.ruangNilaiMundur(env, akun, p.params.kode, c, d.alasan), 201));
  },

  /* temu proyek dan pemodal (butir 76, E-69): 404 bagi yang bukan admin acara atau pihak baris itu */
  "GET /api/acara-ruang/:kode/temu": async (req, env, ctx, p) => {
    const akun = perlu(p);
    return RE_KODE.test(p.params.kode) ? balas(await hak.ruangTemu(env, akun, p.params.kode)) : tidakAda();
  },
  "POST /api/acara-ruang/:kode/temu/:id/jawab": async (req, env, ctx, p) => {
    const akun = perlu(p), i = nomor(p.params.id);
    if (!RE_KODE.test(p.params.kode) || !i) return tidakAda();
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const { d, medan } = periksa({ jawaban: pilih(["setuju", "tolak"]), catatan: teks(1, 300) }, await bacaBody(req, 1024), { wajib: ["jawaban"], takKosong: ["jawaban"] });
    return medan.length ? salahMedan(medan) : balas(await hak.ruangTemuJawab(env, akun, p.params.kode, i, d.jawaban, d.catatan ?? null));
  },

  // { status: belum|disetor|perbaikan|siap, catatan? }: pimpinan unit hanya "disetor"; panitia pengelola selebihnya
  "PUT /api/acara-ruang/:kode/setoran/:unit": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!RE_KODE.test(p.params.kode) || !UNIT_KODE.includes(p.params.unit)) return tidakAda();
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const { d, medan } = periksa({ status: pilih(["belum", "disetor", "perbaikan", "siap"]), catatan: teks(1, 1000, true) }, await bacaBody(req, 4096), { wajib: ["status"] });
    if (d.status === "perbaikan" && !d.catatan) medan.push("catatan");
    if (medan.length) return salahMedan(medan);
    return balas(await hak.ruangSetoranSimpan(env, akun, await hak.unitPimpin(env, akun), p.params.kode, p.params.unit, d.status, d.catatan ?? null));
  },

  // Badan mentah; ?jenis=bahan|materi|laporan|foto&judul=&akses=panitia|peserta|semua&nama=berkas.pdf
  "POST /api/acara-ruang/:kode/dokumen": async (req, env, ctx, p) => {
    const akun = perlu(p), kode = p.params.kode;
    if (!RE_KODE.test(kode)) return tidakAda();
    if (!env.BERKAS) return gagal("layanan");
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    if (!(await hak.ruangDokumenBoleh(env, akun, kode))) return tidakAda();
    const { d, medan } = periksa({ jenis: pilih(["bahan", "materi", "laporan", "foto"]), judul: teks(2, 160), akses: pilih(["panitia", "peserta", "semua"]), nama: teks(1, 160) },
      Object.fromEntries(new URL(req.url).searchParams), { wajib: ["jenis", "judul", "akses", "nama"], takKosong: ["jenis", "judul", "akses", "nama"] });
    if (medan.length) return salahMedan(medan);
    const badan = await bacaBiner(req, MAKS_DOKUMEN);
    const tipe = tipeSetoran(badan, d.nama);
    if (!tipe || tipe === "csv") return gagal("masukan_salah", 415);
    if (["jpg", "png", "webp"].includes(tipe) && adaMetadata(badan, tipe)) return gagal("masukan_salah");
    const kunci = `ruang/${acak(16)}.${tipe}`;
    await env.BERKAS.put(kunci, badan, { httpMetadata: { contentType: CT_SETORAN[tipe] } });
    let r;
    try { r = await hak.ruangDokumenBaru(env, akun, kode, { ...d, kunci, tipe, ukuran: badan.length }); }
    catch (e) { await env.BERKAS.delete(kunci).catch(() => {}); throw e; }
    if (!r) { await env.BERKAS.delete(kunci).catch(() => {}); return tidakAda(); }
    return balas(r, 201);
  },
  "GET /api/acara-ruang-dokumen/:id": async (req, env, ctx, p) => {
    const akun = perlu(p), i = nomor(p.params.id);
    const d = i && env.BERKAS && (await hak.ruangDokumenBerkas(env, akun, i)), o = d && (await env.BERKAS.get(d.kunci));
    if (!o) return tidakAda();
    return new Response(o.body, { headers: { ...PRIVAT, "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; sandbox", "content-type": CT_SETORAN[d.tipe], "content-disposition": disposisi(d.nama) } });
  },
  "DELETE /api/acara-ruang-dokumen/:id": async (req, env, ctx, p) => {
    const akun = perlu(p), i = nomor(p.params.id);
    if (!i) return tidakAda();
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const r = await hak.ruangDokumenHapus(env, akun, i);
    if (r && env.BERKAS) await env.BERKAS.delete(r.kunci).catch(() => {});
    return balas(r && { ok: true });
  },

  /* risalah (R-6) */
  "POST /api/acara-ruang/:kode/risalah": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!RE_KODE.test(p.params.kode)) return tidakAda();
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const { d, medan } = await badanTeks(req, ISI_RISALAH, ["isi"]);
    return medan.length ? salahMedan(medan) : balas(await hak.risalahBuat(env, akun, p.params.kode, d.isi), 201);
  },
  "PUT /api/acara-risalah/:id": async (req, env, ctx, p) => {
    const akun = perlu(p), i = nomor(p.params.id);
    if (!i) return tidakAda();
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const { d, medan } = await badanTeks(req, ISI_RISALAH, ["isi"]);
    return medan.length ? salahMedan(medan) : balas(await hak.risalahUbah(env, akun, i, d.isi));
  },
  // { penanda: [akun_id, ...] }: teks dibekukan bersama sidiknya
  "POST /api/acara-risalah/:id/ajukan": async (req, env, ctx, p) => {
    const akun = perlu(p), i = nomor(p.params.id);
    if (!i) return tidakAda();
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const b = await bacaBody(req, 8192), s = Array.isArray(b.penanda) ? [...new Set(b.penanda)] : [];
    if (!s.length || s.length > 100 || s.some((x) => !Number.isInteger(x) || x < 1)) return salahMedan(["penanda"]);
    return balas(await hak.risalahAjukan(env, akun, i, s, sha));
  },
  // { putusan: setuju|keberatan, alasan?, sidik }: hanya akun yang ditunjuk
  "POST /api/acara-risalah/:id/putusan": async (req, env, ctx, p) => {
    const akun = perlu(p), i = nomor(p.params.id);
    if (!i) return tidakAda();
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const { d, medan } = periksa({ putusan: pilih(["setuju", "keberatan"]), alasan: teks(3, 1000, true), sidik: (v) => (typeof v === "string" && /^[0-9a-f]{64}$/.test(v) ? v : undefined) },
      await bacaBody(req, 4096), { wajib: ["putusan", "sidik"] });
    if (d.putusan === "keberatan" && !d.alasan) medan.push("alasan");
    if (medan.length) return salahMedan(medan);
    return balas(await hak.risalahPutus(env, akun, i, { putusan: d.putusan, alasan: d.alasan ?? null, sidik: d.sidik }));
  },

  /* muat massal: { nama_berkas, sha256, pratinjau?, bagian, kode?, baris } */
  "GET /api/admin/muat/acara-ruang": async (req, env, ctx, p) => json({ baris: await hak.muatanDaftar(env, perlu(p, ADM), "acara-ruang") }, 200, PRIVAT),
  "POST /api/admin/muat/acara-ruang": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), isi = await bacaMuatan(req, ["bagian", "kode"]);
    if (!isi) return salahMedan(["baris"]);
    const { bagian: nama = "ruang", kode } = isi.b;
    const ruang = nama === "ruang";
    if (!ruang && !["sesi", "pembicara", "undangan", "tugas", "mou", "rekomendasi", "sponsor", "booth"].includes(nama)) return salahMedan(["bagian"]);
    if (!ruang && !RE_KODE.test(kode ?? "")) return salahMedan(["kode"]);
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    let spek, wajib, kunci, ada = [], lebih = nama === "undangan" ? (d) => [...(d.nama ? [] : ["nama"]), ...(d.syarat && !d.syarat_bukti && !d.ditahan ? ["ditahan"] : []), ...(d.ditahan && d.jawaban && d.jawaban !== "belum" ? ["jawaban"] : [])] : undefined;
    if (ruang) {
      // induk = kode ruang yang sudah ada (seri di bawah acara puncak); status selain rancangan dipakai untuk arsip acara lampau
      spek = { kode: (v) => (typeof v === "string" && RE_KODE.test(v) ? v : undefined), ...Object.fromEntries(["nama", "templat", "tema", "ringkas", "mulai", "selesai", "zona", "tempat", "akses", "pilihan", "status"].map((k) => [k, RUANG[k]])),
        induk: (v) => (v == null || v === "" ? null : typeof v === "string" && RE_KODE.test(v) ? v : undefined) };
      wajib = ["kode", "nama", "templat"]; kunci = (d) => d.kode; ada = await hak.ruangKodeAda(env, akun);
      lebih = (d) => [...(d.induk && !ada.includes(d.induk) ? ["induk"] : []), ...(["dikonfirmasi", "berlangsung"].includes(d.status) && !d.mulai ? ["mulai"] : [])];
    } else {
      const sumber = nama === "sponsor" ? SPONSOR_MUAT : nama === "booth" ? BOOTH_MUAT : ANAK[nama];
      const { akun_id, surel: _s, kursi_id, sesi_id, ...s } = sumber[0];
      spek = s; wajib = sumber[1]; kunci = (d) => JSON.stringify(d).toLowerCase();
    }
    const hasil = periksaBaris(isi.b.baris, spek, { wajib, takKosong: wajib }, kunci, ada, lebih);
    const lanjut = async (sah) => {
      const m = await hak.ruangMuat(env, akun, isi.m, nama, kode, ruang ? sah.map((d) => ({ ...d, bagian: TEMPLAT[d.templat].bagian })) : sah);
      if (!m) throw Object.assign(new Error("tidak_ditemukan"), { kode: "tidak_ditemukan", status: 404 });
      return m;
    };
    return balasMuatan(isi.b, hasil, lanjut);
  },
  "POST /api/admin/muat/acara-ruang/:id/batal": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), i = nomor(p.params.id);
    if (!i) return tidakAda();
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    return json(await hak.muatanUnitBatal(env, akun, "acara-ruang", i, hak.RUANG_MUAT_HAPUS), 200, PRIVAT);
  },
};
const rp = angka(0, 1e12);
export const SPONSOR_MUAT = [{ nama: teks(2, 160), paket: teks(1, 120), nilai_idr: rp, status: pilih(["prospek", "dihubungi", "berminat", "pasti", "lunas", "batal"]), kontak: teks(1, 200), catatan: teks(1, 1000, true) }, ["nama"], ["nama", "status"]];
export const BOOTH_MUAT = [{ nomor: teks(1, 20), ukuran: teks(1, 40), nilai_idr: rp, status: pilih(["kosong", "dipesan", "pasti", "lunas"]), sponsor_id: id, catatan: teks(1, 1000, true) }, ["nomor"], ["nomor", "status"]];
