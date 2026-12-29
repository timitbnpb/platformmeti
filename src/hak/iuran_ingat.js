// src/hak/iuran_ingat.js: masa berlaku KTA untuk pengingat iuran. Tanpa tabel baru. null = tabel KTA belum ada.
import { gerbangAdm, gerbangMasuk, tanpaTabel } from "./inti.js";
import { kategoriSql } from "./iuran.js";

const KOL = "k.id AS kta_id, k.nomor_kta, k.jenis, k.nama_cetak AS nama, k.instansi, k.berlaku_sampai, CAST(julianday(k.berlaku_sampai) - julianday(date('now')) AS INTEGER) AS hari";
const SYARAT = "k.status IN ('aktif','kedaluwarsa') AND k.nomor_kta IS NOT NULL AND k.berlaku_sampai IS NOT NULL AND k.berlaku_sampai <= date('now', '+60 days')";

export async function iuranIngatSaya(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT ${KOL} FROM kta k WHERE k.akun_id = ? AND ${SYARAT}`).bind(akun.id).first()) ?? false);
}
export async function iuranIngatDaftar(env, akun) {
  gerbangAdm(akun);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT ${KOL}, ${kategoriSql("k.akun_id", "k.anggota_id")} FROM kta k WHERE ${SYARAT} ORDER BY k.berlaku_sampai, k.id LIMIT 2000`).all()).results);
}
