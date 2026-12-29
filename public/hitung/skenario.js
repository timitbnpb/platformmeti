/* /hitung: sampai tiga skenario disimpan di perangkat, dibandingkan berdampingan. Murni (tanpa DOM), dimuat saat dipakai.
   Yang disimpan isian lengkap (bukan angka hasil), jadi hasil selalu dihitung dengan rumus terkini. */
export const MAKS_SKENARIO = 3;

export function tambahSkenario(daftar, m) {
  const isi = JSON.stringify(m);
  if (daftar.some((s) => JSON.stringify(s) === isi)) return { daftar, galat: "ganda" };
  if (daftar.length >= MAKS_SKENARIO) return { daftar, galat: "penuh" };
  return { daftar: [...daftar, JSON.parse(isi)], galat: null };
}

const baris = (h) => [
  ...(h.utama ?? []).map((u) => ({ kunci: "hasil." + u.id, satuan: u.satuan, nilai: u.nilai })),
  ...[["irr", "%", 100], ["npv", "Rp", 1], ["balik", "tahun", 1]].filter(([k]) => !h.utama?.some((u) => u.id === k)).map(([k, satuan, kali]) => ({ kunci: "ukuran." + k, satuan, nilai: h.ukuran?.[k] == null ? null : h.ukuran[k] * kali })),
  ...(h.utama?.some((u) => u.id === "capex") ? [] : [{ kunci: "kotak.capex", satuan: "Rp", nilai: h.capex?.total ?? null }]),
];

/** hitung(m) -> hasil alat. { jumlah, baris: [{ kunci, satuan, nilai: [..per skenario], selisih: [..terhadap skenario 1] }] }. Isian yang kini ditolak: kolom kosong. */
export function tabelSkenario(daftar, hitung) {
  const hasil = daftar.map((m) => { const h = hitung(m); return h.tolak?.length ? [] : baris(h); });
  const urut = [...new Map(hasil.flat().map((b) => [b.kunci, b])).values()];
  return {
    jumlah: daftar.length,
    baris: urut.map(({ kunci, satuan }) => {
      const nilai = hasil.map((h) => h.find((b) => b.kunci === kunci)?.nilai ?? null);
      return { kunci, satuan, nilai, selisih: nilai.slice(1).map((v) => (typeof v === "number" && typeof nilai[0] === "number" ? v - nilai[0] : null)) };
    }).filter((b) => b.nilai.some((v) => v != null)),
  };
}

const kepala = (tab, tt) => [tt("kol.ukuran"), ...Array.from({ length: tab.jumlah }, (_, i) => tt("skn.nama", { n: i + 1 })), ...Array.from({ length: tab.jumlah - 1 }, (_, i) => tt("skn.selisih", { n: i + 2 }))];

export const barisCsv = (tab, tt) => [kepala(tab, tt), ...tab.baris.map((b) => [`${tt(b.kunci)}${b.satuan ? ` (${b.satuan})` : ""}`, ...b.nilai, ...b.selisih].map((x) => x ?? "-")), [tt("perkiraan")]];

export function skenarioHtml(tab, { tt, esc, nilaiTeks, exHtml }) {
  const k = kepala(tab, tt);
  const isi = `<div class="jm-gulir"><table class="jm-tabel" data-urut="tidak" aria-label="${esc(tt("skn.judul"))}"><thead><tr>${k.map((x) => `<th scope="col">${esc(x)}</th>`).join("")}</tr></thead><tbody>${tab.baris.map((b) =>
    `<tr><td data-label="${esc(k[0])}">${esc(tt(b.kunci))}</td>${[...b.nilai, ...b.selisih].map((v, i) => `<td class="jm-num" data-label="${esc(k[i + 1])}">${esc(nilaiTeks(v, b.satuan))}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
<p>${[...Array(tab.jumlah).keys()].map((i) => `<button type="button" class="jm-tbl" data-skn="${esc(i)}">${esc(tt("skn.hapus", { n: i + 1 }))}</button>`).join(" ")} <button type="button" class="jm-tbl" data-skn="csv">${esc(tt("aksi.csv"))}</button></p>`;
  return exHtml({ id: "hit-skenario-saya", judulHtml: esc(tt("skn.judul")), tingkat: "h3", isiHtml: isi });
}
