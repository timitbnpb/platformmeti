// Koreksi proyek yang ditulis tangan (data/proyek_koreksi.json) dan perapian nama hasil urai RUPTL.
// Dibaca pipa (data_energi.mjs untuk ruptl.json, proyek_terpadu.mjs untuk proyek.json dan daftar terpadu) supaya bangun ulang tidak mengembalikan kesalahan.
// Bentuk baris: {id, medan, nilai, sumber, tanggal, catatan}. medan: nama, status, mw, cod_rencana, cod_terbaru, tek, ragu, gabung_ke, beda (diputuskan bukan proyek ganda), lokasi, cek (dicek ulang tanpa kabar: {tanggal, sejak}), tambah, nilai_investasi, sumber (hanya menambah sumber bercatatan ke profil).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const bacaKoreksi = () => JSON.parse(fs.readFileSync(path.join(AKAR, 'data/proyek_koreksi.json'), 'utf8')).baris;

/** Sisa potongan tabel PDF di nama: teks halaman ikutan, angka kolom, kata berulang, kurung yang hilang. */
export function rapikanNama(n) {
  return String(n || '')
    .replace(/\s+(\d{3}\s+\.\s.*|\.\s.*|Jumlah\b.*|\d{1,3}(\.\d{3})*,\d+\b.*|\d{1,3}\.\d{3}\s+potensi\b.*)$/, '')
    .replace(/\s*\(COD \d{4}\)/i, '')
    .replace(/(?<![\p{L}\d])([\p{L}\d]{2,})(\s+\1(?![\p{L}\d]))+/giu, '$1')
    .replace(/^(\S+) (.+) \1$/, '$1 $2')
    .replace(/(?<!\()PLTS\+BESS\)/, '(PLTS+BESS)')
    .replace(/\s+i$/, '')
    .replace(/(?<=^PLT\S* .+?)(\s+n)?\s+Sulbag(sel|ut)$/, '')
    .trim();
}

// urutan kemajuan; ditunda dan dibatalkan tidak ikut diurutkan (kabar terakhir yang berlaku)
const MAJU = { rencana: 1, perizinan: 2, izin: 2, konstruksi: 3, beroperasi: 4 };
/** Status paling maju ditaruh di depan: layar membaca status[0]. */
export function urutkanStatus(status = []) {
  return status.every((s) => MAJU[s.nilai]) ? [...status].sort((a, b) => MAJU[b.nilai] - MAJU[a.nilai]) : status;
}

/** Terapkan koreksi ke baris proyek.json (mengubah di tempat, aman dijalankan berulang). Baris gabung tetap ada supaya /p/<id> terbuka. */
export function terapkanProyek(baris, koreksi) {
  const per = new Map(baris.map((p) => [p.id, p]));
  for (const p of baris) { const asli = p.nama; p.nama = rapikanNama(p.nama); delete p.cek; if (p.nama !== asli) p.nama_asal ??= asli; if (p.status) p.status = urutkanStatus(p.status); }
  for (const [i, k] of koreksi.entries()) {
    const p = per.get(k.id);
    if (!p) continue;
    const sid = `kor-${k.id}-${k.kunci || k.medan}`;
    if (k.sumber && ['status', 'mw', 'cod_rencana', 'cod_terbaru', 'sumber', 'nilai_investasi'].includes(k.medan) && !(p.sumber ||= []).some((s) => s.id === sid)) p.sumber.push({ id: sid, jenis: 'koreksi', url: k.sumber, tanggal: k.tanggal, tingkat_bukti: k.bukti || 'media', ...(k.catatan ? { catatan: k.catatan } : {}) });
    if (k.medan === 'nama') { if (p.nama !== k.nilai) p.nama_asal ??= p.nama; p.nama = k.nilai; }
    else if (k.medan === 'status') p.status = [{ nilai: k.nilai, sumber_id: sid }, ...(p.status || []).filter((s) => s.sumber_id !== sid)];
    else if (k.medan === 'mw') p.kapasitas = [{ nilai: k.nilai, satuan: p.kapasitas?.[0]?.satuan || 'MW', sumber_id: sid }];
    else if (k.medan === 'cod_rencana') p.cod_target = [{ nilai: k.nilai, sumber_id: sid }];
    else if (k.medan === 'cod_terbaru') p.cod_aktual = [{ nilai: k.nilai, sumber_id: sid }];
    else if (k.medan === 'nilai_investasi') p.nilai_investasi = [{ ...p.nilai_investasi?.[0], nilai: k.nilai, catatan: k.catatan }];
    else if (k.medan === 'tek') p.teknologi = k.nilai;
    else if (k.medan === 'ragu') p.ragu = k.nilai;
    else if (k.medan === 'cek') p.cek = k.nilai;
    else if (k.medan === 'gabung_ke') p.gabung_ke = k.nilai;
    else if (k.medan === 'lokasi' && p.lokasi) { p.lokasi.titik_asli ??= { lat: p.lokasi.lat, lng: p.lokasi.lng, presisi: p.lokasi.presisi }; Object.assign(p.lokasi, k.nilai); }
  }
  return baris;
}

