/* Paket "laporan": figur dari laporan lembaga yang digambar ulang. Data per figur (sudah berbentuk hasil hitung, RUANG-ANALISIS.md) ada di
   public/data/figur_laporan_<kelompok>.json; angka platform disisipkan hidup dari angka_kunci.json lewat `kita`, jadi ikut berubah bila angka utama diperbarui.
   kita: { id: <id angka_kunci>, label: {id,en,zh}, kolom: "v" | <kunci seri>, faktor?: 1, sebagai?: "baris" | "ref" }. Tanpa DOM. */
export function sisipkan(hasil, kita, angkaKunci) {
  if (!kita) return hasil;
  const a = angkaKunci?.angka?.find((x) => x.id === kita.id);
  if (typeof a?.nilai !== "number") return hasil; // angka utama tidak ada: figur tetap tampil tanpa pembanding
  const v = a.nilai * (kita.faktor ?? 1);
  if (kita.sebagai === "ref") return { ...hasil, ref: v, refNama: kita.label };
  return { ...hasil, baris: [...hasil.baris, { label: kita.label, [kita.kolom || "v"]: v, kita: true }] };
}
export const hitungFigur = (id) => (data) => {
  const [berkas, d] = Object.entries(data).find(([f]) => f.startsWith("figur_laporan")) || [];
  const f = d?.figur?.[id];
  if (!f) throw new Error(`${berkas}: ${id}`);
  return sisipkan(f.hasil, f.kita, data["angka_kunci.json"]);
};
/* satu fungsi untuk semua id: katalog menyebut id, datanya yang membedakan */
export const hitung = new Proxy({}, { get: (_, id) => hitungFigur(String(id)), has: () => true });
