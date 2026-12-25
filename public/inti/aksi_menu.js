/* Isi menu aksi kartu (dimuat malas oleh aksi_ex.js): unduh data, gambar, kutip, bagikan, cetak, dan alat tabel
   (pilih kolom, tampilan tersimpan, tautan berisi saringan). Satu menu per kartu; semua .jm-tabel ikut tanpa kode per halaman. */
import { t, tanggal, angka, bahasa } from "/i18n.js";
import { esc, ikon } from "/inti/umum.js";
import { sitasiTeks } from "/inti/bagi.js";
import { angkaMentah, keCsv, kodeTampilan, bacaTampilan, sitasiApa, sitasiBibtex } from "/inti/tabel_data.js";
import { kabar, unduhBlob, renderPng, unduhPng, idSeksi, judul, sumberTeks, perData, jenisSematan, cetak, kartuDari, TV, diurut } from "/inti/aksi_ex.js";

const tidur = (ms) => new Promise((ok) => setTimeout(ok, ms));
const tabelDi = (ex) => [...ex.querySelectorAll("table.jm-tabel")];
const kepalaTb = (tb) => [...(tb.tHead?.rows[tb.tHead.rows.length - 1]?.cells ?? [])];
const bersih = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
const hariIni = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10); // WIB

/* Unduhan milik halaman sendiri: jangan tawarkan yang kedua. */
export const unduhSendiri = (ex) => !!(ex.querySelector('[data-aksi="csv"],[data-m="csv"],[data-dpx],[data-unduh],a[download][href*=".csv"],a[href*="format=csv"],[id$="Csv"]')
  || (/^\/(admin|portal)/.test(location.pathname) && document.querySelector('[data-m="csv"],a[href*="format=csv"],a[href$=".csv"]')));

/* ---------- data ---------- */
function barisDom(tb, bhs) {
  const tersembunyi = [...tb.querySelectorAll("tr[hidden]")]; // paginasi lokal: semua baris ikut
  const lokal = !!tb.closest(".jm-ex,.jm-kartu")?.querySelector(".jm-pag-lokal");
  if (lokal) tersembunyi.forEach((r) => { r.hidden = false; });
  const hias = [...tb.querySelectorAll("td [aria-hidden=true]")].filter((x) => x.textContent.trim()); // monogram pengganti logo bukan bagian nama
  for (const x of hias) x.style.display = "none";
  const nilai = (c) => angkaMentah(c.dataset.nilai ?? (c.innerText.trim() || c.querySelector("[aria-label]")?.getAttribute("aria-label") || ""), bhs);
  const out = [...tb.rows].filter((r) => r.parentElement !== tb.tHead && r.offsetParent !== null)
    .map((r) => [...r.cells].filter((c) => !c.classList.contains("jm-kol-x")).map(nilai));
  if (lokal) tersembunyi.forEach((r) => { r.hidden = true; });
  for (const x of hias) x.style.display = "";
  return out;
}
const kepalaData = (tb) => kepalaTb(tb).filter((c) => !c.classList.contains("jm-kol-x")).map((c) => bersih(c.textContent) || bersih(c.querySelector("[aria-label]")?.getAttribute("aria-label")));

/* Paginasi server/klien tanpa jm:csv: buka halaman satu per satu lewat tombol yang ada, kumpulkan baris, lalu kembali.
   ponytail: batas 500 halaman; halaman yang punya data penuh sebaiknya mengisi jm:csv (jauh lebih cepat). */
