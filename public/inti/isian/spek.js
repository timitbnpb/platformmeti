/* Mesin isian berskema (docs/perencanaan/SISTEM-ISIAN.md §3). Murni: tanpa DOM, tanpa impor jalur mutlak; dipakai layar dan Worker.
   Spek: { kode, kelompok, ikon, berkas, jalur, kunci, halaman, rinci, judul(isi), medan, susun(isi, meta), urai(baris, lain?), ubah(baris, isi, meta) }.
   Pilihan: hanyaUbah: true (layar tidak menawarkan entri baru), ketat: true (isian orang: semua deret angka panjang ditolak), cek(isi) -> [{medan, kode}],
   ikut: [{ berkas, jalur, kunci, susun, ubah }] untuk berkas lain yang memuat entri yang sama. `lain` = { <berkas ikut>: baris } supaya urai
   mengembalikan nilai yang benar-benar tampil. Layar dan Worker memanggil uraiIsian(), bukan spek.urai langsung.
   Medan: { nama, jenis, wajib?, maks?, min?, bulat?, opsi?, label? }. label = kunci teks bila is.m.<nama> tidak cukup jelas untuk jenis ini. Jenis `gambar` diunggah terpisah dan sampai lewat meta.gambar. */
import { PROV } from "../prov_singkat.js";
import proyek from "./proyek.js";
import kebijakan from "./kebijakan.js";
import orangLembaga from "./orang_lembaga.js";
import pengetahuan from "./pengetahuan.js";

export const KELOMPOK = [{ kode: "proyek", ikon: "pabrik" }, { kode: "kebijakan", ikon: "regulasi" }, { kode: "orang_lembaga", ikon: "gedung" }, { kode: "pengetahuan", ikon: "buku" }];
export const SPEK = new Map([...proyek, ...kebijakan, ...orangLembaga, ...pengetahuan].map((s) => [s.kode, s]));
const bentuk = (s) => [s, ...(s.ikut || [])];
export const BERKAS_ISIAN = new Map();
for (const s of SPEK.values()) for (const b of bentuk(s)) BERKAS_ISIAN.set(b.berkas, [...new Set([...(BERKAS_ISIAN.get(b.berkas) || []), s.kode])]);

const KONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/;
const SUREL = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const KATA_PRIBADI = /\b(nik|ktp|npwp\s+pribadi|rumah\s+pribadi|alamat\s+rumah|(hp|wa|whatsapp|surel|email)\s+pribadi|(tgl|tanggal)\s+lahir|tempat\s+lahir)\b/i;
/** Surel, telepon seluler, NIK, dan kata kunci alamat atau tanggal lahir. ketat (isian orang): deret 9 angka ke atas apa pun. */
export function adaPribadi(s, ketat = false) {
  const rapat = s.replace(/(?<=\d)[\s.\-()+](?=\d)/g, "");
  return SUREL.test(s) || KATA_PRIBADI.test(s) || (ketat ? /\d{9,}/ : /(?<!\d)(62|0)8\d{8,11}(?!\d)|(?<!\d)\d{16}(?!\d)/).test(rapat);
}
/** Alamat https lengkap tanpa sandi, atau null. */
export function tautanSah(v, maks = 600) {
  if (typeof v !== "string" || v.length > maks || KONTROL.test(v)) return null;
  let u;
  try { u = new URL(v.trim()); } catch { return null; }
  return u.protocol === "https:" && !u.username && !u.password && u.hostname.includes(".") && u.href.length <= maks ? u.href : null;
}
const tanggalSah = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(v + "T00:00:00Z").toJSON()?.slice(0, 10) === v;
const kosong = (v) => v == null || v === "" || (Array.isArray(v) && !v.length);

