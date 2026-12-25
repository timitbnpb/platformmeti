/* Digester biogas rumah tipe kubah tetap, dibelah di sisi depan. Digambar di atas permukaan supaya terlihat; aslinya tertanam di tanah.
   Meter, Y ke atas, depan +Z. */
export function buat(THREE, b) {
  const { akar, bagian, tambah, pusatkan } = b.rakit();
  const P = Math.PI * 2, BUKA = Math.PI * 0.36;
  const bubut = (titik, mulai = BUKA, sudut = P - 2 * BUKA) => new THREE.LatheGeometry(titik.map((p) => new THREE.Vector2(...p)), 56, mulai, sudut);
  const R = 1.35, H = 1.05, naik = 0.85; // jari-jari dalam, tinggi dinding, tinggi kubah
  const kubah = (r, t, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * (Math.PI / 2); return [Math.max(0.3, Math.cos(a) * r), H + Math.sin(a) * t]; }).filter((p, i, s) => !i || p[0] < s[i - 1][0]);

  tambah("lantai", [bubut([[0, 0.14], [R + 0.16, 0.14], [R + 0.16, 0], [0, 0]], 0, P)], b.beton);
  tambah("dinding", [bubut([[R, 0.14], [R + 0.13, 0.14], [R + 0.13, H], [R, H], [R, 0.14]])], b.betonBelah);
  const luar = kubah(R + 0.13, naik + 0.12), dalam = kubah(R, naik);
  tambah("kubah", [bubut([...luar, ...dalam.slice().reverse(), luar[0]])], b.betonBelah);
  tambah("lubang_kontrol", [bubut([[0.3, H + naik - 0.03], [0.42, H + naik - 0.03], [0.42, H + naik + 0.3], [0.3, H + naik + 0.3], [0.3, H + naik - 0.03]], 0, P)], b.beton);
  tambah("lubang_kontrol", [b.tabung(0.46, 0.08, 0, H + naik + 0.34, 0, 32), new THREE.TorusGeometry(0.1, 0.018, 8, 20).translate(0.16, H + naik + 0.4, 0)], b.besiInti);

  const muka = 0.82;
  tambah("lumpur", [bubut([[0, 0.14], [R - 0.01, 0.14], [R - 0.01, muka], [0, muka]])], b.lumpur);
  tambah("ruang_gas", [bubut([[0, muka + 0.02], [R - 0.02, muka + 0.02], ...kubah(R - 0.02, naik - 0.02), [0, H + naik - 0.02]])], b.gas);

  // bak pencampur di kiri dan pipa masuk miring ke dasar
  const bak = (x, l, t, p, y, d = 0.08) => [b.kotak(l, d, p, x, y + d / 2), b.kotak(l, t, d, x, y + t / 2, -p / 2), b.kotak(l, t * 0.55, d, x, y + t * 0.275, p / 2), b.kotak(d, t, p, x - l / 2, y + t / 2), b.kotak(d, t, p, x + l / 2, y + t / 2)];
  tambah("bak_pencampur", bak(-2.35, 0.8, 0.55, 0.8, 0.95), b.betonBelah);
  tambah("bak_pencampur", [b.kotak(0.6, 0.93, 0.6, -2.35, 0.48)], b.beton);
  tambah("bak_pencampur", [b.kotak(0.7, 0.2, 0.7, -2.35, 1.14)], b.lumpur);
  tambah("bak_pencampur", [b.tabung(0.025, 0.75, -2.35, 1.55, 0, 8), b.kotak(0.34, 0.14, 0.035, -2.35, 1.2, 0)], b.baja);
  tambah("pipa_masuk", [b.pipa([[-2.05, 1.05, 0], [-1.7, 0.85, 0], [-1.2, 0.45, 0], [-0.85, 0.3, 0]], 0.085, 32, 14)], b.karet);

  tambah("bak_penampung", [...bak(2.15, 1.1, 0.85, 1.1, 0.6)], b.betonBelah);
  tambah("bak_penampung", [b.kotak(0.9, 0.58, 0.9, 2.15, 0.3)], b.beton);
  tambah("bak_penampung", [b.kotak(1.02, 0.4, 1.02, 2.15, 0.88)], b.lumpur);
  tambah("saluran_keluar", [b.kotak(0.42, 0.34, 0.5, R + 0.06 + 0.12, 0.55), b.kotak(0.34, 0.1, 0.34, 1.6, 0.66)], b.betonBelah);
  tambah("saluran_keluar", [b.kotak(0.55, 0.06, 0.26, 2.95, 1.25).rotateZ(0), b.kotak(0.06, 1.25, 0.06, 3.15, 0.62)], b.beton);

  // pipa gas: dari puncak kubah, turun ke kompor di kanan belakang
  const atas = H + naik;
  tambah("pipa_gas", [b.pipa([[0, atas + 0.35, 0], [0, atas + 0.75, 0], [0.1, atas + 0.82, -0.3], [0.5, atas + 0.82, -1.2], [1.3, atas + 0.6, -1.7], [2.4, 1.35, -1.6], [2.55, 0.98, -1.35]], 0.032, 80, 8)], b.baja);
  tambah("katup_gas", [b.tabung(0.075, 0.18, 0, atas + 0.55, 0, 16)], b.kuning);
  tambah("katup_gas", [b.kotak(0.26, 0.035, 0.05, 0.1, atas + 0.55, 0.08)], b.merah);
  tambah("penguras_air", [b.pipa([[1.3, atas + 0.6, -1.7], [1.3, 0.9, -1.72], [1.3, 0.25, -1.72]], 0.025, 24, 8), b.tabung(0.09, 0.22, 1.3, 0.2, -1.72, 16)], b.biru);
  tambah("penguras_air", [b.kotak(0.3, 0.1, 0.3, 1.3, 0.05, -1.72)], b.beton);
  tambah("manometer", [new THREE.CylinderGeometry(0.15, 0.15, 0.07, 24).rotateX(Math.PI / 2).translate(0.5, atas + 1.02, -1.2), b.tabung(0.02, 0.14, 0.5, atas + 0.9, -1.2, 8)], b.baja);
  tambah("manometer", [new THREE.CylinderGeometry(0.125, 0.125, 0.015, 24).rotateX(Math.PI / 2).translate(0.5, atas + 1.02, -1.16)], b.plastikPutih);
  tambah("manometer", [b.kotak(0.012, 0.11, 0.008, 0, 0.035, 0).rotateZ(-0.7).translate(0.5, atas + 1.02, -1.145)], b.karet);
  tambah("kompor", [b.kotak(0.75, 0.06, 0.5, 2.55, 0.86, -1.15), ...[-0.33, 0.33].flatMap((x) => [-0.2, 0.2].map((z) => b.kotak(0.05, 0.84, 0.05, 2.55 + x, 0.42, -1.15 + z)))], b.baja);
  tambah("kompor", [new THREE.TorusGeometry(0.13, 0.025, 8, 24).rotateX(Math.PI / 2).translate(2.55, 0.92, -1.12), new THREE.TorusGeometry(0.19, 0.012, 6, 24).rotateX(Math.PI / 2).translate(2.55, 0.99, -1.12)], b.karet);
  tambah("kompor", Array.from({ length: 10 }, (_, i) => new THREE.ConeGeometry(0.025, 0.1, 8).translate(2.55 + Math.sin((i * P) / 10) * 0.12, 0.99, -1.12 + Math.cos((i * P) / 10) * 0.12)), b.api);

  pusatkan();
  return { akar, bagian, urai: {
    lantai: [0, 0, 0], dinding: [0, 0, -0.6], lumpur: [0, 0, 1.4], ruang_gas: [0, 1.0, 1.4], kubah: [0, 1.5, -0.6], lubang_kontrol: [0, 2.2, -0.6],
    bak_pencampur: [-0.9, 0, 0], pipa_masuk: [-0.55, 0, 0.5], saluran_keluar: [0.55, 0, 0.5], bak_penampung: [1.1, 0, 0],
    katup_gas: [0, 2.8, 0], pipa_gas: [0.3, 2.0, -0.8], manometer: [0.3, 2.4, -0.8], penguras_air: [0.6, 0, -1.2], kompor: [1.4, 0, -0.8],
  } };
}