async function semuaHalaman(ex, i, bhs) {
  const tb = () => tabelDi(ex)[i];
  const nav = () => { const x = tb(); return x && [...ex.querySelectorAll(".jm-pag")].find((n) => !n.closest(".jm-pag-lokal") && x.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING); };
  const kini = () => Number(nav()?.querySelector("[aria-current]")?.dataset.hal || 1);
  const ke = async (tombol) => {
    const lama = tb()?.tBodies[0]?.textContent;
    tombol.click();
    for (let n = 0; n < 80 && tb()?.tBodies[0]?.textContent === lama; n++) await tidur(50);
    await tidur(30);
  };
  if (!nav()?.querySelector("[aria-current]")) return barisDom(tb(), bhs);
  const awal = kini();
  const keSatu = async () => { const b = nav()?.querySelector('[data-hal="1"]:not([aria-current]):not(:disabled)'); if (b) await ke(b); };
  await keSatu();
  const out = barisDom(tb(), bhs);
  for (let n = 1; n < 500; n++) {
    const b = [...(nav()?.querySelectorAll(".jm-pag-arah") ?? [])].at(-1);
    if (!b || b.disabled) break;
    await ke(b);
    out.push(...barisDom(tb(), bhs));
  }
  if (awal === 1) await keSatu();
  else { // lompat lewat nomor yang tampak sampai kembali ke halaman semula
    for (let n = 0; n < 500 && kini() !== awal; n++) {
      const no = [...nav().querySelectorAll(".jm-pag-b:not(.jm-pag-arah)")].find((b) => Number(b.dataset.hal) === awal) ?? [...nav().querySelectorAll(".jm-pag-arah")][0];
      if (!no || no.disabled) break;
      await ke(no);
    }
  }
  return out;
}

async function dataKartu(ex) {
  const d = {};
  ex.dispatchEvent(new CustomEvent("jm:csv", { detail: d })); // seksi boleh memberi data penuh: d.baris = [[sel, ...], ...]
  if (d.baris) return d.baris;
  const bhs = bahasa(), out = [];
  for (let i = 0; i < tabelDi(ex).length; i++) {
    if (!tabelDi(ex)[i].offsetParent) continue;
    const isi = await semuaHalaman(ex, i, bhs);
    if (out.length) out.push([]);
    out.push(kepalaData(tabelDi(ex)[i]), ...isi);
  }
  if (!out.length) throw new Error("csv");
  return out;
}

const sumberData = (ex) => sumberTeks(ex) || bersih(ex.querySelector(".jm-ex-ft, .jm-sumber-kaki, .jm-kaki-sumber")?.textContent) || "";
const perTeks = (ex) => perData(ex) || sumberData(ex).match(/\b\d{1,2} [A-Z][a-z]{2,8} 20\d\d\b/)?.[0] || "";
const keterangan = (ex) => [
  [t("aksi.kutip.sumber"), sumberData(ex).replace(/^(sumber|source|来源)\s*[::]\s*/i, "") || t("tbl.belum")],
  [t("aksi.kutip.per"), perTeks(ex) || t("tbl.belum")],
  [t("tbl.diunduh"), tanggal(hariIni())],
  [t("tbl.tautan"), tautanKartu(ex)],
];

export async function unduhData(ex, jenis) {
  const baris = await dataKartu(ex), nama = `meti${location.pathname.replace(/\W+/g, "-").replace(/-$/, "")}-${idSeksi(ex)}`;
  if (jenis === "csv") return unduhBlob(new Blob([keCsv([...baris, [], ...keterangan(ex)], bahasa())], { type: "text/csv;charset=utf-8" }), nama + ".csv");
  const { buatXlsx } = await import("/inti/xlsx.js");
  const [kol, ...isi] = baris;
  const lebar = kol.map((k, i) => Math.min(60, Math.max(10, ...[k, ...isi.slice(0, 200).map((r) => r[i])].map((v) => String(v ?? "").length + 2))));
  const sumber = { nama: t("aksi.kutip.sumber"), judul: [judul(ex)], kol: ["", ""], lebar: [22, 90], baris: keterangan(ex) };
  const data = { nama: (judul(ex).slice(0, 31) || "Data"), judul: [judul(ex)], kol, lebar, baris: isi, lokal: bahasa() };
  if (data.nama.toLowerCase() === sumber.nama.toLowerCase()) data.nama = "Data"; // nama lembar harus berbeda
  unduhBlob(new Blob([buatXlsx({ lembar: [data, sumber] })], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), nama + ".xlsx");
}

