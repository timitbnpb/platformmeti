// public/data/atlas.json (+ public/data/atlas/<prov>.json) untuk /atlas, dari data repo saja (tanpa jaringan).
//   node scripts/pipa/atlas.mjs [--batas <geoBoundaries-IDN-ADM2.geojson>]
// Batas: berkas ADM2 geoBoundaries (CC BY 3.0 IGO) beresolusi penuh yang diunduh pemilik ke luar repo; disederhanakan dan dibelah per provinsi.
// Aturan inti: baris kabupaten hanya boleh memuat ukuran bertingkat "kab"; nilai provinsi tidak pernah diwariskan (periksa()).
import fs from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import { dalamGeometri } from "../../public/inti/geo_titik.js";
import { aktif, barisRinci, terbarukan } from "../../public/inti/agregat_proyek.js";

const AKAR = path.join(path.dirname(fileURLToPath(import.meta.url)), "../..");
const J = (f) => JSON.parse(fs.readFileSync(path.join(AKAR, f), "utf8"));

// tanggal titik pusat geoBoundaries diambil (tanggal_ambil di scripts/pipa/proyek_berita.mjs)
const TITIK_DIAMBIL = "2026-11-07";

export const UKURAN = [
  { id: "mw", desimal: 1, satuan: "MW", tingkat: ["prov"], agregat: "jumlah" },
  { id: "pb", desimal: 0, satuan: "MW", tingkat: ["prov"], agregat: "jumlah" },
  { id: "pvout", desimal: 0, satuan: "kWh/kWp", tingkat: ["prov", "kab"], agregat: "median" },
  { id: "ghi", desimal: 0, satuan: "kWh/m2", tingkat: ["prov", "kab"], agregat: "median" },
  { id: "angin", desimal: 1, satuan: "m/s", tingkat: ["kab"], agregat: "median" },
  { id: "proyek", desimal: 0, satuan: "", tingkat: ["prov", "kab"], agregat: "jumlah" },
  { id: "mw_proyek", desimal: 0, satuan: "MW", tingkat: ["prov", "kab"], agregat: "jumlah" },
];

const kunci = (s) => String(s ?? "").toLowerCase().replace(/^(kabupaten|kab\.?)\s+/, "").replace(/[^a-z0-9]/g, "");
const ARAH = { central: "Tengah", east: "Timur", north: "Utara", west: "Barat", south: "Selatan" };
const indo = (s) => String(s).trim().replace(/kertanegara/i, "Kartanegara").replace(/^(Central|East|North|West|South)\s+(.+)$/i, (_, a, n) => `${n} ${ARAH[a.toLowerCase()]}`);

/** Kode kabupaten/kota dari nama di dalam satu provinsi; "X" = kabupaten X dulu, baru Kota X. Tak cocok = null. */
export function cariKab(nama, daftar) {
  const k = kunci(indo(nama));
  return (daftar.find((b) => kunci(b.nama) === k) ?? daftar.find((b) => kunci(b.nama) === "kota" + k))?.kode ?? null;
}

/** Jumlah proyek dan MW per provinsi dan per kabupaten. Kabupaten: dari nama di data proyek, atau titik persis di dalam poligon batas. */
export function hitungProyek(proyek, prov, kab, batas = null) {
  const kodeProv = new Map(prov.map((p) => [kunci(p.nama), p.kode]));
  const P = new Map(), K = new Map(), berKab = new Map(); // berKab: proyek per provinsi yang menyebut kabupaten/kota
  let tanpaKab = 0;
  const tambah = (m, kode, mw) => { const o = m.get(kode) ?? { proyek: 0, mw_proyek: null }; o.proyek++; if (mw !== null) o.mw_proyek = (o.mw_proyek ?? 0) + mw; m.set(kode, o); };
  for (const x of proyek) {
    if (!terbarukan({ tek: x.teknologi }) || !aktif({ status: x.status?.[0]?.nilai })) continue; // E-37
    const kp = kodeProv.get(kunci(x.lokasi?.provinsi)); if (!kp) continue;
    const mw = /^MWp?$/.test(x.kapasitas?.[0]?.satuan) && Number.isFinite(x.kapasitas[0].nilai) ? x.kapasitas[0].nilai : null;
    tambah(P, kp, mw);
    const diProv = kab.filter((b) => b.prov === kp);
    let kode = [...new Set([x.lokasi.kabupaten_kota ?? []].flat().map((n) => cariKab(n.nilai ?? n, diProv)).filter(Boolean))];
    if (!kode.length && batas && x.lokasi.presisi === "titik_persis") {
      const f = batas.find((g) => g.properties.prov === kp && dalamGeometri(x.lokasi.lng, x.lokasi.lat, g.geometry));
      if (f) kode = [f.properties.kode];
    }
    if (!kode.length) tanpaKab++;
    else berKab.set(kp, (berKab.get(kp) ?? 0) + 1);
    // lintas kabupaten: dihitung di tiap kabupaten, MW tidak dibagi karena pembagiannya tidak diketahui
    for (const c of kode) tambah(K, c, kode.length === 1 ? mw : null);
  }
  return { P, K, berKab, tanpaKab };
}

