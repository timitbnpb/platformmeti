/* Kepala sumur panas bumi dengan sumur dalam bak beton (cellar), dua katup utama, pipa alir ke kanan, dan peredam uap kecil di belakang.
   Ukuran digambar untuk penjelasan. Meter, Y ke atas, depan +Z. */
export function buat(THREE, b) {
  const { akar, bagian, tambah, pusatkan } = b.rakit();
  const P = Math.PI * 2, X = Math.PI / 2;
  const silX = (r, t, x, y, z = 0, sisi = 24) => new THREE.CylinderGeometry(r, r, t, sisi).rotateZ(X).translate(x, y, z);
  // flensa berbaut; sumbu "y" atau "x"
  const flensa = (r, x, y, z = 0, sumbu = "y") => {
    const g = [b.tabung(r, 0.07, 0, 0, 0, 24), ...Array.from({ length: 10 }, (_, i) => b.tabung(0.017, 0.11, Math.sin((i * P) / 10) * r * 0.82, 0, Math.cos((i * P) / 10) * r * 0.82, 6))];
    for (const q of g) { if (sumbu === "x") q.rotateZ(X); if (sumbu === "z") q.rotateX(X); q.translate(x, y, z); }
    return g;
  };
  // katup gerbang: badan di (x,y,z), tangkai dan roda putar ke arah +Z
  const katup = (kunci, x, y, z, k, sumbu) => {
    const badan = [new THREE.SphereGeometry(0.19 * k, 24, 16).translate(x, y, z), b.kotak(0.26 * k, 0.26 * k, 0.2 * k, x, y, z),
      new THREE.CylinderGeometry(0.11 * k, 0.14 * k, 0.26 * k, 20).rotateX(X).translate(x, y, z + 0.22 * k),
      ...flensa(0.23 * k, x, y - (sumbu === "y" ? 0.19 * k : 0), z, sumbu).map((g) => (sumbu === "x" ? g.translate(-0.19 * k, 0, 0) : g)),
      ...flensa(0.23 * k, x + (sumbu === "x" ? 0.19 * k : 0), y + (sumbu === "y" ? 0.19 * k : 0), z, sumbu)];
    tambah(kunci, badan, b.bajaCat);
    tambah(kunci, b.tabung(0.022 * k, 0.3 * k, 0, 0, 0, 8).rotateX(X).translate(x, y, z + 0.48 * k), b.perak);
    tambah(kunci, [new THREE.TorusGeometry(0.19 * k, 0.022 * k, 8, 28).translate(x, y, z + 0.62 * k), b.kotak(0.36 * k, 0.03 * k, 0.02 * k, x, y, z + 0.62 * k), b.kotak(0.03 * k, 0.36 * k, 0.02 * k, x, y, z + 0.62 * k)], b.merah);
  };

  tambah("bak_sumur", [b.kotak(2, 0.1, 1.8, 0, 0.05, 0), b.kotak(2, 0.55, 0.14, 0, 0.375, -0.83), b.kotak(0.14, 0.55, 1.52, -0.93, 0.375, 0), b.kotak(0.14, 0.55, 1.52, 0.93, 0.375, 0), b.kotak(2, 0.16, 0.14, 0, 0.18, 0.83)], b.beton);
  tambah("pipa_selubung", [b.tabung(0.36, 0.22, 0, 0.21, 0, 32)], b.besiInti);
  tambah("pipa_selubung", [b.tabung(0.27, 0.34, 0, 0.27, 0, 32), b.tabung(0.2, 0.5, 0, 0.35, 0, 32)], b.baja);
  tambah("kepala_selubung", [b.tabung(0.24, 0.24, 0, 0.66, 0, 28), ...flensa(0.34, 0, 0.56), ...flensa(0.34, 0, 0.8)], b.bajaCatTua);
  tambah("spul_ekspansi", [b.tabung(0.19, 0.3, 0, 0.98, 0, 28), ...flensa(0.31, 0, 0.87), ...flensa(0.29, 0, 1.11)], b.bajaCat);
  for (const s of [-1, 1]) {
    tambah("katup_samping", [silX(0.06, 0.3, s * 0.34, 0.68), silX(0.09, 0.17, s * 0.53, 0.68), ...flensa(0.11, s * 0.43, 0.68, 0, "x"), ...flensa(0.11, s * 0.63, 0.68, 0, "x")], b.bajaCat);
    tambah("katup_samping", [new THREE.TorusGeometry(0.09, 0.014, 8, 20).translate(s * 0.53, 0.68, 0.23), b.tabung(0.012, 0.2, 0, 0, 0, 8).rotateX(X).translate(s * 0.53, 0.68, 0.13)], b.merah);
  }
  katup("katup_induk", 0, 1.38, 0, 1.15, "y");
  katup("katup_operasi", 0, 1.9, 0, 1, "y");
  tambah("sambungan_t", [b.tabung(0.16, 0.34, 0, 2.3, 0, 24), silX(0.14, 0.36, 0.2, 2.3), ...flensa(0.25, 0, 2.15), ...flensa(0.25, 0, 2.46), ...flensa(0.22, 0.4, 2.3, 0, "x")], b.bajaCat);
  katup("katup_atas", 0, 2.65, 0, 0.65, "y");
  tambah("manometer", [b.tabung(0.018, 0.18, 0, 2.86, 0, 8), new THREE.CylinderGeometry(0.1, 0.1, 0.05, 24).rotateX(X).translate(0, 3.04, 0)], b.baja);
  tambah("manometer", [new THREE.CylinderGeometry(0.082, 0.082, 0.012, 24).rotateX(X).translate(0, 3.04, 0.031)], b.plastikPutih);
  tambah("manometer", [b.kotak(0.008, 0.075, 0.006, 0, 0.025, 0).rotateZ(-0.8).translate(0, 3.04, 0.042)], b.karet);

  tambah("pipa_alir", [silX(0.13, 0.5, 0.65, 2.3), b.pipa([[1.45, 2.3, 0], [2.1, 2.3, 0], [2.45, 2.2, 0], [2.55, 1.7, 0], [2.65, 1.2, 0], [3.0, 1.1, 0], [3.9, 1.1, 0]], 0.13, 56, 16), ...flensa(0.22, 3.2, 1.1, 0, "x"), new THREE.ConeGeometry(0.24, 0.38, 20).rotateZ(-X).translate(4.05, 1.1, 0)], b.aluminium); // ujung berpanah: terus ke pemisah
  tambah("pipa_alir", [b.kotak(0.09, 0.95, 0.09, 2.95, 0.53, 0), b.kotak(0.34, 0.1, 0.34, 2.95, 0.05, 0)], b.baja);
  tambah("katup_kendali", [silX(0.19, 0.3, 1.18, 2.3), ...flensa(0.26, 0.95, 2.3, 0, "x"), ...flensa(0.26, 1.41, 2.3, 0, "x")], b.biru);
  tambah("katup_kendali", [b.tabung(0.05, 0.22, 1.18, 2.57, 0, 12), new THREE.SphereGeometry(0.2, 24, 12).scale(1, 0.55, 1).translate(1.18, 2.78, 0)], b.kuning);
  tambah("pipa_pintas", [b.pipa([[0.62, 2.42, 0], [0.7, 2.68, 0], [0.9, 2.75, -0.25], [1.55, 2.72, -0.3], [1.72, 2.4, -0.1], [1.75, 2.34, 0]], 0.035), new THREE.SphereGeometry(0.075, 16, 10).translate(0.95, 2.74, -0.26)], b.tembaga);
  // cabang buang dari pipa pintas ke peredam, di belakang pipa produksi
  tambah("pipa_pintas", b.pipa([[1.55, 2.72, -0.3], [1.85, 2.62, -0.6], [1.95, 1.6, -0.9], [2.0, 0.85, -1.15], [2.3, 0.75, -1.35]], 0.035, 48), b.tembaga);
  tambah("peredam_uap", [b.tabung(0.45, 1.3, 2.35, 0.75, -1.35, 32), b.tabung(0.5, 0.08, 2.35, 0.1, -1.35, 32), b.tabung(0.5, 0.06, 2.35, 1.42, -1.35, 32), b.tabung(0.22, 0.8, 2.35, 1.83, -1.35, 24)], b.bajaCatTua);
  tambah("peredam_uap", [b.tabung(0.26, 0.06, 2.35, 2.25, -1.35, 24)], b.baja);

  pusatkan();
  return { akar, bagian, urai: {
    bak_sumur: [0, 0, 0], pipa_selubung: [0, 0.15, 0], kepala_selubung: [0, 0.5, 0], katup_samping: [0, 0.5, 0.75], spul_ekspansi: [0, 0.8, 0],
    katup_induk: [0, 1.15, 0], katup_operasi: [0, 1.5, 0], sambungan_t: [0, 1.85, 0], katup_atas: [0, 2.2, 0], manometer: [0, 2.6, 0],
    katup_kendali: [0.55, 1.85, 0], pipa_pintas: [0.6, 2.4, -0.4], pipa_alir: [1.0, 1.4, 0], peredam_uap: [0.8, 0, -1.0],
  } };
}
