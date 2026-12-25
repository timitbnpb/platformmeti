/* Turbin Francis sumbu tegak dengan generator di atas. Rumah siput dibelah di sisi depan supaya sudu terlihat. Ukuran digambar untuk
   penjelasan; tiap proyek dirancang sendiri. Meter, Y ke atas, depan +Z. */
const Y = 1.75; // bidang tengah roda jalan
const P = Math.PI * 2;

export function buat(THREE, b) {
  const { akar, bagian, tambah, pusatkan } = b.rakit();
  const bubut = (titik, sisi = 48, mulai = 0, sudut = P) => new THREE.LatheGeometry(titik.map((p) => new THREE.Vector2(...p)), sisi, mulai, sudut);
  const v = (r, a, y) => new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r);

  // rumah siput: penampang mengecil mengelilingi turbin; di depan (|a| < 60 derajat) sisi atas dan luar dibuang
  const awal = Math.PI, ujung = awal + P * 0.94;
  const rPipa = (a) => 0.46 - 0.33 * ((a - awal) / (ujung - awal));
  const BUKA = 1.05, siput = [[awal, P - BUKA], [P - BUKA, P + BUKA], [P + BUKA, ujung]];
  const belah = (titik, sisi) => bubut(titik, sisi, BUKA, P - 2 * BUKA); // gelang dengan bukaan di depan
  for (const [i, [a0, a1]] of siput.entries()) {
    const n = Math.max(6, Math.round((a1 - a0) * 14));
    const deret = Array.from({ length: n + 1 }, (_, k) => {
      const a = a0 + ((a1 - a0) * k) / n, r = rPipa(a), pusat = 1.18 + r;
      const [f0, f1] = i === 1 ? [Math.PI * 0.95, Math.PI * 1.75] : [0, P]; // f = 0 ke luar, pi/2 ke atas
      return Array.from({ length: 25 }, (_, j) => { const f = f0 + ((f1 - f0) * j) / 24; return v(pusat + Math.cos(f) * r, a, Y + Math.sin(f) * r); });
    });
    tambah("rumah_siput", b.loft(deret), b.bajaBelah);
  }
  // pipa masuk lurus dari pipa pesat, katup dan flensa
  const mulut = v(1.18 + 0.46, awal, Y), arah = new THREE.Vector3(-Math.cos(awal), 0, Math.sin(awal));
  const lurus = (r, t, jarak, sisi = 32) => new THREE.CylinderGeometry(r, r, t, sisi, 1, true).rotateX(Math.PI / 2).lookAt(arah).translate(...mulut.clone().addScaledVector(arah, jarak).toArray());
  const gelang = (jarak) => bubut([[0.45, -0.04], [0.57, -0.04], [0.57, 0.04], [0.45, 0.04], [0.45, -0.04]], 32).rotateX(Math.PI / 2).lookAt(arah).translate(...mulut.clone().addScaledVector(arah, jarak).toArray());
  tambah("rumah_siput", lurus(0.46, 0.5, 0.25), b.bajaBelah);
  tambah("katup_masuk", [gelang(0.52), gelang(1.02), lurus(0.5, 0.42, 0.77), lurus(0.47, 0.35, 1.22)], b.bajaBelah);
  const pk = mulut.clone().addScaledVector(arah, 0.77);
  tambah("katup_masuk", [b.tabung(0.07, 0.4, pk.x, Y + 0.65, pk.z), b.kotak(0.3, 0.2, 0.3, pk.x, Y + 0.9, pk.z)], b.merah);

  const lingkar = (n, f) => Array.from({ length: n }, (_, i) => f((i * P) / n));
  tambah("sudu_tetap", [...lingkar(12, (a) => b.kotak(0.05, 0.34, 0.24).rotateY(-0.75).translate(0, Y, 1.14).rotateY(a)),
    bubut([[1.03, -0.025], [1.24, -0.025], [1.24, 0.025], [1.03, 0.025], [1.03, -0.025]], 64).translate(0, Y - 0.2, 0),
    belah([[1.03, -0.025], [1.24, -0.025], [1.24, 0.025], [1.03, 0.025], [1.03, -0.025]], 56).translate(0, Y + 0.2, 0)], b.bajaBelah);
  const bilahAtur = () => { const s = new THREE.Shape(); s.moveTo(-0.14, 0); s.quadraticCurveTo(-0.04, 0.05, 0.1, 0.02); s.lineTo(0.14, 0); s.quadraticCurveTo(-0.02, -0.025, -0.14, 0); return new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false, curveSegments: 6 }).rotateX(-Math.PI / 2).translate(0, -0.15, 0); };
  tambah("sudu_atur", [...lingkar(18, (a) => bilahAtur().rotateY(0.6).translate(0, Y, 0.89).rotateY(a)), ...lingkar(18, (a) => b.tabung(0.022, 0.6, 0, Y + 0.16, 0.89, 8).rotateY(a))], b.kuning);
  tambah("cincin_atur", [belah([[0.72, -0.035], [0.84, -0.035], [0.84, 0.035], [0.72, 0.035], [0.72, -0.035]], 48).translate(0, Y + 0.48, 0),
    ...lingkar(18, (a) => b.kotak(0.025, 0.025, 0.16).rotateY(-0.7).translate(0, Y + 0.48, 0.87).rotateY(a)).filter((_, i) => i > 2 && i < 16)], b.bajaBelah);

  // roda jalan: mahkota, gelang bawah, dan 13 sudu terpuntir
  tambah("roda_jalan", [bubut([[0, 0.2], [0.62, 0.17], [0.6, 0.12], [0.3, 0.06], [0.14, -0.14], [0, -0.3]]).translate(0, Y, 0), bubut([[0.72, -0.16], [0.66, -0.24], [0.58, -0.34], [0.63, -0.34], [0.77, -0.17], [0.72, -0.16]]).translate(0, Y, 0)], b.perak);
  tambah("roda_jalan", lingkar(13, (a) => b.loft(Array.from({ length: 9 }, (_, i) => {
    const s = i / 8; // dari mahkota (atas) ke gelang (bawah)
    return Array.from({ length: 9 }, (_, j) => { const t = j / 8, rr = (0.72 - 0.42 * t) * (1 - s) + (0.74 - 0.14 * t) * s; return v(rr, a + t * (0.5 + 0.55 * s) - 0.1 * Math.sin(t * Math.PI), Y + 0.13 - (0.13 + 0.16 * s) * t - 0.3 * s); });
  }))), b.perakBelah);

  tambah("tutup_atas", [belah([[0.17, 0.22], [0.98, 0.22], [1.02, 0.3], [0.62, 0.34], [0.3, 0.42], [0.17, 0.42], [0.17, 0.22]], 48).translate(0, Y, 0), ...lingkar(24, (a) => b.tabung(0.022, 0.05, 0, Y + 0.32, 0.95, 8).rotateY(a)).filter((_, i) => i > 4 && i < 20)], b.bajaBelah);
  tambah("poros", [b.tabung(0.13, 1.75, 0, Y + 1.05, 0, 24), b.tabung(0.22, 0.09, 0, Y + 1.1, 0, 24)], b.perak);
  tambah("bantalan", [bubut([[0.14, 0], [0.34, 0], [0.34, 0.2], [0.24, 0.27], [0.14, 0.27], [0.14, 0]], 32).translate(0, Y + 0.56, 0)], b.bajaCatTua);

  const yg = Y + 1.72;
  tambah("stator", [bubut([[0.72, -0.34], [1.05, -0.34], [1.05, 0.34], [0.72, 0.34]], 48, Math.PI / 3, (Math.PI * 4) / 3).translate(0, yg, 0), ...lingkar(20, (a) => b.kotak(0.06, 0.7, 0.07, 0, yg, 1.08).rotateY(a)).filter((_, i) => i > 3 && i < 17)], b.bajaBelah);
  tambah("stator", lingkar(30, (a) => b.kotak(0.06, 0.8, 0.07, 0, yg, 0.74).rotateY(a)).filter((_, i) => i > 4 && i < 26), b.tembaga);
  tambah("rotor", [b.tabung(0.45, 0.5, 0, yg, 0, 40), b.tabung(0.2, 0.62, 0, yg, 0, 24)], b.besiInti);
  tambah("rotor", lingkar(16, (a) => b.kotak(0.15, 0.56, 0.2, 0, yg, 0.55).rotateY(a)), b.tembaga);

  // pipa hisap: turun dari roda lalu menikung ke belakang sambil melebar
  const hisap = Array.from({ length: 25 }, (_, i) => {
    const t = i / 24, bel = Math.max(0, (t - 0.25) / 0.75), sudut = Math.min(1, bel * 1.6) * (Math.PI / 2), R = 0.62;
    const pusat = new THREE.Vector3(0, (Y - 0.34) - Math.min(t / 0.25, 1) * 0.35 - R * Math.sin(sudut), -R * (1 - Math.cos(sudut)) - Math.max(0, bel - 0.625) * 3);
    const r = 0.6 + 0.2 * t;
    return Array.from({ length: 33 }, (_, j) => { const f = (j / 32) * P; return new THREE.Vector3(Math.sin(f) * r, Math.cos(f) * r * Math.sin(sudut), Math.cos(f) * r * Math.cos(sudut)).add(pusat); });
  });
  tambah("pipa_hisap", b.loft(hisap), b.betonBelah);

  pusatkan();
  return { akar, bagian, urai: {
    rumah_siput: [0, 0, 0], katup_masuk: [0.9, 0, 0], sudu_tetap: [0, 0.55, 0], pipa_hisap: [0, 0, -0.9],
    roda_jalan: [0, 1.25, 0], sudu_atur: [0, 1.95, 0], tutup_atas: [0, 2.45, 0], cincin_atur: [0, 2.8, 0], bantalan: [0, 3.0, 0],
    poros: [0, 3.6, 0], rotor: [0, 4.5, 0], stator: [0, 3.55, 0],
  } };
}
