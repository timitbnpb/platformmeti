/* Pembaca Excel basis anggota (docs/perencanaan/SURAT-ANGGOTA-UNIT.md P-2, P-6, P-7). Murni: tanpa DOM. Berkas diurai di peramban admin dan tidak diunggah;
   yang dikirim ke server hanya baris hasil urai. bacaXlsx -> kenali -> rakitAnggota atau rakitCalon -> potong.
   Galat membawa .kode: kode zip dari impor_chat.js, atau xlsx_rusak. */
import { bacaZip } from "./impor_chat.js";

const galat = (kode) => Object.assign(new Error(kode), { kode });
const MB = 1024 * 1024;
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const lepas = (s) => s.replace(/&(amp|lt|gt|quot|apos|#\d{1,7}|#x[0-9a-f]{1,6});/gi, (m, k) => ENT[k.toLowerCase()] ?? (k[0] === "#" ? String.fromCodePoint(Math.min(0x10ffff, /^#x/i.test(k) ? parseInt(k.slice(2), 16) : +k.slice(1)) || 32) : m));
// teks satu <si> atau <is>: semua <t>, tanpa bacaan fonetik <rPh>
const teksSi = (x) => lepas([...x.replace(/<rPh\b[\s\S]*?<\/rPh>/g, "").matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map((m) => m[1]).join(""));
const atribut = (s, nama) => s.match(new RegExp(`(?:^|\\s)${nama}="([^"]*)"`))?.[1];
const kolomKe = (ref) => { let n = 0; for (const c of ref) { if (c < "A" || c > "Z") break; n = n * 26 + c.charCodeAt(0) - 64; } return n - 1; };
const rapi = (v) => String(v ?? "").replace(/[\u0000-\u001f\u007f\u00a0]/g, " ").replace(/\s+/g, " ").trim();

/** Isi buku kerja: [{ nama, baris: [[sel, ...]] }]. Tiap sel teks yang sudah dirapikan; baris kosong dibuang. Paling banyak 40 lembar dan 20.000 baris per lembar. */
export async function bacaXlsx(buf) {
  const entri = new Map(bacaZip(buf, { maksTotal: 96 * MB, maksEntri: 32 * MB, maksJumlah: 2000 }).map((x) => [x.nama, x]));
  const td = new TextDecoder(), xml = async (nama) => (entri.has(nama) ? td.decode(await entri.get(nama).baca()) : "");
  const buku = await xml("xl/workbook.xml"), rel = await xml("xl/_rels/workbook.xml.rels");
  if (!buku) throw galat("xlsx_rusak");
  const sasaran = new Map([...rel.matchAll(/<Relationship\b([^>]*)>/g)].map((m) => [atribut(m[1], "Id"), atribut(m[1], "Target")]));
  const bersama = [...(await xml("xl/sharedStrings.xml")).matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)].map((m) => teksSi(m[1]));
  const lembar = [];
  for (const m of [...buku.matchAll(/<sheet\b([^>]*)>/g)].slice(0, 40)) {
    const target = sasaran.get(atribut(m[1], "r:id")) ?? "", isi = await xml(target.startsWith("/") ? target.slice(1) : "xl/" + target), baris = [];
    for (const r of isi.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
      const sel = [];
      for (const c of r[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const jenis = atribut(c[1], "t"), i = kolomKe(atribut(c[1], "r") ?? ""), v = c[2]?.match(/<v\b[^>]*>([\s\S]*?)<\/v>/)?.[1];
        const nilai = jenis === "inlineStr" ? teksSi(c[2] ?? "") : v === undefined ? "" : jenis === "s" ? bersama[+v] ?? "" : lepas(v);
        if (i >= 0 && i < 200 && rapi(nilai)) sel[i] = rapi(nilai);
      }
      if (sel.length) baris.push(Array.from(sel, (x) => x ?? ""));
      if (baris.length >= 20000) break;
    }
    lembar.push({ nama: lepas(atribut(m[1], "name") ?? ""), baris });
  }
  return lembar;
}

/* ---------- mengenali kolom dari nama kepala ---------- */
const kunciKepala = (s) => rapi(s).toLowerCase().replace(/\([^)]*\)/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
// urutan menentukan pilihan bila dua kepala cocok dengan medan yang sama (seluler lebih dulu daripada telepon kantor)
const MEDAN = {
  no_usulan: ["usulan no anggota", "usulan nomor anggota"],
  no_anggota: ["no anggota", "no angg", "nomor anggota", "no keanggotaan"],
  nama: ["nama", "nama lengkap", "nama anggota"], nama_depan: ["first name", "nama depan"], nama_belakang: ["last name", "nama belakang"],
  gelar_depan: ["gelar depan", "salutation"], gelar_belakang: ["gelar belakang"],
  jenis: ["kategori", "jenis", "jenis anggota", "kategori anggota"], status: ["status keanggotaan", "status", "status anggota"],
  instansi: ["instansi", "instansi perusahaan", "perusahaan", "lembaga", "organisasi"],
  jabatan: ["jabatan", "jabatan di meti", "jabatan di wilayah"], unit: ["unit di sk", "unit bidang", "unit"],
  surel: ["email", "e mail", "surel", "alamat email"], telepon: ["selular", "seluler", "hp", "no hp", "handphone", "telepon", "telp", "tlp", "no telepon"],
  situs: ["website", "situs", "situs web"], provinsi: ["provinsi"], wilayah: ["wilayah"],
  tahun_masuk: ["tahun", "tahun masuk", "tahun daftar", "tahun bergabung"], kirim: ["status kirim"], catatan: ["catatan khusus", "catatan"],
  prioritas: ["prioritas"], jenis_entri: ["jenis entri"],
};
const TAHUN_IURAN = /^(?:year |tahun |iuran )?(20(?:2\d|30))$/;

/** Peta kolom satu baris kepala: { peta: {medan: indeks}, iuran: {tahun: indeks}, asing: [kepala tak dipakai] }. */
export function petaKolom(kepala) {
  const k = kepala.map(kunciKepala), peta = {}, iuran = {}, terpakai = new Set();
  for (const [medan, nama] of Object.entries(MEDAN)) {
    for (const n of nama) { const i = k.findIndex((x, j) => x === n && !terpakai.has(j)); if (i >= 0) { peta[medan] = i; terpakai.add(i); break; } }
  }
  k.forEach((x, i) => { const th = !terpakai.has(i) && x.match(TAHUN_IURAN)?.[1]; if (th && iuran[th] === undefined) { iuran[th] = i; terpakai.add(i); } });
  return { peta, iuran, asing: kepala.filter((x, i) => rapi(x) && !terpakai.has(i)).map(rapi) };
}
const adaNama = (p) => p.nama !== undefined || p.nama_depan !== undefined;
const nilaiKolom = (p) => (adaNama(p) ? 1 : 0) * (Object.keys(p).length + (p.no_anggota !== undefined || p.no_usulan !== undefined ? 3 : 0));

const JENIS_LEMBAR = [[/baru.?registrasi/i, "baru-registrasi"], [/individu|perorangan/i, "individu"], [/utama/i, "utama"], [/perusahaan/i, "perusahaan"], [/organisasi/i, "organisasi"], [/koperasi/i, "koperasi"]];
const STATUS_LEMBAR = [[/not.?found|tidak.?ditemukan/i, "tidak-ditemukan"], [/inactive|non.?aktif/i, "nonaktif"]];
const dariNama = (daftar, nama) => daftar.find(([re]) => re.test(nama))?.[1] ?? null;

/** Kenali satu lembar: baris kepala dicari di 15 baris pertama. guna: "anggota" | "calon" | "lewati" (usulan awal; admin boleh menggantinya).
    Lembar anggota = ada nama, nomor anggota, dan paling sedikit satu kolom kontak, instansi, jabatan, atau kategori. Lembar calon = ada nama dan nomor usulan atau prioritas. */
export function kenali(lembar) {
  let terbaik = null;
  lembar.baris.slice(0, 15).forEach((b, i) => { const k = petaKolom(b), n = nilaiKolom(k.peta); if (n > (terbaik?.n ?? 2)) terbaik = { ...k, n, kepala: i }; });
  const dasar = { nama: lembar.nama, jumlah: 0, guna: "lewati", peta: {}, iuran: {}, asing: [], kepala: -1, jenis: dariNama(JENIS_LEMBAR, lembar.nama), status: dariNama(STATUS_LEMBAR, lembar.nama) };
  if (!terbaik) return dasar;
  const p = terbaik.peta, isi = lembar.baris.slice(terbaik.kepala + 1);
  const calon = p.no_usulan !== undefined || p.prioritas !== undefined;
  const anggota = !calon && p.no_anggota !== undefined && ["surel", "telepon", "instansi", "jabatan", "jenis"].some((m) => p[m] !== undefined);
  return { ...dasar, peta: p, iuran: terbaik.iuran, asing: terbaik.asing, kepala: terbaik.kepala, guna: calon ? "calon" : anggota ? "anggota" : "lewati", jumlah: isi.filter((b) => rapi(b[p.nama ?? p.nama_depan])).length };
}

/** Tempelan spreadsheet: lembar anggota cukup berkolom nama di baris pertama, nomor anggota tidak wajib. Lembar calon tetap dikenali seperti berkas. */
export function kenaliTempelan(lembar) {
  const k = kenali(lembar);
  if (k.guna !== "lewati") return k;
  const p = petaKolom(lembar.baris[0] ?? []);
  if (!adaNama(p.peta)) return k;
  return { ...k, ...p, kepala: 0, guna: "anggota", jumlah: lembar.baris.slice(1).filter((b) => rapi(b[p.peta.nama ?? p.peta.nama_depan])).length };
}

/* ---------- merakit baris ---------- */
const JENIS = [[/baru.?registrasi|registrasi baru/i, "baru-registrasi"], [/individu|perorangan|pribadi|personal/i, "individu"], [/utama/i, "utama"], [/perusahaan|korporat|badan usaha/i, "perusahaan"], [/organisasi|asosiasi|lembaga|ngo|yayasan|universitas/i, "organisasi"], [/koperasi/i, "koperasi"]];
const STATUS = [[/wafat|meninggal|almarhum|\balm\b/i, "wafat"], [/tidak.?ditemukan|not.?found|kontak gagal/i, "tidak-ditemukan"], [/non.?aktif|inactive|tidak aktif/i, "nonaktif"], [/pasif/i, "pasif"], [/aktif|active/i, "aktif"]];
const BUKAN_ORANG = /ex.?officio|bukan (nama )?orang/i;
const SAPAAN = /^(bpk|bapak|ibu|bu|pak|sdr|sdri|saudara|saudari|mr|mrs|ms|miss|mdm|yth)\.?$/i;
// nilai iuran di buku lama: "1", "Sudah", "FREE", nomor seri tanggal bayar; kosong, "0", "-", "belum", atau nomor telepon nyasar = belum
export const lunas = (v) => { const s = rapi(v).toLowerCase(); return !!s && !/^(0|-|belum|tidak|no|x)$/.test(s) && !/\s\d/.test(s); };
// nomor anggota yang tersimpan sebagai angka kehilangan nol di belakang: 1999.001 -> 1999.0010
const nomor = (v) => { const s = rapi(v), m = s.match(/^((?:19|20)\d\d)\.(\d{1,3})$/); return m ? `${m[1]}.${m[2].padEnd(4, "0")}` : s; };
const tahun = (v) => { const n = +rapi(v).slice(0, 4); return Number.isInteger(n) && n >= 1999 && n <= 2100 ? n : null; };
const normal = (s) => rapi(s).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, " ").trim();
const buang = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== "" && v !== null && v !== undefined && !(typeof v === "object" && !Object.keys(v).length)));

