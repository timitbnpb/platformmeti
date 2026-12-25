/* Pembantu fungsi hitung Ruang analisis. Murni, tanpa DOM, impor relatif supaya bisa diuji di Node. */
/** Teks tiga bahasa. */
export const n = (id, en, zh) => ({ id, en, zh });
/* Tahun untuk ringkas.nama: angka murni dibaca kartu sebagai penyebut ("dari N data"). */
export const tahunKe = (t) => n(`tahun ${t}`, `in ${t}`, `${t}年`);
/** Teks dari kamus i18n (untuk kalimat Indonesia yang tidak boleh tertanam di JS). */
export const kunci = (k) => ({ k });
/* Tema ruang analisis. Kartu paket info memakai berkas ruang_analisis_info_<tema>.json + paket_info_<tema>.js; nama tampilnya kunci ra.tm.<tema>. */
export const TEMA = ["biaya-dan-harga", "emisi-iklim-dan-karbon", "industri-dan-pusat-data", "kebijakan-dan-aturan", "lingkungan-lahan-dan-air", "pekerjaan-dan-keterampilan", "pendanaan-dan-investasi", "penyimpanan", "perbandingan-negara", "rantai-pasok-dan-perdagangan", "rumah-tangga-dan-umkm", "sistem-listrik-dan-jaringan", "sosial-kesehatan-dan-akses", "sumber-daya-dan-potensi", "teknologi-dan-alat"];
export const PROV = { "11": "Aceh", "12": "Sumatera Utara", "13": "Sumatera Barat", "14": "Riau", "15": "Jambi", "16": "Sumatera Selatan", "17": "Bengkulu", "18": "Lampung", "19": "Kepulauan Bangka Belitung", "21": "Kepulauan Riau", "31": "DKI Jakarta", "32": "Jawa Barat", "33": "Jawa Tengah", "34": "DI Yogyakarta", "35": "Jawa Timur", "36": "Banten", "51": "Bali", "52": "Nusa Tenggara Barat", "53": "Nusa Tenggara Timur", "61": "Kalimantan Barat", "62": "Kalimantan Tengah", "63": "Kalimantan Selatan", "64": "Kalimantan Timur", "65": "Kalimantan Utara", "71": "Sulawesi Utara", "72": "Sulawesi Tengah", "73": "Sulawesi Selatan", "74": "Sulawesi Tenggara", "75": "Gorontalo", "76": "Sulawesi Barat", "81": "Maluku", "82": "Maluku Utara", "91": "Papua", "92": "Papua Barat", "93": "Papua Selatan", "94": "Papua Tengah", "95": "Papua Pegunungan", "96": "Papua Barat Daya" };
export const TEK = {
  surya: n("Surya", "Solar", "太阳能"), hidro: n("Hidro", "Hydro", "水电"), bayu: n("Bayu", "Wind", "风能"), "panas-bumi": n("Panas bumi", "Geothermal", "地热"),
  bioenergi: n("Bioenergi", "Bioenergy", "生物质能"), "biomassa-sampah": kunci("ra.l.biomassa_sampah"),
  penyimpanan: n("Penyimpanan", "Storage", "储能"), nuklir: n("Nuklir", "Nuclear", "核能"), mikrohidro: n("Mikrohidro", "Micro hydro", "微水电"), baterai: n("Baterai", "Battery", "电池"),
};
export const STATUS = {
  rencana: n("Rencana", "Planned", "规划"), izin: n("Izin", "Permitting", "审批"), konstruksi: n("Konstruksi", "Construction", "在建"), beroperasi: n("Beroperasi", "Operating", "运营"),
  ditunda: n("Ditunda", "Delayed", "暂缓"), dibatalkan: n("Dibatalkan", "Cancelled", "取消"), "tidak-diketahui": n("Tak diketahui", "Unknown", "未知"),
};
export const nama = (peta, k) => peta[k] ?? String(k);
export const num = (x) => (typeof x === "number" && Number.isFinite(x) ? x : 0);
export const jumlah = (a, f = (x) => x) => a.reduce((s, x) => s + num(f(x)), 0);
export const bagi = (a, b) => (b ? a / b : 0);
export const persen = (a, b) => bagi(a * 100, b);
export const median = (a) => { const s = a.filter(Number.isFinite).toSorted((x, y) => x - y), m = s.length >> 1; return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : 0; };
export const turun = (a, f = (x) => x.v) => a.toSorted((x, y) => f(y) - f(x));
/** Map kunci ke daftar baris; kunci kosong dilewati. */
export function kelompok(a, f) {
  const m = new Map();
  for (const x of a) { const k = f(x); if (k === undefined || k === null || k === "") continue; if (!m.has(k)) m.set(k, []); m.get(k).push(x); }
  return m;
}
export const cacah = (a, f) => [...kelompok(a, f)].map(([k, v]) => [k, v.length]).toSorted((x, y) => y[1] - x[1]);
/** Baris tumpuk atau panas: satu sel per pasangan yang ada. */
export function silang(a, fBaris, fKolom, nilai = () => 1) {
  const m = new Map();
  for (const x of a) {
    const b = fBaris(x), k = fKolom(x);
    if (b === undefined || b === null || b === "" || k === undefined || k === null || k === "") continue;
    if (!m.has(b)) m.set(b, {});
    m.get(b)[k] = (m.get(b)[k] || 0) + num(nilai(x));
  }
  return m;
}
/** Program multinegara: nama tidak menyebut Indonesia dan berbunyi regional atau global, atau dari Green Climate Fund. Perkiraan dari nama. */
export const multinegara = (nama = "", pemberi = "") => !/indonesia/i.test(nama) && (pemberi === "Green Climate Fund" || /\b(asean|asia[ -]?pacific|southeast asia|global|regional|multi[ -]?country|climate investor|climate investment funds)\b/i.test(nama));
/** Teknologi atau provinsi besar (y = MW) yang paling sedikit disebut (x). */
export const tersepi = (baris, min = 500) => baris.filter((b) => b.y >= min).toSorted((a, z) => a.x - z.x || z.y - a.y)[0];
/** MW proyek yang belum beroperasi dan tidak dibatalkan. */
export const pipeline = (baris) => baris.filter((x) => x.status !== "beroperasi" && x.status !== "dibatalkan");
