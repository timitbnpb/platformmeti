/* Tujuh jenis reaktor nuklir. Skema penjelasan umum: bangunan pelindung dibelah, ukuran dan jumlah bagian disederhanakan. Bukan gambar teknik. */
import { bengkel, generator, trafo, menara, turbinUap } from "/alat-3d/jenis/rakit.js";

const A0 = (107 * Math.PI) / 180, A = (228 * Math.PI) / 180; // dinding dibelah menghadap kamera miring
/* bejana berdiri terbelah: tutup bulat atas dan bawah */
function bejana(THREE, k, kunci, r, h, x, y, z, m, { atas = true, bawah = true, pipih = 0.6 } = {}) {
  const g = [new THREE.CylinderGeometry(r, r, h, 36, 1, true, A0, A).translate(x, y, z)];
  if (atas) g.push(new THREE.SphereGeometry(r, 30, 10, A0 + Math.PI / 2, A, 0, Math.PI / 2).scale(1, pipih, 1).translate(x, y + h / 2, z));
  if (bawah) g.push(new THREE.SphereGeometry(r, 30, 10, A0 + Math.PI / 2, A, Math.PI / 2, Math.PI / 2).scale(1, pipih, 1).translate(x, y - h / 2, z));
  k.tambah(kunci, g, m);
}
function gedung(THREE, b, k, r, h, x = 0, z = 0) {
  bejana(THREE, k, "bangunan_pelindung", r, h, x, h / 2 + 0.2, z, b.betonBelah, { bawah: false, pipih: 0.75 }); k.tambah("bangunan_pelindung", [k.silinder(r * 1.08, r * 1.08, 0.2, x, 0.1, z, "y", 48)], b.beton);
}
const batang = (b, x, y, z, r, h, jarak = 0.13, rb = 0.042) => { const g = []; for (let i = -r; i <= r; i += jarak) for (let j = -r; j <= r; j += jarak) if (i * i + j * j <= r * r) g.push(b.tabung(rb, h, x + i, y, z + j, 6)); return g; };
/* batang kendali naik turun pelan */
const kendali = (k, b, x, y, z, r, h, arah = 1) => k.hidup("batang_kendali", [x, y, z], [[batang(b, 0, 0, 0, r * 0.75, h, 0.26, 0.03), b.karet], [[b.kotak(r * 1.6, 0.05, r * 1.6, 0, (arah * h) / 2, 0)], b.baja]], (o, t) => { o.position.y = y + Math.sin(t * 0.7) * 0.14; });
/* sisi turbin yang sama untuk semua jenis: turbin, generator, kondensor, menara pendingin, trafo */
function sisiTurbin(THREE, b, k, x, { z = 0.4, warnaUap = "uap", kunci = "uap", dari, ke, lewatY } = {}) {
  const u = turbinUap(k, b, x, z, { s: 1.05 }), Y = lewatY ?? Math.max(dari[1], 2.9);
  generator(k, b, x + 2.1, 1.7, z, 0.95); menara(k, b, THREE, x + 0.4, z - 4.6, 0.95); trafo(k, b, [x + 2.6, 1.2, z + 0.5], x + 3.5, z + 1.7);
  k.alir(kunci, [dari, [dari[0] + 0.5, Y, dari[2]], [u.masuk[0] - 0.6, Y, z], u.masuk], warnaUap, { pipa: 0.12 });
  k.alir("air_umpan", [u.keluar, [u.keluar[0] - 0.5, 0.4, z], [(u.keluar[0] + ke[0]) / 2, 0.4, z + 0.5], [ke[0] + 0.4, ke[1], ke[2]], ke], "air", { pipa: 0.09 });
  k.alir("menara_pendingin", [[x + 0.5, 0.5, z - 0.5], [x + 0.7, 0.35, z - 1.8], [x + 0.6, 0.4, z - 2.9]], "panas", { pipa: 0.09 }); k.alir("menara_pendingin", [[x + 0.1, 0.4, z - 2.9], [x, 0.35, z - 1.8], [x, 0.5, z - 0.5]], "air", { pipa: 0.09 });
}
const PANDANG = { miring: [0.42, 0.55, 1], rapat: 0.82 };

