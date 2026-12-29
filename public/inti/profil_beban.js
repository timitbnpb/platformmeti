/* Profil beban dari CSV yang ditempel atau dipilih di peramban (tidak dikirim ke mana pun). Murni, tanpa DOM.
   Diterima: 12 baris kWh bulanan; 24 baris (satu hari, jam 00 sampai 23); atau kelipatan 24 baris per jam (mis. 8.760),
   dengan atau tanpa kolom waktu. Kolom terakhir = kWh. Pemisah titik koma, tab, atau koma. */
export const BATAS_BYTE = 2 * 1024 * 1024, BATAS_BARIS = 9000;

const angka = (s, koma) => {
  let x = s.trim().replace(/^"|"$/g, "").trim();
  if (!koma) x = /^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(x) ? x.replace(/\./g, "").replace(",", ".") : x.replace(",", ".");
  return /^\d+(\.\d+)?$/.test(x) ? Number(x) : NaN;
};

const TANGGAL = /^(\d{4}[-/]\d{1,2}([-/]\d{1,2})?|\d{1,2}[-/]\d{4}|\d{1,2}[-/]\d{1,2}[-/]\d{2,4}|(jan|feb|mar|apr|mei|may|jun|jul|agu|aug|sep|okt|oct|nov|des|dec)[a-z]*([ -]?\d{2,4})?)$/i;

/** {jenis: "bulan"|"jam", tahunan (kWh), jam: kWh per jam berurutan mulai pukul 00 | null} atau {galat: "besar"|"isi"|"jumlah"}. */
export function uraiProfil(teks) {
  if (typeof teks !== "string" || teks.length > BATAS_BYTE) return { galat: "besar" };
  const baris = teks.replace(/^\uFEFF/, "").split(/\r?\n/).map((b) => b.trim()).filter(Boolean);
  if (baris.length > BATAS_BARIS + 1) return { galat: "besar" };
  const pisah = baris.some((b) => b.includes(";")) ? ";" : baris.some((b) => b.includes("\t")) ? "\t" : ",";
  const sel = baris.map((b) => b.split(pisah));
  /* satu sel per baris (tanpa pemisah): titik = ribuan gaya Indonesia, kecuali ada angka yang jelas berdesimal titik */
  const koma = pisah === "," && (sel.some((s) => s.length > 1) || sel.some((s) => /^"?(0\.\d+|\d+\.(\d{1,2}|\d{4,}))"?$/.test(s[0])));
  const nilai = sel.map((s) => angka(s.at(-1), koma));
  if (nilai.length && !Number.isFinite(nilai[0])) { nilai.shift(); sel.shift(); } // baris judul
  if (!nilai.length || !nilai.every(Number.isFinite)) return { galat: "isi" };
  /* "4,2" tanpa kolom waktu terbaca dua kolom: tolak daripada menghitung angka yang salah */
  if (pisah === "," && sel.every((s) => s.length === 2 && /^\d+$/.test(s[0])) && !sel.every((s, i) => +s[0] === i || +s[0] === i + 1)) return { galat: "isi" };
  /* "1.250,5" satu kolom terbelah di komanya: tolak */
  if (pisah === "," && sel.some((s) => s.length === 2 && /^"?[1-9]\d{0,2}(\.\d{3})+$/.test(s[0]))) return { galat: "isi" };
  const n = nilai.length, jumlah = nilai.reduce((a, b) => a + b, 0);
  if (!(jumlah > 0)) return { galat: "isi" };
  if (n === 12) return { jenis: "bulan", tahunan: jumlah, jam: null };
  if (n % 24 !== 0) return { galat: "jumlah" };
  /* 24, 48, ... baris berlabel bulan atau tanggal yang tidak berulang = tagihan bulanan atau data harian, bukan per jam */
  const label = sel.filter((s) => s.length === 2).map((s) => s[0].trim().replace(/^"|"$/g, ""));
  if (label.every((x) => TANGGAL.test(x)) && new Set(label).size > n / 24) return { galat: "jumlah" };
  /* kolom waktu "... 13:00" harus berurutan mulai pukul 00, karena urutan baris dipakai sebagai jam */
  if (sel.some((s, i) => { const m = /\b(\d{1,2})[:.]\d{2}/.exec(s.length > 1 ? s.slice(0, -1).join(" ") : ""); return m && +m[1] !== i % 24; })) return { galat: "isi" };
  return { jenis: "jam", tahunan: (jumlah / n) * 24 * 365, jam: nilai };
}

/** Bagian pemakaian pada jam dari (termasuk) sampai (tidak termasuk), 0..1. */
export const porsiJam = (jam, dari, sampai) => jam.reduce((s, x, i) => s + (i % 24 >= dari && i % 24 < sampai ? x : 0), 0) / jam.reduce((a, b) => a + b, 0);

/**
 * Ukuran terbaik dari beban per jam: kWp ditambah selama hemat tambahan setahun masih menutup biaya tahunan tambahannya.
 * jam kWh (diskala ke tahunan), bentuk 24 porsi produksi surya (jumlah 1), perKwp kWh/kWp/tahun,
 * nilaiKwh Rp yang dihemat per kWh, biayaKwp Rp/kWp/tahun (cicilan modal + perawatan), batasKwp, maksKwh pemakaian yang masih bisa dihemat.
 * -> {kwp, produksi, terpakai} setahun.
 */
export function ukuranTerbaik({ jam, bentuk, perKwp, nilaiKwh, biayaKwp, batasKwp, maksKwh = Infinity }) {
  if (!(jam?.length && perKwp > 0 && nilaiKwh > 0 && biayaKwp > 0 && batasKwp > 0)) return null;
  const perHari = 365 / (jam.length / 24);
  const terpakai = (kwp) => {
    let s = 0;
    for (let i = 0; i < jam.length; i++) s += Math.min(jam[i], (kwp * perKwp * bentuk[i % 24]) / 365);
    return s * perHari;
  };
  const untung = (kwp) => Math.min(terpakai(kwp), maksKwh) * nilaiKwh - kwp * biayaKwp;
  /* fungsi untung cekung: bagi dua pada kemiringannya */
  let a = 0, b = batasKwp;
  for (let i = 0; i < 40; i++) { const c = (a + b) / 2, d = (b - a) * 1e-4; if (untung(c + d) > untung(c)) a = c; else b = c; }
  const kwp = (a + b) / 2;
  return { kwp, produksi: kwp * perKwp, terpakai: terpakai(kwp) };
}
