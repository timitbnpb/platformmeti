// G45-205: rute perkenalan (fitur 68) pada worker.fetch utuh + D1 LOKAL nyata. Tujuh peran, alur penuh ke 'selesai', opt-out, tarik, kedaluwarsa 30 hari, kuota, respons tanpa kontak, jejak tanpa isi pesan.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv } from "../_bantu.mjs";
import { semuaPeran, buatAkun, buatSesi, buatKlaimSetuju, panggil, kunciTerlarang } from "../fixture/gelombang4.mjs";
import * as hak from "../../src/hak.js";

// potret publik fiktif (satu-satunya sumber nama sasaran); id di luar potret tidak dapat dituju
const POTRET = {
  orang: { baris: [1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => ({ id: `o_uji00000${i}`, nama: `Tokoh Fiktif ${i}` })) },
  organisasi: { baris: ["org-sasaran", "org-sendiri", "org-opt", "org-tarik", "org-a", "org-b", "org-c", "org-d", "org-e", "org-f"].map((id, i) => ({ id, nama: `Lembaga Fiktif ${i + 1}` })) },
};
const ASSETS = { fetch: async (req) => { const n = new URL(req.url).pathname.replace(/^\/data\/|\.json$/g, ""); return POTRET[n] ? new Response(JSON.stringify(POTRET[n])) : new Response("tidak ada", { status: 404 }); } };

let E, tutup, P;
const q = (s, ...b) => E.DB.prepare(s).bind(...b);
const j = (m, jalur, c, badan) => panggil(E, c, jalur, { metode: m, badan });
const PESAN = "Kami ingin berdiskusi tentang peluang kerja sama proyek energi terbarukan.";
const kirim = (c, jenis, ref, tambah = {}) => j("POST", "/api/perkenalan", c, { jenis, ref, tujuan: "kerja_sama", pesan: PESAN, ...tambah });
async function orangBaru(nama, peran = "anggota") { const a = await buatAkun(E, peran, { nama }); return { ...a, cookie: await buatSesi(E, a) }; }
// semua NILAI teks di respons: tanpa surel dan tanpa deret angka panjang (waktu epoch adalah angka, bukan teks, jadi tidak ikut)
const nilaiTeks = (v, h = []) => { if (typeof v === "string") h.push(v); else if (Array.isArray(v)) v.forEach((x) => nilaiTeks(x, h)); else if (v && typeof v === "object") Object.values(v).forEach((x) => nilaiTeks(x, h)); return h; };
const bersihKontak = (r) => { assert.deepEqual(kunciTerlarang(r.json ?? {}), []); for (const t of nilaiTeks(r.json)) assert.ok(!/[^\s@]+@[^\s@]+\.[^\s@]+/.test(t) && !/\d{8,}/.test(t), "kontak di respons: " + t.slice(0, 80)); };

before(async () => { ({ env: E, tutup } = await buatEnv({ tambahan: { ASSETS } })); P = await semuaPeran(E); });
after(async () => { await tutup?.(); });

test("tanpa sesi: semua rute 401 (D19)", async () => {
  for (const [m, u] of [["POST", "/api/perkenalan"], ["GET", "/api/perkenalan"], ["GET", "/api/perkenalan/masuk"], ["GET", "/api/perkenalan/pilihan"], ["PUT", "/api/perkenalan/pilihan"], ["DELETE", "/api/perkenalan/1"],
    ["POST", "/api/perkenalan/1/jawab"], ["GET", "/api/admin/perkenalan"], ["POST", "/api/admin/perkenalan/1/tinjau"]]) {
    assert.equal((await j(m, u, null, m === "GET" ? undefined : {})).status, 401, m + " " + u);
  }
});

