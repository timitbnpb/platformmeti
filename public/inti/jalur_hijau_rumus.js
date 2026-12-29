/* /pasar-listrik-hijau "Mau listrik hijau?": biaya per tahun tiga jalur untuk kebutuhan yang sama. Murni.
   REC ditambahkan di atas tagihan PLN; PLTS atap (biaya rata per kWh selama umur, seluruh produksi terpakai) dan PPA menggantikan tagihan. */
import { kebutuhanRec } from "./alat_rumus.js";
import { milikPlts } from "./alat_rumus_lanjut.js";

export function jalurHijau({ kwh, tarif, tarifPpa, hargaRec, pvout, plts }) {
  if (!(kwh > 0) || !(tarif > 0) || !(pvout > 0)) return null;
  const pln = kwh * tarif, kwp = kwh / pvout;
  const rec = kebutuhanRec({ mwh: kwh / 1000, target: 100, sendiri: 0, harga: hargaRec });
  const milik = milikPlts({ ...plts, kwp, pvout, tarif, porsi: 100, baterai: 0 });
  const atap = milik && milik.perKwh * kwh;
  return {
    pln, kwp,
    jalur: [
      { id: "rec", biaya: rec?.biaya ?? null, total: rec ? pln + rec.biaya : null },
      { id: "atap", biaya: atap, total: atap },
      { id: "ppa", biaya: tarifPpa > 0 ? kwh * tarifPpa : null, total: tarifPpa > 0 ? kwh * tarifPpa : null },
    ],
  };
}
