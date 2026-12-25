/* Perakit bersama model per jenis pembangkit (/jenis-pembangkit): bagian diam, bagian berputar, dan aliran yang bergerak.
   Kontraknya sama dengan docs/perencanaan/ALAT-3D.md: Y ke atas, alas di y = 0, keluaran { akar, bagian, urai, gerak }. */
const WARNA = { panas: 0xd8432f, air: 0x2f7fd0, uap: 0xdfe6ea, gas: 0xe0b020, listrik: 0x8a4fe0, garam: 0xf07a28, natrium: 0xe8c35a, helium: 0x5fc6b8, cahaya: 0xffd84a, biru: 0x4f8dff, buang: 0x8d9298, udara: 0xa9d3ee };

export function bengkel(THREE, b) {
  const { akar, bagian, tambah } = b.rakit(), gerakan = [];
  const M = {};
  const warna = (k) => (M[k] ??= new THREE.MeshStandardMaterial({ color: WARNA[k], emissive: WARNA[k], emissiveIntensity: 0.55, roughness: 0.4 }));
  const tembus = (hex, opacity) => new THREE.MeshStandardMaterial({ color: hex, transparent: true, opacity, roughness: 0.25, depthWrite: false, side: THREE.DoubleSide });
  const cat = (hex, roughness = 0.55, metalness = 0.1, lain) => new THREE.MeshStandardMaterial({ color: hex, roughness, metalness, ...lain });
  const kulit = tembus(0xc3ccd2, 0.28);
  const grup = (kunci) => { if (!bagian[kunci]) { bagian[kunci] = new THREE.Group(); akar.add(bagian[kunci]); } return bagian[kunci]; };
  /** Benda yang bergerak: `pasang` = [[geometri, bahan], ...] relatif terhadap poros; `ubah(objek, detik)` dipanggil tiap bingkai. */
  const hidup = (kunci, poros, pasang, ubah) => {
    const p = new THREE.Group(); p.position.set(...poros);
    for (const [geo, m] of pasang) p.add(b.gabung([].concat(geo), m));
    grup(kunci).add(p); gerakan.push((t) => ubah(p, t)); return p;
  };
  const putar = (kunci, poros, sumbu, laju, pasang) => hidup(kunci, poros, pasang, (p, t) => { p.rotation[sumbu] = t * laju; });
  /** Butir mengalir di sepanjang titik. `pipa` = jari-jari pipa tembus pandang; 0 berarti tanpa pipa (cahaya, udara). */
  const alir = (kunci, titik, jenis, { pipa = 0.1, laju = 1.2, jarak = 0.45, butir = pipa ? pipa * 0.72 : 0.06, lurus = false } = {}) => {
    const v = titik.map((p) => new THREE.Vector3(...p));
    let kurva;
    if (lurus) { kurva = new THREE.CurvePath(); for (let i = 1; i < v.length; i++) kurva.add(new THREE.LineCurve3(v[i - 1], v[i])); } else kurva = new THREE.CatmullRomCurve3(v, false, "catmullrom", 0.12);
    const panjang = kurva.getLength(), n = Math.max(2, Math.round(panjang / jarak));
    if (pipa) grup(kunci).add(new THREE.Mesh(new THREE.TubeGeometry(kurva, Math.max(8, Math.ceil(panjang * 5)), pipa, 10), jenis === "listrik" ? b.karet : kulit));
    const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(jenis === "listrik" ? pipa * 1.5 : butir, 8, 6), warna(jenis), n), m = new THREE.Matrix4(), q = new THREE.Vector3();
    mesh.frustumCulled = false; grup(kunci).add(mesh);
    gerakan.push((t) => { for (let i = 0; i < n; i++) { kurva.getPointAt((i / n + (t * laju) / panjang) % 1, q); mesh.setMatrixAt(i, m.makeTranslation(q.x, q.y, q.z)); } mesh.instanceMatrix.needsUpdate = true; });
  };
  const silinder = (r1, r2, t, x, y, z, sumbu = "y", sisi = 28, buka = false, a0 = 0, a = Math.PI * 2) => {
    const g = new THREE.CylinderGeometry(r1, r2, t, sisi, 1, buka, a0, a);
    if (sumbu === "x") g.rotateZ(-Math.PI / 2); else if (sumbu === "z") g.rotateX(Math.PI / 2);
    return g.translate(x, y, z);
  };
  const selesai = (lain = {}) => {
    const gerak = (t) => { for (const f of gerakan) f(t); };
    gerak(0);
    return { akar, bagian, urai: {}, ...(gerakan.length ? { gerak } : {}), ...lain };
  };
  /** Rumah silinder mendatar (sumbu x) yang separuh atas depannya dibuka supaya isinya terlihat. */
  const rumahBelah = (kunci, r1, r2, x0, x1, y, z, m) => tambah(kunci, new THREE.CylinderGeometry(r2, r1, x1 - x0, 32, 1, true, Math.PI * 0.12, Math.PI * 1.15).rotateZ(-Math.PI / 2).translate((x0 + x1) / 2, y, z), m);
  /** Baris sudu berputar pada poros x: `tahap` = [[x, jari], ...]. */
  const sudu = (kunci, y, z, tahap, laju, m, n = 14) => {
    const x0 = tahap[0][0], x1 = tahap.at(-1)[0], geo = [silinder(0.09, 0.09, Math.abs(x1 - x0) + 0.5, (x0 + x1) / 2, 0, 0, "x", 12)];
    const bilah = tahap.flatMap(([x, r]) => [silinder(r * 0.42, r * 0.42, 0.09, x, 0, 0, "x", 18), ...Array.from({ length: n }, (_, i) => b.kotak(0.05, r * 0.62, r * 0.2, 0, r * 0.68, 0).rotateY(0.5).rotateX((i * Math.PI * 2) / n).translate(x, 0, 0))]);
    putar(kunci, [0, y, z], "x", laju, [[geo, b.baja], [bilah, m]]);
  };
  return { akar, bagian, tambah, grup, hidup, putar, alir, silinder, selesai, warna, tembus, cat, kulit, rumahBelah, sudu, gerakan };
}

