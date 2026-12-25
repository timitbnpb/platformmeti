/* Cara menampilkan hasil model tiap kajian (inti/kajian_rumus.js): [kunci hasil, jenis, kode satuan].
   jenis: n = angka bersatuan, pct = pecahan jadi persen, thn = tahun (kosong berarti tidak tercapai sampai akhir hitungan),
   musd = miliar USD (ikut pilihan mata uang), usd = harga per unit dalam USD (ikut pilihan mata uang).
   SERI = deret utama untuk kipas skenario dan nilai target pada tahun target. Label ada di kamus: kjp.h.<kunci>, kjp.sat.<kode>. */
import { t } from "/i18n.js";
import { nf, besar, persen, uang, ada } from "/kajian_program_alat.js";
const BLEND = [["butuh", "n", "kl"], ["pasok", "n", "kl"], ["kurang", "n", "kl"], ["capai", "thn"]];
export const HASIL = {
  "plts-100gw": [["kapasitas", "n", "gwp"], ["kurang", "n", "gwp"], ["capai", "thn"], ["tambah_perlu", "n", "gwp_thn"], ["dana", "musd"], ["listrik", "n", "twh"], ["pangsa_listrik", "pct"], ["emisi", "n", "mtco2"], ["lahan", "n", "ha"], ["baterai", "n", "gwh"], ["kerja", "n", "orang"], ["modul_dn", "pct"]],
  b50: [["neraca_dana", "musd", "per_thn"], ...BLEND, ["kadar_nyata", "pct"], ["cpo", "n", "t"], ["pangsa_cpo", "pct"], ["ekspor_sisa", "n", "t"], ["ekspor_ubah", "pct"], ["harga_fame", "usd", "per_l"], ["insentif", "musd", "per_thn"], ["pungutan", "musd", "per_thn"], ["hemat_impor", "n", "kl"], ["emisi", "n", "mtco2"], ["lahan_setara", "n", "ha"]],
  e10: [["kurang", "n", "kl"], ["butuh", "n", "kl"], ["pasok", "n", "kl"], ["capai", "thn"], ["bahan_t", "n", "t"], ["tetes_terpakai", "pct"], ["lahan", "n", "ha"], ["selisih_harga", "usd", "per_l"], ["beban", "musd", "per_thn"], ["hemat_impor", "n", "kl"], ["emisi", "n", "mtco2"]],
  "green-refinery-saf": [["kurang", "n", "kl"], ["butuh", "n", "kl"], ["pasok", "n", "kl"], ["capai", "thn"], ["bahan_t", "n", "t"], ["jelantah_terpakai", "pct"], ["residu_terpakai", "pct"], ["cpo", "n", "t"], ["beban", "musd", "per_thn"], ["kenaikan_avtur", "pct"], ["dana", "musd"], ["emisi", "n", "mtco2"]],
  psel: [["biaya_layanan", "usd", "per_t"], ["fasilitas", "n", "fas"], ["kurang", "n", "fas"], ["capai", "thn"], ["olah", "n", "tpd"], ["pangsa_sampah", "pct"], ["daya", "n", "mw"], ["listrik", "n", "twh"], ["dana", "musd"], ["biaya_ton", "usd", "per_t"], ["pendapatan_ton", "usd", "per_t"], ["emisi", "n", "mtco2"], ["abu", "n", "tpd"]],
  "jaringan-penyimpanan": [["tertahan", "n", "gw"], ["transmisi", "n", "kms"], ["kurang", "n", "kms"], ["capai", "thn"], ["km_perlu", "n", "kms_thn"], ["simpan", "n", "gw"], ["simpan_capai", "thn"], ["terbarukan", "n", "gw"], ["terbuang", "n", "twh"], ["dana_transmisi", "musd"], ["dana_simpan", "musd"]],
  "energi-baru": [["pltn_biaya", "usd", "per_mwh"], ["pltn_mulai", "thn"], ["pltn_mundur", "n", "thn"], ["pltn_dana", "musd"], ["pltn_listrik", "n", "twh"], ["h2_biaya", "usd", "per_kg"], ["h2_selisih", "usd", "per_kg"], ["h2_hijau", "n", "t"], ["h2_listrik", "n", "twh"], ["h2_elektroliser", "n", "gw"], ["h2_emisi", "n", "mtco2"], ["h2_emisi_jaringan", "n", "kgco2_kg"]],
  "pembiayaan-transisi": [["kurang", "musd"], ["nyata", "musd", "per_thn"], ["capai", "thn"], ["publik_perlu", "musd", "per_thn"], ["jetp_terserap", "pct"], ["listrik_indonesia", "usd", "per_kwh"], ["listrik_pembanding", "usd", "per_kwh"], ["selisih_modal", "pct"], ["ruang_harga", "usd", "per_kwh"]],
};
const blend = { k: "pasok_maks", sat: "kl", target: (m) => m.hasil.butuh };
export const SERI = {
  "plts-100gw": { k: "terpasang", sat: "gwp", target: (m, p) => p.target_gw },
  b50: blend, e10: blend, "green-refinery-saf": blend,
  psel: { k: "fasilitas", sat: "fas", target: (m, p) => p.fasilitas_target },
  "jaringan-penyimpanan": { k: "transmisi", sat: "kms", target: (m, p) => p.transmisi_target_km },
  "energi-baru": { k: "pltn", sat: "gw", target: (m, p) => p.pltn_target_gw, tahun: (p) => p.pltn_tahun_target },
  "pembiayaan-transisi": { k: "nyata", sat: "musd_thn", target: (m, p) => p.kebutuhan_usd_miliar_tahun },
};
export const defHasil = (kode, k) => HASIL[kode]?.find((x) => x[0] === k) || [k, "n"];
/** Satu hasil model sebagai teks: angka, satuan, dan mata uang pilihan. Tahun kosong berarti target tidak tercapai dalam masa hitung. */
export function hasilTeks(kode, k, v, mata = "usd") {
  const [, j, s] = defHasil(kode, k), sat = s ? " " + t("kjp.sat." + s) : "";
  if (j === "thn") return ada(v) ? String(v) : t("kjp.tak_capai");
  if (!ada(v)) return t("kjp.belum");
  return j === "pct" ? persen(v) : j === "musd" ? uang(v * 1e9, mata) + sat : j === "usd" ? uang(v, mata) + sat : (Math.abs(v) >= 1e6 ? besar(v) : nf(v)) + sat;
}
/** Nilai dan satuan untuk grafik (tornado): persen dikali 100, uang tetap dalam USD. */
export function hasilGrafik(kode, k) {
  const [, j, s] = defHasil(kode, k);
  return { kali: j === "pct" ? 100 : 1, satuan: j === "pct" ? "%" : j === "musd" ? `${t("kjp.sat.musd")}${s ? " " + t("kjp.sat." + s) : ""}` : j === "usd" ? `USD ${s ? t("kjp.sat." + s) : ""}` : j === "thn" ? "" : t("kjp.sat." + s) };
}
