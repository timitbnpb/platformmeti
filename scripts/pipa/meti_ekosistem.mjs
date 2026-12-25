#!/usr/bin/env node
// Lapisan ekosistem /meti-wilayah: organisasi di direktori dan LSP per provinsi ditulis ke data/meti-wilayah.json (provinsi[].eko). Bukan keanggotaan METI.
//   node scripts/pipa/meti_ekosistem.mjs
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { kodeProvinsi } from './_panen_umum.mjs';

const DIR = fileURLToPath(new URL('../../public/data/', import.meta.url));
const baca = (f) => JSON.parse(fs.readFileSync(DIR + f, 'utf8'));
export function ekosistem(organisasi, vokasi) {
  const m = new Map();
  const tambah = (kode, k) => { if (!kode) return; const e = m.get(kode) || { org: 0, lsp: 0 }; e[k]++; m.set(kode, e); };
  for (const o of organisasi.baris) if (o.lokasi?.provinsi) tambah(kodeProvinsi(o.lokasi.provinsi)?.kode, 'org');
  for (const l of vokasi.lsp) tambah(l.provinsi, 'lsp');
  return m;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const d = baca('meti-wilayah.json'), e = ekosistem(baca('organisasi.json'), baca('kerja_vokasi.json'));
  for (const p of d.provinsi) { if (e.has(p.kode)) p.eko = e.get(p.kode); else delete p.eko; }
  fs.writeFileSync(DIR + 'meti-wilayah.json', JSON.stringify(d, null, 1) + '\n');
  console.log('meti_ekosistem:', e.size, 'provinsi,', [...e.values()].reduce((a, x) => a + x.org, 0), 'organisasi');
}
