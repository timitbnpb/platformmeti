/* Model murni lembar lengkap per energi (LEMBAR-LENGKAP.md bagian 3): dua belas bagian, urutan tetap. Tanpa DOM dan tanpa kamus,
   supaya bisa diuji di Node; rupa di /topik_lembar.js. Bagian tanpa data membawa ada:false. */
import { kanonik, aktif, agregat } from "./agregat_proyek.js";

export const ENERGI = ["surya", "bayu", "hidro", "panas-bumi", "bioenergi", "sampah-energi", "penyimpanan", "hidrogen", "energi-laut", "efisiensi", "nuklir"];
export const BAGIAN = ["kenapa", "teknologi", "riset", "integrasi", "pemain", "biaya", "dampak", "risiko", "rantai", "potensi", "kerjasama", "sumber"];
export const kunci = (id) => id.replace(/-/g, "_");

/* kode teknologi di berkas lain: null berarti berkas itu tidak memuat energi ini */
const PROYEK = { surya: "surya", bayu: "bayu", hidro: "hidro", "panas-bumi": "panas-bumi", bioenergi: "bioenergi", "sampah-energi": "biomassa-sampah", penyimpanan: "penyimpanan", nuklir: "nuklir" };
const ARAH = { surya: "surya", bayu: "angin", hidro: "hidro", "panas-bumi": "panas-bumi", bioenergi: "bioenergi", "energi-laut": "energi-laut", nuklir: "nuklir" };
const INOVASI = { ...PROYEK, hidrogen: "hidrogen", efisiensi: "efisiensi", "energi-laut": "laut" };
const TKDN = { surya: ["modul_surya", "inverter"], bayu: ["turbin"], penyimpanan: ["baterai"] };
/* belum punya angka terpasang di naskah: angka utamanya potensi atau rencana, jadi ditandai */
const BELUM_TERPASANG = ["energi-laut", "nuklir", "penyimpanan"];
const BUKTI = ["resmi", "kajian", "media"];
const tahun = (x) => String(x || "").slice(0, 4);
const SIAP = ["dikomersialkan", "terpasang"], UJI = ["uji lapangan", "purwarupa"];

export const adaBab = (n, { naskah, dasar }) => !!naskah?.bab?.[n] || (n === 9 && !!dasar.pemain?.length) || (n === 10 && !!dasar.proyek);

const hitungKelas = (baris) => baris.reduce((m, r) => (r.kelas ? { ...m, [r.kelas]: (m[r.kelas] || 0) + 1 } : m), {});
const median = (a) => { const s = a.toSorted((x, y) => x - y), i = s.length >> 1; return s.length % 2 ? s[i] : (s[i - 1] + s[i]) / 2; };

/** angka lintas energi untuk satu kelompok butir: [{id, a, b, v}] dari butir pertama yang satuannya cocok */
export const lintas = (lembar, bag, satuan) => ENERGI.flatMap((id) => {
  const x = lembar.energi[kunci(id)]?.[bag]?.find((y) => y.angka && satuan.includes(y.angka.satuan));
  if (!x) return [];
  const [a, b] = x.rentang || [x.angka.nilai, x.angka.nilai];
  return [{ id, a, b, v: x.angka.nilai }];
});

