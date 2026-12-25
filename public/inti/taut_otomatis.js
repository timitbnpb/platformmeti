/* Penaut otomatis nama organisasi, proyek, provinsi, dan regulasi di prosa (T6). Dimuat saat menganggur oleh inti/istilah.js.
   Sekali per bagian, tidak di dalam tautan, judul, atau tombol. Indeks dimuat malas: organisasi (ringkas) bila ada prosa,
   proyek dan regulasi hanya bila teksnya menyebut pola "PLTx Nama" atau "UU/PP/Perpres nomor/tahun".
   Sengaja konservatif: peka huruf besar/kecil; nama satu kata hanya bila singkatan huruf besar; singkatan dan provinsi yang
   menempel pada kata berhuruf besar lain ("Universitas Riau", "PLN Nusantara Power") dilewati. */
const MAKS = 30;
/* singkatan yang lebih sering berarti istilah daripada nama lembaga */
const HENTI = new Set("API APS BBM BESS BTA CCS CIF COD CPI EBT EBET EPC ESG ETS GEF IPP JETP LCOE METI MOU NDC PLP PPA PPP PLTA PLTB PLTD PLTG PLTM PLTP PLTS PLTU REC RUED RUEN RUKN RUPTL SAF SDA SPKLU SUS TAM TKDN TKI".split(" "));
const lolos = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const pola = (nama) => (nama.length ? new RegExp("(?<![\\p{L}\\p{N}_-])(?:" + nama.sort((a, b) => b.length - a.length).map(lolos).join("|") + ")(?![\\p{L}\\p{N}_-])", "gu") : null);
const bergabung = (s) => /\s/.test(s);
const singkatan = (s) => /^[A-Z][A-Z0-9-]{2,}$/.test(s) && !HENTI.has(s);

/** daftar: [[href, ...nama]]. jenis "prov" menerima nama satu kata. Nama yang menunjuk dua tujuan dibuang. */
export function susunIndeks(daftar, jenis = "org") {
  const peta = new Map(), ganda = new Set();
  for (const [href, ...nama] of daftar) for (const n of nama) {
    if (!n || !(jenis === "prov" || (bergabung(n) && n.length >= 8) || singkatan(n))) continue;
    if (peta.has(n) && peta.get(n).href !== href) ganda.add(n); else peta.set(n, { href, rapat: jenis === "prov" || !bergabung(n) });
  }
  for (const n of ganda) peta.delete(n);
  return { re: pola([...peta.keys()]), peta };
}

/* true bila kecocokan bagian dari nama lain: diikuti kata berhuruf besar, atau (provinsi) didahului kepala nama. */
const KEPALA = /(?<!\p{L})(?:Universitas|Politeknik|Institut|Bank|PT|Kota|Kabupaten|Selat|Laut|Gunung|Pulau|Teluk) $/u;
const tempel = (s, i, j) => /^ \p{Lu}/u.test(s.slice(j, j + 2)) || KEPALA.test(s.slice(0, i));
/* "Morowali Industrial Park solar power project" adalah nama proyek, bukan perusahaannya */
const PROYEK = /^ (?:solar|wind|hydro|geothermal|power|project)(?!\p{L})/iu;

const REG = /(?<![\p{L}-])(UU|Undang-Undang|PP|Peraturan Pemerintah|Perpres|Peraturan Presiden|Permen ESDM|Peraturan Menteri ESDM)\s+(?:(?:Nomor|No\.?)\s*)?(\d{1,3})(?:\/|\s+Tahun\s+)((?:19|20)\d\d)(?!\d)/gu;
const JENIS = { UU: "uu", "Undang-Undang": "uu", PP: "pp", "Peraturan Pemerintah": "pp", Perpres: "perpres", "Peraturan Presiden": "perpres", "Permen ESDM": "permen", "Peraturan Menteri ESDM": "permen" };
/** Peta "jenis|nomor|tahun" -> href. Peraturan menteri hanya milik ESDM. Kunci ganda dibuang. */
export function indeksRegulasi(baris) {
  const m = new Map(), ganda = new Set();
  for (const b of baris) {
    if (b.jenis === "permen" && !/Energi dan Sumber Daya Mineral/.test(b.instansi_penerbit || "")) continue;
    const k = `${b.jenis}|${parseInt(b.nomor, 10)}|${b.tahun}`;
    if (m.has(k)) ganda.add(k); else m.set(k, "/regulasi?id=" + encodeURIComponent(b.id));
  }
  for (const k of ganda) m.delete(k);
  return m;
}

/** Kecocokan pada satu teks, urut dan tanpa tumpang tindih: [{ i, a, href }]. */
export function cariTaut(s, indeks, regulasi) {
  const hit = [];
  for (const x of indeks) {
    if (!x.re) continue;
    x.re.lastIndex = 0;
    for (let m; (m = x.re.exec(s));) { const r = x.peta.get(m[0]); const j = m.index + m[0].length; if (r && !PROYEK.test(s.slice(j)) && !(r.rapat && tempel(s, m.index, j))) hit.push({ i: m.index, a: m[0], href: r.href }); }
  }
  if (regulasi) for (const m of s.matchAll(REG)) { const href = regulasi.get(`${JENIS[m[1]]}|${+m[2]}|${m[3]}`); if (href) hit.push({ i: m.index, a: m[0], href }); }
  let akhir = 0;
  return hit.sort((a, b) => a.i - b.i || b.a.length - a.a.length).filter((h) => h.i >= akhir && (akhir = h.i + h.a.length));
}

