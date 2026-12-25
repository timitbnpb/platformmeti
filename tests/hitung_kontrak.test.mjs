// Kontrak SEMUA alat yang ada di public/hitung/alat/ (docs/perencanaan/ALAT-HITUNG.md). Alat baru ikut diuji otomatis.
// Memakai public/data/hitung_asumsi.json; selama berkas itu belum ada, asumsi tiruan (nilai 10) dan kunci asumsi belum bisa diperiksa.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { TAHAP, ANGKA, buatD, nilaiAwal, jalankan, periksa } from "../public/hitung/nalar.js";

const P = new URL("../public/", import.meta.url);
const J = (f) => JSON.parse(readFileSync(new URL(f, P), "utf8"));
const umum = J("data/hitung/_umum.json");
const adaAsumsi = existsSync(new URL("data/hitung_asumsi.json", P));
const tiruan = { nilai: 10, rendah: 8, tinggi: 12, tingkat_bukti: "hipotesis" };
// nilai tiruan yang masuk rentang isian; kunci lain jatuh ke tiruan umum
const contoh = { plts_rumah_harga_kwp: 15000000, plts_rumah_om_persen: 1, plts_rumah_pakai_sendiri: 70, plts_umur: 25, plts_luas_per_kwp: 6, plts_rasio_dc_ac: 1.2, plts_degradasi: 0.5, tarif_r1_rumah: 1445, baterai_harga_kwh: 7000000, baterai_dod: 80, baterai_efisiensi: 90, baterai_umur: 10, bunga_bank: 11, faktor_emisi_grid: 0.8 };
const berkas = adaAsumsi ? J("data/hitung_asumsi.json") : { sumber: [], asumsi: new Proxy({}, { get: (_, k) => (k in contoh ? { nilai: contoh[k], rendah: contoh[k], tinggi: contoh[k], tingkat_bukti: "hipotesis" } : tiruan) }) };
const JENIS = new Set([...ANGKA, "pilihan", "provinsi", "saklar", "bulanan"]);
const BENTUK = new Set(["garis", "kolom", "batang", "tumpuk", "donat", "air-terjun"]);

function acak(benih) { return () => ((benih = (benih * 1103515245 + 12345) % 2147483648) / 2147483648); }
function masukanAcak(alat, data, r) {
  const m = {};
  for (const i of alat.isian) {
    const antara = () => i.min + r() * (i.maks - i.min);
    if (ANGKA.has(i.jenis)) m[i.id] = r() < 0.05 ? i.min : r() < 0.05 ? i.maks : antara();
    else if (i.jenis === "pilihan") m[i.id] = i.pilihan[Math.floor(r() * i.pilihan.length)];
    else if (i.jenis === "saklar") m[i.id] = r() < 0.5;
    else if (i.jenis === "provinsi") m[i.id] = data.potensi_atlas.baris[Math.floor(r() * 38)].kode;
    else m[i.id] = Array.from({ length: 12 }, () => (i.min ?? 0) + r() * ((i.maks ?? 100) - (i.min ?? 0)));
  }
  return m;
}
/** Tidak ada NaN/Infinity/undefined di mana pun pada hasil. */
function bersih(v, jalur) {
  assert.notEqual(v, undefined, jalur);
  if (typeof v === "number") assert.ok(Number.isFinite(v), `${jalur} = ${v}`);
  else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) bersih(x, `${jalur}.${k}`);
}