test("tiap peran yang masuk dapat meminta perkenalan; sekretariat hanya pengurus, admin, super", async () => {
  let i = 0, sebelumnya = null;
  for (const peran of ["anggota", "pengurus", "kurator", "wilayah", "admin", "super"]) {
    const r = await kirim(P[peran].cookie, "orang", `o_uji00000${++i}`);
    assert.equal(r.status, 201, peran + " " + r.teks);
    assert.equal((await j("GET", "/api/perkenalan", P[peran].cookie)).status, 200, peran);
    assert.equal((await j("GET", "/api/perkenalan/masuk", P[peran].cookie)).status, 200, peran);
    const ant = await j("GET", "/api/admin/perkenalan", P[peran].cookie);
    assert.equal(ant.status, ["pengurus", "admin", "super"].includes(peran) ? 200 : 403, "antrean " + peran);
    // memutus permintaan SENDIRI selalu 403 (pemohon tidak memutus perkenalannya); permintaan peran sebelumnya boleh diputus sekretariat
    assert.equal((await j("POST", `/api/admin/perkenalan/${r.json.id}/tinjau`, P[peran].cookie, {})).status, 403, "tinjau milik sendiri " + peran);
    if (sebelumnya) assert.equal((await j("POST", `/api/admin/perkenalan/${sebelumnya}/tinjau`, P[peran].cookie, {})).status, ["pengurus", "admin", "super"].includes(peran) ? 200 : 403, "tinjau " + peran);
    sebelumnya = r.json.id;
  }
  // yang DITOLAK tidak mengubah D1: tiga peran non-sekretariat tidak membuat status berubah
  const ditinjau = (await q("SELECT COUNT(*) AS n FROM perkenalan WHERE status = 'ditinjau'").first()).n;
  assert.equal(ditinjau, 3);
});

test("pesan memuat surel atau telepon ditolak; sasaran di luar potret, tujuan, dan kunci asing ditolak", async () => {
  const a = await orangBaru("Pemohon Validasi");
  for (const pesan of ["Hubungi saya di nama@contoh.org untuk kerja sama energi.", "Telepon saya di 0812 3456 7890 untuk diskusi kerja sama.", "pendek"]) assert.equal((await kirim(a.cookie, "orang", "o_uji000009", { pesan })).status, 422, pesan);
  assert.equal((await kirim(a.cookie, "orang", "o_uji000009", { tujuan: "jual_beli" })).status, 422);
  assert.equal((await kirim(a.cookie, "lembaga", "o_uji000009")).status, 422);
  assert.equal((await j("POST", "/api/perkenalan", a.cookie, { jenis: "orang", ref: "o_uji000009", tujuan: "riset", pesan: PESAN, ke_akun: 1 })).status, 422, "kunci tak dikenal");
  const diLuar = await kirim(a.cookie, "orang", "o_tidak_ada_di_potret");
  assert.deepEqual([diLuar.status, diLuar.json.sebab], [409, "tidak_tersedia"]);
  assert.equal((await q("SELECT COUNT(*) AS n FROM perkenalan WHERE dari_akun = ?", a.id).first()).n, 0);
});

