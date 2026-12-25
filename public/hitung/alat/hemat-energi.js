/* Alat 17: hemat energi bangunan. Harga dan persen hemat dari hitung_asumsi.json; isi bangunan contoh. */
import { hitung } from "../rumus/hemat-energi.js";

const contoh = (nilai) => () => ({ nilai, sumber: null, bukti: "contoh" });
const asumsi = (kunci) => (D) => D.asumsi(kunci);
// hipotesis: rata-rata daya terhadap daya terpasang; alasannya di bantu isian
const beban = (id) => ({ id, tahap: "kebutuhan", jenis: "persen", min: 20, maks: 100, asal: () => ({ nilai: 70, rendah: 50, tinggi: 90, sumber: null, bukti: "hipotesis" }) });
const angka = (id, tahap, satuan, min, maks, asal, lain) => ({ id, tahap, jenis: "angka", satuan, min, maks, asal, ...lain });

export const alat = {
  id: "hemat-energi", ikon: "tek-surya", kelompok: "pakai",
  data: [],
  untuk: ["rumah", "usaha", "pabrik", "pemda"], tujuan: ["tagihan-turun", "emisi-turun"],
  batas: ["tarif"],
  isian: [
    { id: "prov", tahap: "lokasi", jenis: "provinsi", asal: contoh("31") },
    angka("luas", "lokasi", "m2", 10, 500000, contoh(1000), { ringkas: true }),
    { id: "ber_ac", tahap: "lokasi", jenis: "saklar", asal: contoh(true) },
    { id: "tagihan", tahap: "kebutuhan", jenis: "rupiah", min: 50000, maks: 10000000000, ringkas: true, asal: contoh(25000000) },
    angka("tarif", "kebutuhan", "Rp/kWh", 300, 5000, asumsi("tarif_b2")),
    angka("hari", "kebutuhan", "hari_thn", 30, 365, contoh(300)),
    angka("ac_unit", "kebutuhan", "unit", 0, 5000, contoh(15), { ringkas: true }),
    angka("ac_pk", "kebutuhan", "PK", 0.5, 10, contoh(1.5)),
    angka("ac_jam", "kebutuhan", "jam", 0, 24, contoh(9)),
    beban("ac_beban"),
    angka("lampu_unit", "kebutuhan", "unit", 0, 100000, contoh(150), { ringkas: true }),
    angka("lampu_watt", "kebutuhan", "W", 5, 500, asumsi("lampu_lama_w")),
    angka("lampu_jam", "kebutuhan", "jam", 0, 24, contoh(10)),
    angka("motor_kw", "kebutuhan", "kW", 0, 10000, contoh(11), { ringkas: true }),
    angka("motor_jam", "kebutuhan", "jam", 0, 24, contoh(8)),
    beban("motor_beban"),
    angka("setelan", "rancangan", "°C", 16, 30, contoh(21)),
    angka("setelan_baru", "rancangan", "°C", 16, 30, contoh(25)),
    angka("led_watt", "rancangan", "W", 3, 300, (D) => ({ ...D.asumsi("lampu_led_w"), rendah: undefined, tinggi: undefined })),
    { id: "anggaran", tahap: "biaya", jenis: "rupiah", min: 0, maks: 100000000000, ringkas: true, asal: contoh(0) },
    { id: "ac_harga", tahap: "biaya", jenis: "rupiah", min: 1000000, maks: 30000000, asal: asumsi("ac_inverter_harga") },
    { id: "naik", tahap: "uang", jenis: "persen", min: -5, maks: 15, asal: asumsi("kenaikan_tarif") },
    { id: "diskonto", tahap: "uang", jenis: "persen", min: 0, maks: 30, asal: asumsi("diskonto") },
  ],
  hitung,
  lanjut: (m, h) => [
    { alat: "plts-usaha", alasan: "lanjut.plts", bawa: {} },
    { alat: "pendanaan", alasan: "lanjut.pendanaan", bawa: { capex: Math.round(h.capex.total) } },
    { alat: "karbon", alasan: "lanjut.karbon", bawa: {} },
  ],
};
