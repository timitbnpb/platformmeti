/* Wadah BESS 20 kaki berpendingin cairan. Ukuran luar mengikuti lembar data di public/data/alat/wadah-bess.json
   (6058 x 2896 x 2438 mm). Isi digambar untuk penjelasan; sebagian pintu dibuka. Meter, Y ke atas, depan +Z. */
const L = 6.058, T = 2.896, P = 2.438, DASAR = 0.16;

export function buat(THREE, b) {
  const { akar, bagian, tambah, pusatkan } = b.rakit();
  const xs = [-L / 2 + 0.06, L / 2 - 0.06], zs = [-P / 2 + 0.06, P / 2 - 0.06], atas = DASAR + T;

  tambah("pondasi", [-2.6, 0, 2.6].map((x) => b.kotak(0.45, DASAR, P + 0.2, x, DASAR / 2)), b.beton);
  tambah("rangka", [
    ...xs.flatMap((x) => zs.map((z) => b.kotak(0.12, T, 0.12, x, DASAR + T / 2, z))),
    ...[DASAR + 0.07, atas - 0.06].flatMap((y) => [...zs.map((z) => b.kotak(L - 0.24, 0.12, 0.1, 0, y, z)), ...xs.map((x) => b.kotak(0.1, 0.12, P - 0.24, x, y, 0))]),
    b.kotak(L - 0.2, 0.05, P - 0.2, 0, DASAR + 0.1),
  ], b.bajaCatTua);

  // dinding belakang dan ujung bergelombang
  const dinding = [b.kotak(L - 0.24, T - 0.24, 0.03, 0, DASAR + T / 2, -P / 2 + 0.05)];
  for (let i = 0; i < 28; i++) dinding.push(b.kotak(0.09, T - 0.3, 0.03, -2.78 + i * 0.206, DASAR + T / 2, -P / 2 + 0.025));
  for (const x of xs) {
    dinding.push(b.kotak(0.03, T - 0.24, P - 0.24, x, DASAR + T / 2, 0));
    for (let i = 0; i < 10; i++) dinding.push(b.kotak(0.03, T - 0.3, 0.09, x + Math.sign(x) * 0.025, DASAR + T / 2, -0.99 + i * 0.22));
  }
  tambah("dinding", dinding, b.bilah);
  tambah("atap", [b.kotak(L - 0.02, 0.05, P - 0.02, 0, atas + 0.025)], b.bilah);
  tambah("ventilasi_ledak", [-1.9, -0.5, 0.9, 2.2].map((x) => b.kotak(0.75, 0.04, 0.9, x, atas + 0.07, 0)), b.merah);

  // enam rak baterai, delapan modul per rak, di kanan; lemari daya di kiri
  const rakX = Array.from({ length: 6 }, (_, i) => -1.35 + i * 0.75);
  const tiang = [], modul = [], muka = [], bms = [];
  for (const x of rakX) {
    for (const dx of [-0.34, 0.34]) for (const z of [-0.95, 0.75]) tiang.push(b.kotak(0.035, 2.45, 0.035, x + dx, DASAR + 1.35, z));
    for (let j = 0; j < 8; j++) {
      const y = DASAR + 0.3 + j * 0.265;
      tiang.push(b.kotak(0.7, 0.014, 1.68, x, y - 0.122, -0.1));
      modul.push(b.kotak(0.62, 0.225, 1.55, x, y, -0.09));
      muka.push(b.kotak(0.14, 0.028, 0.02, x, y + 0.04, 0.695), b.tabung(0.022, 0.03, x - 0.22, y - 0.03, 0.7, 10));
    }
    bms.push(b.kotak(0.55, 0.2, 0.6, x, DASAR + 2.52, 0.4));
  }
  tambah("rak_baterai", tiang, b.baja);
  tambah("modul_baterai", modul, b.besiInti);
  tambah("modul_baterai", muka, b.tembaga);
  tambah("bms", bms, b.papan);
  tambah("bms", rakX.map((x) => b.kotak(0.3, 0.05, 0.015, x, DASAR + 2.54, 0.71)), b.plastikPutih);

  const px = -2.4;
  tambah("pcs", [0, 1, 2].map((j) => b.kotak(0.95, 0.56, 1.4, px, DASAR + 0.45 + j * 0.62, -0.15)), b.aluminium);
  tambah("pcs", [0, 1, 2].flatMap((j) => Array.from({ length: 6 }, (_, i) => b.kotak(0.6, 0.025, 0.02, px, DASAR + 0.3 + j * 0.62 + i * 0.05, 0.56))), b.karet);
  tambah("sakelar_dc", [b.kotak(0.95, 0.42, 1.2, px, DASAR + 2.37, -0.25)], b.kuning);
  tambah("sakelar_dc", [b.tabung(0.07, 0.05, 0, 0, 0, 16).rotateX(Math.PI / 2).translate(px, DASAR + 2.37, 0.38)], b.merah);
  tambah("sakelar_dc", [0.1, -0.05].map((z) => b.kotak(5.1, 0.035, 0.05, 0.25, DASAR + 2.66, z)), b.tembaga);

  // pendingin cairan: unit dengan kipas di ujung kanan, pipa biru ke tiap rak
  const ux = L / 2 + 0.2;
  tambah("unit_pendingin", [b.kotak(0.34, 1.9, 1.5, ux, DASAR + 1.05, -0.1)], b.aluminium);
  for (const y of [0.6, 1.5]) {
    tambah("unit_pendingin", [new THREE.TorusGeometry(0.34, 0.03, 8, 28).rotateY(Math.PI / 2).translate(ux + 0.18, DASAR + y, -0.1),
      ...[0, 1, 2, 3, 4].map((i) => b.kotak(0.015, 0.3, 0.09, 0, 0.16, 0).rotateX((i * Math.PI * 2) / 5).translate(ux + 0.18, DASAR + y, -0.1))], b.karet);
  }
  const pipa = [b.pipa([[ux, DASAR + 0.14, 0.85], [2.4, DASAR + 0.14, 0.85], [-1.7, DASAR + 0.14, 0.85]], 0.035, 24),
    b.pipa([[ux, DASAR + 0.3, 0.92], [2.4, DASAR + 0.27, 0.92], [-1.7, DASAR + 0.27, 0.92]], 0.035, 24)];
  for (const x of rakX) pipa.push(b.tabung(0.022, 2.1, x + 0.29, DASAR + 1.2, 0.77, 8));
  tambah("pipa_pendingin", pipa, b.biru);

  tambah("pemadam", [b.tabung(0.14, 1.05, -1.81, DASAR + 0.68, 0.9, 18), new THREE.SphereGeometry(0.14, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(-1.81, DASAR + 1.205, 0.9)], b.merah);
  tambah("pemadam", [b.tabung(0.018, 1.45, -1.81, DASAR + 2.03, 0.9, 8), b.kotak(4.3, 0.025, 0.025, 0.3, DASAR + 2.74, 0.9)], b.merah);
  tambah("detektor", rakX.filter((_, i) => i % 2 === 0).map((x) => b.tabung(0.08, 0.05, x + 0.37, DASAR + 2.7, 0.75, 16)), b.plastikPutih);

  // enam daun pintu: dua tertutup, dua dibuka, dua di tengah dilepas supaya isi terlihat
  const lebar = (L - 0.24) / 6, daun = [], gagang = [];
  for (let i = 0; i < 6; i++) {
    if (i === 3 || i === 4) continue;
    // s: sisi engsel (1 kiri, -1 kanan untuk daun paling ujung)
    const s = i === 5 ? -1 : 1, engsel = -L / 2 + 0.12 + (i + (s < 0 ? 1 : 0)) * lebar, buka = i >= 2 ? 1.75 : 0;
    const pasang = (g) => g.rotateY(-s * buka).translate(engsel, 0, P / 2 - 0.02);
    daun.push(pasang(b.kotak(lebar - 0.02, T - 0.28, 0.035, (s * lebar) / 2, DASAR + T / 2, 0)));
    gagang.push(pasang(b.kotak(0.03, 1.6, 0.03, s * lebar * 0.82, DASAR + T / 2, 0.035)));
  }
  tambah("pintu", daun, b.bilah);
  tambah("pintu", gagang, b.baja);
  pusatkan();

  return { akar, bagian, urai: {
    pondasi: [0, 0, 0], rangka: [0, 0, 0], dinding: [0, 0, -1.6], atap: [0, 2.5, 0], ventilasi_ledak: [0, 3.2, 0], pintu: [0, 0, 2.6],
    rak_baterai: [0, 0, 0.5], modul_baterai: [0, 0, 1.6], bms: [0, 1.1, 0.8], pcs: [-1.6, 0, 0.6], sakelar_dc: [-0.9, 1.3, 0.3],
    unit_pendingin: [1.4, 0, 0], pipa_pendingin: [0, -0.02, 2.2], pemadam: [-0.5, 0.3, 2.1], detektor: [0, 1.7, 1.2],
  } };
}
