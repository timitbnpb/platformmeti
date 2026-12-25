// Kelola akun (0075): yang salah DITOLAK. worker.fetch utuh + D1 lokal nyata.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv, minta, ambilCookie } from "./_bantu.mjs";
import worker from "../src/worker.js";
import { sha, acak } from "../src/util.js";
import { hashSandi } from "../src/sandi.js";

let E, tutup;
const id = {}, sesi = {};
const SANDI = "sandi-lama-yang-panjang";
const q = (s, ...b) => E.DB.prepare(s).bind(...b);
const satu = (s, ...b) => q(s, ...b).first();
async function buat(k, peran, { status = "aktif", nama = k, prov = null } = {}) {
  const h = await hashSandi(SANDI);
  const ada = status === "menunggu" ? [null, null, null] : [h.garam, h.hash, h.iterasi];
  id[k] = (await q("INSERT INTO akun (surel, nama, peran, cakupan_prov, status, garam, sandi, iterasi) VALUES (?,?,?,?,?,?,?,?)", `${k}@uji.test`, nama, peran, prov, status, ...ada).run()).meta.last_row_id;
}
async function sesiBaru(k) {
  const token = acak(32);
  await q("INSERT INTO sesi (id_hash, akun_id, sampai) VALUES (?,?,?)", await sha(token), id[k], Math.floor(Date.now() / 1000) + 3600).run();
  sesi[k] = "sesi=" + token;
}
let ipn = 0;
async function panggil(jalur, metode, k, badan, opsi = {}) {
  const res = await worker.fetch(minta(jalur, { metode, badan, cookie: k ? sesi[k] : undefined, ip: `198.51.100.${++ipn % 250}`, ...opsi }), E, { waitUntil() {} });
  const t = await res.text();
  return { status: res.status, cache: res.headers.get("cache-control"), res, ...(t ? JSON.parse(t) : {}) };
}
const masuk = (surel, sandi) => panggil("/api/masuk", "POST", null, { surel, sandi });

before(async () => {
  ({ env: E, tutup } = await buatEnv());
  for (const [k, p] of [["anggota", "anggota"], ["anggota2", "anggota"], ["pengurus", "pengurus"], ["kurator", "kurator"], ["admin", "admin"], ["admin2", "admin"], ["super", "super"], ["super2", "super"]]) { await buat(k, p); await sesiBaru(k); }
  await buat("baru", "anggota", { status: "menunggu", nama: "Dr. Budi Santoso, M.T." });
  await buat("kembar", "anggota", { nama: "Budi Santoso" });
});
after(async () => { await tutup?.(); });

const KELOLA = (t) => [
  ["POST", `/api/admin/akun/${t}/sandi-sementara`, { alasan: "lupa sandi" }],
  ["PUT", `/api/admin/akun/${t}/surel`, { surel: "lain@uji.test", alasan: "salah ketik" }],
  ["POST", `/api/admin/akun/${t}/matikan-dua-langkah`, { alasan: "ponsel hilang" }],
  ["POST", `/api/admin/akun/${t}/aktivasi`, { alasan: "lupa sandi" }],
  ["PATCH", `/api/admin/akun/${t}`, { status: "nonaktif" }],
];

test("peran: tamu 401, non-admin 403; admin ditolak atas admin/super/diri; super ditolak atas diri", async () => {
  for (const [m, j, b] of KELOLA(id.anggota2)) {
    assert.equal((await panggil(j, m, null, b)).status, 401, j);
    for (const p of ["anggota", "pengurus", "kurator"]) assert.equal((await panggil(j, m, p, b)).status, 403, `${p} ${j}`);
  }
  for (const [pelaku, sasaran] of [["admin", "admin2"], ["admin", "super"], ["admin", "admin"], ["super", "super"]])
    for (const [m, j, b] of KELOLA(id[sasaran])) assert.equal((await panggil(j, m, pelaku, b)).status, 403, `${pelaku} -> ${sasaran} ${m} ${j}`);
  assert.equal((await panggil(`/api/admin/akun/${id.admin2}`, "PATCH", "admin", { peran: "anggota" })).status, 403, "admin tak menurunkan admin lain");
  const r = await satu("SELECT COUNT(*) AS n FROM akun WHERE status = 'aktif' AND surel IN ('admin@uji.test','admin2@uji.test','super@uji.test')");
  assert.equal(r.n, 3);
});

