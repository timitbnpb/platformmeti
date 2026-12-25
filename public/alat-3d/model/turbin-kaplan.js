/* Turbin Kaplan sumbu tegak. Susunan atasnya sama dengan model Francis (dipakai ulang); rumah spiral dari beton, dan roda jalannya
   baling-baling dengan bilah yang bisa diputar. Meter, Y ke atas, depan +Z. */
import { buat as francis } from "./turbin-francis.js";
const P = Math.PI * 2;

export function buat(THREE, b) {
  const f = francis(THREE, b), { akar, bagian: lama, urai: u } = f;
  const tengah = new THREE.Box3().setFromObject(lama.sudu_tetap).getCenter(new THREE.Vector3()); // sumbu turbin setelah dipusatkan
  const Y = tengah.y; // bidang sudu
  lama.pipa_hisap.traverse((o) => o.geometry?.translate(0, -0.85, 0)); // turunkan supaya baling-baling terlihat
  for (const k of ["roda_jalan", "katup_masuk"]) { lama[k].traverse((o) => o.geometry?.dispose()); akar.remove(lama[k]); delete lama[k]; }
  lama.rumah_siput.traverse((o) => { if (o.isMesh) o.material = b.betonBelah; });
  const { tambah, pusatkan } = b.rakit(akar, lama);
  const x = tengah.x, z = tengah.z, geser = (g) => g.translate(x, 0, z);

  const bubut = (titik, sisi = 40, mulai = 0, sudut = P) => new THREE.LatheGeometry(titik.map((p) => new THREE.Vector2(...p)), sisi, mulai, sudut);
  tambah("hub", [geser(bubut([[0, 0.16], [0.3, 0.12], [0.3, -0.62], [0.33, -0.75], [0.28, -0.92], [0.14, -1.06], [0, -1.12]]).translate(0, Y - 0.05, 0))], b.perak);
  // lima bilah: piringan sektor terpuntir
  const bilah = (i) => b.loft(Array.from({ length: 7 }, (_, k) => {
    const r = 0.3 + (0.32 * k) / 6;
    return Array.from({ length: 9 }, (_, j) => { const t = j / 8 - 0.5, a = (i * P) / 5 + t * 0.95; return new THREE.Vector3(x + Math.sin(a) * r, Y - 0.8 - t * r * 0.42, z + Math.cos(a) * r); });
  }));
  tambah("bilah", [0, 1, 2, 3, 4].map(bilah), b.perakBelah);
  tambah("servo_bilah", [geser(b.tabung(0.19, 0.24, 0, Y - 0.78, 0, 24)), geser(b.tabung(0.05, 1.2, 0, Y - 0.15, 0, 10))], b.kuning);
  tambah("cincin_buang", [geser(bubut([[0.65, -1.2], [0.65, -0.62], [0.72, -0.62], [0.72, -1.2], [0.65, -1.2]], 48, 1.15, P - 2.3).translate(0, Y, 0))], b.bajaBelah);
  pusatkan();

  delete u.roda_jalan; delete u.katup_masuk;
  // urai: roda ditarik keluar ke depan rumah siput supaya bilahnya terlihat; bingkai dilonggarkan karena susunannya tinggi
  return { akar, bagian: lama, rapat: 1.08, urai: { ...u, hub: [0, 0, 2.5], servo_bilah: [0, 0.9, 2.5], bilah: [0, 0, 2.5001], cincin_buang: [1.8, 0, 1.4] } };
}
