/* Delapan jenis panel surya. Lapisannya bisa diurai; tebal lapisan dibesarkan ratusan kali supaya terlihat. */
import { bengkel } from "/alat-3d/jenis/rakit.js";

const L = 2, T = 3.2; // ukuran panel (m, dibesarkan)
/* kisi sel: n kolom x m baris; potong = sudut terpotong (sel mono) */
function sel(THREE, n, m, { potong = 0, celah = 0.03, tebal = 0.03, l = L, t = T } = {}) {
  const a = l / n - celah, c = t / m - celah, hasil = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const s = new THREE.Shape(), p = potong * Math.min(a, c);
    s.moveTo(-a / 2 + p, -c / 2); s.lineTo(a / 2 - p, -c / 2); s.lineTo(a / 2, -c / 2 + p); s.lineTo(a / 2, c / 2 - p); s.lineTo(a / 2 - p, c / 2); s.lineTo(-a / 2 + p, c / 2); s.lineTo(-a / 2, c / 2 - p); s.lineTo(-a / 2, -c / 2 + p);
    hasil.push(new THREE.ExtrudeGeometry(s, { depth: tebal, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(-l / 2 + (i + 0.5) * (l / n), 0, -t / 2 + (j + 0.5) * (t / m)));
  }
  return hasil;
}
const kawat = (b, n, m, y, l = L, t = T) => Array.from({ length: n * 3 }, (_, i) => b.kotak(0.012, 0.008, t - 0.06, -l / 2 + ((i + 0.5) * l) / (n * 3), y, 0));
const bingkai = (b, y, l = L + 0.1, t = T + 0.1, h = 0.2) => [b.kotak(l, h, 0.05, 0, y, -t / 2), b.kotak(l, h, 0.05, 0, y, t / 2), b.kotak(0.05, h, t, -l / 2, y, 0), b.kotak(0.05, h, t, l / 2, y, 0)];
/* sinar dari atas ke permukaan y */
const sinar = (k, y, xs, { dari = 2.6, z = 0.4, jenis = "cahaya", kunci = "sinar" } = {}) => { for (const x of xs) k.alir(kunci, [[x + 0.9, y + dari, z - 0.8], [x, y, z]], jenis, { pipa: 0, butir: 0.05, laju: 2.2, jarak: 0.32, lurus: true }); };
const PANDANG = { miring: [0.55, 0.85, 1], rapat: 0.86 };

function silikon(THREE, b, { mono }) {
  const k = bengkel(THREE, b), y = 0.7;
  if (mono) k.tambah("sel", sel(THREE, 6, 12, { potong: 0.1 }).map((g) => g.translate(0, y, 0)), k.cat(0x0f1626, 0.25, 0.4));
  else { const s = sel(THREE, 6, 10, { celah: 0.025 }), biru = [0x234f9c, 0x2b5fb4, 0x1c4286]; biru.forEach((h, i) => k.tambah("sel", s.filter((_, j) => (j * 7 + (j % 6)) % 3 === i).map((g) => g.translate(0, y, 0)), k.cat(h, 0.3, 0.45))); }
  k.tambah("jalur_perak", kawat(b, 6, 12, y + 0.036), b.perak);
  k.tambah("kaca", [b.kotak(L, 0.05, T, 0, y + 0.13, 0)], b.kaca); k.tambah("perekat", [b.kotak(L, 0.025, T, 0, y + 0.075, 0), b.kotak(L, 0.025, T, 0, y - 0.03, 0)], b.perekat);
  k.tambah("lapisan_belakang", [b.kotak(L, 0.03, T, 0, y - 0.07, 0)], b.plastikPutih); k.tambah("bingkai", bingkai(b, y), b.aluminium);
  k.tambah("kotak_sambung", [b.kotak(0.5, 0.1, 0.28, 0, y - 0.15, -1.1)], b.karet); k.tambah("kotak_sambung", [b.pipa([[-0.2, y - 0.15, -1.1], [-0.5, y - 0.4, -1.3], [-0.6, 0.05, -1.6]], 0.025), b.pipa([[0.2, y - 0.15, -1.1], [0.5, y - 0.4, -1.3], [0.6, 0.05, -1.6]], 0.025)], b.karet);
  sinar(k, y + 0.16, [-0.7, 0, 0.7]);
  return k.selesai({ ...PANDANG, urai: { kaca: [0, 1.5, 0], perekat: [0, 1.05, 0], jalur_perak: [0, 0.75, 0], sel: [0, 0.6, 0], lapisan_belakang: [0, 0.15, 0], bingkai: [0, 0, 0], kotak_sambung: [0, -0.1, 0], sinar: [0, 1.5, 0] } });
}
function filmTipis(THREE, b) {
  const k = bengkel(THREE, b), y = 0.2;
  k.tambah("kaca", [b.kotak(L, 0.07, T, 0, y + 0.16, 0)], b.kaca); k.tambah("lapisan_konduktor", [b.kotak(L, 0.02, T, 0, y + 0.1, 0)], k.tembus(0x9fd8e6, 0.16));
  k.tambah("lapisan_penyerap", Array.from({ length: 22 }, (_, i) => b.kotak(L / 22 - 0.012, 0.035, T, -L / 2 + ((i + 0.5) * L) / 22, y + 0.06, 0)), k.cat(0x1b1418, 0.3, 0.2));
  k.tambah("kontak_belakang", Array.from({ length: 22 }, (_, i) => b.kotak(L / 22 - 0.012, 0.018, T, -L / 2 + ((i + 0.5) * L) / 22, y + 0.02, 0)), b.tembaga); k.tambah("kaca_belakang", [b.kotak(L, 0.07, T, 0, y - 0.05, 0)], k.tembus(0x9db6bd, 0.55));
  k.tambah("kotak_sambung", [b.kotak(0.3, 0.09, 0.22, 0, y - 0.13, -1.2)], b.karet); sinar(k, y + 0.2, [-0.7, 0, 0.7]);
  return k.selesai({ ...PANDANG, urai: { kaca: [0, 1.5, 0], lapisan_konduktor: [0, 1.1, 0], lapisan_penyerap: [0, 0.75, 0], kontak_belakang: [0, 0.4, 0], kaca_belakang: [0, 0, 0], sinar: [0, 1.5, 0] } });
}
function duaSisi(THREE, b) {
  const k = bengkel(THREE, b), y = 1.7, miring = (g) => g.rotateX(0.3).translate(0, y, 0);
  k.tambah("sel", sel(THREE, 6, 12, { potong: 0.1 }).map(miring), k.cat(0x101a30, 0.25, 0.4)); k.tambah("kaca", [miring(b.kotak(L, 0.05, T, 0, 0.09, 0))], b.kaca); k.tambah("kaca_belakang", [miring(b.kotak(L, 0.05, T, 0, -0.05, 0))], b.kaca);
  k.tambah("rangka", bingkai(b, 0, L + 0.08, T + 0.08, 0.1).map(miring), b.aluminium); k.tambah("rangka", [-0.8, 0.8].flatMap((x) => [b.tabung(0.05, 1.25, x, 0.62, 1), b.tabung(0.05, 2.1, x, 1.05, -1)]), b.baja);
  k.tambah("permukaan_terang", [b.kotak(5, 0.08, 5, 0, 0.04, 0)], k.cat(0xeae7dc, 0.9, 0)); sinar(k, y + 0.1, [-0.6, 0.3]);
  for (const x of [-1.7, 1.7]) k.alir("pantulan", [[x * 1.2, 3.4, 1.4], [x * 0.85, 0.1, 0.7], [x * 0.35, y - 0.12, 0.1]], "cahaya", { pipa: 0, butir: 0.045, laju: 2, jarak: 0.28, lurus: true });
  return k.selesai({ miring: [0.7, 0.35, 1], rapat: 0.86, urai: { kaca: [0, 0.9, 0], sel: [0, 0.45, 0], kaca_belakang: [0, 0, 0], sinar: [0, 0.9, 0] } });
}
function tandem(THREE, b) {
  const k = bengkel(THREE, b), l = 2.4, lapis = [["kontak_belakang", 0.1, 0.2, b.perak], ["sel_silikon", 0.45, 0.5, k.cat(0x1b2f5c, 0.35, 0.3)], ["lapisan_penghubung", 0.75, 0.07, k.cat(0x6fb6a8, 0.4, 0.2)], ["sel_perovskit", 0.92, 0.24, k.cat(0x6b2f1d, 0.4, 0.1)], ["lapisan_konduktor", 1.09, 0.06, k.tembus(0xa9dbe8, 0.5)]];
  for (const [n, y, t, m] of lapis) k.tambah(n, [b.kotak(l, t, l, 0, y, 0)], m);
  k.tambah("jalur_perak", [-0.8, -0.27, 0.27, 0.8].map((x) => b.kotak(0.05, 0.04, l, x, 1.15, 0)).concat([b.kotak(l, 0.045, 0.1, 0, 1.15, 0)]), b.perak); k.tambah("kaca", [b.kotak(l, 0.1, l, 0, 1.26, 0)], b.kaca);
  const z = l / 2 + 0.05; // sinar digambar di muka depan supaya kedalaman serapannya kelihatan
  for (const x of [-0.7, 0.1]) k.alir("sinar_biru", [[x + 0.5, 3, z], [x + 0.06, 1.25, z], [x, 0.9, z]], "biru", { pipa: 0, butir: 0.055, laju: 1.6, jarak: 0.24, lurus: true });
  for (const x of [-0.3, 0.6]) k.alir("sinar_merah", [[x + 0.5, 3, z], [x + 0.14, 1.25, z], [x, 0.4, z]], "panas", { pipa: 0, butir: 0.055, laju: 1.6, jarak: 0.24, lurus: true });
  return k.selesai({ miring: [0.55, 0.5, 1], rapat: 0.86, urai: { sel_silikon: [0, 0.4, 0], lapisan_penghubung: [0, 0.8, 0], sel_perovskit: [0, 1.2, 0], lapisan_konduktor: [0, 1.6, 0], jalur_perak: [0, 1.9, 0], kaca: [0, 2.2, 0] } });
}
function genteng(THREE, b) {
  const k = bengkel(THREE, b), m = 0.55, taruh = (g) => g.rotateX(m).translate(0, 1.5, 0), baris = 6, kolom = 6, w = 0.62, h = 0.6;
  const petak = (i, j) => [-(kolom * w) / 2 + (i + 0.5 + (j % 2) * 0.25) * w, -(baris * h) / 2 + (j + 0.5) * h], surya = [], biasa = [];
  for (let j = 0; j < baris; j++) for (let i = 0; i < kolom; i++) { const [x, z] = petak(i, j); (i > 0 && i < 5 && j < 5 ? surya : biasa).push(taruh(b.kotak(w - 0.03, 0.05, h + 0.12, 0, 0, 0).rotateX(0.07).translate(x, 0.16, z))); }
  k.tambah("genteng_surya", surya, k.cat(0x16233f, 0.22, 0.35)); k.tambah("genteng_biasa", biasa, k.cat(0x8a4a36, 0.8, 0)); k.tambah("reng", Array.from({ length: 7 }, (_, j) => taruh(b.kotak(kolom * w + 0.2, 0.07, 0.07, 0, 0.07, -(baris * h) / 2 + j * h))), k.cat(0xb98b5a, 0.85, 0));
  k.tambah("kasau", Array.from({ length: 5 }, (_, i) => taruh(b.kotak(0.09, 0.16, baris * h + 0.4, -1.7 + i * 0.85, -0.05, 0))), k.cat(0x9a7046, 0.85, 0)); k.tambah("dinding", [b.kotak(kolom * w - 0.2, 2.25, 0.15, 0, 1.12, -1.5), b.kotak(kolom * w - 0.2, 0.55, 0.15, 0, 0.27, 1.45)], b.plastikPutih);
  k.alir("kabel", [[1.2, 1.9, -0.5], [1.75, 1.7, -1], [1.85, 1.2, -1.4], [1.85, 0.4, -1.4]], "listrik", { pipa: 0.035 }); k.tambah("kabel", [b.kotak(0.3, 0.45, 0.4, 1.9, 0.6, -1.25)], b.bajaCat); sinar(k, 1.75, [-0.9, 0, 0.9]);
  return k.selesai({ miring: [0.55, 0.6, 1], rapat: 0.86, urai: { genteng_surya: [0, 1.1, 0.4], genteng_biasa: [0, 0.7, 0.25], reng: [0, 0.3, 0.1], sinar: [0, 1.1, 0.4] } });
}
function lentur(THREE, b) {
  const k = bengkel(THREE, b), R = 2.1, a = 1.5, lembar = (r, tebal, n = 1, celah = 0) => Array.from({ length: n }, (_, i) => { const w = a / n; return [r, r + tebal].map((q) => new THREE.CylinderGeometry(q, q, 2.8, Math.ceil(40 / n) + 1, 1, true, Math.PI / 2 - a / 2 + i * w + celah, w - celah * 2).rotateX(Math.PI / 2).rotateZ(Math.PI / 2 - 0)); }).flat();
  // setelah dua putaran di atas, punggung lengkung menghadap ke atas; permukaan bawah di y = 0
  const naik = (g) => g.map((x) => x.translate(0, -1.25, 0));
  k.tambah("lapisan_dasar", naik(lembar(R, 0.03)), k.cat(0x59636b, 0.5, 0.5, { side: THREE.DoubleSide })); k.tambah("lapisan_penyerap", naik(lembar(R + 0.06, 0.03, 16, 0.006)), k.cat(0x1d2030, 0.3, 0.3, { side: THREE.DoubleSide })); k.tambah("lapisan_pelindung", naik(lembar(R + 0.13, 0.01)), k.tembus(0xcfe6ee, 0.28));
  const siku = [-1, 1].map((s) => b.kotak(0.12, 0.35, 2.9, s * 1.42, 0.17, 0)); k.tambah("permukaan_lengkung", siku, b.beton); k.tambah("permukaan_lengkung", naik(lembar(R - 0.09, 0.05)), b.betonBelah); sinar(k, 0.98, [-0.5, 0.1, 0.6]);
  return k.selesai({ miring: [0.6, 0.55, 1], rapat: 0.86, urai: { lapisan_dasar: [0, 0.3, 0], lapisan_penyerap: [0, 0.75, 0], lapisan_pelindung: [0, 1.2, 0], sinar: [0, 1.2, 0] } });
}
function konsentrator(THREE, b) {
  const k = bengkel(THREE, b), y = 2.6, m = 0.6, taruh = (g) => g.rotateX(m).translate(0, y, 0), n = 5, p = 4, s = 0.62, titik = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < p; j++) titik.push([(i - 2) * s, (j - 1.5) * s]);
  k.tambah("lensa", titik.map(([x, z]) => taruh(b.kotak(s - 0.05, 0.03, s - 0.05, x, 0.62, z))), k.tembus(0xbfe4f2, 0.45)); k.tambah("lensa", titik.flatMap(([x, z]) => [0.1, 0.18, 0.26].map((r) => taruh(new THREE.TorusGeometry(r, 0.008, 4, 24).rotateX(Math.PI / 2).translate(x, 0.64, z)))), b.perak);
  k.tambah("sinar_terpusat", titik.map(([x, z]) => taruh(new THREE.CylinderGeometry(0.26, 0.03, 0.52, 16, 1, true).translate(x, 0.35, z))), k.tembus(0xffd84a, 0.3)); k.tambah("sel", titik.map(([x, z]) => taruh(b.kotak(0.07, 0.03, 0.07, x, 0.08, z))), b.karet);
  k.tambah("pelat_pendingin", [taruh(b.kotak(n * s, 0.04, p * s, 0, 0.04, 0)), ...Array.from({ length: 15 }, (_, i) => taruh(b.kotak(0.02, 0.16, p * s, -1.45 + i * 0.207, -0.06, 0)))], b.aluminium); k.tambah("kotak", bingkai(b, 0.33, n * s + 0.04, p * s + 0.04, 0.62).map(taruh), k.kulit);
  k.tambah("pelacak", [k.silinder(0.16, 0.2, y - 0.25, 0, (y - 0.25) / 2, 0), k.silinder(0.26, 0.26, 0.25, 0, y - 0.3, 0), taruh(b.kotak(2.4, 0.1, 0.14, 0, -0.2, 0)), k.silinder(0.7, 0.75, 0.15, 0, 0.07, 0)], b.baja);
  for (const x of [-0.62, 0.62]) k.alir("sinar", [[x, y + 2.7, 1.9], [x, y + 0.55, 0.4]], "cahaya", { pipa: 0, butir: 0.05, laju: 2.2, jarak: 0.3, lurus: true });
  return k.selesai({ miring: [0.8, 0.35, 1], rapat: 0.86, urai: { lensa: [0, 0.95, 0.65], sinar_terpusat: [0, 0.6, 0.4], kotak: [0, 0.6, 0.4], sel: [0, 0.2, 0.14] } });
}
export const JENIS = { "surya-mono": (T3, b) => silikon(T3, b, { mono: true }), "surya-poli": (T3, b) => silikon(T3, b, { mono: false }), "surya-film-tipis": filmTipis, "surya-dua-sisi": duaSisi, "surya-tandem": tandem, "genteng-surya": genteng, "surya-lentur": lentur, "surya-konsentrator": konsentrator };
