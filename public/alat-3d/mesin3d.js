/* Mesin adegan bersama halaman /alat-3d: render, cahaya, putar, sorot, urai, buang. Model tidak menyentuh render atau cahaya.
   Render hanya saat ada perubahan, dihaluskan bertahap saat diam (nyata.js), dan ditunda selama kanvas atau tab tidak terlihat. Dimuat baru saat "Putar 3D" ditekan. */
import * as THREE from "/vendor/three/three.module.min.js";
import { OrbitControls } from "/vendor/three/addons/controls/OrbitControls.js";
import { SEBAR, uraiOtomatis } from "/alat-3d/urai.js";
import { buatBahan } from "/alat-3d/bahan.js";
import { lingkungan, hidupkan, siapkan, lantaiStudio, bertahap } from "/alat-3d/nyata.js";

const ARAH = { depan: [0, 0.18, 1], samping: [1, 0.18, 0], miring: [0.75, 0.55, 0.85], belakang: [-0.6, 0.35, -0.9], atas: [0.05, 1.6, 0.9] };
export const SUDUT = Object.keys(ARAH);
export const CAHAYA = ["siang", "senja"];

const CONTOH = 128, MULAI_TAMPIL = 10; // banyaknya contoh yang dirata-rata saat diam, dan kapan rata-ratanya mulai ditampilkan
siapkan(THREE);

