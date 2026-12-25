/* Turbin arus silang (Michell-Banki) untuk mikrohidro: roda silinder bersudu lengkung, pintu pengarah, sabuk ke generator. Dinding
   depan rumah dibuang. Meter, Y ke atas, depan +Z. */
const Y = 1.35, R = 0.55, L = 1.1, X = -0.6;

export function buat(THREE, b) {
  const { akar, bagian, tambah, pusatkan } = b.rakit();
  const sbZ = (r, t, x, y, z, n = 32) => b.tabung(r, t, 0, 0, 0, n).rotateX(Math.PI / 2).translate(x, y, z);

  tambah("rangka", [b.kotak(3.6, 0.12, 1.9, 0.1, 0.06, 0), ...[-0.75, 0.75].map((z) => b.kotak(1.7, 0.55, 0.14, X, 0.39, z)), b.kotak(1.2, 0.5, 1.1, 1.25, 0.37, 0)], b.beton);
  tambah("rumah", [b.kotak(0.05, 1.3, 1.3, X + 0.75, Y - 0.05, 0), b.kotak(1.5, 1.95, 0.05, X, Y - 0.05, -0.68),
    new THREE.CylinderGeometry(0.75, 0.75, 1.3, 32, 1, true, Math.PI / 2, Math.PI / 2 + 0.3).rotateX(Math.PI / 2).translate(X, Y + 0.05, 0)], b.bajaBelah);
  // adaptor segi empat dari pipa bulat ke selebar roda
  const persegi = (x, y, t, l) => [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([s, v]) => new THREE.Vector3(x + (v * t) / 2 * 0.5, y + (v * t) / 2, (s * l) / 2));
  tambah("adaptor", [b.loft([persegi(X - 1.45, Y + 1.0, 0.62, 0.62), persegi(X - 0.95, Y + 0.85, 0.45, 0.95), persegi(X - 0.4, Y + 0.6, 0.24, L)]),
    b.pipa([[X - 2.1, Y + 1.0, 0], [X - 1.45, Y + 1.0, 0]], 0.32, 4, 20)], b.bajaBelah);
  tambah("sudu_pengarah", [b.kotak(0.4, 0.05, L - 0.04).rotateZ(-0.75).translate(X - 0.58, Y + 0.72, 0), sbZ(0.045, L + 0.45, X - 0.66, Y + 0.8, 0.1, 12), b.kotak(0.06, 0.4, 0.05, X - 0.66, Y + 0.98, 0.82)], b.kuning);
  tambah("roda", [-L / 2, 0, L / 2].map((z) => new THREE.RingGeometry(z > 0 ? R - 0.06 : 0.13, R, 40).translate(X, Y, z)).concat([-L / 2 - 0.02, L / 2 + 0.02].map((z) => sbZ(0.14, 0.05, X, Y, z, 20))), b.perakBelah);
  const bilah = Array.from({ length: 24 }, (_, i) => new THREE.CylinderGeometry(0.11, 0.11, L, 8, 1, true, 0, 1.6).rotateX(Math.PI / 2).translate(0, R - 0.1, 0).rotateZ((i * Math.PI * 2) / 24).translate(X, Y, 0));
  tambah("bilah", bilah, b.perakBelah);
  tambah("pancaran", [b.pipa([[X - 0.42, Y + 0.58, 0], [X - 0.15, Y + 0.25, 0], [X + 0.12, Y - 0.25, 0], [X + 0.3, Y - 0.62, 0], [X + 0.34, 0.2, 0]], 0.07, 28, 8)], b.airJernih);
  tambah("poros", [sbZ(0.09, 2.0, X, Y, 0.1, 20)], b.perak);
  tambah("bantalan", [-0.82, 0.82].flatMap((z) => [sbZ(0.17, 0.16, X, Y, z, 20), b.kotak(0.34, 0.72, 0.14, X, Y - 0.38, z)]), b.biru);
  // sabuk dari puli besar di poros ke puli kecil generator
  const zs = 1.04, gx = 1.25, gy = 0.98;
  tambah("puli", [sbZ(0.4, 0.1, X, Y, zs), sbZ(0.17, 0.12, gx, gy, zs)], b.bajaCatTua);
  tambah("puli", [b.pipa([[X, Y + 0.42, zs], [gx, gy + 0.19, zs]], 0.028, 2, 8), b.pipa([[X, Y - 0.42, zs], [gx, gy - 0.19, zs]], 0.028, 2, 8)], b.karet);
  tambah("generator", [sbZ(0.34, 0.8, gx, gy, 0.4), ...Array.from({ length: 7 }, (_, i) => sbZ(0.37, 0.035, gx, gy, 0.12 + i * 0.095)), sbZ(0.06, 0.4, gx, gy, 0.92, 12), b.kotak(0.26, 0.2, 0.3, gx, gy + 0.42, 0.4)], b.bajaCat);

  pusatkan();
  return { akar, bagian, urai: {
    rangka: [0, 0, 0], rumah: [0, 1.7, -0.6], adaptor: [-1.0, 0.5, 0], sudu_pengarah: [-0.4, 1.4, 0], roda: [0, 0, 1.5], bilah: [0, 0, 2.8],
    pancaran: [-0.2, 0, 2.0], poros: [0, 1.9, 0.6], bantalan: [0, 0.2, 0.9], puli: [0.6, 0.6, 1.4], generator: [1.1, 0.7, 0],
  } };
}
