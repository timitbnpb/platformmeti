#!/usr/bin/env node
// Indeks pembuat: org_id dari data/alat/<id>.json (pembuat) ditulis ke data/alat.json (pembuat_org), supaya profil organisasi cukup memuat satu berkas.
//   node scripts/pipa/alat_pembuat.mjs
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const DIR = fileURLToPath(new URL('../../public/data/', import.meta.url));
const baca = (f) => JSON.parse(fs.readFileSync(DIR + f, 'utf8'));
export function pembuatOrg(alat) {
  const ids = [];
  JSON.stringify(alat.pembuat, (k, v) => { if (k === 'org_id' && v) ids.push(v); return v; });
  return [...new Set(ids)];
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const d = baca('alat.json');
  for (const b of d.baris) { const ids = pembuatOrg(baca(`alat/${b.id}.json`)); if (ids.length) b.pembuat_org = ids; else delete b.pembuat_org; }
  fs.writeFileSync(DIR + 'alat.json', JSON.stringify(d, null, 1) + '\n');
  console.log('alat_pembuat:', d.baris.filter((b) => b.pembuat_org).length, 'alat bertaut pembuat');
}
