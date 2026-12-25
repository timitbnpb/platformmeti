#!/usr/bin/env node
// public/data/uang_proyek.json: biaya per MW, harga jual listrik, dan pendana tiap proyek (Modul B, docs/perencanaan/uang-proyek/).
//   node scripts/pipa/uang_proyek.mjs [--tanggal=YYYY-MM-DD]   (offline; membaca public/data dan data/uang, menulis satu berkas)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { biayaPerMw, ringkasBiaya, keSen, MIN_CONTOH, BATAS_WAJAR } from '../../public/inti/uang_rumus.js';
import { patokanSen } from '../../public/lelang_hitung.js';

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const J = (f) => JSON.parse(fs.readFileSync(path.join(AKAR, f), 'utf8'));
/* Titik tengah katalog biaya_bangun.json untuk pembangkit skala jaringan; sampah menjadi listrik belum punya acuan. */
export const ACUAN = { surya: 'plts-utilitas-dunia', bayu: 'pltb-dunia', 'panas-bumi': 'pltp-indonesia', hidro: 'plta-dunia' };
// urutan pilih nilai: realisasi dan kontrak lebih kuat daripada rencana dan nota kesepahaman
const KUAT = { realisasi: 0, kontrak: 1, rencana: 2, mou: 3 };
const bulat = (x, d = 0) => (x == null ? null : Math.round(x * 10 ** d) / 10 ** d);