export async function pasangAdegan(wadah, idModel, { onPilih, onHilang, buat, nama } = {}) {
  buat ??= (await import(`/alat-3d/model/${idModel}.js`)).buat; // denah membawa perakitnya sendiri
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const kanvas = renderer.domElement;
  kanvas.tabIndex = 0;
  kanvas.setAttribute("role", "img");

  const adegan = new THREE.Scene(), env = lingkungan(THREE, renderer);
  adegan.environment = env.texture;
  const isi = new THREE.HemisphereLight(0xdfeaf5, 0x4a453c, 0.7), surya = new THREE.DirectionalLight(0xffffff, 2.2), langit = new THREE.DirectionalLight(0xffffff, 0);
  for (const [l, px] of [[surya, 2048], [langit, 1024]]) { l.castShadow = true; l.shadow.mapSize.set(px, px); l.shadow.bias = -0.0006; adegan.add(l, l.target); } // urutan penting: nyata.js mengenali langit sebagai lampu ke-2
  langit.shadow.autoUpdate = false; langit.shadow.needsUpdate = true;
  adegan.add(isi);

  const bahan = buatBahan(THREE);
  const { akar, bagian, urai, pecah, gerak, rapat = 0.92, miring = ARAH.miring } = buat(THREE, bahan);
  adegan.add(akar);
  const kotak = new THREE.Box3().setFromObject(akar), ukur = kotak.getSize(new THREE.Vector3()), R = ukur.length() / 2;
  const u = { skala: { value: 1 / R }, sekitar: { value: 1 } }, pakai = new Set();
  const hidupkanSemua = () => akar.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (!pakai.has(m)) { pakai.add(m); hidupkan(m, u); } });
  hidupkanSemua();
  const lantai = lantaiStudio(THREE, R, u);
  adegan.add(lantai);

  const kamera = new THREE.PerspectiveCamera(32, 1, 0.05, Math.max(100, R * 30));
  wadah.append(kanvas);
  const kendali = new OrbitControls(kamera, kanvas);
  kendali.enablePan = false; kendali.maxPolarAngle = Math.PI * 0.55;
  kendali.minDistance = R * 0.8; kendali.maxDistance = R * 14;

  const halus = bertahap(THREE, renderer, adegan, kamera, { surya, langit, u });
  let antre = 0, terlihat = true, mati = false, alir = false, diam = false;
  const jadwal = () => { if (!antre && !mati) antre = requestAnimationFrame(gambar); };
  const gambar = () => {
    antre = 0;
    if (mati || !terlihat || document.hidden) return; // pengamat di bawah memanggil minta() lagi saat tampak
    if (alir) gerak(performance.now() / 1000);
    if (alir || !diam || !halus) { renderer.render(adegan, kamera); diam = true; halus?.ulang(); if (alir || halus) jadwal(); return; }
    halus.langkah();
    if (halus.n >= MULAI_TAMPIL) halus.tampil();
    if (halus.n < CONTOH) jadwal();
  };
  const minta = () => { diam = false; jadwal(); };
  kendali.addEventListener("change", minta);

  // bingkai: pas-kan kotak bagian pada keadaan urai sekarang
  let arah = "miring", nilaiUrai = 0, otomatis = null, pecahan = null;
  const bingkai = () => {
    const k = new THREE.Box3().setFromObject(akar), c = k.getCenter(new THREE.Vector3()), r = k.getSize(new THREE.Vector3()).length() / 2;
    const setengah = Math.tan(THREE.MathUtils.degToRad(kamera.fov / 2)) * Math.min(1, kamera.aspect);
    const jarak = (r * (rapat + (1.08 - rapat) * nilaiUrai * !!(otomatis?.pusat))) / Math.sin(Math.atan(setengah));
    for (const l of [surya, langit]) { // bayangan dipas-kan ke bola yang memuat model
      l.position.sub(l.target.position); l.target.position.copy(c); l.position.setLength(r * 4).add(c); l.target.updateMatrixWorld();
      Object.assign(l.shadow.camera, { left: -r * 1.05, right: r * 1.05, top: r * 1.05, bottom: -r * 1.05, near: r * 0.5, far: r * 12 }); l.shadow.camera.updateProjectionMatrix(); l.shadow.normalBias = r * 0.0025;
    }
    kendali.target.copy(c);
    kamera.position.set(...(arah === "miring" ? miring : ARAH[arah])).normalize().multiplyScalar(jarak).add(c);
    kendali.update(); minta();
  };
  const sudut = (n) => { arah = n in ARAH ? n : "miring"; bingkai(); };
  const cahaya = (n) => {
    const senja = n === "senja";
    surya.color.setHex(senja ? 0xffa45c : 0xfff3e0); surya.intensity = senja ? 3.8 : 3.7;
    surya.position.set(senja ? -1 : 0.55, senja ? 0.45 : 1.15, senja ? 0.6 : 0.8).setLength(R * 4).add(surya.target.position);
    langit.userData = senja ? { warna: [0x6d7fb8, 0xf0b48c], kuat: 1.3 } : { warna: [0xbcd6f5, 0xfff6e8], kuat: 2.1 };
    isi.intensity = senja ? 0.45 : 0.6; adegan.environmentIntensity = senja ? 0.45 : 0.62;
    renderer.toneMappingExposure = senja ? 0.95 : 0.9;
    minta();
  };

  const asal = Object.fromEntries(Object.entries(bagian).map(([k, o]) => [k, o.position.clone()]));
  /* jarak urai: dari modelnya, dari denah (tiap alat pecah jadi komponennya), atau dihitung otomatis. Aliran ikut memanjang supaya tetap menyambung. */
  const siapUrai = () => {
    if (pecah) { pecahan = pecah(); hidupkanSemua(); catatAsli(); warnai(); return; }
    if (Object.keys(urai).length) { otomatis = { geser: urai, aliran: new Set() }; return; }
    const aliran = new Set(Object.keys(bagian).filter((k) => { let ada = false; bagian[k].traverse((o) => { ada ||= !!o.isInstancedMesh; }); return ada; }));
    otomatis = { ...uraiOtomatis(THREE, Object.fromEntries(Object.entries(bagian).filter(([k]) => !aliran.has(k)).map(([k, o]) => [k, new THREE.Box3().setFromObject(o)]))), aliran };
  };
  const setUrai = (t) => {
    nilaiUrai = Math.min(1, Math.max(0, +t || 0));
    if (!otomatis && !pecahan) { if (!nilaiUrai) return; siapUrai(); }
    pecahan?.(nilaiUrai);
    if (otomatis) for (const [k, o] of Object.entries(bagian)) {
      if (otomatis.aliran.has(k)) { o.scale.setScalar(1 + SEBAR * nilaiUrai); o.position.set(...otomatis.pusat).multiplyScalar(-SEBAR * nilaiUrai).add(asal[k]); }
      else o.position.set(...(otomatis.geser[k] || [0, 0, 0])).multiplyScalar(nilaiUrai).add(asal[k]);
    }
    bingkai();
  };

  // sorot: bagian terpilih diberi pendar, sisanya jadi bayang tembus pandang
  const hantu = new THREE.MeshStandardMaterial({ color: 0x9aa7a2, transparent: true, opacity: 0.09, depthWrite: false });
  const terang = new Map(), sentuhan = new Map();
  const pendar = (m, simpan = terang, kuat = 1) => {
    if (!simpan.has(m)) { const s = hidupkan(m.clone(), u); s.emissive.setHex(0x7a3fd0); s.emissiveIntensity = (m.transparent ? 0.9 : 0.35) * kuat; if (m.transparent) s.opacity = 0.85 * kuat; simpan.set(m, s); }
    return simpan.get(m);
  };
  const catatAsli = () => { for (const o of Object.values(bagian)) o.traverse((x) => { if (x.isMesh) x.userData.asli ??= x.material; }); };
  catatAsli();
  let pilih = new Set(), disentuh = null;
  const warnai = () => {
    for (const [k, o] of Object.entries(bagian)) o.traverse((x) => {
      if (!x.isMesh) return;
      const asli = x.userData.asli;
      x.material = pilih.has(k) ? pendar(asli) : k === disentuh ? pendar(asli, sentuhan, 0.55) : pilih.size ? hantu : asli;
      x.castShadow = x.material !== hantu && !x.material.transparent;
    });
    minta();
  };
  const sorot = (kunci) => { pilih = new Set([].concat(kunci || []).filter((k) => k in bagian)); warnai(); };

  const sinar = new THREE.Raycaster();
  const kunciDari = (o) => { while (o && o.parent !== akar) o = o.parent; return Object.keys(bagian).find((k) => bagian[k] === o) || null; };
  /* bagian di bawah penunjuk. Yang tembus pandang ikut terpilih, kecuali ada benda padat di dalamnya (teras di balik kaca bejana). */
  const di = (e) => {
    const r = kanvas.getBoundingClientRect();
    sinar.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), kamera);
    const kena = sinar.intersectObject(akar, true).filter((h) => h.object.visible && h.object.parent.visible).map((h) => ({ h, k: kunciDari(h.object) })).filter((x) => x.k);
    const bening = (x) => !!(x.h.object.userData.asli ?? x.h.object.material).transparent;
    if (!kena.length || !bening(kena[0])) return kena[0]?.k ?? null;
    const kotakK = new THREE.Box3().setFromObject(bagian[kena[0].k]).expandByScalar(R * 0.01);
    return (kena.find((x) => !bening(x) && kotakK.containsPoint(x.h.point)) ?? kena[0]).k;
  };
  /* sentuhan tetikus: nama bagian di dekat penunjuk, bagiannya berpendar tipis. Di layar sentuh cukup ketuk. */
  const tip = document.createElement("span");
  tip.className = "alat-tip"; tip.hidden = true; tip.setAttribute("aria-hidden", "true"); wadah.append(tip);
  let turun = null, geserKe = null, antreSentuh = 0;
  const sentuh = (k, e) => {
    const teks = k && nama?.(k);
    tip.hidden = !teks;
    if (teks) {
      tip.textContent = teks;
      const r = wadah.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      tip.style.left = Math.max(4, Math.min(x + 14, r.width - tip.offsetWidth - 6)) + "px"; tip.style.top = (y > 46 ? y - 38 : y + 20) + "px";
    }
    kanvas.classList.toggle("alat-tunjuk", !!k);
    if (k !== disentuh) { disentuh = k; warnai(); }
  };
  kanvas.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch" || e.buttons) return;
    geserKe = e;
    antreSentuh ||= requestAnimationFrame(() => { antreSentuh = 0; if (!mati && geserKe) sentuh(di(geserKe), geserKe); });
  });
  kanvas.addEventListener("pointerleave", () => { geserKe = null; if (!mati) sentuh(null); });
  kanvas.addEventListener("pointerdown", (e) => { turun = [e.clientX, e.clientY]; geserKe = null; sentuh(null); });
  kanvas.addEventListener("pointerup", (e) => { if (turun && Math.hypot(e.clientX - turun[0], e.clientY - turun[1]) <= 5) onPilih?.(di(e)); });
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
    mati = true; cancelAnimationFrame(antre); cancelAnimationFrame(antreSentuh); tip.remove();
    ubah.disconnect(); lihat.disconnect(); document.removeEventListener("visibilitychange", tampak); kendali.dispose();
    adegan.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); o.isInstancedMesh && o.dispose(); });
    for (const m of [...Object.values(bahan).filter((x) => x.isMaterial), ...terang.values(), ...sentuhan.values(), hantu, lantai.material]) m.dispose();
    surya.shadow.map?.dispose(); langit.shadow.map?.dispose(); halus?.buang(); env.dispose(); renderer.dispose(); kanvas.remove();
  }

  cahaya("siang");
  return {
    kanvas, sorot, urai: setUrai, sudut, cahaya, buang,
    aliran: (nyala) => { alir = !!nyala && !!gerak; minta(); },
    /** dipakai uji dan pembuat gambar: gambar sekarang juga, kembalikan angka render */
    ukur() { renderer.render(adegan, kamera); return { segitiga: renderer.info.render.triangles, panggilan: renderer.info.render.calls, tekstur: renderer.info.memory.textures, geometri: renderer.info.memory.geometries }; },
    potret(tipe = "image/webp", mutu = 0.82, contoh = 192) {
      if (halus) { halus.ulang(); for (let i = 0; i < contoh; i++) halus.langkah(); halus.tampil(); } else renderer.render(adegan, kamera);
      return kanvas.toDataURL(tipe, mutu);
    },
  };
}