// Kisi per titik: titik bersama dua wilayah jatuh ke tempat yang sama, jadi garis bersama tidak bercelah
// (sumber harus beresolusi penuh, yang garis bersamanya berbagi titik; versi simplified geoBoundaries tidak dijamin).
const kisikan = (cincin, kisi) => {
  const out = [];
  for (const titik of cincin) {
    const [x, y] = titik.map((v) => +(Math.round(v / kisi) * kisi).toFixed(3)), a = out.at(-1);
    if (!a || a[0] !== x || a[1] !== y) out.push([x, y]);
  }
  return out;
};
export function sederhanakan(g, kisi = 0.01) {
  const semua = (g.type === "Polygon" ? [g.coordinates] : g.coordinates).map((p) => kisikan(p[0], kisi));
  const besar = semua.filter((c) => c.length > 3);
  return { type: "MultiPolygon", coordinates: (besar.length ? besar : semua.sort((a, z) => z.length - a.length).slice(0, 1)).map((c) => [c]) };
}

export const ANGGARAN = 40 * 1024;
/** Berkas batas satu provinsi: kisi terhalus yang masih muat dalam anggaran gzip. */
export function berkasBatas(fitur, maks = ANGGARAN) {
  for (const kisi of [0.001, 0.002, 0.003, 0.005, 0.008, 0.012, 0.02, 0.03, 0.05]) {
    const teks = JSON.stringify({ type: "FeatureCollection", features: fitur.map((f) => ({ ...f, geometry: sederhanakan(f.geometry, kisi) })) });
    if (gzipSync(teks).length <= maks) return { teks, kisi };
  }
  throw new Error("batas melebihi anggaran " + maks + " byte gzip: " + fitur[0]?.properties.kode);
}

/** Fitur ADM2 -> fitur berkode BPS: nama sama dulu, baru "Kota X" -> "X" atas fitur yang belum terpakai; titik pusat memutus seri.
    Yang tak cocok (kab/kota maupun fitur) dilaporkan, tidak ditebak. */
export function cocokBatas(geo, kab) {
  const hasil = new Map(), dipakai = new Set();
  for (const sebut of [(n) => n, (n) => n.replace(/^Kota\s+/, "")]) for (const b of kab) {
    if (hasil.has(b.kode)) continue;
    const calon = geo.features.filter((f) => !dipakai.has(f) && kunci(f.properties.shapeName) === kunci(sebut(b.nama)));
    const isi = calon.filter((f) => dalamGeometri(b.lng, b.lat, f.geometry));
    const f = isi.length === 1 ? isi[0] : calon.length === 1 ? calon[0] : null;
    if (f) { dipakai.add(f); hasil.set(b.kode, { geometry: f.geometry, prov: b.prov }); }
  }
  return {
    fitur: [...hasil].sort(([a], [z]) => a.localeCompare(z)).map(([kode, { geometry, prov }]) => ({ type: "Feature", properties: { kode, prov }, geometry })),
    tak: kab.filter((b) => !hasil.has(b.kode)).map((b) => b.kode + " " + b.nama),
    sisa: geo.features.filter((f) => !dipakai.has(f)).map((f) => f.properties.shapeName),
  };
}

// provinsi dari data, bukan awalan kode: 34 kab/kota di Papua masih berawalan provinsi induknya
export const fiturProv = (batas, prov) => batas.fitur.filter((f) => f.properties.prov === prov);