/* ---------- gambar ---------- */
const grafikDi = (ex) => [...ex.querySelectorAll(".jm-ex-bd svg:not(.jm-ik):not(.jm-ikt)")]
  .map((s) => [s, s.getBoundingClientRect()]).filter(([, r]) => r.width * r.height > 10000).sort((a, b) => b[1].width * b[1].height - a[1].width * a[1].height)[0];
async function unduhSvg(ex) {
  const g = grafikDi(ex);
  let teks;
  if (g) { // grafik vektor asli, gaya terhitung disematkan supaya sama di luar situs
    const [asli, r] = g, klon = asli.cloneNode(true), a = [asli, ...asli.querySelectorAll("*")];
    [klon, ...klon.querySelectorAll("*")].forEach((el, i) => {
      const cs = getComputedStyle(a[i]);
      for (const p of ["fill", "stroke", "stroke-width", "opacity", "font-family", "font-size", "font-weight", "text-anchor", "dominant-baseline", "display"]) el.style.setProperty(p, cs.getPropertyValue(p));
    });
    klon.setAttribute("xmlns", "http://www.w3.org/2000/svg"); klon.setAttribute("width", r.width); klon.setAttribute("height", r.height);
    teks = new XMLSerializer().serializeToString(klon);
  } else teks = (await renderPng(ex)).svg; // grafik HTML/tabel: seksi utuh dalam foreignObject
  unduhBlob(new Blob([teks], { type: "image/svg+xml;charset=utf-8" }), `meti-${idSeksi(ex)}.svg`);
}

const angkaKartu = (ex) => bersih(ex.querySelector(".jm-ex-j .jm-hl, .an-angka b, .jm-kh-angka b, .jm-ex-bd [data-angka]")?.textContent)
  || bersih(ex.querySelector(".jm-ex-j")?.textContent).match(/\d[\d.,]*%?/)?.[0] || "";
async function kartuAngka(ex) {
  const c = document.createElement("canvas"), W = 1200, H = 630;
  c.width = W; c.height = H;
  const g = c.getContext("2d"), cs = getComputedStyle(document.documentElement), w = (v) => cs.getPropertyValue(v).trim(), huruf = w("--font");
  await document.fonts?.ready;
  g.fillStyle = w("--brand"); g.fillRect(0, 0, W, H);
  g.fillStyle = w("--meti-lime"); g.fillRect(0, H - 14, W, 14);
  g.fillStyle = w("--on-brand"); g.textBaseline = "top";
  const tulis = (teks, y, px, tebal, maks = 2) => {
    g.font = `${tebal} ${px}px ${huruf}`;
    const kata = String(teks).split(" "), baris = [""];
    for (const k of kata) { const coba = (baris.at(-1) + " " + k).trim(); if (g.measureText(coba).width > W - 144 && baris.at(-1)) baris.push(k); else baris[baris.length - 1] = coba; }
    if (baris.length > maks) { baris.length = maks; baris[maks - 1] += "..."; }
    baris.forEach((b, i) => g.fillText(b, 72, y + i * px * 1.3, W - 144));
    return y + baris.length * px * 1.3;
  };
  let y = tulis(bersih(ex.querySelector(".jm-ex-ey")?.textContent) || t("jm.merek"), 60, 26, 600, 1) + 16;
  const n = angkaKartu(ex);
  if (n) y = tulis(n, y, 130, 800, 1) + 8;
  tulis(judul(ex), y, n ? 38 : 54, 700, n ? 3 : 5);
  tulis(`${t("aksi.kutip.sumber")}: ${sumberData(ex).replace(/^(sumber|source|来源)\s*[::]\s*/i, "") || t("tbl.belum")}`, H - 150, 20, 400, 2);
  tulis(`${t("aksi.kutip.per")}: ${perTeks(ex) || t("tbl.belum")}. ${location.host}${location.pathname}`, H - 74, 20, 600, 1);
  const blob = await new Promise((ok) => c.toBlob(ok, "image/png"));
  const berkas = new File([blob], `meti-${idSeksi(ex)}-angka.png`, { type: "image/png" });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [berkas] })) { try { await navigator.share({ files: [berkas], title: judul(ex) }); return; } catch (e) { if (e.name === "AbortError") return; } }
  unduhBlob(blob, berkas.name);
}