test("CSRF: tanpa x-pb atau Origin asing ditolak", async () => {
  for (const [m, j, b] of KELOLA(id.anggota2)) {
    assert.equal((await panggil(j, m, "admin", b, { header: { "x-pb": "0" } })).status, 403);
    assert.equal((await panggil(j, m, "admin", b, { origin: "https://jahat.example.org" })).status, 403);
  }
});

test("alasan wajib", async () => {
  for (const [m, j, b] of KELOLA(id.anggota2).slice(0, 4)) assert.equal((await panggil(j, m, "admin", { ...b, alasan: "  x " })).status, 422, j);
});

test("sandi sementara: acak, hanya hash, sekali tampil, sesi dicabut, wajib ganti, 72 jam", async () => {
  const r = await panggil(`/api/admin/akun/${id.anggota2}/sandi-sementara`, "POST", "admin", { alasan: "lupa sandi" });
  assert.equal(r.status, 200);
  assert.match(r.cache, /no-store/);
  assert.match(r.sandi, /^[a-km-np-zA-HJKMNP-Z2-9]{20}$/);
  assert.ok(Math.abs(r.berlaku_sampai - Date.now() / 1000 - 72 * 3600) < 60);
  const a = await satu("SELECT sandi, wajib_ganti FROM akun WHERE id = ?", id.anggota2);
  assert.equal(a.wajib_ganti, 1); assert.notEqual(a.sandi, r.sandi);
  assert.equal((await satu("SELECT COUNT(*) AS n FROM sesi WHERE akun_id = ?", id.anggota2)).n, 0);
  const jejak = JSON.stringify((await q("SELECT * FROM jejak").all()).results);
  assert.ok(!jejak.includes(r.sandi) && !jejak.includes(a.sandi));
  assert.ok(jejak.includes("sandi sementara: lupa sandi"));
  assert.equal((await masuk("anggota2@uji.test", SANDI)).status, 401, "sandi lama mati");
  const m = await masuk("anggota2@uji.test", r.sandi);
  assert.equal(m.status, 200); assert.equal(m.wajib_ganti, true);
  await q("UPDATE akun_sandi_sementara SET sampai = 1 WHERE akun_id = ?", id.anggota2).run();
  assert.equal((await masuk("anggota2@uji.test", r.sandi)).status, 401, "lewat 72 jam ditolak");
  await q("UPDATE akun_sandi_sementara SET sampai = 9999999999 WHERE akun_id = ?", id.anggota2).run();
  sesi.anggota2 = ambilCookie((await masuk("anggota2@uji.test", r.sandi)).res);
  assert.equal((await panggil("/api/ganti-sandi", "POST", "anggota2", { lama: r.sandi, baru: r.sandi })).status, 422, "sandi sementara tak boleh jadi sandi tetap");
  assert.equal((await satu("SELECT wajib_ganti FROM akun WHERE id = ?", id.anggota2)).wajib_ganti, 1);
  assert.ok(await satu("SELECT 1 AS x FROM akun_sandi_sementara WHERE akun_id = ?", id.anggota2), "batas 72 jam tetap berlaku");
  assert.equal((await panggil("/api/ganti-sandi", "POST", "anggota2", { lama: r.sandi, baru: SANDI })).status, 200);
  assert.equal(await satu("SELECT 1 AS x FROM akun_sandi_sementara WHERE akun_id = ?", id.anggota2), null, "trigger membersihkan");
});

test("super boleh atas admin lain", async () => {
  assert.equal((await panggil(`/api/admin/akun/${id.admin2}/sandi-sementara`, "POST", "super", { alasan: "lupa sandi" })).status, 200);
});

