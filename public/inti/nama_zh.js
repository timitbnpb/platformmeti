/* Mode Mandarin: nama dan judul yang datang dari berkas data (provinsi, lembaga, sumber, acara, berita, regulasi) hanya punya teks Indonesia atau Inggris.
   Peta /data/nama_zh.json menggantinya di layar. Node yang isinya persis sama dengan kunci diganti utuh; nama juga diganti di dalam kalimat yang sudah berhuruf Han atau yang sisanya hanya angka dan satuan.
   Teks asli disimpan supaya kembali seperti semula saat bahasa diganti, dan judul asli tampil di tooltip. Berkas peta hanya diunduh di mode Mandarin. */
const HAN = /[\u4e00-\u9fff]/, LATIN = /[A-Za-z]{2}/, LEWAT = "script,style,textarea,input,code,pre,[contenteditable],[translate=no]";
const asli = new WeakMap(), diubah = new Set();
const lolos = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Penerjemah satu teks. nama: diganti juga di dalam kalimat Han; judul: hanya bila persis sama. */
export function buatPenerjemah({ nama = {}, judul = {} }) {
  const pola = Object.keys(nama).sort((a, b) => b.length - a.length).map(lolos).join("|");
  const re = pola && new RegExp("(?<![\\p{L}\\d])(?:" + pola + ")(?![\\p{L}\\d])", "gu");
  return (s) => {
    const k = s.trim().replace(/\s+/g, " ");
    if (!LATIN.test(k)) return s;
    const utuh = Object.hasOwn(nama, k) ? nama[k] : Object.hasOwn(judul, k) ? judul[k] : null;
    if (utuh !== null) return s.replace(s.trim(), () => utuh);
    if (!re) return s;
    const z = s.replace(re, (m) => nama[m]);
    return HAN.test(k) || !/[A-Za-z][a-z]{2}/.test(z) ? z : s;   // "Jawa Barat: 499 MW" ikut diganti; kalimat Indonesia utuh tidak dipotong-potong
  };
}

function ganti(akar, terjemah) {
  if (akar.nodeType === 3) return satu(akar, terjemah);
  if (akar.nodeType !== 1 || akar.closest(LEWAT)) return;
  const w = document.createTreeWalker(akar, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) satu(n, terjemah);
}
function satu(n, terjemah) {
  const s = n.data, p = n.parentElement;
  if (!p || p.closest(LEWAT)) return;
  const z = terjemah(s);
  if (z === s) return;
  asli.set(n, [s, z]); diubah.add(new WeakRef(n)); n.data = z;
  if (!p.title && !HAN.test(s) && s.trim().length > 24) p.title = s.trim();
}

let pengamat = null, peta = null;
export async function namaZh(nyala) {
  if (!nyala) {
    pengamat?.disconnect(); pengamat = null;
    for (const r of diubah) { const n = r.deref(), a = n && asli.get(n); if (a && n.data === a[1]) { n.data = a[0]; if (n.parentElement?.title === a[0].trim()) n.parentElement.removeAttribute("title"); } }
    diubah.clear();
    return;
  }
  if (pengamat) return;
  pengamat = new MutationObserver((ms) => { if (peta) for (const m of ms) for (const n of m.addedNodes) ganti(n, peta); });
  try { peta ??= buatPenerjemah(await fetch("/data/nama_zh.json", { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : Promise.reject(r.status)))); } catch { pengamat = null; return; }
  if (!pengamat) return;   // bahasa sudah diganti lagi selama mengunduh
  pengamat.observe(document.body, { childList: true, subtree: true });
  ganti(document.body, peta);
}
