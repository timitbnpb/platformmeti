/* Unit biner (ORC) di atas rangka: air panas bumi memanaskan fluida organik yang memutar turbin, lalu didinginkan udara.
   Meter, Y ke atas, depan +Z. */
const P = Math.PI * 2;

export function buat(THREE, b) {
  const { akar, bagian, tambah, pusatkan } = b.rakit();
  const rebah = (r, t, x, y, z, n = 28) => b.tabung(r, t, 0, 0, 0, n).rotateZ(Math.PI / 2).translate(x, y, z);
  const bejana = (r, t, x, y, z) => [rebah(r, t, x, y, z), ...[-1, 1].map((s) => new THREE.SphereGeometry(r, 28, 12).scale(0.4, 1, 1).translate(x + (s * t) / 2, y, z)), ...[-t / 3, t / 3].map((d) => b.kotak(0.18, y - r - 0.15, r * 1.6, x + d, (y - r + 0.15) / 2, z))];

  tambah("rangka", [b.kotak(7.2, 0.2, 3.8, 0, 0.1, 0)], b.beton);
  tambah("evaporator", bejana(0.55, 2.4, -1.6, 1.15, 0.8), b.aluminium);
  tambah("pemanas_awal", bejana(0.4, 2.0, -1.6, 0.9, -0.55), b.baja);
  tambah("turbin", [rebah(0.52, 0.45, 0.85, 1.25, 0.6), rebah(0.34, 0.2, 0.55, 1.25, 0.6), b.kotak(0.5, 0.55, 0.8, 0.85, 0.48, 0.6)], b.bajaCat);
  tambah("generator", [rebah(0.46, 1.0, 2.1, 1.25, 0.6), ...[0, 1, 2, 3, 4, 5].map((i) => rebah(0.5, 0.05, 1.75 + i * 0.14, 1.25, 0.6)), rebah(0.1, 0.45, 1.35, 1.25, 0.6, 12), b.kotak(0.9, 0.55, 0.8, 2.1, 0.48, 0.6)], b.biru);
  // kondensor udara di atas belakang: pipa bersirip, kipas di atasnya
  const kaki = [];
  for (const x of [-2.4, 0, 2.4]) for (const z of [-1.75, -0.35]) kaki.push(b.kotak(0.1, 2.4, 0.1, x, 1.4, z));
  tambah("kondensor", [...kaki, ...[-1.75, -0.35].map((z) => b.kotak(5.0, 0.3, 0.06, 0, 2.75, z)), ...[-2.5, 2.5].map((x) => b.kotak(0.06, 0.3, 1.46, x, 2.75, -1.05))], b.besiInti);
  tambah("kondensor", Array.from({ length: 44 }, (_, i) => b.kotak(0.03, 0.14, 1.36, -2.4 + i * 0.112, 2.68, -1.05)), b.aluminium);
  tambah("kipas", [-1.6, 0, 1.6].flatMap((x) => [new THREE.TorusGeometry(0.62, 0.07, 8, 32).rotateX(Math.PI / 2).translate(x, 3.05, -1.05), b.tabung(0.1, 0.2, x, 3.02, -1.05, 12),
    ...Array.from({ length: 5 }, (_, i) => b.kotak(0.5, 0.015, 0.17, 0.3, 0, 0).rotateX(0.3).rotateY((i * P) / 5).translate(x, 3.04, -1.05))]), b.karet);
  tambah("tangki_fluida", bejana(0.3, 0.9, 1.6, 0.65, -0.9), b.bajaCatTua);
  tambah("pompa", [rebah(0.2, 0.5, 0.15, 0.45, -0.3), b.tabung(0.28, 0.2, -0.2, 0.45, -0.3, 20), b.kotak(0.8, 0.12, 0.4, 0, 0.26, -0.3)], b.merah);
  tambah("pipa_panas", [b.pipa([[-3.5, 0.5, 1.45], [-2.9, 1.0, 1.3], [-2.8, 1.5, 0.95], [-2.55, 1.35, 0.8]], 0.14, 24, 12), b.pipa([[-0.8, 0.8, 0.8], [-0.35, 0.6, 0.55], [-0.4, 0.55, -0.1], [-0.65, 0.8, -0.5]], 0.13, 24, 12), b.pipa([[-2.6, 0.85, -0.55], [-3.1, 0.6, -0.3], [-3.5, 0.45, 0.2]], 0.12, 20, 12)], b.merah);
  tambah("pipa_fluida", [b.pipa([[-1.2, 1.7, 0.8], [-0.7, 2.15, 0.75], [0.3, 1.9, 0.6], [0.55, 1.25, 0.6]], 0.11, 32, 12), b.pipa([[0.95, 1.75, 0.6], [1.0, 2.4, 0.1], [1.1, 2.75, -0.35]], 0.19, 20, 12),
    b.pipa([[2.45, 2.6, -1.05], [2.75, 1.8, -1.0], [2.3, 0.7, -0.9]], 0.08, 24, 8), b.pipa([[1.1, 0.55, -0.9], [0.6, 0.45, -0.4], [0.35, 0.45, -0.3]], 0.08, 16, 8), b.pipa([[-0.2, 0.7, -0.3], [-0.5, 1.2, -0.55], [-1.0, 1.3, -0.55]], 0.07, 16, 8), b.pipa([[-2.2, 1.3, -0.55], [-2.35, 1.75, 0], [-2.2, 1.6, 0.6]], 0.07, 16, 8)], b.kuning);
  tambah("lemari_kontrol", [b.kotak(0.8, 1.2, 0.45, 3.05, 0.8, -0.2)], b.plastikPutih);
  tambah("lemari_kontrol", [b.kotak(0.3, 0.2, 0.02, 3.05, 1.1, 0.04), b.kotak(0.012, 1.1, 0.012, 3.05, 0.8, 0.033)], b.karet);

  pusatkan();
  return { akar, bagian, urai: {
    rangka: [0, 0, 0], evaporator: [-0.6, 0.2, 1.6], pemanas_awal: [-1.6, 0.2, 0], turbin: [0, 0.4, 1.8], generator: [1.4, 0.4, 1.4], kondensor: [0, 1.4, -0.4],
    kipas: [0, 2.6, -0.4], tangki_fluida: [1.2, 0, -1.2], pompa: [0, 0, 2.6], pipa_panas: [-1.8, 0.8, 1.2], pipa_fluida: [0, 1.6, 1.4], lemari_kontrol: [1.6, 0, 0],
  } };
}