test("ganti surel oleh admin: validasi, ganda tak peka huruf, cabut sesi, tautan, Google; jejak tersamar", async () => {
  const j = `/api/admin/akun/${id.anggota2}/surel`;
  for (const surel of ["bukan-surel", "a@b"]) assert.equal((await panggil(j, "PUT", "admin", { surel, alasan: "salah ketik" })).status, 422);
  assert.equal((await panggil(j, "PUT", "admin", { surel: "ANGGOTA@UJI.TEST", alasan: "salah ketik" })).status, 409);
  await sesiBaru("anggota2");
  await q("UPDATE akun SET aktivasi_hash = ?, aktivasi_sampai = 9999999999 WHERE id = ?", "c".repeat(64), id.anggota2).run();
  await q("INSERT INTO akun_google (akun_id, sub) VALUES (?, 'sub-lama')", id.anggota2).run();
  assert.equal((await panggil(j, "PUT", "admin", { surel: "Anggota.Baru@Uji.test", alasan: "salah ketik" })).status, 200);
  const a = await satu("SELECT surel, aktivasi_hash FROM akun WHERE id = ?", id.anggota2);
  assert.deepEqual([a.surel, a.aktivasi_hash], ["anggota.baru@uji.test", null]);
  assert.equal((await satu("SELECT (SELECT COUNT(*) FROM sesi WHERE akun_id = ?1) + (SELECT COUNT(*) FROM akun_google WHERE akun_id = ?1) AS n", id.anggota2)).n, 0);
  const ke = (await satu("SELECT ke FROM jejak WHERE tabel = 'akun' ORDER BY id DESC LIMIT 1")).ke;
  assert.ok(ke.includes("ganti surel an***@u***.test") && !ke.includes("anggota.baru@"));
});

test("matikan dua langkah: hapus rahasia dan kode, beralasan; tak ada = 409", async () => {
  await q("INSERT INTO akun_totp (akun_id, rahasia_enc, aktif, aktif_pada) VALUES (?, ?, 1, 1)", id.anggota2, "r".repeat(60)).run();
  await q("INSERT INTO akun_totp_pulih (akun_id, kode_hash) VALUES (?, ?)", id.anggota2, "d".repeat(64)).run();
  const j = `/api/admin/akun/${id.anggota2}/matikan-dua-langkah`;
  assert.equal((await panggil(j, "POST", "admin", { alasan: "ponsel hilang" })).status, 200);
  assert.equal((await satu("SELECT (SELECT COUNT(*) FROM akun_totp) + (SELECT COUNT(*) FROM akun_totp_pulih) AS n")).n, 0);
  assert.equal((await panggil(j, "POST", "admin", { alasan: "ponsel hilang" })).status, 409);
});

test("aktifkan lagi: tanpa sandi kembali menunggu, bersandi jadi aktif", async () => {
  for (const [k, hasil] of [["baru", "menunggu"], ["anggota2", "aktif"]]) {
    assert.equal((await panggil(`/api/admin/akun/${id[k]}`, "PATCH", "admin", { status: "nonaktif" })).status, 200);
    assert.equal((await panggil(`/api/admin/akun/${id[k]}`, "PATCH", "admin", { status: "aktif" })).status, 200);
    assert.equal((await satu("SELECT status FROM akun WHERE id = ?", id[k])).status, hasil);
  }
});

test("daftar akun: hitungan chip, saring provinsi, urut daftar putih, total", async () => {
  await q("INSERT INTO profil (akun_id, kode_prov) VALUES (?, '32')", id.kembar).run();
  const r = await panggil("/api/admin/akun?peran=anggota&urut=nama", "GET", "admin");
  assert.equal(r.total, r.akun.length);
  assert.equal(r.hitungan.peran.admin, 2); assert.equal(r.hitungan.peran.super, undefined);
  assert.equal(r.hitungan.status.aktif + (r.hitungan.status.menunggu ?? 0), r.total);
  assert.deepEqual((await panggil("/api/admin/akun?provinsi=32", "GET", "admin")).akun.map((a) => a.id), [id.kembar]);
  for (const x of ["urut=sandi", "provinsi=xx", "peran=dewa"]) assert.equal((await panggil("/api/admin/akun?" + x, "GET", "admin")).status, 422, x);
});

