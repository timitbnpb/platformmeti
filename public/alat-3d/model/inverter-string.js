/* Inverter string tiga fasa kelas 125 kW di dinding rangka. Ukuran badan mengikuti lembar data di data/alat/inverter-string.json
   (1020 x 795 x 360 mm); tata letak isi disederhanakan. Meter, Y ke atas, depan +Z. */
const L = 1.02, T = 0.795, D = 0.36, Y = 1.05; // Y = tengah badan

export function buat(THREE, b) {
  const { akar, bagian, tambah, pusatkan } = b.rakit();
  const bawah = Y - T / 2, atas = Y + T / 2;

  tambah("rangka_dudukan", [...[-0.42, 0.42].map((x) => b.kotak(0.06, 1.62, 0.05, x, 0.81, -0.22)), ...[0.56, 0.78, 1.32].map((y) => b.kotak(0.96, 0.045, 0.03, 0, y, -0.18))], b.baja);
  tambah("rangka_dudukan", [-0.42, 0.42].map((x) => b.kotak(0.24, 0.09, 0.3, x, 0.045, -0.22)), b.beton);
  tambah("atap_pelindung", [b.kotak(L + 0.16, 0.018, 0.56, 0, 0, 0).rotateX(0.13).translate(0, 1.63, -0.02)], b.bajaCatTua);

  const sirip = [];
  for (let i = 0; i < 30; i++) sirip.push(b.kotak(0.008, T - 0.12, 0.11, -0.45 + i * 0.031, Y + 0.02, -0.085));
  tambah("sirip_pendingin", sirip, b.aluminium);

  const d = 0.014;
  tambah("badan", [
    b.kotak(L, T, d, 0, Y, -0.02), b.kotak(d, T, 0.19, -L / 2 + d / 2, Y, 0.082), b.kotak(d, T, 0.19, L / 2 - d / 2, Y, 0.082),
    b.kotak(L, d, 0.19, 0, atas - d / 2, 0.082), b.kotak(L, d, 0.19, 0, bawah + d / 2, 0.082),
  ], b.plastikPutih);

  const kipas = [-0.3, 0, 0.3];
  tambah("kipas", kipas.flatMap((x) => [
    new THREE.TorusGeometry(0.085, 0.012, 8, 24).rotateX(Math.PI / 2).translate(x, bawah + 0.04, -0.1),
    b.tabung(0.028, 0.035, x, bawah + 0.04, -0.1),
    ...Array.from({ length: 7 }, (_, i) => b.kotak(0.05, 0.004, 0.032).rotateX(0.5).translate(0.048, 0, 0).rotateY((i * Math.PI * 2) / 7).translate(x, bawah + 0.04, -0.1)),
  ]), b.karet);

  tambah("papan_daya", b.kotak(0.9, 0.4, 0.012, 0, Y - 0.13, 0.0), b.papan);
  tambah("modul_saklar", [-0.3, -0.1, 0.1, 0.3].map((x) => b.kotak(0.14, 0.085, 0.035, x, Y - 0.06, 0.025)), b.karet);
  const kapasitor = [];
  for (let i = 0; i < 9; i++) kapasitor.push(b.tabung(0.034, 0.09, 0, 0, 0, 18).rotateX(Math.PI / 2).translate(-0.34 + i * 0.085, Y - 0.22, 0.055));
  tambah("kapasitor", kapasitor, b.biru);
  tambah("induktor", [-0.3, -0.1, 0.1, 0.3].flatMap((x) => [0, 1, 2].map((i) => new THREE.TorusGeometry(0.05, 0.02, 10, 24).translate(x, Y + 0.17, 0.012 + i * 0.022))), b.tembaga);
  tambah("papan_kendali", b.kotak(0.34, 0.13, 0.01, 0.22, Y + 0.3, 0.07), b.papan);
  tambah("papan_kendali", [...Array.from({ length: 8 }, (_, i) => b.kotak(0.028, 0.028, 0.012, 0.1 + (i % 4) * 0.075, Y + 0.27 + Math.floor(i / 4) * 0.055, 0.081))], b.karet);

  tambah("penutup_depan", [b.kotak(L - 0.01, T - 0.01, 0.018, 0, Y, D / 2 - 0.004), b.kotak(L - 0.14, T - 0.2, 0.012, 0, Y + 0.03, D / 2 + 0.01)], b.plastikPutih);
  tambah("penutup_depan", [...[-1, 1].flatMap((x) => [-1, 1].map((y) => b.tabung(0.012, 0.01, 0, 0, 0, 10).rotateX(Math.PI / 2).translate(x * (L / 2 - 0.035), Y + y * (T / 2 - 0.035), D / 2 + 0.008)))], b.baja);
  tambah("indikator", b.kotak(0.24, 0.07, 0.008, 0, Y + 0.2, D / 2 + 0.019), b.karet);
  tambah("indikator", [-0.07, -0.02, 0.03].map((x) => b.kotak(0.022, 0.012, 0.004, x, Y + 0.2, D / 2 + 0.024)), b.api);

  tambah("sakelar_dc", [-0.36, -0.24].map((x) => b.tabung(0.042, 0.035, x, bawah - 0.016, 0.09, 20)), b.kuning);
  tambah("sakelar_dc", [-0.36, -0.24].map((x) => b.kotak(0.022, 0.028, 0.08, x, bawah - 0.045, 0.09)), b.merah);
  const colok = [], kabelDc = [];
  for (let i = 0; i < 12; i++) for (const [z, dx] of [[0.02, 0], [0.095, 0.014]]) {
    const x = -0.13 + i * 0.032 + dx;
    colok.push(b.tabung(0.011, 0.07, x, bawah - 0.035, z, 10), b.tabung(0.014, 0.018, x, bawah - 0.02, z, 6));
    kabelDc.push(b.pipa([[x, bawah - 0.07, z], [x, bawah - 0.2, z - 0.02], [x - 0.1, 0.6, -0.14], [-0.4, 0.45, -0.17], [-0.42, 0.04, -0.14]], 0.005, 20, 5));
  }
  tambah("konektor_dc", colok, b.karet);
  tambah("kabel_dc", kabelDc, b.karet);
  tambah("kabel_ac", [b.pipa([[0.38, bawah - 0.04, 0.06], [0.39, bawah - 0.25, 0.02], [0.42, 0.4, -0.12], [0.42, 0.04, -0.14]], 0.032)], b.karet);
  tambah("kabel_ac", [b.tabung(0.048, 0.05, 0.38, bawah - 0.022, 0.06, 8)], b.baja);

  pusatkan();
  return { akar, bagian, urai: {
    rangka_dudukan: [0, 0, -0.45], atap_pelindung: [0, 0.45, -0.2], sirip_pendingin: [0, 0, -0.25], kipas: [0, -0.2, -0.25], badan: [0, 0, 0],
    papan_daya: [0, 0, 0.3], modul_saklar: [0, 0, 0.48], kapasitor: [0, -0.05, 0.62], induktor: [0, 0.05, 0.62], papan_kendali: [0.15, 0.1, 0.55],
    penutup_depan: [0, 0.1, 1.05], indikator: [0, 0.1, 1.2], sakelar_dc: [-0.15, -0.22, 0.1], konektor_dc: [0, -0.2, 0.1], kabel_dc: [0, -0.3, 0.25], kabel_ac: [0.3, -0.2, 0.1],
  } };
}
