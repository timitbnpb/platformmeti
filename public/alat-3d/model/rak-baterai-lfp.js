/* Dua rak baterai LFP berpendingin cairan dengan PCS di sampingnya. Satu modul ditarik keluar dan dibuka supaya selnya terlihat.
   Ukuran PCS mengikuti lembar data SC1725UD (1080 x 2400 x 1400 mm). Meter, Y ke atas, depan +Z. */
const DASAR = 0.14, RAK = [-1.25, -0.35], Z = 0;

export function buat(THREE, b) {
  const { akar, bagian, tambah, pusatkan } = b.rakit();
  tambah("alas", [b.kotak(3.9, DASAR, 2.2, 0.15, DASAR / 2, 0.15)], b.beton);
  tambah("rak", RAK.flatMap((x) => [-0.39, 0.39].flatMap((dx) => [-0.45, 0.45].map((z) => b.kotak(0.05, 2.3, 0.05, x + dx, DASAR + 1.15, z)))
    .concat(Array.from({ length: 9 }, (_, i) => b.kotak(0.8, 0.02, 0.92, x, DASAR + 0.1 + i * 0.23, Z)))), b.bajaCatTua);
  const modul = [], gagang = [];
  RAK.forEach((x, r) => { for (let i = 0; i < 8; i++) {
    if (r === 1 && i === 2) continue; // tempat modul yang ditarik
    const y = DASAR + 0.21 + i * 0.23;
    modul.push(b.kotak(0.72, 0.19, 0.84, x, y, 0));
    gagang.push(b.kotak(0.16, 0.03, 0.03, x, y, 0.45));
  } });
  const y2 = DASAR + 0.21 + 2 * 0.23, mz = 1.0; // modul terbuka
  modul.push(b.kotak(0.72, 0.02, 0.84, RAK[1], y2 - 0.09, mz), ...[-0.355, 0.355].map((dx) => b.kotak(0.015, 0.19, 0.84, RAK[1] + dx, y2, mz)), ...[-0.41, 0.41].map((dz) => b.kotak(0.72, 0.19, 0.015, RAK[1], y2, mz + dz)));
  tambah("modul", modul, b.aluminium);
  tambah("modul", gagang, b.karet);
  const sel = [], rel = [];
  for (let i = 0; i < 2; i++) for (let j = 0; j < 8; j++) {
    const x = RAK[1] - 0.17 + i * 0.34, z = mz - 0.34 + j * 0.097;
    sel.push(b.kotak(0.29, 0.16, 0.08, x, y2 + 0.01, z));
    rel.push(...[-0.09, 0.09].map((dx) => b.kotak(0.05, 0.02, 0.05, x + dx, y2 + 0.1, z)));
  }
  tambah("sel", sel, b.biru);
  tambah("sel", rel, b.tembaga);
  tambah("bms", RAK.flatMap((x) => [b.kotak(0.72, 0.18, 0.84, x, DASAR + 2.08, 0)]), b.papan);
  tambah("bms", RAK.flatMap((x) => [-0.2, -0.08, 0.04, 0.16].map((dx) => b.kotak(0.05, 0.04, 0.02, x + dx, DASAR + 2.08, 0.43))), b.api);
  tambah("kotak_dc", RAK.map((x) => b.kotak(0.6, 0.14, 0.7, x, DASAR + 2.34, -0.05)), b.kuning);
  tambah("kotak_dc", RAK.map((x) => b.tabung(0.05, 0.06, 0, 0, 0, 16).rotateX(Math.PI / 2).translate(x + 0.15, DASAR + 2.34, 0.33)), b.merah);
  tambah("kabel_dc", [-0.07, 0.07].map((d) => b.pipa([[RAK[0], DASAR + 2.44 + d / 3, -0.2 + d], [RAK[1], DASAR + 2.52 + d / 3, -0.2 + d], [0.35, DASAR + 2.62, -0.2 + d], [1.15, DASAR + 2.44, -0.15 + d]], 0.028, 40, 8)), b.merah);
  tambah("pendingin", [...RAK.flatMap((x) => [-0.3, 0.3].map((dx) => b.pipa([[x + dx, DASAR + 0.1, -0.52], [x + dx, DASAR + 1.95, -0.52]], 0.028, 2, 8))), ...[0.1, 1.95].map((y) => b.pipa([[-2.05, DASAR + y, -0.54], [RAK[1] + 0.3, DASAR + y, -0.54]], 0.035, 2, 8))], b.airJernih);
  tambah("pendingin", [b.kotak(0.34, 0.8, 0.7, -2.0, DASAR + 0.4, -0.25)], b.plastikPutih);
  tambah("detektor", RAK.map((x) => b.tabung(0.09, 0.06, x - 0.2, DASAR + 2.44, 0.25, 16)), b.merah);
  // PCS
  tambah("pcs", [b.kotak(1.08, 2.4, 1.4, 1.35, DASAR + 1.2, -0.05)], b.plastikPutih);
  tambah("pcs", [b.kotak(0.012, 2.2, 0.012, 1.35, DASAR + 1.2, 0.656), ...Array.from({ length: 9 }, (_, i) => b.kotak(0.4, 0.025, 0.015, 1.07, DASAR + 0.3 + i * 0.07, 0.66)), b.kotak(0.3, 0.2, 0.02, 1.62, DASAR + 1.6, 0.66)], b.karet);
  tambah("sambungan_ac", [-0.15, 0, 0.15].map((d) => b.pipa([[1.89, DASAR + 0.6, d - 0.1], [2.05, DASAR + 0.5, d - 0.1], [2.1, 0.02 + DASAR, d - 0.1]], 0.04, 16, 8)), b.karet);

  pusatkan();
  return { akar, bagian, urai: {
    alas: [0, 0, 0], rak: [0, 0, 0], modul: [0, 0, 1.3], sel: [0, 0.9, 1.6], bms: [0, 0.6, 0.9], kotak_dc: [0, 1.1, 0.4], kabel_dc: [0, 1.6, 0],
    pendingin: [-0.5, 0.2, -1.3], detektor: [0, 1.9, 0.8], pcs: [1.5, 0, 0], sambungan_ac: [2.3, 0, 0],
  } };
}
