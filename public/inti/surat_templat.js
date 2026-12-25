// surat_templat.js: pengisi templat surat. Murni (tanpa DOM, tanpa D1), dipakai layar (pratinjau) dan src/persuratan.js.
// Templat bawaan ada di src/surat_templat_isi.js dan salinan admin di D1; keduanya sampai ke layar lewat GET /api/persuratan.
// Penanda: {{id}} diganti isian medan id. Baris yang semua penandanya kosong dan tidak wajib dibuang. Isian wajib yang kosong tampil "....".
// Jenis medan: teks, panjang, tanggal, jam, daftar (array teks), baris (array objek menurut "kolom": [[id, label]]).

const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
export const ROMAWI = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
export const tanggalPanjang = (v) => {
  const x = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v ?? "");
  return x && BULAN[x[2] - 1] ? `${Number(x[3])} ${BULAN[x[2] - 1]} ${x[1]}` : String(v ?? "");
};

const NAMA_HARI = new Intl.DateTimeFormat("id-ID", { weekday: "long", timeZone: "UTC" });

function nilai(medan, v) {
  if (medan.jenis === "daftar") return (Array.isArray(v) ? v : []).map((s) => String(s).trim()).filter(Boolean).map((s, i) => `${i + 1}. ${s}`).join("\n");
  if (medan.jenis === "baris") {
    return (Array.isArray(v) ? v : []).map((b) => medan.kolom.map(([k, label]) => (b?.[k] ? `${label}: ${k === "tenggat" ? tanggalPanjang(b[k]) : String(b[k]).trim()}` : "")).filter(Boolean).join("; "))
      .filter(Boolean).map((s, i) => `${i + 1}. ${s}`).join("\n");
  }
  const s = typeof v === "string" ? v.trim() : "";
  if (medan.jenis !== "tanggal" || !s) return s;
  const panjang = tanggalPanjang(s), hari = new Date(s + "T00:00:00Z");
  return medan.id === "hari_tanggal" && !Number.isNaN(hari.getTime()) ? `${NAMA_HARI.format(hari)}, ${panjang}` : panjang;
}

/** Daftar id medan wajib yang masih kosong; baris tindak lanjut wajib lengkap kolom wajibnya. */
export function medanKurang(t, data = {}) {
  return t.medan.filter((x) => {
    const v = data[x.id];
    if (x.wajib && !nilai(x, v)) return true;
    return !!x.wajibKolom && Array.isArray(v) && v.some((b) => x.wajibKolom.some((k) => !String(b?.[k] ?? "").trim()));
  }).map((x) => x.id);
}

/** Badan surat sebagai teks polos. */
export function isiTemplat(t, data = {}) {
  const peta = new Map(t.medan.map((x) => [x.id, x]));
  const hasil = [];
  const baris = t.isi.split("\n");
  for (let i = 0; i < baris.length; i++) {
    let ada = false, punya = false;
    const s = baris[i].replace(/\{\{(\w+)\}\}/g, (semua, id) => {
      const x = peta.get(id);
      if (!x) return semua;
      punya = true;
      const v = nilai(x, data[id]);
      if (v) { ada = true; return v; }
      if (x.wajib) { ada = true; return "...."; }
      return "";
    });
    if (punya && !ada) continue;
    // judul bagian ("Agenda:") ikut dibuang bila isinya di baris berikut kosong dan tidak wajib
    const lanjut = /:$/.test(s) && /^\{\{(\w+)\}\}$/.exec(baris[i + 1] ?? "");
    if (lanjut && peta.get(lanjut[1]) && !peta.get(lanjut[1]).wajib && !nilai(peta.get(lanjut[1]), data[lanjut[1]])) continue;
    hasil.push(s);
  }
  return hasil.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
