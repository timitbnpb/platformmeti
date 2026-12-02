/* lembar_teks.js (G45-1202, G45-1203): satu sumber teks untuk lembar fakta. Murni (tanpa DOM, tanpa fetch).
   Kartu di layar dan teks yang disalin sama-sama dibangun dari butirLembar(), jadi keduanya tidak bisa berbeda.
   f = { angka(n, { desimal, bahasa }), tanggal(iso, { bahasa }), satuan(s, bahasa), kata(kunci, param) }. */

const desimalDari = (n) => Math.min(2, (String(n).split(".")[1] || "").length);

/** Butir siap tampil untuk satu lembar dalam bahasa b ("id" | "en"). */
export function butirLembar(l, b, f) {
  return (l?.angka ?? []).map((a) => {
    const sat = f.satuan(a.satuan, b);
    return {
      id: a.id, label: a.label?.[b] ?? a.label?.id ?? a.id,
      nilai: f.angka(a.nilai, { desimal: desimalDari(a.nilai), bahasa: b }) + (sat === "%" ? "%" : sat ? " " + sat : ""),
      est: !!a.est, cara: a.cara?.[b] ?? a.cara?.id ?? "", bukti: a.tingkat_bukti, rekon: a.rekon ?? null,
      sumber: a.sumber.nama, url: a.sumber.url, tanggal: f.tanggal(a.tanggal, { bahasa: b }),
    };
  });
}

/** Teks kutipan utuh: judul, tanggal beku, satu baris per angka (nilai, sumber, tanggal periksa, tanda EST dan caranya), lalu "Kutip sebagai". */
export function teksSalin(l, b, f, alamat) {
  const nama = l.nama?.[b] ?? l.nama?.id ?? l.ref, beku = f.tanggal(l.tanggal_beku, { bahasa: b });
  const baris = butirLembar(l, b, f).map((x) => f.kata("baris", { label: x.label, nilai: x.nilai, sumber: x.sumber, tgl: x.tanggal }) + (x.est ? " " + f.kata("est", { cara: x.cara }) : ""));
  return [f.kata("judul", { nama, tgl: beku }), ...baris.map((s) => "- " + s), f.kata("kutip", { nama, tgl: beku, alamat })].join("\n");
}