/* ---------- tampilan: saringan, urutan, kolom ---------- */
const kontrol = () => [...document.querySelectorAll('main select[id], main input[type="search"][id], .jm-saring select[id], .jm-saring input[id]')].filter((e) => !e.closest(".jm-menu,dialog"));
const simpanan = (k) => { try { return JSON.parse(localStorage.getItem(k)) ?? {}; } catch { return {}; } };
const tulisSimpanan = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { kabar(t("aksi.gagal")); } };
const kunciTb = (ex, i) => `${location.pathname}|${idSeksi(ex)}|${i}`;
const semuaTb = () => [...document.querySelectorAll("table.jm-tabel")];

export function terapKolom() {
  const k = simpanan("jm-kol");
  for (const tb of semuaTb()) {
    const ex = kartuDari(tb);
    if (!ex) continue;
    const sembunyi = new Set(k[kunciTb(ex, tabelDi(ex).indexOf(tb))] ?? []), n = kepalaTb(tb).length;
    for (const r of tb.rows) if (r.cells.length === n) [...r.cells].forEach((c, i) => c.classList.toggle("jm-kol-x", sembunyi.has(i)));
  }
}
const urutan = () => semuaTb().flatMap((tb, i) => { const c = kepalaTb(tb).findIndex((th) => /ascending|descending/.test(th.getAttribute("aria-sort"))); return c < 0 || !diurut.has(i) ? [] : [[i, c, kepalaTb(tb)[c].getAttribute("aria-sort")]]; });
function tampilanKini() {
  const q = {}, k = {}, kol = simpanan("jm-kol");
  for (const e of kontrol()) if (e.value) q[e.id] = e.value;
  for (const [n, v] of Object.entries(kol)) if (n.startsWith(location.pathname + "|") && v.length) k[n] = v;
  return { q, u: urutan(), k };
}
export async function terapkan(tp, { kosongkan = true } = {}) {
  const kol = simpanan("jm-kol");
  if (kosongkan) for (const n of Object.keys(kol)) if (n.startsWith(location.pathname + "|")) delete kol[n];
  tulisSimpanan("jm-kol", { ...kol, ...Object.fromEntries(Object.entries(tp.k).filter(([n]) => n.startsWith(location.pathname + "|"))) });
  const isi = (e, v) => { if (e.value === v) return; e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); };
  if (kosongkan) for (const e of kontrol()) if (!(e.id in tp.q) && [...(e.options ?? [{ value: "" }])].some((o) => o.value === "")) isi(e, "");
  for (const [id, v] of Object.entries(tp.q)) { const e = document.getElementById(id); if (e && kontrol().includes(e)) isi(e, v); }
  for (const [i, c, arah] of tp.u) {
    for (let n = 0; n < 3; n++) {
      await tidur(250);
      const th = semuaTb()[i] && kepalaTb(semuaTb()[i])[c];
      if (!th || th.getAttribute("aria-sort") === arah) break;
      th.querySelector("button")?.click();
    }
  }
  await tidur(50);
  terapKolom();
}
/* ?tv= pada alamat: tunggu kontrolnya ada (halaman memuat data dulu), terapkan sekali */
let tertunda = bacaTampilan(TV);
export async function pulihkan() {
  terapKolom();
  if (!tertunda) return;
  const tp = tertunda;
  const siap = ([id, v]) => { const e = document.getElementById(id); return e && (!e.options || [...e.options].some((o) => o.value === v)); };
  if (!Object.entries(tp.q).every(siap) || ((tp.u.length || Object.keys(tp.k).length) && !semuaTb().length)) return;
  tertunda = null;
  await tidur(200);
  await terapkan(tp, { kosongkan: false });
}
function tautanKartu(ex) {
  if (ex.dataset.tautan) return location.origin + ex.dataset.tautan; // kartu yang punya alamat sendiri (analisis)
  const q = new URLSearchParams(location.search), tv = kodeTampilan(tampilanKini());
  if (tv) q.set("tv", tv); else q.delete("tv");
  return `${location.origin}${location.pathname}${q.size ? "?" + q : ""}#${idSeksi(ex)}`;
}