/* ---------- potongan yang dipakai banyak jenis ---------- */
/** Generator listrik di poros x. */
export function generator(k, b, x, y, z, s = 1) {
  k.tambah("generator", [k.silinder(0.5 * s, 0.5 * s, 1.3 * s, x, y, z, "x", 32), ...Array.from({ length: 6 }, (_, i) => k.silinder(0.54 * s, 0.54 * s, 0.05 * s, x + (i - 2.5) * 0.2 * s, y, z, "x", 32))], b.bajaCat);
  k.tambah("generator", [b.kotak(1.2 * s, y - 0.4 * s, 0.7 * s, x, (y - 0.4 * s) / 2, z)], b.beton);
}
/** Trafo dan kabel keluar dari generator. */
export function trafo(k, b, dari, x, z) {
  k.tambah("trafo", [b.kotak(0.8, 0.8, 0.6, x, 0.5, z), ...Array.from({ length: 6 }, (_, i) => b.kotak(0.05, 0.6, 0.16, x - 0.3 + i * 0.12, 0.5, z + 0.38))], b.bajaCatTua);
  k.tambah("trafo", [-0.25, 0, 0.25].flatMap((d) => [b.tabung(0.05, 0.4, x + d, 1.08, z), b.tabung(0.09, 0.04, x + d, 1.02, z), b.tabung(0.09, 0.04, x + d, 1.14, z)]), b.porselen);
  k.alir("trafo", [dari, [dari[0] + 0.3, 0.25, dari[2]], [x, 0.25, dari[2]], [x, 0.7, z]], "listrik", { pipa: 0.045, jarak: 0.35, lurus: true });
}
/** Menara pendingin hiperbola. */
export function menara(k, b, THREE, x, z, s = 1) {
  const p = Array.from({ length: 13 }, (_, i) => { const y = i / 12; return new THREE.Vector2((0.86 + 1.9 * (y - 0.72) ** 2) * s, (0.35 + y * 3.4) * s); });
  k.tambah("menara_pendingin", [new THREE.LatheGeometry(p, 40).translate(x, 0, z), k.silinder(2 * s, 2 * s, 0.2, x, 0.1, z)], b.betonBelah);
  k.tambah("menara_pendingin", Array.from({ length: 14 }, (_, i) => b.tabung(0.05 * s, 0.5 * s, Math.cos((i * Math.PI) / 7) * 1.8 * s + x, 0.3 * s, Math.sin((i * Math.PI) / 7) * 1.8 * s + z, 6)), b.beton);
  for (const [i, dx] of [-0.35, 0.1, 0.4].entries()) k.alir("menara_pendingin", [[x + dx * s, 3.2 * s, z], [x + dx * 1.3 * s, 4.4 * s, z + 0.1], [x + dx * 2 * s + 0.4, 5.4 * s, z]], "uap", { pipa: 0, butir: 0.13 * s, laju: 0.6 + i * 0.1, jarak: 0.4 });
}
/** Turbin uap dengan kondensor di bawahnya. Kembali titik masuk uap dan keluar air. */
export function turbinUap(k, b, x, z, { y = 1.7, s = 1, kunci = "turbin" } = {}) {
  k.rumahBelah(kunci, 0.4 * s, 0.75 * s, x - 0.9 * s, x + 0.9 * s, y, z, b.bajaBelah);
  k.sudu(kunci, y, z, [-0.7, -0.35, 0, 0.35, 0.7].map((d, i) => [x + d * s, (0.34 + i * 0.09) * s]), 5, b.perak);
  k.tambah("kondensor", [b.kotak(1.5 * s, 0.75, 1.1 * s, x + 0.2, 0.55, z)], b.bajaCatTua);
  k.tambah("kondensor", [b.kotak(0.7 * s, y - 1.4 * s * 0.55, 0.6 * s, x + 0.4 * s, 1.05, z)], k.kulit);
  return { masuk: [x - 0.8 * s, y + 0.4 * s, z], keluar: [x - 0.55 * s, 0.45, z] };
}
