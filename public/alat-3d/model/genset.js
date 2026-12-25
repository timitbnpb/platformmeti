/* Genset diesel tipe terbuka sekitar 500 kVA. Panjang, lebar, dan tinggi mendekati lembar data di public/data/alat/genset.json
   (3100 x 1338 x 2168 mm). Meter, Y ke atas, depan +Z, radiator di ujung +X. */
export function buat(THREE, b) {
  const { akar, bagian, tambah, pusatkan } = b.rakit();
  const sbX = (r, t, x, y, z, n = 20) => b.tabung(r, t, 0, 0, 0, n).rotateZ(Math.PI / 2).translate(x, y, z);
  const sbZ = (r, t, x, y, z, n = 20) => b.tabung(r, t, 0, 0, 0, n).rotateX(Math.PI / 2).translate(x, y, z);

  tambah("tangki_bahan_bakar", [b.kotak(3.05, 0.3, 1.3, 0, 0.19, 0)], b.besiInti);
  tambah("tangki_bahan_bakar", [b.tabung(0.05, 0.06, -0.3, 0.37, 0.58, 16)], b.kuning);
  tambah("rangka_dasar", [...[-0.52, 0.52].flatMap((z) => [b.kotak(3.1, 0.03, 0.14, 0, 0.355, z), b.kotak(3.1, 0.12, 0.025, 0, 0.42, z), b.kotak(3.1, 0.03, 0.14, 0, 0.495, z)]), ...[-1.4, -0.45, 0.45, 1.4].map((x) => b.kotak(0.12, 0.1, 1.0, x, 0.42, 0)), ...[-0.775, 0.775].map((x) => b.kotak(1.55, 0.04, 0.03, x * 2 * 0.5, 0.03, 0))], b.bajaCatTua);
  tambah("peredam_getar", [-0.95, 0.55].flatMap((x) => [-0.42, 0.42].map((z) => b.tabung(0.09, 0.09, x, 0.555, z, 18))), b.karet);

  // mesin enam silinder segaris
  const silinder = Array.from({ length: 6 }, (_, i) => -0.34 + i * 0.205);
  tambah("blok_mesin", [b.kotak(1.34, 0.46, 0.5, 0.18, 0.9, 0), b.kotak(1.2, 0.18, 0.38, 0.18, 0.62, 0), sbX(0.3, 0.18, -0.55, 0.86, 0, 28),
    ...[-0.95, 0.55].flatMap((x) => [-0.34, 0.34].map((z) => b.kotak(x < 0 ? 0.14 : 0.2, 0.1, 0.22, x, 0.65, z)))], b.bajaCat);
  tambah("kepala_silinder", silinder.flatMap((x) => [b.kotak(0.18, 0.15, 0.42, x, 1.21, 0), b.kotak(0.15, 0.09, 0.3, x, 1.33, 0)]), b.kuning);
  tambah("sistem_bahan_bakar", [b.kotak(0.8, 0.14, 0.1, 0.15, 0.98, 0.31), ...[-0.1, 0.13].map((x) => b.tabung(0.06, 0.24, x, 0.75, 0.34, 16))], b.plastikPutih);
  tambah("sistem_bahan_bakar", [...silinder.map((x) => b.pipa([[x, 1.04, 0.33], [x, 1.16, 0.31], [x, 1.22, 0.2]], 0.012, 10, 6)), b.pipa([[-0.1, 0.63, 0.36], [-0.25, 0.45, 0.45], [-0.3, 0.38, 0.58]], 0.022, 20, 8)], b.tembaga);
  tambah("pipa_buang", silinder.map((x) => b.pipa([[x, 1.17, -0.2], [x, 1.17, -0.33], [x + 0.02, 1.25, -0.36]], 0.04, 10, 10)), b.besiInti);
  tambah("pipa_buang", [sbX(0.07, 1.2, 0.18, 1.26, -0.37)], b.besiInti);
  tambah("turbo", [sbX(0.13, 0.12, -0.44, 1.28, -0.37, 24), sbX(0.11, 0.1, -0.58, 1.28, -0.37, 24), sbX(0.06, 0.22, -0.5, 1.28, -0.37)], b.baja);
  tambah("saringan_udara", [-0.3, 0.3].map((z) => sbX(0.17, 0.4, -0.78, 1.56, z, 24)), b.karet);
  tambah("saringan_udara", [...[-0.3, 0.3].map((z) => sbX(0.18, 0.05, -0.99, 1.56, z, 24)), b.pipa([[-0.64, 1.3, -0.4], [-0.66, 1.45, -0.4], [-0.6, 1.56, -0.3]], 0.065, 16), b.pipa([[-0.6, 1.56, 0.3], [-0.45, 1.5, 0.15], [-0.36, 1.34, 0.08]], 0.065, 16)], b.aluminium);
  tambah("knalpot", [sbX(0.2, 1.35, 0.2, 1.82, -0.28, 28), ...[-0.5, 0.9].map((x) => sbX(0.13, 0.08, x, 1.82, -0.28, 24))], b.aluminium);
  tambah("knalpot", [b.pipa([[-0.62, 1.34, -0.37], [-0.82, 1.55, -0.34], [-0.72, 1.82, -0.28], [-0.52, 1.82, -0.28]], 0.075, 30), b.pipa([[0.92, 1.82, -0.28], [1.1, 1.85, -0.28], [1.14, 2.12, -0.28]], 0.075, 24)], b.besiInti);

  // radiator, pelindung, dan kipas di ujung +X
  const kisi = Array.from({ length: 22 }, (_, i) => b.kotak(0.1, 1.2, 0.018, 1.34, 1.18, -0.5 + i * 0.048));
  tambah("radiator", kisi, b.tembaga);
  tambah("radiator", [...[-0.57, 0.57].map((z) => b.kotak(0.18, 1.45, 0.09, 1.34, 1.23, z)), b.kotak(0.18, 0.14, 1.14, 1.34, 1.88, 0), b.kotak(0.18, 0.12, 1.14, 1.34, 0.56, 0), b.tabung(0.05, 0.08, 1.34, 1.98, 0.3, 16)], b.bajaCat);
  tambah("radiator", [b.pipa([[1.3, 1.82, 0.12], [1.0, 1.55, 0.14], [0.8, 1.36, 0.12]], 0.055, 20), b.pipa([[1.3, 0.62, 0.3], [1.0, 0.66, 0.36], [0.82, 0.82, 0.26]], 0.055, 20)], b.karet);
  tambah("kipas", [new THREE.TorusGeometry(0.47, 0.02, 8, 40).rotateY(Math.PI / 2).translate(1.12, 1.18, 0), sbX(0.11, 0.1, 1.14, 1.18, 0), sbX(0.04, 0.3, 0.98, 1.18, 0),
    ...Array.from({ length: 7 }, (_, i) => b.kotak(0.02, 0.34, 0.15, 0, 0.26, 0).rotateY(0.4).rotateX((i * Math.PI * 2) / 7).translate(1.12, 1.18, 0))], b.merah);

  // alternator, rumah kopel, dan kotak terminal di ujung -X
  tambah("alternator", [sbX(0.37, 0.62, -1.02, 0.95, 0, 32), ...[-0.3, 0.3].map((z) => b.kotak(0.5, 0.1, 0.1, -1.02, 0.6, z))], b.biru);
  tambah("alternator", [sbX(0.3, 0.09, -1.375, 0.95, 0, 32), sbX(0.4, 0.07, -0.68, 0.95, 0, 32), ...Array.from({ length: 7 }, (_, i) => b.kotak(0.02, 0.2, 0.012, -1.42, 0.95, -0.18 + i * 0.06)), b.kotak(0.34, 0.14, 0.34, -1.02, 1.36, 0)], b.bajaCatTua);
  tambah("panel_kontrol", [b.kotak(0.55, 0.5, 0.22, -1.2, 1.6, 0.56)], b.plastikPutih);
  tambah("panel_kontrol", [b.kotak(0.06, 0.82, 0.06, -1.42, 0.93, 0.56), b.kotak(0.06, 0.82, 0.06, -0.98, 0.93, 0.56), b.kotak(0.24, 0.15, 0.012, -1.28, 1.68, 0.676), ...[0, 1, 2].map((i) => sbZ(0.022, 0.02, -1.33 + i * 0.07, 1.47, 0.676, 12))], b.karet);
  tambah("panel_kontrol", [sbZ(0.045, 0.04, -1.03, 1.6, 0.685)], b.merah);
  tambah("baterai_starter", [0, 1].map((i) => b.kotak(0.3, 0.22, 0.18, 0.62 + i * 0.34, 0.62, 0.55)), b.karet);
  tambah("baterai_starter", [0, 1].flatMap((i) => [-0.09, 0.09].map((d) => b.tabung(0.022, 0.05, 0.62 + i * 0.34 + d, 0.755, 0.55, 10))), b.tembaga);
  tambah("baterai_starter", [b.pipa([[0.53, 0.76, 0.55], [0.2, 0.86, 0.5], [-0.3, 0.7, 0.36]], 0.016, 20, 8)], b.merah);
  pusatkan();

  return { akar, bagian, urai: {
    tangki_bahan_bakar: [0, 0, 0], rangka_dasar: [0, 0.35, 0], peredam_getar: [0, 0.65, 0], blok_mesin: [0, 1.0, 0], kepala_silinder: [0, 1.7, 0],
    sistem_bahan_bakar: [0, 1.0, 1.0], pipa_buang: [0, 1.25, -0.8], turbo: [-0.3, 1.5, -1.3], saringan_udara: [-0.4, 2.0, 0], knalpot: [0, 2.3, -0.7],
    radiator: [1.5, 0.8, 0], kipas: [0.85, 0.8, 0], alternator: [-1.2, 0.8, 0], panel_kontrol: [-1.2, 0.9, 0.9], baterai_starter: [0.4, 0.6, 1.2],
  } };
}
