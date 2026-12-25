/* Pemisah uap siklon tegak jenis Webre di lapangan panas bumi, dinding depan dibelah: fluida dua fasa masuk menyinggung dinding,
   air asin berputar turun, uap masuk ke pipa tengah dan keluar dari bawah. Meter, Y ke atas, depan +Z. */
const R = 1.0, Y0 = 1.4, T = 4.2, BUKA = 1.1, P = Math.PI * 2;

export function buat(THREE, b) {
  const { akar, bagian, tambah, pusatkan } = b.rakit();
  const belah = (r, t, y) => new THREE.CylinderGeometry(r, r, t, 48, 1, true, BUKA, P - 2 * BUKA).translate(0, y, 0);
  const kubah = (r, y, bawah) => new THREE.SphereGeometry(r, 40, 10, Math.PI / 2 + BUKA, P - 2 * BUKA, 0, Math.PI / 2).scale(1, bawah ? -0.55 : 0.55, 1).translate(0, y, 0);

  tambah("fondasi", [b.kotak(4.6, 0.2, 2.8, 0.7, 0.1, 0)], b.beton);
  tambah("kaki", [new THREE.CylinderGeometry(R * 0.92, R * 0.95, Y0 - 0.5, 32, 1, true, 1.6, P - 3.2).translate(0, 0.2 + (Y0 - 0.5) / 2, 0)], b.bajaBelah);
  tambah("bejana", [belah(R, T, Y0 + T / 2), kubah(R, Y0, true), belah(R + 0.05, 0.1, Y0 + 0.05), belah(R + 0.05, 0.1, Y0 + T)], b.bajaBelah);
  tambah("kepala_atas", [kubah(R, Y0 + T, false)], b.aluminium);
  const masuk = Y0 + 2.7;
  tambah("pipa_masuk", [b.pipa([[-3.0, masuk, -0.72], [-1.6, masuk, -0.72], [-0.55, masuk, -0.74], [-0.05, masuk, -0.76]], 0.24, 24, 20), b.tabung(0.34, 0.1, 0, 0, 0, 24).rotateZ(Math.PI / 2).translate(-2.9, masuk, -0.72)], b.merah);
  tambah("pipa_uap", [new THREE.CylinderGeometry(0.32, 0.32, 3.9, 24, 1, true).translate(0, Y0 + 2.6, 0), new THREE.TorusGeometry(0.34, 0.04, 8, 24).rotateX(Math.PI / 2).translate(0, Y0 + 4.55, 0),
    b.pipa([[0, Y0 + 0.65, 0], [0, Y0 + 0.2, 0], [0.3, Y0 - 0.45, 0], [1.2, Y0 - 0.55, 0], [3.0, Y0 - 0.55, 0]], 0.3, 32, 20)], b.perakBelah);
  // pusaran: uap (atas) dan air (bawah)
  const pilin = (r, y0, y1, putaran, tebal) => b.pipa(Array.from({ length: 49 }, (_, i) => { const t = i / 48, a = t * putaran * P - Math.PI / 2; return [Math.sin(a) * r, y0 + (y1 - y0) * t, Math.cos(a) * r]; }), tebal, 96, 6);
  tambah("pusaran", [pilin(0.82, masuk, Y0 + 0.9, 3, 0.05)], b.airJernih);
  tambah("pusaran", [pilin(0.55, masuk + 0.2, Y0 + 4.5, 2, 0.03)], b.plastikPutih);
  tambah("genangan", [b.tabung(R - 0.04, 0.55, 0, Y0 + 0.28, 0, 48)], b.airJernih);
  tambah("pipa_air", [b.pipa([[0.7, Y0 + 0.1, -0.5], [1.4, Y0 + 0.1, -0.8], [1.9, Y0 + 0.2, -0.8]], 0.18, 20, 16)], b.biru);
  tambah("tangki_air", [b.tabung(0.45, 1.5, 2.3, Y0 + 0.35, -0.8, 32), new THREE.SphereGeometry(0.45, 32, 10, 0, P, 0, Math.PI / 2).scale(1, 0.6, 1).translate(2.3, Y0 + 1.1, -0.8), b.tabung(0.06, 0.9, 2.05, 0.65, -0.8, 8), b.tabung(0.06, 0.9, 2.55, 0.65, -0.8, 8), b.pipa([[2.3, Y0 - 0.4, -0.8], [2.3, 0.5, -1.1], [3.0, 0.45, -1.1]], 0.13, 16, 12)], b.bajaCatTua);
  const atas = Y0 + T + 0.5;
  tambah("katup_pelepas", [b.tabung(0.14, 0.45, 0, atas + 0.25, 0, 20), b.tabung(0.2, 0.08, 0, atas + 0.1, 0, 20), b.pipa([[0, atas + 0.35, 0], [0.45, atas + 0.4, 0], [0.55, atas + 0.75, 0]], 0.09, 12, 10)], b.kuning);
  tambah("pengukur_level", [b.tabung(0.045, 1.1, -1.16, Y0 + 0.5, 0.35, 10), ...[0.05, 0.95].map((h) => b.kotak(0.34, 0.06, 0.06, -1.0, Y0 + h, 0.35))], b.plastikPutih);

  pusatkan();
  return { akar, bagian, urai: {
    fondasi: [0, 0, 0], kaki: [0, 0, 0], bejana: [0, 0.3, -1.4], kepala_atas: [0, 2.0, 0], pipa_masuk: [-1.4, 0.3, 0], pipa_uap: [0, 0.3, 1.8], pusaran: [0, 0.3, 3.2],
    genangan: [-1.8, 0, 1.0], pipa_air: [0.6, 0, -1.2], tangki_air: [1.5, 0, -0.8], katup_pelepas: [0, 2.9, 0], pengukur_level: [-1.6, 0.2, 0.6],
  } };
}