test("alur penuh sampai selesai; tiap respons tanpa kontak; jejak tanpa isi pesan", async () => {
  const pemohon = await orangBaru("Pemohon Alur"), target = await orangBaru("Pemilik Sasaran");
  await buatKlaimSetuju(E, target, "org-sasaran", P.admin);
  const k = await kirim(pemohon.cookie, "organisasi", "org-sasaran", { tujuan: "pendanaan", rujukan: "proyek-uji-1" });
  assert.equal(k.status, 201); bersihKontak(k);
  const id = k.json.id;
  const baris = await q("SELECT target_akun, ke_nama, status FROM perkenalan WHERE id = ?", id).first();
  assert.deepEqual([baris.target_akun, baris.ke_nama, baris.status], [target.id, "Lembaga Fiktif 1", "baru"]);
  // sasaran belum melihat apa pun sebelum sekretariat bertanya
  assert.deepEqual((await j("GET", "/api/perkenalan/masuk", target.cookie)).json.baris, []);
  assert.equal((await j("POST", `/api/perkenalan/${id}/jawab`, target.cookie, { ya: true })).status, 404, "belum menunggu target");
  // sekretariat
  const antr = await j("GET", "/api/admin/perkenalan", P.pengurus.cookie); bersihKontak(antr);
  const item = antr.json.baris.find((x) => x.id === id);
  assert.deepEqual([item.dari_nama, item.ke_nama, item.target_ada_akun], ["Pemohon Alur", "Lembaga Fiktif 1", true]);
  assert.equal((await j("POST", `/api/admin/perkenalan/${id}/tanya`, P.pengurus.cookie, {})).status, 409, "tanya sebelum tinjau = status tak cocok");
  assert.equal((await j("POST", `/api/admin/perkenalan/${id}/tinjau`, P.pengurus.cookie, {})).status, 200);
  assert.equal((await j("POST", `/api/admin/perkenalan/${id}/tinjau`, P.pengurus.cookie, {})).status, 409, "dua kali tinjau");
  assert.equal((await j("POST", `/api/admin/perkenalan/${id}/tanya`, P.pengurus.cookie, {})).status, 200);
  // sasaran melihat nama pemohon, tujuan, pesan; menjawab ya
  const masuk = await j("GET", "/api/perkenalan/masuk", target.cookie); bersihKontak(masuk);
  assert.deepEqual([masuk.json.baris[0].dari_nama, masuk.json.baris[0].tujuan, masuk.json.baris[0].pesan], ["Pemohon Alur", "pendanaan", PESAN]);
  assert.equal((await j("POST", `/api/perkenalan/${id}/jawab`, pemohon.cookie, { ya: true })).status, 404, "bukan sasaran");
  assert.equal((await j("POST", `/api/perkenalan/${id}/jawab`, P.admin.cookie, { ya: true })).status, 404, "admin pun bukan sasaran");
  assert.equal((await j("POST", `/api/perkenalan/${id}/jawab`, target.cookie, { ya: "ya" })).status, 422);
  assert.equal((await j("POST", `/api/perkenalan/${id}/jawab`, target.cookie, { ya: true })).status, 200);
  assert.equal((await j("POST", `/api/admin/perkenalan/${id}/selesai`, P.pengurus.cookie, {})).status, 409, "tak boleh lompat ke selesai");
  assert.equal((await j("POST", `/api/admin/perkenalan/${id}/teruskan`, P.pengurus.cookie, {})).status, 200);
  assert.equal((await j("POST", `/api/admin/perkenalan/${id}/selesai`, P.pengurus.cookie, {})).status, 200);
  const saya = await j("GET", "/api/perkenalan", pemohon.cookie); bersihKontak(saya);
  assert.equal(saya.json.baris[0].status, "selesai");
  assert.equal(saya.json.baris[0].alasan, null);
  assert.equal(saya.json.kuota.aktif, 0, "selesai membebaskan kuota aktif");
  // jejak: ada tindakan, tidak ada isi pesan
  const jejak = JSON.stringify((await q("SELECT aksi, tabel, dari, ke FROM jejak WHERE tabel = 'perkenalan'").all()).results);
  assert.ok(jejak.includes("perkenalan tinjau") && jejak.includes("target setuju"));
  assert.ok(!jejak.includes("peluang kerja sama proyek"), "jejak tidak memuat isi pesan");
});

test("ditolak sekretariat wajib beralasan dan alasannya terlihat pemohon; ditolak_target tidak memuat alasan", async () => {
  const pemohon = await orangBaru("Pemohon Tolak"), t = await orangBaru("Sasaran Tolak");
  await buatKlaimSetuju(E, t, "org-a", P.admin);
  const a = (await kirim(pemohon.cookie, "organisasi", "org-a")).json.id;
  assert.equal((await j("POST", `/api/admin/perkenalan/${a}/tolak`, P.admin.cookie, {})).status, 422, "tanpa alasan");
  assert.equal((await j("POST", `/api/admin/perkenalan/${a}/tolak`, P.admin.cookie, { alasan: "Hubungi kami di a@b.co" })).status, 422, "alasan tanpa kontak");
  assert.equal((await j("POST", `/api/admin/perkenalan/${a}/tolak`, P.admin.cookie, { alasan: "Tujuan belum jelas" })).status, 200);
  const s = (await j("GET", "/api/perkenalan", pemohon.cookie)).json.baris[0];
  assert.deepEqual([s.status, s.alasan], ["ditolak", "Tujuan belum jelas"]);
  // sasaran menolak
  const b = (await kirim(pemohon.cookie, "organisasi", "org-b")).json.id;
  const t2 = await orangBaru("Sasaran Dua");
  await buatKlaimSetuju(E, t2, "org-b", P.admin);
  await q("UPDATE perkenalan SET target_akun = ? WHERE id = ?", t2.id, b).run();
  await j("POST", `/api/admin/perkenalan/${b}/tinjau`, P.admin.cookie, {}); await j("POST", `/api/admin/perkenalan/${b}/tanya`, P.admin.cookie, {});
  assert.equal((await j("POST", `/api/perkenalan/${b}/jawab`, t2.cookie, { ya: false })).status, 200);
  const s2 = (await j("GET", "/api/perkenalan", pemohon.cookie)).json.baris.find((x) => x.id === b);
  assert.deepEqual([s2.status, s2.alasan], ["ditolak_target", null]);
});

