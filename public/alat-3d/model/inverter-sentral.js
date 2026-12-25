/* Inverter terpusat luar ruang (kelas 1 MW): lemari di atas rangka, pintu depan dibuka. Ukuran lemari mengikuti lembar data SG1100UD
   (700 x 2290 x 1525 mm per modul; digambar dua lemari). Meter, Y ke atas, depan +Z. */
const P = 1.5, DASAR = 0.3, T = 2.29, ATAS = DASAR + T;

export function buat(THREE, b) {
  const { akar, bagian, tambah, pusatkan } = b.rakit();
  tambah("alas", [b.kotak(3.0, 0.16, 2.1, 0, 0.08, 0)], b.beton);
  tambah("alas", [-0.6, 0.6].map((z) => b.kotak(2.3, 0.14, 0.14, 0, 0.23, z)), b.besiInti);
  tambah("lemari", [b.kotak(2.1, T, 0.04, 0, DASAR + T / 2, -P / 2), ...[-1.05, 0, 1.05].map((x) => b.kotak(0.04, T, P, x, DASAR + T / 2, 0)),
    b.kotak(2.14, 0.05, P, 0, DASAR + 0.02), b.kotak(2.26, 0.09, P + 0.16, 0, ATAS + 0.04)], b.aluminium);
  // dua pintu depan terbuka ke luar
  const daun = (x, s) => [b.kotak(1.0, T - 0.1, 0.04, (s * 1.0) / 2, 0, 0), b.kotak(0.05, 0.22, 0.05, s * 0.9, 0, 0.04)].map((g) => g.rotateY(-s * 1.95).translate(x, DASAR + T / 2, P / 2));
  tambah("pintu", [...daun(-1.05, 1), ...daun(1.05, -1)], b.aluminium);

  const kol = (x, y, z, l, t, p) => b.kotak(l, t, p, x, DASAR + y, z);
  // lemari kiri: masukan DC
  tambah("sakelar_dc", [kol(-0.52, 0.55, 0.45, 0.5, 0.42, 0.26), b.tabung(0.07, 0.07, 0, 0, 0, 16).rotateX(Math.PI / 2).translate(-0.52, DASAR + 0.55, 0.62)], b.merah);
  tambah("sekering", [-0.82, -0.67, -0.52, -0.37, -0.22].map((x) => b.tabung(0.04, 0.26, x, DASAR + 1.05, 0.5, 10)), b.plastikPutih);
  tambah("kapasitor", [-0.78, -0.52, -0.26].flatMap((x) => [b.tabung(0.11, 0.34, x, DASAR + 1.55, 0.3, 18)]), b.biru);
  tambah("modul_igbt", [-0.8, -0.52, -0.24].flatMap((x) => [kol(x, 2.0, 0.35, 0.22, 0.14, 0.34)]), b.papan);
  const sirip = [];
  for (let i = 0; i < 17; i++) sirip.push(kol(-0.95 + i * 0.054, 1.9, -0.25, 0.014, 0.42, 0.55));
  tambah("pendingin", [...sirip, kol(-0.52, 1.9, 0.08, 0.92, 0.42, 0.06)], b.baja);
  tambah("kipas", [-0.75, -0.28].flatMap((x) => [new THREE.TorusGeometry(0.2, 0.03, 8, 24).rotateX(Math.PI / 2).translate(x, ATAS + 0.12, -0.25), b.kotak(0.34, 0.012, 0.07, x, ATAS + 0.12, -0.25), b.kotak(0.07, 0.012, 0.34, x, ATAS + 0.12, -0.25)]), b.karet);
  // lemari kanan: filter, pemutus AC, kendali
  tambah("filter", [0.22, 0.52, 0.82].flatMap((x) => [b.tabung(0.12, 0.3, x, DASAR + 0.45, 0.2, 18), kol(x, 0.45, 0.2, 0.06, 0.42, 0.3)]), b.tembaga);
  tambah("pemutus_ac", [kol(0.52, 1.05, 0.4, 0.78, 0.4, 0.3), ...[0.3, 0.52, 0.74].map((x) => kol(x, 1.05, 0.58, 0.09, 0.14, 0.05))], b.besiInti);
  tambah("kontroler", [kol(0.52, 1.75, 0.5, 0.72, 0.42, 0.08), ...[0.3, 0.45, 0.6].map((x) => kol(x, 1.68, 0.56, 0.09, 0.07, 0.04))], b.papan);
  tambah("kontroler", [kol(0.62, 1.84, 0.55, 0.32, 0.16, 0.02)], b.karet);
  tambah("busbar", [...[0.22, 0.52, 0.82].map((x, i) => kol(x, 0.82 + i * 0.015, 0.34, 0.05, 0.36, 0.015)), ...[-0.1, 0, 0.1].map((d) => b.pipa([[-0.52 + d, DASAR + 1.25, 0.2], [-0.3 + d, DASAR + 1.4, 0.0], [0.4 + d, DASAR + 1.3, 0.05], [0.52 + d, DASAR + 0.7, 0.2]], 0.022, 24, 8))], b.tembaga);

  pusatkan();
  return { akar, bagian, urai: {
    alas: [0, 0, 0], lemari: [0, 0, -0.7], pintu: [0, 0, 1.9], sakelar_dc: [-0.9, 0, 1.0], sekering: [-0.9, 0.2, 1.1], kapasitor: [-0.8, 0.5, 1.2],
    modul_igbt: [-0.6, 1.0, 1.1], pendingin: [-0.6, 1.4, -0.2], kipas: [-0.4, 1.9, 0], filter: [0.9, 0, 1.2], pemutus_ac: [1.0, 0.2, 1.3], kontroler: [0.8, 0.8, 1.2], busbar: [0, 0.4, 2.0],
  } };
}
