/* Mutu gambar adegan 3D: lingkungan pantul HDR, permukaan bahan (tanpa berkas gambar), dan perender bertahap.
   Bertahap: selama model diam, tiap bingkai memakai arah matahari dan arah langit yang sedikit berbeda, lalu semuanya dirata-rata.
   Hasilnya bayangan lembut dan celah gelap yang benar tanpa pustaka tambahan. Teknik yang sama dipakai AccumulativeShadows (pmndrs/drei). */

/** Langit bergradasi, lantai, dan bidang lampu studio. Nilai di atas 1 disengaja: logam butuh sumber pantul yang jauh lebih terang dari sekitarnya. */
export function lingkungan(THREE, renderer) {
  const ruang = new THREE.Scene(), bola = new THREE.SphereGeometry(20, 32, 24), p = bola.attributes.position, warna = [];
  const atas = new THREE.Color(0x9fbfe0), ufuk = new THREE.Color(0xf3f1ea), bawah = new THREE.Color(0x6f6a60), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 20; c.copy(ufuk).lerp(y > 0 ? atas : bawah, Math.min(1, Math.abs(y) * (y > 0 ? 1.4 : 5))); warna.push(c.r, c.g, c.b); }
  bola.setAttribute("color", new THREE.Float32BufferAttribute(warna, 3));
  ruang.add(new THREE.Mesh(bola, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const lampu = (hex, kuat, [x, y, z], l, t) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(l, t), new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(kuat), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); ruang.add(m);
  };
  lampu(0xfff4e2, 9, [5, 9, 6], 5, 5); lampu(0xffffff, 5, [-9, 4, 3], 1.2, 9); lampu(0xdbe9ff, 4, [8, 4, -6], 1.2, 9); lampu(0x20242a, 1, [0, 3, -12], 9, 4);
  const g = new THREE.PMREMGenerator(renderer), rt = g.fromScene(ruang, 0.02);
  g.dispose(); ruang.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  return rt;
}

const DERAU = `
float acakGl(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float derau(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(acakGl(i),acakGl(i+vec3(1,0,0)),f.x),mix(acakGl(i+vec3(0,1,0)),acakGl(i+vec3(1,1,0)),f.x),f.y),mix(mix(acakGl(i+vec3(0,0,1)),acakGl(i+vec3(1,0,1)),f.x),mix(acakGl(i+vec3(0,1,1)),acakGl(i+vec3(1,1,1)),f.x),f.y),f.z);}
float awan(vec3 p){return derau(p)*.5+derau(p*2.03+7.1)*.3+derau(p*4.1+3.7)*.2;}`;
/* tinggi(p) = relief halus; dipakai untuk membelokkan normal */
const RELIEF = {
  cat: "return awan(p*160.)*.0016;", logam: "return derau(p*vec3(420.,30.,420.))*.0012;",
  beton: "return awan(p*90.)*.0014;", polos: "return derau(p*130.)*.0006;", lantai: "return awan(p*60.)*.002;",
};
const WARNA = {
  cat: "diffuseColor.rgb*=.93+.12*noda;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.39,.33),debu*.1);",
  logam: "diffuseColor.rgb*=.9+.18*noda;",
  beton: "diffuseColor.rgb*=.86+.24*noda;diffuseColor.rgb*=.96+.07*derau(vPosM*150.);",
  polos: "diffuseColor.rgb*=.97+.06*noda;", lantai: "diffuseColor.rgb*=.95+.05*noda+.05*derau(vPosM*190.);",
};
const KASAR = { cat: "roughnessFactor=clamp(roughnessFactor*(.78+.45*noda)+debu*.12,.05,1.);", logam: "roughnessFactor=clamp(roughnessFactor*(.7+.6*noda),.06,1.);", beton: "roughnessFactor=clamp(.8+.2*noda,0.,1.);", polos: "roughnessFactor=clamp(roughnessFactor*(.88+.24*noda),.04,1.);", lantai: "roughnessFactor=.62+.25*noda;" };

export const jenisBahan = (m) => m.userData.permukaan ?? (m.color.r + m.color.g + m.color.b < 0.2 ? "polos" : m.metalness >= 0.55 ? "logam" : m.roughness >= 0.85 ? "beton" : m.metalness >= 0.15 ? "cat" : "polos");

