/* /asean, banding 2 sampai 4 negara: pilihan dari URL dan isi sel. Murni (tanpa DOM); uji: tests/asean_banding.test.mjs.
   Sel: {v, th, sumber:{nama,url,tanggal}, est} atau null (tampil "-"). Tidak ada angka selain dari berkas data. */
import { statusTarif } from "./rg3_skenario_hitung.js";

export const WAJIB = "ID", BAWAAN = ["ID", "VN", "MY"];
export const MAKS = 4;

/** "?banding=ID,VN" -> daftar iso2 sah: Indonesia selalu pertama, tanpa ganda, 2 sampai 4. */
export function pilihan(teks, tersedia) {
  const l = [...new Set(String(teks || "").toUpperCase().split(",").filter((k) => k !== WAJIB && tersedia.includes(k)))];
  return l.length ? [WAJIB, ...l.slice(0, MAKS - 1)] : BAWAAN.filter((k) => tersedia.includes(k));
}

const akhir = (o) => { const th = Object.keys(o || {}).filter((k) => o[k] != null).sort().at(-1); return th ? { th: Number(th), v: o[th] } : null; };

export function sel(data, iso) {
  const n = data.negara.baris.find((b) => b.iso2 === iso);
  if (!n) return null;
  const src = (id) => { const s = data.negara.sumber.find((x) => x.id === id); return s ? { nama: s.penerbit, url: s.url, tanggal: s.tanggal } : null; };
  const irena = src(n.sumber_kapasitas_id);
  const kap = (k) => { const a = akhir(n.kapasitas_mw?.[k]); return a && { ...a, sumber: irena }; };
  const bauran = (k) => { const a = akhir(n.bauran_listrik?.deret?.[k]); return a && { ...a, sumber: src(n.bauran_listrik.sumber_id) }; };
  const pangsaKap = () => {
    const e = n.kapasitas_mw?.total_ebt, f = n.kapasitas_mw?.total_non_ebt;
    const a = akhir(e), bukan = a && f?.[a.th];
    return a && bukan != null ? { th: a.th, v: (a.v / (a.v + bukan)) * 100, sumber: irena, est: true } : null;
  };
  const inv = n.investasi_publik_usd_juta_2023, ia = akhir(Object.fromEntries(Object.entries(inv?.per_tahun || {}).map(([k, v]) => [k, v.ebt])));
  const butir = (l) => (l || []).map((x) => ({ teks: x.uraian, v: x.nilai, satuan: x.satuan, th: x.tahun, sumber: { url: x.sumber_url, tanggal: x.tanggal } }));
  const kecil = iso.toLowerCase();
  return {
    ebt: kap("total_ebt"), surya: kap("surya"), bayu: kap("bayu_darat"), hidro: kap("air"), panas: kap("panas_bumi"),
    pangsaKap: pangsaKap(), bauranEbt: bauran("ebt_total"), batubara: bauran("batubara"),
    investasi: ia && { ...ia, sumber: src(inv.sumber_id) },
    target: butir(n.target), skema: butir(n.skema), kandungan: butir(n.local_content),
    lelang: data.lelang.baris.filter((x) => x.iso2 === iso).sort((a, b) => (b.tahun || 0) - (a.tahun || 0))
      .map((x) => ({ teks: x.nama_lelang, v: x.harga_terendah?.nilai ?? null, satuan: x.harga_terendah?.satuan, th: x.tahun, sumber: { url: x.sumber_url, tanggal: x.tanggal } })),
    pabrik: data.pabrik.baris.filter((x) => x.negara_iso2 === iso)
      .map((x) => ({ teks: x.perusahaan, segmen: x.segmen, v: x.kapasitas?.nilai ?? null, satuan: x.kapasitas?.satuan, status: x.status, th: x.tahun, sumber: sumberPabrik(data.pabrik, x.bukti?.[0]) })),
    dagang: data.dagang.baris.filter((x) => (x.sasaran || []).some((s) => s.negara === kecil))
      .map((x) => ({ jenis: x.jenis, status: statusTarif(x), th: x.tanggal_putusan || x.tanggal_efektif, sumber: { url: x.sumber_url, tanggal: x.tanggal } })),
  };
}
function sumberPabrik(p, b) {
  const s = b && p.sumber.find((x) => x.id === b.sumber_id);
  return s ? { nama: s.penerbit, url: s.url, tanggal: b.tanggal } : null;
}

