// Profil surya dan angin per jam di tujuh sistem listrik, dari NASA POWER di AWS Open Data (zarr, CC BY 4.0) -> data/rekomendasi/7.json.
// Pakai: node scripts/panen/profil_jam.mjs [tahunAwal tahunAkhir]   (Node >= 22.15; tanpa kunci; /api/ NASA POWER dilarang robots.txt dan tidak dipakai)
// Beban Jawa-Bali (Zenodo, statis) dan sumbernya dipertahankan dari berkas yang sudah ada.
import { readFileSync, writeFileSync } from 'node:fs';
import { zstdDecompressSync } from 'node:zlib';

const B = 'https://nasa-power.s3.us-west-2.amazonaws.com';
const [Y0, Y1] = process.argv.slice(2).map(Number).concat([2021, 2025]).slice(0, 2);
const TAHUN = Array.from({ length: Y1 - Y0 + 1 }, (_, i) => Y0 + i);
const TITIK = [ // satu titik wakil per sistem; bukan rata-rata wilayah
  ['jawa-bali', 'Jawa-Bali (Karawang)', -6.30, 107.30, 'WIB', 7],
  ['sumatera', 'Sumatera (Palembang)', -2.99, 104.76, 'WIB', 7],
  ['kalbar', 'Khatulistiwa/Kalbar (Pontianak)', -0.03, 109.34, 'WIB', 7],
  ['kalseltengtim', 'Kalseltengtim (Banjarmasin)', -3.32, 114.59, 'WITA', 8],
  ['sulsel', 'Sulawesi bagian selatan (Jeneponto)', -5.60, 119.73, 'WITA', 8],
  ['ntt', 'Timor/NTT (Kupang)', -10.18, 123.61, 'WITA', 8],
  ['papua', 'Jayapura (Papua)', -2.53, 140.72, 'WIT', 9],
];

const jeda = (ms) => new Promise((r) => setTimeout(r, ms));
async function ambil(url) {
  await jeda(500);
  const r = await fetch(url, { headers: { 'User-Agent': 'METI-Network-research' }, signal: AbortSignal.timeout(180000) });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return Buffer.from(await r.arrayBuffer());
}

function lz4(s, n) {
  const d = Buffer.alloc(n);
  let i = 0, o = 0;
  const panjang = (l) => { if (l === 15) { let b; do { b = s[i++]; l += b; } while (b === 255); } return l; };
  while (i < s.length) {
    const t = s[i++], lit = panjang(t >> 4);
    s.copy(d, o, i, i + lit); i += lit; o += lit;
    if (i >= s.length) break;
    const off = s.readUInt16LE(i); i += 2;
    let m = panjang(t & 15) + 4;
    while (m--) { d[o] = d[o - off]; o++; }
  }
  return d;
}

// Blosc1: header 16 byte, daftar awal blok, tiap blok berisi 1 atau `ts` aliran.
function blosc(c) {
  const flags = c[2], ts = c[3], n = c.readUInt32LE(4), bs = c.readUInt32LE(8), codec = flags >> 5;
  if (flags & 2) return c.subarray(16, 16 + n);
  const out = Buffer.alloc(n), nb = Math.ceil(n / bs);
  for (let b = 0; b < nb; b++) {
    const len = Math.min(bs, n - b * bs);
    const split = !(flags & 16) && len === bs ? ts : 1;
    let p = c.readUInt32LE(16 + 4 * b);
    const bagian = [];
    for (let s = 0; s < split; s++) {
      const cs = c.readInt32LE(p), ds = len / split; p += 4;
      const d = c.subarray(p, p + cs); p += cs;
      bagian.push(cs === ds ? d : codec === 4 ? zstdDecompressSync(d) : codec === 1 ? lz4(d, ds) : (() => { throw new Error('codec ' + codec); })());
    }
    const x = Buffer.concat(bagian), y = out.subarray(b * bs, b * bs + len);
    const ne = Math.floor(len / ts);
    if ((flags & 1) && ts > 1) { // byte shuffle
      for (let j = 0; j < ts; j++) for (let i = 0; i < ne; i++) y[i * ts + j] = x[j * ne + i];
      x.copy(y, ne * ts, ne * ts);
    } else if (flags & 4) { // bit shuffle
      const m = ne - (ne % 8), baris = m / 8;
      for (let j = 0; j < ts; j++) for (let k = 0; k < 8; k++) {
        const awal = (j * 8 + k) * baris;
        for (let i = 0; i < m; i++) y[i * ts + j] |= ((x[awal + (i >> 3)] >> (i & 7)) & 1) << k;
      }
      x.copy(y, m * ts, m * ts);
    } else x.copy(y);
  }
  return out;
}

