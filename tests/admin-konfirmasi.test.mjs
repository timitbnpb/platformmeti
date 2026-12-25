// A1: aksi merusak di tab admin tidak boleh jalan hanya dengan satu klik.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const baca = (f) => readFileSync(new URL("../public/" + f, import.meta.url), "utf8");

test("hapus materi, lepas akun wilayah, dan hapus kiriman medsos minta dua klik", () => {
  assert.match(baca("admin_acara_materi.js"), /!b \|\| !yakin\(b\)\) return;[\s\S]{0,120}metode: "DELETE"|!yakin\(b\)\) return;\s+b\.disabled = true;\s+try \{ await api\("\/api\/acara\/materi/);
  assert.match(baca("admin_portal.js"), /a === "lepas" && yakin\(b\)/);
  assert.match(baca("admin_sosmed.js"), /!b \|\| !yakin\(b\)\) return;/);
});

test("yakin(): klik pertama menahan, klik kedua lolos", async () => {
  const s = /export function yakin[\s\S]*?\n}\n/.exec(baca("admin_umum.js"))[0].replace("export ", "");
  const yakin = new Function("t", "setTimeout", s + "return yakin;")(() => "Yakin?", () => 0);
  const b = { dataset: {}, childNodes: [], textContent: "Hapus", isConnected: true, replaceChildren() {} };
  assert.equal(yakin(b), false);
  assert.equal(b.textContent, "Yakin?");
  assert.equal(yakin(b), true);
});
