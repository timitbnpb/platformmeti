/* Bagian murni mesin /hitung (tanpa DOM, tanpa fetch): konteks D, nilai awal, penolakan, kepekaan, tiga skenario, batas layak,
   isian di alamat. Dipakai mesin.js dan tests/hitung_*.test.mjs. */
import * as uang from "./uang.js";

export const TAHAP = ["lokasi", "kebutuhan", "rancangan", "biaya", "uang", "hasil", "langkah"];
export const ANGKA = new Set(["angka", "persen", "rupiah"]);

/** D untuk hitung(m, D). ubah: {kunci: nilai} menimpa asumsi (uji kepekaan); catat: Set penampung kunci yang dibaca. */
export function buatD(data, berkas, { ubah = {}, catat = null } = {}) {
  const sumberPeta = new Map((berkas.sumber || []).map((s) => [s.id, s]));
  const D = {
    data, berkas, uang,
    asumsi(kunci) {
      const a = berkas.asumsi?.[kunci];
      if (!a) throw new Error("asumsi:" + kunci);
      catat?.add(kunci);
      return { nilai: ubah[kunci] ?? a.nilai, rendah: a.rendah, tinggi: a.tinggi, satuan: a.satuan, sumber: a.sumber_id ?? null, bukti: a.tingkat_bukti, tanggal: a.tanggal, catatan: a.catatan, catatan_en: a.catatan_en };
    },
    sumber: (id) => sumberPeta.get(id) ?? null,
  };
  return D;
}

/** Nilai tiap isian: yang diisi pengguna (tetap) menang, sisanya asal(D, m) menurut urutan larik isian. */
export function nilaiAwal(alat, D, tetap = {}) {
  const m = {}, info = {};
  for (const i of alat.isian) {
    const a = i.asal(D, m);
    info[i.id] = a;
    m[i.id] = tetap[i.id] !== undefined ? tetap[i.id] : a.nilai;
  }
  return { m, info };
}

const tampil = (i, m) => !i.tampil || !!i.tampil(m);

/** Penolakan menurut rentang isian (tidak membulatkan diam-diam). -> [{isian, kunci, param}] */
export function periksa(alat, m) {
  const tolak = [];
  for (const i of alat.isian) {
    if (!tampil(i, m)) continue;
    const v = m[i.id];
    const tolakkan = (kunci) => tolak.push({ isian: i.id, kunci, param: { min: i.min, maks: i.maks } });
    if (ANGKA.has(i.jenis)) {
      if (!Number.isFinite(v)) tolakkan("tolak.angka");
      else if (v < i.min) tolakkan("tolak.min");
      else if (v > i.maks) tolakkan("tolak.maks");
    } else if (i.jenis === "pilihan" && !i.pilihan.includes(v)) tolakkan("tolak.pilihan");
    else if (i.jenis === "provinsi" && !/^\d{2}$/.test(v)) tolakkan("tolak.pilihan");
    else if (i.jenis === "bulanan" && !(Array.isArray(v) && v.length === 12 && v.every((x) => Number.isFinite(x) && x >= (i.min ?? 0) && x <= (i.maks ?? Infinity)))) tolakkan("tolak.bulanan");
  }
  return tolak;
}

/** Isian yang sedang memakai BPP sebagai nilai bawaan (asal().bpp = tahun BPP): [{isian, tahun, nilai}]. Hasil wajib menyebut tahunnya. */
export const pakaiBpp = (alat, m, info, ubahan = {}) =>
  alat.isian.filter((i) => info[i.id]?.bpp && tampil(i, m) && ubahan[i.id] === undefined).map((i) => ({ isian: i.id, tahun: info[i.id].bpp, nilai: m[i.id] }));

/** periksa lalu hitung; selalu mengembalikan objek ber-larik tolak. */
export function jalankan(alat, m, D) {
  const tolak = periksa(alat, m);
  if (tolak.length) return { tolak };
  const h = alat.hitung(m, D);
  return { ...h, tolak: h.tolak || [] };
}

export const metrik = (h) => (h.tolak?.length ? null : h.ukuran?.npv ?? h.utama?.[0]?.nilai ?? null);

/** Peubah yang tak pasti: isian yang asal()-nya membawa rendah/tinggi, lalu asumsi yang dibaca hitung(). */
function daftarPeubah(alat, m, data, berkas) {
  const dasarCatat = new Set(), isianKunci = new Set();
  const D = buatD(data, berkas, { catat: dasarCatat });
  const out = [];
  for (const i of alat.isian) {
    dasarCatat.clear();
    const a = i.asal(D, m);
    for (const k of dasarCatat) isianKunci.add(k);
    if (!ANGKA.has(i.jenis) || !tampil(i, m) || !Number.isFinite(a.rendah) || !Number.isFinite(a.tinggi) || !a.nilai) continue;
    // bila pengguna mengganti nilainya, rentang digeser dengan rasio yang sama
    const geser = (x) => Math.min(i.maks, Math.max(i.min, (m[i.id] * x) / a.nilai));
    out.push({ id: i.id, jenis: "isian", rendah: geser(a.rendah), tinggi: geser(a.tinggi) });
  }
  dasarCatat.clear();
  jalankan(alat, m, D);
  for (const k of dasarCatat) {
    const a = berkas.asumsi[k];
    if (!isianKunci.has(k) && Number.isFinite(a.rendah) && Number.isFinite(a.tinggi) && a.rendah !== a.tinggi) out.push({ id: k, jenis: "asumsi", rendah: a.rendah, tinggi: a.tinggi });
  }
  return out;
}