test("pengajuan ganti surel: sandi wajib, satu aktif, putusan menurut peran, batas", async () => {
  await sesiBaru("anggota");
  const ajukan = (b) => panggil("/api/akun/ganti-surel", "POST", "anggota", { alasan: "pindah kantor", sandi: SANDI, surel: "pindah@uji.test", ...b });
  assert.equal((await ajukan({ sandi: "salah-sekali-banget" })).status, 401);
  assert.equal((await ajukan({ sandi: undefined })).status, 422);
  const r = await ajukan({});
  assert.equal(r.status, 201);
  assert.equal((await ajukan({})).status, 409, "satu aktif");
  assert.equal((await panggil("/api/admin/kotak", "GET", "admin")).hitung.gantisurel, 1);
  const j = `/api/admin/ganti-surel/${r.id}`;
  for (const p of ["anggota", "pengurus", "kurator"]) assert.equal((await panggil(j, "POST", p, { aksi: "setuju" })).status, 403);
  assert.equal((await panggil(j, "POST", "admin", { aksi: "tolak" })).status, 422, "tolak beralasan");
  assert.equal((await panggil(j, "POST", "admin", { aksi: "setuju" })).status, 200);
  assert.equal((await satu("SELECT surel FROM akun WHERE id = ?", id.anggota)).surel, "pindah@uji.test");
  assert.equal((await satu("SELECT COUNT(*) AS n FROM sesi WHERE akun_id = ?", id.anggota)).n, 0);
  assert.equal((await panggil(j, "POST", "admin", { aksi: "setuju" })).status, 409, "putus sekali");
  // pengajuan admin lain hanya diputus super
  const g = (await q("INSERT INTO ganti_surel (akun_id, surel_baru, alasan) VALUES (?, 'x@uji.test', 'alasan')", id.admin2).run()).meta.last_row_id;
  assert.equal((await panggil(`/api/admin/ganti-surel/${g}`, "POST", "admin", { aksi: "setuju" })).status, 403);
  // constraint dan trigger batas
  const sisip = (s) => q("INSERT INTO ganti_surel (akun_id, surel_baru, alasan, status, diputus_pada) VALUES (?, ?, 'alasan', ?, 1)", id.pengurus, s, "batal").run();
  await assert.rejects(q("INSERT INTO ganti_surel (akun_id, surel_baru, alasan) VALUES (?, 'bukan', 'alasan')", id.pengurus).run(), /CHECK/);
  for (let i = 0; i < 5; i++) await sisip(`p${i}@uji.test`);
  await assert.rejects(sisip("p5@uji.test"), /batas/);
});

test("riwayat masuk: berhasil dan gagal, tanpa IP mentah; akun super hanya super", async () => {
  await masuk("pindah@uji.test", "keliru-keliru-keliru");
  assert.equal((await masuk("pindah@uji.test", SANDI)).status, 200);
  const r = await panggil(`/api/admin/akun/${id.anggota}/riwayat-masuk`, "GET", "admin");
  assert.deepEqual([...new Set(r.baris.map((x) => x.hasil))].sort(), ["berhasil", "gagal"]);
  assert.ok(r.baris.every((x) => /^[0-9a-f]{8}$/.test(x.ip)));
  assert.ok(!JSON.stringify(r).includes("198.51"));
  assert.equal((await panggil(`/api/admin/akun/${id.super}/riwayat-masuk`, "GET", "admin")).status, 403);
  assert.equal((await panggil(`/api/admin/akun/${id.anggota}/riwayat-masuk`, "GET", "pengurus")).status, 403);
});

test("jejak: saring orang, aksi, tanggal, cari", async () => {
  const j = (s) => panggil("/api/admin/jejak?" + s, "GET", "admin");
  const r = await j(`orang=${id.admin}&aksi=ganti-sandi&cari=lupa`);
  assert.ok(r.total >= 1 && r.baris.every((x) => x.akun_id === id.admin && x.aksi === "ganti-sandi"));
  assert.equal((await j("sampai=2000-01-01")).total, 0);
  assert.ok((await j("dari=2000-01-01&orang=admin")).total >= 1);
  assert.equal((await j("cari=%25%25zz")).total, 0);
  assert.equal((await j("aksi=retas")).status, 422);
  assert.equal((await j("dari=kemarin")).status, 422);
});