/* ---------- penyiapan data grafik paket asean-rantai (murni; diuji di tests/asean_banding.test.mjs).
   Dipakai juga /target, /rantai-global, dan /pustaka. Kosong tetap null, tidak pernah dijadikan nol. ---------- */
const angkaSah = (v) => (Number.isFinite(v) ? v : null);

/** Kapasitas `kunci` per tahun untuk negara terpilih; iso tak dikenal diabaikan. */
export function deret(data, isoList, kunci) {
  const ada = (isoList || []).map((iso) => data.negara.baris.find((b) => b.iso2 === iso)).filter(Boolean);
  const tahun = [...new Set(ada.flatMap((n) => Object.keys(n.kapasitas_mw?.[kunci] || {})))].map(Number).sort((a, b) => a - b);
  return { tahun, seri: ada.map((n) => ({ iso: n.iso2, v: tahun.map((th) => angkaSah(n.kapasitas_mw?.[kunci]?.[th])) })) };
}

/* target RUED 2025 lawan realisasi: hanya provinsi berangka dua-duanya, kekurangan terbesar di atas; satu baris per provinsi (Perda pengganti yang bertarget menang) */
export function ruedBanding(rued) {
  const per = new Map();
  for (const r of rued || []) if (angkaSah(r.target) != null || !per.has(r.kode ?? r)) per.set(r.kode ?? r, r);
  const semua = [...per.values()], rows = semua.filter((r) => angkaSah(r.target) != null && angkaSah(r.realisasi) != null).sort((a, b) => a.realisasi - a.target - (b.realisasi - b.target));
  return { rows, total: semua.length, tanpaTarget: semua.filter((r) => angkaSah(r.target) == null).length, tanpaReal: semua.filter((r) => angkaSah(r.realisasi) == null).length, capai: rows.filter((r) => r.realisasi >= r.target).length };
}

export const SUMBER_LISTRIK = ["batubara", "gas", "minyak", "nuklir", "hidro", "surya", "angin", "bioenergi", "ebt_lain_termasuk_panas_bumi"];
/* bauran listrik per negara, urut batu bara; sumber tanpa angka tidak ikut */
export function bauranAsean(baris) {
  return (baris || []).map((n) => {
    const b = n.bauran_listrik_persen || {};
    return { iso3: n.iso3, th: b.batubara?.tahun ?? b.ebt_total?.tahun ?? null, batubara: angkaSah(b.batubara?.nilai), bagian: SUMBER_LISTRIK.flatMap((k) => (angkaSah(b[k]?.nilai) == null ? [] : [{ k, v: b[k].nilai }])) };
  }).filter((r) => r.batubara != null).sort((a, b) => b.batubara - a.batubara);
}

/* impor satu komponen per tahun (juta US$) dan pangsa mitra (156 = Tiongkok) */
export function imporTren(tahunan, komponen, mitra = 156) {
  return (tahunan || []).filter((r) => r.komponen === komponen && r.alir === "impor" && angkaSah(r.usd) != null).sort((a, b) => a.tahun - b.tahun).map((r) => {
    const m = (r.mitra || []).find((x) => x.kode === mitra);
    return { th: r.tahun, hs: r.hs, juta: r.usd / 1e6, pangsa: m && r.usd > 0 ? (m.usd / r.usd) * 100 : null };
  });
}

/* dokumen per tahun terbit: `awal` sampai tahun terakhir (tahun kosong = 0 dokumen), sebelumnya digabung */
export function perTahun(docs, awal = 2000) {
  const th = (docs || []).map((d) => Number((String(d.tanggal || "").match(/^\d{4}/) || [])[0])).filter(Boolean);
  const akhirTh = Math.max(awal - 1, ...th), kolom = [];
  for (let y = awal; y <= akhirTh; y++) kolom.push({ th: y, n: th.filter((v) => v === y).length });
  return { kolom, sebelum: th.filter((v) => v < awal).length, bertanggal: th.length, total: (docs || []).length };
}
/* semua tahun bernilai tertinggi (seri disebut semua) */
export function puncakTahun(kolom) {
  const n = Math.max(0, ...(kolom || []).map((x) => x.n));
  return { n, th: n ? kolom.filter((x) => x.n === n).map((x) => x.th) : [] };
}
export function perKepakaran(docs) {
  const m = new Map();
  for (const d of docs || []) for (const k of new Set(d.kepakaran || [])) m.set(k, (m.get(k) || 0) + 1);
  return [...m].map(([k, n]) => ({ k, n })).sort((a, b) => b.n - a.n || a.k.localeCompare(b.k));
}