const dengan = (alat, m, data, berkas, daftar) => {
  const mm = { ...m }, ubah = {};
  for (const [p, v] of daftar) (p.jenis === "isian" ? mm : ubah)[p.id] = v;
  return jalankan(alat, mm, buatD(data, berkas, { ubah }));
};

/** Kepekaan (tornado) dan tiga skenario. -> { dasar, baris: [{id, jenis, rendah, tinggi, hasilRendah, hasilTinggi}], skenario: {buruk, tengah, baik} | null } */
export function kepekaan(alat, m, data, berkas) {
  const tengah = jalankan(alat, m, buatD(data, berkas)), dasar = metrik(tengah);
  if (dasar == null) return { dasar, baris: [], skenario: null };
  const buruk = [], baik = [], baris = [];
  for (const p of daftarPeubah(alat, m, data, berkas)) {
    const lo = metrik(dengan(alat, m, data, berkas, [[p, p.rendah]])), hi = metrik(dengan(alat, m, data, berkas, [[p, p.tinggi]]));
    if (lo == null || hi == null || lo === hi) continue;
    baris.push({ ...p, hasilRendah: lo, hasilTinggi: hi });
    buruk.push([p, lo < hi ? p.rendah : p.tinggi]);
    baik.push([p, lo < hi ? p.tinggi : p.rendah]);
  }
  baris.sort((a, b) => Math.abs(b.hasilTinggi - b.hasilRendah) - Math.abs(a.hasilTinggi - a.hasilRendah));
  const skenario = tengah.ukuran?.npv == null ? null : { buruk: dengan(alat, m, data, berkas, buruk), tengah, baik: dengan(alat, m, data, berkas, baik) };
  return { dasar, baris, skenario };
}

/** Nilai isian `id` yang membuat NPV nol (bagi dua pada rentang isian). -> {isian, nilai, arah: "atas"|"bawah"} atau {isian, nilai: null, selalu: bool} */
export function batasLayak(alat, m, data, berkas, id) {
  const i = alat.isian.find((x) => x.id === id);
  const D = buatD(data, berkas);
  const f = (v) => jalankan(alat, { ...m, [id]: v }, D).ukuran?.npv;
  let a = i.min, b = i.maks;
  const fa = f(a), fb = f(b);
  if (fa == null || fb == null) return null;
  if (fa >= 0 === fb >= 0) return { isian: id, nilai: null, selalu: fa >= 0 };
  for (let k = 0; k < 60; k++) {
    const t = (a + b) / 2;
    if (f(t) >= 0 === fa >= 0) a = t; else b = t;
  }
  return { isian: id, nilai: (a + b) / 2, arah: fb >= 0 ? "atas" : "bawah" };
}

/** Isian di alamat: hanya yang diubah pengguna. Larik bulanan dipisah koma. */
export const keAlamat = (ubahan) => new URLSearchParams(Object.entries(ubahan).map(([k, v]) => [k, Array.isArray(v) ? v.join(",") : String(v)])).toString();

/** Isian awal tanpa isian dari alamat: "Proyek saya" hanya mengisi yang belum disimpan pengguna, dan hanya bila di dalam rentang isian. */
export function gabungProyek(isian, isiProyek, simpanan) {
  const pakai = Object.fromEntries(Object.entries(isiProyek).filter(([k, v]) => {
    const i = isian.find((x) => x.id === k);
    return !(k in (simpanan ?? {})) && (!ANGKA.has(i?.jenis) || (v >= (i.min ?? 0) && v <= (i.maks ?? Infinity)));
  }));
  return { ubahan: { ...pakai, ...simpanan }, dariProyek: Object.keys(pakai).length > 0 };
}

export function dariAlamat(alat, teks) {
  const q = new URLSearchParams(teks), out = {};
  for (const i of alat.isian) {
    const s = q.get(i.id);
    if (s == null || s === "") continue;
    /* alamat bisa ditulis siapa saja: angka dibatasi ke rentang isian, nilai tak dikenal dibuang */
    const batas = (x) => Math.min(i.maks ?? Infinity, Math.max(i.min ?? 0, x));
    if (ANGKA.has(i.jenis)) { if (Number.isFinite(Number(s))) out[i.id] = batas(Number(s)); }
    else if (i.jenis === "saklar") out[i.id] = s === "true";
    else if (i.jenis === "bulanan") { const a = s.split(",").map(Number); if (a.length === 12 && a.every(Number.isFinite)) out[i.id] = a.map(batas); }
    else if (i.jenis === "pilihan") { if (i.pilihan.includes(s)) out[i.id] = s; }
    else if (i.jenis === "provinsi") { if (/^\d{2}$/.test(s)) out[i.id] = s; }
    else out[i.id] = s;
  }
  return out;
}

/** Pandu dua pertanyaan: tujuan berbobot 2, pelaku 1; urutan asal dipertahankan bila seri. */
export const urutkan = (daftar, siapa, tujuan) => daftar.map((a) => {
  const cocokSiapa = a.untuk.includes(siapa), cocokTujuan = a.tujuan.includes(tujuan);
  return { ...a, cocokSiapa, cocokTujuan, skor: 2 * cocokTujuan + cocokSiapa };
}).sort((a, b) => b.skor - a.skor);