test("usul surel METI: saran nama, bentrok, maks 50, hanya admin", async () => {
  await q("UPDATE akun SET status = 'aktif', garam = ?, sandi = ?, iterasi = 100000 WHERE id = ?", "a".repeat(32), "a".repeat(64), id.baru).run();
  const j = "/api/admin/surel-usul", badan = { akun_ids: [id.baru, id.kembar, 99999] };
  assert.equal((await panggil(j, "POST", "kurator", badan)).status, 403);
  assert.equal((await panggil(j, "POST", "admin", { akun_ids: Array.from({ length: 51 }, (_, i) => i + 1) })).status, 422);
  const p = await panggil(j, "POST", "admin", { ...badan, pratinjau: true });
  assert.deepEqual(p.usul.map((x) => x.nama), ["budi.santoso", "budi.santoso2"]);
  assert.equal((await satu("SELECT COUNT(*) AS n FROM surel_minta")).n, 0);
  const r = await panggil(j, "POST", "admin", badan);
  assert.equal(r.usul.length, 2); assert.deepEqual(r.dilewati, [{ akun_id: 99999, sebab: "tidak_ada" }]);
  assert.deepEqual((await panggil(j, "POST", "admin", badan)).dilewati.map((x) => x.sebab), ["sudah_ada", "sudah_ada", "tidak_ada"]);
  assert.equal((await panggil(j, "POST", "admin", { butir: [{ akun_id: id.pengurus, nama: "budi.santoso" }] })).dilewati[0].sebab, "nama_terpakai");
});

test("pemberitahuan: tugas menurut peran, kabar pribadi hanya milik sendiri", async () => {
  await q("INSERT INTO koreksi_usul (entitas, entitas_id, kolom, nilai_usulan, alasan) VALUES ('organisasi', 'meti', 'situs', 'https://a.id', 'pindah')").run();
  assert.equal((await panggil("/api/pemberitahuan", "GET", null)).status, 401);
  const jenis = async (k) => { await sesiBaru(k); return (await panggil("/api/pemberitahuan", "GET", k)).butir; };
  const adm = await jenis("admin");
  assert.ok(adm.some((x) => x.kunci === "koreksi:1") && adm.some((x) => x.jenis === "surel" && x.jumlah === 2));
  assert.deepEqual((await jenis("kurator")).map((x) => x.jenis), ["koreksi"]);
  assert.ok(!(await jenis("pengurus")).some((x) => ["koreksi", "surel"].includes(x.jenis)));
  assert.ok((await jenis("anggota")).some((x) => x.jenis === "gantisurel_setuju"));
  await q("UPDATE surel_minta SET status = 'ditolak', alamat_final = NULL, diputus_pada = unixepoch() WHERE akun_id = ?", id.kembar).run();
  assert.ok((await jenis("kembar")).some((x) => x.kunci === "surel_ditolak:1"));
  assert.ok(!(await jenis("anggota2")).some((x) => x.jenis.startsWith("surel")));
});

test("pengajuan ganti surel milik super tidak tampak bagi admin di kotak dan lonceng", async () => {
  await q("UPDATE ganti_surel SET status = 'batal', diputus_pada = 1 WHERE status = 'baru'").run();
  await q("INSERT INTO ganti_surel (akun_id, surel_baru, alasan) VALUES (?, 'rahasia-super@uji.test', 'alasan')", id.super).run();
  for (const k of ["admin", "super2"]) await sesiBaru(k);
  const lihat = async (k) => {
    const kotak = await panggil("/api/admin/kotak", "GET", k);
    const lonceng = (await panggil("/api/pemberitahuan", "GET", k)).butir.find((x) => x.jenis === "gantisurel");
    return { n: kotak.hitung.gantisurel, bocor: JSON.stringify(kotak.butir).includes("rahasia-super@"), lonceng: lonceng?.jumlah ?? 0 };
  };
  assert.deepEqual(await lihat("admin"), { n: 0, bocor: false, lonceng: 0 });
  assert.deepEqual(await lihat("super2"), { n: 1, bocor: true, lonceng: 1 });
});

test("nonaktif menghanguskan tautan aktivasi, juga sesudah diaktifkan lagi", async () => {
  await sesiBaru("admin");
  const t = await panggil(`/api/admin/akun/${id.pengurus}/aktivasi`, "POST", "admin", { alasan: "lupa sandi" });
  const token = new URLSearchParams(new URL(t.tautan_aktivasi).hash.slice(1)).get("t");
  for (const status of ["nonaktif", "aktif"]) assert.equal((await panggil(`/api/admin/akun/${id.pengurus}`, "PATCH", "admin", { status })).status, 200);
  assert.equal((await panggil("/api/aktivasi", "POST", null, { token, sandi: "sandi-dari-tautan-lama" })).status, 422);
});

