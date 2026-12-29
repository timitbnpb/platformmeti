/* Kalkulator insentif per proyek (/investasi#pembiayaan). Murni. Hanya insentif yang membawa `nilai` di insentif.json yang dihitung.
   v = isian model keuangan (satuan antarmuka) TANPA bea masuk dan PPN impor; porsiImpor dan beaMasuk persen, null = belum diisi.
   PPN impor hanya dibedakan untuk panas bumi dan hanya bila PPN itu menjadi biaya.
   PP 49/2022 Pasal 28 ayat (3): PPN tidak dipungut hanya atas impor yang juga dibebaskan dari bea masuk. */
import { hitungModel } from "./model_keuangan_rumus.js";
import { keParam } from "../model_keuangan_data.js";

export const PPN_PERSEN = 11; // PMK 131/2024, tarif efektif
const TEKNO = { "ins_tax_allowance_pp78": () => true, "ins_bea_masuk_pembangkit": () => true, "ins_ppn_panas_bumi": (tek) => tek === "panas-bumi" };

/** Insentif berlaku yang bisa berlaku untuk teknologi model; berNilai = masuk hitungan. */
export function insentifProyek(baris, tek) {
  const ada = baris.filter((r) => r.jenis === "fiskal" && r.status_berlaku === "berlaku");
  return ada.filter((r) => (r.nilai ? TEKNO[r.id]?.(tek) : !["ins_ppn_panas_bumi", "ins_bea_masuk_mesin"].includes(r.id))).map((r) => ({ ...r, berNilai: !!r.nilai }));
}

export function hitungInsentif(v, baris, tek, { porsiImpor = null, beaMasuk = null, pilih = null } = {}) {
  const dipakai = insentifProyek(baris, tek).filter((r) => r.berNilai && (!pilih || pilih.includes(r.id)));
  const jenis = (j) => dipakai.find((r) => r.nilai.jenis === j)?.nilai;
  const impor = porsiImpor > 0 ? porsiImpor / 100 : 0, bm = beaMasuk > 0 ? beaMasuk / 100 : 0;
  const adaPpn = !!insentifProyek(baris, tek).find((r) => r.id === "ins_ppn_panas_bumi");
  const bea = impor * bm, ppn = adaPpn ? impor * (1 + bm) * (PPN_PERSEN / 100) : 0;
  const tanpa = { ...v, capexUsdKw: v.capexUsdKw * (1 + bea + ppn), tjPorsi: 0, tjTahun: 0 };
  const ta = jenis("pengurang-neto"), bebas = !!jenis("bebas-bea-masuk"), bebasPpn = bebas && !!jenis("ppn-tidak-dipungut");
  const dengan = { ...v, capexUsdKw: v.capexUsdKw * (1 + (bebas ? 0 : bea) + (bebasPpn ? 0 : ppn)), tjPorsi: ta?.per_tahun ?? 0, tjTahun: ta?.tahun ?? 0 };
  const hitung = (x) => { const r = keParam(x); return r.kurang ? r : { v: x, ...hitungModel(r.p).ringkas }; };
  return { tanpa: hitung(tanpa), dengan: hitung(dengan) };
}
