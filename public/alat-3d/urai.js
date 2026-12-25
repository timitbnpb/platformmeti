/* Urai otomatis (exploded view) untuk model yang tidak menulis jarak urainya sendiri.
   Tiap bagian menjauh dari pusat model; bagian yang membungkus bagian lain (gedung, rumah turbin, bejana) terangkat sampai isinya terlihat. */
export const SEBAR = 0.5;

/** kotak = { kunci: Box3 } -> { geser: { kunci: [x, y, z] }, pusat: [x, y, z] }; pusat y = alas model. */
export function uraiOtomatis(THREE, kotak, sebar = SEBAR) {
  const semua = new THREE.Box3();
  const isi = Object.entries(kotak).filter(([, b]) => !b.isEmpty()).map(([k, b]) => {
    semua.union(b);
    const s = b.getSize(new THREE.Vector3());
    return { k, b, c: b.getCenter(new THREE.Vector3()), vol: s.x * s.y * s.z, naik: 0 };
  }).sort((p, q) => p.vol - q.vol);
  const c = semua.getCenter(new THREE.Vector3()), sela = semua.getSize(new THREE.Vector3()).length() * 0.02;
  isi.forEach((p, i) => {
    p.naik = (p.c.y - semua.min.y) * sebar;
    const dalam = isi.slice(0, i).filter((q) => q.vol < p.vol * 0.8 && p.b.containsPoint(q.c));
    if (dalam.length) p.naik = Math.max(p.naik, Math.max(...dalam.map((q) => q.b.max.y + q.naik)) - p.b.min.y + sela);
  });
  return { pusat: [c.x, semua.min.y, c.z], geser: Object.fromEntries(isi.map((p) => [p.k, [(p.c.x - c.x) * sebar, p.naik, (p.c.z - c.z) * sebar]])) };
}
