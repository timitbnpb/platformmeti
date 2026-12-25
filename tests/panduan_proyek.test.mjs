// /panduan-proyek: skema data sumber, rujukan (tahap, regulasi, istilah, sertifikat, organisasi, proyek) benar ada,
// null selalu beralasan, hasil pemecah sinkron, dan contoh rusak DITOLAK.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { bangun, bersih, ENERGI } from "../scripts/pipa/panduan_proyek.mjs";
import { tujuanPanduan } from "../public/inti/panduan_taut.js";

const baca = (p) => JSON.parse(readFileSync(new URL("../" + p, import.meta.url), "utf8"));
const asli = (n) => baca(`data/panduan_proyek/${n}.json`);
const id = (a) => new Set(a.map((x) => x.id));
const RUJUK = {
  regulasi: id(baca("public/data/regulasi.json").baris),
  sertifikat: id(baca("public/data/sertifikasi.json").skema),
  istilah: id(baca("public/data/istilah.json").istilah),
  org: id(baca("public/data/organisasi.json").baris),
  proyek: id(baca("public/data/proyek.json").baris),
};
const sumberData = () => ({ tahap: asli("tahap_karakter"), cara: asli("cara_membuat").cara, fepcom: asli("fepcom"), kons: asli("konsorsium"), tim: asli("tim_proyek"), studi: asli("studi_kelayakan"), garis: asli("garis_waktu"), istilah: asli("istilah_proyek") });

/* null tanpa alasan: {nilai: null} wajib alasan; "x": null wajib x_alasan */
function nullTanpaAlasan(v, jalur = "", out = []) {
  if (Array.isArray(v)) v.forEach((x, i) => nullTanpaAlasan(x, `${jalur}[${i}]`, out));
  else if (v && typeof v === "object") {
    if ("nilai" in v && v.nilai === null && !v.alasan) out.push(jalur + ".nilai");
    for (const [k, x] of Object.entries(v)) {
      if (x === null && ["biaya", "tolok_ukur", "persen", "contoh"].includes(k) && !(v[k + "_alasan"] || v.alasan)) out.push(`${jalur}.${k}`);
      nullTanpaAlasan(x, `${jalur}.${k}`, out);
    }
  }
  return out;
}

export function periksa(D) {
  const salah = [], ada = (jenis, x, di) => RUJUK[jenis].has(x) || salah.push(`${di}: ${jenis} tidak ada: ${x}`);
  for (const e of Object.keys(ENERGI)) {
    const t = D.tahap.energi[e], g = D.garis.energi[e];
    if (!t?.tahap?.length || !g?.skala?.length || !D.fepcom.energi[e]) { salah.push("energi tidak lengkap: " + e); continue; }
    const tahap = id(t.tahap);
    for (const s of t.tahap) for (const r of s.izin) ada("regulasi", r, `${e}.${s.id}`);
    for (const s of g.skala) for (const x of s.tahap) for (const k of x.tahap_karakter) if (!tahap.has(k)) salah.push(`${e}.garis.${x.id}: tahap tidak ada: ${k}`);
    for (const u of D.fepcom.energi[e].urutan) if (!tahap.has(u.tahap)) salah.push(`${e}.fepcom: tahap tidak ada: ${u.tahap}`);
    for (const b of D.tim.bidang) { if (![1, 2, 3].includes(b.bobot[e])) salah.push(`${b.id}: bobot ${e}`); for (const k of b.tahap[e] || []) if (!tahap.has(k)) salah.push(`${b.id}.${e}: tahap tidak ada: ${k}`); }
    for (const h of Object.values(D.fepcom.energi[e].huruf)) for (const c of h.contoh || []) ada("org", c.id, `${e}.fepcom`);
  }
  for (const [n, c] of Object.entries(D.cara)) {
    if (!ENERGI[c.energi] || !c.langkah.length) salah.push("cara rusak: " + n);
    for (const l of c.legal) if (l.id_regulasi) ada("regulasi", l.id_regulasi, n);
  }
  for (const b of D.tim.bidang) for (const s of b.sertifikat_id) ada("sertifikat", s, b.id);
  for (const x of D.istilah.sudah_ada) ada("istilah", x.id_lama, "istilah");
  const ps = D.kons.psel;
  for (const x of [...ps.tahap_1, ...ps.jalur_lama, ...ps.tahap_2.daftar]) if (x.proyek_id) ada("proyek", x.proyek_id, "psel");
  return salah.concat(nullTanpaAlasan(D).map((j) => "null tanpa alasan: " + j));
}

