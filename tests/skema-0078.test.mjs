// Skema 0078 di D1 LOKAL nyata, tanpa lewat rute: jalan ulang aman; CHECK dan trigger sendiri menolak yang salah.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, pecahSql } from "./_bantu.mjs";
import { buatAkun } from "./fixture/gelombang4.mjs";

let E, tutup, admin;
before(async () => { ({ env: E, tutup } = await buatEnv()); admin = await buatAkun(E, "admin"); });
after(async () => { await tutup?.(); });
const q = (s, ...p) => E.DB.prepare(s).bind(...p);
const tolak = (s, ...p) => assert.rejects(() => q(s, ...p).run(), /CHECK|constraint|NOT NULL|boleh/i, s);

test("0078 jalan ulang; acara, paket, dan logo bawaan draf; isian rusak ditolak", async () => {
  const a = (await q("INSERT INTO sponsor_acara (nama, tanggal, oleh) VALUES ('Acara uji', '2027-05-01', ?)", admin.id).run()).meta.last_row_id;
  const p = (await q("INSERT INTO sponsor_paket (acara_id, nama, harga_idr, manfaat, oleh) VALUES (?, 'Paket uji', 1000000, '[\"Logo di panggung\"]', ?)", a, admin.id).run()).meta.last_row_id;
  await q("INSERT INTO sponsor_logo (nama, izin_catatan, oleh) VALUES ('Lembaga uji', 'izin tertulis uji', ?)", admin.id).run();
  for (const s of pecahSql(readFileSync(new URL("../migrations/0078_sponsor.sql", import.meta.url), "utf8"))) await q(s).run();
  for (const t of ["acara", "paket", "logo"]) assert.equal((await q(`SELECT status FROM sponsor_${t}`).first()).status, "draf");
  await tolak("INSERT INTO sponsor_acara (nama, tanggal, oleh) VALUES ('Acara uji', 'besok', ?)", admin.id);
  await tolak("INSERT INTO sponsor_acara (nama, status, oleh) VALUES ('Acara uji', 'tayang', ?)", admin.id);
  await tolak("INSERT INTO sponsor_paket (nama, harga_idr, oleh) VALUES ('Paket', -1, ?)", admin.id);
  await tolak("INSERT INTO sponsor_paket (nama, manfaat, oleh) VALUES ('Paket', '{}', ?)", admin.id);
  await tolak("INSERT INTO sponsor_logo (nama, oleh) VALUES ('Tanpa izin', ?)", admin.id);
  await tolak("INSERT INTO sponsor_logo (nama, izin_catatan, oleh) VALUES ('Tanpa izin', '      ', ?)", admin.id);
  await tolak("INSERT INTO sponsor_logo (nama, situs, izin_catatan, oleh) VALUES ('Situs', 'javascript:alert(1)', 'izin tertulis', ?)", admin.id);
  await tolak("DELETE FROM sponsor_paket WHERE id = ?", p);
  await tolak("DELETE FROM sponsor_acara WHERE id = ?", a);
});

test("minat: persetujuan wajib, selalu baru, isian pengirim tetap", async () => {
  const S = "INSERT INTO sponsor_minat (lembaga, nama, surel, setuju, status) VALUES (?,?,?,?,?)", ok = ["Lembaga uji", "Orang Uji", "uji@example.org"];
  await tolak(S, ...ok, 0, "baru");
  await tolak(S, ...ok, 1, "sepakat");
  await tolak(S, "Lembaga uji", "Orang Uji", "bukan surel", 1, "baru");
  const id = (await q(S, ...ok, 1, "baru").run()).meta.last_row_id;
  await q("UPDATE sponsor_minat SET status = 'dihubungi', catatan = 'sudah ditelepon', oleh = ? WHERE id = ?", admin.id, id).run();
  await tolak("UPDATE sponsor_minat SET surel = 'lain@example.org' WHERE id = ?", id);
  await tolak("UPDATE sponsor_minat SET status = 'hilang' WHERE id = ?", id);
});
