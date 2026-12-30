/* Impor chat WhatsApp (docs/perencanaan/SISTEM-ISIAN.md I-10 dan §6). Murni: tanpa DOM dan tanpa impor; semuanya berjalan di peramban admin.
   bacaZip -> pilihChat -> uraiChat -> ringkas dan kenali. Isi chat, nama pengirim, dan nomor telepon tidak keluar dari modul ini tanpa disamarkan.
   Galat membawa .kode: tanpa_inflate, zip_rusak, zip64, zip_sandi, zip_metode, zip_besar, zip_rasio. */

const galat = (kode) => Object.assign(new Error(kode), { kode });
const MB = 1024 * 1024;

/* ---------- zip ---------- */

export const bisaBukaZip = () => typeof DecompressionStream === "function" && typeof Blob === "function";

async function kembang(bita, maks) {
  if (!bisaBukaZip()) throw galat("tanpa_inflate");
  const r = new Blob([bita]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(), out = new Uint8Array(maks);
  let n = 0;
  try {
    for (;;) {
      const { done, value } = await r.read();
      if (done) break;
      // ukuran di kepala zip bisa bohong: berhenti begitu hasil melewati ukuran yang dinyatakan
      if (n + value.length > maks) { r.cancel().catch(() => {}); throw galat("zip_rasio"); }
      out.set(value, n); n += value.length;
    }
  } catch (e) { throw e.kode ? e : galat("zip_rusak"); }
  return n === maks ? out : out.subarray(0, n);
}

/** Daftar isi zip: [{ nama, ukuran, besar, baca() -> Promise<Uint8Array> }]. Isi baru dikembangkan saat baca() dipanggil.
    Ditolak seluruhnya: zip64, bersandi, jumlah isi atau ukuran total melewati batas, rasio kempa tak wajar. besar = melewati maksEntri (terdaftar, tidak bisa dibaca). */
export function bacaZip(buf, { maksTotal = 512 * MB, maksEntri = 64 * MB, maksRasio = 200, maksJumlah = 20000 } = {}) {
  const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf), v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let e = b.length - 22;
  for (const batas = Math.max(0, b.length - 65557); e >= batas && v.getUint32(e, true) !== 0x06054b50; e--);
  if (e < 0 || v.getUint32(e, true) !== 0x06054b50) throw galat("zip_rusak");
  const jumlah = v.getUint16(e + 10, true), ukuranCd = v.getUint32(e + 12, true);
  let p = v.getUint32(e + 16, true);
  if (jumlah === 0xffff || ukuranCd === 0xffffffff || p === 0xffffffff || (e >= 20 && v.getUint32(e - 20, true) === 0x07064b50)) throw galat("zip64");
  if (jumlah > maksJumlah) throw galat("zip_besar");
  const td = new TextDecoder(), entri = [];
  let total = 0;
  for (let i = 0; i < jumlah; i++) {
    if (p + 46 > b.length || v.getUint32(p, true) !== 0x02014b50) throw galat("zip_rusak");
    const bendera = v.getUint16(p + 8, true), metode = v.getUint16(p + 10, true), padat = v.getUint32(p + 20, true), ukuran = v.getUint32(p + 24, true);
    const pn = v.getUint16(p + 28, true), lokal = v.getUint32(p + 42, true), nama = td.decode(b.subarray(p + 46, p + 46 + pn));
    p += 46 + pn + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    if (nama.endsWith("/")) continue;
    if (bendera & 1) throw galat("zip_sandi");
    if (padat === 0xffffffff || ukuran === 0xffffffff || lokal === 0xffffffff) throw galat("zip64");
    if (metode !== 0 && metode !== 8) throw galat("zip_metode");
    total += ukuran;
    if (total > maksTotal) throw galat("zip_besar");
    if (ukuran > MB && ukuran / Math.max(1, padat) > maksRasio) throw galat("zip_rasio");
    entri.push({
      nama, ukuran, besar: ukuran > maksEntri,
      async baca() {
        if (ukuran > maksEntri) throw galat("zip_besar");
        if (lokal + 30 > b.length || v.getUint32(lokal, true) !== 0x04034b50) throw galat("zip_rusak");
        const awal = lokal + 30 + v.getUint16(lokal + 26, true) + v.getUint16(lokal + 28, true);
        if (awal + padat > b.length) throw galat("zip_rusak");
        const isi = b.subarray(awal, awal + padat);
        if (metode === 8) return kembang(isi, ukuran);
        if (padat !== ukuran) throw galat("zip_rusak");
        return isi;
      },
    });
  }
  return entri;
}

