// Catatan kerja internal tidak boleh tampil di teks antarmuka atau data (E-38).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DILARANG = /unduhan pemilik|aturan panen|panen dihentikan|repo ini|plts_atap_hitung|\bpj_\d/i;

test('teks antarmuka id, en, zh tidak memuat catatan kerja internal', () => {
  for (const bahasa of ['id', 'en', 'zh']) {
    const teks = JSON.parse(fs.readFileSync(path.join(R, 'public/i18n', bahasa + '.json'), 'utf8'));
    assert.deepEqual(Object.entries(teks).filter(([, v]) => DILARANG.test(v)).map(([k]) => k), [], bahasa);
  }
});

// Kolom data yang tampil di layar. Huruf besar dan kecil diabaikan, kecuali PEMILIK (kata biasa "pemilik" sah).
const KOLOM = new Set(['celah', 'catatan', 'alasan', 'keterangan', 'metode', 'batas', 'uraian']);
const CATATAN_KERJA = [
  /belum diverifikasi oleh|perlu ditinjau|\bTODO\b|unduhan pemilik|unduhan manual|diunduh pemilik|diambil pemilik|butuh pemilik|daftar pemilik/i,
  /(?<![\d.,])403(?!\d|[.,]\d)|\bHTTP \d{3}|CAPTCHA|\brobots\b|\bbot\b|\bUA\b|untuk kurator/i,
  /\bskrip\b|\bscripts\/|\bpipa (data|panen)\b|\brepo\b|(?<!\b(?:hasil|musim|gagal|pasca|sisa|saat|sesudah|setelah|masa) )\b\w*panen(an)?\b(?! (?:padi|raya|sawit|jagung|hujan|air))|\bkorpus\b/i,
  /[\w-]+\.(json|jsonl|mjs|py|md)\b|public\/(data|geo)|data-panen|poskokarhutla|sistem.pabrik|pangantara|gemah.ripah|\bG45-|\bM\d\.\d\b|\bT0\b/i,
  /\bPEMILIK\b/,
  /pdftotext|WebFetch|perlu_tinjau|\bSPA\b|_\*\.json|due to timeout/i,
];
// topik, cari, istilah, dan himpunan yang dijaga uji pembangunnya sendiri
const LEWAT = /^(topik|cari|istilah)\/|^(proyek|pasar|pendanaan|angka_kunci|kebijakan_info|regulasi)/;

test('kolom tampil di public/data tidak memuat catatan kerja internal', () => {
  const ada = [];
  const cek = (n, tampil, berkas) => {
    if (typeof n === 'string') { if (tampil && n.includes(' ') && CATATAN_KERJA.some((p) => p.test(n))) ada.push(berkas + ': ' + n.slice(0, 120)); return; }
    if (Array.isArray(n)) return n.forEach((x) => cek(x, tampil, berkas));
    if (n && typeof n === 'object') for (const [k, v] of Object.entries(n)) cek(v, tampil || KOLOM.has(k) || KOLOM.has(k.split('_')[0]), berkas);
  };
  const jalan = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name), rel = path.relative(path.join(R, 'public/data'), p);
      if (e.isDirectory()) jalan(p);
      else if (p.endsWith('.json') && !LEWAT.test(rel)) cek(JSON.parse(fs.readFileSync(p, 'utf8')), false, rel);
    }
  };
  jalan(path.join(R, 'public/data'));
  assert.deepEqual(ada.slice(0, 20), [], ada.length + ' kalimat');
});