export function bangun(d, geo = null, batasTanggal = TITIK_DIAMBIL) {
  const titik = new Map(d.atlasKab.baris.map((b) => [b.kode, b]));
  const atlasProv = new Map(d.atlasProv.baris.map((b) => [b.kode, b]));
  const kab0 = d.radar.baris.map((b) => ({ kode: b.kode, nama: b.nama, jenis: b.jenis, prov: b.prov, lat: titik.get(b.kode)?.titik.lat ?? null, lng: titik.get(b.kode)?.titik.lng ?? null }));
  const batas = geo ? cocokBatas(geo, kab0.filter((b) => b.lat !== null)) : null;
  const { P, K, berKab, tanpaKab } = hitungProyek(d.proyek.baris, d.wilayah.baris, kab0, batas?.fitur);
  const bulat = (v) => (v === null || v === undefined ? null : Math.round(v * 10) / 10);
  const prov = d.wilayah.baris.map((p) => {
    const a = atlasProv.get(p.kode), n = P.get(p.kode);
    const asal = (o) => (o ? { url: o.url, tanggal: o.tanggal, judul: o.sumber } : undefined);
    return { kode: p.kode, nama: p.nama,
      v: { mw: p.terpasang_mw?.nilai ?? null, pb: p.potensi_panas_bumi?.nilai ?? null, pvout: a?.pvout_kwh_per_kwp_tahun ?? null, ghi: a?.ghi_kwh_per_m2_tahun ?? null, proyek: n?.proyek ?? null, mw_proyek: bulat(n?.mw_proyek) },
      proyek_berkab: berKab.get(p.kode) ?? 0,
      asal: { mw: asal(p.terpasang_mw), pb: asal(p.potensi_panas_bumi) } };
  });
  const kab = kab0.map((b) => {
    const a = titik.get(b.kode), n = K.get(b.kode);
    return { ...b, v: { pvout: a?.surya?.pvout_kwh_per_kwp_tahun ?? null, ghi: a?.surya?.ghi_kwh_per_m2_tahun ?? null, angin: a?.angin?.kecepatan_100m_ms ?? null, proyek: n?.proyek ?? null, mw_proyek: bulat(n?.mw_proyek) } };
  });
  const s = (id) => d.atlasKab.sumber.find((x) => x.id === id);
  const ambil = (x) => ({ judul: x.judul, url: x.url, lisensi: x.lisensi, tanggal: x.tanggal });
  const proyekSumber = { judul: "Pelacak proyek terpadu METI: proyek terbarukan, tanpa yang ditunda dan dibatalkan (sumber tiap proyek di pelacak)", url: "/proyek", tanggal: d.proyek.dibangun_pada };
  const esdm = (k) => { const o = d.wilayah.baris.find((p) => p[k])?.[k]; return { judul: o?.sumber, url: o?.url, tanggal: o?.tanggal }; };
  return {
    keluar: {
      lapis: "publik", dibangun_pada: d.tanggal, ukuran: UKURAN, prov, kab,
      sumber: { mw: esdm("terpasang_mw"), pb: esdm("potensi_panas_bumi"), pvout: ambil(s("global-solar-atlas")), ghi: ambil(s("global-solar-atlas")), angin: ambil(s("global-wind-atlas")), proyek: proyekSumber, mw_proyek: proyekSumber },
      batas: batas ? [...new Set(batas.fitur.map((f) => f.properties.prov))].sort() : [],
      batas_tanggal: batasTanggal,
      proyek_tanpa_kabupaten: tanpaKab,
    },
    batas,
  };
}

/** Tolak keluaran yang salah: provinsi kurang dari 38, ukuran tingkat provinsi di baris kabupaten, atau nilai provinsi yang disalin ke kabupaten. */
export function periksa(o) {
  if (o.prov.length !== 38 || new Set(o.prov.map((p) => p.kode)).size !== 38) throw new Error("provinsi tidak lengkap: " + o.prov.length);
  const boleh = new Set(o.ukuran.filter((u) => u.tingkat.includes("kab")).map((u) => u.id));
  for (const b of o.kab) for (const k of Object.keys(b.v)) if (!boleh.has(k)) throw new Error(`nilai warisan: ${b.kode} memuat ukuran tingkat provinsi ${k}`);
  for (const p of o.prov) for (const k of ["pvout", "ghi"]) {
    const isi = o.kab.filter((b) => b.prov === p.kode && b.v[k] !== null);
    if (p.v[k] !== null && isi.length > 2 && isi.every((b) => b.v[k] === p.v[k])) throw new Error(`nilai warisan: semua kabupaten ${p.kode} sama dengan nilai provinsi ${k}`);
  }
  return o;
}

/** Daftar proyek = proyek_terpadu (E-37), tanpa baris ragu; rincian lokasi dari proyek.json. */
const proyekTerpadu = () => { const t = J("public/data/proyek_terpadu.json"); return { dibangun_pada: t.dibangun_pada, baris: barisRinci(t, J("public/data/proyek.json")) }; };
export const masukan = () => ({ wilayah: J("public/data/wilayah.json"), radar: J("public/data/radar_kabupaten.json"), proyek: proyekTerpadu(), atlasProv: J("public/data/potensi_atlas.json"), atlasKab: J("public/data/global/potensi_atlas.json") });

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf("--batas");
  const geo = i > 0 ? JSON.parse(fs.readFileSync(process.argv[i + 1], "utf8")) : null;
  // tanggal berkas batas = tanggal unduhnya (mtime)
  const { keluar, batas } = bangun({ ...masukan(), tanggal: new Date().toISOString().slice(0, 10) }, geo, geo ? fs.statSync(process.argv[i + 1]).mtime.toISOString().slice(0, 10) : undefined);
  periksa(keluar);
  if (batas) {
    const dir = path.join(AKAR, "public/data/atlas");
    fs.mkdirSync(dir, { recursive: true });
    for (const p of keluar.batas) {
      const { teks, kisi } = berkasBatas(fiturProv(batas, p));
      fs.writeFileSync(path.join(dir, p + ".json"), teks);
      console.log(`batas ${p}: kisi ${kisi} derajat, ${gzipSync(teks).length} byte gzip`);
    }
    console.log("batas:", batas.fitur.length, "kab/kota; kab/kota tanpa batas:", batas.tak.join(", ") || "-", "; fitur tak terpakai:", batas.sisa.join(", ") || "-");
  }
  fs.writeFileSync(path.join(AKAR, "public/data/atlas.json"), JSON.stringify(keluar) + "\n");
  console.log("atlas:", keluar.prov.length, "provinsi,", keluar.kab.length, "kab/kota; proyek tanpa kabupaten", keluar.proyek_tanpa_kabupaten, "; kab berproyek", keluar.kab.filter((b) => b.v.proyek).length);
}
