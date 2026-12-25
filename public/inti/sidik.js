/* Sidik berkas (SHA-256) dan olah foto (perkecil, buang metadata, sidik gambar 64 bit) di Worker peramban,
   supaya memilih ratusan berkas tidak membekukan layar (ARSIP-GALERI G-5, G-6, G-7).
   Pekerja dibuat dari Blob (CSP worker-src blob:): fungsinya berdiri sendiri, jadi tidak ikut dipecah langkah bangun. */
function pekerja() {
  const heksa = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
  // Digambar ulang ke kanvas lalu disandi JPEG: EXIF dan lokasi tidak ikut.
  const jpeg = async (bmp, maks, mutu) => {
    const s = Math.min(1, maks / Math.max(bmp.width, bmp.height));
    const w = Math.max(1, Math.round(bmp.width * s)), h = Math.max(1, Math.round(bmp.height * s));
    const c = new OffscreenCanvas(w, h), x = c.getContext("2d");
    x.fillStyle = "#fff"; x.fillRect(0, 0, w, h); x.drawImage(bmp, 0, 0, w, h);
    return { blob: await c.convertToBlob({ type: "image/jpeg", quality: mutu }), w, h };
  };
  // dHash: 9 x 8 piksel abu-abu, tiap bit = piksel kiri lebih terang daripada kanannya.
  const sidikGambar = (bmp) => {
    const x = new OffscreenCanvas(9, 8).getContext("2d", { willReadFrequently: true });
    x.drawImage(bmp, 0, 0, 9, 8);
    const d = x.getImageData(0, 0, 9, 8).data, abu = (i) => d[i] * 299 + d[i + 1] * 587 + d[i + 2] * 114;
    let hex = "", n = 0, k = 0;
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const i = (r * 9 + c) * 4;
      n = (n << 1) | (abu(i) > abu(i + 4) ? 1 : 0);
      if (++k === 4) { hex += n.toString(16); n = 0; k = 0; }
    }
    return hex;
  };
  self.onmessage = async ({ data: { id, jenis, berkas } }) => {
    try {
      if (jenis === "sidik") return self.postMessage({ id, sha256: heksa(await crypto.subtle.digest("SHA-256", await berkas.arrayBuffer())) });
      const bmp = await createImageBitmap(berkas, { imageOrientation: "from-image" });
      const besar = await jpeg(bmp, 2048, 0.85), kecil = await jpeg(bmp, 480, 0.8), sidik = sidikGambar(bmp);
      bmp.close();
      self.postMessage({ id, foto: besar.blob, kecil: kecil.blob, sidik, lebar: besar.w, tinggi: besar.h });
    } catch (e) { self.postMessage({ id, galat: "tidak_terbaca" }); }
  };
}

let p = null, no = 0;
const tunggu = new Map();
function kirim(pesan) {
  if (!p) {
    p = new Worker(URL.createObjectURL(new Blob([`(${pekerja})()`], { type: "text/javascript" })));
    p.onmessage = ({ data }) => {
      const [ok, gagal] = tunggu.get(data.id) || [];
      tunggu.delete(data.id);
      if (data.galat) gagal?.(new Error(data.galat)); else ok?.(data);
    };
    p.onerror = () => { for (const [, gagal] of tunggu.values()) gagal(new Error("pekerja")); tunggu.clear(); p = null; };
  }
  return new Promise((ok, gagal) => { tunggu.set(++no, [ok, gagal]); p.postMessage({ id: no, ...pesan }); });
}

/** SHA-256 heksa dari isi berkas. */
export const sidikBerkas = (berkas) => kirim({ jenis: "sidik", berkas }).then((d) => d.sha256);
/** { foto: Blob (sisi panjang 2048), kecil: Blob (480), sidik (16 heksa), lebar, tinggi }; menolak bila bukan gambar yang terbaca. */
export const olahFoto = (berkas) => kirim({ jenis: "foto", berkas });

/** Kirim multipart ke API; melempar { kode, status, data } seperti api() di umum.js. */
export async function kirimBerkas(jalur, isian) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(isian)) {
    if (v == null || v === "") continue;
    if (v instanceof Blob) fd.set(k, v, v.name || k + ".jpg"); else fd.set(k, String(v));
  }
  let r;
  try { r = await fetch(jalur, { method: "POST", credentials: "same-origin", headers: { "x-pb": "1" }, body: fd }); } catch (e) { throw Object.assign(new Error("jaringan"), { kode: "jaringan", status: 0 }); }
  const d = await r.json().catch(() => null);
  if (r.ok) return d;
  const mentah = (d && (typeof d.kode === "string" ? d.kode : d.galat)) || "";
  throw Object.assign(new Error("galat"), { kode: /^[a-z][a-z0-9_-]{1,40}$/.test(mentah) ? mentah : { 413: "terlalu-besar", 415: "tipe_berkas", 422: "salah-masukan", 429: "terlalu-sering", 503: "fitur_belum_aktif" }[r.status] || "umum", status: r.status, data: d });
}