test("data sumber: jumlah, rujukan, dan null beralasan", () => {
  const D = sumberData();
  assert.deepEqual(periksa(D), []);
  assert.deepEqual([Object.keys(D.tahap.energi).length, Object.keys(D.cara).length, D.studi.komponen.length, D.tim.bidang.length, D.kons.proses.length, D.kons.kasus.length, D.istilah.baru.length], [10, 19, 12, 12, 15, 5, 66]);
});

test("contoh rusak DITOLAK", () => {
  const rusak = (ubah) => { const D = sumberData(); ubah(D); return periksa(D).join("\n"); };
  assert.match(rusak((D) => D.tahap.energi.surya.tahap[2].izin.push("uu-99-1900")), /regulasi tidak ada/);
  assert.match(rusak((D) => { D.fepcom.energi.surya.urutan[0].tahap = "khayal"; }), /tahap tidak ada/);
  assert.match(rusak((D) => D.tim.bidang[0].sertifikat_id.push("palsu")), /sertifikat tidak ada/);
  assert.match(rusak((D) => D.istilah.sudah_ada.push({ id_lama: "tidak-ada", tahap: "pra" })), /istilah tidak ada/);
  assert.match(rusak((D) => { D.cara.psel.legal[0].biaya = null; delete D.cara.psel.legal[0].biaya_alasan; }), /null tanpa alasan/);
  assert.match(rusak((D) => { delete D.tahap.energi.nuklir; }), /tidak lengkap/);
});

test("hasil pemecah sinkron dengan sumber, tanpa catatan kerja, dan istilah baru masuk kamus", () => {
  const out = bangun();
  for (const [n, isi] of Object.entries(out)) assert.deepEqual(baca(`public/data/panduan_proyek/${n}.json`), JSON.parse(JSON.stringify(isi)), `${n}: jalankan node scripts/pipa/panduan_proyek.mjs`);
  for (const c of Object.keys(asli("cara_membuat").cara)) assert.ok(existsSync(new URL(`../public/data/panduan_proyek/cara/${c}.json`, import.meta.url)), c);
  assert.doesNotMatch(JSON.stringify(out), /organisasi\.json|tahap_karakter\.|dana-kerja\.json|psel\.json|yang dibuka|not opened|[\u2013\u2014]/);
  assert.equal(bersih("belum dibuka"), "belum diperiksa");
  const nama = new Set(out.istilah.istilah.flatMap((x) => [x.nama, x.id]));
  assert.ok(out.istilah.istilah.length >= 66 && nama.has("DSCR"));
});

test("tautan kaki halaman membawa energi yang tepat", () => {
  assert.equal(tujuanPanduan("/angin"), "/panduan-proyek?energi=bayu");
  assert.equal(tujuanPanduan("/topik/panas-bumi"), "/panduan-proyek?energi=panas_bumi");
  assert.equal(tujuanPanduan("/topik", "?id=nuklir"), "/panduan-proyek?energi=nuklir");
  assert.equal(tujuanPanduan("/kerja"), "/panduan-proyek");
});

test("hasil: bahasa tidak tertukar, garis waktu berurutan, label resmi, porsi dan sumber lemah terbaca", () => {
  const out = bangun();
  const inggrisDiId = (v, out2 = []) => {
    if (v && typeof v === "object") { if (typeof v.id === "string" && /No example company|No suitable|records no/.test(v.id)) out2.push(v.id); Object.values(v).forEach((x) => inggrisDiId(x, out2)); }
    return out2;
  };
  assert.deepEqual(inggrisDiId(out), []);
  assert.equal(bersih("organisasi.json belum mencatat kontraktor."), "Belum ada contoh perusahaan yang tercatat.");
  assert.doesNotMatch(JSON.stringify(out), /pada riset ini\.|data hidrogen situs|Contoh karangan/);
  for (const e of Object.keys(ENERGI)) {
    const D = out[`energi/${e}`];
    for (const s of D.skala) assert.deepEqual(s.tahap.map((x) => x.mulai_bulan), s.tahap.map((x) => x.mulai_bulan).sort((a, b) => a - b), `${e}: garis waktu tidak berurutan`);
    for (const x of D.tahap) for (const r of x.izin) assert.ok(D.aturan[r], `${e}: aturan tanpa label ${r}`);
    const n = out.fepcom.energi[e].porsi_biaya.nilai;
    if (n) assert.ok([n.peralatan_pct ?? n.modul_dan_inverter_pct_EST, n.pemasangan_pct ?? n.balance_of_system_dan_lain_pct].every(Number.isFinite), `${e}: bentuk porsi tidak dikenal`);
  }
  for (const b of out.tim.bidang) for (const s of b.sertifikat_id) assert.ok(out.tim.sertifikat[s]?.id, s);
  assert.equal(out["cara/bioetanol"].ukuran.tanda, "tinjau");
});
