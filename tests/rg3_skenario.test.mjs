import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { statusTarif, tarifUntukId, nilaiEkspor, skenario, statusPabrik, peristiwaPabrik, fasilitasPabrik } from "../public/rg3_skenario_hitung.js";

const baca = (f) => JSON.parse(readFileSync(new URL("../public/data/" + f, import.meta.url)));
const kd = baca("global/kebijakan_dagang.json"), radar = baca("global/radar_rantai.json"), plts = baca("rantai_plts.json");

test("tarif atas Indonesia: AD, bea imbalan, S232, semuanya berstatus", () => {
  const t = Object.fromEntries(tarifUntukId(kd.baris).map((x) => [x.jenis, x]));
  assert.deepEqual(Object.keys(t).sort(), ["antidumping", "bea-imbalan", "tarif-s232"]);
  assert.deepEqual([t.antidumping.umum, t["bea-imbalan"].umum, t["bea-imbalan"].maks, t["tarif-s232"].umum], [94.36, 73.2, 173.7, 15]);
  for (const x of Object.values(t)) assert.equal(x.status, "final");
});

test("bea teoretis = nilai tahun terakhir x jumlah tarif", () => {
  const e = nilaiEkspor(kd.dampak);
  assert.deepEqual(e, { tahun: 2025, usd: 2149451278, modul: 1257128291, sel: 892322987 }); // Comtrade 2025: modul 8541.43 + sel 8541.42
  assert.equal(e.usd, e.modul + e.sel);
  const s = skenario(tarifUntukId(kd.baris), e);
  assert.deepEqual(s.map((x) => [x.id, x.pct]), [["s232", 15], ["cvd", 88.2], ["ad", 182.56], ["maks", 283.06]]);
  assert.equal(s[0].bea, e.usd * 0.15);
});

test("masukan salah ditolak", () => {
  assert.deepEqual(tarifUntukId([]), []);
  assert.deepEqual(tarifUntukId([{ negara: "us", jenis: "antidumping", hs: ["854143"], status: "berakhir 2026", sasaran: [{ negara: "id", tarif_pct: 5 }] }, { negara: "us", jenis: "tarif-s232", hs: ["854143"], status: "berlaku", besaran: null }, { negara: "eu", jenis: "antidumping", hs: ["854143"] }]), []);
  assert.equal(nilaiEkspor(undefined), null);
  assert.equal(nilaiEkspor({ ekspor_surya_ke_as: [{ tahun: 2024, usd_as: "x" }] }), null);
  assert.deepEqual(skenario(tarifUntukId(kd.baris), null), []);
  assert.equal(statusTarif({ status: "bea sementara" }), "awal");
  assert.equal(statusTarif({}), null);
});

test("pabrik: status dan tanggal wajib, pengumuman dibedakan dari beroperasi", () => {
  const p = Object.fromEntries(peristiwaPabrik(radar.baris).map((x) => [x.id, x.status]));
  assert.deepEqual(p, { rr_yingfa: "diumumkan", rr_dssa_tmai: "diumumkan", rr_catib: "beroperasi", rr_seg_wafer: "konstruksi", rr_tmai_kendal: "beroperasi", rr_seg_sel: "beroperasi", rr_thornova_batam: "beroperasi" });
  assert.equal(statusPabrik(""), "belum_pasti");
  assert.deepEqual(peristiwaPabrik([{ negara: "id", jenis: "pabrik-baru" }]), []);
  const f = fasilitasPabrik(plts.fasilitas_lain);
  assert.equal(f.length, plts.fasilitas_lain.length);
  assert.equal(f[0].status, "beroperasi");
  assert.ok(f.every((x) => x.tanggal && x.status));
  assert.deepEqual(fasilitasPabrik([{ status: "rencana", sumber: [] }, { sumber: [{ tanggal: "2026-01-01" }] }]), []);
});

test("kamus rg3_negara: kunci id sama dengan en, semua status berlabel", () => {
  const k = baca("teks_rg3_negara.json");
  assert.deepEqual(Object.keys(k.id), Object.keys(k.en));
  for (const x of [...peristiwaPabrik(radar.baris), ...fasilitasPabrik(plts.fasilitas_lain)]) assert.ok(k.id["pb.st." + x.status], x.status);
  for (const x of tarifUntukId(kd.baris)) assert.ok(k.id["jenis." + x.jenis], x.jenis);
});
