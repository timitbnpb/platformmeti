// Ringkasan bersumber untuk halaman regulasi, nuklir, dan program RUU (RANCANGAN-INDUK-100 butir 79, 80, 81).
// Masukan kurasi di data/rujukan_pasal/<nama>.json. Butir berpasal hanya lolos bila "kutip" benar ada di pasal itu pada teks
// peraturan di hukum/; tautan sumber diambil dari frontmatter teks tersebut. Pakai: node scripts/pipa/rujukan_pasal.mjs
import fs from 'node:fs';
import path from 'node:path';

const AKAR = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
export const BERKAS = { kewajiban_regulasi: 'kewajiban', nuklir_ringkas: 'butir', ruu_ebet: 'perubahan' };
const rata = (s) => s.replace(/\s+/g, ' ').trim();
const cari = (id) => {
  const [jenis] = id.split('-'), tahun = id.split('-').at(-1);
  return fs.readFileSync(path.join(AKAR, 'hukum', jenis, tahun, id + '.md'), 'utf-8');
};
/** Isi satu pasal di batang tubuh (tanpa Penjelasan); pasal null = seluruh teks (rumusan perubahan dalam lampiran). */
export function isiPasal(md, pasal) {
  if (pasal == null) return rata(md);
  const batang = md.split(/^## (?:Penjelasan|PENJELASAN)/m)[0];
  return rata(batang.split(/^(?=### )/m).filter((b) => b.startsWith(`### Pasal ${pasal}\n`)).join(' '));
}
export function rakit(nama, masuk, ambil = cari) {
  const kunci = BERKAS[nama];
  const baris = masuk[kunci].map(({ kutip, ...x }) => {
    if (!x.regulasi_id) return x; // butir dari halaman resmi: tautannya ditulis di data
    const md = ambil(x.regulasi_id);
    if (!kutip || !isiPasal(md, x.pasal).includes(rata(kutip))) throw new Error(`${nama}/${x.id}: kutipan tidak ada di ${x.regulasi_id} pasal ${x.pasal}`);
    const sumber = JSON.parse(/^sumber: (.*)$/m.exec(md)[1]);
    return { ...x, sumber_url: sumber.url };
  });
  for (const b of baris) if (!/^https:\/\//.test(b.sumber_url ?? '') || /antaranews/i.test(b.sumber_url)) throw new Error(`${nama}/${b.id}: sumber tidak sah`);
  return { ...masuk, jumlah: baris.length, [kunci]: baris };
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  for (const nama of Object.keys(BERKAS)) {
    const hasil = rakit(nama, JSON.parse(fs.readFileSync(path.join(AKAR, 'data/rujukan_pasal', nama + '.json'), 'utf-8')));
    fs.writeFileSync(path.join(AKAR, 'public/data', nama + '.json'), JSON.stringify(hasil, null, 1) + '\n');
    console.log(nama, hasil.jumlah);
  }
}
