/* Simulasi pajak karbon (/karbon): fungsi murni. 1 tCO2e/MWh = 1 kgCO2e/kWh, jadi Rp/kg x t/MWh = Rp/kWh. */
// ponytail: satu faktor emisi rata-rata untuk seluruh listrik kena; per unit pembangkit kalau data PTBAE per unit terbit.
const porsi = (x, nama) => { if (!(x >= 0 && x <= 1)) throw new RangeError(nama + " 0..1"); return x; };
const positif = (x, nama) => { if (!(Number.isFinite(x) && x >= 0)) throw new RangeError(nama + " >= 0"); return x; };

/**
 * @param {object} m
 * @param {number} m.tarifRpPerKg
 * @param {number} m.faktorTPerMwh  intensitas pembangkit yang dikenai
 * @param {number} m.listrikKenaMwh produksi pembangkit yang dikenai, per tahun
 * @param {number} [m.porsiKena]  bagian emisi di atas batas gratis yang dikenai, 0..1
 * @param {number} [m.batasGratisTPerMwh] intensitas bebas pajak (cap and tax)
 * @param {number} [m.porsiDiteruskan] bagian biaya yang sampai ke tarif, 0..1
 * @param {number} [m.penjualanMwh] seluruh listrik terjual tempat biaya disebar
 * @param {{id:string,tarifRpPerKwh:number,kwhBulan:number,porsiDiteruskan?:number}[]} [m.golongan]
 */
export function hitungPajak({ tarifRpPerKg, faktorTPerMwh, listrikKenaMwh, porsiKena = 1, batasGratisTPerMwh = 0,
  porsiDiteruskan = 1, penjualanMwh = listrikKenaMwh, golongan = [] }) {
  positif(tarifRpPerKg, "tarif"); positif(faktorTPerMwh, "faktor"); positif(listrikKenaMwh, "listrik");
  positif(batasGratisTPerMwh, "batasGratisTPerMwh"); porsi(porsiKena, "porsiKena"); porsi(porsiDiteruskan, "porsiDiteruskan");
  if (!(penjualanMwh > 0)) throw new RangeError("penjualanMwh > 0");
  const intensitasKena = Math.max(0, faktorTPerMwh - batasGratisTPerMwh) * porsiKena;
  const emisiKenaT = intensitasKena * listrikKenaMwh;
  const penerimaanRp = emisiKenaT * 1000 * tarifRpPerKg;
  const biayaPembangkit = tarifRpPerKg * intensitasKena;            // Rp/kWh di pembangkit yang dikenai
  const biayaSebar = penerimaanRp / (penjualanMwh * 1000);          // Rp/kWh bila disebar ke semua penjualan
  return {
    emisiKenaT, penerimaanRp,
    biayaPembangkitRpPerKwh: biayaPembangkit,
    kenaikanRpPerKwh: biayaSebar * porsiDiteruskan,
    tidakDiteruskanRp: penerimaanRp * (1 - porsiDiteruskan),        // ditanggung produsen atau subsidi/kompensasi
    golongan: golongan.map((g) => {
      positif(g.kwhBulan, "kwhBulan");
      if (!(g.tarifRpPerKwh > 0)) throw new RangeError("tarifRpPerKwh > 0");
      const kenaikan = biayaSebar * porsi(g.porsiDiteruskan ?? porsiDiteruskan, "porsiDiteruskan golongan");
      return { id: g.id, kenaikanRpPerKwh: kenaikan, kenaikanRpBulan: kenaikan * g.kwhBulan, persenTagihan: (kenaikan / g.tarifRpPerKwh) * 100 };
    }),
  };
}