/* ---------- menu ---------- */
export function isiMenu(menu) {
  const ex = kartuDari(menu), o = new Set((menu.dataset.opsi || "").split(" "));
  const b = (a, ik, kunci) => `<button type="button" class="jm-menu-b" data-jm-aksi="${esc(a)}">${ikon(ik, 18)}<span>${esc(t(kunci))}</span></button>`;
  const grup = (kunci, isiHtml) => (isiHtml ? `<div class="jm-menu-g" role="group" aria-label="${esc(t(kunci))}"><p>${esc(t(kunci))}</p>` + isiHtml + "</div>" : "");
  const tbs = tabelDi(ex).filter((x) => x.offsetParent !== null), d = {};
  if (o.has("csv") && !tbs.length) ex.dispatchEvent(new CustomEvent("jm:csv", { detail: d }));
  const adaData = !unduhSendiri(ex) && (tbs.length || d.baris);
  const kolom = () => tbs.map((tb) => {
    const i = tabelDi(ex).indexOf(tb);
    return kepalaTb(tb).map((th, c) => { const nama = bersih(th.textContent) || bersih(th.querySelector("[aria-label]")?.getAttribute("aria-label")); return nama ? `<label class="jm-menu-cek"><input type="checkbox" data-jm-kol="${esc(i)}:${esc(c)}"${th.classList.contains("jm-kol-x") ? "" : " checked"}><span>${esc(nama)}</span></label>` : ""; }).join("");
  }).join("");
  const tersimpan = () => Object.keys(simpanan("jm-tampilan")[location.pathname] ?? {}).map((n) =>
    `<span class="jm-menu-tp"><button type="button" class="jm-menu-b" data-jm-tp="${esc(n)}">${ikon("daftar2", 18)}<span>${esc(n)}</span></button><button type="button" class="jm-menu-x" data-jm-tpx="${esc(n)}" aria-label="${esc(t("tbl.hapus", { nama: n }))}">${ikon("tutup", 16)}</button></span>`).join("");
  const alatTabel = tbs.length
    ? `<details><summary>${ikon("tabel", 18)}<span>${esc(t("tbl.kolom"))}</span></summary>${kolom()}</details><details${tersimpan() ? " open" : ""}><summary>${ikon("salin", 18)}<span>${esc(t("tbl.tampilan"))}</span></summary>${tersimpan()}<form class="jm-menu-form"><input name="n" required maxlength="60" aria-label="${esc(t("tbl.nama"))}" placeholder="${esc(t("tbl.nama"))}"><button type="submit" class="jm-menu-b">${esc(t("tbl.simpan"))}</button></form></details>` : "";
  menu.innerHTML = grup("aksi.g.data", adaData ? b("csv", "csv", "aksi.csv") + b("xlsx", "unduh", "aksi.xlsx") : "")
    + grup("aksi.g.tabel", alatTabel)
    + grup("aksi.g.gambar", o.has("png") ? b("png", "gambar", "aksi.png") + b("svg", "gambar", "aksi.svg") + (angkaKartu(ex) ? b("kartu", "gambar", "aksi.kartu") : "") : "")
    + grup("aksi.g.bagi", o.has("bagi") ? b("salin", "tautan", "aksi.salin") + (navigator.share ? b("natif", "bagikan", "aksi.natif") : "") + b("wa", "whatsapp", "aksi.wa") + b("li", "linkedin", "aksi.li") + (jenisSematan() ? b("sematan", "salin", "aksi.sematan") : "") : "")
    + grup("aksi.g.kutip", o.has("kutip") ? b("apa", "kutip", "aksi.apa") + b("bibtex", "kutip", "aksi.bibtex") + b("kutip", "kutip", "aksi.teks") : "")
    + grup("aksi.g.tampil", (o.has("sajian") ? b("sajian", "presentasi", "aksi.sajian") + b("ppt", "unduh", "aksi.ppt") : "") + (o.has("pdf") ? b("pdf", "pdf", "aksi.cetak") : ""));
}

