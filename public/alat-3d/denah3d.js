/* Adegan denah hidup dari public/data/alat_denah.json: model alat dipakai ulang (mesh digabung per bahan per simpul),
   bentuk sederhana untuk yang belum punya model, dan pipa aliran dengan butir bergerak. Murni (bisa diuji di Node);
   dipasang lewat mesin3d.js. Skala skematik, bukan tata letak teknik. */
export const WARNA = { listrik: 0x8b4dff, panas: 0xe0402f, air: 0x2f7fe0, uap: 0xdce6ea, gas: 0xe8b510 };

/* label teks sebagai sprite; di Node (tanpa document) dilewati */
function label(THREE, teks, warna, tinggi) {
  if (!globalThis.document) return null;
  const k = document.createElement("canvas"), c = k.getContext("2d"), huruf = "700 44px Inter, Arial, sans-serif";
  c.font = huruf;
  k.width = Math.max(64, Math.ceil(c.measureText(teks).width) + 36); k.height = 64;
  c.font = huruf; c.textAlign = "center"; c.textBaseline = "middle";
  c.fillStyle = "#ffffff"; c.beginPath(); c.roundRect(2, 2, k.width - 4, 60, 30); c.fill();
  c.lineWidth = 6; c.strokeStyle = "#" + warna.toString(16).padStart(6, "0"); c.stroke();
  c.fillStyle = "#0e1b17"; c.fillText(teks, k.width / 2, 34);
  const peta = new THREE.CanvasTexture(k); peta.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: peta, transparent: true, depthTest: false }));
  s.scale.set((tinggi * k.width) / 64, tinggi, 1); s.renderOrder = 2;
  return s;
}

