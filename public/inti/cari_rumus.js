/* Rumus pencarian global (murni, tanpa DOM): normalisasi tanpa aksen/huruf besar, awalan kata, singkatan, peringkat. */
/* Huruf dan angka semua aksara dipertahankan (Mandarin ikut dicari); aksen Latin dilepas; deret Han dipisah dari huruf lain supaya jadi kata sendiri. */
export const norm = (s) => String(s ?? "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").normalize("NFC").replace(/\p{Script=Han}+/gu, " $& ").replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();
/* Mandarin tanpa spasi: kata Han cocok sebagai potongan di dalam kata, bukan hanya awalan. */
const HAN = /\p{Script=Han}/u;
export const awalanCocok = (n, k) => n.startsWith(k) || (HAN.test(k) && n.includes(k));

/* singkatan -> frasa panjang (dua arah: "surya" menemukan PLTS, "plts" menemukan "pembangkit listrik tenaga surya") */
export const ALIAS = {
  plts: "pembangkit listrik tenaga surya", pltp: "pembangkit listrik tenaga panas bumi", plta: "pembangkit listrik tenaga air",
  pltb: "pembangkit listrik tenaga bayu angin", pltu: "pembangkit listrik tenaga uap batubara", pltbm: "pembangkit listrik tenaga biomassa",
  pltsa: "pembangkit listrik tenaga sampah", esdm: "energi sumber daya mineral", pln: "perusahaan listrik negara",
  ebt: "energi baru terbarukan", dpr: "dewan perwakilan rakyat", ojk: "otoritas jasa keuangan", bumn: "badan usaha milik negara",
  ruptl: "rencana usaha penyediaan tenaga listrik", ruen: "rencana umum energi nasional", ipp: "produsen listrik swasta",
  pltmh: "pembangkit listrik tenaga mikrohidro", pltd: "pembangkit listrik tenaga diesel", pltg: "pembangkit listrik tenaga gas",
  bpp: "biaya pokok penyediaan", bbn: "bahan bakar nabati", kdmp: "koperasi desa merah putih", tkdn: "tingkat komponen dalam negeri",
  amdal: "analisis mengenai dampak lingkungan", uu: "undang undang", pp: "peraturan pemerintah", perpres: "peraturan presiden",
  permen: "peraturan menteri", inpres: "instruksi presiden", ev: "kendaraan listrik", jetp: "kemitraan transisi energi berkeadilan",
};

export const kata = (s) => norm(s).split(" ").filter(Boolean);

/* sinonim energi dua arah (B38): tiap anggota menemukan anggota lain, sebagai frasa utuh */
export const SINONIM = [
  ["plts", "surya", "panel surya", "solar panel", "solar", "fotovoltaik", "photovoltaic"],
  ["pltb", "angin", "bayu", "wind"],
  ["pltp", "panas bumi", "geothermal", "geotermal"],
  ["plta", "hidro", "tenaga air", "pltm", "pltmh"],
  ["ebt", "energi terbarukan", "renewable"],
  ["baterai", "penyimpanan", "bess", "battery"],
  ["cpo", "biodiesel", "minyak sawit"],
  ["cod", "beroperasi"],
  ["pltsa", "sampah energi", "waste to energy", "wte"],
  ["nuklir", "pltn"],
  ["hidrogen", "hydrogen"],
  ["ev", "kendaraan listrik", "mobil listrik"],
  ["bioenergi", "biomassa"],
  ["pltu", "batubara", "batu bara"],
];
/* "solar" sebagai bahan bakar bukan surya */
const BBM = new Set(["subsidi", "nonsubsidi", "bbm", "minyak", "bersubsidi"]);
const SOLAR_BBM = /\b(solar (ber)?subsidi|solar nonsubsidi|bbm solar|minyak solar)\b/g;
/* kata tanya yang tidak ikut dicari selama masih ada kata lain */
const PENGISI = /^(berapa|apa|apakah|siapa|mana|yang|di|ke|dari|dan|untuk)$/;
const inti = (qk) => { const a = qk.filter((w) => !PENGISI.test(w)); return a.length ? a : qk; };

