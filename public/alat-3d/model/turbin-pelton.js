/* Turbin Pelton dua pancaran sumbu mendatar; rumah dibelah di depan supaya roda terlihat. Ukuran digambar untuk penjelasan.
   Meter, Y ke atas, depan +Z. */
const Y = 2.1, R = 0.95; // sumbu roda, jari-jari lingkaran pancaran

export function buat(THREE, b) {
  const { akar, bagian, tambah, pusatkan } = b.rakit();
  const sbZ = (r, t, x, y, z, n = 32) => b.tabung(r, t, 0, 0, 0, n).rotateX(Math.PI / 2).translate(x, y, z);
  const sbX = (r, t, x, y, z, n = 20) => b.tabung(r, t, 0, 0, 0, n).rotateZ(Math.PI / 2).translate(x, y, z);

  tambah("rangka", [b.kotak(3.6, 0.25, 2.2, 0, 0.125, -0.4), b.kotak(3.4, 0.5, 0.25, 0, 0.5, 0.45), b.kotak(3.4, 0.5, 0.25, 0, 0.5, -0.55), b.kotak(0.9, 1.5, 0.7, 0, 1.0, -1.15)], b.beton);
  // rumah: dinding belakang bulat dan selubung atas, depan terbuka
  tambah("rumah", [new THREE.CircleGeometry(1.45, 48).translate(0, Y, -0.36),
    new THREE.CylinderGeometry(1.45, 1.45, 0.72, 48, 1, true, Math.PI / 2, Math.PI).rotateX(Math.PI / 2).translate(0, Y, 0),
    ...[-1.45, 1.45].map((x) => b.kotak(0.06, 1.35, 0.72, x, Y - 0.68, 0))], b.bajaBelah);

  tambah("roda", [sbZ(0.76, 0.14, 0, Y, 0, 40), sbZ(0.3, 0.3, 0, Y, 0)], b.perak);
  // sudu: dua mangkuk dengan pemisah di tengah, mulutnya menghadap datangnya pancaran
  const mangkuk = (z) => new THREE.SphereGeometry(0.13, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).rotateZ(-Math.PI / 2).scale(0.85, 1.15, 1).translate(0, -R, z);
  const sudu = [];
  for (let i = 0; i < 20; i++) {
    const a = (i * Math.PI * 2) / 20;
    sudu.push(...[mangkuk(-0.115), mangkuk(0.115), b.kotak(0.13, 0.27, 0.014, 0.04, -R, 0), b.kotak(0.07, 0.2, 0.09, 0, -R + 0.17, 0)].map((g) => g.rotateZ(a).translate(0, Y, 0)));
  }
  tambah("sudu", sudu, b.perakBelah);

  // dua nosel: satu di bawah kiri, satu diputar 75 derajat ke kiri atas
  const putar = [0, -(75 * Math.PI) / 180];
  const taruh = (g, a) => g.translate(0, -Y, 0).rotateZ(a).translate(0, Y, 0);
  const kerucut = (r1, r2, t, x) => new THREE.CylinderGeometry(r1, r2, t, 24, 1, true).rotateZ(-Math.PI / 2).translate(x, Y - R, 0);
  tambah("nosel", putar.flatMap((a) => [kerucut(0.075, 0.19, 0.34, -0.66), sbX(0.19, 0.55, -1.1, Y - R, 0, 24)].map((g) => taruh(g, a))), b.bajaCatTua);
  tambah("jarum", putar.flatMap((a) => [new THREE.ConeGeometry(0.07, 0.3, 20).rotateZ(-Math.PI / 2).translate(-0.47, Y - R, 0), sbX(0.028, 1.0, -1.05, Y - R, 0, 10), sbX(0.11, 0.3, -1.62, Y - R, 0)].map((g) => taruh(g, a))), b.kuning);
  tambah("pancaran", putar.map((a) => taruh(sbX(0.04, 0.34, -0.16, Y - R, 0, 12), a)), b.airJernih);
  tambah("deflektor", putar.flatMap((a) => [b.kotak(0.05, 0.14, 0.24, -0.4, Y - R - 0.17, 0), b.kotak(0.3, 0.035, 0.05, -0.54, Y - R - 0.25, 0.1), sbZ(0.035, 0.34, -0.68, Y - R - 0.25, 0, 12)].map((g) => taruh(g, a))), b.merah);

  const ujung = (a) => { const x = -1.3, y = -R; return [x * Math.cos(a) - y * Math.sin(a), Y + x * Math.sin(a) + y * Math.cos(a), 0]; };
  const [u0, u1] = putar.map(ujung);
  tambah("manifold", [b.pipa([[-3.0, 0.65, 0], [-2.3, 0.75, 0], [-1.9, 1.1, 0], u0], 0.18, 32, 16), b.pipa([[-2.3, 0.75, 0], [-2.35, 1.7, 0], [-1.85, 2.6, 0], u1], 0.16, 32, 16),
    sbX(0.27, 0.1, -3.0, 0.65, 0, 24)], b.baja);

  tambah("poros", [sbZ(0.14, 2.1, 0, Y, -0.8, 24)], b.perak);
  tambah("bantalan", [sbZ(0.28, 0.26, 0, Y, -0.55), sbZ(0.26, 0.2, 0, Y, -0.92), b.kotak(0.5, 0.2, 0.5, 0, 1.85, -0.8)], b.biru);
  tambah("generator", [sbZ(0.72, 0.85, 0, Y, -1.65, 36), ...Array.from({ length: 6 }, (_, i) => sbZ(0.76, 0.05, 0, Y, -1.33 - i * 0.13, 36)), b.kotak(0.4, 0.3, 0.4, 0, Y + 0.85, -1.65)], b.bajaCat);
  tambah("rangka", [b.kotak(1.5, 1.4, 0.8, 0, 0.9, -1.65)], b.beton);

  pusatkan();
  return { akar, bagian, urai: {
    rangka: [0, 0, 0], rumah: [0, 2.6, 0], roda: [0, 0, 1.6], sudu: [0, 0, 2.6], nosel: [-0.9, 0, 0.9], jarum: [-1.9, 0, 0.9], pancaran: [-0.3, 0, 1.8],
    deflektor: [0, -0.2, 1.9], manifold: [-1.4, 0, 0], poros: [0, 1.6, 0.4], bantalan: [1.6, 0.5, 0], generator: [0.4, 0.6, -1.5],
  } };
}