/** Satu teks bersih, atau { g: kode }. */
function teks(v, maks, ketat, baris) {
  if (typeof v !== "string") return { g: "jenis" };
  const s = v.normalize("NFC").replace(/\r\n?/g, "\n").replace(baris ? /[^\S\n]+/g : /\s+/g, " ").trim();
  if (KONTROL.test(s) || /<[a-z!/?]/i.test(s)) return { g: "tanda" };
  if (s.length > maks) return { g: "maks" };
  if (adaPribadi(s, ketat)) return { g: "pribadi" };
  return { v: s };
}
function nilai(m, v, ketat) {
  switch (m.jenis) {
    case "teks": case "panjang": return teks(v, m.maks ?? (m.jenis === "teks" ? 200 : 2000), ketat, m.jenis === "panjang");
    case "angka": {
      const n = typeof v === "number" ? v : typeof v === "string" && /^-?\d+(\.\d+)?$/.test(v.trim()) ? Number(v) : NaN;
      return !Number.isFinite(n) || (m.bulat && !Number.isInteger(n)) ? { g: "angka" } : n < (m.min ?? 0) || n > (m.maks ?? 1e15) ? { g: "rentang" } : { v: n };
    }
    case "tanggal": return tanggalSah(v) ? { v } : { g: "tanggal" };
    case "tautan": { const u = tautanSah(v, m.maks ?? 600); return u ? { v: u } : { g: "tautan" }; }
    case "pilih": return m.opsi.includes(v) ? { v } : { g: "opsi" };
    case "banyak": return Array.isArray(v) && v.every((x) => m.opsi.includes(x)) ? { v: [...new Set(v)] } : { g: "opsi" };
    case "daftar": {
      const d = typeof v === "string" ? v.split("\n") : v;
      if (!Array.isArray(d)) return { g: "jenis" };
      const h = d.map((x) => teks(x, 300, ketat)), salah = h.find((x) => x.g);
      const isi = h.map((x) => x.v).filter(Boolean);
      return salah ?? (isi.length > (m.maks ?? 30) ? { g: "maks" } : { v: isi });
    }
    case "org": return typeof v === "string" && /^[A-Za-z0-9_-]{2,60}$/.test(v) ? { v } : { g: "opsi" };
    case "prov": return typeof v === "string" && Object.hasOwn(PROV, v) ? { v } : { g: "opsi" };
    case "cek": return typeof v === "boolean" ? { v } : { g: "jenis" };
    default: return { g: "jenis" };
  }
}

/** { isi, galat: [{ medan, kode }] }. kode: jenis_isian, wajib, kosong, asing, jenis, tanda, maks, pribadi, angka, rentang, tanggal, tautan, opsi, atau kode dari spek.cek. */
export function periksaIsian(kode, isi, cara) {
  const spek = SPEK.get(kode), galat = [], hasil = {};
  if (!spek) return { isi: hasil, galat: [{ medan: "jenis", kode: "jenis_isian" }] };
  if (!isi || typeof isi !== "object" || Array.isArray(isi)) return { isi: hasil, galat: [{ medan: "", kode: "jenis" }] };
  const kenal = new Set(spek.medan.map((m) => m.nama));
  for (const k of Object.keys(isi)) if (!kenal.has(k)) galat.push({ medan: k.slice(0, 40), kode: "asing" });
  for (const m of spek.medan) {
    if (m.jenis === "gambar") continue;
    const v = Object.hasOwn(isi, m.nama) ? isi[m.nama] : undefined, r = kosong(v) ? { v: undefined } : nilai(m, v, spek.ketat);
    if (r.g) galat.push({ medan: m.nama, kode: r.g });
    else if (!kosong(r.v)) hasil[m.nama] = r.v;
    else if (m.wajib && cara !== "ubah") galat.push({ medan: m.nama, kode: "wajib" });
  }
  if (cara === "ubah" && !galat.length && !Object.keys(hasil).length) galat.push({ medan: "", kode: "kosong" });
  if (!galat.length && spek.cek) galat.push(...spek.cek(hasil, cara));
  return { isi: hasil, galat };
}