/* pecah kata kueri jadi satuan: frasa sinonim terpanjang jadi satu satuan beserta padanannya */
export function satuan(qk) {
  const out = [];
  for (let i = 0; i < qk.length;) {
    let kena = null;
    for (const grup of SINONIM) for (const f of grup) {
      const p = f.split(" ");
      if (p.every((w, k) => qk[i + k] === w) && (!kena || p.length > kena.p.length)) kena = { p, f, grup };
    }
    if (kena && kena.f === "solar" && qk.some((w) => BBM.has(w))) kena = null;
    if (kena) out.push({ q: kena.f, kata: kena.p, lain: kena.grup.filter((f) => f !== kena.f) });
    else out.push({ q: qk[i], kata: [qk[i]], lain: [] });
    i += kena ? kena.p.length : 1;
  }
  return out;
}
const adaFrasa = (teks, f) => ` ${f === "solar" ? teks.replace(SOLAR_BBM, "") : teks} `.includes(` ${f} `);

/* teks pencarian satu butir: normalisasi + perluasan singkatan yang muncul di teks */
export function jerami(...bagian) {
  const n = norm(bagian.filter(Boolean).join(" ")), tambah = [];
  for (const w of n.split(" ")) if (ALIAS[w]) tambah.push(ALIAS[w]);
  return tambah.length ? n + " " + tambah.join(" ") : n;
}

/* bobot jenis: butir yang lebih "pasti" menang saat skor lexical sama */
export const BOBOT_JENIS = { org: 1.15, proyek: 1.1, reg: 1.1, hukum: 1.05, topik: 1.05, program: 1.05, wilayah: 1.1, orang: 1, pakar: 0.95, pendanaan: 1, inovasi: 0.95, pustaka: 0.9, produk: 0.95, berita: 0.85, halaman: 1 };

/* jarak edit <= 1 (sisip, hapus, ganti, tukar tetangga) untuk toleransi salah ketik; murah, tanpa matriks */
export function mirip1(a, b) {
  if (a === b) return true;
  const la = a.length, lb = b.length;
  if (Math.abs(la - lb) > 1) return false;
  let i = 0; while (i < la && i < lb && a[i] === b[i]) i++;
  if (la === lb) {
    if (a.slice(i + 1) === b.slice(i + 1)) return true;                                   // ganti satu huruf
    return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);    // tukar dua huruf
  }
  return la > lb ? a.slice(i + 1) === b.slice(i) : b.slice(i + 1) === a.slice(i);          // sisip/hapus
}

/* kecocokan satu kata kueri pada daftar kata: 1 tepat, .7 awalan, .45 salah ketik (kata >= 5 huruf), 0 tidak */
function cocokKata(q, kata) {
  let m = 0;
  for (const w of kata) {
    if (w === q) return 1;
    if (m < 0.7 && awalanCocok(w, q)) m = 0.7;
    else if (m < 0.45 && q.length >= 5 && w.length >= 4 && mirip1(q, w)) m = 0.45;
  }
  return m;
}

/* skor leksikal gaya bm25 sederhana: idf (kata langka lebih berharga) x saturasi tf, judul berbobot 3x.
   idf: objek {kata: bobot} dari kueri (lihat cari); tanpa idf semua kata sama berat. 0 = ada kata kueri yang tak cocok. */
export function skor(qKata, hay, judulNorm = "", idf = null, avgdl = 12) {
  if (!qKata.length) return 0;
  const kh = hay.split(" "), kj = judulNorm ? judulNorm.split(" ") : [];
  const K1 = 1.2, B = 0.5, dl = kh.length;
  let s = 0;
  for (const u of satuan(qKata)) {
    const q = u.q, ekspansi = ALIAS[q] ? ALIAS[q].split(" ")[0] : null;
    let mj = Math.min(...u.kata.map((w) => cocokKata(w, kj))), mh = Math.min(...u.kata.map((w) => cocokKata(w, kh)));
    if (mj < 0.8 && u.lain.some((f) => adaFrasa(judulNorm, f))) mj = 0.8;
    if (mh < 0.8 && u.lain.some((f) => adaFrasa(hay, f))) mh = 0.8;
    if (!mj && !mh && ekspansi && hay.includes(ALIAS[q])) mh = 0.5;
    const m = Math.max(mj * 3, mh);
    if (!m) return 0;
    const tf = m * (mj ? 3 : 1);
    s += (idf?.[q] ?? 1.5) * (tf * (K1 + 1)) / (tf + K1 * (1 - B + B * dl / avgdl));
  }
  if (judulNorm && judulNorm.startsWith(qKata.join(" "))) s += 2;               // awalan judul utuh
  else if (judulNorm && judulNorm.includes(" " + qKata.join(" "))) s += 0.8;      // frasa di tengah judul
  return s;
}

