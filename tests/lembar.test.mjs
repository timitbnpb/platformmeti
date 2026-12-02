// G45-1203, bagian data: tiap angka di lembar fakta punya sumber dan tanggal, dan tanda EST konsisten.
// Bagian layar: teks yang disalin dibangun dari butir yang sama dengan kartu (public/inti/lembar_teks.js), jadi identik dengan tampilan.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const d = JSON.parse(fs.readFileSync(new URL('../public/data/lembar_fakta.json', import.meta.url), 'utf8'));

test('tidak ada angka tanpa sumber, tanggal, dan tingkat bukti', () => {
  assert.ok(d.lembar.length > 0 && d.meta.jumlah === d.lembar.length);
  let n = 0;
  for (const l of d.lembar) for (const a of l.angka) {
    n++;
    assert.ok(a.sumber?.nama && a.sumber?.url, `${l.ref}/${a.id}: sumber`);
    assert.match(a.tanggal ?? '', /^\d{4}-\d{2}-\d{2}$/, `${l.ref}/${a.id}: tanggal`);
    assert.ok(a.tingkat_bukti, `${l.ref}/${a.id}: tingkat bukti`);
  }
  assert.ok(n > 300);
});

test('tanda EST konsisten: angka turunan platform = est dengan cara; angka bersumber langsung bukan est', () => {
  for (const l of d.lembar) for (const a of l.angka) {
    const w = `${l.ref}/${a.id}`;
    if (a.tingkat_bukti === 'turunan') assert.equal(a.est, true, w + ' turunan harus est');
    if (a.est) assert.ok(a.cara.id && a.cara.en, w + ' est tanpa cara');
    else assert.ok(['resmi', 'kajian', 'via-pihak-ketiga', 'media', 'kata-pihak', 'cuplikan'].includes(a.tingkat_bukti), w);
  }
});

test('angka via-pihak-ketiga tetap berlabel itu; tahun data (bukan tahun target) dan tanggal sumber tidak melampaui tanggal beku', () => {
  const tahunBeku = +d.dibangun_pada.slice(0, 4);
  for (const l of d.lembar) {
    assert.equal(l.tanggal_beku, d.dibangun_pada);
    for (const a of l.angka) {
      if (a.tahun != null && !a.id.startsWith('target_')) assert.ok(a.tahun <= tahunBeku, `${l.ref}/${a.id}: tahun ${a.tahun}`);
      assert.ok(a.tanggal <= d.dibangun_pada, `${l.ref}/${a.id}: tanggal sumber setelah tanggal beku`);
    }
  }
  const pend = d.lembar.find((l) => l.jenis === 'provinsi').angka.find((a) => a.id === 'penduduk');
  assert.equal(pend.tingkat_bukti, 'via-pihak-ketiga');
});

// G45-1203 bagian layar. Layar menyalin textContent blok kutipan; blok itu = teksSalin(), dan kartu = butirLembar() dengan pemformat yang sama.
test('teks salin identik dengan tampilan: tiap kartu (label, nilai, sumber, tanggal) muncul utuh di teks, EST hanya pada angka est', async () => {
  const { butirLembar, teksSalin } = await import('../public/inti/lembar_teks.js');
  const id = JSON.parse(fs.readFileSync(new URL('../public/i18n/id.json', import.meta.url), 'utf8'));
  const isi = (s, p) => s.replace(/\{(\w+)\}/g, (_, k) => p[k]);
  for (const b of ['id', 'en']) {
    const f = { angka: (n, { desimal }) => n.toFixed(desimal), tanggal: (x) => x, satuan: (x, bh) => id[`lb.sat.${bh}.${x}`] ?? x, kata: (k, p) => isi(id[`lb.kutip.${b}.${k}`], p) };
    for (const l of d.lembar) {
      const butir = butirLembar(l, b, f), teks = teksSalin(l, b, f, 'https://contoh.example/lembar?j=' + l.ref), baris = teks.split('\n');
      assert.equal(baris.length, butir.length + 2, l.ref + ': satu baris per kartu, ditambah judul dan kutipan');
      butir.forEach((x, i) => {
        for (const bagian of [x.label, x.nilai, x.sumber, x.tanggal]) assert.ok(bagian && baris[i + 1].includes(bagian), `${l.ref}/${x.id} (${b}): "${bagian}" tidak ada di teks salin`);
        assert.equal(baris[i + 1].includes('EST'), x.est, `${l.ref}/${x.id}: tanda EST`);
        if (x.est) assert.ok(baris[i + 1].includes(x.cara), `${l.ref}/${x.id}: cara hitung EST`);
      });
      assert.ok(baris[0].includes(l.tanggal_beku) && baris.at(-1).includes('/lembar?j=' + l.ref), l.ref + ': tanggal beku dan alamat');
    }
  }
});