/* ---------- halaman ---------- */
let LEWATI, BAGIAN, indeks = null, regulasi = null, proyekAda = false, jumlah = 0, jadwal = 0;
const sudah = new WeakSet(), bagian = new WeakMap(), antre = new Set();
const idle = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 2000 }) : setTimeout(() => fn(null), 60));
const ambil = (f) => fetch(f, { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : { baris: [] })).then((d) => d.baris || []).catch(() => []);

function calon(akar) {
  const w = document.createTreeWalker(akar, NodeFilter.SHOW_TEXT), out = [];
  for (let n; (n = w.nextNode());) {
    const p = n.parentElement, blok = p?.closest("p,li,dd,blockquote,figcaption");
    if (blok && !sudah.has(n) && blok.textContent.length >= 40 && !p.closest(LEWATI)) out.push(n);
  }
  return out;
}
async function lengkapi(node) {
  const semua = node.map((n) => n.nodeValue).join("\n");
  if (!proyekAda && /(?<!\p{L})PLT[A-Za-z]{1,4} \p{Lu}/u.test(semua)) {
    proyekAda = true;
    indeks.push(susunIndeks((await ambil("/data/proyek.json")).map((b) => ["/p/" + b.id, b.nama, ...(b.nama_lain || [])].filter((x) => x && (x[0] === "/" || /^PLT\S* \S/.test(x))))));
  }
  REG.lastIndex = 0;
  if (!regulasi && REG.test(semua)) regulasi = indeksRegulasi(await ambil("/data/regulasi.json"));
  REG.lastIndex = 0;
}
function bungkus(teks) {
  if (!teks.isConnected) return;
  sudah.add(teks);
  const s = teks.nodeValue, blok = teks.parentElement.closest(BAGIAN) || document.querySelector("main") || document.body;
  let ada = bagian.get(blok); if (!ada) bagian.set(blok, (ada = new Set()));
  const frag = document.createDocumentFragment();
  let k = 0;
  const li = teks.parentElement.closest("li");
  const butirNama = li?.querySelector("a,button"); // daftar "Nama + tombol" tidak ikut memakan jatah MAKS
  for (const h of cariTaut(s, indeks, regulasi)) {
    if (butirNama && h.a === s.trim()) continue;
    if (jumlah >= MAKS || ada.has(h.href) || h.href === location.pathname + location.search) continue;
    ada.add(h.href); jumlah++;
    const a = Object.assign(document.createElement("a"), { className: "jm-taut-auto", href: h.href, textContent: h.a });
    frag.append(s.slice(k, h.i), a); k = h.i + h.a.length;
  }
  if (!k) return;
  frag.append(s.slice(k));
  for (const n of frag.childNodes) sudah.add(n);
  teks.replaceWith(frag);
}
async function pindai(akar) {
  const awal = calon(akar);
  if (!awal.length) return;
  indeks ??= await susunAwal();
  await lengkapi(awal);
  const node = calon(akar); // kumpulkan ulang: selama menunggu, penanda istilah bisa sudah mengganti simpul teksnya
  let i = 0;
  const lanjut = (d) => {
    while (i < node.length && jumlah < MAKS && (!d || d.timeRemaining() > 2)) bungkus(node[i++]);
    if (i < node.length && jumlah < MAKS) idle(lanjut);
  };
  idle(lanjut);
}
async function susunAwal() {
  const [{ namaOrganisasi }, { PROV }] = await Promise.all([import("/inti/tautan_org.js"), import("/penerbit.js")]);
  const org = (await namaOrganisasi().catch(() => [])).map(([id, ...nama]) => ["/o/" + id, ...nama]);
  const judul = (n) => n.replace(/\b[a-z]/g, (c) => c.toUpperCase()).replace(/^Dki /, "DKI ").replace(/^Di /, "DI ").replace(/ Dan /g, " dan ");
  return [susunIndeks(org), susunIndeks(Object.entries(PROV).map(([n, kode]) => ["/wilayah/" + kode, judul(n)]), "prov")];
}
export async function mulai() {
  try { if (!sessionStorage.getItem("jm-saya")) return; } catch (e) { /* penyimpanan diblokir: coba saja */ } // tamu: indeks di balik login
  ({ LEWATI, BAGIAN } = await import("/inti/istilah.js"));
  LEWATI += ",nav,[data-org-nama],.jm-taut,.jm-taut-auto,dialog";
  const akar = document.querySelector("main") || document.body;
  new MutationObserver((ms) => {
    for (const m of ms) for (const n of m.addedNodes) {
      if (n.nodeType === 1 && !n.matches(".jm-taut,.jm-taut-auto,.jm-ist")) antre.add(n);
      else if (n.nodeType === 3 && m.target.nodeType === 1 && !sudah.has(n) && !m.target.matches(".jm-taut,.jm-taut-auto,.jm-ist")) antre.add(m.target);
    }
    if (antre.size && !jadwal) jadwal = setTimeout(() => { jadwal = 0; const a = [...antre]; antre.clear(); for (const e of a) if (e.isConnected && jumlah < MAKS) pindai(e); }, 700);
  }).observe(akar, { childList: true, subtree: true });
  await pindai(akar);
}
