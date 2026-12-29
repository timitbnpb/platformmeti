/* /daftar: draf isian (hanya sessionStorage; tanpa berkas, sandi, persetujuan, atau bukti bayar) dan unggah foto yang gagalnya terlihat. */
export const KUNCI_DRAF = "jm-daftar-draf";
const TANPA = new Set(["file", "password", "hidden", "submit", "button"]);

/** Susun draf dari elemen formulir. `elemen` = input/textarea/select; situs_web (jebakan bot) dan persetujuan tidak disimpan. */
export function susunDraf(elemen, langkah, undangan) {
  const d = { langkah, jenis: null, nilai: {}, kepakaran: [], ...(undangan && { undangan }) };
  for (const e of elemen) {
    if (e.name === "jenis") { if (e.checked) d.jenis = e.value; }
    else if (e.name === "kepakaran") { if (e.checked) d.kepakaran.push(e.value); }
    else if (e.id && e.id !== "situs_web" && e.type !== "checkbox" && !TANPA.has(e.type) && e.value) d.nilai[e.id] = e.value;
  }
  return d;
}
export function simpanDraf(toko, d) { try { toko.setItem(KUNCI_DRAF, JSON.stringify(d)); } catch { /* penyimpanan penuh atau diblokir */ } }
export function bacaDraf(toko) {
  try { const d = JSON.parse(toko.getItem(KUNCI_DRAF)); return d && typeof d.nilai === "object" && d.nilai && Array.isArray(d.kepakaran) ? d : null; } catch { return null; }
}
export function hapusDraf(toko) { try { toko.removeItem(KUNCI_DRAF); } catch { /* tidak apa */ } }

/** Unggah foto pendaftaran dengan token lacak. "" = diterima, selainnya kode galat server ("jaringan" bila tak sampai). */
export async function kirimFoto(token, berkas, ambil = fetch) {
  const fd = new FormData(); fd.set("token", token); fd.set("berkas", berkas);
  const res = await ambil("/api/daftar/foto", { method: "POST", credentials: "same-origin", headers: { "x-pb": "1" }, body: fd }).catch(() => null);
  if (!res) return "jaringan";
  if (res.ok) return "";
  return (await res.json().catch(() => null))?.kode || "umum";
}
