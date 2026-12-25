/* Blok isi tulisan media (MEDIA-TULISAN.md): satu daftar putih untuk Worker (validasi) dan halaman (render). Tanpa HTML dari pengirim: semua teks lewat esc().
   Tautan di dalam teks: [label](url), url hanya https atau jalur internal. */
export const RUBRIK = ["kabar", "analisis", "opini", "penjelasan", "cerita", "wawancara"];
export const RUBRIK_WAJIB_SUMBER = ["kabar", "analisis", "penjelasan"];
/** Kode grafik yang boleh disisipkan -> potret data situs. */
export const GRAFIK = { "kapasitas-tren": "/data/kapasitas_tren.json", "bauran-bulanan": "/data/ember_bulanan.json", "target-realisasi": "/data/target_realisasi.json" };

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const RE_TAUTAN = /\[([^[\]]{1,200})\]\(((?:[^()]|\([^()]*\))*)\)/g; // URL boleh satu tingkat kurung seimbang (Wikipedia)
export const tautanSah = (u) => typeof u === "string" && u.length <= 500 && /^(https:\/\/[^\s/\\"'<>]+(\/[^\s\\"'<>]*)?|\/(?![/\\])[^\s\\"'<>]*)$/.test(u);

/** Teks wajib min..maks tanpa karakter kendali (baris baru boleh bila banyak); null = tidak sah. */
export function teksSah(v, min, maks, banyak = false) {
  if (typeof v !== "string") return null;
  const s = v.replace(/\r\n?/g, "\n").trim();
  if (s.length < min || s.length > maks || (banyak ? /[\u0000-\u0009\u000b-\u001f\u007f]/ : /[\u0000-\u001f\u007f]/).test(s)) return null;
  return s;
}
const berTautan = (v, min, maks, banyak) => {
  const s = teksSah(v, min, maks, banyak);
  return s !== null && [...s.matchAll(RE_TAUTAN)].every((m) => tautanSah(m[2])) && !/\]\(\s*(javascript|data|vbscript):/i.test(s) ? s : null;
};

// jenis -> { kunci: pemeriksa }. Kunci asing = blok ditolak.
const BLOK = {
  paragraf: { teks: (v) => berTautan(v, 1, 5000, true) },
  subjudul: { teks: (v) => teksSah(v, 1, 140) },
  kutipan: { teks: (v) => berTautan(v, 1, 1000, true), oleh: (v) => (v === undefined ? undefined : teksSah(v, 1, 140)) },
  daftar: { butir: (v) => { const b = Array.isArray(v) && v.length >= 1 && v.length <= 30 ? v.map((x) => berTautan(x, 1, 600)) : null; return b && !b.includes(null) ? b : null; } },
  // gambar hanya berkas situs (CSP img-src 'self'); kredit dan pernyataan hak pakai wajib
  gambar: { src: (v) => (typeof v === "string" && /^\/img\/[a-z0-9/_-]{1,200}\.(webp|jpg|png|svg)$/.test(v) ? v : null), alt: (v) => teksSah(v, 1, 200), kredit: (v) => teksSah(v, 2, 200), hak: (v) => teksSah(v, 3, 200) },
  grafik: { kode: (v) => (typeof v === "string" && Object.hasOwn(GRAFIK, v) ? v : null) },
};

/** Blok bersih, atau null bila ada jenis, kunci, teks, atau tautan yang tidak sah. */
export function bersihIsi(isi) {
  if (!Array.isArray(isi) || isi.length < 1 || isi.length > 200) return null;
  const hasil = [];
  for (const b of isi) {
    if (!b || typeof b !== "object" || !Object.hasOwn(BLOK, b.t)) return null;
    const aturan = BLOK[b.t];
    if (Object.keys(b).some((k) => k !== "t" && !Object.hasOwn(aturan, k))) return null;
    const o = { t: b.t };
    for (const [k, periksa] of Object.entries(aturan)) {
      const v = periksa(b[k]);
      if (v === null) return null;
      if (v !== undefined) o[k] = v;
    }
    hasil.push(o);
  }
  return hasil;
}

