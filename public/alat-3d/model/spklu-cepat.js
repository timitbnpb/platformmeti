/* SPKLU pengisian cepat DC: lemari daya terpisah, satu tiang pengisi dengan dua kabel, atap, dan tempat parkir. Ukuran tiang dan
   lemari mengikuti lembar ABB Terra HP (590 x 425 x 2458 mm dan 1170 x 770 x 2030 mm). Meter, Y ke atas, depan +Z. */
const DASAR = 0.12;

export function buat(THREE, b) {
  const { akar, bagian, tambah, pusatkan } = b.rakit();
  const k = (l, t, p, x, y, z) => b.kotak(l, t, p, x, DASAR + y, z);

  tambah("pelataran", [b.kotak(5.8, DASAR, 4.6, 0, DASAR / 2, 0.8)], b.beton);
  tambah("pelataran", [-2.6, -0.1, 2.4].map((x) => k(0.08, 0.01, 2.6, x, 0, 1.6)), b.plastikPutih);
  tambah("panel_listrik", [k(0.7, 1.6, 0.45, -2.3, 0.8, -1.0), k(0.04, 0.2, 0.03, -2.1, 0.9, -0.76)], b.bajaCat);
  // lemari daya: pintu dibuka, modul terlihat
  tambah("lemari_daya", [k(1.17, 2.03, 0.04, -0.9, 1.015, -1.38), ...[-1.485, -0.315].map((x) => k(0.03, 2.03, 0.77, x, 1.015, -1.0)), k(1.2, 0.05, 0.8, -0.9, 2.05, -1.0), k(1.2, 0.05, 0.8, -0.9, 0.02, -1.0)], b.aluminium);
  tambah("modul_daya", [0.3, 0.62, 0.94].map((y) => k(1.08, 0.24, 0.66, -0.9, y, -1.0)), b.besiInti);
  tambah("modul_daya", [0.3, 0.62, 0.94].flatMap((y) => [-1.3, -1.15, -1.0].map((x) => k(0.08, 0.12, 0.02, x, y, -0.66))), b.api);
  tambah("pendingin", [k(1.06, 0.55, 0.6, -0.9, 1.55, -1.0)], b.baja);
  tambah("pendingin", [-1.18, -0.62].map((x) => new THREE.TorusGeometry(0.2, 0.03, 8, 24).translate(x, DASAR + 1.55, -0.67)), b.karet);
  tambah("kabel_dc", [-0.08, 0.08].map((d) => b.pipa([[-0.4, DASAR + 0.3, -0.75 + d], [0.1, DASAR + 0.03, -0.6 + d], [0.8, DASAR + 0.03, -0.4 + d], [1.15, DASAR + 0.3, -0.4 + d]], 0.04, 24, 8)), b.merah);
  tambah("tiang_pengisi", [k(0.59, 2.3, 0.425, 1.15, 1.15, -0.4), k(0.66, 0.16, 0.5, 1.15, 2.38, -0.4)], b.plastikPutih);
  tambah("layar", [k(0.34, 0.26, 0.02, 1.15, 1.55, -0.18)], b.api);
  tambah("pembayaran", [k(0.16, 0.2, 0.04, 1.15, 1.18, -0.17)], b.karet);
  const kabel = (s, ujung) => b.pipa([[1.15 + s * 0.3, DASAR + 2.0, -0.4], [1.15 + s * 0.62, DASAR + 1.55, -0.1], [1.15 + s * 0.7, DASAR + 0.35, 0.15], [1.15 + s * 0.55, DASAR + 0.4, 0.05], ujung], 0.035, 40, 10);
  tambah("kabel_isi", [kabel(-1, [0.8, DASAR + 1.0, -0.15]), kabel(1, [1.75, DASAR + 0.75, 0.75])], b.karet);
  const pistol = (x, y, z) => [k(0.12, 0.13, 0.24, x, y, z), b.tabung(0.065, 0.09, 0, 0, 0, 16).rotateX(Math.PI / 2).translate(x, DASAR + y, z + 0.15), k(0.07, 0.18, 0.08, x, y - 0.12, z - 0.05)];
  tambah("konektor", [...pistol(0.8, 1.05, -0.15), ...pistol(1.75, 0.8, 0.85)], b.biru);
  // mobil listrik yang sedang diisi
  tambah("mobil", [b.kotak(1.7, 0.55, 3.0, 2.0, DASAR + 0.62, 2.35), b.kotak(1.55, 0.5, 1.6, 2.0, DASAR + 1.14, 2.45)], b.bajaCatTua);
  tambah("mobil", [-0.88, 0.88].flatMap((dx) => [1.3, 3.4].map((z) => b.tabung(0.34, 0.22, 0, 0, 0, 24).rotateZ(Math.PI / 2).translate(2.0 + dx, DASAR + 0.34, z))), b.karet);
  tambah("pelindung", [0.45, 1.85].flatMap((x) => [b.tabung(0.07, 0.8, x, DASAR + 0.4, 0.15, 14)]), b.kuning);
  tambah("atap", [k(5.4, 0.1, 2.4, 0.1, 3.0, -0.5), ...[-2.4, 2.6].map((x) => k(0.14, 3.0, 0.14, x, 1.5, -1.55))], b.bajaCat);

  pusatkan();
  return { akar, bagian, urai: {
    pelataran: [0, 0, 0], panel_listrik: [-1.4, 0, 0], lemari_daya: [0, 0.2, -1.4], modul_daya: [-0.4, 0, 1.4], pendingin: [-0.4, 1.0, 1.2], kabel_dc: [0, 0.8, 0.6],
    tiang_pengisi: [0, 0.9, 0], layar: [0, 0.9, 0.9], pembayaran: [0.5, 0.9, 0.9], kabel_isi: [0, 1.2, 0.6], konektor: [0, 0.6, 1.5], mobil: [1.5, 0, 1.4], pelindung: [-0.4, 0, 1.2], atap: [0, 2.2, 0],
  } };
}
