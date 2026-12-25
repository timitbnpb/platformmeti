/* Harga patokan pembelian listrik pembangkit hibrida, Kepmen ESDM 264.K/EK.01/MEM.E/2026. Murni.
   Tertinggi = angka Lampiran I x faktor lokasi F (Lampiran II); terendah = 0,8 x tertinggi.
   Hibrida dengan pembangkit hidrogen: tertinggi = biaya pokok penyediaan pembangkitan diesel setempat, tanpa F.
   Satuan: kapasitas MW atau MWp menurut jenisnya, harga sen USD/kWh. Hasilnya harga patokan menurut peraturan, bukan harga kontrak. */

/** Baris Lampiran I untuk jenis dan kapasitas: di atas batas bawah, sampai dengan batas atas. */
export const barisTarif = (d, jenis, kapasitas) =>
  d.baris.find((b) => b.jenis === jenis && kapasitas > b.kapasitas_di_atas && (b.kapasitas_sampai == null || kapasitas <= b.kapasitas_sampai)) ?? null;

export const faktorLokasi = (d, wilayah) => d.faktor.find((f) => f.id === wilayah)?.f ?? null;

/** -> { tertinggi, terendah, dasar, f, baris } dalam sen USD/kWh; null bila jenis atau wilayah tidak dikenal. */
export function hargaPatokan(d, { jenis, kapasitas, wilayah, bpp }) {
  const j = d.jenis.find((x) => x.id === jenis), f = faktorLokasi(d, wilayah), rasio = d.peraturan.rasio_terendah;
  if (!j || f == null) return null;
  if (j.dasar === "bpp_diesel") return { tertinggi: bpp, terendah: bpp * rasio, dasar: bpp, f: 1, baris: null };
  const baris = barisTarif(d, jenis, kapasitas);
  if (!baris) return null;
  const tertinggi = baris.patokan_tertinggi_sen_usd_kwh * f;
  return { tertinggi, terendah: tertinggi * rasio, dasar: baris.patokan_tertinggi_sen_usd_kwh, f, baris };
}

export function hitung(m, D) {
  const d = D.data.tarif_kepmen264, h = hargaPatokan(d, m), j = d.jenis.find((x) => x.id === m.jenis);
  if (!h) return { tolak: [{ isian: "kapasitas", kunci: "tolak.baris" }] };
  const bpp = j.dasar === "bpp_diesel";
  return {
    tolak: [],
    utama: [
      { id: "tertinggi", nilai: h.tertinggi, satuan: "sen USD/kWh", desimal: 2 },
      { id: "terendah", nilai: h.terendah, satuan: "sen USD/kWh", desimal: 2 },
      { id: "faktor", nilai: h.f, satuan: "x", desimal: 2 },
      { id: "tertinggi_rp", nilai: (h.tertinggi / 100) * m.kurs, satuan: "Rp/kWh" },
    ],
    rancangan: [
      { id: "dasar", jumlah: h.dasar, satuan: "sen USD/kWh", desimal: 2, nilai: bpp ? null : `${j.no}.${h.baris.no}`, ket: bpp ? "ket.bpp" : "ket.lampiran1" },
      { id: "faktor", jumlah: h.f, satuan: "x", desimal: 2, nilai: null, ket: bpp ? "ket.tanpa_f" : "ket.lampiran2" },
      { id: "rasio", jumlah: d.peraturan.rasio_terendah, satuan: "x", desimal: 2, nilai: null, ket: "ket.rasio" },
    ],
    peringatan: [{ kunci: "ingat.patokan", nilai: {} }, ...(bpp ? [{ kunci: "ingat.bpp", nilai: {} }] : []), ...(m.wilayah.endsWith("_pulau") ? [{ kunci: "ingat.pulau", nilai: {} }] : [])],
  };
}
