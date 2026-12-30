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

/* Kolom yang salah: [[id, kunci pesan]], urut sesuai layar. Semua isian wajib ada di langkah 2 (langkah 1 hanya memilih kategori).
   nilai(id) = isian yang sudah dipangkas; pjSaya = pendaftar sendiri penanggung jawab badannya. */
const RE_SUREL = /^[^\s@]{1,64}@[^\s@.]+(\.[^\s@.]+)+$/;
export function salahLangkah(n, nilai, { organisasi = false, pjSaya = false, setuju = false } = {}) {
  const s = [];
  if (n !== 2) return s;
  if (nilai("nama").length < 2) s.push(["nama", "dft.salah.nama"]);
  if (!RE_SUREL.test(nilai("surel"))) s.push(["surel", "dft.salah.surel"]);
  if (!/^\+?\d{6,18}$/.test(nilai("hp").replace(/[\s().-]/g, ""))) s.push(["hp", "dft.salah.hp"]);
  if (organisasi) for (const id of pjSaya ? ["badan_nama"] : ["badan_nama", "pj_nama", "pj_kontak"]) if (!nilai(id)) s.push([id, "dft.salah.org"]);
  if (nilai("alasan").length < 10) s.push(["alasan", "dft.salah.alasan"]);
  if (!setuju) s.push(["setuju", "dft.salah.setuju"]);
  return s;
}

/** Catat langkah 2..n ke riwayat peramban (yang sudah tercatat tidak diulang), supaya tombol Kembali mundur satu langkah. */
export function catatLangkah(riwayat, n) {
  for (let l = (riwayat.state?.dft || 1) + 1; l <= n; l++) riwayat.pushState({ ...riwayat.state, dft: l }, "");
}