/* pembangkit uap berdiri: kulit tembus pandang, isinya pipa */
function pembangkitUap(k, b, x, y, z, h = 2.4, r = 0.42) {
  k.tambah("pembangkit_uap", [k.silinder(r, r, h * 0.6, x, y - h * 0.2, z), k.silinder(r * 1.35, r, 0.25, x, y + h * 0.15, z), k.silinder(r * 1.35, r * 1.35, h * 0.3, x, y + h * 0.33, z)], k.kulit); k.tambah("pembangkit_uap", batang(b, x, y - h * 0.2, z, r * 0.7, h * 0.55, 0.15, 0.03), b.tembaga);
}

function pwr(THREE, b) {
  const k = bengkel(THREE, b), x = -4.2; gedung(THREE, b, k, 2.7, 3.9, x);
  bejana(THREE, k, "bejana_reaktor", 0.72, 1.7, x - 0.6, 1.75, 0, b.bajaBelah); k.tambah("teras", batang(b, x - 0.6, 1.45, 0, 0.5, 1), k.warna("panas")); kendali(k, b, x - 0.6, 2.3, 0, 0.5, 1.1);
  pembangkitUap(k, b, x + 1.35, 2.35, -0.4); k.tambah("penekan", [k.silinder(0.26, 0.26, 1, x - 0.6, 3.6, -1.3), k.silinder(0.05, 0.05, 1.2, x - 0.6, 2.6, -1.3)], b.baja); k.putar("pompa", [x + 0.75, 0.75, 0.75], "y", 6, [[[k.silinder(0.2, 0.2, 0.35, 0, 0, 0), b.kotak(0.5, 0.06, 0.08), b.kotak(0.08, 0.06, 0.5)], b.biru]]);
  k.alir("air_bertekanan", [[x - 0.6, 2.35, 0.3], [x + 0.2, 2.4, 0.3], [x + 1.1, 1.9, -0.1], [x + 1.25, 1.3, -0.2]], "panas", { pipa: 0.13 }); k.alir("air_bertekanan", [[x + 1.4, 1.1, -0.2], [x + 1.2, 0.75, 0.5], [x + 0.6, 0.75, 0.75], [x - 0.1, 1.1, 0.6], [x - 0.5, 1.1, 0.4]], "air", { pipa: 0.13 });
  sisiTurbin(THREE, b, k, 1.4, { dari: [x + 1.35, 3.4, -0.4], ke: [x + 1.5, 2, -0.3], lewatY: 3.75 }); return k.selesai(PANDANG);
}
function bwr(THREE, b) {
  const k = bengkel(THREE, b), x = -4; gedung(THREE, b, k, 2.4, 4.3, x); bejana(THREE, k, "bejana_reaktor", 0.95, 2.6, x, 2.75, 0, b.bajaBelah);
  k.tambah("teras", batang(b, x, 2.1, 0, 0.7, 1), k.warna("panas")); kendali(k, b, x, 1.45, 0, 0.7, 0.9, -1); k.tambah("pemisah_uap", batang(b, x, 3.25, 0, 0.65, 0.6, 0.3, 0.1), b.aluminium); k.tambah("air_teras", [k.silinder(0.88, 0.88, 1.5, x, 2.25, 0)], k.tembus(0x3a8fd0, 0.25));
  for (const [i, dx] of [-0.4, 0, 0.4].entries()) k.alir("air_teras", [[x + dx, 2.2, 0.55], [x + dx, 3, 0.55], [x + dx * 0.6, 3.9, 0.2]], "uap", { pipa: 0, butir: 0.055, laju: 0.7 + i * 0.12, jarak: 0.25 });
  k.tambah("kolam_peredam", [new THREE.TorusGeometry(1.65, 0.36, 14, 48, Math.PI * 2).rotateX(Math.PI / 2).translate(x, 0.65, 0)], k.tembus(0x3a8fd0, 0.45));
  sisiTurbin(THREE, b, k, 1.2, { dari: [x + 0.8, 3.7, 0.2], ke: [x + 0.8, 2.9, 0.4], lewatY: 3.75 }); return k.selesai(PANDANG);
}
function phwr(THREE, b) {
  const k = bengkel(THREE, b), x = -4.4; gedung(THREE, b, k, 2.9, 3.7, x); const y = 1.5;
  k.tambah("tangki_moderator", [k.silinder(0.95, 0.95, 1.9, x - 0.3, y, 0, "x", 36)], k.tembus(0x4a9fd8, 0.3)); k.tambah("tangki_moderator", [new THREE.TorusGeometry(0.95, 0.05, 8, 40).rotateY(Math.PI / 2).translate(x - 1.25, y, 0), new THREE.TorusGeometry(0.95, 0.05, 8, 40).rotateY(Math.PI / 2).translate(x + 0.65, y, 0)], b.baja);
  const kanal = []; for (let i = -0.66; i <= 0.67; i += 0.22) for (let j = -0.66; j <= 0.67; j += 0.22) if (i * i + j * j < 0.55) kanal.push(k.silinder(0.06, 0.06, 2.3, x - 0.3, y + i, j, "x", 8)); k.tambah("kanal_bahan_bakar", kanal, k.warna("panas"));
  k.hidup("mesin_isi_ulang", [x + 1.05, y, 0], [[[b.kotak(0.35, 0.45, 0.45), k.silinder(0.1, 0.1, 0.35, -0.25, 0, 0, "x")], b.kuning]], (o, t) => { o.position.y = y + Math.sin(t * 0.5) * 0.5; o.position.z = Math.cos(t * 0.5) * 0.4; });
  pembangkitUap(k, b, x + 1.6, 3.1, -0.9, 2, 0.34); pembangkitUap(k, b, x - 1.5, 3.1, -0.9, 2, 0.34);
  k.alir("air_berat", [[x + 0.75, 2.1, -0.2], [x + 1.2, 2.3, -0.5], [x + 1.55, 2.5, -0.8]], "panas", { pipa: 0.1 }); k.alir("air_berat", [[x + 1.7, 2.3, -0.8], [x + 1.6, 1.2, -0.7], [x + 0.75, 1, -0.3]], "air", { pipa: 0.1 }); k.alir("air_berat", [[x - 1.35, 2.1, -0.2], [x - 1.5, 2.2, -0.5], [x - 1.5, 2.5, -0.8]], "panas", { pipa: 0.1 }); k.alir("air_berat", [[x - 1.7, 2.3, -0.8], [x - 1.8, 1.2, -0.6], [x - 1.3, 1, -0.3]], "air", { pipa: 0.1 });
  sisiTurbin(THREE, b, k, 1.4, { dari: [x + 1.6, 4, -0.9], ke: [x + 1.8, 2.9, -0.7], lewatY: 4 }); return k.selesai(PANDANG);
}
function htgr(THREE, b) {
  const k = bengkel(THREE, b), x = -4.4; gedung(THREE, b, k, 2.7, 3.9, x); bejana(THREE, k, "bejana_reaktor", 0.95, 2.7, x - 0.7, 2.2, 0, b.bajaBelah);
  k.tambah("pemantul_grafit", [new THREE.CylinderGeometry(0.82, 0.82, 2.3, 32, 1, true, A0, A).translate(x - 0.7, 2.2, 0), new THREE.CylinderGeometry(0.6, 0.6, 2.3, 32, 1, true, A0, A).translate(x - 0.7, 2.2, 0)], k.cat(0x2f3336, 0.85, 0, { side: THREE.DoubleSide }));
  const bola = [], pecah = (n) => { const s = Math.sin(n * 127.1) * 43758.5; return s - Math.floor(s); }; for (let i = 0; i < 230; i++) { const a = pecah(i) * Math.PI * 2, r = Math.sqrt(pecah(i + 500)) * 0.5; bola.push(new THREE.IcosahedronGeometry(0.085, 1).translate(x - 0.7 + Math.cos(a) * r, 1.2 + pecah(i + 900) * 1.7, Math.sin(a) * r)); }
  k.tambah("bola_bahan_bakar", bola, k.cat(0xc4562f, 0.55, 0, { emissive: 0xa02c10, emissiveIntensity: 0.5 })); k.alir("isi_ulang_bola", [[x - 0.7, 0.75, 0], [x - 1.9, 0.6, 0.4], [x - 2, 3.4, 0.4], [x - 1, 4.2, 0.1], [x - 0.7, 3.1, 0]], "panas", { pipa: 0.1, butir: 0.08, laju: 0.4, jarak: 0.6 });
  pembangkitUap(k, b, x + 1.25, 1.9, 0, 2.4, 0.42); k.alir("helium", [[x - 0.4, 1, 0.3], [x + 0.4, 1.1, 0.3], [x + 1, 1.2, 0.2], [x + 1.25, 2, 0.2]], "panas", { pipa: 0.13 }); k.alir("helium", [[x + 1.25, 2.6, 0.2], [x + 0.6, 3.3, 0.3], [x + 0.1, 3.3, 0.3], [x - 0.4, 3, 0.3]], "helium", { pipa: 0.13 });
  sisiTurbin(THREE, b, k, 1.3, { dari: [x + 1.35, 3, -0.1], ke: [x + 1.5, 1.1, 0], lewatY: 3.6 }); return k.selesai(PANDANG);
}
function sfr(THREE, b) {
  const k = bengkel(THREE, b), x = -4.4; gedung(THREE, b, k, 2.7, 3.9, x); bejana(THREE, k, "kolam_natrium", 1.6, 1.7, x - 0.3, 1.75, 0, b.bajaBelah, { atas: false, pipih: 0.5 });
  k.tambah("kolam_natrium", [k.silinder(1.52, 1.52, 1.35, x - 0.3, 1.7, 0, "y", 40)], k.tembus(0xe8c35a, 0.3)); k.tambah("kolam_natrium", [k.silinder(1.65, 1.65, 0.14, x - 0.3, 2.68, 0, "y", 40)], k.kulit); k.tambah("teras", batang(b, x - 0.3, 1.4, 0, 0.45, 0.75, 0.11, 0.04), k.warna("panas")); kendali(k, b, x - 0.3, 2.35, 0, 0.42, 1);
  k.tambah("penukar_panas", [k.silinder(0.24, 0.24, 1.3, x + 0.75, 2, 0.4)], k.kulit); k.tambah("penukar_panas", batang(b, x + 0.75, 2, 0.4, 0.17, 1.2, 0.11, 0.025), b.tembaga); k.putar("pompa", [x - 1.3, 2.9, 0.3], "y", 5, [[[k.silinder(0.2, 0.2, 0.4, 0, 0.1, 0), k.silinder(0.05, 0.05, 1.5, 0, -0.8, 0), b.kotak(0.45, 0.06, 0.1, 0, -1.5, 0), b.kotak(0.1, 0.06, 0.45, 0, -1.5, 0)], b.biru]]);
  k.alir("kolam_natrium", [[x - 0.3, 1.8, 0.6], [x + 0.2, 2.3, 0.7], [x + 0.75, 2.1, 0.75], [x + 0.6, 1.1, 0.8], [x - 0.1, 0.9, 0.7], [x - 0.3, 1.2, 0.6]], "natrium", { pipa: 0, butir: 0.07, laju: 0.7, jarak: 0.3 });
  pembangkitUap(k, b, x + 1.95, 2.2, -0.6, 2, 0.32); k.alir("natrium_kedua", [[x + 0.8, 2.6, 0.4], [x + 1.1, 3.4, 0.3], [x + 1.8, 3.3, -0.3], [x + 1.95, 2.9, -0.5]], "garam", { pipa: 0.1 }); k.alir("natrium_kedua", [[x + 1.95, 1.4, -0.4], [x + 1.75, 0.6, 0.6], [x + 1.45, 2.9, 0.8], [x + 0.75, 2.8, 0.55]], "natrium", { pipa: 0.1 });
  sisiTurbin(THREE, b, k, 1.4, { dari: [x + 2, 3.1, -0.6], ke: [x + 2.15, 1.7, -0.5], lewatY: 3.7 }); return k.selesai(PANDANG);
}
function msr(THREE, b) {
  const k = bengkel(THREE, b), x = -4.4; gedung(THREE, b, k, 2.7, 4.1, x); const y = 2.7; bejana(THREE, k, "bejana_reaktor", 0.8, 1.4, x - 0.7, y, 0, b.bajaBelah);
  k.tambah("grafit", batang(b, x - 0.7, y, 0, 0.6, 1.2, 0.22, 0.085), k.cat(0x34383b, 0.85, 0)); k.tambah("garam_bahan_bakar", [k.silinder(0.72, 0.72, 1.5, x - 0.7, y, 0)], k.tembus(0xf07a28, 0.4));
  k.tambah("penukar_panas", [k.silinder(0.32, 0.32, 1.5, x + 0.75, y, 0.1)], k.kulit); k.tambah("penukar_panas", batang(b, x + 0.75, y, 0.1, 0.22, 1.4, 0.13, 0.03), b.tembaga);
  k.alir("garam_bahan_bakar", [[x - 0.7, y + 0.8, 0.1], [x - 0.4, y + 1.2, 0.2], [x + 0.6, y + 1.2, 0.2], [x + 0.75, y + 0.5, 0.2], [x + 0.75, y - 0.7, 0.2], [x + 0.3, y - 1.1, 0.2], [x - 0.6, y - 1, 0.2], [x - 0.7, y - 0.6, 0.1]], "garam", { pipa: 0.12 });
  k.tambah("sumbat_beku", [k.silinder(0.13, 0.13, 0.3, x - 0.7, 1.45, 0)], b.biru); k.tambah("sumbat_beku", [k.silinder(0.05, 0.05, 0.7, x - 0.7, 1.55, 0)], b.baja); k.tambah("tangki_pengosongan", [-1.4, -0.7, 0].map((d) => k.silinder(0.29, 0.29, 0.75, x + d, 0.6, 0.1)), b.bajaCat); k.tambah("tangki_pengosongan", [k.silinder(0.05, 0.05, 1.4, x - 0.7, 1.12, 0.1, "x", 10)], b.baja);
  pembangkitUap(k, b, x + 1.95, 2.5, -0.5, 2, 0.32); k.alir("garam_kedua", [[x + 1, y + 0.6, 0.1], [x + 1.4, y + 0.9, 0], [x + 1.85, y + 0.6, -0.4]], "natrium", { pipa: 0.1 }); k.alir("garam_kedua", [[x + 1.9, 1.7, -0.3], [x + 1.5, 1.7, 0], [x + 1, y - 0.6, 0.1]], "natrium", { pipa: 0.1 });
  sisiTurbin(THREE, b, k, 1.4, { dari: [x + 2, 3.4, -0.5], ke: [x + 2.15, 2.1, -0.4], lewatY: 3.8 }); return k.selesai(PANDANG);
}
function smr(THREE, b) {
  const k = bengkel(THREE, b), x = -4, y = 2.2; k.tambah("kolam", [b.kotak(5, 3.7, 2.3, x, 2.05, 0)], k.tembus(0x3a8fd0, 0.2)); k.tambah("kolam", [b.kotak(5.3, 0.2, 2.6, x, 0.1, 0), b.kotak(5.3, 4.1, 0.15, x, 2.1, -1.25), b.kotak(0.15, 4.1, 2.6, x - 2.58, 2.1, 0)], b.beton);
  for (const d of [-1.6, 1.6]) k.tambah("modul_lain", [k.silinder(0.55, 0.55, 2.6, x + d, y - 0.1, 0), new THREE.SphereGeometry(0.55, 24, 12).scale(1, 0.6, 1).translate(x + d, y + 1.2, 0), new THREE.SphereGeometry(0.55, 24, 12).scale(1, 0.6, 1).translate(x + d, y - 1.4, 0)], b.bajaCat);
  bejana(THREE, k, "selubung_baja", 0.72, 2.7, x, y, 0, b.bajaBelah); bejana(THREE, k, "bejana_reaktor", 0.52, 2.4, x, y, 0, b.perakBelah); k.tambah("teras", batang(b, x, 1.35, 0, 0.32, 0.65, 0.11, 0.038), k.warna("panas"));
  k.tambah("pembangkit_uap", Array.from({ length: 7 }, (_, i) => new THREE.TorusGeometry(0.38, 0.045, 8, 36).rotateX(Math.PI / 2).translate(x, 2.1 + i * 0.14, 0)), b.tembaga); k.tambah("pipa_tengah", [k.silinder(0.2, 0.26, 1.3, x, 2.35, 0, "y", 24, true)], k.kulit); k.tambah("penekan", [k.silinder(0.45, 0.45, 0.08, x, 3.3, 0)], b.baja);
  k.alir("peredaran_alami", [[x, 1.6, 0.05], [x, 2.6, 0.05], [x, 3.05, 0.1], [x + 0.12, 3.05, 0.42], [x + 0.12, 2, 0.46], [x + 0.08, 1.05, 0.4], [x, 1.1, 0.1]], "panas", { pipa: 0, butir: 0.055, laju: 0.7, jarak: 0.24 });
  sisiTurbin(THREE, b, k, 1.5, { dari: [x + 0.4, 3, 0.2], ke: [x + 0.4, 2, 0.35], lewatY: 4.4 }); return k.selesai(PANDANG);
}
export const JENIS = { pwr, bwr, phwr, htgr, sfr, msr, smr };