// Balapan: `aksi` disisipkan tepat sesudah SELECT pertama yang cocok `pola` di permintaan yang sedang berjalan.
async function sela(pola, aksi, kerja) {
  const asli = E.DB;
  let kena = false;
  E.DB = {
    batch: (x) => asli.batch(x),
    prepare: (s) => {
      const p = asli.prepare(s);
      if (!pola.test(s)) return p;
      return { bind: (...b) => { const x = p.bind(...b); return { first: async () => { const r = await x.first(); E.DB = asli; kena = true; await aksi(); return r; }, run: () => x.run(), all: () => x.all() }; } };
    },
  };
  try { const r = await kerja(); assert.ok(kena, "sisipan tidak pernah jalan: " + pola); return r; } finally { E.DB = asli; }
}
const BACA_SANDI = /SELECT id, surel, nama, peran, cakupan_prov, bahasa, status, garam, sandi/;
const reset = (k) => async () => assert.equal((await panggil(`/api/admin/akun/${id[k]}/sandi-sementara`, "POST", "admin", { alasan: "akun dibajak" })).status, 200);
const nSesi = async (k) => (await satu("SELECT COUNT(*) AS n FROM sesi WHERE akun_id = ?", id[k])).n;
async function korban(k) { await buat(k, "anggota"); await sesiBaru(k); await sesiBaru("admin"); }

test("balapan: ganti sandi yang berjalan tidak menimpa sandi sementara atau melewati cabut sesi", async () => {
  const BARU = "sandi-milik-penyerang";
  await korban("bajak1");
  let sementara;
  const r = await sela(BACA_SANDI, async () => { sementara = (await panggil(`/api/admin/akun/${id.bajak1}/sandi-sementara`, "POST", "admin", { alasan: "akun dibajak" })).sandi; },
    () => panggil("/api/ganti-sandi", "POST", "bajak1", { lama: SANDI, baru: BARU }));
  assert.equal(r.status, 401);
  assert.equal((await satu("SELECT wajib_ganti FROM akun WHERE id = ?", id.bajak1)).wajib_ganti, 1);
  assert.ok(await satu("SELECT 1 AS x FROM akun_sandi_sementara WHERE akun_id = ?", id.bajak1));
  assert.equal((await masuk("bajak1@uji.test", BARU)).status, 401);
  assert.equal((await masuk("bajak1@uji.test", sementara)).status, 200);
  await korban("bajak2");
  const c = await sela(BACA_SANDI, async () => { await q("DELETE FROM sesi WHERE akun_id = ?", id.bajak2).run(); },
    () => panggil("/api/ganti-sandi", "POST", "bajak2", { lama: SANDI, baru: BARU }));
  assert.equal(c.status, 401, "sesi dicabut di tengah jalan");
  assert.equal((await masuk("bajak2@uji.test", SANDI)).status, 200);
});

test("balapan: masuk yang berjalan tidak membuat sesi atau tiket sesudah reset, ganti surel, atau nonaktif", async () => {
  const ubah = {
    reset: reset,
    surel: (k) => async () => assert.equal((await panggil(`/api/admin/akun/${id[k]}/surel`, "PUT", "admin", { surel: `${k}.baru@uji.test`, alasan: "akun dibajak" })).status, 200),
    nonaktif: (k) => async () => assert.equal((await panggil(`/api/admin/akun/${id[k]}`, "PATCH", "admin", { status: "nonaktif" })).status, 200),
  };
  for (const totp of [false, true]) for (const [nama, aksi] of Object.entries(ubah)) {
    const k = `masuk-${nama}-${totp ? 1 : 0}`;
    await korban(k); await q("DELETE FROM sesi WHERE akun_id = ?", id[k]).run();
    if (totp) await q("INSERT INTO akun_totp (akun_id, rahasia_enc, aktif, aktif_pada) VALUES (?, ?, 1, 1)", id[k], "r".repeat(60)).run();
    const r = await sela(BACA_SANDI, aksi(k), () => masuk(`${k}@uji.test`, SANDI));
    assert.equal(r.status, 401, k); assert.equal(r.tiket, undefined, k);
    assert.equal(await nSesi(k), 0, k);
    assert.equal((await satu("SELECT COUNT(*) AS n FROM masuk_tiket WHERE akun_id = ?", id[k])).n, 0, k);
  }
});

