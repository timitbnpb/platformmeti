/* Modul surya kaca ganda, 132 setengah sel, di atas penyangga. Ukuran mengikuti lembar data di public/data/alat/modul-surya.json
   (2382 x 1134 x 30 mm). Tebal lapisan dibesarkan agar terlihat. Meter, Y ke atas, depan +Z. */
const L = 1.134, T = 2.382, MIRING = Math.PI / 6, TENGAH = 1.42;

export function buat(THREE, b) {
  const akar = new THREE.Group(), bagian = {};
  const pasang = new THREE.Matrix4().makeTranslation(0, TENGAH, 0).multiply(new THREE.Matrix4().makeRotationX(-MIRING));
  // panel dirakit tegak di bidang XY lalu dimiringkan; z = arah tebal
  const tambah = (kunci, geo, m, miring = true) => {
    const g = bagian[kunci] ?? (bagian[kunci] = new THREE.Group());
    if (miring) for (const x of geo) x.applyMatrix4(pasang);
    g.add(b.gabung(geo, m)); akar.add(g);
  };

  const s = 0.028;
  tambah("bingkai", [
    b.kotak(s, T, 0.036, -L / 2 + s / 2), b.kotak(s, T, 0.036, L / 2 - s / 2),
    b.kotak(L - 2 * s, s, 0.036, 0, T / 2 - s / 2), b.kotak(L - 2 * s, s, 0.036, 0, -T / 2 + s / 2),
  ], b.aluminium);
  const lapis = (z, tebal) => [b.kotak(L - 2 * s, T - 2 * s, tebal, 0, 0, z)];
  tambah("kaca_depan", lapis(0.014, 0.005), b.kaca);
  tambah("perekat_depan", lapis(0.008, 0.004), b.perekat);
  tambah("perekat_belakang", lapis(-0.006, 0.004), b.perekat);
  tambah("kaca_belakang", lapis(-0.012, 0.005), b.kaca);

  // 6 kolom x 22 baris setengah sel, dengan celah tengah antara dua paruh
  const kolom = 6, baris = 11, lebar = (L - 2 * s - 0.03) / kolom, tinggi = (T - 2 * s - 0.07) / (baris * 2);
  const sel = [], pita = [];
  for (let i = 0; i < kolom; i++) {
    const x = (i - (kolom - 1) / 2) * lebar;
    for (const paruh of [-1, 1]) {
      for (let j = 0; j < baris; j++) sel.push(b.kotak(lebar - 0.005, tinggi - 0.004, 0.003, x, paruh * (0.016 + (j + 0.5) * tinggi), 0));
      for (let n = 0; n < 8; n++) pita.push(b.kotak(0.0018, baris * tinggi, 0.001, x - lebar / 2 + (n + 1) * lebar / 9, paruh * (0.016 + baris * tinggi / 2), 0.0028));
    }
  }
  tambah("sel", sel, b.selSurya);
  tambah("pita_logam", pita, b.perak);

  const kotakX = [-0.36, 0, 0.36];
  tambah("kotak_sambung", kotakX.map((x) => b.kotak(0.09, 0.07, 0.024, x, 0, -0.028)), b.karet);
  const kabel = [], colok = [];
  for (const sisi of [-1, 1]) {
    const lintasan = new THREE.CatmullRomCurve3([[sisi * 0.36, 0, -0.04], [sisi * 0.42, -0.1, -0.055], [sisi * 0.3, -0.32, -0.05], [sisi * 0.16, -0.42, -0.05]].map((p) => new THREE.Vector3(...p)));
    kabel.push(new THREE.TubeGeometry(lintasan, 24, 0.006, 8));
    colok.push(b.tabung(0.013, 0.08).rotateZ(Math.PI / 2).translate(sisi * 0.12, -0.42, -0.05));
  }
  tambah("kabel_konektor", [...kabel, ...colok], b.karet);

  // penyangga: dua rel di belakang panel, kaki tegak, dan tapak beton
  const titik = (y, z) => new THREE.Vector3(0, y, z).applyMatrix4(pasang);
  const rel = [-0.6, 0.6].map((y) => b.kotak(L + 0.12, 0.045, 0.04, 0, y, -0.06));
  const rangka = [], tapak = [];
  for (const x of [-0.42, 0.42]) {
    rangka.push(b.kotak(0.045, 1.55, 0.04, x, 0, -0.1).applyMatrix4(pasang));
    for (const y of [-0.6, 0.6]) {
      const p = titik(y, -0.12);
      rangka.push(b.kotak(0.05, p.y, 0.05, x, p.y / 2, p.z));
      tapak.push(b.kotak(0.2, 0.08, 0.2, x, 0.04, p.z));
    }
  }
  for (const x of rel) x.applyMatrix4(pasang);
  tambah("penyangga", [...rel, ...rangka], b.baja, false);
  tambah("penyangga", tapak, b.beton, false);

  const n = (d) => [0, d * Math.sin(MIRING), d * Math.cos(MIRING)];
  return { akar, bagian, urai: {
    bingkai: n(0.95), kaca_depan: n(0.68), perekat_depan: n(0.48), pita_logam: n(0.3), sel: n(0.16), perekat_belakang: n(-0.04),
    kaca_belakang: n(-0.24), kotak_sambung: n(-0.46), kabel_konektor: n(-0.66), penyangga: [0, 0, -0.85],
  } };
}
