/* Trafo daya tiga fasa terendam minyak di gardu induk, dengan radiator berkipas, konservator, dan pengubah sadapan.
   Proporsi digambar untuk penjelasan. Meter, Y ke atas, depan (sisi tegangan rendah) +Z. */
const L = 4.2, T = 2.4, P = 1.7, DASAR = 0.55;
const FASA = [-1.2, 0, 1.2];

export function buat(THREE, b) {
  const { akar, bagian, tambah, pusatkan } = b.rakit();
  const atas = DASAR + T, sb = (r, t, x, y, z, n = 20) => b.tabung(r, t, x, y, z, n);
  const sbX = (r, t, x, y, z, n = 20) => b.tabung(r, t, 0, 0, 0, n).rotateZ(Math.PI / 2).translate(x, y, z);
  const sbZ = (r, t, x, y, z, n = 20) => b.tabung(r, t, 0, 0, 0, n).rotateX(Math.PI / 2).translate(x, y, z);

  // bak penampung minyak dan dua rel
  tambah("bak_penampung", [b.kotak(6.4, 0.08, 4.4, 0, 0.04, 0), ...[-2.15, 2.15].map((z) => b.kotak(6.4, 0.16, 0.12, 0, 0.16, z)), ...[-3.14, 3.14].map((x) => b.kotak(0.12, 0.16, 4.18, x, 0.16, 0))], b.beton);
  tambah("rel_roda", [-0.6, 0.6].flatMap((z) => [b.kotak(5.2, 0.07, 0.12, 0, 0.115, z)]), b.besiInti);
  tambah("rel_roda", [-1.6, 1.6].flatMap((x) => [-0.6, 0.6].flatMap((z) => [sbZ(0.16, 0.1, x, 0.31, z, 24), b.kotak(0.28, 0.18, 0.2, x, DASAR - 0.09, z)])), b.baja);

  const d = 0.03;
  tambah("tangki", [
    b.kotak(L, d, P, 0, DASAR + d / 2), b.kotak(L, T, d, 0, DASAR + T / 2, P / 2), b.kotak(L, T, d, 0, DASAR + T / 2, -P / 2),
    b.kotak(d, T, P, -L / 2, DASAR + T / 2), b.kotak(d, T, P, L / 2, DASAR + T / 2),
    ...[-1.75, -0.6, 0.6, 1.75].flatMap((x) => [b.kotak(0.08, T - 0.1, 0.07, x, DASAR + T / 2, P / 2 + 0.04), b.kotak(0.08, T - 0.1, 0.07, x, DASAR + T / 2, -P / 2 - 0.04)]),
    b.kotak(L + 0.08, 0.08, P + 0.08, 0, atas - 0.04),
  ], b.bajaCat);
  const baut = [];
  for (const z of [-P / 2 - 0.04, P / 2 + 0.04]) for (let i = 0; i < 22; i++) baut.push(sb(0.025, 0.04, -2.05 + i * 0.195, atas + 0.11, z, 8));
  tambah("tutup", [b.kotak(L + 0.16, 0.09, P + 0.16, 0, atas + 0.045), ...baut], b.bajaCat);

  // radiator panel di kedua ujung, dengan kipas di sisi luarnya
  const radiator = [], pipaRad = [], rumah = [], baling = [];
  for (const s of [-1, 1]) {
    const x = s * (L / 2 + 0.42);
    for (let i = 0; i < 15; i++) radiator.push(b.kotak(0.55, 1.75, 0.035, x, DASAR + 1.3, -0.77 + i * 0.11));
    for (const y of [0.45, 2.15]) pipaRad.push(sbZ(0.08, 1.66, x, DASAR + y, 0), sbX(0.08, 0.5, s * (L / 2 + 0.2), DASAR + y, 0));
    for (const z of [-0.42, 0.42]) {
      const fx = x + s * 0.36, fy = DASAR + 0.95;
      rumah.push(new THREE.TorusGeometry(0.33, 0.035, 8, 28).rotateY(Math.PI / 2).translate(fx, fy, z), sbX(0.08, 0.14, fx, fy, z, 14), sbX(0.025, 0.1, fx - s * 0.07, fy, z, 8));
      for (let i = 0; i < 5; i++) baling.push(b.kotak(0.012, 0.22, 0.12, 0, 0.18, 0).rotateY(0.35).rotateX((i * Math.PI * 2) / 5).translate(fx, fy, z));
    }
  }
  tambah("radiator", [...radiator, ...pipaRad], b.bajaCatTua);
  tambah("kipas", [...rumah, ...baling], b.karet);

  tambah("inti", [...FASA.map((x) => b.kotak(0.34, 1.6, 0.4, x, DASAR + 1.15, 0)), ...[0.25, 2.05].map((y) => b.kotak(3.2, 0.32, 0.4, 0, DASAR + y, 0))], b.besiInti);
  const cincin = (r1, r2, t, x, y) => {
    const g = new THREE.LatheGeometry([[r1, -t / 2], [r2, -t / 2], [r2, t / 2], [r1, t / 2], [r1, -t / 2]].map((p) => new THREE.Vector2(...p)), 32).toNonIndexed();
    g.computeVertexNormals();
    return g.translate(x, y, 0);
  };
  tambah("kumparan_tr", FASA.map((x) => cincin(0.27, 0.37, 1.35, x, DASAR + 1.15)), b.kertas);
  tambah("kumparan_tt", FASA.flatMap((x) => Array.from({ length: 12 }, (_, i) => cincin(0.42, 0.56, 0.082, x, DASAR + 0.54 + i * 0.111))), b.tembaga);
  tambah("minyak", [b.kotak(L - 0.08, T - 0.14, P - 0.08, 0, DASAR + (T - 0.14) / 2 + 0.035, 0)], b.minyak);

  // bushing: tudung porselen bersirip dengan kepala logam
  const bushing = (kunci, x, z, tinggi, r, sirip, miring) => {
    const h = tinggi / sirip, titik = [new THREE.Vector2(r, 0)];
    for (let i = 0; i < sirip; i++) {
      const y = i * h, rr = r * (1 - (0.35 * i) / sirip);
      titik.push(new THREE.Vector2(rr * 0.6, y + h * 0.1), new THREE.Vector2(rr, y + h * 0.45), new THREE.Vector2(rr * 0.6, y + h * 0.95));
    }
    titik.push(new THREE.Vector2(0, tinggi));
    const taruh = (g) => g.rotateX(miring).translate(x, atas + 0.32, z);
    tambah(kunci, [taruh(new THREE.LatheGeometry(titik, 24))], b.porselen);
    tambah(kunci, [sb(r * 0.85, 0.3, x, atas + 0.2, z), taruh(sb(r * 0.42, 0.18, 0, tinggi + 0.06, 0)), taruh(new THREE.SphereGeometry(r * 0.3, 16, 10).translate(0, tinggi + 0.2, 0))], b.aluminium);
  };
  for (const x of FASA) bushing("bushing_tt", x, -0.45, 1.55, 0.21, 14, -0.14);
  for (const x of [-0.75, 0, 0.75]) bushing("bushing_tr", x, 0.55, 0.62, 0.13, 6, 0.1);

  const ky = atas + 1.05, kz = 0.12, kx = 2.2;
  tambah("konservator", [sbZ(0.34, 1.6, kx, ky, kz, 32), ...[-0.55, 0.55].map((z) => b.kotak(0.5, 0.75, 0.08, kx, atas + 0.45, kz + z))], b.bajaCat);
  tambah("konservator", [-0.805, 0.805].map((z) => sbZ(0.365, 0.05, kx, ky, kz + z, 32)), b.bajaCatTua);
  tambah("penunjuk_minyak", [sbZ(0.14, 0.04, kx, ky, kz + 0.85, 28)], b.plastikPutih);
  tambah("penunjuk_minyak", [b.kotak(0.02, 0.12, 0.012, kx, ky + 0.04, kz + 0.875)], b.karet);
  tambah("relai_buchholz", [b.kotak(0.2, 0.18, 0.18, 1.65, atas + 0.55, kz)], b.merah);
  tambah("relai_buchholz", [b.pipa([[1.65, atas + 0.08, kz], [1.65, atas + 0.55, kz], [1.75, atas + 0.7, kz], [kx - 0.25, ky - 0.24, kz]], 0.055, 36)], b.baja);
  const nx = L / 2 + 0.2, nz = P / 2 + 0.12;
  tambah("pernapasan", [sb(0.11, 0.42, nx, DASAR + 1.5, nz)], b.biru);
  tambah("pernapasan", [sb(0.13, 0.06, nx, DASAR + 1.74, nz), sb(0.13, 0.08, nx, DASAR + 1.26, nz), b.pipa([[nx, DASAR + 1.75, nz], [nx, ky - 0.2, nz], [kx, ky - 0.2, kz + 0.75]], 0.028, 40, 8)], b.baja);

  tambah("pengubah_sadapan", [b.kotak(0.6, 0.85, 0.34, -1.55, DASAR + 1.45, P / 2 + 0.2)], b.bajaCatTua);
  tambah("pengubah_sadapan", [sb(0.2, 0.22, -1.75, atas + 0.2, 0.1, 24), sb(0.035, 1.0, -1.55, DASAR + 0.65, P / 2 + 0.2, 10)], b.kuning);
  tambah("lemari_kontrol", [b.kotak(0.8, 1.0, 0.36, 0.95, DASAR + 0.85, P / 2 + 0.24)], b.plastikPutih);
  tambah("lemari_kontrol", [b.kotak(0.012, 0.92, 0.012, 0.95, DASAR + 0.85, P / 2 + 0.425), b.kotak(0.04, 0.14, 0.02, 1.02, DASAR + 0.9, P / 2 + 0.43), b.kotak(0.04, 0.14, 0.02, 0.88, DASAR + 0.9, P / 2 + 0.43)], b.karet);
  pusatkan();

  return { akar, bagian, urai: {
    bak_penampung: [0, 0, 0], rel_roda: [0, 0, 0], tangki: [0, 0, 0], minyak: [0, 0, 0], radiator: [1.0, 0, -0.0], kipas: [0, 0, 2.6],
    inti: [0, 2.9, 0], kumparan_tr: [0, 2.9, 1.0], kumparan_tt: [0, 2.9, 2.3], tutup: [0, 4.7, 0], bushing_tt: [0, 5.5, -0.4], bushing_tr: [0, 5.3, 0.6],
    konservator: [1.4, 4.9, 0], penunjuk_minyak: [1.4, 4.9, 0.7], relai_buchholz: [0.7, 5.0, 0], pernapasan: [1.8, 1.0, 1.0],
    pengubah_sadapan: [-1.6, 0.6, 1.2], lemari_kontrol: [0.3, 0, 1.6],
  } };
}