async function buka(sumber) {
  const akar = `${B}/${sumber}/temporal/power_${sumber}_hourly_temporal_utc.zarr`;
  const meta = JSON.parse(await ambil(`${akar}/.zmetadata`)).metadata;
  const satuDimensi = async (v, baca) => {
    const a = meta[`${v}/.zarray`], sep = a.dimension_separator || '.', hasil = [];
    for (let k = 0; k * a.chunks[0] < a.shape[0]; k++) {
      const d = blosc(await ambil(`${akar}/${v}/${k}`));
      for (let i = 0; i < a.chunks[0] && hasil.length < a.shape[0]; i++) hasil.push(baca(d, i * 8));
    }
    return hasil;
  };
  const lat = await satuDimensi('lat', (d, o) => d.readDoubleLE(o));
  const lon = await satuDimensi('lon', (d, o) => d.readDoubleLE(o));
  const waktu = await satuDimensi('time', (d, o) => Number(d.readBigInt64LE(o)));
  const epoch = Date.parse(meta['time/.zattrs'].units.replace('hours since ', '').replace(' ', 'T') + 'Z');
  const ms = waktu.map((h) => epoch + h * 3600e3);
  const cache = new Map();
  async function deret(v, iy, ix, dari, sampai) {
    const a = meta[`${v}/.zarray`], [ct, cy, cx] = a.chunks, sep = a.dimension_separator || '.';
    const f = a.filters[0], hasil = new Float64Array(sampai - dari);
    for (let k = Math.floor(dari / ct); k <= Math.floor((sampai - 1) / ct); k++) {
      const key = `${v}/${[k, Math.floor(iy / cy), Math.floor(ix / cx)].join(sep)}`;
      if (!cache.has(key)) cache.set(key, blosc(await ambil(`${akar}/${key}`)));
      const d = cache.get(key);
      for (let t = Math.max(dari, k * ct); t < Math.min(sampai, (k + 1) * ct); t++) {
        const e = d.readFloatLE(4 * (((t - k * ct) * cy + (iy % cy)) * cx + (ix % cx)));
        hasil[t - dari] = e / f.scale + f.offset;
      }
    }
    return hasil;
  }
  return { lat, lon, ms, deret };
}

const dekat = (arr, x) => arr.reduce((b, v, i) => (Math.abs(v - x) < Math.abs(arr[b] - x) ? i : b), 0);

async function profil(z, v, lat, lon, offset) {
  const iy = dekat(z.lat, lat), ix = dekat(z.lon, lon);
  const dari = z.ms.findIndex((t) => t + offset * 3600e3 >= Date.UTC(Y0, 0, 1));
  const sampai = z.ms.findIndex((t) => t + offset * 3600e3 >= Date.UTC(Y1 + 1, 0, 1));
  if (dari < 0 || sampai < 0) throw new Error(`${v}: rentang ${Y0}-${Y1} di luar data`);
  const x = await z.deret(v, iy, ix, dari, sampai);
  const j = Array.from({ length: 12 }, () => Array(24).fill(0)), n = j.map((r) => r.slice());
  let hilang = 0;
  x.forEach((val, i) => {
    if (!Number.isFinite(val) || val < 0) { hilang++; return; }
    const w = new Date(z.ms[dari + i] + offset * 3600e3), m = w.getUTCMonth(), h = w.getUTCHours();
    j[m][h] += val; n[m][h]++;
  });
  if (hilang > x.length * 0.02) throw new Error(`${v}: ${hilang}/${x.length} jam kosong`);
  return { rata: j.map((r, m) => r.map((s, h) => +(s / n[m][h]).toFixed(2))), hilang, sel: [z.lat[iy], z.lon[ix]] };
}

const berkas = new URL('../../data/rekomendasi/7.json', import.meta.url), lama = JSON.parse(readFileSync(berkas, 'utf8'));
const surya = await buka('syn1deg'), angin = await buka('merra2');
const setahun = (rata) => Array.from({ length: 24 }, (_, h) => +(rata.reduce((s, b) => s + b[h], 0) / 12).toFixed(2));
const baris = [];
for (const [id, tempat, lat, lon, zona, off] of TITIK) for (const [jenis, z, v, satuan] of [['surya', surya, 'ALLSKY_SFC_SW_DWN', 'W/m2'], ['angin', angin, 'WS50M', 'm/s']]) {
  const p = await profil(z, v, lat, lon, off);
  baris.push({ jenis, sistem: id, tempat, zona, satuan, tahun: `${Y0}-${Y1}`, jam: setahun(p.rata) });
}
const tanggal_ambil = new Date().toISOString().slice(0, 10), nasa = (id, nama, url) => ({ id, nama, url, tanggal_ambil, tingkat_bukti: 'resmi', lisensi: 'CC BY 4.0' });
writeFileSync(berkas, JSON.stringify({ no: 7, sumber: [
  nasa('nasa-syn1deg', 'NASA POWER, CERES SYN1deg per jam: radiasi datar, sel 1 x 1 derajat', `${B}/syn1deg/temporal/power_syn1deg_hourly_temporal_utc.zarr/.zmetadata`),
  nasa('nasa-merra2', 'NASA POWER, MERRA-2 per jam: angin 50 m, sel 0,5 x 0,625 derajat', `${B}/merra2/temporal/power_merra2_hourly_temporal_utc.zarr/.zmetadata`),
  ...lama.sumber.filter((s) => !s.id.startsWith('nasa-')),
], baris: [...lama.baris.filter((b) => b.jenis === 'beban'), ...baris] }) + '\n');
console.log(`profil jam: ${baris.length} deret, ${Y0}-${Y1}`);
