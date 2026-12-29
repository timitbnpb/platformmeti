/* "Proyek saya": satu profil bernama di perangkat (localStorage), diisi di /berkas-proyek#proyek dan dipakai /alat, /hitung, /cek-lokasi.
   Nilai disimpan dalam satu satuan: tagihan Rp/bulan, daya VA, luas m2, mw, produksi kWh/tahun, capex Rp, tarif Rp/kWh. */

export const KUNCI = "jm-proyek";
export const ANGKA_PROYEK = ["lat", "lng", "tagihan", "daya", "luas", "mw", "produksi", "capex", "tarif"];

/** Hanya medan yang sah: nama, kode provinsi 2 angka, dan angka berhingga (selain koordinat tidak boleh negatif). */
export function rapikan(p) {
  if (!p || typeof p !== "object") return null;
  const hasil = {}, nama = String(p.nama ?? "").trim().slice(0, 80);
  if (nama) hasil.nama = nama;
  if (/^\d{2}$/.test(p.prov)) hasil.prov = String(p.prov);
  for (const k of ANGKA_PROYEK) {
    const n = p[k] === "" || p[k] == null ? NaN : Number(p[k]);
    if (Number.isFinite(n) && (k === "lat" ? Math.abs(n) <= 90 : k === "lng" ? Math.abs(n) <= 180 : n > 0)) hasil[k] = n;
  }
  return Object.keys(hasil).length ? hasil : null;
}
export const bacaProyek = () => { try { return rapikan(JSON.parse(localStorage.getItem(KUNCI))); } catch { return null; } };
export function simpanProyek(p) {
  try { const r = rapikan(p); if (r) localStorage.setItem(KUNCI, JSON.stringify(r)); else localStorage.removeItem(KUNCI); return true; } catch { return false; }
}

/** Isian alat dari proyek. medan: [{k, sat, angka?}]; angka hanya diisikan bila satuannya cocok (daya VA/kVA, modal Rp, dst). */
export function isiDariProyek(p, medan) {
  const hasil = {};
  if (!p) return hasil;
  for (const { k, sat, angka } of medan) {
    const s = String(sat ?? "").toLowerCase();
    let v;
    if (k === "prov") v = p.prov;
    else if (k === "tagihan" && /^(rp|rupiah|rp_bulan)$/.test(s)) v = p.tagihan;
    else if (k === "daya" && s === "va") v = p.daya;
    else if (k === "daya" && s === "kva") v = p.daya && p.daya / 1000;
    else if (k === "luas" && s === "m2") v = p.luas;
    else if (k === "mw" && s === "mw") v = p.mw;
    else if (k === "produksi" && s === "kwh") v = p.produksi;
    else if (k === "capex" && /^(rp|rupiah)$/.test(s)) v = p.capex;
    else if (k === "tarif" && /^rp[_/]kwh$/.test(s)) v = p.tarif;
    if (v != null) hasil[k] = angka ? v : String(v);
  }
  return hasil;
}

export const catatanProyekHtml = (p, t, esc) => `<p class="jm-bantu" role="note">${esc(t("py.terisi", { nama: p.nama || t("py.tanpa_nama") }))} <a href="/berkas-proyek#proyek">${esc(t("py.ubah"))}</a></p>`;
