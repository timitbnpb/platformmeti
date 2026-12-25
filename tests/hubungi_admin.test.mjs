import test from "node:test";
import assert from "node:assert/strict";
import { tautanAdmin } from "../public/inti/hubungi_admin.js";
test("Hubungi admin: tanpa nomor membuka surel, dengan nomor membuka WhatsApp", () => {
  const s = tautanAdmin("Bantuan masuk & akun", "Halo", "");
  assert.equal(s.href, "mailto:meti.ires@gmail.com?subject=" + encodeURIComponent("Bantuan masuk & akun"));
  const w = tautanAdmin("Judul", "Halo admin", "620000000000");
  assert.equal(w.href, "https://wa.me/620000000000?text=" + encodeURIComponent("Halo admin"));
  assert.notEqual(s.ikon, w.ikon);
});
