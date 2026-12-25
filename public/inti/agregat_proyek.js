/* Satu-satunya agregat proyek (murni, tanpa DOM): dipakai ringkas.json, /proyek, /peta, dan angka kunci.
   Sumber kanonik: /data/proyek_terpadu.json. Proyek terlacak = baris yang tidak "ragu" (dugaan kembar menunggu tinjauan).
   agregat() menjumlah semua baris yang diberikan. Angka utama (E-37): jumlah = aktif(), MW = aktif() dan terbarukan(); bukan kapasitas terpasang. */
export const kanonik = (terpadu) => (terpadu?.baris || []).filter((r) => !r.ragu);

/* E-37: jumlah utama tanpa proyek ditunda dan dibatalkan; penyimpanan dan nuklir dihitung terpisah dari energi terbarukan. */
export const aktif = (r) => r.status !== "ditunda" && r.status !== "dibatalkan";
export const terbarukan = (r) => r.tek !== "penyimpanan" && r.tek !== "nuklir";
/** Satu definisi "lewat target COD": belum beroperasi, tidak dibatalkan, tahun operasi terbaru (atau rencana) sebelum tahun data. */
export const lewatCod = (r, tahun) => r.status !== "beroperasi" && r.status !== "dibatalkan" && (r.cod_terbaru || r.cod_rencana || Infinity) < tahun;

const tambah = (m, k, r) => { const x = (m[k] ||= { n: 0, mw: 0 }); x.n++; x.mw += r.mw || 0; };
export function agregat(baris) {
  const status = {}, tek = {};
  for (const r of baris) { tambah(status, r.status || "tidak-diketahui", r); tambah(tek, r.tek || "tidak-diketahui", r); }
  for (const x of [...Object.values(status), ...Object.values(tek)]) x.mw = Math.round(x.mw * 1000) / 1000;
  return { jumlah: baris.length, mw: Math.round(baris.reduce((s, r) => s + (r.mw || 0), 0)), tanpa_mw: baris.filter((r) => r.mw == null).length, status, tek };
}

/** Baris terpadu dalam bentuk proyek.json untuk /proyek: rincian dari proyek.json, status dan kapasitas dari terpadu.
 *  Baris RUPTL atau GEM tanpa padanan tetap tampil (tanpa halaman profil, `profil` false). */
export function barisRinci(terpadu, proyek) {
  const tahun = Number(String(terpadu?.dibangun_pada || "").slice(0, 4));
  const per = new Map((proyek?.baris || []).map((p) => [p.id, p]));
  return kanonik(terpadu).map((r) => {
    const p = per.get(r.id), s = r.status_sumber || {};
    const kap = p?.kapasitas?.[0];
    return {
      id: r.id, nama: r.nama, teknologi: r.tek, ...p, profil: !!p,
      lokasi: p?.lokasi ? { ...p.lokasi, ...(p.lokasi.lat == null && r.lat != null && { lat: r.lat, lng: r.lng, presisi: r.presisi }), provinsi: p.lokasi.provinsi || r.prov || "" } : { provinsi: r.prov || "", lat: r.lat, lng: r.lng, presisi: r.presisi },
      kapasitas: r.mw == null ? [] : [{ ...kap, nilai: r.mw, satuan: /^MWp?$/.test(kap?.satuan) ? kap.satuan : "MW" }],
      status: [{ ...p?.status?.[0], nilai: r.status }], telat: r.telat ?? null,
      lewat: lewatCod(r, tahun) ? tahun - (r.cod_terbaru || r.cod_rencana) : 0,
      cod_target: p?.cod_target?.length ? p.cod_target : r.cod_rencana || r.cod_terbaru ? [{ nilai: r.cod_rencana || r.cod_terbaru }] : [],
      pihak: p?.pihak && !(r.sumber_isian?.pemilik && r.pemilik) ? p.pihak : (r.pemilik ? { ...p?.pihak, pemilik: [{ nilai: r.pemilik.nama, organisasi_id: r.pemilik.org_id || undefined }] } : {}),
      sumber: p?.sumber ? [...p.sumber, ...Object.entries(r.sumber_isian || {}).filter(([, u], i, a) => a.findIndex(([, x]) => x === u) === i && !p.sumber.some((x) => x.url === u)).map(([, url]) => ({ url }))] : (s.jenis ? [{ jenis: s.jenis, tanggal: s.tanggal, url: s.url }] : []),
    };
  });
}
