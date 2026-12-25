/* Panel tegangan menengah berinsulasi udara (kubikel 20 kV): empat lemari, dua pintu dibuka. Proporsi digambar untuk
   penjelasan, bukan produk tertentu. Meter, Y ke atas, depan +Z. */
const W = 0.6, T = 1.7, P = 0.95, DASAR = 0.1;
const LEMARI = [-0.9, -0.3, 0.3, 0.9], BUKA = [1, 2];

export function buat(THREE, b) {
  const { akar, bagian, tambah, pusatkan } = b.rakit();
  const atas = DASAR + T, depan = P / 2, lebar = W * 4;
  const sb = (r, t, x, y, z, n = 14) => b.tabung(r, t, x, y, z, n);
  const sbZ = (r, t, x, y, z, n = 14) => b.tabung(r, t, 0, 0, 0, n).rotateX(Math.PI / 2).translate(x, y, z);

  tambah("rangka_dasar", [b.kotak(lebar + 0.06, DASAR, P + 0.04, 0, DASAR / 2), ...[-1.2, -0.6, 0, 0.6, 1.2].flatMap((x) => [depan - 0.015, -depan + 0.015].map((z) => b.kotak(0.025, T + 0.36, 0.025, x, DASAR + (T + 0.36) / 2, z)))], b.bajaCatTua);
  tambah("selubung", [
    b.kotak(lebar, T + 0.36, 0.015, 0, DASAR + (T + 0.36) / 2, -depan), b.kotak(lebar + 0.02, 0.02, P, 0, atas + 0.37, 0),
    ...[-1.2, 1.2].map((x) => b.kotak(0.015, T + 0.36, P, x, DASAR + (T + 0.36) / 2, 0)),
    ...[-0.6, 0, 0.6].map((x) => b.kotak(0.01, T, P - 0.05, x, DASAR + T / 2, 0)),
  ], b.aluminium);

  // kisi ventilasi di belakang dan samping, serta pelat nama
  const kisi = [];
  for (const x of LEMARI) for (let i = 0; i < 5; i++) kisi.push(b.kotak(0.36, 0.016, 0.012, x, DASAR + 0.16 + i * 0.045, -depan - 0.012), b.kotak(0.36, 0.016, 0.012, x, DASAR + 1.42 + i * 0.045, -depan - 0.012));
  for (const x of [-1.212, 1.212]) for (let i = 0; i < 5; i++) kisi.push(b.kotak(0.012, 0.016, 0.5, x, DASAR + 1.45 + i * 0.045, 0));
  tambah("selubung", kisi, b.karet);
  tambah("selubung", LEMARI.map((x) => b.kotak(0.2, 0.08, 0.01, x, DASAR + 0.95, -depan - 0.012)), b.plastikPutih);

  // rel daya tiga fasa di atas, menerus di semua lemari
  const relY = [atas - 0.14, atas - 0.23, atas - 0.32], relZ = [-0.25, -0.1, 0.05];
  tambah("rel_daya", relY.map((y, i) => b.kotak(lebar - 0.08, 0.035, 0.018, 0, y, relZ[i])), b.tembaga);
  tambah("rel_daya", LEMARI.flatMap((x) => relY.map((y, i) => sbZ(0.03, 0.12, x + 0.2, y, relZ[i] - 0.11))), b.porselen);

  const pemisah = [], isolator = [], vcb = [], kutub = [], mekanik = [], ct = [], vt = [], terminal = [], kabel = [], turun = [], tuas = [];
  for (const x of LEMARI) {
    for (const [i, dx] of [-0.15, 0, 0.15].entries()) {
      turun.push(b.kotak(0.022, relY[i] - (DASAR + 1.27), 0.012, x + dx, (relY[i] + DASAR + 1.27) / 2, relZ[i]));
      pemisah.push(b.kotak(0.025, 0.2, 0.02, x + dx, DASAR + 1.18, relZ[i] + 0.05).rotateX(0));
      isolator.push(sbZ(0.032, 0.14, x + dx, DASAR + 1.27, relZ[i] - 0.09), sbZ(0.032, 0.14, x + dx, DASAR + 1.09, relZ[i] - 0.09));
      kutub.push(sb(0.052, 0.27, x + dx, DASAR + 0.82, 0.02, 20));
      vcb.push(b.kotak(0.03, 0.02, 0.14, x + dx, DASAR + 0.98, 0.04), b.kotak(0.03, 0.02, 0.14, x + dx, DASAR + 0.66, 0.04));
      ct.push(new THREE.TorusGeometry(0.042, 0.023, 10, 22).rotateX(Math.PI / 2).translate(x + dx, DASAR + 0.53, 0.05));
      terminal.push(sb(0.03, 0.14, x + dx, DASAR + 0.38, 0.05));
      kabel.push(b.pipa([[x + dx, DASAR + 0.32, 0.05], [x + dx, DASAR + 0.16, 0.07], [x + dx * 0.7, 0.02, 0.1]], 0.022, 14, 8));
    }
    pemisah.push(sbZ(0.014, 0.42, 0, 0, 0).rotateY(Math.PI / 2).translate(x, DASAR + 1.18, 0.08));
    mekanik.push(b.kotak(0.46, 0.34, 0.2, x, DASAR + 0.82, 0.2));
    vt.push(b.kotak(0.34, 0.14, 0.14, x, DASAR + 0.2, -0.27), ...[-0.1, 0.1].map((dx) => sb(0.035, 0.1, x + dx, DASAR + 0.32, -0.27)));
    tuas.push(sbZ(0.035, 0.05, x - 0.14, DASAR + 1.18, 0.33));
  }
  tambah("rel_daya", turun, b.tembaga);
  tambah("saklar_pemisah", pemisah, b.perak);
  tambah("saklar_pemisah", tuas, b.merah);
  tambah("isolator", isolator, b.porselen);
  tambah("pemutus_daya", kutub, b.merah);
  tambah("pemutus_daya", vcb, b.tembaga);
  tambah("mekanisme_pemutus", mekanik, b.besiInti);
  tambah("mekanisme_pemutus", LEMARI.flatMap((x) => [b.kotak(0.09, 0.05, 0.015, x - 0.1, DASAR + 0.86, 0.308), b.kotak(0.05, 0.05, 0.015, x + 0.12, DASAR + 0.86, 0.308)]), b.plastikPutih);
  tambah("trafo_arus", ct, b.karet);
  tambah("trafo_tegangan", vt, b.biru);
  tambah("terminal_kabel", terminal, b.kertas);
  tambah("kabel", kabel, b.karet);
  tambah("rel_bumi", [b.kotak(lebar - 0.06, 0.035, 0.012, 0, DASAR + 0.07, depan - 0.08), ...LEMARI.map((x) => b.kotak(0.015, 0.012, 0.3, x + 0.26, DASAR + 0.07, depan - 0.22))], b.kuning);

  // kompartemen tegangan rendah di atas tiap lemari, dengan relai proteksi
  tambah("kompartemen_tr", LEMARI.map((x) => b.kotak(W - 0.03, 0.33, 0.2, x, atas + 0.18, depan - 0.09)), b.bajaCat);
  tambah("relai_proteksi", LEMARI.map((x) => b.kotak(0.19, 0.19, 0.04, x - 0.11, atas + 0.18, depan + 0.02)), b.karet);
  tambah("relai_proteksi", LEMARI.map((x) => b.kotak(0.13, 0.08, 0.008, x - 0.11, atas + 0.22, depan + 0.043)), b.biru);
  tambah("relai_proteksi", LEMARI.flatMap((x) => [-0.04, 0, 0.04].map((d) => sbZ(0.012, 0.01, x - 0.11 + d, atas + 0.13, depan + 0.043, 10))), b.plastikPutih);
  tambah("relai_proteksi", LEMARI.flatMap((x) => [0.07, 0.14, 0.21].map((d) => sbZ(0.022, 0.025, x + d, atas + 0.18, depan + 0.02))), b.merah);

  const daun = [], gambar = [], jendela = [];
  for (const [i, x] of LEMARI.entries()) {
    // engsel kiri untuk lemari 2 (buka ke kiri), kanan untuk lemari 3
    const s = i === 1 ? -1 : 1, engsel = x + (s * (W - 0.03)) / 2, buka = BUKA.includes(i) ? s * 1.95 : 0;
    const pasang = (g) => g.translate(-s * (W - 0.03) / 2, 0, 0).rotateY(buka).translate(engsel, 0, depan + 0.012);
    daun.push(pasang(b.kotak(W - 0.03, T - 0.03, 0.022, 0, DASAR + T / 2, 0)));
    jendela.push(pasang(b.kotak(0.24, 0.16, 0.008, 0, DASAR + 1.15, 0.016)));
    gambar.push(pasang(b.kotak(0.012, 0.5, 0.006, 0, DASAR + 0.7, 0.015)), pasang(b.kotak(0.2, 0.012, 0.006, 0, DASAR + 0.95, 0.015)), pasang(b.kotak(0.07, 0.07, 0.008, 0, DASAR + 0.72, 0.016)), pasang(b.kotak(0.025, 0.14, 0.035, -s * 0.21, DASAR + 0.85, 0.02)));
  }
  tambah("pintu", daun, b.bajaCat);
  tambah("pintu", jendela, b.kaca);
  tambah("pintu", gambar, b.karet);
  pusatkan();

  return { akar, bagian, urai: {
    rangka_dasar: [0, 0, 0], selubung: [0, 0, -1.0], pintu: [0, 0, 2.2], rel_daya: [0, 1.0, 0], isolator: [0, 0.55, -0.25], saklar_pemisah: [0, 0.5, 0.55],
    pemutus_daya: [0, 0, 0.9], mekanisme_pemutus: [0, 0, 1.45], trafo_arus: [0, -0.02, 1.2], trafo_tegangan: [0, 0, -0.45], terminal_kabel: [0, 0, 0.65],
    kabel: [0, 0, 0.35], rel_bumi: [0, 0, 1.75], kompartemen_tr: [0, 1.0, 0.9], relai_proteksi: [0, 1.0, 1.5],
  } };
}