test("sasaran tanpa akun: sekretariat mencatat jawaban lewat kanal (tanpa isi percakapan)", async () => {
  const pemohon = await orangBaru("Pemohon Tanpa Akun");
  const id = (await kirim(pemohon.cookie, "orang", "o_uji000007")).json.id;
  assert.equal((await q("SELECT target_akun FROM perkenalan WHERE id = ?", id).first()).target_akun, null);
  await j("POST", `/api/admin/perkenalan/${id}/tinjau`, P.pengurus.cookie, {});
  assert.equal((await j("POST", `/api/admin/perkenalan/${id}/tanya`, P.pengurus.cookie, {})).status, 422, "tanpa catatan jawaban");
  assert.equal((await j("POST", `/api/admin/perkenalan/${id}/tanya`, P.pengurus.cookie, { ya: true, jawab_via: "merpati" })).status, 422);
  assert.equal((await j("POST", `/api/admin/perkenalan/${id}/tanya`, P.pengurus.cookie, { ya: true, jawab_via: "telepon" })).status, 200);
  assert.deepEqual(await q("SELECT status, jawab_via FROM perkenalan WHERE id = ?", id).first(), { status: "disetujui_target", jawab_via: "telepon" });
});

test("opt-out berlaku seketika dan responsnya tidak dapat dibedakan dari sasaran biasa (kuota dulu, ditolak otomatis)", async () => {
  const pemohon = await orangBaru("Pemohon Opt"), t = await orangBaru("Sasaran Opt"), biasa = await orangBaru("Sasaran Biasa");
  await buatKlaimSetuju(E, t, "org-opt", P.admin);
  await buatKlaimSetuju(E, biasa, "org-a", P.admin);
  assert.deepEqual((await j("GET", "/api/perkenalan/pilihan", t.cookie)).json, { terima: true });
  assert.equal((await j("PUT", "/api/perkenalan/pilihan", t.cookie, { terima: "tidak" })).status, 422);
  assert.deepEqual((await j("PUT", "/api/perkenalan/pilihan", t.cookie, { terima: false })).json, { terima: false });
  const tolakOpt = await kirim(pemohon.cookie, "organisasi", "org-opt");
  const normal = await kirim(pemohon.cookie, "organisasi", "org-a");
  assert.deepEqual([tolakOpt.status, Object.keys(tolakOpt.json), tolakOpt.json.status], [normal.status, Object.keys(normal.json), normal.json.status], "respons sama bentuknya");
  assert.equal(tolakOpt.status, 201);
  assert.equal((await q("SELECT status FROM perkenalan WHERE ke_ref = 'org-opt'").first()).status, "ditolak", "dicatat lalu ditolak otomatis");
  // pemohon: status tampil 'baru' tanpa alasan, kuota aktif ikut menghitungnya; sasaran tidak melihat apa pun; sekretariat tidak melihatnya di antrean
  const saya = (await j("GET", "/api/perkenalan", pemohon.cookie)).json;
  const baris = saya.baris.find((x) => x.ke_ref === "org-opt");
  assert.deepEqual([baris.status, baris.alasan ?? null], ["baru", null]);
  assert.equal(saya.kuota.aktif, 2);
  assert.deepEqual((await j("GET", "/api/perkenalan/masuk", t.cookie)).json.baris, []);
  assert.ok(!(await j("GET", "/api/admin/perkenalan", P.pengurus.cookie)).json.baris.some((x) => x.ke_ref === "org-opt"));
  // permintaan ganda ke pasangan yang sama: 409 seperti sasaran biasa
  const ganda = await kirim(pemohon.cookie, "organisasi", "org-opt"), gandaBiasa = await kirim(pemohon.cookie, "organisasi", "org-a");
  assert.deepEqual([ganda.status, ganda.json], [gandaBiasa.status, gandaBiasa.json]);
  // kuota aktif tiga: yang keempat ke sasaran opt-out dijawab kuota_penuh sama seperti sasaran biasa (kuota dihitung lebih dulu)
  const p3 = await orangBaru("Pemohon Kuota");
  for (const o of ["org-d", "org-e", "org-f"]) assert.equal((await kirim(p3.cookie, "organisasi", o)).status, 201);
  const k1 = await kirim(p3.cookie, "organisasi", "org-sasaran"), k2 = await kirim(p3.cookie, "organisasi", "org-opt");
  assert.deepEqual([k1.status, k1.json.kode, k1.json.sebab], [k2.status, k2.json.kode, k2.json.sebab]);
  assert.equal(k1.json.kode, "kuota_penuh");
  await j("PUT", "/api/perkenalan/pilihan", t.cookie, { terima: true });
  const pemohon2 = await orangBaru("Pemohon Opt Dua");
  assert.equal((await kirim(pemohon2.cookie, "organisasi", "org-opt")).status, 201);
  // admin juga dapat mengubah pilihannya sendiri (opt-out milik sendiri)
  assert.equal((await j("PUT", "/api/perkenalan/pilihan", P.admin.cookie, { terima: false })).status, 200);
});

