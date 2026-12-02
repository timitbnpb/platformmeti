// Skema 0051 (sikap_penyunting) di D1 LOKAL nyata: pembuat dan penyunting tercatat, pengesah yang pernah menyunting DITOLAK trigger, jalan dua kali.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { buatEnv, pecahSql } from "./_bantu.mjs";
import { buatAkun, buatNaskahSah } from "./fixture/gelombang4.mjs";

const MIG = join(dirname(fileURLToPath(import.meta.url)), "..", "migrations");
let E, tutup, DB, adm, peng, sup, nk;
before(async () => {
  ({ env: E, tutup } = await buatEnv()); DB = E.DB;
  [adm, peng, sup] = [await buatAkun(E, "admin"), await buatAkun(E, "pengurus"), await buatAkun(E, "super")];
  nk = await buatNaskahSah(E, adm, peng, { jenis: "keputusan" });
});
after(async () => { await tutup?.(); });
const q = (s, ...p) => DB.prepare(s).bind(...p);
let n = 0;
const buat = async () => (await q("INSERT INTO sikap_meti (ref, isu, judul, pernyataan, naskah_id, berlaku_dari, oleh) VALUES (?, 'lainnya', 'Sikap uji penyunting', 'Pernyataan uji penyunting yang cukup panjang.', ?, '2026-12-01', ?)", `sk-${3000 + ++n}`, nk.id, adm.id).run()).meta.last_row_id;
const setujui = (id, oleh) => q("UPDATE sikap_meti SET status = 'berlaku', disetujui_oleh = ?, disetujui_pada = unixepoch() WHERE id = ?", oleh, id).run();

test("0051 jalan dua kali tanpa galat (isian awal tidak ganda)", async () => {
  const f = readdirSync(MIG).find((x) => x.startsWith("0051_"));
  const id = await buat();
  for (let i = 0; i < 2; i++) for (const s of pecahSql(readFileSync(join(MIG, f), "utf8"))) await q(s).run();
  assert.equal((await q("SELECT COUNT(*) AS n FROM sikap_penyunting WHERE sikap_id = ?", id).first()).n, 1);
});

test("pembuat tercatat otomatis; penyunting lain ditambah; pengesah penyunting DITOLAK, bukan penyunting diterima", async () => {
  const id = await buat();
  assert.deepEqual((await q("SELECT oleh FROM sikap_penyunting WHERE sikap_id = ?", id).all()).results.map((x) => x.oleh), [adm.id]);
  await q("INSERT INTO sikap_penyunting (sikap_id, oleh) VALUES (?, ?)", id, sup.id).run();
  await assert.rejects(() => setujui(id, sup.id), undefined, "penyunting tak mengesahkan");
  await assert.rejects(() => setujui(id, adm.id), undefined, "pembuat tak mengesahkan");
  await setujui(id, peng.id);
  assert.equal((await q("SELECT status FROM sikap_meti WHERE id = ?", id).first()).status, "berlaku");
});

test("hapus sikap (draf) menghapus catatan penyuntingnya; kunci ganda DITOLAK; oleh bukan akun DITOLAK", async () => {
  const id = await buat();
  await assert.rejects(() => q("INSERT INTO sikap_penyunting (sikap_id, oleh) VALUES (?, ?)", id, adm.id).run(), undefined, "ganda");
  await assert.rejects(() => q("INSERT INTO sikap_penyunting (sikap_id, oleh) VALUES (?, 999999)", id).run(), undefined, "akun tak ada");
  await q("DELETE FROM sikap_meti WHERE id = ?", id).run();
  assert.equal((await q("SELECT COUNT(*) AS n FROM sikap_penyunting WHERE sikap_id = ?", id).first()).n, 0);
});