/** Seluruh teks yang dibaca orang (untuk waktu baca dan "opini memuat angka"); url tautan dan kode grafik tidak ikut. */
export const teksPolos = (isi) => isi.flatMap((b) => [b.teks, b.oleh, ...(b.butir ?? [])]).filter(Boolean).join(" ").replace(RE_TAUTAN, "$1");
/** Halaman depan /media: utama, enam terbaru, lalu semua baris halaman yang tidak tampil di situ atau di kelompok rubrik (tak ada yang dibuang). */
export function susunDepan(baris, kelompok = []) {
  const [utama, ...lain] = baris, terbaru = lain.slice(0, 6), tampil = new Set([utama, ...terbaru, ...kelompok].map((b) => b?.id));
  return { utama, terbaru, lain: baris.filter((b) => !tampil.has(b.id)) };
}

export const menitBaca = (isi) => Math.max(1, Math.ceil(teksPolos(isi).split(/\s+/).filter(Boolean).length / 200));

function teksHtml(s) {
  let out = "", i = 0;
  for (const m of String(s ?? "").matchAll(RE_TAUTAN)) {
    if (!tautanSah(m[2])) continue;
    out += esc(s.slice(i, m.index)) + `<a href="${esc(m[2])}" rel="noopener nofollow">${esc(m[1])}</a>`;
    i = m.index + m[0].length;
  }
  return out + esc(String(s ?? "").slice(i));
}
const RENDER = {
  paragraf: (b) => `<p>${teksHtml(b.teks)}</p>`,
  subjudul: (b) => `<h2>${esc(b.teks)}</h2>`,
  kutipan: (b) => `<blockquote><p>${teksHtml(b.teks)}</p>${b.oleh ? `<footer>${esc(b.oleh)}</footer>` : ""}</blockquote>`,
  daftar: (b) => `<ul>${b.butir.map((x) => `<li>${teksHtml(x)}</li>`).join("")}</ul>`,
  gambar: (b) => `<figure><img src="${esc(b.src)}" alt="${esc(b.alt)}" loading="lazy"><figcaption>${esc(b.kredit)}</figcaption></figure>`,
  grafik: (b) => `<figure data-grafik="${esc(b.kode)}"></figure>`,
};
/** Isi aman untuk innerHTML. Blok tak dikenal atau tak sah membuat seluruh isi kosong. */
export const isiHtml = (isi) => (bersihIsi(isi) ?? []).map((b) => RENDER[b.t](b)).join("");

/* Naskah penyunting (teks biasa) <-> blok. Blok dipisah baris kosong: "## " subjudul, "> " kutipan (baris "> -- nama" = oleh),
   "- " daftar, "![alt](/img/...) | kredit | hak" gambar, "[grafik:kode]" grafik, selain itu paragraf. */
export function dariNaskah(teks) {
  return String(teks ?? "").replace(/\r\n?/g, "\n").split(/\n[ \t]*\n+/).map((x) => x.trim()).filter(Boolean).map((x) => {
    const baris = x.split("\n"), semua = (awal) => baris.every((b) => b.startsWith(awal));
    let m;
    if ((m = x.match(/^## +(.+)$/))) return { t: "subjudul", teks: m[1] };
    if ((m = x.match(/^!\[([^\]\n]*)\]\(([^)\s]*)\) *\| *([^|\n]*?) *\| *([^|\n]*)$/))) return { t: "gambar", src: m[2], alt: m[1], kredit: m[3], hak: m[4] };
    if ((m = x.match(/^\[grafik:([a-z-]+)\]$/))) return { t: "grafik", kode: m[1] };
    if (semua("> ")) {
      const oleh = baris.at(-1).match(/^> +-- +(.+)$/)?.[1];
      return { t: "kutipan", teks: (oleh ? baris.slice(0, -1) : baris).map((b) => b.slice(2)).join("\n"), ...(oleh ? { oleh } : {}) };
    }
    if (semua("- ")) return { t: "daftar", butir: baris.map((b) => b.slice(2).trim()) };
    return { t: "paragraf", teks: x };
  });
}
const NASKAH = {
  paragraf: (b) => b.teks,
  subjudul: (b) => "## " + b.teks,
  kutipan: (b) => b.teks.split("\n").map((x) => "> " + x).join("\n") + (b.oleh ? "\n> -- " + b.oleh : ""),
  daftar: (b) => b.butir.map((x) => "- " + x).join("\n"),
  gambar: (b) => `![${b.alt}](${b.src}) | ${b.kredit} | ${b.hak}`,
  grafik: (b) => `[grafik:${b.kode}]`,
};
export const keNaskah = (isi) => isi.map((b) => NASKAH[b.t](b)).join("\n\n");