function sel(k, b) {
  const a = (m) => (k.peta[m] === undefined ? "" : rapi(b[k.peta[m]]));
  const nama = a("nama") || [a("nama_depan"), a("nama_belakang")].filter(Boolean).join(" ");
  return { a, nama, gelar_depan: SAPAAN.test(a("gelar_depan")) ? "" : a("gelar_depan") };
}

/** Baris siap kirim ke /api/admin/muat/anggota dari lembar pilihan (bentuk kenali()). Baris bernomor anggota sama digabung: isian pertama yang terisi menang, iuran disatukan.
    Pengurus yang belum bernomor anggota dan jabatan ex-officio tidak ikut (bukan_anggota): mereka masuk lewat antrean calon (P-7), bukan basis.
    Hasil: { baris, per_jenis: {jenis: n}, tanpa_jenis, ganda: [[kunci, ...]] (nama dan jenis sama), digabung, tanpa_nama, bukan_anggota }. */
export function rakitAnggota(lembar, dikenali) {
  const perKunci = new Map(), baris = [];
  let digabung = 0, tanpaNama = 0, bukanAnggota = 0;
  dikenali.forEach((k) => {
    const l = lembar.find((x) => x.nama === k.nama);
    for (const b of l ? l.baris.slice(k.kepala + 1) : []) {
      const { a, nama, gelar_depan } = sel(k, b);
      if (!nama) { if (b.filter(Boolean).length > 2) tanpaNama++; continue; }
      const no = nomor(a("no_anggota"));
      if (BUKAN_ORANG.test(a("jenis") + " " + a("jenis_entri")) || (!no && /pengurus/i.test(a("jenis")))) { bukanAnggota++; continue; }
      const r = buang({
        nama, no_anggota: no, gelar_depan, gelar_belakang: a("gelar_belakang"), jenis: dariNama(JENIS, a("jenis")) ?? k.jenis,
        // nama lembar ("not found", "inactive") menang atas kolom status lama di lembar itu
        status: k.status ?? dariNama(STATUS, a("status")) ?? dariNama(STATUS, a("jenis") + " " + a("kirim")),
        instansi: a("instansi"), jabatan: a("jabatan"), surel: a("surel"), telepon: a("telepon"), situs: /^https:\/\//i.test(a("situs")) ? a("situs") : "", provinsi: a("provinsi"), wilayah: a("wilayah"),
        tahun_masuk: tahun(a("tahun_masuk")) ?? tahun(no), kirim: a("kirim").slice(0, 40), catatan: a("catatan").slice(0, 500),
        iuran: Object.fromEntries(Object.entries(k.iuran).filter(([, i]) => rapi(b[i])).map(([th, i]) => [th, lunas(b[i])])),
      });
      // padanan: nomor anggota sama dan nama bersinggungan; bila salah satu tanpa nomor, nama dan jenis yang persis sama
      const kn = normal(nama) + "|" + (r.jenis ?? ""), senomor = no ? perKunci.get(no) : null, senama = perKunci.get(kn);
      const lama = senomor && normal(senomor.nama).split(" ").some((w) => w.length > 2 && normal(nama).split(" ").includes(w)) ? senomor : senama && (!no || !senama.no_anggota) ? senama : null;
      if (lama) {
        // lembar per kategori melengkapi lembar gabungan: iuran lunas di salah satu lembar tetap lunas
        const iuran = { ...r.iuran, ...lama.iuran };
        for (const th of Object.keys(iuran)) iuran[th] = !!(lama.iuran?.[th] || r.iuran?.[th]);
        Object.assign(lama, { ...r, ...lama }, Object.keys(iuran).length ? { iuran } : {});
        digabung++;
        continue;
      }
      if (no && !senomor) perKunci.set(no, r);
      if (!senama) perKunci.set(kn, r);
      baris.push(r);
    }
  });
  baris.forEach((r, i) => { r.kunci = "b" + (i + 1); });
  const perNama = new Map(), per_jenis = {};
  for (const r of baris) {
    const n = normal(r.nama) + "|" + (r.jenis ?? "");
    perNama.set(n, [...(perNama.get(n) ?? []), r.kunci]);
    if (r.jenis) per_jenis[r.jenis] = (per_jenis[r.jenis] ?? 0) + 1;
  }
  return { baris, per_jenis, tanpa_jenis: baris.filter((r) => !r.jenis).length, ganda: [...perNama.values()].filter((v) => v.length > 1), digabung, tanpa_nama: tanpaNama, bukan_anggota: bukanAnggota };
}