test("tidak boleh meminta perkenalan ke diri sendiri atau organisasi sendiri; ganda ke sasaran yang sama ditolak", async () => {
  const o = await orangBaru("Pemilik Sendiri");
  await buatKlaimSetuju(E, o, "org-sendiri", P.admin);
  assert.equal((await kirim(o.cookie, "organisasi", "org-sendiri")).status, 409);
  await q("INSERT INTO orang_klaim (akun_id, orang_id, status, diputus_pada, diputus_oleh) VALUES (?, 'o_uji000008', 'setuju', unixepoch(), ?)", o.id, P.admin.id).run();
  assert.equal((await kirim(o.cookie, "orang", "o_uji000008")).status, 409, "profil orang yang diklaim sendiri");
  const p = await orangBaru("Pemohon Ganda");
  assert.equal((await kirim(p.cookie, "orang", "o_uji000009")).status, 201);
  assert.equal((await kirim(p.cookie, "orang", "o_uji000009")).status, 409, "ganda");
});

test("tarik: pemohon menarik sendiri; orang lain 404; sesudah ditarik tak bisa dijawab", async () => {
  const p = await orangBaru("Pemohon Tarik"), lain = await orangBaru("Orang Lain"), t = await orangBaru("Sasaran Tarik");
  await buatKlaimSetuju(E, t, "org-tarik", P.admin);
  const id = (await kirim(p.cookie, "organisasi", "org-tarik")).json.id;
  assert.equal((await j("DELETE", `/api/perkenalan/${id}`, lain.cookie)).status, 404);
  assert.equal((await j("DELETE", `/api/perkenalan/${id}`, P.admin.cookie)).status, 404, "admin pun bukan pemohon");
  assert.equal((await j("DELETE", `/api/perkenalan/${id}`, p.cookie)).status, 200);
  assert.equal((await q("SELECT status FROM perkenalan WHERE id = ?", id).first()).status, "ditarik");
  assert.equal((await j("DELETE", `/api/perkenalan/${id}`, p.cookie)).status, 404, "sudah ditarik");
  assert.equal((await j("POST", `/api/admin/perkenalan/${id}/tinjau`, P.admin.cookie, {})).status, 409);
});

