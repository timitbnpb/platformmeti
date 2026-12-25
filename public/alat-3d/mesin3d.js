/* Mesin adegan bersama halaman /alat-3d: render, cahaya, putar, sorot, urai, buang. Model tidak menyentuh render atau cahaya.
   Render hanya saat ada perubahan, dan ditunda selama kanvas atau tab tidak terlihat. Dimuat baru saat "Putar 3D" ditekan. */
import * as THREE from "/vendor/three/three.module.min.js";
import { OrbitControls } from "/vendor/three/addons/controls/OrbitControls.js";
import { buatBahan } from "/alat-3d/bahan.js";

const ARAH = { depan: [0, 0.18, 1], samping: [1, 0.18, 0], miring: [0.75, 0.55, 0.85], belakang: [-0.6, 0.35, -0.9], atas: [0.05, 1.6, 0.9] };
export const SUDUT = Object.keys(ARAH);
export const CAHAYA = ["siang", "senja"];

/* lingkungan pantul buatan sendiri: ruang gelap dengan tiga bidang lampu, tanpa berkas HDR */
function lingkungan(renderer) {
  const ruang = new THREE.Scene();
  ruang.background = new THREE.Color(0x6d7780);
  const lampu = (warna, x, y, z, l, t) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(l, t), new THREE.MeshBasicMaterial({ color: warna, side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); ruang.add(m);
  };
  lampu(0xffffff, 0, 5, 1, 6, 6); lampu(0xbfd8ff, -5, 2, 2, 4, 5); lampu(0xffe6c4, 4, 1, -4, 5, 3); lampu(0x2a2e2c, 0, -3, 0, 14, 14);
  const p = new THREE.PMREMGenerator(renderer), rt = p.fromScene(ruang, 0.04);
  p.dispose(); ruang.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  return rt;
}

