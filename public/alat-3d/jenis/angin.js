/* Tujuh jenis turbin angin, sumbu mendatar dan sumbu tegak. Bukan skala. */
import { bengkel, trafo } from "/alat-3d/jenis/rakit.js";

/* bilah panjang berpenampang sayap, pangkal di y = 0 */
function bilah(THREE, b, L, c = 0.42) {
  const profil = (s) => {
    const u = Math.min(1, s / 0.18), chord = s < 0.18 ? 0.17 + (c - 0.17) * u : (c - 0.08) * (1 - (s - 0.18) / 0.82) + 0.08, tebal = s < 0.18 ? 0.17 - 0.11 * u : 0.06 * (1 - s) + 0.01, puntir = 0.35 * (1 - s) ** 2 + 0.04;
    return Array.from({ length: 15 }, (_, j) => {
      const a = (j / 14) * Math.PI * 2, x = (Math.cos(a) * chord) / 2 - (chord / 2 - 0.085) * u, z = (Math.sin(a) * tebal) / 2;
      return new THREE.Vector3(x * Math.cos(puntir) - z * Math.sin(puntir), s * L, x * Math.sin(puntir) + z * Math.cos(puntir));
    });
  };
  return b.loft(Array.from({ length: 17 }, (_, i) => profil(i / 16)), { tutup: true });
}
const angin = (k, y, z0, z1, xs, laju = 2) => { for (const [i, x] of xs.entries()) k.alir("angin", [[x, y + (i % 2 ? 0.7 : -0.5), z0], [x, y + (i % 2 ? 0.7 : -0.5), (z0 + z1) / 2], [x * 1.12, y + (i % 2 ? 0.8 : -0.6), z1]], "udara", { pipa: 0, butir: 0.06, laju, jarak: 0.8 }); };

/* nasel tembus pandang dan rotor tiga bilah menghadap +Z; h = tinggi poros */
function kepala(THREE, b, k, x, h, L) {
  k.tambah("nasel", [b.kotak(0.62, 0.62, 1.7, x, h, -0.25)], k.kulit);
  k.tambah("nasel", [b.kotak(0.5, 0.08, 1.6, x, h - 0.27, -0.25)], b.baja);
  k.tambah("generator", [k.silinder(0.2, 0.2, 0.5, x, h, -0.7, "z")], b.bajaCat);
  k.tambah("roda_gigi", [k.silinder(0.24, 0.24, 0.32, x, h, -0.1, "z")], b.biru);
  k.putar("rotor", [x, h, 0.78], "z", -1.3, [[[0, 1, 2].map((i) => bilah(THREE, b, L).translate(0, 0.16, 0).rotateZ((i * Math.PI * 2) / 3)).flat(), b.bilah], [[new THREE.SphereGeometry(0.26, 20, 14).scale(1, 1, 1.25), k.silinder(0.07, 0.07, 0.9, 0, 0, -0.5, "z")], b.plastikPutih]]);
}
const tiang = (k, b, x, y0, y1) => k.tambah("menara", [k.silinder(0.17, 0.3, y1 - y0, x, (y0 + y1) / 2, 0, "y", 32)], b.bilah);
function laut(THREE, b, k, l, dalam) {
  k.tambah("laut", [b.kotak(l, dalam, l * 0.72, 0, dalam / 2 + 0.2, 0)], k.tembus(0x2f86b8, 0.3));
  k.tambah("dasar_laut", [b.kotak(l, 0.22, l * 0.72, 0, 0.11, 0)], k.cat(0xb59f74, 0.95, 0));
}

