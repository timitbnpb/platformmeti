// inti/unit.js: daftar unit organisasi dan aturan murni yang dipakai server dan layar (SURAT-ANGGOTA-UNIT.md). Tanpa DOM, tanpa jaringan.
// Nama unit: kunci i18n. Sembilan bidang memakai bid.n.<kode>, unit lain un.n.<kode>.
const BIDANG = ["organisasi", "advokasi", "sdm", "pendanaan", "umkm", "esg", "komunikasi", "internasional", "data"];
const LAIN = ["institute", "energi-muda", "wilayah", "sdu", "dewan-pakar", "komite"];
export const UNIT = [...BIDANG.map((kode) => ({ kode, jenis: "bidang", kunci: "bid.n." + kode })), ...LAIN.map((kode) => ({ kode, jenis: "unit", kunci: "un.n." + kode }))];
export const UNIT_KODE = UNIT.map((u) => u.kode);

export const PROKER_STATUS = ["usulan", "disahkan", "berjalan", "selesai", "tertunda", "batal"];
export const PROKER_JALAN = ["disahkan", "berjalan", "selesai", "tertunda"]; // status yang boleh dipilih pimpinan unit sesudah program disahkan admin
export const KEWAJIBAN_KODE = ["munas", "pleno", "gabungan", "rakernas", "tutup-buku", "laporan-tahunan", "laporan-triwulan", "lain"];

/** Acara METI di kalender.json: nomor ac_ hanya diberikan scripts/pipa/potret_kalender.mjs untuk arsip kegiatan METI dan terbitan peraturan. Sumber barisnya boleh berganti. */
export const acaraMeti = (b) => /^ac_/.test(b?.id || "") && !["regulasi", "tenggat"].includes(b.jenis);

export const tglSah = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + "T00:00:00Z")) && new Date(s + "T00:00:00Z").toISOString().startsWith(s);
export const geserHari = (t, n) => new Date(Date.parse(t + "T00:00:00Z") + n * 86400e3).toISOString().slice(0, 10);
const iso = (y, b, h) => new Date(Date.UTC(y, b - 1, h)).toISOString().slice(0, 10);

/* Aturan batas waktu: {} (tanpa batas) | {batas:"YYYY-MM-DD"} | {tiap:"tahun", bulan?, hari?} | {tiap:"triwulan", lewat_hari?} */
export function aturanSah(a) {
  if (!a || typeof a !== "object" || Array.isArray(a)) return false;
  const kunci = Object.keys(a);
  const antara = (v, min, maks) => v === undefined || (Number.isInteger(v) && v >= min && v <= maks);
  if (!kunci.length) return true;
  if ("batas" in a) return kunci.length === 1 && tglSah(a.batas);
  if (a.tiap === "tahun") return kunci.every((k) => ["tiap", "bulan", "hari"].includes(k)) && antara(a.bulan, 1, 12) && antara(a.hari, 1, 31);
  if (a.tiap === "triwulan") return kunci.every((k) => ["tiap", "lewat_hari"].includes(k)) && antara(a.lewat_hari, 0, 90);
  return false;
}

/* Batas waktu yang BELUM terjawab dalam rentang [dari, sampai]. Satu siklus = (batas sebelumnya, batas ini]:
   bila jadwal (tanggal) atau pemenuhan (selesai) jatuh di siklus itu, batasnya tidak tampil lagi. */
export function batasKewajiban({ aturan = {}, tanggal = null, selesai = null }, dari, sampai) {
  let semua = []; // [awal siklus (eksklusif), batas]
  if (aturan.batas) semua = [["", aturan.batas]];
  for (let y = Number(dari.slice(0, 4)) - 1; y <= Number(sampai.slice(0, 4)) + 1; y++) {
    if (aturan.tiap === "tahun") semua.push([iso(y - 1, aturan.bulan ?? 12, aturan.hari ?? 31), iso(y, aturan.bulan ?? 12, aturan.hari ?? 31)]);
    if (aturan.tiap === "triwulan") for (const b of [3, 6, 9, 12]) {
      const n = aturan.lewat_hari ?? 30;
      semua.push([geserHari(iso(y, b - 2, 0), n), geserHari(iso(y, b + 1, 0), n)]);
    }
  }
  const terjawab = (awal, akhir) => [tanggal, selesai].some((t) => t && t > awal && t <= akhir);
  return semua.filter(([awal, b]) => b >= dari && b <= sampai && !terjawab(awal, b)).map(([, b]) => b);
}

/* Bentrok (SURAT-ANGGOTA-UNIT §5): dua kegiatan berbeda unit di hari yang sama, atau dua kegiatan besar dalam rentang tujuh hari.
   Unit kosong dianggap berbeda (tidak diketahui). Hanya butir ber-`kegiatan`; program kerja dan batas waktu tidak dihitung. */
export function tandaiBentrok(butir) {
  for (const b of butir) b.bentrok = [];
  const k = butir.filter((b) => b.kegiatan);
  // ponytail: O(n^2), cukup untuk ratusan butir; urutkan per tanggal bila ribuan
  for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) {
    const a = k[i], b = k[j];
    const sehari = a.mulai <= b.selesai && b.mulai <= a.selesai && !(a.unit && a.unit === b.unit);
    const besar = a.besar && b.besar && Math.abs(Date.parse(a.mulai) - Date.parse(b.mulai)) <= 7 * 86400e3;
    if (sehari || besar) { a.bentrok.push(b.id); b.bentrok.push(a.id); }
  }
  return butir;
}

/* Gabung tanpa ganda: judul (huruf dan angka saja) dan hari mulai sama = satu butir; yang pertama dipakai, unit dilengkapi dari yang kemudian. */
export function tanpaGanda(butir) {
  const peta = new Map();
  for (const b of butir) {
    const k = b.mulai + "|" + b.judul.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
    const ada = peta.get(k);
    if (!ada) peta.set(k, b);
    else { ada.unit ??= b.unit; ada.besar ||= b.besar; ada.kegiatan ||= b.kegiatan; if (b.selesai > ada.selesai) ada.selesai = b.selesai; }
  }
  return [...peta.values()];
}
