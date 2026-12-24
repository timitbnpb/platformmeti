/* Turbin angin sumbu mendatar, tiga bilah, dengan roda gigi. Bukan skala: menara dipendekkan dan nasel diperbesar supaya isinya
   terlihat. Y ke atas, rotor menghadap +Z. */
const H = 9.2; // tinggi sumbu rotor

export function buat(THREE, b) {
  const { akar, bagian, tambah, pusatkan } = b.rakit();
  const sumbuZ = (r, t, y, z, sisi = 28, r2 = r) => new THREE.CylinderGeometry(r, r2, t, sisi).rotateX(Math.PI / 2).translate(0, y, z);

  tambah("fondasi", [b.tabung(1.55, 0.22, 0, 0.11, 0, 40), b.tabung(0.8, 0.14, 0, 0.29, 0, 40)], b.beton);
  const badan = new THREE.CylinderGeometry(0.34, 0.55, H - 1.25, 40).translate(0, 0.36 + (H - 1.25) / 2, 0);
  tambah("menara", [badan, ...[0.33, 0.66].map((f) => b.tabung(0.55 - 0.21 * f + 0.012, 0.05, 0, 0.36 + (H - 1.25) * f, 0, 40))], b.bilah);
  tambah("pintu_menara", [b.kotak(0.26, 0.55, 0.05, 0, 0.66, 0.54)], b.bajaCatTua);
  const yawY = H - 0.82;
  tambah("cincin_yaw", [b.tabung(0.5, 0.14, 0, yawY, 0, 40), ...Array.from({ length: 36 }, (_, i) => b.kotak(0.04, 0.08, 0.05, 0, yawY, 0.51).rotateY((i * Math.PI) / 18))], b.besiInti);
  tambah("rangka_nasel", [b.kotak(1.1, 0.14, 3.1, 0, H - 0.68, -0.35), ...[-0.42, 0.42].map((x) => b.kotak(0.1, 0.2, 3.1, x, H - 0.82 + 0.16, -0.35))], b.baja);

  // rumah nasel: penampang bersudut tumpul, diekstrusi sepanjang z
  const bentuk = new THREE.Shape(), lx = 0.78, ly = 0.78, r = 0.32;
  bentuk.moveTo(-lx + r, -ly); bentuk.lineTo(lx - r, -ly); bentuk.quadraticCurveTo(lx, -ly, lx, -ly + r); bentuk.lineTo(lx, ly - r); bentuk.quadraticCurveTo(lx, ly, lx - r, ly);
  bentuk.lineTo(-lx + r, ly); bentuk.quadraticCurveTo(-lx, ly, -lx, ly - r); bentuk.lineTo(-lx, -ly + r); bentuk.quadraticCurveTo(-lx, -ly, -lx + r, -ly);
  tambah("rumah_nasel", new THREE.ExtrudeGeometry(bentuk, { depth: 3.3, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.12, bevelSegments: 3, curveSegments: 8 }).translate(0, H, -2.15), b.bilah);
  tambah("alat_ukur_angin", [b.tabung(0.025, 0.55, -0.25, H + 1.1, -1.7), b.tabung(0.025, 0.55, 0.25, H + 1.1, -1.7), b.kotak(0.56, 0.035, 0.035, 0, H + 1.22, -1.7),
    ...[-0.25, 0.25].map((x) => new THREE.SphereGeometry(0.075, 12, 8).translate(x, H + 1.4, -1.7))], b.karet);

  tambah("poros_utama", [sumbuZ(0.16, 1.3, H, 0.75), sumbuZ(0.3, 0.1, H, 1.34)], b.perak);
  tambah("bantalan", [sumbuZ(0.34, 0.24, H, 0.85), b.kotak(0.55, 0.35, 0.22, 0, H - 0.45, 0.85)], b.bajaCatTua);
  tambah("roda_gigi", [sumbuZ(0.5, 0.42, H, 0.02), sumbuZ(0.4, 0.3, H, -0.33), sumbuZ(0.54, 0.07, H, 0.14), b.kotak(0.9, 0.3, 0.5, 0, H - 0.46, -0.05)], b.biru);
  tambah("rem", [sumbuZ(0.3, 0.05, H, -0.63, 32)], b.baja);
  tambah("rem", [b.kotak(0.16, 0.2, 0.14, 0, H + 0.27, -0.63), sumbuZ(0.07, 0.35, H, -0.7)], b.merah);
  const sirip = Array.from({ length: 9 }, (_, i) => sumbuZ(0.38, 0.035, H, -0.93 - i * 0.075));
  tambah("generator", [sumbuZ(0.33, 0.75, H, -1.23), ...sirip, b.kotak(0.55, 0.24, 0.7, 0, H - 0.49, -1.23)], b.bajaCat);
  tambah("konverter", [b.kotak(0.95, 0.75, 0.32, 0, H - 0.23, -1.9)], b.aluminium);
  tambah("konverter", [-0.3, 0, 0.3].map((x) => b.kotak(0.22, 0.6, 0.02, x, H - 0.23, -1.73)), b.karet);

  const zHub = 1.68;
  const hidung = new THREE.LatheGeometry([[0, -0.34], [0.5, -0.34], [0.56, 0], [0.5, 0.3], [0.34, 0.55], [0.16, 0.69], [0, 0.73]].map((p) => new THREE.Vector2(...p)), 32).rotateX(Math.PI / 2).translate(0, H, zHub);
  tambah("hub", [hidung], b.bilah);
  tambah("hub", [0, 1, 2].map((i) => b.tabung(0.24, 0.2, 0, 0.6, 0, 20).rotateZ((i * Math.PI * 2) / 3).translate(0, H, zHub)), b.baja);

  // bilah: penampang sayap (chord dan puntir mengecil ke ujung), dari pangkal bundar
  const PANJANG = 5.2, profil = (s) => {
    const y = 0.68 + s * PANJANG;
    const akarF = Math.min(1, s / 0.2), chord = s < 0.2 ? 0.34 + 0.56 * akarF : 0.76 * (1 - (s - 0.2) / 0.8) + 0.14;
    const tebal = s < 0.2 ? 0.34 - 0.24 * akarF : 0.1 * (1 - s) + 0.012, puntir = 0.3 * (1 - s) ** 2 + 0.03;
    return Array.from({ length: 21 }, (_, j) => {
      const u = (j / 20) * Math.PI * 2, x = (Math.cos(u) * chord) / 2 - (chord / 2 - 0.17) * akarF, z = (Math.sin(u) * tebal * (1 + 0.35 * Math.cos(u) * akarF)) / 2;
      return new THREE.Vector3(x * Math.cos(puntir) - z * Math.sin(puntir), y, x * Math.sin(puntir) + z * Math.cos(puntir));
    });
  };
  const deret = Array.from({ length: 25 }, (_, i) => profil(i / 24));
  tambah("bilah", [0, 1, 2].map((i) => b.loft(deret, { tutup: true }).rotateZ((i * Math.PI * 2) / 3).translate(0, H, zHub)), b.bilah);
  tambah("bilah", [0, 1, 2].map((i) => b.loft(Array.from({ length: 3 }, (_, k) => profil(0.86 + k * 0.035).map((p) => p.multiply(new THREE.Vector3(1.04, 1, 1.12))))).rotateZ((i * Math.PI * 2) / 3).translate(0, H, zHub)), b.merah);

  pusatkan();
  return { akar, bagian, urai: {
    fondasi: [0, 0, 0], menara: [0, 0, 0], pintu_menara: [0, 0, 0.8], cincin_yaw: [0, 0.35, 0], rangka_nasel: [0, 0.85, 0],
    rumah_nasel: [0, 4.4, -0.6], alat_ukur_angin: [0, 5, -0.6], konverter: [0, 1.7, -1.3], generator: [0, 1.7, -0.6], rem: [0, 1.7, 0],
    roda_gigi: [0, 1.7, 0.4], bantalan: [0, 1.7, 1.0], poros_utama: [0, 1.7, 1.5], hub: [0, 1.7, 2.2], bilah: [0, 1.7, 3.2],
  } };
}