test("kuota: tiga aktif lalu keempat ditolak; lima per 30 hari; selesai membuka slot aktif tetapi tidak slot bulan", async () => {
  const p = await orangBaru("Pemohon Kuota");
  const ids = [];
  for (const o of ["org-c", "org-d", "org-e"]) ids.push((await kirim(p.cookie, "organisasi", o)).json.id);
  await q("DELETE FROM laju WHERE kunci = ?", "pk" + p.id).run(); // batas 5 per jam adalah lapis lain; di sini yang diuji kuota aktif dan bulanan
  const e4 = await kirim(p.cookie, "organisasi", "org-f");
  assert.deepEqual([e4.status, e4.json.kode, e4.json.sebab], [409, "kuota_penuh", "kuota_aktif"]);
  for (const id of ids.slice(0, 2)) await j("DELETE", `/api/perkenalan/${id}`, p.cookie); // dua ditarik: aktif 1, bulan 3
  await q("DELETE FROM laju WHERE kunci = ?", "pk" + p.id).run();
  const f = await kirim(p.cookie, "organisasi", "org-f");
  assert.equal(f.status, 201); // bulan 4
  assert.equal((await kirim(p.cookie, "orang", "o_uji000001")).status, 201); // bulan 5
  await j("DELETE", `/api/perkenalan/${f.json.id}`, p.cookie); // aktif turun jadi 2, bulan tetap 5
  const e6 = await kirim(p.cookie, "orang", "o_uji000002");
  assert.deepEqual([e6.status, e6.json.sebab], [409, "kuota_bulan"], "aktif 2, tetapi bulan 5 tercapai");
  await q("UPDATE perkenalan SET dibuat = dibuat - ? WHERE dari_akun = ?", 40 * 86400, p.id).run(); // semuanya lewat 30 hari
  await j("DELETE", `/api/perkenalan/${ids[2]}`, p.cookie);
  const kini = (await j("GET", "/api/perkenalan", p.cookie)).json.kuota;
  assert.equal(kini.bulan, 0);
});

test("laju: lebih dari 5 permintaan per jam per akun = 429", async () => {
  const p = await orangBaru("Pemohon Laju");
  let r;
  for (let i = 0; i < 7; i++) r = await kirim(p.cookie, "orang", "o_tidak_ada_" + i);
  assert.equal(r.status, 429);
});

test("kedaluwarsa 30 hari tanpa gerak oleh sapuan; status akhir 12 bulan dihapus keras", async () => {
  const p = await orangBaru("Pemohon Sapu");
  const id = (await kirim(p.cookie, "orang", "o_uji000003")).json.id;
  const baru = Math.floor(Date.now() / 1000);
  assert.equal((await hak.perkenalanSapu(E, baru)).kedaluwarsa, 0, "belum 30 hari");
  await q("UPDATE perkenalan SET diubah = ? WHERE id = ?", baru - 31 * 86400, id).run();
  assert.equal((await hak.sistem.sapu(E, baru)).perkenalan.kedaluwarsa, 1, "lewat sapu cron");
  assert.equal((await q("SELECT status FROM perkenalan WHERE id = ?", id).first()).status, "kedaluwarsa");
  await q("UPDATE perkenalan SET diubah = ? WHERE id = ?", baru - 366 * 86400, id).run();
  assert.equal((await hak.perkenalanSapu(E, baru)).hapus, 1);
  assert.equal((await q("SELECT COUNT(*) AS n FROM perkenalan WHERE id = ?", id).first()).n, 0);
});

test("antrean sekretariat tidak memuat akun lain, hanya nama pemohon dan sasaran", async () => {
  const r = await j("GET", "/api/admin/perkenalan", P.super.cookie);
  assert.equal(r.status, 200);
  for (const x of r.json.baris) assert.deepEqual(Object.keys(x).sort(), ["dari_nama", "dibuat", "diubah", "id", "jawab_via", "ke_jenis", "ke_nama", "ke_ref", "pesan", "rujukan", "status", "target_ada_akun", "tujuan"]);
  bersihKontak(r);
});

test("penghitung badge: antrean admin memuat perkenalan yang menunggu sekretariat (bukan yang menunggu sasaran)", async () => {
  const hitung = async () => (await j("GET", "/api/admin/ringkas", P.admin.cookie)).json.antrean.perkenalan;
  const sebelum = await hitung();
  const p = await orangBaru("Pemohon Badge");
  const id = (await kirim(p.cookie, "orang", "o_uji000004")).json.id;
  assert.equal(await hitung(), sebelum + 1, "baru = menunggu sekretariat");
  await j("POST", `/api/admin/perkenalan/${id}/tinjau`, P.admin.cookie, {});
  assert.equal(await hitung(), sebelum + 1, "ditinjau = masih menunggu sekretariat");
  await q("UPDATE perkenalan SET status = 'menunggu_target' WHERE id = ?", id).run();
  assert.equal(await hitung(), sebelum, "menunggu_target = menunggu sasaran, keluar dari badge");
});
