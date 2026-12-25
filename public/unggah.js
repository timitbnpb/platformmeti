/* Kirim formulir berisi berkas (buku kas, dokumen pokja). Gambar digambar ulang lewat kanvas supaya EXIF dan GPS hilang; server tetap menolaknya. */
export async function gambarBersih(file) {
  const bmp = await createImageBitmap(file), skala = Math.min(1, 2400 / Math.max(bmp.width, bmp.height));
  const c = Object.assign(document.createElement("canvas"), { width: Math.round(bmp.width * skala), height: Math.round(bmp.height * skala) });
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  const b = await new Promise((ok, gagal) => c.toBlob((x) => (x ? ok(x) : gagal(new Error("kanvas"))), "image/webp", 0.85));
  // peramban tanpa penulis WebP memberi PNG: ekstensi mengikuti isi
  return new File([b], file.name.replace(/\.[a-z0-9]+$/i, "") + (b.type === "image/webp" ? ".webp" : ".png"), { type: b.type });
}
export async function kirimBerkas(jalur, data, berkas) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(data)) if (v != null) fd.append(k, v);
  if (berkas) fd.append("berkas", /^image\//.test(berkas.type) ? await gambarBersih(berkas).catch(() => berkas) : berkas);
  const r = await fetch(jalur, { method: "POST", credentials: "same-origin", headers: { "x-pb": "1" }, body: fd }).catch(() => null);
  if (!r?.ok) throw { kode: r ? (await r.json().catch(() => null))?.kode || "umum" : "jaringan" };
}
