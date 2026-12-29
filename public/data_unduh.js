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
export function keCsv(rows, kaki = []) {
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
  if (kaki.length) baris.push("", ...kaki.map((r) => r.map((v) => kutip(String(v ?? ""))).join(","))); // keterangan sumber, lisensi, tanggal sesudah satu baris kosong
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

/* ---------- lisensi (inventaris: docs/serah-terima/LISENSI-DATA.md). Penentuan per berkas ada di scripts/pipa/lisensi.mjs. ---------- */
export const LISENSI_GEM = "CC BY 4.0, sebagian rekaman CC BY-NC 4.0 (perlu izin)";
export const OSM = "ODbL 1.0 (c) OpenStreetMap contributors, https://www.openstreetmap.org/copyright", EMBER = "CC BY 4.0 (Ember, https://ember-energy.org)";
export const TERBUKA = [
  [/openstreetmap/i, OSM], [/ember-energy|\bEmber\b/, EMBER], [/climatetrace|Climate TRACE/i, "CC BY 4.0 (Climate TRACE)"],
  [/wikipedia/i, "CC BY-SA 4.0 (Wikipedia)"], [/wikidata/i, "CC0 (Wikidata)"], [/power\.larc|NASA POWER/, "CC BY 4.0 (NASA POWER)"],
  [/geoboundaries/i, "CC BY 3.0 IGO (geoBoundaries, BPS, OCHA)"], [/global-power-plant-database|Global Power Plant/i, "CC BY 4.0 (World Resources Institute)"],
];
const urlGem = (...u) => /gem\.wiki|globalenergymonitor/.test(u.join(" "));
/* ---------- tampilan datar: satu nilai terpilih per baris berikut sumbernya ---------- */
const satu = (a) => (Array.isArray(a) ? a[0] : a) ?? {};
function rataProyek(rows) {
  return rows.map((p) => {
    const src = new Map((p.sumber || []).map((s) => [s.id, s])), st = satu(p.status), kap = satu(p.kapasitas), s = src.get(st.sumber_id) ?? satu(p.sumber), k = src.get(kap.sumber_id) ?? {};
    return { id: p.id, nama: p.nama, teknologi: p.teknologi, provinsi: p.lokasi?.provinsi, status: st.nilai, status_sumber_url: s.url, status_sumber_tanggal: s.tanggal || s.tanggal_ambil,
      kapasitas: kap.nilai, kapasitas_satuan: kap.satuan, kapasitas_sumber_url: k.url, tingkat_bukti: p.tingkat_bukti, lisensi_sumber: gabungLisensi([s, k, urlGem(s.url, k.url) ? { lisensi: LISENSI_GEM } : {}]) };
  });
}
const gabungLisensi = (a) => [...new Set(a.map((s) => s.lisensi).filter(Boolean))].join("; ");
function rataWilayah(rows) {
  return rows.map((p) => {
    const id = p.identitas || {}, kap = p.listrik?.kapasitas_jenis_mw || {}, ebt = p.terpasang_mw || {}, re = p.rasio_elektrifikasi || {}, pb = p.potensi_panas_bumi || {}, rd = p.rued || {};
    return { kode: p.kode, provinsi: p.nama,
      penduduk: id.penduduk, penduduk_tahun: id.penduduk_tahun, penduduk_sumber_url: id.penduduk_sumber?.url ?? id.sumber?.url,
      kapasitas_total_mw: kap.total, kapasitas_tahun: kap.tahun, kapasitas_sumber_url: kap.url,
      ebt_terpasang_mw: ebt.nilai, ebt_tahun: ebt.tahun, ebt_sumber_url: ebt.url,
      rasio_elektrifikasi_persen: re.nilai, rasio_tahun: re.tahun, rasio_sumber_url: re.url,
      potensi_panas_bumi_mw: pb.nilai, potensi_sumber_url: pb.url,
      status_rued: rd.perda ? "perda " + rd.perda : "", rued_sumber_url: rd.url,
      jumlah_proyek: p.jumlah_proyek, kapasitas_proyek_mw: p.mw_proyek, diperbarui: p.diperbarui };
  });
}
/* proyek_terpadu sudah datar; hanya ditambah kolom lisensi agar baris GEM bisa dipisah */
const dariGem = (r) => r.asal?.includes("gem") || r.status_sumber?.jenis === "gem" || urlGem(r.url, r.status_sumber?.url, JSON.stringify(r.sumber_isian));
const rataTerpadu = (rows) => rows.map((r) => ({ ...r, lisensi: dariGem(r) ? LISENSI_GEM : "" }));
const RATA = { "proyek.json": rataProyek, "wilayah.json": rataWilayah, "proyek_terpadu.json": rataTerpadu };
export const rataUnduh = (berkas, rows) => RATA[berkas]?.(rows) ?? rows;
export const BERKAS_RATA = Object.keys(RATA);

/* ---------- paket satu provinsi: angka utama, sumber, tanggal. Baris yang perlu izin (GEM) tidak ikut. ---------- */
const lisensiUrl = (u, teks) => (/bps\.go\.id/.test(u) ? teks("bps") : /esdm\.go\.id|pln\.co\.id/.test(u) ? teks("pemerintah") : TERBUKA.find(([re]) => re.test(u))?.[1] ?? teks("belum"));
export function paketProvinsi(p, { capaian, emisi, kelistrikan, terpadu } = {}, teks = (k) => k) {
  const baris = [];
  const tambah = (bagian, butir, nilai, satuan, tahun, sumber, url, tanggal, lisensi) => { if (nilai != null && nilai !== "") baris.push({ provinsi: p.nama, bagian, butir, nilai, satuan, tahun, sumber, url, tanggal, lisensi: lisensi ?? lisensiUrl(url ?? "", teks) }); };
  const angka = (bagian, butir, nilai, satuan, s = {}, tahun = s.tahun) => tambah(bagian, butir, nilai, satuan, tahun, s.sumber, s.url, s.tanggal);
  const id = p.identitas || {}, kap = p.listrik?.kapasitas_jenis_mw, desa = p.listrik?.desa_berlistrik;
  angka("profil", "penduduk", id.penduduk, "jiwa", id.penduduk_sumber ?? id.sumber, id.penduduk_tahun);
  angka("profil", "luas", id.luas_km2, "km2", id.sumber);
  angka("profil", "pdrb", id.pdrb?.triliun, "triliun rupiah", id.pdrb);
  for (const [k, v] of Object.entries(kap || {})) if (/^(plt|total)/.test(k)) angka("kelistrikan", "kapasitas_" + k, v, "MW", kap);
  angka("kelistrikan", "rasio_elektrifikasi", p.rasio_elektrifikasi?.nilai, "%", p.rasio_elektrifikasi);
  angka("kelistrikan", "desa_berlistrik", desa?.persen, "%", desa);
  angka("energi_terbarukan", "kapasitas_terpasang", p.terpasang_mw?.nilai, "MW", p.terpasang_mw);
  angka("energi_terbarukan", "potensi_panas_bumi", p.potensi_panas_bumi?.nilai, "MW", p.potensi_panas_bumi);
  const kl = kelistrikan?.baris.find((x) => x.kode === p.kode);
  for (const [k, sat, sumber] of [["penjualan_pln_gwh", "GWh", "penjualan_pelanggan"], ["pelanggan_pln", "pelanggan", "penjualan_pelanggan"]]) {
    const s = kelistrikan?.sumber.find((x) => x.id === kl?.sumber?.[sumber]?.sumber_id);
    tambah("kelistrikan", k, kl?.[k], sat, kl?.sumber?.[sumber]?.tahun, s?.judul, kl?.sumber_isian?.[k] || s?.url, kelistrikan?.meta.diperbarui);
  }
  const c = capaian?.baris.find((x) => x.kode === p.kode);
  if (c) {
    tambah("rued", "target_ebt_akhir", c.target_akhir?.persen, "%", c.target_akhir?.tahun, "Perda RUED " + c.perda, c.sumber_url, capaian.dibangun_pada);
    tambah("rued", "bauran_ebt_kapasitas", c.realisasi_persen, "%", c.realisasi_tahun, teks("turunan"), c.realisasi_sumber_url, capaian.dibangun_pada);
  }
  const em = emisi?.provinsi.find((x) => x.kode === p.kode);
  for (const k of ["listrik_tco2e", "transportasi_tco2e", "total_semua_sektor_tco2e"]) tambah("emisi_perkiraan", k.replace("_tco2e", ""), em?.[k], "tCO2e", em?.tahun, "Climate TRACE (estimasi)", em?.sumber_url, emisi?.provinsi_sumber?.tanggal_ambil, "CC BY 4.0 (Climate TRACE)");
  for (const r of terpadu?.baris || []) {
    if (r.prov_kode !== p.kode || dariGem(r)) continue;
    const u = r.status_sumber?.url || r.url;
    tambah("proyek", `${r.nama} (${r.status})`, r.mw ?? teks("mw"), "MW", r.cod_terbaru ?? r.cod_rencana, r.status_sumber?.jenis, u, r.status_sumber?.tanggal);
  }
  return baris;
}

/* daftar /data: folder berisi banyak berkas sejenis jadi satu entri {folder, anggota}; pencarian tetap menampilkan berkasnya satu per satu */
export const FOLDER_GABUNG = ["laporan", "rapor", "kabkota", "wilayah"];
export function gabungFolder(berkas) {
  const grup = new Map(), lain = [];
  for (const b of berkas) {
    const [f, ekor] = b.berkas.split("/");
    if (!ekor || !FOLDER_GABUNG.includes(f)) lain.push(b);
    else if (grup.has(f)) grup.get(f).push(b);
    else grup.set(f, [b]);
  }
  return [...lain, ...[...grup].map(([folder, anggota]) => ({
    folder, anggota, berkas: folder + "/", tema: anggota[0].tema,
    baris: anggota.reduce((s, b) => s + (b.baris || 0), 0) || null, ukuran: anggota.reduce((s, b) => s + (b.ukuran || 0), 0),
    dibangun: anggota.map((b) => b.dibangun).filter(Boolean).sort().at(-1) ?? null, halaman: [...new Set(anggota.flatMap((b) => b.halaman))].sort(),
  }))];
}
