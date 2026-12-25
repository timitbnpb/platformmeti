/* Bahan bersama semua model alat, plus penggabung geometri. Murni (tanpa DOM) supaya model bisa diuji di Node.
   Warna adegan 3D ditulis sebagai angka: ini warna benda, bukan warna antarmuka. */
export function buatBahan(THREE) {
  const std = (color, roughness = 0.6, metalness = 0, lain) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...lain });
  const tembus = (color, opacity, roughness = 0.1) => std(color, roughness, 0, { transparent: true, opacity, depthWrite: false });
  const bahan = {
    aluminium: std(0xc4c9ce, 0.38, 0.85), baja: std(0x8f979e, 0.45, 0.7), bajaCat: std(0x7d8f86, 0.5, 0.25), bajaCatTua: std(0x61736a, 0.55, 0.25),
    tembaga: std(0xc0713a, 0.35, 0.9), perak: std(0xdfe3e6, 0.3, 0.9), besiInti: std(0x4a5058, 0.5, 0.6), kertas: std(0xc9a46a, 0.85),
    porselen: std(0x6b3522, 0.18, 0.05), karet: std(0x17191b, 0.7), plastikPutih: std(0xe8ebec, 0.45), beton: std(0xa9a59c, 0.95),
    selSurya: std(0x14264a, 0.22, 0.35), kuning: std(0xd9a514, 0.5, 0.1), biru: std(0x2b6fb5, 0.4),
    merah: std(0xb23a2c, 0.45, 0.2), papan: std(0x1f6b45, 0.55, 0.1), bilah: std(0xf1f3f2, 0.4), betonBelah: std(0xb4afa4, 0.95, 0, { side: THREE.DoubleSide }), bajaBelah: std(0x7d8f86, 0.5, 0.3, { side: THREE.DoubleSide }),
    perakBelah: std(0xe6e9ec, 0.28, 0.8, { side: THREE.DoubleSide }),
    lumpur: tembus(0x6b4f22, 0.55, 0.4), gas: tembus(0xe8c84a, 0.26, 0.3), api: std(0x3f8cff, 0.4, 0, { emissive: 0x1e5ae0, emissiveIntensity: 0.9 }),
    kaca: tembus(0xbfe0ee, 0.2, 0.05), perekat: tembus(0xf2efe2, 0.16, 0.5), minyak: tembus(0xc98a12, 0.28, 0.15),
    airJernih: tembus(0x3f9be8, 0.5, 0.15), laut: tembus(0x1d6f9e, 0.42, 0.2), bara: std(0xff8a2a, 0.6, 0, { emissive: 0xd9480f, emissiveIntensity: 0.9 }),
  };

  /** Gabungkan banyak geometri jadi satu mesh (satu panggilan gambar). */
  bahan.gabung = (daftar, m) => {
    const pos = [], nor = [];
    for (const g of daftar) {
      const h = g.index ? g.toNonIndexed() : g;
      for (const x of h.attributes.position.array) pos.push(x);
      for (const x of h.attributes.normal.array) nor.push(x);
      g.dispose(); if (h !== g) h.dispose();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    const mesh = new THREE.Mesh(geo, m);
    mesh.castShadow = !m.transparent; mesh.receiveShadow = !m.transparent;
    return mesh;
  };
  bahan.kotak = (l, t, p, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(l, t, p).translate(x, y, z);
  bahan.tabung = (r, t, x = 0, y = 0, z = 0, sisi = 16) => new THREE.CylinderGeometry(r, r, t, sisi).translate(x, y, z);
  /** Perakit model: tambah(kunci, geometri, bahan) menaruh satu mesh ke bagian; pusatkan() menaruh titik asal di tengah alas. */
  bahan.rakit = (akar = new THREE.Group(), bagian = {}) => { // beri akar dan bagian model lain untuk menambahinya
    const tambah = (kunci, geo, m) => {
      const g = bagian[kunci] ?? (bagian[kunci] = new THREE.Group());
      g.add(bahan.gabung([].concat(geo), m)); akar.add(g);
    };
    const pusatkan = () => {
      const k = new THREE.Box3().setFromObject(akar), c = k.getCenter(new THREE.Vector3());
      akar.traverse((o) => o.geometry?.translate(-c.x, -k.min.y, -c.z));
    };
    return { akar, bagian, tambah, pusatkan };
  };
  /** Pipa lengkung lewat titik-titik [x,y,z]. */
  bahan.pipa = (titik, r, ruas = 32, sisi = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(titik.map((p) => new THREE.Vector3(...p)), false, "catmullrom", 0.2), ruas, r, sisi);
  /** Kulit dari deret penampang (tiap penampang = daftar Vector3 sama panjang), dirangkai berurutan. */
  bahan.loft = (deret, { tutup = false } = {}) => {
    const n = deret[0].length, pos = deret.flatMap((s) => s.flatMap((p) => [p.x, p.y, p.z])), idx = [];
    for (let i = 0; i < deret.length - 1; i++) for (let j = 0; j < n - 1; j++) {
      const a = i * n + j, c = a + n;
      idx.push(a, c, a + 1, a + 1, c, c + 1);
    }
    if (tutup) for (const i of [0, deret.length - 1]) for (let j = 1; j < n - 1; j++) idx.push(i * n, i * n + (i ? j + 1 : j), i * n + (i ? j : j + 1));
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  };
  return bahan;
}
