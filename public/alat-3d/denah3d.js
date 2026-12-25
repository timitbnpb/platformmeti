/* Adegan denah hidup dari public/data/alat_denah.json: model alat dipakai ulang (mesh digabung per bahan per simpul),
   bentuk sederhana untuk yang belum punya model, dan pipa aliran dengan butir bergerak. Murni (bisa diuji di Node);
   dipasang lewat mesin3d.js. Skala skematik, bukan tata letak teknik. */
import { uraiOtomatis } from "./urai.js";
export const WARNA = { listrik: 0x8b4dff, panas: 0xe0402f, air: 0x2f7fe0, uap: 0xdce6ea, gas: 0xe8b510, bahan: 0x9a5b22 };

/* bahan tambahan khusus denah, disimpan di objek bahan supaya ikut dibuang mesin3d */
function tambahBahan(THREE, b) {
  const std = (color, roughness = 0.8, lain) => new THREE.MeshStandardMaterial({ color, roughness, ...lain });
  b.tanah ??= std(0x8a6a45, 0.98); b.daun ??= std(0x4f7d3a, 0.9); b.kayu ??= std(0xb07b3e, 0.85); b.genteng ??= std(0xa8492f, 0.7);
  b.abu ??= std(0x77736e, 0.98); b.airSungai ??= std(0x2f7fa8, 0.15); b.bara ??= std(0xff8a1f, 0.5, { emissive: 0xe0500a, emissiveIntensity: 1.1 });
  b.airLaut ??= std(0x1673a8, 0.1, { emissive: 0x0d5f94, emissiveIntensity: 0.45, transparent: true, opacity: 0.3, depthWrite: false });
}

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
  const pipa = (m, titik, r, ruas = 24) => h.push([b.pipa(titik, r, ruas, 8), m]);
  const geo = (m, g) => h.push([g, m]);
  const bola = (m, r, x, y, z = 0) => geo(m, new THREE.SphereGeometry(r, 14, 10).translate(x, y, z));
  const tumpuk = (m, r, t, x, y, z = 0, sisi = 16) => geo(m, new THREE.ConeGeometry(r, t, sisi).translate(x, y + t / 2, z));
  const rebahZ = (m, r, p, x, y, z = 0) => geo(m, b.tabung(r, p, 0, 0, 0, 20).rotateX(Math.PI / 2).translate(x, y, z));
  // atap pelana: segitiga (lihat dari samping) diekstrusi sepanjang x
  const pelana = (m, lebar, dalam, tinggi, y, x = 0, z = 0) => {
    const f = new THREE.Shape([new THREE.Vector2(-dalam / 2, 0), new THREE.Vector2(dalam / 2, 0), new THREE.Vector2(0, tinggi)]);
    geo(m, new THREE.ExtrudeGeometry(f, { depth: lebar, bevelEnabled: false }).rotateY(Math.PI / 2).translate(x - lebar / 2, y, z));
  };
  // modul surya miring: nx x nz keping menghadap +Z, pusat (x, y, z), kemiringan sudut (radian)
  const modul = (nx, nz, l, p, x, y, z, sudut) => {
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const u = (i - (nx - 1) / 2) * (l + 0.06), v = (j - (nz - 1) / 2) * (p + 0.06);
      for (const [m, lx, t, pz, dy] of [[b.aluminium, l, 0.05, p, 0], [b.selSurya, l - 0.08, 0.02, p - 0.08, 0.035], [b.aluminium, 0.02, 0.01, p - 0.08, 0.05], [b.aluminium, l - 0.08, 0.01, 0.02, 0.05]])
        geo(m, b.kotak(lx, t, pz).translate(u, dy, v).rotateX(sudut).translate(x, y, z));
    }
  };
  if (nama === "rumah_atap") {
    k(b.plastikPutih, 4.6, 2.2, 3.4, 0, 1.1); pelana(b.genteng, 5, 4, 1.5, 2.2);
    k(b.karet, 0.8, 1.5, 0.05, -1.4, 0.75, 1.72); for (const x of [0.1, 1.4]) { k(b.biru, 0.9, 0.7, 0.05, x, 1.3, 1.72); k(b.plastikPutih, 0.04, 0.7, 0.06, x, 1.3, 1.73); }
    const sudut = Math.atan(1.5 / 2);
    modul(5, 2, 0.8, 1.05, 0, 3.02, 1.04, sudut);
  } else if (nama === "kotak_listrik") {
    k(b.plastikPutih, 1.6, 1.8, 0.2, 0, 0.9); k(b.aluminium, 0.9, 0.8, 0.12, 0, 1.2, 0.16);
    for (let i = 0; i < 5; i++) { k(b.karet, 0.12, 0.3, 0.08, -0.3 + i * 0.15, 1.2, 0.25); k(i ? b.biru : b.merah, 0.06, 0.08, 0.04, -0.3 + i * 0.15, 1.26, 0.3); }
  } else if (nama === "peralatan") {
    k(b.plastikPutih, 0.9, 1.9, 0.8, -1.1); k(b.karet, 0.92, 0.03, 0.02, -1.1, 1.25, 0.42); k(b.aluminium, 0.06, 0.4, 0.06, -0.8, 1.5, 0.44);
    k(b.kayu, 1.5, 0.5, 0.6, 0.4); k(b.karet, 1.4, 0.85, 0.08, 0.4, 1.05); k(b.biru, 1.26, 0.72, 0.02, 0.4, 1.05, 0.05);
    s(b.baja, 0.04, 1.7, 1.7); tumpuk(b.kuning, 0.4, 0.45, 1.7, 1.6); s(b.baja, 0.28, 0.06, 1.7);
  } else if (nama === "meter") {
    s(b.baja, 0.07, 1.2); k(b.plastikPutih, 0.8, 1, 0.3, 0, 1.6); k(b.karet, 0.56, 0.26, 0.03, 0, 1.82, 0.16); k(b.papan, 0.48, 0.18, 0.02, 0, 1.82, 0.18);
    for (const x of [-0.16, 0.16]) s(b.merah, 0.05, 0.05, x, 1.35, 0.17);
  } else if (nama === "tiang") {
    s(b.beton, 0.14, 5.6); for (const y of [5.4, 4.8]) { k(b.baja, 1.8, 0.1, 0.1, 0, y); for (const x of [-0.8, -0.4, 0.4, 0.8]) s(b.porselen, 0.06, 0.18, x, y + 0.14); }
    for (const x of [-0.8, 0.8]) pipa(b.karet, [[x, 5.6, 0], [x + 1.1, 5.2, 0], [x + 2.2, 5.5, 0]], 0.02, 12);
    s(b.bajaCat, 0.34, 0.7, 0.35, 3.8); k(b.kuning, 0.3, 0.3, 0.04, 0, 1.6, 0.15);
  } else if (nama === "terapung") {
    for (let r = 0; r < 4; r++) {
      const z = (r - 1.5) * 1.9;
      for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 1.15; for (const dz of [-0.5, 0.5]) k(i % 2 ? b.plastikPutih : b.biru, 1.05, 0.24, 0.42, x, 0.12, z + dz); k(b.aluminium, 0.06, 0.34, 0.06, x, 0.4, z - 0.35); }
      modul(6, 1, 1.09, 1.15, 0, 0.5, z, 0.24);
      k(b.kuning, 7.4, 0.08, 0.34, 0, 0.2, z + 0.9);
    }
    for (const x of [-3.9, 3.9]) for (const z of [-3.6, 3.6]) { pipa(b.karet, [[x * 0.9, 0.2, z * 0.9], [x * 1.12, 0.14, z * 1.12], [x * 1.3, 0.05, z * 1.3]], 0.04, 8); bola(b.merah, 0.22, x * 1.3, 0.15, z * 1.3); }
  } else if (nama === "bendung_kecil") {
    k(b.airSungai, 2, 0.5, 4.6, -1.1, 0.25); k(b.beton, 0.6, 0.9, 4.6, 0.2); for (let i = 0; i < 7; i++) bola(b.abu, 0.28, 0.75 + (i % 2) * 0.3, 0.12, -2 + i * 0.65);
    k(b.beton, 1.6, 1.2, 0.3, -0.2, 0.6, 2.4); k(b.beton, 1.6, 1.2, 0.3, -0.2, 0.6, -2.4);
    for (let i = 0; i < 6; i++) k(b.besiInti, 0.06, 1, 0.06, 0.55, 0.8, -0.5 + i * 0.2); s(b.merah, 0.3, 0.05, 0.5, 1.75); s(b.baja, 0.04, 0.5, 0.5, 1.5);
  } else if (nama === "bak_pengendap" || nama === "bak_penenang") {
    const y = nama === "bak_penenang" ? 2.3 : 0;
    if (y) { geo(b.tanah, new THREE.CylinderGeometry(1.7, 2.6, y, 8).translate(0, y / 2, 0)); for (const [x, z] of [[-1.9, 1.3], [-1.2, -1.9], [0.4, 2.1]]) { s(b.kayu, 0.08, 0.8, x, 0.6, z); tumpuk(b.daun, 0.55, 1.3, x, 0.9, z); } }
    k(b.beton, 2.4, 0.1, 1.7, 0, y + 0.05); k(b.airSungai, 2.2, 0.35, 1.5, 0, y + 0.27);
    for (const z of [-0.85, 0.85]) k(b.beton, 2.5, 0.7, 0.14, 0, y + 0.35, z); for (const x of [-1.2, 1.2]) k(b.beton, 0.14, 0.7, 1.7, x, y + 0.35);
    if (y) for (let i = 0; i < 8; i++) k(b.besiInti, 0.05, 0.75, 0.05, 0.9, y + 0.45, -0.7 + i * 0.2); else k(b.kayu, 0.1, 0.6, 1.4, 0.2, 0.6);
  } else if (nama === "pipa_miring") {
    pipa(b.bajaCat, [[-2.2, 2.5, 0], [-1.6, 2.36, 0], [1.6, 0.74, 0], [2.3, 0.6, 0]], 0.3, 32);
    for (const [x, t] of [[-1.3, 1.9], [0, 1.25], [1.3, 0.6]]) k(b.beton, 0.4, t, 0.9, x);
    for (const x of [-1.6, -0.5, 0.6]) geo(b.besiInti, new THREE.TorusGeometry(0.32, 0.045, 6, 20).rotateY(Math.PI / 2).rotateZ(-0.47).translate(x, 2.36 - (x + 1.6) * 0.506, 0));
  } else if (nama === "rumah_turbin") {
    k(b.beton, 3.8, 0.2, 2.8); k(b.plastikPutih, 3.8, 2.1, 0.12, 0, 1.15, -1.35); k(b.plastikPutih, 0.12, 2.1, 2.8, 1.85, 1.15);
    geo(b.genteng, b.kotak(4.2, 0.1, 1.5).rotateX(0.45).translate(0, 2.45, -1));
    rebahZ(b.biru, 0.7, 0.9, -0.9, 1, 0); k(b.biru, 0.5, 0.9, 0.9, -1.55, 0.65); rebahZ(b.baja, 0.45, 0.06, -0.9, 1, 0.5); for (let i = 0; i < 8; i++) geo(b.perak, b.kotak(0.8, 0.05, 0.02).rotateZ((i * Math.PI) / 8).translate(-0.9, 1, 0.55));
    rebahZ(b.besiInti, 0.55, 0.12, -0.9, 1, 0.75); rebahZ(b.besiInti, 0.26, 0.12, 0.8, 0.75, 0.75);
    pipa(b.karet, [[-0.9, 1.55, 0.75], [0.8, 1.01, 0.75]], 0.035, 2); pipa(b.karet, [[-0.9, 0.45, 0.75], [0.8, 0.49, 0.75]], 0.035, 2);
    rebahZ(b.bajaCatTua, 0.5, 0.9, 0.8, 0.75, 0.1); k(b.bajaCatTua, 0.9, 0.2, 0.9, 0.8, 0.3, 0.1);
  } else if (nama === "gudang_biomassa") {
    k(b.beton, 4.4, 0.15, 3.4); for (const x of [-2, 2]) for (const z of [-1.5, 1.5]) s(b.baja, 0.08, 2.6, x, 1.3, z);
    geo(b.genteng, b.kotak(4.6, 0.1, 2.2).rotateX(-0.25).translate(0, 2.8, -0.9));
    for (const [x, z, r] of [[-1, -0.3, 1.15], [0.2, -0.6, 0.9], [-0.3, 0.6, 0.75]]) tumpuk(b.kayu, r, r * 0.95, x, 0.1, z, 9);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3 - i; j++) geo(b.kayu, b.tabung(0.17, 1.4, 0, 0, 0, 10).rotateX(Math.PI / 2).translate(1.1 + j * 0.36 + i * 0.18, 0.32 + i * 0.3, 0.6));
    geo(b.karet, b.kotak(2.6, 0.08, 0.5).rotateZ(0.42).translate(2.6, 1.05, -0.4)); s(b.baja, 0.06, 1.3, 3.2, 0.65, -0.4);
    for (let i = 0; i < 4; i++) bola(b.kayu, 0.14, 1.8 + i * 0.5, 0.82 + i * 0.22, -0.4);
  } else if (nama === "ketel") {
    k(b.beton, 3.2, 0.2, 2.6); k(b.bajaCat, 2.4, 3.6, 2, 0, 2); for (const y of [1.3, 2.4, 3.5]) k(b.baja, 2.5, 0.08, 2.1, 0, y);
    k(b.karet, 1.2, 0.9, 0.06, 0, 0.85, 1.02); k(b.bara, 0.95, 0.65, 0.04, 0, 0.85, 1.06); for (let i = 0; i < 4; i++) k(b.besiInti, 0.05, 0.66, 0.02, -0.36 + i * 0.24, 0.85, 1.09);
    for (let i = 0; i < 3; i++) tumpuk(b.bara, 0.14, 0.4, -0.25 + i * 0.25, 0.55, 1.12, 8);
    rebah(b.aluminium, 0.5, 2.7, 0, 4.35); for (const x of [-1.35, 1.35]) bola(b.aluminium, 0.5, x, 4.35);
    for (let i = 0; i < 5; i++) pipa(b.baja, [[-0.9 + i * 0.45, 4, 0.7], [-0.9 + i * 0.45, 2.8, 1.12], [-0.9 + i * 0.45, 1.6, 1.08]], 0.06, 12);
  } else if (nama === "penyaring") {
    k(b.beton, 4, 0.2, 2.2); for (const x of [-1.5, -0.2]) for (const z of [-0.7, 0.7]) s(b.baja, 0.08, 1.2, x, 0.7, z);
    k(b.aluminium, 2, 1.8, 1.7, -0.85, 2.2); for (let i = 0; i < 4; i++) s(b.plastikPutih, 0.2, 0.3, -1.6 + i * 0.5, 3.25);
    for (const x of [-1.35, -0.35]) geo(b.baja, new THREE.ConeGeometry(0.65, 0.8, 4).rotateY(Math.PI / 4).rotateX(Math.PI).translate(x, 0.95, 0));
    rebah(b.baja, 0.22, 0.9, 0.55, 2); geo(b.beton, new THREE.CylinderGeometry(0.34, 0.55, 6, 18).translate(1.35, 3.1, 0));
    for (const y of [5.3, 5.8]) s(b.merah, 0.4, 0.22, 1.35, y);
    for (const [r, x, y] of [[0.28, 1.45, 6.5], [0.4, 1.75, 6.95]]) bola(b.plastikPutih, r, x, y);
  } else if (nama === "bunker_sampah") {
    k(b.beton, 4.4, 0.15, 3.6); k(b.beton, 4.4, 1.5, 0.18, 0, 0.75, -1.8); for (const x of [-2.2, 2.2]) k(b.beton, 0.18, 1.5, 3.6, x, 0.75); k(b.beton, 4.4, 0.6, 0.18, 0, 0.3, 1.8);
    const isi = [b.karet, b.biru, b.plastikPutih, b.daun, b.kuning, b.merah, b.kayu, b.abu];
    for (let i = 0; i < 90; i++) { const x = ((i * 37) % 40) / 10 - 2, z = ((i * 23) % 32) / 10 - 1.6, y = 0.3 + ((i * 7) % 6) / 10 + Math.max(0, 0.5 - Math.abs(x + 0.6) * 0.4); geo(isi[i % 8], i % 3 ? new THREE.DodecahedronGeometry(0.26).translate(x, y, z) : b.kotak(0.4, 0.22, 0.3).rotateY(i).translate(x, y, z)); }
    for (const x of [-2.2, 2.2]) s(b.baja, 0.09, 4.2, x, 2.1, -1.8); k(b.kuning, 4.6, 0.25, 0.25, 0, 4.2, -1.8); k(b.kuning, 0.3, 0.2, 2, 0.6, 4.2, -0.9);
    s(b.karet, 0.03, 1.8, 0.6, 3.25, 0); bola(b.kuning, 0.22, 0.6, 2.35);
    for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; pipa(b.besiInti, [[0.6, 2.3, 0], [0.6 + Math.cos(a) * 0.5, 2, Math.sin(a) * 0.5], [0.6 + Math.cos(a) * 0.2, 1.55, Math.sin(a) * 0.2]], 0.06, 10); }
    // truk sampah di depan bak
    k(b.daun, 1.8, 1.1, 1.1, -0.9, 1.15, 3.1); k(b.daun, 0.8, 0.95, 1.1, 0.5, 1.05, 3.1); k(b.kaca, 0.05, 0.4, 0.9, 0.92, 1.25, 3.1); k(b.karet, 2.7, 0.15, 0.9, -0.45, 0.52, 3.1);
    for (const x of [-1.45, -0.75, 0.55]) for (const z of [2.55, 3.65]) rebahZ(b.karet, 0.33, 0.22, x, 0.33, z);
  } else if (nama === "abu") {
    k(b.beton, 2.6, 0.15, 2); k(b.beton, 2.6, 0.8, 0.15, 0, 0.4, -1); for (const x of [-1.3, 1.3]) k(b.beton, 0.15, 0.8, 2, x, 0.4);
    for (const [x, z, r] of [[-0.5, -0.2, 0.75], [0.5, 0.1, 0.65], [0, -0.4, 0.8]]) tumpuk(b.abu, r, r * 1.1, x, 0.1, z, 11);
  } else if (nama === "tangki_air") {
    for (const x of [-0.8, 0.8]) for (const z of [-0.8, 0.8]) s(b.baja, 0.08, 1.4, x, 0.7, z); k(b.baja, 2, 0.1, 2, 0, 1.45);
    s(b.biru, 1.05, 1.9, 0, 2.45); for (const y of [2, 2.9]) s(b.plastikPutih, 1.08, 0.08, 0, y); tumpuk(b.biru, 1.05, 0.4, 0, 3.4); pipa(b.baja, [[0.9, 1.8, 0], [1.4, 1.5, 0], [1.45, 0.2, 0]], 0.08);
  } else if (nama === "kompresor") {
    k(b.beton, 3.2, 0.25, 1.8); rebah(b.biru, 0.55, 1.1, -0.85, 0.85); for (let i = 0; i < 7; i++) rebah(b.biru, 0.6, 0.04, -1.3 + i * 0.15, 0.85); rebah(b.baja, 0.14, 0.4, -0.1, 0.85);
    k(b.bajaCatTua, 1.2, 0.8, 0.9, 0.65, 0.65);
    for (const x of [0.35, 0.95]) { s(b.aluminium, 0.24, 0.7, x, 1.4); for (let i = 0; i < 5; i++) s(b.aluminium, 0.32, 0.035, x, 1.2 + i * 0.12); }
    pipa(b.perak, [[0.35, 1.75, 0], [0.45, 2.15, 0], [0.85, 2.15, 0], [0.95, 1.75, 0]], 0.08); pipa(b.perak, [[0.95, 1.5, 0.2], [1.5, 1.4, 0.3], [1.55, 0.25, 0.3]], 0.08); s(b.plastikPutih, 0.16, 0.08, 0.65, 0.7, 0.5);
  } else if (nama === "tangki_h2") {
    k(b.beton, 4.2, 0.2, 3.4);
    for (const z of [-1, 0.1, 1.2]) { rebah(b.plastikPutih, 0.46, 3, 0, 0.95, z); for (const x of [-1.5, 1.5]) bola(b.plastikPutih, 0.46, x, 0.95, z); for (const x of [-0.9, 0.9]) k(b.beton, 0.3, 0.55, 0.8, x, 0.45, z); rebah(b.merah, 0.47, 0.18, 0, 0.95, z); s(b.merah, 0.1, 0.25, 1.1, 1.5, z); }
    pipa(b.perak, [[1.1, 1.65, -1], [1.1, 1.65, 1.2]], 0.05, 4);
  } else if (nama === "sel_bahan_bakar") {
    k(b.beton, 2.6, 0.2, 1.8);
    for (let i = 0; i < 14; i++) k(i % 2 ? b.besiInti : b.perak, 0.09, 1.2, 1, -0.75 + i * 0.1, 0.95);
    for (const x of [-0.9, 0.68]) k(b.biru, 0.18, 1.4, 1.2, x, 0.95);
    for (const y of [0.45, 1.45]) rebah(b.baja, 0.04, 1.9, -0.1, y, 0.56);
    k(b.plastikPutih, 0.6, 1.4, 1.2, 1.1, 0.9); for (const y of [0.6, 1.2]) rebahZ(b.karet, 0.22, 0.04, 1.1, y, 0.62);
  } else if (nama === "industri") {
    k(b.beton, 4.6, 0.15, 3); k(b.plastikPutih, 3.4, 1.8, 2.4, -0.4, 0.95);
    for (let i = 0; i < 3; i++) { const f = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(1.13, 0), new THREE.Vector2(0, 0.7)]); geo(b.baja, new THREE.ExtrudeGeometry(f, { depth: 2.4, bevelEnabled: false }).translate(-2.1 + i * 1.133, 1.85, -1.2)); }
    for (const x of [-1.5, -0.4, 0.7]) k(b.biru, 0.6, 0.45, 0.05, x, 1.2, 1.22); k(b.karet, 0.6, 0.8, 0.05, -0.4, 0.4, 1.23);
    for (const x of [1.7, 2.2]) { s(b.beton, 0.2, 3.8, x, 1.9, -0.6); s(b.merah, 0.22, 0.25, x, 3.6, -0.6); }
  } else if (nama === "turbin_arus") {
    for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3, x = Math.sin(a) * 1.3, z = Math.cos(a) * 1.3; pipa(b.kuning, [[x, 0.2, z], [0, 1.1, 0]], 0.14, 2); s(b.beton, 0.42, 0.35, x, 0.18, z); }
    s(b.kuning, 0.24, 1.5, 0, 1.7); rebahZ(b.kuning, 0.42, 1.7, 0, 2.5, -0.1); bola(b.kuning, 0.42, 0, 2.5, -0.95); geo(b.plastikPutih, new THREE.ConeGeometry(0.4, 0.6, 18).rotateX(Math.PI / 2).translate(0, 2.5, 1.2));
    const daun = new THREE.Shape([[-0.13, 0.2], [0.2, 0.2], [0.34, 0.75], [0.1, 1.85], [-0.05, 1.85], [-0.18, 0.75]].map((p) => new THREE.Vector2(...p)));
    for (let i = 0; i < 3; i++) geo(b.bilah, new THREE.ExtrudeGeometry(daun, { depth: 0.07, bevelEnabled: false }).rotateZ((i * Math.PI * 2) / 3).translate(0, 2.5, 0.85));
  } else if (nama === "hub_laut") {
    k(b.beton, 1.8, 0.3, 1.4); k(b.kuning, 1.2, 0.7, 0.9, 0, 0.65); for (const x of [-0.35, 0, 0.35]) rebahZ(b.karet, 0.11, 0.2, x, 0.65, 0.52);
    pipa(b.karet, [[-4.6, 0.15, 0], [-3, 0.12, 0.8], [-1.6, 0.12, 0.5], [-0.35, 0.65, 0.6]], 0.09);
  } else if (nama === "rumah_kontrol") {
    k(b.beton, 3.2, 0.3, 2.4); k(b.plastikPutih, 2.8, 1.8, 2, 0, 1.2); k(b.bajaCatTua, 3, 0.16, 2.2, 0, 2.18);
    k(b.karet, 0.6, 1.3, 0.05, -0.8, 0.95, 1.02); for (const x of [0.15, 0.9]) k(b.biru, 0.55, 0.45, 0.05, x, 1.35, 1.02); k(b.kuning, 0.3, 0.3, 0.04, -0.2, 1.6, 1.02); s(b.baja, 0.03, 1, 1.1, 2.7, -0.6);
  } else if (nama === "penggabung") { s(b.baja, 0.05, 0.8); k(b.plastikPutih, 0.8, 0.7, 0.3, 0, 1.1); k(b.merah, 0.16, 0.16, 0.05, 0, 1.1, 0.17); }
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
  const asing = (d.langkah ?? []).filter((l) => !d.simpul.some((x) => x.k === l.sorot));
  if (asing.length) throw new Error(`denah ${d.id}: sorot tak dikenal: ${asing.map((l) => l.sorot).join(", ")}`);
  tambahBahan(THREE, b);
  const akar = new THREE.Group(), bagian = {};
  const posisi = { ...d.titik }; // [x, z, tinggi aliran]

  const pecahan = []; // per simpul: { g, x } untuk urai
  d.simpul.forEach((x, i) => {
    const per = new Map(); // satu panggilan gambar per bahan per simpul
    const masuk = (geo, m) => (per.get(m) ?? per.set(m, []).get(m)).push(geo);
    const sk = x.skala ?? 1;
    if (x.alat) {
      const asli = model[x.alat](THREE, b).akar, [nx, nz, dx, dz] = x.n ?? [1, 1, 0, 0];
      asli.updateMatrixWorld(true);
      asli.traverse((o) => {
        if (!o.isMesh) return;
        for (let u = 0; u < nx; u++) for (let v = 0; v < nz; v++) {
          masuk(o.geometry.clone().applyMatrix4(o.matrixWorld).scale(sk, sk, sk).translate((u - (nx - 1) / 2) * dx, 0, (v - (nz - 1) / 2) * dz), o.material);
        }
        o.geometry.dispose();
      });
    } else for (const [geo, m] of bentuk(THREE, b, x.bentuk)) masuk(geo.scale(sk, sk, sk), m);
    const g = new THREE.Group();
    const utuh = new THREE.Group();
    for (const [m, daftar] of per) utuh.add(b.gabung(daftar, m));
    g.add(utuh); pecahan.push({ g, x, utuh });
    const atas = new THREE.Box3().setFromObject(g).max.y;
    const nomor = label(THREE, String(i + 1), 0x0a5c47, 0.9);
    if (nomor) { const [nx, ny] = x.nomor ?? [0, atas + 0.7]; nomor.position.set(nx, ny, 0); g.add(nomor); }
    g.position.set(x.pos[0], 0, x.pos[1]);
    bagian[x.k] = g; posisi[x.k] = [...x.pos, x.tinggi]; akar.add(g);
  });

  // pelat tanah, dan gedung terpotong: lantai, dinding belakang dan kiri saja, tanpa atap
  const kotak = new THREE.Box3().setFromObject(akar).expandByScalar(0.8);
  for (const [x, z] of Object.values(posisi)) kotak.expandByPoint(new THREE.Vector3(x, 0, z));
  const c = kotak.getCenter(new THREE.Vector3()), u = kotak.getSize(new THREE.Vector3());
  akar.add(b.gabung([b.kotak(u.x, 0.1, u.z, c.x, -0.07, c.z)], new THREE.MeshStandardMaterial({ color: 0x5b6a64, roughness: 0.95 }))); // gelap supaya aliran uap dan butirnya terbaca
  // air: datar (sungai, waduk), atau bila diberi tinggi, balok tembus pandang (laut dibelah)
  for (const [x, z, l, p, t] of d.air ?? []) akar.add(b.gabung([b.kotak(l, t ?? 0.05, p, x, t ? t / 2 : -0.01, z)], t ? b.airLaut : b.airSungai));
  for (const [x, z, l, p] of d.gedung ?? []) {
    akar.add(b.gabung([b.kotak(l, 0.06, p, x, 0, z)], b.plastikPutih));
    akar.add(b.gabung([b.kotak(l, 1.2, 0.15, x, 0.6, z - p / 2), b.kotak(0.15, 1.2, p, x - l / 2, 0.6, z)], b.betonBelah));
  }

  // aliran: pipa berpendar mengikuti siku-siku, butir bergerak dari "dari" ke "ke"
  const butir = [], m3 = new THREE.Vector3();
  for (const a of d.alur) {
    const dari = posisi[a.dari], ke = posisi[a.ke];
    const titik = [dari, ...(a.lewat ?? (dari[0] === ke[0] || dari[1] === ke[1] ? [] : [[ke[0], dari[1]]])), ke].map(([x, z, y = 0.22]) => new THREE.Vector3(x, y, z));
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
  /* urai: tiap alat dibangun ulang per komponen, baru saat pertama diminta. Alat tanpa model dipisah per bahan (atap, dinding, tangki). */
  const pecah = () => {
    const semua = pecahan.filter(({ x }) => x.alat).map(({ g, x, utuh }) => {
      const asli = model[x.alat](THREE, b), sk = x.skala ?? 1, [nx, nz, dx, dz] = x.n ?? [1, 1, 0, 0], urai = new THREE.Group(), kop = [];
      asli.akar.updateMatrixWorld(true);
      for (const [k, o] of Object.entries(asli.bagian)) {
        const per = new Map(), h = new THREE.Group();
        o.traverse((q) => {
          if (!q.isMesh) return;
          for (let u = 0; u < nx; u++) for (let v = 0; v < nz; v++) (per.get(q.material) ?? per.set(q.material, []).get(q.material)).push(q.geometry.clone().applyMatrix4(q.matrixWorld).scale(sk, sk, sk).translate((u - (nx - 1) / 2) * dx, 0, (v - (nz - 1) / 2) * dz));
          q.geometry.dispose();
        });
        for (const [m, daftar] of per) h.add(b.gabung(daftar, m));
        urai.add(h); kop.push([h, (asli.urai[k] ?? [0, 0, 0]).map((n) => n * sk)]);
      }
      g.add(urai);
      return { utuh, urai, kop };
    });
    for (const { x, utuh } of pecahan) if (!x.alat) {
      const { geser } = uraiOtomatis(THREE, Object.fromEntries(utuh.children.map((o, i) => { o.geometry.computeBoundingBox(); return [i, o.geometry.boundingBox.clone()]; })));
      semua.push({ kop: utuh.children.map((o, i) => [o, geser[i] ?? [0, 0, 0]]) });
    }
    return (t) => { for (const s of semua) { if (s.utuh) { s.utuh.visible = !t; s.urai.visible = !!t; } for (const [h, v] of s.kop) h.position.set(...v).multiplyScalar(t); } };
  };
  return { akar, bagian, urai: {}, pecah, gerak, rapat: 0.73, miring: [0.28, 0.8, 1] };
}
