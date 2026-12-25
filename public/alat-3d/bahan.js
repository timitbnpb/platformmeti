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
  /** Bentuk dasar bertepi tumpul: tepi siku tidak menangkap kilau, jadi benda terlihat seperti kertas. Normal sisi dipertahankan supaya tepinya tampak membulat. */
  const bentuk = (pos, nor, sudut) => {
    const a = [], b = [], n = [], g = new THREE.BufferGeometry(), v = (i) => new THREE.Vector3().fromArray(pos, i * 3);
    for (const [i, j, k] of sudut) { const p = v(i), q = v(j), r = v(k), balik = q.clone().sub(p).cross(r.clone().sub(p)).dot(p.clone().add(q).add(r)) < 0; a.push(i, balik ? k : j, balik ? j : k); }
    for (const i of a) { b.push(...pos.slice(i * 3, i * 3 + 3)); n.push(...nor.slice(i * 3, i * 3 + 3)); }
    g.setAttribute("position", new THREE.Float32BufferAttribute(b, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3));
    return g;
  };
  bahan.kotak = (l, t, p, x = 0, y = 0, z = 0) => {
    const s = [l / 2, t / 2, p / 2], kecil = Math.min(l, t, p), c = kecil * 0.08;
    if (kecil < Math.max(l, t, p) * 0.012) return new THREE.BoxGeometry(l, t, p).translate(x, y, z).toNonIndexed(); // lembaran tipis: tepinya tak terlihat
    const pos = [], nor = [], T = [], id = (o, a) => o * 3 + a; // o = sudut 0..7, a = sumbu sisi yang memiliki titik ini
    for (let o = 0; o < 8; o++) for (let a = 0; a < 3; a++) for (let k = 0; k < 3; k++) { const m = o >> k & 1 ? 1 : -1; pos.push(m * (k === a ? s[k] : s[k] - c)); nor.push(k === a ? m : 0); }
    for (let a = 0; a < 3; a++) {
      const b = 1 << (a + 1) % 3, d = 1 << (a + 2) % 3;
      for (const o of [0, 1 << a]) T.push([id(o, a), id(o | b, a), id(o | b | d, a)], [id(o, a), id(o | b | d, a), id(o | d, a)]);
      for (const o of [0, b, d, b | d]) { const e = o | 1 << a, m = (a + 1) % 3, n = (a + 2) % 3; T.push([id(o, m), id(e, m), id(e, n)], [id(o, m), id(e, n), id(o, n)]); }
    }
    for (let o = 0; o < 8; o++) T.push([id(o, 0), id(o, 1), id(o, 2)]);
    return bentuk(pos, nor, T).translate(x, y, z);
  };
  bahan.tabung = (r, t, x = 0, y = 0, z = 0, sisi = 28) => {
    const c = Math.min(r, t) * 0.08, pos = [], nor = [], T = [];
    for (let i = 0; i < sisi; i++) { const q = i / sisi * Math.PI * 2, a = Math.cos(q), b = Math.sin(q); for (const [k, h, ny] of [[r - c, t / 2, 1], [r, t / 2 - c, 0], [r, c - t / 2, 0], [r - c, -t / 2, -1]]) { pos.push(a * k, h, b * k); nor.push(ny ? 0 : a, ny, ny ? 0 : b); } }
    for (let i = 0; i < sisi; i++) { const a = i * 4, b = (i + 1) % sisi * 4; for (let k = 0; k < 3; k++) T.push([a + k, b + k, b + k + 1], [a + k, b + k + 1, a + k + 1]); if (i > 0 && i < sisi - 1) T.push([0, a, a + 4], [3, a + 3, a + 7]); }
    return bentuk(pos, nor, T).translate(x, y, z);
  };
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
