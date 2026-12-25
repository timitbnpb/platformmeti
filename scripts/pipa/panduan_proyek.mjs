// Pemecah data /panduan-proyek: data/panduan_proyek/*.json menjadi public/data/panduan_proyek/ per energi dan per tab.
//   node scripts/pipa/panduan_proyek.mjs        (tanpa jaringan; jalankan istilah.mjs lebih dulu bila istilah berubah)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const baca = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8"));
const sumberAsli = (n) => baca(`data/panduan_proyek/${n}.json`);

export const ENERGI = {
  surya: ["Surya", "Solar"], bayu: ["Angin", "Wind"], hidro: ["Air", "Hydro"], panas_bumi: ["Panas bumi", "Geothermal"], bioenergi: ["Bioenergi", "Bioenergy"],
  sampah_energi: ["Sampah jadi energi", "Waste to energy"], penyimpanan: ["Penyimpanan", "Storage"], hidrogen: ["Hidrogen", "Hydrogen"], energi_laut: ["Energi laut", "Ocean energy"], nuklir: ["Nuklir", "Nuclear"],
};
const dua = (id, en) => ({ id, en });
/* kepala tabel tenaga kerja: kunci sumber ke label */
const KERJA = {
  pilih_lokasi: dua("Pilih lokasi", "Site selection"), kelayakan: dua("Kelayakan", "Feasibility"), rancangan: dua("Rancangan", "Design"), pengembangan: dua("Pengembangan", "Development"),
  lahan_sipil: dua("Lahan dan sipil", "Site and civil"), perakitan: dua("Perakitan", "Assembly"), kabel_jaringan: dua("Kabel dan jaringan", "Cabling and grid"), komisioning: dua("Komisioning", "Commissioning"),
  hukum_regulasi_lahan_pajak: dua("Hukum, regulasi, lahan, pajak", "Legal, regulatory, land, tax"), analis_keuangan: dua("Analis keuangan", "Financial analysts"),
  insinyur_listrik_sipil_mesin_energi: dua("Insinyur listrik, sipil, mesin, energi", "Electrical, civil, mechanical, energy engineers"), logistik: dua("Logistik", "Logistics"), lingkungan: dua("Lingkungan", "Environment"), k3: dua("K3", "Health and safety"),
  pekerja_dan_teknisi: dua("Pekerja dan teknisi", "Workers and technicians"), insinyur_sipil_mandor: dua("Insinyur sipil dan mandor", "Civil engineers and foremen"), insinyur_listrik_mesin: dua("Insinyur listrik dan mesin", "Electrical and mechanical engineers"),
  mutu: dua("Mutu", "Quality"), insinyur_mandor: dua("Insinyur dan mandor", "Engineers and foremen"), geoteknik: dua("Geoteknik", "Geotechnics"), operator_derek_truk: dua("Operator derek dan truk", "Crane and truck operators"),
};

