// src/hak/statistik.js: fungsi domain statistik di balik pintu D1 hak.js. Dipecah dari hak.js (butir 41) tanpa mengubah perilaku; modul lain hanya mengimpor ../hak.js.
import { K_ANON_STAT, tekanBaris, tekanAngka } from "../anon.js";
import { tekan } from "../../public/inti/anon.js";
import { gDaftar, salah, tanpaTabel } from "./inti.js";

/* ========================= Gelombang 4, fitur 70: statistik keanggotaan (tanpa tabel baru) ========================= */
// Hanya agregat SQL (COUNT, GROUP BY) pada kta, profil, pendaftaran; satu batch. Tidak ada kolom nama, surel, telepon, atau id akun di hasil. Sel kecil ditekan di sini (src/anon.js), bukan di klien.
// Wilayah (WL) selalu dikunci ke cakupan_prov akunnya; parameter prov dari klien diabaikan untuk peran itu. WL tanpa cakupan = nol baris (R11 2.6).
export const MAKS_BULAN_STAT = 60;
const RE_BULAN = /^\d{4}-(0[1-9]|1[0-2])$/;
export const wibTgl = (ms) => new Date(ms + 7 * 3600e3).toISOString().slice(0, 10);
const bulanKe = (b, d) => { const [y, m] = b.split("-").map(Number); const t = y * 12 + (m - 1) + d; return `${String(Math.floor(t / 12)).padStart(4, "0")}-${String((t % 12) + 1).padStart(2, "0")}`; };
const selisihBulan = (a, b) => { const [y1, m1] = a.split("-").map(Number), [y2, m2] = b.split("-").map(Number); return (y2 - y1) * 12 + (m2 - m1); };
const epochWib = (tgl) => Math.floor(Date.parse(tgl + "T00:00:00Z") / 1000) - 7 * 3600; // 00:00 WIB tanggal itu
const median = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), i = s.length >> 1; return s.length % 2 ? s[i] : (s[i - 1] + s[i]) / 2; };

/** { dari, sampai } bulan "YYYY-MM"; bawaan 12 bulan terakhir; maks 60 bulan (422 bila lebih). */
export function rentangStat(dari, sampai, kini_ = Date.now()) {
  const ini = wibTgl(kini_).slice(0, 7);
  const s = sampai ?? ini, d = dari ?? bulanKe(s, -11);
  if (!RE_BULAN.test(s) || !RE_BULAN.test(d) || d > s) throw salah("rentang tidak sah");
  if (selisihBulan(d, s) + 1 > MAKS_BULAN_STAT) throw salah("rentang maksimal 60 bulan");
  return { dari: d, sampai: s };
}