/** Baris siap kirim ke /api/admin/muat/calon. Baris yang bukan orang (jabatan ex-officio) dibuang dan dihitung. */
export function rakitCalon(lembar, dikenali) {
  const baris = [], lihat = new Set();
  let bukan_orang = 0, ganda = 0;
  for (const k of dikenali) {
    const l = lembar.find((x) => x.nama === k.nama);
    for (const b of l ? l.baris.slice(k.kepala + 1) : []) {
      const { a, nama, gelar_depan } = sel(k, b);
      if (!nama) continue;
      if (BUKAN_ORANG.test(a("jenis_entri") + " " + a("catatan"))) { bukan_orang++; continue; }
      const kunci = normal(nama);
      if (lihat.has(kunci)) { ganda++; continue; }
      lihat.add(kunci);
      const prioritas = a("prioritas").toUpperCase().match(/^(?:PRIORITAS )?([A-D])\b/)?.[1] ?? "";
      baris.push(buang({ nama, gelar_depan, gelar_belakang: a("gelar_belakang"), jabatan: a("jabatan"), unit: [a("wilayah"), a("unit")].filter(Boolean).join(", ").slice(0, 120), prioritas, no_usulan: a("no_usulan"), surel: a("surel"), telepon: a("telepon") }));
    }
  }
  return { baris, bukan_orang, ganda, tanpa_kontak: baris.filter((r) => !r.surel && !r.telepon).length };
}

/** Potong baris supaya tiap kiriman di bawah batas jumlah dan ukuran badan (server: 5.000 baris, 3 MB). */
export function potong(baris, { maksBaris = 5000, maksBita = 2.5 * MB } = {}) {
  const hasil = [[]];
  let bita = 0;
  for (const r of baris) {
    const n = JSON.stringify(r).length * 1.2 + 1;
    if (hasil.at(-1).length && (hasil.at(-1).length >= maksBaris || bita + n > maksBita)) { hasil.push([]); bita = 0; }
    hasil.at(-1).push(r); bita += n;
  }
  return hasil;
}