export async function pasangAdegan(wadah, idModel, { onPilih, onHilang, buat } = {}) {
  buat ??= (await import(`/alat-3d/model/${idModel}.js`)).buat; // denah membawa perakitnya sendiri
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const kanvas = renderer.domElement;
  kanvas.tabIndex = 0;
  kanvas.setAttribute("role", "img");

  const adegan = new THREE.Scene(), env = lingkungan(renderer);
  adegan.environment = env.texture;
  const isi = new THREE.HemisphereLight(0xdfeaf5, 0x4a453c, 0.7), surya = new THREE.DirectionalLight(0xffffff, 2.2);
  surya.castShadow = true; surya.shadow.mapSize.set(1024, 1024); surya.shadow.bias = -0.0004; surya.shadow.normalBias = 0.01;
  adegan.add(isi, surya);

  const bahan = buatBahan(THREE);
  const { akar, bagian, urai, gerak, rapat = 0.92, miring = ARAH.miring } = buat(THREE, bahan);
  adegan.add(akar);
  const kotak = new THREE.Box3().setFromObject(akar), ukur = kotak.getSize(new THREE.Vector3()), R = ukur.length() / 2;
  const lantai = new THREE.Mesh(new THREE.CircleGeometry(R * 3, 48).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.28 }));
  lantai.receiveShadow = true; adegan.add(lantai);
  Object.assign(surya.shadow.camera, { left: -R * 2, right: R * 2, top: R * 2, bottom: -R * 2, near: 0.1, far: R * 8 });
  surya.shadow.camera.updateProjectionMatrix();

  const kamera = new THREE.PerspectiveCamera(32, 1, 0.05, Math.max(100, R * 30));
  wadah.append(kanvas);
  const kendali = new OrbitControls(kamera, kanvas);
  kendali.enablePan = false; kendali.maxPolarAngle = Math.PI * 0.55;
  kendali.minDistance = R * 0.8; kendali.maxDistance = R * 14;

  let antre = 0, terlihat = true, mati = false, alir = false;
  const gambar = () => {
    antre = 0;
    if (mati || !terlihat || document.hidden) return; // pengamat di bawah memanggil minta() lagi saat tampak
    if (alir) gerak(performance.now() / 1000);
    renderer.render(adegan, kamera);
    if (alir) minta(); // ponytail: bayangan ikut dirender tiap bingkai; matikan shadowMap.autoUpdate bila HP lambat
  };
  const minta = () => { if (!antre && !mati) antre = requestAnimationFrame(gambar); };
  kendali.addEventListener("change", minta);

  // bingkai: pas-kan kotak bagian pada keadaan urai sekarang
  let arah = "miring", nilaiUrai = 0;
  const bingkai = () => {
    const k = new THREE.Box3().setFromObject(akar), c = k.getCenter(new THREE.Vector3()), r = k.getSize(new THREE.Vector3()).length() / 2;
    const setengah = Math.tan(THREE.MathUtils.degToRad(kamera.fov / 2)) * Math.min(1, kamera.aspect);
    const jarak = (r * rapat) / Math.sin(Math.atan(setengah));
    kendali.target.copy(c);
    kamera.position.set(...(arah === "miring" ? miring : ARAH[arah])).normalize().multiplyScalar(jarak).add(c);
    kendali.update(); minta();
  };
  const sudut = (n) => { arah = n in ARAH ? n : "miring"; bingkai(); };
  const cahaya = (n) => {
    const senja = n === "senja";
    surya.color.setHex(senja ? 0xffa45c : 0xffffff); surya.intensity = senja ? 3 : 2.2;
    surya.position.set(senja ? -1 : 0.55, senja ? 0.4 : 1.3, senja ? 0.6 : 0.8).multiplyScalar(R * 2.5);
    isi.intensity = senja ? 0.6 : 0.8; adegan.environmentIntensity = senja ? 0.75 : 0.9;
    renderer.toneMappingExposure = senja ? 1.1 : 1.05;
    minta();
  };

  const asal = Object.fromEntries(Object.entries(bagian).map(([k, o]) => [k, o.position.clone()]));
  const setUrai = (t) => {
    nilaiUrai = Math.min(1, Math.max(0, +t || 0));
    for (const [k, o] of Object.entries(bagian)) o.position.set(...(urai[k] || [0, 0, 0])).multiplyScalar(nilaiUrai).add(asal[k]);
    bingkai();
  };

  // sorot: bagian terpilih diberi pendar, sisanya jadi bayang tembus pandang
  const hantu = new THREE.MeshStandardMaterial({ color: 0x9aa7a2, transparent: true, opacity: 0.09, depthWrite: false });
  const terang = new Map();
  const pendar = (m) => {
    if (!terang.has(m)) { const s = m.clone(); s.emissive.setHex(0x7a3fd0); s.emissiveIntensity = m.transparent ? 0.9 : 0.35; if (m.transparent) s.opacity = 0.85; terang.set(m, s); }
    return terang.get(m);
  };
  for (const o of Object.values(bagian)) o.traverse((x) => { if (x.isMesh) x.userData.asli = x.material; });
  const sorot = (kunci) => {
    const pilih = new Set([].concat(kunci || []).filter((k) => k in bagian));
    for (const [k, o] of Object.entries(bagian)) o.traverse((x) => {
      if (!x.isMesh) return;
      x.material = !pilih.size ? x.userData.asli : pilih.has(k) ? pendar(x.userData.asli) : hantu;
      x.castShadow = x.material !== hantu && !x.material.transparent;
    });
    minta();
  };

  const sinar = new THREE.Raycaster();
  let turun = null;
  kanvas.addEventListener("pointerdown", (e) => { turun = [e.clientX, e.clientY]; });
  kanvas.addEventListener("pointerup", (e) => {
    if (!turun || Math.hypot(e.clientX - turun[0], e.clientY - turun[1]) > 5) return;
    const r = kanvas.getBoundingClientRect();
    sinar.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), kamera);
    const kena = sinar.intersectObject(akar, true).find((h) => h.object.material !== hantu && !h.object.material.transparent);
    let o = kena?.object;
    while (o && o.parent !== akar) o = o.parent;
    onPilih?.(Object.keys(bagian).find((k) => bagian[k] === o) || null);
  });
  kanvas.addEventListener("keydown", (e) => {
    const geser = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, -0.12], ArrowDown: [0, 0.12] }[e.key];
    const zum = { "+": 0.88, "=": 0.88, "-": 1.14 }[e.key];
    if (!geser && !zum) return;
    e.preventDefault();
    const s = new THREE.Spherical().setFromVector3(kamera.position.clone().sub(kendali.target));
    if (geser) { s.theta += geser[0]; s.phi = Math.min(kendali.maxPolarAngle, Math.max(0.15, s.phi + geser[1])); }
    else s.radius = Math.min(kendali.maxDistance, Math.max(kendali.minDistance, s.radius * zum));
    kamera.position.setFromSpherical(s).add(kendali.target); kendali.update(); minta();
  });

  const ubah = new ResizeObserver(() => {
    const l = wadah.clientWidth, t = wadah.clientHeight;
    if (!l || !t) return;
    renderer.setSize(l, t, false); kamera.aspect = l / t; kamera.updateProjectionMatrix(); bingkai();
  });
  ubah.observe(wadah);
  const lihat = new IntersectionObserver(([e]) => { terlihat = e.isIntersecting; if (terlihat) minta(); });
  lihat.observe(wadah);
  const tampak = () => { if (!document.hidden) minta(); };
  document.addEventListener("visibilitychange", tampak);
  kanvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); buang(); onHilang?.(); });

  function buang() {
    if (mati) return;
    mati = true; cancelAnimationFrame(antre);
    ubah.disconnect(); lihat.disconnect(); document.removeEventListener("visibilitychange", tampak); kendali.dispose();
    adegan.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); o.isInstancedMesh && o.dispose(); });
    for (const m of [...Object.values(bahan).filter((x) => x.isMaterial), ...terang.values(), hantu, lantai.material]) m.dispose();
    surya.shadow.map?.dispose(); env.dispose(); renderer.dispose(); kanvas.remove();
  }

  cahaya("siang");
  return {
    kanvas, sorot, urai: setUrai, sudut, cahaya, buang,
    aliran: (nyala) => { alir = !!nyala && !!gerak; minta(); },
    /** dipakai uji dan pembuat gambar: gambar sekarang juga, kembalikan angka render */
    ukur() { renderer.render(adegan, kamera); return { segitiga: renderer.info.render.triangles, panggilan: renderer.info.render.calls, tekstur: renderer.info.memory.textures, geometri: renderer.info.memory.geometries }; },
    potret(tipe = "image/webp", mutu = 0.82) { renderer.render(adegan, kamera); return kanvas.toDataURL(tipe, mutu); },
  };
}
