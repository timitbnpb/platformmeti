// Skema 0074 (event_usul, event_undang) di D1 LOKAL nyata: migrasi dua kali tanpa galat dan tanpa hilang baris, CHECK, dan trigger.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, pecahSql } from "./_bantu.mjs";
import { buatAkun } from "./fixture/gelombang4.mjs";

let E, tutup;
before(async () => { ({ env: E, tutup } = await buatEnv()); });
after(async () => { await tutup?.(); });
const q = (s, ...p) => E.DB.prepare(s).bind(...p);
const ulang = async () => { for (let i = 0; i < 2; i++) for (const s of pecahSql(readFileSync(new URL("../migrations/0074_event_usul.sql", import.meta.url), "utf8"))) await q(s).run(); };
const tolak = async (...ss) => { for (const s of ss) await assert.rejects(() => q(s).run(), /constraint|tidak boleh/i, s); };
const buat = (slug, akun, status = "draf") => `INSERT INTO event_usul (slug, akun_id, judul, jenis, tanggal, akhir, mode, lokasi, uraian, status) VALUES ('${slug}', ${akun}, 'Event uji', 'seminar', '2099-01-01', '2099-01-02', 'tatap_muka', 'Jakarta', 'uraian cukup panjang', '${status}')`;

test("0074 idempoten; CHECK isi; tayang hanya dari menunggu oleh admin selain pembuat", async () => {
  const a = await buatAkun(E), adm = await buatAkun(E, "admin"), biasa = await buatAkun(E, "pengurus");
  await q(buat("u-event-uji-1", a.id)).run();
  await ulang();
  assert.equal((await q("SELECT COUNT(*) AS n FROM event_usul").first()).n, 1);
  await tolak(buat("event-uji-tanpa-awalan", a.id), buat("u-Event-Uji-Besar", a.id), buat("u-event-uji-1", a.id), buat("u-event-uji-2", a.id, "tayang"), buat("u-event-uji-3", a.id, "menunggu"),
    "UPDATE event_usul SET akhir = '2098-01-01'", "UPDATE event_usul SET mode = 'daring'", "UPDATE event_usul SET tautan = 'http://a.id'", "UPDATE event_usul SET kuota = 0", "UPDATE event_usul SET terlihat = 'publik'",
    "UPDATE event_usul SET organisasi_id = 'meti'", "UPDATE event_usul SET status = 'ditolak'", "UPDATE event_usul SET slug = 'u-event-uji-9'");
  const tayang = (oleh) => `UPDATE event_usul SET status = 'tayang', diputus_oleh = ${oleh}`;
  await tolak(tayang(adm.id));
  await q("UPDATE event_usul SET status = 'menunggu'").run();
  await tolak(tayang("NULL"), tayang(a.id), tayang(biasa.id), `INSERT INTO event_undang (event_usul_id, akun_id) VALUES (1, ${biasa.id})`);
  await q(tayang(adm.id)).run();
  await tolak("UPDATE event_usul SET judul = 'Judul lain'", "UPDATE event_usul SET terlihat = 'undangan'", `INSERT INTO event_undang (event_usul_id, akun_id) VALUES (1, ${a.id})`);
  await q("UPDATE event_usul SET kuota = 5").run();
  const undang = `INSERT INTO event_undang (event_usul_id, akun_id) VALUES (1, ${biasa.id})`;
  await q(undang).run();
  await tolak(undang, "UPDATE event_undang SET jawaban = 'mungkin'");
});
test("undangan paling banyak 200 per event", async () => {
  await q("WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 205) INSERT INTO akun (surel, nama, garam, sandi, iterasi) SELECT 'm' || i || '@example.org', 'M' || i, ?1, ?2, 100000 FROM n", "a".repeat(32), "a".repeat(64)).run();
  await q("INSERT INTO event_undang (event_usul_id, akun_id) SELECT 1, id FROM akun WHERE surel LIKE 'm%@example.org' LIMIT 199").run();
  await tolak("INSERT INTO event_undang (event_usul_id, akun_id) SELECT 1, max(id) FROM akun");
});
