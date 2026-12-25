// Sumber dan tahun satu analisis, dari katalog data (/data/katalog_data.json). Dipakai cetak papan, mode pameran, dan paket data.
import { t, tanggal } from "/i18n.js";

let katalog;
export const katalogData = () => (katalog ||= fetch("/data/katalog_data.json").then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status))))).then((d) => new Map(d.berkas.map((b) => [b.berkas, b])))
  .catch(() => { katalog = null; return new Map(); }));

export async function sumberAnalisis(a) {
  const k = await katalogData();
  return a.sumber.map((f) => {
    const b = k.get(f), nama = b?.sumber?.nama || f.replace(/^.*\//, "").replace(".json", "").replaceAll(/[_-]/g, " ");
    return b?.dibangun ? `${nama} (${t("ra.per", { tgl: tanggal(b.dibangun) })})` : nama;
  }).join("; ");
}