export function bangun(D, tanggal) {
  const kurs = Object.fromEntries(D.kurs.baris.map((k) => [k.tahun, k.rp_per_usd]));
  const skala = new Map(D.biaya.skala.map((s) => [s.id, s]));
  const acuan = Object.fromEntries(Object.entries(ACUAN).map(([tek, id]) => { const c = skala.get(id).capex_usd_kw; return [tek, { id, nama: skala.get(id).nama, rendah: c.rendah * 1e3, tengah: c.tengah * 1e3, tinggi: c.tinggi * 1e3, sumber_id: c.sumber_id, url: D.biaya.sumber.find((s) => s.id === c.sumber_id)?.url || null }]; }));
  const lingkup = new Map(D.lingkup.baris.map((l) => [l.id + '#' + l.indeks, l]));
  const profil = new Map(D.profil.baris.map((p) => [p.nama, p.id]));
  const rinci = new Map(D.proyek.baris.map((p) => [p.id, p]));
  // rujukan ke proyek yang sudah digabung diarahkan ke baris yang dipertahankan
  const induk = (id) => { let x = id, n = 0; while (rinci.get(x)?.gabung_ke && n++ < 5) x = rinci.get(x).gabung_ke; return x; };
  const dana = new Map();
  for (const d of D.pendanaan.pendanaan) if (d.proyek_id) {
    const id = induk(d.proyek_id);
    dana.set(id, [...(dana.get(id) || []), { id: d.id, nama: d.pemberi || d.nama, profil: profil.get(d.pemberi) || null, jenis: d.jenis || null, tahun: d.tahun ?? null, usd: d.nilai_usd ?? null, url: d.url || d.sumber_url || null }]);
  }
  const kandidat = new Map();
  for (const p of D.proyek.baris) for (const [indeks, v] of (p.nilai_investasi || []).entries()) {
    const l = lingkup.get(p.id + '#' + indeks), id = induk(p.id);
    if (l?.lingkup === 'bukan-biaya') continue; // pinjaman atau program, bukan biaya proyek
    const url = l?.sumber || p.sumber_isian?.nilai_investasi || p.sumber?.find((s) => s.id === v.sumber_id)?.url || null;
    if (url) kandidat.set(id, [...(kandidat.get(id) || []), { v, l, url }]);
  }
  const baris = [];
  for (const t of D.terpadu.baris) {
    const p = rinci.get(t.id) || {}, tek = p.teknologi || t.tek;
    const nilai = (kandidat.get(t.id) || []).sort((a, b) => (KUAT[a.l?.keadaan] ?? 4) - (KUAT[b.l?.keadaan] ?? 4) || (b.l?.tahun_nilai || 0) - (a.l?.tahun_nilai || 0));
    const ppa = p.harga_ppa, pendana = dana.get(t.id) || [];
    if (!tek || (!nilai.length && !ppa && !pendana.length)) continue;
    const r = { id: t.id, nama: t.nama, tek, status: t.status, prov: t.prov || null, prov_kode: t.prov_kode || null, mw: t.mw ?? null, tahun: null, investasi: null, usd: null, usd_per_mw: null, mw_lingkup: null, satuan_mw: null, lingkup: null, sifat: null, keadaan: null, sumber: null, lainnya: [], ppa: null, pendana };
    if (nilai.length) {
      const { v, l, url } = nilai[0];
      const h = biayaPerMw({ nilai: v.nilai, satuan: v.satuan, tahun: l?.tahun_nilai, mw: l?.mw, satuan_mw: l?.satuan_mw, lingkup: l?.lingkup, campur: l?.campur }, kurs, acuan[tek]?.tengah);
      Object.assign(r, { tahun: l?.tahun_nilai ?? null, investasi: { nilai: v.nilai, satuan: v.satuan, catatan: v.catatan || null }, usd: bulat(h.usd), usd_per_mw: bulat(h.usd_per_mw), mw_lingkup: l?.mw ?? null, satuan_mw: l?.satuan_mw || null, lingkup: l?.lingkup || null, sifat: l?.keadaan || null, keadaan: h.keadaan, sumber: url, lainnya: nilai.slice(1).filter((x) => x.v.nilai !== v.nilai || x.v.satuan !== v.satuan).map((x) => ({ nilai: x.v.nilai, satuan: x.v.satuan, catatan: x.v.catatan || null, sumber: x.url })) });
    }
    if (ppa && p.sumber_isian?.harga_ppa) {
      const b = patokanSen(D.peluang, tek, t.mw, t.prov_kode);
      r.ppa = { nilai: ppa.nilai, satuan: ppa.satuan, sen: bulat(keSen(ppa.nilai, ppa.satuan, ppa.tahun, kurs), 2), jenis: ppa.jenis, tahun: ppa.tahun ?? null, catatan: ppa.catatan || null, sumber: p.sumber_isian.harga_ppa, batas_sen: b ? bulat(b.sen, 2) : null };
    }
    baris.push(r);
  }
  baris.sort((a, b) => a.tek.localeCompare(b.tek) || (b.usd_per_mw || 0) - (a.usd_per_mw || 0) || a.id.localeCompare(b.id));
  return { lapis: 'publik', dibangun_pada: tanggal, jumlah: baris.length, metode: { min_contoh: MIN_CONTOH, batas_wajar: BATAS_WAJAR, kurs: 'rata-rata tahunan menurut tahun nilai' }, kurs_sumber: D.kurs.sumber, acuan, bpp_subsistem: D.bpp.baris, ringkas: ringkasBiaya(baris), baris };
}

export const muat = () => ({
  proyek: J('public/data/proyek.json'), terpadu: J('public/data/proyek_terpadu.json'), pendanaan: J('public/data/pendanaan.json'), profil: J('public/data/pendana_profil.json'),
  biaya: J('public/data/biaya_bangun.json'), peluang: J('public/data/peluang.json'), lingkup: J('data/uang/lingkup.json'), kurs: J('data/energi/kurs_tahunan.json'), bpp: J('data/uang/bpp_subsistem.json'),
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const tanggal = (process.argv.find((a) => a.startsWith('--tanggal=')) || '--tanggal=' + new Date().toISOString().slice(0, 10)).slice(10);
  const d = bangun(muat(), tanggal);
  fs.writeFileSync(path.join(AKAR, 'public/data/uang_proyek.json'), JSON.stringify(d));
  console.log(`uang_proyek.json: ${d.jumlah} proyek; ringkas ${JSON.stringify(d.ringkas)}`);
}
