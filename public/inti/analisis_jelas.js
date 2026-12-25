/* "Jelaskan grafik ini" (B59): kalimat deterministik dari hasil hitung, tanpa model. Fungsi MURNI: mengembalikan
   daftar [kunci kamus, parameter]; kartu yang menerjemahkan. Nilai kosong dilewati, tidak pernah dianggap 0. */
const ada = (v) => typeof v === "number" && Number.isFinite(v);

/** Deret [label, nilai] yang dibandingkan menurut bentuk grafik. waktu = labelnya tahun atau bulan (urut waktu). */
export function deret(bentuk, h, L = (x) => String(x)) {
  const b = h.baris || [];
  let d;
  if (bentuk === "sebar") d = b.map((r) => [L(r.label), r.y]);
  else if (bentuk === "dumbbell") d = b.map((r) => [L(r.label), ada(r.a) && ada(r.b) ? r.b - r.a : null]);
  else if (bentuk === "tumpuk") d = b.map((r) => { const a = h.seri.map((s) => r[s.k]).filter(ada); return [L(r.label), a.length ? a.reduce((x, y) => x + y, 0) : null]; });
  else if (bentuk === "garis") d = b.map((r) => [L(r.label), r[h.seri[0].k]]);
  else if (bentuk === "tabel") d = b.map((r) => [L(r.label), r[h.kolom[0].k]]);
  else if (bentuk === "mekko") d = b.map((r) => [L(r.label), h.seri.map((s) => r[s.k]).filter(ada).reduce((x, y) => x + y, 0)]);
  else if (bentuk === "panel" || bentuk === "peringkat") d = h.seri.map((s) => [L(s.nama), b.at(-1)?.[s.k]]);
  else if (bentuk === "gelembung") d = b.map((r) => [L(r.label), r.y]);
  else if (bentuk === "rentang") d = b.map((r) => [L(r.label), r.t ?? (r.a + r.b) / 2]);
  else if (bentuk === "tornado") d = b.map((r) => [L(r.label), Math.abs(r.b - r.a)]);
  else if (bentuk === "susut") d = b.map((r) => [L(r.label), r.b]);
  else if (bentuk === "jembatan") d = b.filter((r) => !r.total).map((r) => [L(r.label), r.v]);
  else if (bentuk === "aliran") d = b.map((r) => [`${L(r.dari)}, ${L(r.ke)}`, r.v]);
  else if (bentuk === "harvey") d = b.map((r) => [`${L(r.label)}, ${L(r.kolom)}`, r.v]);
  else if (bentuk === "panas") d = b.map((r) => [`${L(r.label)}, ${L(r.kolom)}`, r.v]);
  else d = b.map((r) => [L(r.label), r.v]);
  d = d.filter(([, v]) => ada(v));
  return { butir: d, waktu: d.length > 1 && d.every(([l]) => /^(19|20)\d\d(-\d\d)?$/.test(l)) };
}

/** o = { L, fmt(angka), satuan, bukti }. */
export function jelaskan(bentuk, h, { L, fmt, satuan, bukti }) {
  const { butir, waktu } = deret(bentuk, h, L);
  if (!butir.length) return [["jls.kosong", {}]];
  const urut = butir.toSorted((x, y) => y[1] - x[1]), [atas, bawah] = [urut[0], urut.at(-1)];
  const ukur = bentuk === "sebar" || bentuk === "gelembung" ? L(h.sumbu.y) : bentuk === "tabel" ? L(h.kolom[0].judul) : bentuk === "garis" ? L(h.seri[0].nama) : bentuk === "dumbbell" ? `${L(h.kepB)} - ${L(h.kepA)}` : "";
  const poin = L({ id: "poin persen", en: "percentage points", zh: "个百分点" }); // selisih dua persentase
  const s = bentuk === "dumbbell" && satuan === "%" ? ` ${poin}` : satuan === "%" ? "%" : ` ${satuan}`, n = (v) => (bentuk === "sebar" || bentuk === "tabel" ? fmt(v) : fmt(v) + s);
  const out = [];
  if (ukur) out.push(["jls.ukur", { ukur }]);
  if (bentuk === "tabel" && h.kolom[0].mini === false) {} // kolom pertama bukan besaran sebanding (nomor pasal, umur, jenis nilai berbeda)
  else if (butir.length === 1) out.push(["jls.satu", { nama: atas[0], nilai: n(atas[1]) }]);
  else {
    out.push(["jls.besar", { nama: atas[0], nilai: n(atas[1]) }], ["jls.kecil", { nama: bawah[0], nilai: n(bawah[1]) }]);
    const persen = satuan === "%" && bentuk !== "sebar" && bentuk !== "tabel";
    out.push([persen ? "jls.selisih_poin" : "jls.selisih", { nilai: persen ? fmt(atas[1] - bawah[1]) : n(atas[1] - bawah[1]) }]);
  }
  if (waktu) {
    const [awal, akhir] = [butir[0], butir.at(-1)];
    out.push([akhir[1] > awal[1] ? "jls.naik" : akhir[1] < awal[1] ? "jls.turun" : "jls.tetap", { a: awal[0], va: n(awal[1]), b: akhir[0], vb: n(akhir[1]) }]);
  }
  out.push(["jls.batas", { n: butir.length }]);
  if (bukti === "hipotesis") out.push(["jls.hipotesis", {}]);
  return out;
}