function darat(THREE, b) {
  const k = bengkel(THREE, b);
  k.tambah("fondasi", [k.silinder(0.95, 1.05, 0.22, 0, 0.11, 0, "y", 36)], b.beton);
  tiang(k, b, 0, 0.2, 5.8); kepala(THREE, b, k, 0, 6.1, 3); trafo(k, b, [0, 0.4, 0.3], 1.6, 0.6); angin(k, 6.1, 4, -3, [-1.8, -0.6, 0.7, 1.9]);
  return k.selesai({ miring: [0.6, 0.25, 1], rapat: 0.8 });
}
function lepasPantai(THREE, b) {
  const k = bengkel(THREE, b); laut(THREE, b, k, 7, 2);
  k.tambah("tiang_pancang", [k.silinder(0.34, 0.34, 2.2, 0, 1.2, 0)], b.baja);
  k.tambah("sambungan", [k.silinder(0.36, 0.36, 0.9, 0, 2.65, 0), k.silinder(0.62, 0.62, 0.06, 0, 3, 0), ...Array.from({ length: 12 }, (_, i) => b.tabung(0.015, 0.3, Math.cos((i * Math.PI) / 6) * 0.58, 3.16, Math.sin((i * Math.PI) / 6) * 0.58, 6))], b.kuning);
  tiang(k, b, 0, 3, 7.4); kepala(THREE, b, k, 0, 7.7, 3.4); k.alir("kabel_laut", [[0.36, 2.4, 0], [0.5, 0.5, 0], [1.2, 0.3, 0], [3.4, 0.3, 0.6]], "listrik", { pipa: 0.05 }); angin(k, 7.7, 4, -3, [-2, -0.7, 0.8, 2.1]);
  return k.selesai({ miring: [0.6, 0.22, 1], rapat: 0.8 });
}
function terapung(THREE, b) {
  const k = bengkel(THREE, b); laut(THREE, b, k, 8, 3);
  const kaki = [0, 1, 2].map((i) => [Math.sin((i * Math.PI * 2) / 3) * 1.6, Math.cos((i * Math.PI * 2) / 3) * 1.6]);
  k.tambah("pelampung", [...kaki.flatMap(([x, z]) => [k.silinder(0.42, 0.42, 1.7, x, 2.95, z), k.silinder(0.7, 0.7, 0.12, x, 2.12, z)]), k.silinder(0.34, 0.34, 1.5, 0, 3, 0)], b.kuning);
  k.tambah("pelampung", kaki.flatMap(([x, z]) => [2.35, 3.55].map((y) => b.pipa([[0, y, 0], [x / 2, y, z / 2], [x, y, z]], 0.1, 4, 10))), b.kuning);
  for (const [x, z] of kaki) { const f = 2.15; k.tambah("tali_tambat", [b.pipa([[x, 2.3, z], [x * 1.35, 1.1, z * 1.35], [x * f, 0.3, z * f * 0.85]], 0.03, 24, 6)], b.besiInti); k.tambah("jangkar", [b.kotak(0.4, 0.22, 0.4, x * f, 0.33, z * f * 0.85)], b.baja); }
  tiang(k, b, 0, 3.7, 7.6); kepala(THREE, b, k, 0, 7.9, 3.4); k.alir("kabel_laut", [[0, 2.3, -0.2], [0.8, 1.2, -0.8], [1.8, 1.7, -1.3], [3.7, 0.35, -1.6]], "listrik", { pipa: 0.05 });
  // seluruh pelampung mengayun pelan
  k.gerakan.push((t) => { k.akar.rotation.z = Math.sin(t * 0.8) * 0.012; }); angin(k, 7.9, 4, -3, [-2, -0.7, 0.8, 2.1]);
  return k.selesai({ miring: [0.6, 0.3, 1], rapat: 0.8 });
}
function pangkalTegak(k, b, y = 0.55) {
  k.tambah("fondasi", [k.silinder(0.8, 0.9, 0.2, 0, 0.1, 0)], b.beton); k.tambah("generator", [k.silinder(0.36, 0.4, y - 0.1, 0, y / 2 + 0.15, 0)], b.bajaCat);
}
function darrieus(THREE, b) {
  const k = bengkel(THREE, b), H = 4.6, R = 1.5; pangkalTegak(k, b, 0.7);
  const lengkung = (s) => Array.from({ length: 13 }, (_, j) => { const a = (j / 12) * Math.PI * 2, r = Math.sin(s * Math.PI) ** 0.85 * R + 0.06; return new THREE.Vector3(r + Math.sin(a) * 0.03, s * H, Math.cos(a) * 0.17); });
  const sayap = () => b.loft(Array.from({ length: 33 }, (_, i) => lengkung(i / 32)));
  k.putar("rotor", [0, 0.85, 0], "y", 2.2, [[[sayap(), sayap().rotateY(Math.PI)], k.cat(0xf1f3f2, 0.4, 0, { side: THREE.DoubleSide })]]);
  k.putar("poros", [0, 0.85, 0], "y", 2.2, [[[k.silinder(0.09, 0.09, H + 0.3, 0, H / 2, 0)], b.baja]]);
  k.tambah("kawat_penahan", [k.silinder(0.14, 0.14, 0.12, 0, H + 1.05, 0), ...[0, 1, 2].map((i) => { const a = (i * Math.PI * 2) / 3 + 0.4; return b.pipa([[0, H + 1.05, 0], [Math.sin(a) * 1.7, (H + 1) / 2, Math.cos(a) * 1.7], [Math.sin(a) * 3.4, 0.05, Math.cos(a) * 3.4]], 0.018, 4, 6); })], b.baja);
  angin(k, 3, 4, -3.4, [-1.6, -0.5, 0.6, 1.7]); return k.selesai({ rapat: 0.8 });
}
function rotorH(THREE, b) {
  const k = bengkel(THREE, b); k.tambah("fondasi", [k.silinder(0.8, 0.9, 0.2, 0, 0.1, 0)], b.beton);
  k.tambah("menara", [k.silinder(0.13, 0.2, 2.5, 0, 1.4, 0)], b.bajaCat); k.tambah("generator", [k.silinder(0.3, 0.3, 0.45, 0, 2.75, 0)], b.biru);
  const sayap = Array.from({ length: 21 }, (_, j) => { const a = (j / 20) * Math.PI * 2; return new THREE.Vector2(Math.cos(a) * 0.2, Math.sin(a) * 0.05 * (1 + 0.4 * Math.cos(a))); });
  k.putar("rotor", [0, 4.3, 0], "y", 2.4, [[[0, 1, 2].map((i) => new THREE.ExtrudeGeometry(new THREE.Shape(sayap), { depth: 2.7, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -1.35, 1.35).rotateY((i * Math.PI * 2) / 3)).flat(), b.bilah]]);
  k.putar("lengan", [0, 4.3, 0], "y", 2.4, [[[k.silinder(0.08, 0.08, 2.6, 0, -0.3, 0), ...[0, 1, 2].flatMap((i) => [-0.75, 0.75].map((y) => b.kotak(0.1, 0.05, 1.35, 0, y, 0.67).rotateY((i * Math.PI * 2) / 3)))], b.baja]]);
  angin(k, 4.3, 4, -3.4, [-1.6, -0.5, 0.6, 1.7]); return k.selesai({ rapat: 0.8 });
}
function savonius(THREE, b) {
  const k = bengkel(THREE, b); pangkalTegak(k, b);
  const cawan = (t, a) => [0, 1].map((i) => new THREE.CylinderGeometry(0.55, 0.55, 1.6, 24, 1, true, 0, Math.PI).translate(0, 0, 0.42).rotateY(i * Math.PI + a).translate(0, t, 0)), piring = [-0.82, 0.82].flatMap((d) => [1, 2.75].map((y) => k.silinder(1.05, 1.05, 0.05, 0, y + d, 0, "y", 36)));
  k.putar("cawan", [0, 0.8, 0], "y", 1.6, [[[...cawan(1, 0), ...cawan(2.75, Math.PI / 2)], k.cat(0x3f8f6f, 0.45, 0.2, { side: THREE.DoubleSide })]]);
  k.putar("poros", [0, 0.8, 0], "y", 1.6, [[[k.silinder(0.06, 0.06, 4, 0, 1.8, 0), ...piring], b.aluminium]]);
  angin(k, 2.7, 3.6, -3, [-1.2, -0.4, 0.5, 1.3], 1.4); return k.selesai({ rapat: 0.8 });
}
function banyakBilah(THREE, b) {
  const k = bengkel(THREE, b), H = 4.4, kaki = [[-1, -1], [1, -1], [1, 1], [-1, 1]], p = (s, y) => [s[0] * (0.85 - 0.72 * (y / H)), y, s[1] * (0.85 - 0.72 * (y / H))];
  k.tambah("menara", kaki.map((s) => b.pipa([p(s, 0), p(s, H / 2), p(s, H)], 0.045, 4, 6)), b.baja);
  k.tambah("menara", [0.2, 1.4, 2.6].flatMap((y) => kaki.flatMap((s, i) => { const u = kaki[(i + 1) % 4]; return [b.pipa([p(s, y + 1.2), p(u, y + 1.2)].flatMap((q, j) => (j ? [q] : [q])), 0.022, 2, 5), b.pipa([p(s, y), p(u, y + 1.2)], 0.018, 2, 5)]; })), b.baja);
  k.putar("rotor", [0, H + 0.35, 0.55], "z", -1.1, [[Array.from({ length: 18 }, (_, i) => b.kotak(0.27, 0.95, 0.02, 0, 0.92, 0).rotateY(0).rotateX(0).applyMatrix4(new THREE.Matrix4().makeRotationY(0.55)).rotateZ((i * Math.PI) / 9)), b.aluminium], [[new THREE.TorusGeometry(1.15, 0.025, 6, 40), new THREE.TorusGeometry(0.62, 0.025, 6, 32), k.silinder(0.14, 0.14, 0.3, 0, 0, 0, "z")], b.baja]]);
  k.tambah("ekor", [b.kotak(0.05, 0.05, 1.7, 0, H + 0.35, -0.7), b.kotak(0.03, 0.8, 0.9, 0, H + 0.4, -1.75)], b.merah); k.tambah("ekor", [b.kotak(0.3, 0.35, 0.5, 0, H + 0.33, 0.1)], b.bajaCatTua);
  k.hidup("batang_pompa", [0, 0, 0], [[[b.tabung(0.03, H - 0.3, 0, H / 2 + 0.2, 0, 8)], b.perak]], (o, t) => { o.position.y = Math.sin(t * 2.2) * 0.12; });
  k.tambah("sumur", [k.silinder(0.35, 0.38, 0.35, 0, 0.17, 0), b.kotak(1.6, 0.6, 1.1, 1.9, 0.3, 0)], b.beton); k.tambah("sumur", [b.kotak(1.4, 0.04, 0.9, 1.9, 0.62, 0)], b.biru);
  k.alir("sumur", [[0.1, 0.4, 0], [0.4, 0.85, 0], [1.3, 0.9, 0], [1.45, 0.65, 0]], "air", { pipa: 0.07, laju: 0.7 }); angin(k, H + 0.3, 3.4, -3, [-0.9, -0.3, 0.4, 1]);
  return k.selesai({ rapat: 0.8 });
}
export const JENIS = { "angin-darat": darat, "angin-lepas-pantai": lepasPantai, "angin-terapung": terapung, darrieus, "rotor-h": rotorH, savonius, "banyak-bilah": banyakBilah };