/* kembalikan maks `per` butir per grup, terurut skor lalu judul terpendek */
export function cari(indeks, q, per = 6) {
  const qk = inti(kata(q)), keluar = new Map();
  if (!qk.length) return keluar;
  // idf per kata kueri: df = banyak butir yang kata/awalan-nya cocok; log((N - df + .5)/(df + .5) + 1)
  const us = satuan(qk), N = indeks.length || 1, df = Object.fromEntries(us.map((u) => [u.q, 0]));
  let tot = 0;
  for (const it of indeks) { tot += it.h.length; for (const u of us) if (it.h.includes(u.q) || u.lain.some((f) => it.h.includes(f))) df[u.q]++; }
  const idf = Object.fromEntries(us.map((u) => [u.q, Math.log((N - df[u.q] + 0.5) / (df[u.q] + 0.5) + 1)]));
  const avgdl = Math.max(4, tot / N / 6.5);
  for (const it of indeks) {
    const s = skor(qk, it.h, it.j, idf, avgdl) * (BOBOT_JENIS[it.g] ?? 1);
    if (!s) continue;
    const g = keluar.get(it.g) || []; g.push({ it, s }); keluar.set(it.g, g);
  }
  for (const [g, a] of keluar) keluar.set(g, a.sort((x, y) => y.s - x.s || x.it.j.length - y.it.j.length).slice(0, per).map((x) => x.it));
  return keluar;
}

/* Saran saat mengetik (butir 92): lanjutan kueri dari judul di indeks, yaitu kueri + satu kata berikutnya ("plts" -> "plts terapung").
   Urut menurut banyaknya judul yang memuat frasa itu, lalu yang terpendek. Murni dan linear terhadap indeks; hasil huruf kecil ternormalkan. */
export function saranKetik(indeks, q, n = 5) {
  const qn = norm(q);
  if (qn.length < 2) return [];
  const nk = qn.split(" ").length, hit = new Map();
  for (const it of indeks) {
    const j = it.j || "";
    let i = j.startsWith(qn) ? 0 : j.indexOf(" " + qn);
    if (i < 0) continue;
    if (i) i++;
    const w = j.slice(i).split(" ").slice(0, nk + 1).join(" ");
    if (w !== qn && !/ \d+$/.test(w)) hit.set(w, (hit.get(w) || 0) + 1);   // lanjutan berupa angka saja ("plts 100") bukan saran yang berguna
  }
  return [...hit].sort((x, y) => y[1] - x[1] || x[0].length - y[0].length || x[0].localeCompare(y[0])).slice(0, n).map((x) => x[0]);
}

/* jarak edit (Levenshtein), berhenti bila sudah melewati batas */
function jarak(a, b, batas) {
  if (Math.abs(a.length - b.length) > batas) return batas + 1;
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const n = [i];
    for (let j = 1; j <= b.length; j++) n[j] = Math.min(n[j - 1] + 1, p[j] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (Math.min(...n) > batas) return batas + 1;
    p = n;
  }
  return p[b.length];
}
/* ejaan terdekat (B41): tiap kata kueri yang tidak ada di judul mana pun diganti kata judul paling dekat dan paling sering. "" = tidak ada saran. */
export function saranEjaan(indeks, q) {
  const kamus = new Map();
  for (const it of indeks) for (const w of (it.j || "").split(" ")) if (w.length > 2) kamus.set(w, (kamus.get(w) || 0) + 1);
  let ubah = false;
  const hasil = kata(q).map((w) => {
    if (kamus.has(w) || w.length < 4 || /^\d+$/.test(w)) return w;
    const batas = w.length >= 6 ? 2 : 1;
    let best = w, bj = batas + 1, bn = 0;
    for (const [c, n] of kamus) { const d = jarak(w, c, batas); if (d <= batas && (d < bj || (d === bj && n > bn))) { best = c; bj = d; bn = n; } }
    if (best !== w) ubah = true;
    return best;
  });
  return ubah ? hasil.join(" ") : "";
}

/* sorot: bungkus awalan kata yang cocok dengan <mark>; teks di-escape lebih dulu */
const E = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export function sorot(teks, q) {
  const qk = kata(q), s = String(teks ?? "");
  if (!qk.length) return E(s);
  let o = "";
  for (const m of s.split(/(\p{L}[\p{L}\p{N}]*|\p{N}+)/u)) {
    const n = norm(m);
    o += n && qk.some((k) => awalanCocok(n, k)) ? `<mark>${E(m)}</mark>` : E(m);
  }
  return o;
}
