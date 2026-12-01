// Jalur naik umum: SATU D1 lokal nyata naik bertahap 0001..N. Baris contoh (fiktif) ditanam di awal, lalu tiap migrasi
// diterapkan satu per satu: tidak boleh galat, jumlah baris tiap tabel yang sudah ada tidak boleh berkurang
// (kecuali pengecualian berkomentar), dan pemeriksaan kunci asing harus bersih sesudahnya.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buatEnv, pecahSql } from './_bantu.mjs';

// Pengecualian: migrasi yang SENGAJA mengurangi/menghapus baris pada tabel tertentu. Isi hanya dengan alasan tertulis.
const KECUALI = {
  // '0000_contoh.sql': { tabel: 'alasan' },
};

let DB, tutup;
const berkas = fs.readdirSync('migrations').filter((f) => f.endsWith('.sql')).sort();
const semua = async (q, ...p) => (await DB.prepare(q).bind(...p).all()).results;
const ok = (q, ...p) => DB.prepare(q).bind(...p).run();
const hex = (n) => 'b'.repeat(n);
const hitung = async () => {
  const out = {};
  const tabel = await semua("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '%\\_cari%' ESCAPE '\\' AND sql NOT LIKE 'CREATE VIRTUAL%'");
  if (!tabel.length) return out;
  const hasil = await DB.batch(tabel.map(({ name }) => DB.prepare(`SELECT COUNT(*) AS n FROM "${name}"`)));   // satu perjalanan, bukan satu per tabel
  tabel.forEach(({ name }, i) => { out[name] = hasil[i].results[0].n; });
  return out;
};
const jalan = async (f) => { for (const s of pecahSql(fs.readFileSync(`migrations/${f}`, 'utf8'))) await DB.prepare(s).run(); };

before(async () => {
  ({ env: { DB }, tutup } = await buatEnv({ migrasi: false }));
  await DB.exec('PRAGMA foreign_keys = ON');
});
after(async () => tutup?.());

test('naik bertahap 0001..N dengan baris contoh: tanpa galat, tanpa baris hilang', async () => {
  assert.ok(berkas.length >= 43, 'hanya ' + berkas.length + ' migrasi terbaca');
  for (let i = 0; i < berkas.length; i++) {
    const f = berkas[i];
    const sebelum = await hitung();
    await jalan(f);
    if (i === 0) await ok("INSERT INTO akun (surel,nama,peran,status,garam,sandi,iterasi) VALUES ('s@example.org','S','super','aktif',?,?,100000)", hex(32), hex(64));
    if (i === 5) { // sesudah 0006: skema entitas lama, sama dengan tests/migrasi-0007.test.mjs
      await ok("INSERT INTO sumber (url,domain,jenis,diperiksa) VALUES ('https://example.org/a','example.org','media','2026-11-01')");
      await ok("INSERT INTO sesi (id_hash,akun_id,dibuat,sampai) VALUES (?,1,100,200)", hex(64));
      for (const s of ['aa', 'bb']) await ok("INSERT INTO entitas (kunci,slug,jenis,nama,sumber_id) VALUES (?,?,'lembaga',?,1)", `lembaga:${s}`, s, `Rumah Surya ${s}`);
      await ok("INSERT INTO alias (entitas_id,nama,norm) VALUES (1,'Nama Lain','nama lain')");
      await ok("INSERT INTO label (entitas_id,jenis,nilai) VALUES (1,'sektor','surya')");
      await ok("INSERT INTO fakta (entitas_id,kunci,nilai_teks,per_tanggal,tingkat_bukti,sumber_id) VALUES (1,'situs','x','2026-11-01','cuplikan',1)");
    }
    const sesudah = await hitung();
    const kurang = Object.keys(sebelum).filter((t) => (sesudah[t] ?? -1) < sebelum[t] && !(KECUALI[f] && t in KECUALI[f]));
    assert.deepEqual(kurang.map((t) => `${t}: ${sebelum[t]} -> ${sesudah[t] ?? 'hilang'}`), [], `${f} menghilangkan baris`);
    assert.deepEqual(await semua('SELECT * FROM pragma_foreign_key_check'), [], `${f} merusak kunci asing`);
  }
  const akhir = await hitung();
  assert.ok(akhir.akun >= 1 && akhir.entitas >= 2, 'baris contoh harus bertahan sampai migrasi terakhir');
});