/** Beri permukaan pada satu bahan. u = uniform bersama satu adegan { skala, sekitar }. */
export function hidupkan(m, u) {
  if (!m.isMeshStandardMaterial) return m;
  const j = jenisBahan(m), kaca = m.transparent && m.opacity < 1, bening = kaca && m.opacity < 0.35 && Math.min(m.color.g, m.color.b) > 0.5; // kaca dan perekat bening: tanpa warna sendiri
  m.onBeforeCompile = (s) => {
    s.uniforms.uSkala = u.skala; s.uniforms.uSekitar = u.sekitar;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uSkala;varying vec3 vPosM;varying vec3 vNorM;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvPosM=position*uSkala;vNorM=normal;");
    // lampu ke-2 = langit: hanya bagian baur, kilaunya sudah datang dari lingkungan pantul
    const lampu = `#include <lights_fragment_begin>`;
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nuniform float uSekitar;uniform mat3 normalMatrix;varying vec3 vPosM;varying vec3 vNorM;${DERAU}\nfloat tinggi(vec3 p){${RELIEF[j]}}`)
      .replace("#include <color_fragment>", `#include <color_fragment>\nfloat noda=awan(vPosM*9.);float debu=smoothstep(.55,1.,normalize(vNorM).y)*smoothstep(.35,.7,awan(vPosM*22.));${WARNA[j]}${bening ? "diffuseColor.rgb*=.2;" : ""}`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>\n${KASAR[j]}`)
      .replace("#include <normal_fragment_maps>", kaca ? "#include <normal_fragment_maps>" : `#include <normal_fragment_maps>
float jauh=length(fwidth(vPosM));float h0=tinggi(vPosM),e=.0015;vec3 gr=vec3(tinggi(vPosM+vec3(e,0,0))-h0,tinggi(vPosM+vec3(0,e,0))-h0,tinggi(vPosM+vec3(0,0,e))-h0)/e;
gr*=1.-smoothstep(.002,.012,jauh);normal=normalize(normal-normalMatrix*(gr-dot(gr,normalize(vNorM))*normalize(vNorM))*(gl_FrontFacing?1.:-1.));`)
      .replace(lampu, lampuPisah).replace("#include <lights_fragment_end>", "#if defined( RE_IndirectDiffuse )\niblIrradiance*=uSekitar;irradiance*=uSekitar;\n#endif\n#include <lights_fragment_end>");
    if (kaca) s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", "float tepi=pow(1.-abs(dot(normal,normalize(vViewPosition))),4.);diffuseColor.a=clamp(diffuseColor.a+tepi*.35+min(dot(totalSpecular,vec3(.33))*.35,.5),0.,1.);\n#include <opaque_fragment>");
  };
  m.customProgramCacheKey = () => "nyata-" + j + (kaca ? "-kaca" : "") + (bening ? "-bening" : "");
  return m;
}
let lampuPisah = "#include <lights_fragment_begin>";
/** Dipanggil sekali: pisahkan lampu langit dari potongan shader three. Bila potongannya berubah di versi lain, shader asli dipakai. */
export function siapkan(THREE) {
  const asli = THREE.ShaderChunk.lights_fragment_begin, i = asli.indexOf("NUM_DIR_LIGHTS > 0"), panggil = "RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );", k = asli.indexOf(panggil, i);
  if (i < 0 || k < 0) return;
  lampuPisah = asli.slice(0, k) + `#if UNROLLED_LOOP_INDEX == 1\nreflectedLight.directDiffuse += saturate( dot( geometryNormal, directLight.direction ) ) * directLight.color * BRDF_Lambert( material.diffuseColor );\n#else\n${panggil}\n#endif` + asli.slice(k + panggil.length);
}

/** Lantai studio: beton terang yang memudar ke tepi, jadi benda berdiri di sesuatu. */
export function lantaiStudio(THREE, R, u) {
  const m = hidupkan(new THREE.MeshStandardMaterial({ color: 0xc9cbc6, roughness: 0.9, transparent: true, depthWrite: false, userData: { permukaan: "lantai" } }), u), dasar = m.onBeforeCompile;
  m.onBeforeCompile = (s) => {
    dasar(s);
    s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", "diffuseColor.a=1.-smoothstep(.9,2.3,length(vPosM.xz));\n#include <opaque_fragment>");
  };
  m.customProgramCacheKey = () => "nyata-lantai";
  const l = new THREE.Mesh(new THREE.CircleGeometry(R * 2.4, 64).rotateX(-Math.PI / 2).translate(0, -R * 0.002, 0), m);
  l.receiveShadow = true; l.renderOrder = -1;
  return l;
}