const DAFTAR = readdirSync(new URL("hitung/alat/", P)).filter((f) => f.endsWith(".js"));
for (const f of DAFTAR) {
  const id = f.slice(0, -3);
  test(`kontrak alat: ${id}`, async () => {
    const { alat } = await import(new URL("hitung/alat/" + f, P));
    const teks = J(`data/hitung/${id}.json`);
    assert.equal(alat.id, id);
    assert.ok(["atap", "pembangkit", "bio", "sistem", "pakai", "uang"].includes(alat.kelompok));
    assert.ok(alat.untuk.length && alat.tujuan.length && alat.isian.length);
    assert.deepEqual(Object.keys(teks.id).sort(), Object.keys(teks.en).sort(), "kunci id = en");
    assert.ok(!/[\u2013\u2014]/.test(JSON.stringify(teks)), "tanpa em dash");
    const ada = (k) => assert.ok((teks.id[k] ?? umum.id[k]) && (teks.en[k] ?? umum.en[k]), `${id}: teks ${k}`);

    const data = {};
    for (const n of new Set([...(alat.data || []), "potensi_atlas"])) data[n] = J(`data/${n}.json`);
    const D = buatD(data, berkas);
    assert.equal(new Set(alat.isian.map((i) => i.id)).size, alat.isian.length, "id isian unik");
    for (const i of alat.isian) {
      assert.ok(TAHAP.includes(i.tahap) && JENIS.has(i.jenis), i.id);
      if (ANGKA.has(i.jenis)) assert.ok(i.min < i.maks, i.id);
      ada("isian." + i.id);
      ada("bantu." + i.id);
      for (const p of i.pilihan || []) ada(`pilihan.${i.id}.${p}`);
    }
    for (const b of alat.batas || []) assert.ok(alat.isian.some((i) => i.id === b), "batas " + b);

    const { m, info } = nilaiAwal(alat, D);
    for (const i of alat.isian) {
      assert.ok(info[i.id] && m[i.id] !== undefined, "asal " + i.id);
      const s = info[i.id].sumber;
      if (s && adaAsumsi) assert.ok(D.sumber(s) || data[s], `${i.id}: sumber ${s} tidak dikenal`);
    }
    assert.deepEqual(periksa(alat, m), [], "nilai awal di dalam rentang");

    const cek = (h, masukan) => {
      assert.ok(h.utama.length >= 3 && h.utama.length <= 5, "utama 3..5");
      bersih({ ...h, utama: h.utama.filter((u) => u.nilai !== null), ukuran: Object.fromEntries(Object.entries(h.ukuran || {}).filter(([, v]) => v !== null)) }, id);
      for (const u of h.utama) { ada("hasil." + u.id); assert.ok(u.satuan, "satuan " + u.id); }
      for (const r of h.rancangan || []) { ada("rancang." + r.id); if (r.ket) ada(r.ket); }
      for (const j of ["capex", "opex"]) if (h[j]) {
        assert.ok(Math.abs(h[j].total - h[j].baris.reduce((s, b) => s + b.nilai, 0)) <= Math.abs(h[j].total) * 1e-9 + 1, `${j}: total = jumlah baris`);
        for (const b of h[j].baris) { ada("biaya." + b.id); if (b.asumsi && adaAsumsi) assert.ok(berkas.asumsi[b.asumsi], "asumsi " + b.asumsi); }
      }
      if (h.arus) assert.equal(h.arus.kumulatif.length, h.arus.proyek.length);
      for (const g of h.grafik || []) {
        assert.ok(BENTUK.has(g.bentuk), g.bentuk);
        ada("grafik." + g.id);
        for (const s of g.seri) { ada("seri." + s.id); assert.equal(s.y.length, g.x.length, g.id); }
      }
      for (const p of h.peringatan || []) ada(p.kunci);
      for (const l of alat.lanjut?.(masukan, h) || []) { ada(l.alasan); assert.ok(umum.id[`alat.${l.alat}.nama`], l.alat); bersih(l.bawa, "bawa"); }
    };
    const awal = jalankan(alat, m, D);
    assert.deepEqual(awal.tolak, [], "nilai awal menghasilkan angka");
    cek(awal, m);

    const r = acak(20261225);
    let berangka = 0;
    for (let n = 0; n < 200; n++) {
      const mm = masukanAcak(alat, data, r), h = jalankan(alat, mm, D);
      if (h.tolak.length) { for (const t of h.tolak) ada(t.kunci); continue; }
      cek(h, mm);
      berangka++;
    }
    assert.ok(berangka > 20, `hanya ${berangka}/200 masukan menghasilkan angka`);

    for (const i of alat.isian.filter((x) => ANGKA.has(x.jenis) && (!x.tampil || x.tampil(m)))) for (const v of [i.min - 1, i.maks + 1, NaN]) {
      assert.ok(jalankan(alat, { ...m, [i.id]: v }, D).tolak.length, `${i.id}=${v} harus ditolak`);
    }
  });
}
