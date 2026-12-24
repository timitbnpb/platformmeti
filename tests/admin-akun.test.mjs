// Tab Akun: tombol yang ditampilkan (hakBaris) tidak boleh melampaui aturan server (jagaSasaran).
import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { pathToFileURL } from "node:url";
import { jagaSasaran } from "../src/hak/inti.js";

const PUB = new URL("../public/", import.meta.url).pathname;
// pasangTabel diganti tiruan yang menyimpan opsinya, agar muat() milik tab bisa dijalankan tanpa DOM.
const TIRUAN = "data:text/javascript,export const pasangTabel = (el, o) => ((globalThis.opsiTabel = o), { muatUlang() {} });";
registerHooks({ resolve: (spec, ctx, next) => (spec === "/admin_tabel.js" ? { url: TIRUAN, shortCircuit: true } : next(spec.startsWith("/") ? pathToFileURL(PUB + spec.slice(1)).href : spec, ctx)) });
const { hakBaris, ...tab } = await import("../public/admin_akun.js");

const PERAN = ["anggota", "pengurus", "kurator", "wilayah", "admin", "super"];
const KREDENSIAL = ["status", "sandi", "surel", "dua", "taut"];

test("tindakan kredensial tampil persis saat server mengizinkan", () => {
  for (const saya of [{ id: 1, peran: "admin" }, { id: 1, peran: "super" }]) for (const peran of PERAN) for (const id of [1, 2]) {
    const r = { id, peran, status: "aktif", dua_langkah: 1 };
    let boleh = true;
    try { jagaSasaran(saya, r); } catch { boleh = false; }
    for (const k of KREDENSIAL) assert.equal(hakBaris(saya, r)[k], boleh, `${saya.peran} atas ${peran} id ${id}: ${k}`);
  }
});

test("yang ditolak: diri sendiri, admin atas admin dan super, nonaktif tanpa sandi", () => {
  const admin = { id: 1, peran: "admin" };
  assert.equal(hakBaris(admin, { id: 1, peran: "admin" }).peran, false);
  assert.equal(hakBaris(admin, { id: 1, peran: "admin" }).sesi, false);
  assert.equal(hakBaris(admin, { id: 2, peran: "admin" }).peran, false);
  assert.equal(hakBaris(admin, { id: 2, peran: "super" }).nama, false);
  assert.equal(hakBaris(admin, { id: 2, peran: "anggota", status: "nonaktif" }).sandi, false);
  assert.equal(hakBaris(admin, { id: 2, peran: "anggota", status: "aktif", dua_langkah: 0 }).dua, false);
});

test("unduh CSV (muat tanpa signal) tidak menimpa baris halaman yang sedang tampil: klik baris tetap membuka laci", async () => {
  const el = () => ({ innerHTML: "", open: false, pendengar: {}, addEventListener(j, f) { this.pendengar[j] = f; }, showModal() { this.open = true; }, setAttribute() {}, removeAttribute() {} });
  const isi = {}, host = { ...el(), querySelector: (s) => (isi[s] ||= el()) };
  const orang = (id) => ({ id, nama: "Orang " + id, surel: `o${id}@uji.test`, peran: "anggota", status: "aktif" });
  const asli = globalThis.fetch;
  globalThis.fetch = async (u) => {
    const hal = Number(new URL(u, "http://x").searchParams.get("hal") || 1);
    return new Response(JSON.stringify({ saya: 99, total: 2, hitungan: {}, akun: [orang(hal)], baris: [] }), { headers: { "content-type": "application/json" } });
  };
  try {
    tab.panelAkun({ set innerHTML(_) {}, firstElementChild: host }, { peran: "admin", kabari() {} });
    const q = { q: "", pil: [], urut: null };
    await globalThis.opsiTabel.muat({ ...q, hal: 1, signal: new AbortController().signal });
    await globalThis.opsiTabel.muat({ ...q, hal: 2 }); // jalur unduh CSV
    await host.pendengar.click({ target: { closest: () => ({ dataset: { a: "buka", id: "1" } }) } });
    assert.equal(isi["#akLaci"].open, true);
  } finally { globalThis.fetch = asli; }
});
