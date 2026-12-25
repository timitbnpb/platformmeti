/* Elektroliser PEM di atas rangka (skid): tumpukan sel, pemisah gas, pengolah air, penyearah. Proporsi digambar untuk
   penjelasan, bukan produk tertentu. Meter, Y ke atas, depan +Z. */
export function buat(THREE, b) {
  const { akar, bagian, tambah, pusatkan } = b.rakit();
  const sbX = (r, t, x, y, z, n = 24) => b.tabung(r, t, 0, 0, 0, n).rotateZ(Math.PI / 2).translate(x, y, z);
  const kubah = (r, x, y, z, bawah = false) => new THREE.SphereGeometry(r, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, bawah ? -0.6 : 0.6, 1).translate(x, y, z);

  tambah("rangka", [
    ...[-0.95, 0.95].map((z) => b.kotak(4.6, 0.14, 0.1, 0, 0.07, z)),
    ...[-2.25, -0.95, 0.35, 1.3, 2.25].map((x) => b.kotak(0.1, 0.1, 1.8, x, 0.07, 0)),
    b.kotak(4.5, 0.02, 1.85, 0, 0.15, 0),
  ], b.bajaCatTua);

  // tumpukan sel mendatar di depan: pelat bipolar dan membran berselang-seling
  const sy = 0.72, sz = 0.45, n = 26, jarak = 0.05, x0 = -0.62;
  const pelat = [], membran = [];
  for (let i = 0; i < n; i++) {
    pelat.push(sbX(0.29, 0.03, x0 + i * jarak, sy, sz, 28));
    membran.push(sbX(0.305, 0.011, x0 + i * jarak + 0.025, sy, sz, 28));
  }
  tambah("pelat_bipolar", pelat, b.aluminium);
  tambah("membran", membran, b.papan);
  const ujung = [x0 - 0.1, x0 + n * jarak + 0.06];
  tambah("pelat_ujung", ujung.map((x) => sbX(0.4, 0.12, x, sy, sz, 32)), b.bajaCat);
  tambah("pelat_ujung", ujung.flatMap((x) => [-0.22, 0.22].map((dz) => b.kotak(0.12, sy - 0.46, 0.09, x, (sy - 0.46) / 2 + 0.16, sz + dz))), b.bajaCat);
  const batang = [], mur = [];
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + Math.PI / 8, y = sy + Math.sin(a) * 0.35, z = sz + Math.cos(a) * 0.35;
    batang.push(sbX(0.016, n * jarak + 0.36, (ujung[0] + ujung[1]) / 2, y, z, 8));
    for (const [i, x] of ujung.entries()) mur.push(sbX(0.032, 0.035, x + (i ? 0.085 : -0.085), y, z, 6));
  }
  tambah("batang_pengikat", [...batang, ...mur], b.baja);
  tambah("busbar", [
    ...ujung.map((x) => b.kotak(0.05, 0.3, 0.12, x, sy + 0.5, sz)),
    b.kotak(0.06, 0.05, 0.12, ujung[0] - 0.35, sy + 0.66, sz), b.kotak(0.4, 0.05, 0.12, ujung[0] - 0.19, sy + 0.66, sz),
    b.pipa([[ujung[1], sy + 0.63, sz], [ujung[1], sy + 0.82, sz], [-0.3, sy + 0.84, sz - 0.05], [ujung[0] - 0.38, sy + 0.74, sz]], 0.035, 40, 8),
    b.kotak(0.62, 0.05, 0.12, -1.3, sy + 0.66, sz),
  ], b.tembaga);

  tambah("penyearah", [b.kotak(0.75, 1.75, 1.0, -1.93, 1.04, 0.25)], b.plastikPutih);
  tambah("penyearah", [
    ...Array.from({ length: 9 }, (_, i) => b.kotak(0.52, 0.02, 0.015, -1.93, 0.4 + i * 0.055, 0.757)),
    b.kotak(0.012, 1.6, 0.012, -1.93, 1.04, 0.752), b.kotak(0.22, 0.14, 0.02, -2.08, 1.5, 0.757),
  ], b.karet);
  tambah("penyearah", [b.kotak(0.1, 0.1, 0.02, -1.75, 1.5, 0.757)], b.kuning);

  // dua pemisah gas-air tegak di belakang
  const bejana = (kunci, x, r, t, warna) => {
    const z = -0.5, y0 = 0.62;
    tambah(kunci, [b.tabung(r, t, x, y0 + t / 2, z, 28), kubah(r, x, y0 + t, z), kubah(r, x, y0, z, true)], warna);
    tambah(kunci, [-1, 1].flatMap((i) => [-1, 1].map((j) => b.kotak(0.05, y0 - 0.14, 0.05, x + i * r * 0.65, 0.16 + (y0 - 0.16) / 2, z + j * r * 0.65))), b.baja);
    tambah(kunci, [new THREE.TorusGeometry(r + 0.008, 0.016, 8, 32).rotateX(Math.PI / 2).translate(x, y0 + t * 0.85, z), b.tabung(0.016, t * 0.6, x, y0 + t * 0.5, z + r + 0.04, 8)], b.baja);
  };
  bejana("pemisah_hidrogen", 0.25, 0.27, 1.25, b.kuning);
  bejana("pemisah_oksigen", -0.65, 0.3, 1.1, b.bilah);

  tambah("pengering", [1.05, 1.42].flatMap((x) => [b.tabung(0.13, 1.45, x, 1.0, -0.55, 20), kubah(0.13, x, 1.725, -0.55)]), b.aluminium);
  tambah("pengering", [b.kotak(0.6, 0.08, 0.34, 1.235, 0.22, -0.55), b.pipa([[1.05, 1.82, -0.55], [1.12, 1.98, -0.55], [1.35, 1.98, -0.55], [1.42, 1.82, -0.55]], 0.025, 20, 8)], b.baja);

  tambah("pengolah_air", [1.35, 1.66, 1.97].map((x) => b.tabung(0.12, 0.95, x, 0.66, 0.55, 20)), b.biru);
  tambah("pengolah_air", [1.35, 1.66, 1.97].flatMap((x) => [b.tabung(0.135, 0.07, x, 1.16, 0.55, 20), b.tabung(0.13, 0.05, x, 0.19, 0.55, 20)]), b.karet);
  tambah("pompa", [b.kotak(0.5, 0.08, 0.28, 0.95, 0.22, 0.6), sbX(0.13, 0.28, 1.04, 0.4, 0.6)], b.biru);
  tambah("pompa", [sbX(0.1, 0.12, 0.84, 0.4, 0.6, 20), ...[0, 1, 2, 3, 4, 5].map((i) => sbX(0.142, 0.015, 0.96 + i * 0.035, 0.4, 0.6))], b.baja);
  const sirip = Array.from({ length: 18 }, (_, i) => b.kotak(0.014, 0.62, 0.34, 1.8 + i * 0.022, 0.62, -0.5));
  tambah("penukar_panas", sirip, b.perak);
  tambah("penukar_panas", [b.kotak(0.05, 0.75, 0.42, 1.76, 0.62, -0.5), b.kotak(0.05, 0.75, 0.42, 2.21, 0.62, -0.5), b.kotak(0.5, 0.09, 0.4, 1.98, 0.21, -0.5)], b.bajaCat);

  tambah("pipa_air", [
    b.pipa([[1.35, 1.2, 0.55], [1.35, 1.34, 0.4], [1.98, 1.34, -0.1], [1.98, 0.98, -0.45]], 0.035, 40),
    b.pipa([[1.8, 0.4, -0.3], [1.5, 0.3, 0.1], [0.72, 0.4, 0.6]], 0.035, 30),
    b.pipa([[0.84, 0.5, 0.6], [0.84, 0.72, 0.5], [ujung[1] + 0.06, 0.72, 0.45]], 0.035, 30),
    b.pipa([[-0.65, 0.46, -0.5], [-0.65, 0.27, -0.42], [-0.2, 0.26, -0.1], [0.45, 0.26, 0.2], [0.72, 0.4, 0.6]], 0.035, 40), // air dari pemisah oksigen kembali ke pompa
  ], b.biru);
  tambah("pipa_hidrogen", [
    b.pipa([[ujung[1], sy + 0.3, sz - 0.2], [0.75, 1.35, 0.0], [0.45, 1.45, -0.4]], 0.035, 30),
    b.pipa([[0.25, 2.0, -0.5], [0.25, 2.2, -0.5], [0.9, 2.2, -0.55], [1.05, 1.8, -0.55]], 0.035, 36),
    b.pipa([[1.42, 0.3, -0.7], [1.42, 0.3, -0.9], [2.2, 0.3, -0.9], [2.2, 1.6, -0.9]], 0.03, 36),
  ], b.kuning);
  tambah("pipa_oksigen", [
    b.pipa([[ujung[0], sy + 0.3, sz - 0.2], [-0.7, 1.25, 0.05], [-0.65, 1.3, -0.2]], 0.035, 30),
    b.pipa([[-0.65, 1.9, -0.5], [-0.65, 2.35, -0.5], [-0.65, 2.35, -0.85]], 0.04, 24),
  ], b.plastikPutih);
  pusatkan();

  return { akar, bagian, urai: {
    rangka: [0, 0, 0], pelat_ujung: [0, 0, 1.1], pelat_bipolar: [0, 0.35, 1.8], membran: [0, 1.15, 1.8], batang_pengikat: [0, -0.02, 2.6], busbar: [0, 1.6, 0.9],
    penyearah: [-1.2, 0, 0.2], pemisah_hidrogen: [0.1, 0.7, -0.9], pemisah_oksigen: [-0.6, 0.7, -0.9], pengering: [0.8, 0.5, -0.9], pengolah_air: [1.1, 0, 0.8],
    pompa: [0.5, 0, 1.6], penukar_panas: [1.4, 0, -0.3], pipa_air: [0.9, 1.3, 0.6], pipa_hidrogen: [0.3, 1.9, -0.4], pipa_oksigen: [-0.6, 1.9, -0.4],
  } };
}