const ekor = (nama) => nama.split("/").pop();
export const ekstensi = (nama) => (nama.match(/\.([a-z0-9]{1,5})$/i)?.[1] ?? "").toLowerCase();
/** Berkas percakapan di dalam ekspor: _chat.txt (iPhone), "WhatsApp Chat with ....txt" atau "Chat WhatsApp dengan ....txt" (Android), atau satu-satunya .txt. */
export function pilihChat(entri) {
  const txt = entri.filter((x) => ekstensi(x.nama) === "txt");
  return txt.find((x) => ekor(x.nama) === "_chat.txt") || txt.find((x) => /whatsapp/i.test(ekor(x.nama))) || (txt.length === 1 ? txt[0] : null);
}

/* ---------- teks docx, xlsx, pptx (zip berisi XML) ---------- */

const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const xmlTeks = (x) => x.replace(/<\/(w:p|a:p|si|row)>|<(w:br|a:br)\s*\/>/g, "\n").replace(/<[^>]*>/g, "")
  .replace(/&(amp|lt|gt|quot|apos|#\d{1,7}|#x[0-9a-f]{1,6});/gi, (m, k) => ENT[k] ?? (k[0] === "#" ? String.fromCodePoint(Math.min(0x10ffff, k[1] === "x" || k[1] === "X" ? parseInt(k.slice(2), 16) : +k.slice(1)) || 32) : m))
  .replace(/[^\S\n]+/g, " ").replace(/ ?\n[\n ]*/g, "\n").trim();
const BAGIAN = { docx: /^word\/document\.xml$/, xlsx: /^xl\/sharedStrings\.xml$/, pptx: /^ppt\/slides\/slide(\d+)\.xml$/ };
/** Teks polos docx, xlsx, atau pptx; "" untuk jenis lain. Batas dalam: 32 MB total, 16 MB per bagian. */
export async function teksDokumen(bita, nama, maks = 20000) {
  const pola = BAGIAN[ekstensi(nama)];
  if (!pola) return "";
  const bagian = bacaZip(bita, { maksTotal: 32 * MB, maksEntri: 16 * MB }).filter((x) => pola.test(x.nama)).sort((a, z) => (+a.nama.match(pola)[1] || 0) - (+z.nama.match(pola)[1] || 0));
  let teks = "";
  for (const x of bagian) {
    teks += (teks ? "\n" : "") + xmlTeks(new TextDecoder().decode(await x.baca()));
    if (teks.length >= maks) break;
  }
  return teks.slice(0, maks);
}

/* ---------- urai percakapan ---------- */

const ARAH = /[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;
const TGL = String.raw`(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2}),? (\d{1,2})[.:](\d{2})(?:[.:](\d{2}))?(?: ?([ap])\.?m\.?)?`;
// iPhone: "[25/12/26 14.03.22] Nama: isi"; Android: "25/12/26 14.03 - Nama: isi"
const KEPALA = new RegExp(String.raw`^(?:\[${TGL}\] ?|${TGL} - )(.*)$`, "i");
const LAMPIR = /^<(?:attached|lampiran|terlampir): ?([^<>]{1,200})>$|^([^\n<>]{1,200}\.[a-z0-9]{1,5}) \((?:file attached|file terlampir|berkas terlampir)\)$/i;
const TANPA_MEDIA = /^<?(?:media|image|video|audio|sticker|gif|document|contact card|gambar|stiker|dokumen|kartu kontak)(?: tidak disertakan| omitted)>?$/i;
const HAPUS = /^(?:this message was deleted|you deleted this message|pesan ini (?:telah )?dihapus|anda (?:telah )?menghapus pesan ini)\.?$/i;
const SISTEM = /end-to-end|terenkripsi|created (?:this )?group|membuat grup|joined using|bergabung (?:menggunakan|melalui|dengan)|\badded\b|menambahkan|\bremoved\b|mengeluarkan|\bleft\b|\bkeluar\b|changed (?:the|this|their)|mengubah|security code|kode keamanan|pinned a message|menyematkan pesan/i;

/** Teks ekspor menjadi { pesan, urutan: "dmy"|"mdy" }. pesan: { waktu, pengirim, jenis: teks|lampiran|tanpa_media|hapus|sistem, teks, berkas }.
    waktu = ms jam dinding (dibaca dengan getUTC*), karena ekspor tidak membawa zona waktu. */
export function uraiChat(mentah) {
  const kasar = [];
  for (const asli of String(mentah).replace(/\r\n?/g, "\n").split("\n")) {
    const baris = asli.replace(/[\u202f\u00a0]/g, " "), m = KEPALA.exec(baris.replace(ARAH, ""));
    if (!m) { if (kasar.length) kasar.at(-1).teks += "\n" + baris.replace(ARAH, ""); continue; }
    const o = m[1] ? 1 : 8, sisaAsli = baris.slice(baris.indexOf(m[1] ? "]" : " - ") + (m[1] ? 1 : 3)).trimStart();
    kasar.push({ a: +m[o], b: +m[o + 1], th: +m[o + 2], j: +m[o + 3], mn: +m[o + 4], d: +(m[o + 5] || 0), ap: (m[o + 6] || "").toLowerCase(), teks: m[15], tanda: baris.startsWith("\u200e") || /^[^:]{0,80}: ?\u200e|^\u200e/.test(sisaAsli) });
  }
  // d/m atau m/d: angka di atas 12 memutuskan; tanpa petunjuk dianggap d/m (lazim di Indonesia)
  const urutan = !kasar.some((k) => k.a > 12) && kasar.some((k) => k.b > 12) ? "mdy" : "dmy";
  const pesan = kasar.map((k) => {
    const [hr, bl] = urutan === "dmy" ? [k.a, k.b] : [k.b, k.a], jam = k.ap ? (k.j % 12) + (k.ap === "p" ? 12 : 0) : k.j;
    const waktu = Date.UTC(k.th < 100 ? 2000 + k.th : k.th, bl - 1, hr, jam, k.mn, k.d);
    const s = /^([^:\n]{1,80}): ?([\s\S]*)$/.exec(k.teks);
    if (!s) return { waktu, pengirim: null, jenis: "sistem", teks: k.teks.trim(), berkas: null };
    const pengirim = s[1].replace(/^~\s*/, "").trim(), isi = s[2].trim(), [awal, ...lain] = isi.split("\n"), l = LAMPIR.exec(awal.trim());
    if (l) return { waktu, pengirim, jenis: "lampiran", teks: lain.join("\n").trim(), berkas: (l[1] || l[2]).trim() };
    const jenis = HAPUS.test(isi) ? "hapus" : TANPA_MEDIA.test(isi) ? "tanpa_media" : k.tanda && SISTEM.test(isi) ? "sistem" : "teks";
    return { waktu, pengirim, jenis, teks: jenis === "teks" ? isi : "", berkas: null };
  });
  return { pesan, urutan };
}

/* ---------- samarkan ---------- */

const RE_URL = /https?:\/\/[^\s<>"')\]]+/gi;
const KONTAK_URL = /^https?:\/\/(?:[^/]*\.)?(?:wa\.me|whatsapp\.com|t\.me|telegram\.me)(?:\/|$)/i;
const SUREL = /[^\s@<>()[\],;:]+@[^\s@<>()[\],;:]+\.[a-z]{2,}/gi;
const TELP = /(?<![\d.,/-])(?:\+\d{1,3}[\s-]?|0|62(?=[\s-]?8))\(?\d(?:[\s().-]?\d){7,13}(?!\d)/g;
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export const namaPengirim = (pesan) => [...new Set(pesan.map((p) => p.pengirim).filter(Boolean))];
/** Fungsi penyamar untuk satu percakapan: surel, telepon, sebutan, tautan kontak, dan nama pengirim diganti penanda. Tautan lain dibiarkan utuh.
    ponytail: hanya nama tampilan utuh yang diganti, bukan nama panggilan; admin tetap membaca tiap butir sebelum mengirim. */
export function penyamar(nama = []) {
  const n = nama.filter((x) => x.length >= 3).sort((a, z) => z.length - a.length).map(escRe);
  const reNama = n.length ? new RegExp(String.raw`(?<![\p{L}\d])@?(?:${n.join("|")})(?![\p{L}\d])`, "giu") : null;
  const polos = (s) => { s = s.replace(SUREL, "[surel]").replace(/@\d{6,}/g, "[anggota]").replace(TELP, "[nomor]"); return reNama ? s.replace(reNama, "[anggota]") : s; };
  return (teks) => {
    const s = String(teks ?? "").replace(ARAH, "");
    let hasil = "", akhir = 0;
    for (const m of s.matchAll(RE_URL)) { hasil += polos(s.slice(akhir, m.index)) + (KONTAK_URL.test(m[0]) ? "[tautan kontak]" : m[0]); akhir = m.index + m[0].length; }
    return hasil + polos(s.slice(akhir));
  };
}
export const samarkan = (teks, nama) => penyamar(nama)(teks);
const tautanDi = (teks) => [...teks.matchAll(RE_URL)].map((m) => m[0].replace(/[.,;:!?]+$/, "")).filter((u) => !KONTAK_URL.test(u));

/* ---------- ringkasan pola ---------- */

const HENTI = new Set("yang,dengan,untuk,dari,pada,adalah,akan,atau,juga,sudah,saya,kami,kita,anda,mereka,tidak,bisa,ada,ini,itu,karena,jika,kalau,dalam,oleh,para,serta,tapi,namun,lebih,telah,belum,masih,saja,hanya,seperti,bahwa,atas,sama,terima,kasih,mohon,selamat,pagi,siang,sore,malam,bapak,ibu,pak,rekan,semua,salam,hormat,silakan,boleh,nanti,besok,hari,tadi,sini,sana,apakah,bagaimana,kapan,dimana,siapa,baik,siap,izin,maaf,dong,deh,nih,juga,sekali,banyak,this,that,with,from,have,will,your,about,there,their,what,when,where,which,would,could,should,thanks,thank,please,good,morning,hello,dear,regards,https,http".split(","));

/** { jumlah, pengirim, rentang, perJam[24], jamRamai, jenisBerkas, topik, tautan, tanpaBalasan, hapus, sistem, lampiran }. Teks yang dikembalikan sudah disamarkan. */
export function ringkas(pesan, { jendela = 24 * 3600e3 } = {}) {
  const nama = namaPengirim(pesan), samar = penyamar(nama), orang = pesan.filter((p) => p.pengirim);
  const kataNama = new Set(nama.flatMap((n) => n.toLowerCase().split(/[^\p{L}]+/u)));
  const perJam = Array(24).fill(0), berkas = new Map(), kata = new Map(), tautan = new Map(), tanpaBalasan = [];
  const naik = (m, k) => m.set(k, (m.get(k) || 0) + 1);
  for (const [i, p] of orang.entries()) {
    perJam[new Date(p.waktu).getUTCHours()]++;
    if (p.berkas) naik(berkas, ekstensi(p.berkas) || "lain");
    if (!p.teks) continue;
    for (const u of new Set(tautanDi(p.teks))) naik(tautan, u);
    for (const k of new Set(p.teks.replace(RE_URL, " ").toLowerCase().match(/\p{L}{4,}/gu) || [])) if (!HENTI.has(k) && !kataNama.has(k)) naik(kata, k);
    if (p.jenis !== "teks" || !p.teks.includes("?")) continue;
    let dijawab = false;
    for (let j = i + 1; j < orang.length && orang[j].waktu - p.waktu <= jendela; j++) if (orang[j].pengirim !== p.pengirim) { dijawab = true; break; }
    if (!dijawab) tanpaBalasan.push({ waktu: p.waktu, teks: samar(p.teks).slice(0, 400) });
  }
  const urut = (m, min, maks) => [...m].filter(([, n]) => n >= min).sort((a, z) => z[1] - a[1] || String(a[0]).localeCompare(String(z[0]))).slice(0, maks);
  return {
    jumlah: orang.length, pengirim: nama.length, rentang: pesan.length ? [pesan[0].waktu, pesan.at(-1).waktu] : null, perJam,
    jamRamai: perJam.map((n, jam) => ({ jam, n })).filter((x) => x.n).sort((a, z) => z.n - a.n).slice(0, 3),
    jenisBerkas: urut(berkas, 1, 20).map(([jenis, n]) => ({ jenis, n })), topik: urut(kata, 3, 12).map(([kata, n]) => ({ kata, n })),
    tautan: urut(tautan, 2, 20).map(([url, n]) => ({ url, n })), tanpaBalasan,
    hapus: pesan.filter((p) => p.jenis === "hapus").length, sistem: pesan.filter((p) => p.jenis === "sistem").length, lampiran: pesan.filter((p) => p.jenis === "lampiran").length,
  };
}

/* ---------- butir usulan ---------- */

const BULAN = { jan: 1, feb: 2, mar: 3, apr: 4, mei: 5, may: 5, jun: 6, jul: 7, agu: 8, aug: 8, sep: 9, okt: 10, oct: 10, nov: 11, des: 12, dec: 12 };
const dua = (n) => String(n).padStart(2, "0");
const iso = (th, bl, hr) => { const s = `${th}-${dua(bl)}-${dua(hr)}`; return new Date(s + "T00:00:00Z").toJSON()?.slice(0, 10) === s ? s : ""; };
/** Tanggal pertama yang disebut di teks ("12 Januari 2027", "12/01/2027") sebagai YYYY-MM-DD, atau "". Tanpa tahun: tahun pesan. */
export function tanggalDi(teks, tahun) {
  const a = /(?<!\d)(\d{1,2})(?:\s?[-\u2013]\s?\d{1,2})?\s(jan|feb|mar|apr|mei|may|jun|jul|agu|aug|sep|okt|oct|nov|des|dec)[a-z]*\.?(?:\s(\d{4}))?/i.exec(teks);
  if (a) return iso(a[3] || tahun, BULAN[a[2].toLowerCase()], +a[1]);
  const b = /(?<!\d)(\d{1,2})[/-](\d{1,2})[/-](\d{4})(?!\d)/.exec(teks);
  return b ? iso(b[3], +b[2], +b[1]) : "";
}
const jamDi = (teks) => { const m = /(?:pukul|jam|pkl\.?)\s*(\d{1,2})[.:](\d{2})/i.exec(teks); return m && +m[1] < 24 && +m[2] < 60 ? `${dua(m[1])}:${m[2]}` : ""; };

const REG_JENIS = [["perppu", /perppu/i], ["uu", /\buu\b|undang-undang/i], ["perpres", /perpres|peraturan presiden/i], ["keppres", /keppres|keputusan presiden/i], ["inpres", /inpres|instruksi presiden/i], ["pp", /\bpp\b|peraturan pemerintah/i],
  ["permen", /permen|peraturan menteri/i], ["kepmen", /kepmen|keputusan menteri/i], ["ojk", /pojk|peraturan ojk/i], ["perda", /perda|peraturan daerah/i]];
const RE_REG = /\b(UU|Undang-Undang|Perppu|PP|Peraturan Pemerintah|Perpres|Peraturan Presiden|Keppres|Keputusan Presiden|Inpres|Instruksi Presiden|Permen(?: [A-Z]{2,8})?|Peraturan Menteri(?: [A-Z][\p{L}]+){0,4}|Kepmen(?: [A-Z]{2,8})?|Keputusan Menteri(?: [A-Z][\p{L}]+){0,4}|POJK|Peraturan OJK|Perda|Peraturan Daerah)\s+(?:No(?:mor|\.)?\s*)?(\d{1,4}[A-Za-z]?(?:[/.][A-Za-z\d.]+)*?)\s*(?:Tahun\s+|\/)((?:19|20)\d{2})\b/iu;
const RE_TENDER = /\b(tender|lelang|pengadaan|prakualifikasi|rfp|rfq|request for proposal|procurement|bidding)\b/i;
const RE_ACARA = /\b(webinar|seminar|konferensi|lokakarya|workshop|fgd|diskusi publik|audiensi|conference|summit|forum|pameran|expo|peluncuran)\b/i;
const RE_KONTAK = /\b(?:minta|ada yang punya|punya|butuh|share|bagi|tolong)\b[^.?!\n]{0,40}\b(?:kontak|nomor|no\.? ?(?:hp|wa|telp|telepon)|email|surel|contact|narahubung|pic)\b|\b(?:contact|number|email)\b[^.?!\n]{0,30}\bplease\b/i;
const JENIS_BERKAS = { pdf: "dokumen", docx: "dokumen", xlsx: "dokumen", pptx: "dokumen", csv: "dokumen", jpg: "foto", jpeg: "foto", png: "foto", webp: "foto" };

const judulDari = (teks) => (teks.split("\n").map((b) => b.replace(RE_URL, "").replace(/\s+/g, " ").trim()).find(Boolean) || "").slice(0, 140);
function dasarButir(id, p, samar) {
  // tanggal, jam, dan tautan dibaca dari pesan utuh; hanya uraiannya yang dibatasi
  const utuh = samar(p.teks), tahun = new Date(p.waktu).getUTCFullYear();
  return { id, waktu: p.waktu, judul: judulDari(utuh), teks: utuh.slice(0, 2000), tautan: tautanDi(utuh)[0] || "", tanggal: tanggalDi(utuh, tahun), jam: jamDi(utuh), berkas: null, isi: {} };
}
/** Satu pesan tempelan (bukan ekspor chat) menjadi satu butir acara, berita, regulasi, atau tender. Yang tidak dikenali:
    acara bila menyebut tanggal, selain itu berita; layar membolehkan jenisnya diganti. Surel dan telepon sudah disamarkan. */
export function butirTempel(teks, waktu) {
  const p = { pengirim: "-", jenis: "teks", teks: String(teks).replace(ARAH, ""), waktu };
  const b = kenali([p])[0];
  if (b && b.jenis !== "kontak") return b;
  const d = dasarButir(0, p, penyamar());
  return { ...d, jenis: d.tanggal ? "acara" : "berita" };
}

/** Butir usulan dari percakapan: { id, jenis: acara|berita|regulasi|dokumen|foto|tender|kontak, waktu, judul, teks, tautan, tanggal, jam, berkas, isi }.
    judul dan teks sudah disamarkan; pengirim tidak ikut. Satu pesan paling banyak satu butir; tautan dan berkas yang sama hanya sekali.
    ponytail: pengenal kata kunci sederhana; yang lolos tetap diperiksa admin satu per satu, yang terlewat diisi lewat /isi-data. */
export function kenali(pesan) {
  const samar = penyamar(namaPengirim(pesan)), butir = [], sudah = new Set();
  for (const [id, p] of pesan.entries()) {
    if (!p.pengirim || !["teks", "lampiran"].includes(p.jenis)) continue;
    const dasar = dasarButir(id, p, samar), { teks, tautan } = dasar;
    if (p.jenis === "lampiran") {
      const jenis = JENIS_BERKAS[ekstensi(p.berkas)];
      if (jenis && !sudah.has(p.berkas)) { sudah.add(p.berkas); butir.push({ ...dasar, jenis, berkas: p.berkas, judul: dasar.judul || (jenis === "dokumen" ? p.berkas.replace(/^\d{6,}-|\.[a-z0-9]+$/gi, "").replace(/[_-]+/g, " ").slice(0, 140) : "") }); }
      continue;
    }
    const r = RE_REG.exec(teks);
    let jenis = "", isi = {};
    if (r) { jenis = "regulasi"; isi = { jenis: REG_JENIS.find(([, re]) => re.test(r[1]))?.[0] ?? "lainnya", nomor: r[2], tahun: +r[3] }; }
    else if (RE_TENDER.test(teks)) jenis = "tender";
    else if (RE_ACARA.test(teks) && dasar.tanggal) jenis = "acara";
    else if (RE_KONTAK.test(teks)) jenis = "kontak";
    else if (tautan && dasar.judul.length >= 20) jenis = "berita";
    if (!jenis) continue;
    const kunci = jenis === "kontak" ? "" : jenis === "regulasi" ? `reg:${isi.jenis}:${isi.nomor}:${isi.tahun}` : tautan;
    if (kunci && sudah.has(kunci)) continue;
    if (kunci) sudah.add(kunci);
    butir.push({ ...dasar, jenis, isi });
  }
  return butir;
}
