/* Status kesegaran dihitung dari umur SAAT TAMPIL, bukan dari nilai yang membeku di potret (murni, tanpa DOM).
   Menerima kesegaran.json (dataset[].dibangun, segar, basi) dan kesegaran_publik.json (baris[].tanggal_panen_terakhir, jadwal). */
import { umurHari } from "./umur.js";
const PUBLIK = { segar: "segar", perlu: "lambat", basi: "gagal" };
export function statusSegar(tgl, segar, basi = segar * 3, kini = new Date()) {
  const umur = umurHari(tgl, +new Date(kini)) ?? NaN; // tanggal WIB; tanggal tidak sah jatuh ke "basi"
  return { umur, status: umur <= segar ? "segar" : umur <= basi ? "perlu" : "basi" };
}
const hitung = (baris, awal) => baris.reduce((m, b) => (m[b.status]++, m), { ...awal });
export function segarkan(d, kini = new Date()) {
  if (d?.dataset) {
    const dataset = d.dataset.map((x) => ({ ...x, ...statusSegar(x.dibangun, x.segar, x.basi, kini) }));
    return { ...d, dataset, ringkas: hitung(dataset, { segar: 0, perlu: 0, basi: 0 }) };
  }
  if (!d?.baris) return d;
  const baris = d.baris.map((b) => {
    if (!b.tanggal_panen_terakhir || b.jadwal?.target_hari == null) return b;
    const s = statusSegar(b.tanggal_panen_terakhir, b.jadwal.target_hari, b.jadwal.basi_hari, kini);
    return { ...b, umur_hari: s.umur, status: PUBLIK[s.status] };
  });
  return { ...d, baris, ringkas: hitung(baris, { segar: 0, lambat: 0, gagal: 0 }) };
}
