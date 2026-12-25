/* Turbin angin lepas pantai di atas tiang tunggal: rotor dan nasel dipakai ulang dari model turbin darat, ditambah fondasi laut.
   Bukan skala. Y ke atas, rotor menghadap +Z. */
import { buat as darat } from "./turbin-angin.js";
const NAIK = 4.6; // tinggi dasar menara di atas dasar laut
const P = Math.PI * 2;

export function buat(THREE, b) {
  const { akar, bagian, urai } = darat(THREE, b);
  for (const k of ["fondasi", "pintu_menara"]) { bagian[k].traverse((o) => o.geometry?.dispose()); akar.remove(bagian[k]); delete bagian[k]; delete urai[k]; }
  // sumbu menara turbin darat
  const s = new THREE.Box3().setFromObject(bagian.menara).getCenter(new THREE.Vector3());
  akar.traverse((o) => o.geometry?.translate(-s.x, NAIK - 0.36, -s.z));
  const { tambah, pusatkan } = b.rakit(akar, bagian);

  tambah("dasar_laut", [b.tabung(4.2, 0.4, 0, 0.2, 0, 48)], b.lumpur);
  tambah("pelindung_gerus", Array.from({ length: 70 }, (_, i) => new THREE.DodecahedronGeometry(0.2).translate(Math.sin(i * 2.4) * (0.8 + (i % 7) * 0.13), 0.45, Math.cos(i * 2.4) * (0.8 + (i % 7) * 0.13))), b.besiInti);
  tambah("tiang_pancang", [new THREE.CylinderGeometry(0.62, 0.62, 3.6, 40, 1, true).translate(0, 1.8, 0)], b.bajaBelah);
  tambah("sambungan_transisi", [b.tabung(0.68, 1.3, 0, 3.95, 0, 40), b.tabung(0.58, 0.12, 0, NAIK - 0.05, 0, 40)], b.kuning);
  const pagar = [b.tabung(1.25, 0.08, 0, NAIK - 0.1, 0, 40)];
  for (let i = 0; i < 20; i++) pagar.push(b.tabung(0.02, 0.45, Math.sin((i * P) / 20) * 1.2, NAIK + 0.16, Math.cos((i * P) / 20) * 1.2, 6));
  pagar.push(new THREE.TorusGeometry(1.2, 0.022, 6, 48).rotateX(Math.PI / 2).translate(0, NAIK + 0.38, 0));
  tambah("anjungan", pagar, b.merah);
  tambah("tempat_sandar", [...[-0.3, 0.3].map((x) => b.tabung(0.05, 2.8, x, 3.1, 0.92, 10)), ...Array.from({ length: 12 }, (_, i) => b.kotak(0.6, 0.03, 0.03, 0, 1.9 + i * 0.22, 0.92)), ...[2.2, 4.0].flatMap((y) => [-0.3, 0.3].map((x) => b.kotak(0.04, 0.04, 0.3, x, y, 0.78)))], b.plastikPutih);
  tambah("kabel_laut", [b.pipa([[-0.68, 3.4, 0], [-0.82, 2.2, 0], [-0.95, 0.9, 0], [-1.7, 0.48, 0], [-4.0, 0.46, 0.3]], 0.09, 48, 8)], b.karet);
  tambah("air_laut", [b.tabung(4.2, 2.8, 0, 1.8, 0, 48)], b.laut);
  pusatkan();

  const { rangka_nasel: rn, ...lain } = urai;
  return { akar, bagian, urai: { ...lain, rangka_nasel: rn, menara: [0, 1.0, 0], dasar_laut: [0, 0, 0], pelindung_gerus: [2.6, 0, 0], tiang_pancang: [0, 0, 0], sambungan_transisi: [0, 0.5, 0], anjungan: [-2.4, 0.5, 0], tempat_sandar: [0, 0, 1.8], kabel_laut: [-1.4, 0, 0], air_laut: [0, 0, -0.001] } };
}
