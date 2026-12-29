// REKOMENDASI-150 91: unduh data saya. Akun A hanya menerima barisnya sendiri; rahasia dan catatan internal tidak pernah ikut. D1 lokal nyata.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.js";
import { sha, acak } from "../src/util.js";
import { buatEnv, minta } from "./_bantu.mjs";

let env, tutup;
const orang = {};
const q = (s, ...a) => env.DB.prepare(s).bind(...a).run();
async function buat(n) {
  const id = (await q("INSERT INTO akun (surel, nama, peran, status, garam, sandi, iterasi, aktivasi_hash, aktivasi_sampai, telepon) VALUES (?, ?, 'anggota', 'aktif', ?, ?, 100000, ?, unixepoch() + 60, ?)",
    `${n}@uji.test`, `Orang ${n}`, "GARAM-RAHASIA".padEnd(32, "0"), "SANDI-RAHASIA".padEnd(64, "0"), `AKTIVASI-${n}`.padEnd(64, "0"), "081200000000")).meta.last_row_id;
  const token = acak(32);
  await q("INSERT INTO sesi (id_hash, akun_id, sampai) VALUES (?, ?, unixepoch() + 3600)", await sha(token), id);
  await q("INSERT INTO profil (akun_id, bio, privasi, foto_kunci) VALUES (?, ?, '{}', ?)", id, `bio-${n}`, `FOTOKUNCI-${n}`);
  await q("INSERT INTO ikuti (akun_id, jenis, ref) VALUES (?, 'proyek', ?)", id, `ref-${n}`);
  await q("INSERT INTO iuran_tagihan (nomor, anggota_id, akun_id, tahun, kategori, nominal, catatan, bukti_kunci) VALUES (?, ?, ?, 2026, 'individu', 100000, 'CATATAN-ADMIN', 'BUKTIKUNCI')", `TG-${n}`, `a-${n}`, id);
  await q("INSERT INTO pendaftaran (token_hash, jenis, status, nama, surel, hp, prov, setuju_pdp, catatan_admin, akun_id, diputus_pada) VALUES (?, 'individu', 'disetujui', ?, ?, '081200000001', '31', 1, 'CATATAN-ADMIN', ?, unixepoch())", `TOKEN-${n}`.padEnd(64, "0"), `daftar-${n}`, `${n}@uji.test`, id);
  await q("INSERT INTO akun_totp (akun_id, rahasia_enc, aktif, aktif_pada) VALUES (?, ?, 1, unixepoch())", id, "TOTP-RAHASIA".padEnd(60, "0"));
  orang[n] = { id, kue: "sesi=" + token };
}
before(async () => { ({ env, tutup } = await buatEnv()); await buat("aaa"); await buat("bbb"); });
after(() => tutup());
const unduh = (kue) => worker.fetch(minta("/api/profil/saya/unduh", { cookie: kue }), env, { waitUntil() {} });

test("tamu ditolak", async () => assert.equal((await unduh()).status, 401));

test("akun A hanya menerima barisnya sendiri, tanpa rahasia dan catatan internal", async () => {
  const r = await unduh(orang.aaa.kue);
  assert.equal(r.status, 200);
  assert.match(r.headers.get("content-disposition"), /attachment; filename="data-saya-meti\.json"/);
  assert.equal(r.headers.get("cache-control"), "private, no-store");
  const teks = await r.text(), d = JSON.parse(teks);
  assert.deepEqual(d.akun.map((x) => x.id), [orang.aaa.id]);
  assert.deepEqual([d.profil[0].bio, d.ikuti[0].ref, d.iuran_tagihan[0].nomor, d.pendaftaran[0].nama], ["bio-aaa", "ref-aaa", "TG-aaa", "daftar-aaa"]);
  assert.doesNotMatch(teks, /bbb|RAHASIA|CATATAN-ADMIN|KUNCI|AKTIVASI|TOKEN-|"(sandi|garam|iterasi|token_hash|aktivasi_hash|rahasia_enc|catatan_admin|diputus_oleh|foto_kunci|bukti_kunci|nonce)"/);
});

test("laju: lebih dari 5 kali sejam ditolak, akun lain tidak ikut kena", async () => {
  let s;
  for (let i = 0; i < 6; i++) s = (await unduh(orang.aaa.kue)).status;
  assert.equal(s, 429);
  assert.equal((await unduh(orang.bbb.kue)).status, 200);
});

test("unduh: koreksi ber-URL GEM dan isian GEM tetap berlisensi GEM; tanda cek yang dihapus ikut hilang", async () => {
  const { rataUnduh, LISENSI_GEM } = await import("../public/data_unduh.js");
  const { terapkanProyek, terapkanTerpadu } = await import("../scripts/pipa/proyek_koreksi.mjs");
  const [r] = rataUnduh("proyek.json", [{ status: [{ nilai: "beroperasi", sumber_id: "k" }], sumber: [{ id: "k", url: "https://www.gem.wiki/Darajat" }] }]);
  assert.equal(r.lisensi_sumber, LISENSI_GEM);
  const [u] = rataUnduh("proyek_terpadu.json", [{ url: "https://x.id", sumber_isian: { lat: "https://www.gem.wiki/A" } }]);
  assert.equal(u.lisensi, LISENSI_GEM);
  assert.equal(terapkanProyek([{ id: "a", nama: "A", cek: {} }], [])[0].cek, undefined);
  assert.equal(terapkanTerpadu([{ id: "a", nama: "A", cek: {} }], [])[0].cek, undefined);
});