/* bentuk sederhana untuk alat tanpa model: daftar [geometri, bahan] di sekitar titik asal simpul */
function bentuk(THREE, b, nama) {
  const h = [], k = (m, l, t, p, x = 0, y = t / 2, z = 0) => h.push([b.kotak(l, t, p, x, y, z), m]);
  const s = (m, r, t, x = 0, y = t / 2, z = 0) => h.push([b.tabung(r, t, x, y, z, 20), m]);
  const rebah = (m, r, p, x, y, z = 0) => h.push([b.tabung(r, p, 0, 0, 0, 20).rotateZ(Math.PI / 2).translate(x, y, z), m]);
  if (nama === "penggabung") { s(b.baja, 0.05, 0.8); k(b.plastikPutih, 0.8, 0.7, 0.3, 0, 1.1); k(b.merah, 0.16, 0.16, 0.05, 0, 1.1, 0.17); }
  else if (nama === "jaringan") {
    for (const x of [-1, 1]) for (const z of [-1, 1]) h.push([b.pipa([[x, 0, z], [x * 0.25, 6, z * 0.25]], 0.07, 4, 6), b.baja]);
    for (const y of [4.4, 5.4, 6]) k(b.baja, 3, 0.1, 0.1, 0, y);
    for (const y of [1.5, 3]) { const w = 2 * (1 - y / 8); k(b.baja, w, 0.06, 0.06, 0, y, w / 2); k(b.baja, w, 0.06, 0.06, 0, y, -w / 2); }
  } else if (nama === "pemisah") { for (const x of [-0.6, 0.6]) for (const z of [-0.6, 0.6]) s(b.baja, 0.08, 1, x, 0.5, z); s(b.aluminium, 0.95, 3.4, 0, 2.7); h.push([new THREE.SphereGeometry(0.95, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 4.4, 0), b.aluminium]); }
  else if (nama === "injeksi") { k(b.beton, 1.8, 0.2, 1.8); s(b.baja, 0.18, 1.4, 0, 0.9); s(b.merah, 0.45, 0.1, 0, 1.3); }
  else if (nama === "turbin_uap") { k(b.beton, 4.6, 0.3, 2); rebah(b.bajaCat, 0.9, 1.1, -1.4, 1.4); rebah(b.bajaCat, 0.65, 0.8, -0.45, 1.4); rebah(b.baja, 0.18, 0.7, 0.3, 1.4); rebah(b.biru, 0.8, 1.6, 1.4, 1.4); }
  else if (nama === "kondensor") { for (const x of [-1.2, 1.2]) k(b.beton, 0.4, 0.5, 1.4, x); rebah(b.aluminium, 0.8, 3.4, 0, 1.3); rebah(b.baja, 0.86, 0.16, -1.7, 1.3); rebah(b.baja, 0.86, 0.16, 1.7, 1.3); }
  else if (nama === "menara_pendingin") { k(b.beton, 4.4, 0.4, 2.4); k(b.plastikPutih, 4, 1.8, 2, 0, 1.3); for (const x of [-1, 1]) { s(b.beton, 0.75, 0.7, x, 2.55); s(b.karet, 0.6, 0.05, x, 2.92); } }
  else if (nama === "bendung") { k(b.beton, 1, 3.2, 6, 0.8); k(b.biru, 3.4, 2.6, 6, -1.4); for (const z of [-2, 0, 2]) k(b.baja, 0.3, 0.7, 0.5, 0.8, 3.55, z); }
  else if (nama === "pipa_pesat") { h.push([b.pipa([[-4.5, 2.2, 0], [-1.5, 2, 0], [2, 0.8, 0], [4.6, 0.7, 0]], 0.42, 40, 14), b.bajaCat]); for (const [x, t] of [[-1.5, 1.6], [1.6, 0.55]]) k(b.beton, 0.6, t, 1.2, x); }
  else if (nama === "pembersih") { k(b.beton, 2.6, 0.2, 1.4); for (const x of [-0.6, 0.6]) { s(b.aluminium, 0.42, 2.2, x, 1.3); s(b.kuning, 0.44, 0.2, x, 1.8); } rebah(b.kuning, 0.07, 1.2, 0, 2.55); }
  else if (nama === "rumah") {
    for (const [x, z] of [[-1.4, -1.6], [1.4, 0], [-1.4, 1.8]]) {
      k(b.plastikPutih, 2, 1.4, 1.6, x, 0.7, z);
      h.push([new THREE.CylinderGeometry(0.02, 1.45, 0.9, 4, 1).rotateY(Math.PI / 4).translate(x, 1.85, z), b.porselen]);
      k(b.karet, 0.4, 0.8, 0.05, x, 0.4, z + 0.81);
    }
  } else if (nama === "ups") { for (let i = 0; i < 3; i++) { k(b.besiInti, 0.9, 2, 1, i * 0.95 - 0.95); k(b.biru, 0.5, 0.2, 0.04, i * 0.95 - 0.95, 1.6, 0.52); } }
  else if (nama === "rak") { for (let i = 0; i < 4; i++) for (const z of [-1.4, 1.4]) { k(b.karet, 0.75, 2.2, 1, i * 0.9 - 1.35, 1.1, z); for (let j = 0; j < 6; j++) k(b.api, 0.5, 0.04, 0.02, i * 0.9 - 1.35, 0.4 + j * 0.3, z + 0.51); } }
  else if (nama === "pendingin") { k(b.aluminium, 3.2, 1.5, 1.8, 0, 0.95); k(b.beton, 3.4, 0.2, 2); for (const x of [-0.8, 0.8]) s(b.karet, 0.6, 0.08, x, 1.76); }
  else throw new Error("bentuk tak dikenal: " + nama);
  return h;
}