test("balapan: rehash saat masuk tidak menghidupkan lagi sandi lama", async () => {
  await korban("rehash");
  const garam = "ab".repeat(16);
  const kunci = await crypto.subtle.importKey("raw", new TextEncoder().encode(SANDI), "PBKDF2", false, ["deriveBits"]);
  const bit = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: Buffer.from(garam, "hex"), iterations: 100000 }, kunci, 256);
  const h = await hashSandi("pemanasan-iterasi"); // bila runtime uji turun ke cadangan, tak ada rehash untuk diuji
  await q("UPDATE akun SET sandi = ?, garam = ?, iterasi = ? WHERE id = ?", Buffer.from(bit).toString("hex"), garam, Math.min(100000, h.iterasi), id.rehash).run();
  const r = await sela(BACA_SANDI, reset("rehash"), () => masuk("rehash@uji.test", SANDI));
  assert.equal(r.status, 401);
  assert.equal((await masuk("rehash@uji.test", SANDI)).status, 401);
});

test("reset, tautan aktivasi, dan nonaktif membatalkan pengajuan ganti surel; pengajuan yang berjalan ditolak", async () => {
  const aju = (k, sandi = SANDI) => panggil("/api/akun/ganti-surel", "POST", k, { alasan: "pindah kantor", sandi, surel: `penyerang-${k}@uji.test` });
  const status = async (k) => (await satu("SELECT status FROM ganti_surel WHERE akun_id = ? ORDER BY id DESC LIMIT 1", id[k]))?.status;
  await korban("aju-reset");
  assert.equal((await aju("aju-reset")).status, 201);
  await reset("aju-reset")();
  assert.equal(await status("aju-reset"), "batal");
  await korban("aju-off");
  assert.equal((await aju("aju-off")).status, 201);
  assert.equal((await panggil(`/api/admin/akun/${id["aju-off"]}`, "PATCH", "admin", { status: "nonaktif" })).status, 200);
  assert.equal(await status("aju-off"), "batal");
  await korban("aju-tautan");
  assert.equal((await aju("aju-tautan")).status, 201);
  const t = await panggil(`/api/admin/akun/${id["aju-tautan"]}/aktivasi`, "POST", "admin", { alasan: "akun dibajak" });
  assert.equal(await status("aju-tautan"), "batal");
  // sesi pembajak masih hidup sampai tautan dipakai: pengajuan susulan ikut batal saat itu
  assert.equal((await aju("aju-tautan")).status, 201);
  const token = new URLSearchParams(new URL(t.tautan_aktivasi).hash.slice(1)).get("t");
  assert.equal((await panggil("/api/aktivasi", "POST", null, { token, sandi: "sandi-pemilik-asli-baru" })).status, 200);
  assert.equal(await status("aju-tautan"), "batal");
  await korban("aju-balap");
  assert.equal((await sela(BACA_SANDI, reset("aju-balap"), () => aju("aju-balap"))).status, 401);
  assert.equal(await status("aju-balap"), undefined);
});

test("jejak: admin tidak membaca jejak pengajuan atau perubahan akun super; super membaca", async () => {
  await sesiBaru("admin"); await sesiBaru("super2");
  await q("UPDATE ganti_surel SET status = 'batal', diputus_pada = 1 WHERE status = 'baru'").run();
  await q("DELETE FROM ganti_surel WHERE akun_id = ?", id.super).run();
  await sesiBaru("super");
  assert.equal((await panggil("/api/akun/ganti-surel", "POST", "super", { alasan: "pindah kantor", sandi: SANDI, surel: "rahasia2@uji.test" })).status, 201);
  for (const s of [`baris=${id.super}`, "tabel=ganti_surel", "cari=ajukan"]) {
    const a = await panggil("/api/admin/jejak?" + s, "GET", "admin");
    assert.ok(!a.baris.some((x) => ["akun", "ganti_surel"].includes(x.tabel) && x.baris_id === String(id.super)), s);
    assert.equal(a.total >= a.baris.length, true);
  }
  assert.ok((await panggil(`/api/admin/jejak?baris=${id.super}&tabel=ganti_surel`, "GET", "super2")).total >= 1);
  assert.equal((await panggil(`/api/admin/jejak?baris=${id.super}&tabel=ganti_surel`, "GET", "admin")).total, 0);
});

test("/api/saya mengirim id akun (kunci lonceng tidak memakai nama)", async () => {
  await sesiBaru("admin");
  assert.equal((await panggil("/api/saya", "GET", "admin")).id, id.admin);
});
