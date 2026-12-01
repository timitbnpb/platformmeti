// Deteksi lonjakan janggal sebelum potret ditulis (butir 59): bandingkan jumlah baris per berkas dan total angka ringkas
// dengan potret sebelumnya. Turun > 50% atau naik > 300% = peringatan ke status bot dan potret TIDAK ditimpa (kecuali PAKSA=1).
import fs from 'node:fs';
import path from 'node:path';
import { bacaStatus, tulisStatus, catat } from '../panen/_bot.mjs';

export const TURUN = 0.5, NAIK = 4;   // baru < 0.5 x lama, atau baru > 4 x lama (naik > 300%)
export const jumlahAngka = (o) => (typeof o === 'number' && Number.isFinite(o) ? o : o && typeof o === 'object' ? Object.values(o).reduce((s, v) => s + jumlahAngka(v), 0) : 0);
export const janggal = (lama, baru) => lama > 0 && (baru < lama * TURUN || baru > lama * NAIK);

// baru: { lapis: { nama: [baris] } }, ringkas: { lapis: objek ringkas }; lama dibaca dari dir/<lapis>/<nama>.json dan ringkas.json.
export function periksaLonjakan(dir, baru, ringkas) {
  const temuan = [], baca = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
  for (const [l, tabel] of Object.entries(baru)) {
    for (const [nama, baris] of Object.entries(tabel)) {
      const lama = baca(path.join(dir, l, nama + '.json'))?.jumlah;
      if (typeof lama === 'number' && janggal(lama, baris.length)) temuan.push(`${l}/${nama}: baris ${lama} -> ${baris.length}`);
    }
    const lr = baca(path.join(dir, l, 'ringkas.json'));
    if (lr && ringkas?.[l]) {
      const { lapis, dibangun_pada, ...isi } = lr;
      const a = jumlahAngka(isi), b = jumlahAngka(ringkas[l]);
      if (janggal(a, b)) temuan.push(`${l}/ringkas: total angka ${a} -> ${b}`);
    }
  }
  return temuan;
}

// Tulis hasil ke status bot (kode potret_lonjakan); mengembalikan true bila potret boleh ditulis.
export function gerbangLonjakan(temuan, { berkasStatus, kini, env = process.env }) {
  const st = bacaStatus(berkasStatus);
  if (!temuan.length) { if (st.potret_lonjakan) { catat(st, 'potret_lonjakan', 'ok', 'tanpa lonjakan', kini); tulisStatus(berkasStatus, st); } return true; }
  const paksa = env.PAKSA === '1';
  catat(st, 'potret_lonjakan', 'gagal', (paksa ? 'DIPAKSA: ' : 'DITAHAN: ') + temuan.join('; '), kini);
  tulisStatus(berkasStatus, st);
  return paksa;
}