/** Terapkan ke daftar terpadu: gabung dulu (asal dan id lama ikut ke baris yang dipertahankan), lalu isian. */
export function terapkanTerpadu(baris, koreksi) {
  for (const k of koreksi) if (k.medan === 'tambah' && !baris.some((r) => r.id === k.id)) baris.push({ id: k.id, profil: false, ...k.nilai, status_sumber: { jenis: 'koreksi', tanggal: k.tanggal, url: k.sumber }, url: k.sumber });
  // putusan berantai (A ke B, B ke C): A langsung dilebur ke sasaran akhir, apa pun urutan barisnya
  const ke = new Map(koreksi.filter((k) => k.medan === 'gabung_ke').map((k) => [k.id, k.nilai]));
  const ada = new Set(baris.map((r) => r.id));
  const akhir = (id, lewat) => { let t = ke.get(id); for (lewat = new Set([id, t]); ada.has(ke.get(t)) && !lewat.has(ke.get(t)); lewat.add(t)) t = ke.get(t); return t; };
  for (const k of koreksi) if (k.medan === 'gabung_ke') {
    const t = akhir(k.id), j = baris.findIndex((r) => r.id === k.id), a = baris.find((r) => r.id === t);
    if (j < 0 || !a) continue;
    const [b] = baris.splice(j, 1);
    for (const m of ['prov', 'prov_kode', 'pemilik', 'mw', 'cod_rencana', 'cod_terbaru', 'cod_jenis', 'gem_id']) if (a[m] == null && b[m] != null) a[m] = b[m];
    if (a.status === 'tidak-diketahui' && b.status !== 'tidak-diketahui') { a.status = b.status; a.status_sumber = b.status_sumber; }
    a.asal = [...new Set([...a.asal, ...b.asal])];
    a.id_kembar = [...new Set([...(a.id_kembar || []), b.id, ...(b.id_kembar || [])])];
  }
  const per = new Map(baris.map((r) => [r.id, r]));
  for (const r of baris) { r.nama = rapikanNama(r.nama); delete r.cek; } // cek hanya dari koreksi: tanda yang dihapus harus ikut hilang
  for (const k of koreksi) {
    const r = per.get(k.id);
    if (!r || ['gabung_ke', 'beda', 'tambah', 'sumber', 'nilai_investasi'].includes(k.medan)) continue;
    if (k.medan === 'status') { r.status = k.nilai; r.status_sumber = { jenis: 'koreksi', tanggal: k.tanggal, url: k.sumber }; }
    else if (k.medan === 'cod_terbaru') { r.cod_terbaru = k.nilai; r.cod_jenis = r.status === 'beroperasi' ? 'aktual' : 'perkiraan'; }
    else if (k.medan === 'lokasi') Object.assign(r, { prov: k.nilai.provinsi, prov_kode: k.nilai.prov_kode, lat: k.nilai.lat ?? null, lng: k.nilai.lng ?? null, presisi: k.nilai.presisi || 'provinsi' });
    else if (k.medan === 'ragu') { if (k.nilai) r.ragu = true; else delete r.ragu; }
    else r[k.medan] = k.nilai;
  }
  return baris;
}
