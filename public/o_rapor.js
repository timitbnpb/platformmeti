/* /o/<id>: data organisasi yang tercatat di berkas lain (TKDN, penyedia teknologi, proyek terpadu) dan rapor kelengkapan medan P19.
   Fungsi hitung murni (tanpa DOM) supaya bisa diuji; o.js yang memuat berkas dan memasang HTML. */
import { kanonik, agregat } from "./inti/agregat_proyek.js";

export const kunciNama = (s) => String(s || "").toLowerCase().replace(/\b(pt|cv|tbk|persero)\b|[^a-z0-9]/g, "");

/** Sertifikat TKDN (nama pabrikan atau id), merek dari penyedia teknologi, proyek terpadu milik organisasi. */
export function tertautOrg(o, { tkdn, penyedia, terpadu } = {}) {
  const nm = kunciNama(o.nama);
  const sert = (tkdn?.baris || []).filter((b) => (b.pabrikan_org_id ? b.pabrikan_org_id === o.id : kunciNama(b.pabrikan) === nm));
  const pn = (penyedia?.baris || []).find((b) => b.organisasi_id === o.id);
  const milik = kanonik(terpadu).filter((r) => r.pemilik?.org_id === o.id);
  const persen = sert.map((s) => s.tkdn_persen).filter(Number.isFinite);
  return { sert, merek: pn?.produk_merek || [], penyedia: pn || null, proyek: milik, agregat: agregat(milik), tkdnMaks: persen.length ? Math.max(...persen) : (pn?.sertifikasi?.tkdn_persen_terbaik ?? null) };
}

/** Medan P19. model_bisnis dan risiko belum punya kolom data, jadi selalu kosong. */
export function medanP19(o, x, { nProyek = 0, mw = 0, nPengurus = 0, nBerita = 0, nMitra = 0 } = {}) {
  const keu = (m) => (o.keuangan || []).some((k) => k.metrik === m && Number.isFinite(k.nilai));
  const L = o.lokasi || {}, K = o.kontak || x.penyedia?.kontak_kantor || {};
  return Object.entries({
    tahun_berdiri: o.tahun_berdiri, kantor: L.alamat || L.kota, induk: o.induk || o.keanggotaan?.length, direksi: nPengurus,
    bidang: o.kepakaran?.length, produk: x.sert.length || x.merek.length, proyek: nProyek || x.proyek.length, mw: mw || x.agregat.mw,
    pendapatan: keu("pendapatan"), laba: keu("laba bersih"), karyawan: o.karyawan?.nilai, sertifikat: x.sert.length || o.sertifikat?.length,
    tkdn: x.tkdnMaks !== null, mitra: nMitra, model_bisnis: o.model_bisnis, berita: nBerita, risiko: o.risiko,
    kontak: Object.values(K).some((v) => v?.length), situs: o.situs,
  }).map(([k, v]) => ({ k, ada: !!v }));
}

export const persenLengkap = (butir) => Math.round((butir.filter((b) => b.ada).length / butir.length) * 100);
