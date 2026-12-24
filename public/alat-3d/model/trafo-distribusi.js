/* Trafo distribusi tiga fasa terendam minyak, 20 kV ke 400 V, jenis berkonservator. Proporsi digambar untuk penjelasan:
   ukuran per daya belum ada datanya. Meter, Y ke atas, depan (sisi tegangan rendah) +Z. */
const L = 1.1, T = 0.82, P = 0.56, DASAR = 0.12;
const FASA = [-0.33, 0, 0.33];

export function buat(THREE, b) {
  const akar = new THREE.Group(), bagian = {};
  const tambah = (kunci, geo, m) => {
    const g = bagian[kunci] ?? (bagian[kunci] = new THREE.Group());
    g.add(b.gabung(geo, m)); akar.add(g);
  };
  const atas = DASAR + T;

  tambah("rel_dudukan", [-0.38, 0.38].flatMap((x) => [b.kotak(0.09, 0.02, P + 0.34, x, DASAR - 0.01, 0), b.kotak(0.012, DASAR - 0.02, P + 0.34, x, (DASAR - 0.02) / 2, 0), b.kotak(0.09, 0.012, P + 0.34, x, 0.006, 0)]), b.baja);

  const d = 0.012;
  tambah("tangki", [
    b.kotak(L, d, P, 0, DASAR + d / 2), b.kotak(L, T, d, 0, DASAR + T / 2, P / 2), b.kotak(L, T, d, 0, DASAR + T / 2, -P / 2),
    b.kotak(d, T, P, -L / 2, DASAR + T / 2), b.kotak(d, T, P, L / 2, DASAR + T / 2),
    ...[0.04, T - 0.04].flatMap((y) => [b.kotak(L + 0.05, 0.035, 0.025, 0, DASAR + y, P / 2 + 0.01), b.kotak(L + 0.05, 0.035, 0.025, 0, DASAR + y, -P / 2 - 0.01)]),
  ], b.bajaCat);

  const sirip = [];
  for (const sisi of [-1, 1]) for (let i = 0; i < 14; i++) sirip.push(b.kotak(0.012, T * 0.68, 0.14, -0.455 + i * 0.07, DASAR + T * 0.48, sisi * (P / 2 + 0.09)));
  tambah("sirip", sirip, b.bajaCatTua);

  const baut = [];
  for (const z of [-P / 2 - 0.015, P / 2 + 0.015]) for (let i = 0; i < 12; i++) baut.push(b.tabung(0.009, 0.014, -0.55 + i * 0.1, atas + 0.037, z, 8));
  tambah("tutup", [b.kotak(L + 0.08, 0.03, P + 0.08, 0, atas + 0.015), ...baut], b.bajaCat);

  // bagian aktif: inti tiga kaki, kumparan tegangan rendah di dalam, tegangan menengah di luar
  tambah("inti", [...FASA.map((x) => b.kotak(0.09, 0.5, 0.11, x, DASAR + 0.37, 0)), b.kotak(0.84, 0.1, 0.11, 0, DASAR + 0.1, 0), b.kotak(0.84, 0.1, 0.11, 0, DASAR + 0.67, 0)], b.besiInti);
  const cincin = (r1, r2, t, x) => new THREE.LatheGeometry([[r1, -t / 2], [r2, -t / 2], [r2, t / 2], [r1, t / 2], [r1, -t / 2]].map((p) => new THREE.Vector2(...p)), 28).toNonIndexed().translate(x, DASAR + 0.385, 0);
  const rataNormal = (g) => (g.computeVertexNormals(), g);
  tambah("kumparan_tr", FASA.map((x) => rataNormal(cincin(0.08, 0.108, 0.42, x))), b.kertas);
  tambah("kumparan_tm", FASA.flatMap((x) => Array.from({ length: 9 }, (_, i) => rataNormal(cincin(0.118, 0.156, 0.038, x)).translate(0, (i - 4) * 0.047, 0))), b.tembaga);

  tambah("minyak", [b.kotak(L - 0.03, T - 0.07, P - 0.03, 0, DASAR + (T - 0.07) / 2 + 0.014, 0)], b.minyak);

  // bushing: isolator porselen bersirip + batang konduktor + klem
  const isolator = (tinggi, r, sirip_, x, z) => {
    const titik = [new THREE.Vector2(r * 0.9, 0)];
    for (let i = 0; i < sirip_; i++) { const y = 0.02 + (i / sirip_) * (tinggi - 0.04), h = (tinggi - 0.04) / sirip_; titik.push(new THREE.Vector2(r * 0.55, y), new THREE.Vector2(r, y + h * 0.35), new THREE.Vector2(r * 0.55, y + h * 0.75)); }
    titik.push(new THREE.Vector2(r * 0.45, tinggi), new THREE.Vector2(0, tinggi));
    return new THREE.LatheGeometry(titik, 18).translate(x, atas + 0.03, z);
  };
  const tm = [-0.3, 0, 0.3], tr = [-0.3, -0.1, 0.1, 0.3];
  tambah("bushing_tm", tm.map((x) => isolator(0.3, 0.062, 6, x, -0.13)), b.porselen);
  tambah("bushing_tm", tm.flatMap((x) => [b.tabung(0.011, 0.09, x, atas + 0.36, -0.13, 10), b.kotak(0.05, 0.02, 0.025, x, atas + 0.4, -0.13)]), b.tembaga);
  tambah("bushing_tr", tr.map((x) => isolator(0.12, 0.045, 2, x, 0.16)), b.porselen);
  tambah("bushing_tr", tr.flatMap((x) => [b.tabung(0.016, 0.07, x, atas + 0.17, 0.16, 10), b.kotak(0.04, 0.05, 0.018, x, atas + 0.22, 0.16)]), b.tembaga);

  tambah("sadapan", [b.tabung(0.04, 0.035, 0.46, atas + 0.05, 0.12), b.kotak(0.1, 0.018, 0.022, 0.46, atas + 0.077, 0.12)], b.kuning);

  const kx = L / 2 - 0.02, ky = atas + 0.3;
  tambah("konservator", [
    b.tabung(0.095, 0.44, 0, 0, 0, 24).rotateX(Math.PI / 2).translate(kx, ky, -0.02),
    b.kotak(0.04, 0.2, 0.05, kx, atas + 0.13, -0.16), b.kotak(0.04, 0.2, 0.05, kx, atas + 0.13, 0.12),
    b.tabung(0.02, 0.2, kx - 0.11, atas + 0.11, -0.02), b.tabung(0.02, 0.13, 0, 0, 0).rotateZ(Math.PI / 2).translate(kx - 0.06, atas + 0.21, -0.02),
  ], b.bajaCat);
  tambah("penunjuk_minyak", [b.tabung(0.045, 0.014, 0, 0, 0, 20).rotateX(Math.PI / 2).translate(kx, ky, 0.207)], b.plastikPutih);
  tambah("penunjuk_minyak", [b.kotak(0.006, 0.04, 0.004, kx, ky + 0.014, 0.217)], b.karet);

  const nx = L / 2 + 0.14;
  tambah("pernapasan", [b.tabung(0.04, 0.16, nx, atas + 0.04, -0.02)], b.biru);
  tambah("pernapasan", [
    b.tabung(0.048, 0.025, nx, atas + 0.132, -0.02), b.tabung(0.048, 0.025, nx, atas - 0.052, -0.02),
    b.tabung(0.012, 0.13, nx, atas + 0.21, -0.02, 8), b.tabung(0.012, 0.11, 0, 0, 0, 8).rotateZ(Math.PI / 2).translate(nx - 0.055, atas + 0.275, -0.02),
  ], b.baja);

  tambah("terminal_bumi", [b.kotak(0.025, 0.08, 0.06, -L / 2 - 0.02, DASAR + 0.1, 0.18), b.tabung(0.016, 0.03, 0, 0, 0, 8).rotateZ(Math.PI / 2).translate(-L / 2 - 0.045, DASAR + 0.1, 0.18)], b.tembaga);

  return { akar, bagian, urai: {
    rel_dudukan: [0, 0, 0], tangki: [0, 0, 0], sirip: [0, 0, 0], terminal_bumi: [-0.25, 0, 0], minyak: [0, 0, 0],
    inti: [0, 0.95, 0], kumparan_tr: [0, 0.95, 0.4], kumparan_tm: [0, 0.95, 0.85], tutup: [0, 1.55, 0],
    bushing_tm: [0, 1.9, 0], bushing_tr: [0, 1.9, 0], sadapan: [0, 1.85, 0], konservator: [0.3, 1.65, 0], penunjuk_minyak: [0.3, 1.65, 0.25], pernapasan: [0.55, 1.65, 0],
  } };
}