/* ---------- pemilih jenis (dipakai /isi-data dan tab admin Isian) ---------- */
// kata yang biasa dipakai orang tetapi tidak ada di nama jenisnya
const SINONIM = { regulasi: "aturan hukum perpres permen uu", lelang: "tender pengadaan", tkdn_produk: "pabrik industri", penyedia_teknologi: "vendor pemasok pabrik", kawasan_industri: "pabrik", peristiwa_ebt: "berita kabar", proyek: "pembangkit plts pltb plta pltp", pendanaan: "kredit modal investor", organisasi: "lembaga perusahaan asosiasi", kalender_rilis: "kalender", galeri: "gambar" };
/** Kode jenis yang label, kode, atau sinonimnya memuat semua kata di `q`. q kosong = semua. */
export function cariJenis(q, label) {
  const kata = String(q ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  return [...SPEK.keys()].filter((k) => { const s = `${label(k)} ${k.replace(/_/g, " ")} ${SINONIM[k] ?? ""}`.toLowerCase(); return kata.every((x) => s.includes(x)); });
}
const TERAKHIR = "jm-isian-terakhir";
/** Jenis yang terakhir dibuka di perangkat ini, paling baru dulu, paling banyak empat. */
export function jenisTerakhir(toko) {
  try { const a = JSON.parse(toko.getItem(TERAKHIR)); return Array.isArray(a) ? a.filter((k) => SPEK.has(k)).slice(0, 4) : []; } catch { return []; }
}
export function catatJenis(toko, kode) {
  if (!SPEK.has(kode)) return;
  try { toko.setItem(TERAKHIR, JSON.stringify([kode, ...jenisTerakhir(toko).filter((k) => k !== kode)].slice(0, 4))); } catch { /* penyimpanan diblokir */ }
}

const ambil = (akar, jalur) => jalur.reduce((o, k) => o?.[k], akar);
const pasang = (akar, jalur, v) => (jalur.length ? { ...akar, [jalur[0]]: pasang(akar?.[jalur[0]] ?? {}, jalur.slice(1), v) } : v);
const cariBaris = (b, data, id) => (ambil(data, b.jalur) || []).find((x) => String(x[b.kunci]) === String(id));

/** Nilai entri yang sekarang tampil, dalam bentuk isian. berkas = { <nama berkas>: JSON } untuk spek.berkas dan semua spek.ikut. null bila id tidak ada. */
export function uraiIsian(kode, id, berkas) {
  const s = SPEK.get(kode), baris = s && cariBaris(s, berkas[s.berkas], id);
  if (!baris) return null;
  const u = s.urai(baris, Object.fromEntries((s.ikut || []).map((b) => [b.berkas, cariBaris(b, berkas[b.berkas], id)])));
  return Object.fromEntries(Object.entries(u).filter(([, v]) => !kosong(v)));
}
/** Hanya medan yang berbeda dari nilai sekarang. */
export const bedaIsian = (lama, isi) => Object.fromEntries(Object.entries(isi).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(lama[k])));

/** Gabungkan isian terbit ke JSON satu berkas; data asli tidak disentuh. daftar = [{ id, jenis, cara, sasaran, isi, sumber_url, bukti, tanggal, gambar }], terurut menurut penerapan. */
export function gabungIsian(nama, data, daftar) {
  let hasil = data;
  for (const kode of BERKAS_ISIAN.get(nama) || []) {
    const milik = daftar.filter((d) => d.jenis === kode);
    if (!milik.length) continue;
    for (const b of bentuk(SPEK.get(kode)).filter((x) => x.berkas === nama)) {
      const lama = ambil(hasil, b.jalur);
      if (!Array.isArray(lama)) continue;
      const baris = [...lama], letak = new Map();
      // yang pertama menang, sama dengan cariBaris; kunci lama tetap menunjuk barisnya sesudah nama atau tanggalnya diganti
      const catat = (i) => { const k = String(baris[i][b.kunci]); if (!letak.has(k)) letak.set(k, i); };
      baris.forEach((x, i) => catat(i));
      for (const d of milik) {
        const meta = { id: "isian-" + d.id, sumber_url: d.sumber_url, tanggal: d.tanggal, bukti: d.bukti, gambar: d.gambar || [], baris: lama };
        const i = letak.get(d.cara === "baru" ? meta.id : String(d.sasaran));
        try { // satu isian rusak tidak boleh menjatuhkan seluruh berkas
          if (d.cara === "ubah") { if (i != null) { baris[i] = b.ubah(baris[i], d.isi, meta); catat(i); } }
          else if (i == null) { letak.set(meta.id, baris.push(b.susun(d.isi, meta)) - 1); catat(baris.length - 1); }
        } catch (e) { console.error("isian-gabung", kode, d.id, e?.message); }
      }
      hasil = pasang(hasil, b.jalur, baris);
      // hanya larik utama: daftar ikutan (mis. sumber) yang kebetulan sama panjang tidak boleh menaikkan jumlah lagi
      if (b === SPEK.get(kode) && b.jalur.length === 1 && hasil.jumlah === lama.length) hasil.jumlah = baris.length;
    }
  }
  return hasil;
}
