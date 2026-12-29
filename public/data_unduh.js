/* Pembantu murni portal data (tanpa DOM, bisa diuji di Node): konversi larik datar ke CSV dan perakit sitasi. */

/** Nilai sel: skalar apa adanya, larik skalar digabung "; ", objek dikosongkan (tabel pratinjau; CSV meratakannya). */
const sel = (v) => {
  if (v == null) return "";
  if (Array.isArray(v)) return v.every((e) => e == null || typeof e !== "object") ? v.join("; ") : "";
  return typeof v === "object" ? "" : String(v);
};
const kutip = (s) => (/[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);

const BUANG = /^_|internal|surel|email|telepon|whatsapp|kontak/i; // kunci di dalam objek bersarang yang tidak pernah ikut CSV
const larikObjek = (v) => Array.isArray(v) && v.some((e) => e && typeof e === "object");
/** Ratakan objek dan larik objek jadi kolom "induk.anak"; larik objek digabung "; " berurutan (yang kosong tetap bertempat agar kolom sejajar). */
function ratakan(v, kunci, hasil) {
  if (larikObjek(v)) {
    const per = v.map((e) => ratakan(e, kunci, {}));
    for (const k of new Set(per.flatMap(Object.keys))) hasil[k] = per.map((p) => p[k] ?? "").join("; ");
  } else if (v && typeof v === "object" && !Array.isArray(v)) {
    for (const [k, x] of Object.entries(v)) if (!BUANG.test(k)) ratakan(x, `${kunci}.${k}`, hasil);
  } else hasil[kunci] = sel(v);
  return hasil;
}

/** rows: larik objek. Kolom = gabungan kunci (urutan kemunculan), objek bersarang diratakan. Awalan BOM agar Excel membaca UTF-8. */
export function keCsv(rows) {
  const datar = rows.map((r) => {
    const h = {};
    if (r && typeof r === "object" && !Array.isArray(r)) for (const [k, v] of Object.entries(r)) ratakan(v, k, h);
    return h;
  });
  const semua = [...new Set(datar.flatMap(Object.keys))];
  // kolom induk yang selalu kosong dibuang bila anaknya sudah ada (null di sebagian baris, objek di baris lain)
  const kolom = semua.filter((k) => datar.some((d) => d[k]) || !semua.some((x) => x.startsWith(k + ".")));
  const baris = [kolom.map(kutip).join(",")];
  for (const d of datar) baris.push(kolom.map((k) => kutip(d[k] ?? "")).join(","));
  return "\uFEFF" + baris.join("\r\n") + "\r\n";
}

/** Kolom yang layak tampil di tabel: bukan kode mesin (id, koordinat), skalar atau larik skalar, terisi di sedikitnya seperlima baris, maksimum `maks`. */
export function kolomTampil(rows, maks = 8) {
  const isi = new Map();
  for (const r of rows) for (const k of Object.keys(r || {})) if (!/^(id|lat|lng|lon|kode|profil|das|presisi)$|_ids?$|_kode$/.test(k) && sel(r[k]) !== "") isi.set(k, (isi.get(k) || 0) + 1);
  return [...isi].filter(([, n]) => n >= rows.length / 5).slice(0, maks).map(([k]) => k);
}
export const teksSel = sel;

/** Ambil larik dari JSON menurut jalur katalog ("" = akar, "baris" = kunci). */
export const barisDari = (data, jalur) => (jalur === "" ? data : data?.[jalur]);

/** Sitasi dari entri katalog: {sumber, tahun, judul, tanggal (dibangun), url, akses}; string ditata pemanggil lewat kamus. */
export function bahanSitasi(b, { origin, akses, bahasa = "id" }) {
  const judul = b.judul?.[bahasa] ?? b.judul?.id ?? b.berkas;
  const tgl = b.dibangun || null; // tanpa tanggal bangun: null, tanggal akses tidak pernah dipakai sebagai tanggal terbit
  return { sumber: b.sumber?.nama || "METI Network", tahun: tgl && tgl.slice(0, 4), judul, tanggal: tgl, url: `${origin}/data/${b.berkas}`, akses };
}