export function ubahKolom(menu, cek) {
  const ex = kartuDari(menu), [i, c] = cek.dataset.jmKol.split(":").map(Number);
  const kol = simpanan("jm-kol"), n = kunciTb(ex, i), s = new Set(kol[n] ?? []);
  if (cek.checked) s.delete(c); else s.add(c);
  const semua = [...menu.querySelectorAll(`[data-jm-kol^="${i}:"]`)];
  if (!semua.some((x) => x.checked)) { cek.checked = true; return; } // minimal satu kolom
  kol[n] = [...s];
  tulisSimpanan("jm-kol", kol);
  terapKolom();
}
export function simpanTampilan(menu, nama) {
  const semua = simpanan("jm-tampilan");
  (semua[location.pathname] ??= {})[nama] = tampilanKini();
  tulisSimpanan("jm-tampilan", semua);
  kabar(t("tbl.tersimpan"));
  isiMenu(menu);
}
export async function pakaiTampilan(menu, nama, hapus) {
  const semua = simpanan("jm-tampilan"), tp = semua[location.pathname]?.[nama];
  if (hapus) { delete semua[location.pathname]?.[nama]; tulisSimpanan("jm-tampilan", semua); isiMenu(menu); return; }
  if (tp) { menu.hidePopover(); await terapkan(bacaTampilan(JSON.stringify(tp))); }
}

export async function jalankan(a, ex) {
  const url = tautanKartu(ex), j = judul(ex), buka = (u) => window.open(u, "_blank", "noopener,noreferrer");
  const salin = async (teks, kunci) => { await navigator.clipboard.writeText(teks); kabar(t(kunci)); };
  const kutip = () => ({ judul: j, merek: t("jm.merek"), tahun: perTeks(ex).match(/20\d\d/)?.[0] ?? "", url, diakses: hariIni(), sumber: sumberData(ex) });
  try {
    if (a === "pdf") return cetak(ex);
    if (a === "salin") return await salin(url, "aksi.disalin");
    if (a === "apa") return await salin(sitasiApa({ ...kutip(), diakses: tanggal(hariIni()) }, t("aksi.kutip.akses")), "aksi.kutip.ok");
    if (a === "bibtex") return await salin(sitasiBibtex(kutip()), "aksi.kutip.ok");
    if (a === "kutip") return await salin(sitasiTeks({ judul: j, sumber: sumberData(ex), per: perTeks(ex), merek: t("jm.merek"), url, diakses: tanggal(hariIni()) }, { sumber: t("aksi.kutip.sumber"), per: t("aksi.kutip.per"), diakses: t("aksi.kutip.akses") }), "aksi.kutip.ok");
    if (a === "wa") return void buka(`https://wa.me/?text=${encodeURIComponent(j + " " + url)}`);
    if (a === "li") return void buka(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`);
    if (a === "natif") return void (await navigator.share({ title: j, text: j, url }).catch(() => {}));
    if (a === "sajian" || a === "ppt" || a === "sematan") {
      const p = await import("/inti/aksi_presentasi.js");
      return void (a === "sajian" ? p.presentasi(p.semua().indexOf(ex)) : a === "ppt" ? await p.unduhPpt([ex]) : p.kodeSematan());
    }
    kabar(t("aksi.menyiapkan"));
    if (a === "png") await unduhPng(ex); else if (a === "svg") await unduhSvg(ex); else if (a === "kartu") await kartuAngka(ex); else await unduhData(ex, a);
    kabar(t("aksi.selesai"));
  } catch (e) { kabar(t(e.message === "csv" ? "aksi.csv.kosong" : "aksi.gagal")); }
}