/** D: {lembar, potensi, naskah, dasar, terpadu, inovasi, arah, risiko, macet, tkdn, finansial} */
export function lembarModel(id, D) {
  const e = D.lembar.energi[kunci(id)] || {}, butir = (k) => e[k] || [];
  const cek = { naskah: D.naskah, dasar: D.dasar };
  const bab = (...n) => n.filter((x) => adaBab(x, cek));

  const tekP = PROYEK[id];
  const proyek = tekP && D.terpadu ? kanonik(D.terpadu).filter((r) => r.tek === tekP) : [];
  const jalan = proyek.filter(aktif);
  const inov = (D.inovasi?.inovasi || []).filter((x) => [x.sektor].flat().join(",").split(",").includes(INOVASI[id]));
  const irr = (D.finansial?.baris || []).filter((r) => r.tek === id && Number.isFinite(r.hasil?.irr)).map((r) => r.hasil.irr * 100);
  const risiko = tekP ? D.risiko?.per_tek?.[tekP] : null;
  const macet = tekP ? (D.macet?.baris || []).filter((r) => r.teknologi === tekP) : [];
  const sertifikat = TKDN[id] ? (D.tkdn?.baris || []).filter((r) => TKDN[id].includes(r.kategori)).length : 0;
  const arah = (D.arah?.potensi || []).find((x) => x.tek === ARAH[id]) || null;
  const kartu = (D.potensi?.butir || []).filter((x) => x.lembar === kunci(id));
  const teknologi = D.naskah?.bab?.["17"];
  const h = D.dasar.hitung || {};
  /* asal angka yang bukan butir: {nama | k (kunci kamus), url, tahun, bukti} */
  const naskahSumber = (k, bukti) => { const s = D.naskah?.sumber?.[k]; return s ? [{ nama: [s.judul, s.penerbit].filter(Boolean).join(", "), url: s.url, tahun: s.tahun, bukti: bukti || (BUKTI.includes(s.bukti) ? s.bukti : "turunan") }] : []; };
  const berkas = (k, f, d, bukti) => ({ k, url: `/data/${f}.json`, tahun: tahun(d?.dibangun_pada), bukti });
  const utama = D.naskah?.kunci?.find((k) => /terpasang|^kapasitas/i.test(k.label?.id)) || D.naskah?.kunci?.[0] || null;
  const siap = inov.filter((x) => SIAP.includes(x.status)).length, uji = inov.filter((x) => UJI.includes(x.status)).length;

  const isi = {
    kenapa: { butir: butir("kenapa"), bab: bab(4) },
    teknologi: { teks: teknologi?.paragraf?.[0] || null, rujukan: (teknologi?.sumber || []).flatMap((k) => naskahSumber(k)), bab: bab(17, 18) },
    riset: { siap, uji, karya: h.riset || 0, rujukan: [...(siap || uji ? [berkas("le.src.inovasi", "inovasi", D.inovasi, "turunan")] : []), ...(h.riset ? [berkas("le.src.topik", "topik/dasar-" + id, D.dasar, "turunan")] : [])], bab: bab(18) },
    integrasi: { utama, terpasang: !BELUM_TERPASANG.includes(id), rujukan: utama ? naskahSumber(utama.sumber, utama.est ? "turunan" : null) : [], butir: butir("integrasi"), lahan: butir("lahan_air"), bab: bab(7) },
    pemain: { agregat: jalan.length ? agregat(jalan) : null, lain: proyek.length - jalan.length, pemain: D.dasar.pemain?.length || 0, bab: bab(9, 10) },
    biaya: { irr: irr.length ? { n: irr.length, min: Math.min(...irr), tengah: median(irr), maks: Math.max(...irr) } : null, rujukan: irr.length ? (D.finansial.sumber || []).map((s) => ({ nama: s.judul, url: s.url, tahun: tahun(s.tanggal) })) : [], bab: bab(19, 25, 44) },
    dampak: { butir: butir("untung_tanggung"), bab: bab(27, 29) },
    risiko: { kelas: risiko?.kelas || null, nRisiko: risiko?.n || 0, macet: hitungKelas(macet), rujukan: [...(risiko?.kelas ? [berkas("le.src.risiko", "risiko_proyek", D.risiko)] : []), ...(macet.length ? [berkas("le.src.macet", "proyek_macet", D.macet)] : [])], bab: bab(40, 41, 43) },
    rantai: { sertifikat, kerja: butir("tenaga_kerja"), akhir: butir("akhir_pakai"), bab: bab(6, 28) },
    potensi: { arah, kartu, bab: bab(30, 31) },
    kerjasama: { organisasi: h.organisasi || 0, acara: h.acara || 0, bab: bab(23, 11, 14) },
    sumber: {},
  };
  const x = isi;
  const ada = {
    kenapa: x.kenapa.butir.length, teknologi: x.teknologi.teks || x.teknologi.bab.length, riset: x.riset.siap || x.riset.uji || x.riset.karya,
    integrasi: x.integrasi.utama || x.integrasi.butir.length || x.integrasi.lahan.length, pemain: x.pemain.agregat || x.pemain.pemain,
    biaya: x.biaya.irr || x.biaya.bab.length, dampak: x.dampak.butir.length, risiko: x.risiko.kelas || Object.keys(x.risiko.macet).length || x.risiko.bab.length,
    rantai: x.rantai.sertifikat || x.rantai.kerja.length || x.rantai.akhir.length, potensi: x.potensi.arah || x.potensi.kartu.length,
    kerjasama: x.kerjasama.organisasi || x.kerjasama.acara || x.kerjasama.bab.length, sumber: 1,
  };
  return BAGIAN.map((k, i) => ({ n: i + 1, k, ada: !!ada[k], ...isi[k] }));
}
