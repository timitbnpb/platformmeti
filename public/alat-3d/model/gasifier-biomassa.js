/* Gasifier unggun tetap aliran searah (downdraft) dengan pembersih gas. Reaktor dibelah di depan: dari atas biomassa turun melewati
   zona kering, pirolisis, bakar di leher, lalu reduksi di atas kisi. Meter, Y ke atas, depan +Z. */
const P = Math.PI * 2, X = -1.9;

export function buat(THREE, b) {
  const { akar, bagian, tambah, pusatkan } = b.rakit();
  const bubut = (titik, mulai = 1.15) => new THREE.LatheGeometry(titik.map((p) => new THREE.Vector2(...p)), 40, mulai, P - 2 * mulai).translate(X, 0, 0);
  const sb = (r, t, x, y, z = 0, n = 24) => b.tabung(r, t, x, y, z, n);
  const butir = (n, y0, y1, r, s) => Array.from({ length: n }, (_, i) => new THREE.DodecahedronGeometry(s).translate(X + Math.sin(i * 2.4) * r * Math.sqrt((i * 0.7548) % 1), y0 + ((i * 0.5698) % 1) * (y1 - y0), Math.cos(i * 2.4) * r * Math.sqrt((i * 0.7548) % 1)));

  tambah("alas", [b.kotak(6.2, 0.16, 2.4, 0, 0.08, 0)], b.beton);
  tambah("reaktor", [bubut([[0.75, 0.6], [0.75, 2.9], [0.82, 2.9], [0.82, 0.6], [0.75, 0.6]]), ...[-0.5, 0.5].flatMap((dx) => [-0.5, 0.5].map((z) => b.kotak(0.1, 0.5, 0.1, X + dx, 0.4, z)))], b.bajaBelah);
  tambah("corong_umpan", [bubut([[0.75, 2.9], [0.92, 3.45], [0.92, 3.6], [0.86, 3.6], [0.86, 3.45], [0.7, 2.92]], 0.8), sb(0.5, 0.06, X, 3.62, -0.5)], b.bajaBelah);
  tambah("biomassa", butir(110, 1.95, 3.25, 0.68, 0.1), b.kertas);
  tambah("leher", [bubut([[0.74, 1.8], [0.32, 1.4], [0.55, 1.05], [0.6, 1.05], [0.38, 1.4], [0.74, 1.72]], 0.9)], b.betonBelah);
  tambah("zona_bakar", butir(40, 1.4, 1.75, 0.34, 0.09), b.bara);
  tambah("arang", butir(60, 0.82, 1.3, 0.45, 0.085), b.karet);
  tambah("nosel_udara", [new THREE.TorusGeometry(0.98, 0.07, 10, 48).rotateX(Math.PI / 2).translate(X, 1.62, 0), ...[1.7, 2.8, 3.5, 4.6].map((a) => b.tabung(0.05, 0.62, 0, 0, 0, 10).rotateZ(Math.PI / 2).translate(0.66, 1.62, 0).rotateY(a).translate(X, 0, 0))], b.biru);
  tambah("kisi", [...[-0.45, -0.3, -0.15, 0, 0.15, 0.3, 0.45].map((d) => b.kotak(0.06, 0.05, 1.0, X + d, 0.76, 0)), sb(0.03, 0.4, X - 0.95, 0.76)], b.besiInti);
  tambah("laci_abu", [b.kotak(0.7, 0.28, 0.9, X, 0.4, 0.25), b.kotak(0.2, 0.05, 0.06, X, 0.42, 0.73)], b.baja);
  // siklon, pendingin, saringan kain, peniup, suar
  tambah("pipa_gas", [b.pipa([[X + 0.6, 0.9, -0.5], [X + 1.0, 1.1, -0.5], [-0.55, 1.9, -0.3], [-0.45, 1.95, 0]], 0.11, 32, 12), b.pipa([[-0.4, 2.3, 0], [-0.4, 2.75, 0], [0.45, 2.75, 0], [0.45, 2.4, 0]], 0.1, 32, 12),
    b.pipa([[0.45, 0.7, 0], [0.45, 0.45, 0], [1.4, 0.45, 0], [1.4, 0.7, 0]], 0.1, 32, 12), b.pipa([[1.4, 2.3, 0], [1.4, 2.6, 0], [2.0, 2.3, 0], [2.1, 0.75, 0], [2.3, 0.65, 0]], 0.09, 32, 12)], b.kuning);
  tambah("siklon", [sb(0.32, 0.7, -0.4, 1.9), new THREE.CylinderGeometry(0.32, 0.07, 0.85, 24).translate(-0.4, 1.12, 0), sb(0.12, 0.2, -0.4, 2.3), sb(0.05, 0.55, -0.4, 0.43)], b.aluminium);
  tambah("pendingin_gas", [sb(0.3, 1.7, 0.45, 1.55), ...Array.from({ length: 10 }, (_, i) => sb(0.38, 0.04, 0.45, 0.85 + i * 0.155))], b.baja);
  tambah("saringan", [sb(0.42, 1.6, 1.4, 1.5), sb(0.46, 0.08, 1.4, 2.3), sb(0.1, 0.5, 1.4, 0.4)], b.bajaCatTua);
  tambah("peniup", [b.tabung(0.34, 0.26, 0, 0, 0, 24).rotateX(Math.PI / 2).translate(2.45, 0.65, 0), b.kotak(0.3, 0.35, 0.35, 2.45, 0.33, 0), b.tabung(0.16, 0.36, 0, 0, 0, 16).rotateX(Math.PI / 2).translate(2.45, 0.65, -0.32)], b.merah);
  tambah("suar", [sb(0.07, 2.9, 2.85, 1.65, -0.4, 12), sb(0.13, 0.28, 2.85, 3.2, -0.4, 16), b.pipa([[2.7, 0.65, -0.05], [2.85, 0.65, -0.2], [2.85, 0.85, -0.4]], 0.07, 12, 8)], b.baja);
  tambah("suar", [new THREE.ConeGeometry(0.13, 0.45, 16).translate(2.85, 3.56, -0.4)], b.api);

  pusatkan();
  return { akar, bagian, urai: {
    alas: [0, 0, 0], reaktor: [0, 0, -1.3], corong_umpan: [0, 1.6, 0], biomassa: [-1.6, 1.0, 0.4], leher: [-1.9, 0.2, 0.6], zona_bakar: [-0.9, 0.1, 1.8], arang: [-0.9, -0.2, 2.6],
    nosel_udara: [0, 0.6, 1.4], kisi: [-1.9, 0, 1.4], laci_abu: [0, 0, 2.0], pipa_gas: [0, 1.6, -0.6], siklon: [0, 0.2, 1.3], pendingin_gas: [0.4, 0.2, 1.3], saringan: [0.9, 0.2, 1.3], peniup: [1.3, 0, 1.3], suar: [1.9, 0.3, 0],
  } };
}