/* catatan penyusunan riset diganti kalimat dari sisi pembaca (E-38) */
const GANTI = [
  [/^.*organisasi\.json.*$/, (s) => (/^No | records no /.test(s) ? "No example company recorded yet." : "Belum ada contoh perusahaan yang tercatat.")],
  [/yang tercatat adalah pasokan lulusan nasional di uruguay\/dana-kerja\.json/, "yang tersedia baru pasokan lulusan nasional"], [/ in uruguay\/dana-kerja\.json/, ""],
  [/\s*\(uruguay\/dana-kerja\.json[^)]*\)/, ""], [/breakdown opened/, "breakdown found"],
  [/Umur teknis menurut tahap_karakter\. /, ""], [/Technical life per tahap_karakter\. /, ""],
  [/Contoh( angka)? karangan/g, "Contoh$1 ilustrasi"],
  [/lihat data hidrogen situs/, "lihat halaman Hidrogen"], [/see the site.s hydrogen data/, "see the Hydrogen page"],
  [/data PLTS atap situs/, "halaman Surya"], [/the site.s rooftop data/, "the Solar page"],
  [/(dari|di) (sumber|teks) yang dibuka/g, "$1 $2 yang diperiksa"], [/yang dibuka/g, "yang diperiksa"], [/(belum|tidak) dibuka/g, "$1 diperiksa"], [/not opened/g, "not checked"],
  [/(sources?|text) opened/g, "$1 checked"], [/the opened /g, "the checked "], [/ESDM sheet opened/, "ESDM sheet checked"], [/yang belum dibuka/g, "yang belum diperiksa"], [/amending text was not opened/, "amending text was not checked"],
];
export const bersih = (v) => {
  if (typeof v === "string") return /^https?:/.test(v) ? v : GANTI.reduce((s, [re, ke]) => s.replace(re, ke), v).replace(/[\u2013\u2014]/g, "-");
  if (Array.isArray(v)) return v.map(bersih);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, bersih(x)]));
  return v;
};
/* alasan yang di riset hanya satu bahasa */
const ALASAN = {
  "Komponen ini merangkum; tolok ukurnya ada di komponen lain.": dua("Komponen ini merangkum; tolok ukurnya ada di komponen lain.", "This component summarises; its benchmarks sit in the other components."),
  "Ambang AMDAL atau UKL-UPL per teknologi tidak diperiksa dari naskah aturan pada riset ini.": dua("Ambang AMDAL atau UKL-UPL per teknologi belum diperiksa dari naskah aturan.", "AMDAL or UKL-UPL thresholds per technology have not yet been checked against the regulation text."),
};
/* klaim yang sumbernya skripsi ditandai perlu tinjau */
const lemah = (v) => {
  if (Array.isArray(v)) return v.map(lemah);
  if (!v || typeof v !== "object") return v;
  const o = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, lemah(x)]));
  if (o.tanda === "sumber" && o.sumber?.some((s) => /skripsi/i.test(s.judul || ""))) o.tanda = "tinjau";
  return o;
};
const JENIS = { uu: "UU", pp: "PP", perpres: "Perpres", permen: "Permen ESDM" };
/* sumber tanpa alamat https adalah berkas kerja, tidak ditampilkan */
const rapiSumber = (peta) => Object.fromEntries(Object.entries(peta || {}).filter(([, s]) => /^https:\/\//.test(s.url || ""))
  .map(([k, s]) => [k, { judul: s.judul || s.nama, penerbit: s.penerbit || "", tahun: s.tahun || "", url: s.url, diperiksa: s.diperiksa || "" }]));
/** Hanya sumber yang kuncinya benar-benar dirujuk isi. */
const dipakai = (isi, peta) => {
  const teks = new Set();
  const jalan = (v) => { if (typeof v === "string") teks.add(v); else if (v && typeof v === "object") Object.values(v).forEach(jalan); };
  jalan(isi);
  return Object.fromEntries(Object.entries(rapiSumber(peta)).filter(([k]) => teks.has(k)));
};

export function bangun() {
  const tahap = sumberAsli("tahap_karakter"), buat = sumberAsli("cara_membuat"), fep = sumberAsli("fepcom"), kon = sumberAsli("konsorsium"),
    tim = sumberAsli("tim_proyek"), studi = sumberAsli("studi_kelayakan"), garis = sumberAsli("garis_waktu"), ist = sumberAsli("istilah_proyek");
  const out = {}, diperiksa = tahap.diperiksa;
  const tulis = (nama, isi, peta) => { const x = bersih(isi); out[nama] = { diperiksa, ...x, ...(peta ? { sumber: dipakai(x, bersih(peta)) } : {}) }; };

  const regulasi = new Map(baca("public/data/regulasi.json").baris.map((r) => [r.id, `${JENIS[r.jenis] || r.jenis} ${r.nomor}/${r.tahun}: ${r.judul}`]));
  const skema = new Map(baca("public/data/sertifikasi.json").skema.map((s) => [s.id, s.nama]));
  const ringkas = {};
  for (const [e, [id, en]] of Object.entries(ENERGI)) {
    const t = tahap.energi[e], g = garis.energi[e], k = t.karakter;
    const cara = Object.entries(buat.cara).filter(([, c]) => c.energi === e);
    ringkas[e] = { nama: dua(id, en), karakter: k, cocok: t.cocok.map(({ peran, tingkat }) => ({ peran, tingkat })), cara: cara.map(([i, c]) => ({ id: i, nama: c.nama })) };
    const skala = g.skala.map((s) => ({ ...s, tahap: s.tahap.map((x) => ({ ...x, dasar_lama: x.dasar_lama === "data_bab43" ? "topik" : x.dasar_lama })).sort((a, b) => a.mulai_bulan - b.mulai_bulan) }));
    const aturan = Object.fromEntries(t.tahap.flatMap((x) => x.izin).map((r) => [r, regulasi.get(r)]));
    tulis(`energi/${e}`, { tahap: t.tahap.map(({ bab43, ...x }) => x), cocok: t.cocok, risiko: t.risiko.map(({ contoh, ...r }) => (contoh?.teks ? { ...r, contoh } : r)), skala, aturan, istilah: tahap.istilah }, { ...tahap.sumber, ...garis.sumber });
    for (const [i, c] of cara) tulis(`cara/${i}`, lemah(c));
  }
  tulis("ringkas", { energi: ringkas }, tahap.sumber);
  tulis("studi", { beda: studi.beda, komponen: studi.komponen.map((k) => (k.tolok_ukur_alasan ? { ...k, tolok_ukur_alasan: ALASAN[k.tolok_ukur_alasan] ?? k.tolok_ukur_alasan } : k)) }, studi.sumber);
  const { catatan: _c, sumber: fs_, diperiksa: _d, ...fepIsi } = fep;
  tulis("fepcom", fepIsi, fs_);
  const tenaga = JSON.parse(JSON.stringify(tim.tenaga_50mw));
  for (const v of Object.values(tenaga)) for (const k of ["perencanaan", "pemasangan"]) if (v[k]) { v[k].kolom = v[k].kolom.map((x) => KERJA[x]); v[k].baris = v[k].baris.map((b) => ({ ...b, peran: KERJA[b.peran] })); }
  const sertifikat = Object.fromEntries(tim.bidang.flatMap((b) => b.sertifikat_id).map((s) => [s, skema.get(s)]));
  tulis("tim", { bidang: tim.bidang.map(({ dana_kerja_keahlian, ...b }) => b), tenaga, sertifikat }, tim.sumber);
  const { catatan: _k, sumber: ks, diperiksa: _e, ...konIsi } = kon;
  tulis("konsorsium", konIsi, ks);

  const jadi = baca("public/data/istilah.json").istilah.filter((x) => x.tahap);
  const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const asli = new Map(ist.baru.map((x) => [norm(x.nama), x]));
  tulis("istilah", { istilah: jadi.map((x) => {
    const b = [x.nama, ...x.alias].map((a) => asli.get(norm(a))).find(Boolean);
    return { id: x.id, nama: x.nama, ...(x.panjang ? { panjang: x.panjang } : {}), tahap: x.tahap, arti: x.arti, ...(b?.contoh ? { contoh: b.contoh } : {}), ...(b?.rumus ? { rumus: b.rumus } : {}) };
  }) });
  return out;
}

export function tulisSemua() {
  const dir = path.join(ROOT, "public/data/panduan_proyek");
  fs.rmSync(dir, { recursive: true, force: true });
  const out = bangun();
  for (const [n, isi] of Object.entries(out)) {
    fs.mkdirSync(path.dirname(path.join(dir, n)), { recursive: true });
    fs.writeFileSync(path.join(dir, `${n}.json`), JSON.stringify(isi) + "\n");
  }
  return Object.keys(out).length;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(tulisSemua(), "berkas");