// prov: kode provinsi (dua digit) atau null. Hasil: bentuk di KONTRAK LAPORAN-BACKEND (statistik).
export async function statistikKeanggotaan(env, akun, { dari, sampai, prov = null } = {}, kini_ = Date.now()) {
  gDaftar(akun, "statistik_anggota", "baca");
  const wilayah = akun.peran === "wilayah";
  const lingkup = wilayah ? (akun.cakupan_prov ?? null) : (prov ?? null); // WL: dari akun, parameter klien diabaikan
  if (lingkup !== null && !/^\d{2}$/.test(String(lingkup))) throw salah("provinsi tidak sah");
  const R = rentangStat(dari, sampai, kini_);
  const hari = wibTgl(kini_), h30 = wibTgl(kini_ + 30 * 86400e3), h60 = wibTgl(kini_ + 60 * 86400e3), h90 = wibTgl(kini_ + 90 * 86400e3);
  const awal = R.dari + "-01", akhir = bulanKe(R.sampai, 1) + "-01"; // [awal, akhir)
  const dEpoch = epochWib(awal), aEpoch = epochWib(akhir), nowSec = Math.floor(kini_ / 1000);
  const P = lingkup === null ? [null, null] : [lingkup, lingkup]; // (? IS NULL OR kode = ?)
  const FP = "(? IS NULL OR p.kode_prov = ?)";
  const AKTIF = "(k.status = 'aktif' AND (k.berlaku_sampai IS NULL OR k.berlaku_sampai >= ?))";
  const dasar = "FROM kta k LEFT JOIN profil p ON p.akun_id = k.akun_id";
  return tanpaTabel(async () => {
    if (wilayah && !lingkup) return { prov: null, terkunci: true, kosong: true, k: K_ANON_STAT, rentang: R, bulan: [], kartu: null, bulanan: [], kohort: [], provinsi: [], dibuat: nowSec }; // WL tanpa cakupan: nol baris
    const [kartu, baru, lepas, lalu, kohort, sebaran, konv, lama] = await env.DB.batch([
      env.DB.prepare(`SELECT SUM(CASE WHEN ${AKTIF} THEN 1 ELSE 0 END) AS aktif,
          SUM(CASE WHEN (k.status = 'aktif' AND k.berlaku_sampai < ?) OR k.status = 'kedaluwarsa' THEN 1 ELSE 0 END) AS kedaluwarsa,
          SUM(CASE WHEN ${AKTIF} AND k.berlaku_sampai <= ? THEN 1 ELSE 0 END) AS jt30,
          SUM(CASE WHEN ${AKTIF} AND k.berlaku_sampai <= ? THEN 1 ELSE 0 END) AS jt60,
          SUM(CASE WHEN ${AKTIF} AND k.berlaku_sampai <= ? THEN 1 ELSE 0 END) AS jt90
        ${dasar} WHERE ${FP}`).bind(hari, hari, hari, h30, hari, h60, hari, h90, ...P),
      env.DB.prepare(`SELECT strftime('%Y-%m', k.dibuat + 25200, 'unixepoch') AS b, COUNT(*) AS n ${dasar} WHERE k.status <> 'tertunda' AND k.dibuat >= ? AND k.dibuat < ? AND ${FP} GROUP BY b`).bind(dEpoch, aEpoch, ...P),
      env.DB.prepare(`SELECT substr(k.berlaku_sampai, 1, 7) AS b, COUNT(*) AS n ${dasar} WHERE k.status IN ('aktif','kedaluwarsa') AND k.berlaku_sampai >= ? AND k.berlaku_sampai < ? AND k.berlaku_sampai < ? AND ${FP}
          AND NOT EXISTS (SELECT 1 FROM iuran_bayar i WHERE i.kta_id = k.id AND i.status = 'lunas' AND i.diputus_pada > CAST(strftime('%s', k.berlaku_sampai) AS INTEGER)) GROUP BY b`).bind(awal, akhir, hari, ...P),
      // aktif awal bulan (pendekatan): yang dibuat sebelum awal rentang dikurangi yang masa berlakunya berakhir sebelum awal rentang; sisanya dihitung per bulan di JS
      env.DB.prepare(`SELECT (SELECT COUNT(*) ${dasar} WHERE k.status <> 'tertunda' AND k.dibuat < ? AND ${FP}) AS dibuat_lalu,
          (SELECT COUNT(*) ${dasar} WHERE k.status IN ('aktif','kedaluwarsa','dicabut') AND k.berlaku_sampai < ? AND k.dibuat < ? AND ${FP}) AS habis_lalu`).bind(dEpoch, ...P, awal, dEpoch, ...P),
      env.DB.prepare(`SELECT k.tahun_masuk AS tahun, COUNT(*) AS n, SUM(CASE WHEN ${AKTIF} THEN 1 ELSE 0 END) AS aktif ${dasar} WHERE k.status <> 'tertunda' AND k.tahun_masuk IS NOT NULL AND ${FP} GROUP BY k.tahun_masuk ORDER BY k.tahun_masuk LIMIT 80`).bind(hari, ...P),
      env.DB.prepare(`SELECT p.kode_prov AS prov, COUNT(*) AS n ${dasar} WHERE ${AKTIF} AND p.kode_prov IS NOT NULL AND ${FP} GROUP BY p.kode_prov ORDER BY n DESC, p.kode_prov LIMIT 40`).bind(hari, ...P),
      env.DB.prepare("SELECT SUM(CASE WHEN bayar = 'lunas' THEN 1 ELSE 0 END) AS lunas, COUNT(*) AS n FROM pendaftaran WHERE status = 'disetujui' AND diputus_pada >= ? AND (? IS NULL OR prov = ?)").bind(nowSec - 30 * 86400, ...P),
      env.DB.prepare("SELECT (diputus_pada - dibuat) AS d FROM pendaftaran WHERE status IN ('disetujui','ditolak') AND diputus_pada >= ? AND diputus_pada < ? AND (? IS NULL OR prov = ?) ORDER BY d LIMIT 5000").bind(dEpoch, aEpoch, ...P),
    ]);
    const K = K_ANON_STAT, k0 = kartu.results[0];
    const peta = (r) => Object.fromEntries(r.results.map((x) => [x.b, x.n]));
    const mB = peta(baru), mL = peta(lepas);
    const bulan = Array.from({ length: selisihBulan(R.dari, R.sampai) + 1 }, (_, i) => bulanKe(R.dari, i));
    // aktif awal tiap bulan = (dibuat sebelum rentang + dibuat dalam rentang sebelum bulan itu) - (habis sebelum rentang + habis dalam rentang sebelum bulan itu)
    let cum = lalu.results[0].dibuat_lalu - lalu.results[0].habis_lalu;
    const aktifAwal = bulan.map((b, i) => { if (i > 0) cum += (mB[bulan[i - 1]] ?? 0) - ((mL[bulan[i - 1]] ?? 0)); return Math.max(0, cum); });
    const sBaru = tekanBaris(bulan.map((b) => ({ bulan: b, n: mB[b] ?? 0 })), K), sLepas = tekanBaris(bulan.map((b) => ({ bulan: b, n: mL[b] ?? 0 })), K);
    const bulanan = bulan.map((b, i) => {
      // aktif_awal[i] - aktif_awal[i-1] = baru[i-1] - lepas[i-1]: dua nilai berurutan akan membuka sel tertekan bulan sebelumnya. Tampil hanya bila baru dan lepas bulan sebelumnya sama-sama tampil.
      const bb = sBaru.sel[i], ll = sLepas.sel[i], aw = i > 0 && (sBaru.sel[i - 1].tekan || sLepas.sel[i - 1].tekan) ? null : tekanAngka(aktifAwal[i], K);
      const lepasOk = !ll.tekan && aw !== null && aw > 0;
      return { bulan: b, baru: bb.n, tidak_diperpanjang: ll.n, aktif_awal: aw, tingkat_lepas: lepasOk ? Math.round((ll.n / aw) * 10000) / 10000 : null, tekan: !!(bb.tekan || ll.tekan) };
    });
    const sKoh = tekanBaris(kohort.results.map((x) => ({ tahun: x.tahun, n: x.n, aktif: x.aktif })), K);
    const sProv = tekanBaris(sebaran.results.map((x) => ({ prov: x.prov, n: x.n })), K);
    const kv = konv.results[0], selKonv = kv.n >= K ? { lunas: tekanAngka(kv.lunas, K), dari: kv.n, persen: kv.lunas > 0 && kv.lunas < K ? null : Math.round((kv.lunas / kv.n) * 1000) / 10 } : null;
    const ld = lama.results.map((x) => x.d);
    // Total hanya tampil bila TIDAK ada sel tertekan di dimensinya: total dikurangi sel tampil tidak boleh membuka (atau membatasi) sel tertekan.
    const totalAman = (sb) => (sb.sel.some((x) => x.tekan) ? null : sb.total);
    // jatuh tempo kumulatif (30, 60, 90): selisih dua nilai membuka jendela di antaranya; tampil hanya bila semua jendela sampai batas itu tidak kecil.
    const jw = [k0.jt30 ?? 0, (k0.jt60 ?? 0) - (k0.jt30 ?? 0), (k0.jt90 ?? 0) - (k0.jt60 ?? 0)], jt = [];
    jw.forEach((n, i) => { jt.push(jw.slice(0, i + 1).every((x) => x === 0 || x >= K) ? [k0.jt30, k0.jt60, k0.jt90][i] ?? 0 : null); });
    return {
      prov: lingkup, terkunci: wilayah, k: K, dibuat: nowSec, rentang: R, bulan,
      kartu: {
        aktif: tekanAngka(k0.aktif ?? 0, K), kedaluwarsa: tekanAngka(k0.kedaluwarsa ?? 0, K),
        jatuh_tempo: { "30": jt[0], "60": jt[1], "90": jt[2] },
        konversi_30h: selKonv, lama_keputusan_hari: ld.length >= K ? Math.round((median(ld) / 86400) * 10) / 10 : null,
      },
      bulanan, totals: { baru: totalAman(sBaru), tidak_diperpanjang: totalAman(sLepas) },
      kohort: sKoh.sel.map(({ tahun, n, aktif, tekan }) => ({ tahun, n, aktif: tekan ? null : tekanAngka(aktif, K), tekan })), kohort_total: totalAman(sKoh),
      provinsi: sProv.sel.map(({ prov: p, n, tekan }) => ({ prov: p, n, tekan })), provinsi_total: totalAman(sProv),
    };
  });
}