/** Perender bertahap. langkah() menambah satu contoh; tampil() menggambar rata-ratanya ke kanvas. */
export function bertahap(THREE, renderer, adegan, kamera, { surya, langit, u }) {
  if (!renderer.extensions.has("EXT_color_buffer_float")) return null;
  const opsi = (type, depthBuffer) => ({ type, depthBuffer, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const satu = new THREE.WebGLRenderTarget(1, 1, opsi(THREE.HalfFloatType, true)), dua = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, opsi(THREE.FloatType, false)));
  const vert = "void main(){gl_Position=vec4(position.xy,0.,1.);}";
  const campur = new THREE.ShaderMaterial({ uniforms: { a: { value: null }, b: { value: null }, w: { value: 1 } }, vertexShader: vert, blending: THREE.NoBlending, depthTest: false, depthWrite: false,
    fragmentShader: "uniform sampler2D a,b;uniform float w;void main(){ivec2 p=ivec2(gl_FragCoord.xy);gl_FragColor=mix(texelFetch(a,p,0),min(texelFetch(b,p,0),vec4(12.)),w);}" });
  const akhir = new THREE.ShaderMaterial({ uniforms: { a: { value: null } }, vertexShader: vert, blending: THREE.NoBlending, depthTest: false, depthWrite: false,
    fragmentShader: "uniform sampler2D a;void main(){vec4 c=texelFetch(a,ivec2(gl_FragCoord.xy),0);gl_FragColor=vec4(c.rgb/max(c.a,1e-4),c.a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\ngl_FragColor.rgb*=c.a;}" });
  const bidang = new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), campur);
  bidang.frustumCulled = false;
  const mata = new THREE.Camera(), layar = new THREE.Vector2(), arah = new THREE.Vector3(), sisi = new THREE.Vector3(), naik = new THREE.Vector3(), pusat = new THREE.Vector3();
  const zenit = new THREE.Color(), ufuk = new THREE.Color();
  let n = 0;
  const lukis = (bahan, ke) => { bidang.material = bahan; renderer.setRenderTarget(ke); renderer.render(bidang, mata); renderer.setRenderTarget(null); };
  return {
    get n() { return n; },
    ulang() { n = 0; },
    langkah() {
      renderer.getDrawingBufferSize(layar);
      if (satu.width !== layar.x || satu.height !== layar.y) { satu.setSize(layar.x, layar.y); dua.forEach((d) => d.setSize(layar.x, layar.y)); n = 0; }
      const i = n + 1, r = (k) => (i * k) % 1; // deret R4 (Roberts): sebaran merata tanpa pola
      const a1 = r(0.8566748838545029), a2 = r(0.7338918566271259), a3 = r(0.6287067210378087), a4 = r(0.5385972572236101);
      // matahari: cakram kecil, tepi bayangan melembut makin jauh dari benda
      const asal = surya.position.clone(), jarak = asal.distanceTo(pusat.copy(surya.target.position));
      arah.copy(asal).sub(pusat).normalize(); sisi.set(0, 1, 0).cross(arah).normalize(); naik.copy(arah).cross(sisi);
      const s = Math.sqrt(a3) * 0.07 * jarak, q = a4 * Math.PI * 2;
      surya.position.addScaledVector(sisi, Math.cos(q) * s).addScaledVector(naik, Math.sin(q) * s);
      // langit: arah merata di setengah bola
      const y = 0.04 + 0.96 * a1, h = Math.sqrt(1 - y * y), f = a2 * Math.PI * 2, { warna, kuat } = langit.userData;
      langit.position.set(Math.cos(f) * h, y, Math.sin(f) * h).multiplyScalar(jarak).add(pusat); langit.target.position.copy(pusat); langit.target.updateMatrixWorld();
      langit.color.copy(ufuk.setHex(warna[1])).lerp(zenit.setHex(warna[0]), y); langit.intensity = kuat; langit.shadow.autoUpdate = true;
      const sekitar = u.sekitar.value; u.sekitar.value = 0.2;
      kamera.setViewOffset(layar.x, layar.y, r(0.7548776662466927) - 0.5, r(0.5698402909980532) - 0.5, layar.x, layar.y);
      renderer.setRenderTarget(satu); renderer.render(adegan, kamera); renderer.setRenderTarget(null);
      kamera.clearViewOffset(); surya.position.copy(asal); langit.intensity = 0; langit.shadow.autoUpdate = false; u.sekitar.value = sekitar;
      campur.uniforms.a.value = dua[n % 2].texture; campur.uniforms.b.value = satu.texture; campur.uniforms.w.value = 1 / i;
      lukis(campur, dua[i % 2]); n = i;
    },
    tampil() { akhir.uniforms.a.value = dua[n % 2].texture; lukis(akhir, null); },
    buang() { satu.dispose(); dua.forEach((d) => d.dispose()); campur.dispose(); akhir.dispose(); bidang.geometry.dispose(); },
  };
}
