// Logika daftar buang paket serah terima (fungsi murni, tanpa git).
import test from "node:test";
import assert from "node:assert/strict";
import { cocok, pisah, cariTemuan, bersihkanPaket } from "../scripts/serah/paket.mjs";

test("cocok: folder di mana pun, akhiran nama, jalur persis", () => {
  assert.ok(cocok(".claude/agents/x.md", ".claude/"));
  assert.ok(cocok("docs/internal/a.md", "docs/internal/"));
  assert.ok(cocok("x/raw/a.json", "raw/"));
  assert.ok(!cocok("src/rawan/a.js", "raw/"));
  assert.ok(cocok("a/b/agenda.bundle", "*.bundle"));
  assert.ok(!cocok("bundle.js", "*.bundle"));
  assert.ok(cocok("AGENTS.md", "AGENTS.md"));
  assert.ok(!cocok("docs/AGENTS.md", "AGENTS.md"));
});
test("pisah: berkas internal terbuang, sisanya utuh", () => {
  const r = pisah(["src/worker.js", "AGENTS.md", "CLAUDE.md", "Claude outputs/a.pdf", "docs/ATURAN-PEMILIK.md", "docs/perencanaan/PRD.md", "artefak/x.json"]);
  assert.deepEqual(r.simpan, ["src/worker.js", "docs/perencanaan/PRD.md"]);
  assert.equal(r.buang.length, 5);
});
test("cariTemuan: jalur lokal, proyek lain, gmail", () => {
  assert.equal(cariTemuan("a", "aman").length, 0);
  assert.equal(cariTemuan("a", "/Users/x dan Poskokarhutla dan a@gmail.com").length, 3);
});
test("perkakas dan dokumen internal terbuang; dokumen yang dibaca uji tetap ada", () => {
  const r = pisah([".agents/x", "skills-lock.json", "scripts/agents/build.mjs", "tests/gerbang-model-agent.test.mjs", "docs/serah-terima/AUDIT-SERAH-TERIMA.md", "docs/perencanaan/riset/R1.md", "docs/buku-pegangan/a.html",
    "data/riset/seed_aset.json", "docs/perencanaan/KEAMANAN-PRIVASI.md", "docs/perencanaan/FITUR-BARU-200.md", "docs/perencanaan/OPERASIONAL.md", "docs/serah-terima/LISENSI-DATA.md"]);
  assert.equal(r.buang.length, 7);
  assert.equal(r.simpan.length, 5);
});
test("bersihkanPaket: skrip npm yang berkasnya terbuang ikut hilang", () => {
  const p = JSON.parse(bersihkanPaket(JSON.stringify({ scripts: { uji: "node --test", "agents:build": "x", "agents:check": "x", "token:ukur": "x" } })));
  assert.deepEqual(Object.keys(p.scripts), ["uji"]);
  assert.equal(cariTemuan("a", "meti.ires@gmail.com").length, 0);
});