/** d = satu baris alat_denah.json, model = { id: buat }, teks = (objek {id,en}) => string */
/* labelAlur: false di layar sempit, legenda dan daftar aliran sudah memuat teksnya */
export function susun(THREE, b, d, model, teks = (o) => o.id, { labelAlur = true } = {}) {
  const akar = new THREE.Group(), bagian = {};
  const posisi = { ...d.titik };

  d.simpul.forEach((x, i) => {
    const per = new Map(); // satu panggilan gambar per bahan per simpul
    const masuk = (geo, m) => (per.get(m) ?? per.set(m, []).get(m)).push(geo);
    if (x.alat) {
      const asli = model[x.alat](THREE, b).akar, sk = x.skala ?? 1, [nx, nz, dx, dz] = x.n ?? [1, 1, 0, 0];
      asli.updateMatrixWorld(true);
      asli.traverse((o) => {
        if (!o.isMesh) return;
        for (let u = 0; u < nx; u++) for (let v = 0; v < nz; v++) {
          masuk(o.geometry.clone().applyMatrix4(o.matrixWorld).scale(sk, sk, sk).translate((u - (nx - 1) / 2) * dx, 0, (v - (nz - 1) / 2) * dz), o.material);
        }
        o.geometry.dispose();
      });
    } else for (const [geo, m] of bentuk(THREE, b, x.bentuk)) masuk(geo, m);
    const g = new THREE.Group();
    for (const [m, daftar] of per) g.add(b.gabung(daftar, m));
    const atas = new THREE.Box3().setFromObject(g).max.y;
    const nomor = label(THREE, String(i + 1), 0x0a5c47, 0.9);
    if (nomor) { nomor.position.set(0, atas + 0.7, 0); g.add(nomor); }
    g.position.set(x.pos[0], 0, x.pos[1]);
    bagian[x.k] = g; posisi[x.k] = x.pos; akar.add(g);
  });

  // pelat tanah, dan gedung terpotong: lantai, dinding belakang dan kiri saja, tanpa atap
  const kotak = new THREE.Box3().setFromObject(akar).expandByScalar(0.8);
  for (const [x, z] of Object.values(posisi)) kotak.expandByPoint(new THREE.Vector3(x, 0, z));
  const c = kotak.getCenter(new THREE.Vector3()), u = kotak.getSize(new THREE.Vector3());
  akar.add(b.gabung([b.kotak(u.x, 0.1, u.z, c.x, -0.07, c.z)], new THREE.MeshStandardMaterial({ color: 0x5b6a64, roughness: 0.95 }))); // gelap supaya aliran uap dan butirnya terbaca
  for (const [x, z, l, p] of d.gedung ?? []) {
    akar.add(b.gabung([b.kotak(l, 0.06, p, x, 0, z)], b.plastikPutih));
    akar.add(b.gabung([b.kotak(l, 1.2, 0.15, x, 0.6, z - p / 2), b.kotak(0.15, 1.2, p, x - l / 2, 0.6, z)], b.betonBelah));
  }

  // aliran: pipa berpendar mengikuti siku-siku, butir bergerak dari "dari" ke "ke"
  const butir = [], m3 = new THREE.Vector3();
  for (const a of d.alur) {
    const dari = posisi[a.dari], ke = posisi[a.ke];
    const titik = [dari, ...(a.lewat ?? (dari[0] === ke[0] || dari[1] === ke[1] ? [] : [[ke[0], dari[1]]])), ke].map(([x, z]) => new THREE.Vector3(x, 0.22, z));
    const jalur = new THREE.CurvePath();
    for (let i = 1; i < titik.length; i++) jalur.add(new THREE.LineCurve3(titik[i - 1], titik[i]));
    const warna = WARNA[a.jenis], panjang = jalur.getLength();
    const nyala = new THREE.MeshStandardMaterial({ color: warna, emissive: warna, emissiveIntensity: 0.75, roughness: 0.4 });
    const pipa = new THREE.Mesh(new THREE.TubeGeometry(jalur, Math.ceil(panjang * 6), 0.09, 8), nyala);
    const n = Math.max(1, Math.round(panjang / 1.2));
    const titikGerak = new THREE.InstancedMesh(new THREE.ConeGeometry(0.21, 0.5, 10).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: warna, emissiveIntensity: 0.45 }), n);
    titikGerak.frustumCulled = false;
    akar.add(pipa, titikGerak);
    butir.push({ jalur, panjang, n, mesh: titikGerak });
    // label di tengah pipa, digeser per alur (a.label_geser = [x, z] meter) supaya tidak menutupi alat dan nomor
    const s = labelAlur && label(THREE, teks(a.label), warna, 0.62);
    if (s) {
      const [gx, gz] = a.label_geser ?? [0, 2.2];
      s.position.copy(jalur.getPointAt(0.5)).add(m3.set(gx, 0, gz)).y = 0.3; akar.add(s);
    }
  }
  const m = new THREE.Object3D();
  const gerak = (detik) => {
    for (const x of butir) {
      for (let i = 0; i < x.n; i++) {
        const p = (i / x.n + (detik * 1.3) / x.panjang) % 1;
        x.jalur.getPointAt(p, m.position);
        m.lookAt(x.jalur.getTangentAt(p).add(m.position));
        m.updateMatrix(); x.mesh.setMatrixAt(i, m.matrix);
      }
      x.mesh.instanceMatrix.needsUpdate = true;
    }
  };
  gerak(0);
  return { akar, bagian, urai: {}, gerak, rapat: 0.73, miring: [0.28, 0.8, 1] };
}
