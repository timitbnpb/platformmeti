/* Lima jenis pembangkit gas. Bukan skala: dipendekkan dan dibuka supaya bagian dalamnya terlihat. */
import { bengkel, generator, trafo, menara, turbinUap } from "/alat-3d/jenis/rakit.js";

/* turbin gas: kompresor, ruang bakar, turbin pada satu poros; x0 = tepi kiri kompresor */
function turbinGas(k, b, x0, y, z, s = 1) {
  const X = (v) => x0 + v * s;
  k.rumahBelah("kompresor", 0.95 * s, 0.55 * s, X(0), X(1.9), y, z, b.bajaBelah);
  k.sudu("kompresor", y, z, [0.2, 0.55, 0.9, 1.25, 1.6].map((d, i) => [X(d), (0.86 - i * 0.08) * s]), 7, b.aluminium);
  k.tambah("ruang_bakar", Array.from({ length: 8 }, (_, i) => k.silinder(0.17 * s, 0.2 * s, 0.85 * s, 0, 0.68 * s, 0, "x", 16).rotateX((i * Math.PI) / 4 + 0.3).translate(X(2.35), y, z)), k.cat(0xb98a4a, 0.4, 0.6));
  k.tambah("ruang_bakar", Array.from({ length: 8 }, (_, i) => k.silinder(0.1 * s, 0.13 * s, 0.24 * s, 0, 0.68 * s, 0, "x", 12).rotateX((i * Math.PI) / 4 + 0.3).translate(X(2.88), y, z)), k.warna("panas"));
  k.rumahBelah("turbin", 0.6 * s, 0.95 * s, X(2.95), X(4.1), y, z, b.bajaBelah);
  k.sudu("turbin", y, z, [3.15, 3.5, 3.85].map((d, i) => [X(d), (0.62 + i * 0.12) * s]), 7, k.cat(0xc97b52, 0.35, 0.7));
  k.tambah("kompresor", [b.kotak(1.6 * s, y - 0.9 * s, 0.9 * s, X(0.9), (y - 0.9 * s) / 2, z)], b.beton);
  k.tambah("turbin", [b.kotak(1 * s, y - 0.9 * s, 0.9 * s, X(3.5), (y - 0.9 * s) / 2, z)], b.beton);
  for (const d of [-0.5, 0, 0.5]) k.alir("kompresor", [[X(-1.2), y + d * s, z + 0.3 * s], [X(0), y + d * 0.9 * s, z + 0.3 * s], [X(2), y + d * 0.75 * s, z + 0.45 * s]], "udara", { pipa: 0, butir: 0.055 * s, laju: 2 });
  for (const d of [-0.4, 0.4]) k.alir("turbin", [[X(2.9), y + d * s, z + 0.45 * s], [X(4.1), y + d * 1.4 * s, z + 0.5 * s], [X(5), y + d * s, z + 0.2 * s]], "panas", { pipa: 0, butir: 0.065 * s, laju: 2.6 });
  k.alir("ruang_bakar", [[X(2.35), 0.12, z + 2 * s], [X(2.35), 0.12, z + 1.1 * s], [X(2.35), y - 0.5 * s, z + 0.95 * s], [X(2.35), y, z + 0.75 * s]], "gas", { pipa: 0.07 });
  return { keluar: X(4.1) };
}
function saringan(k, b, x, y, z, s = 1) {
  k.tambah("saringan_udara", [b.kotak(1.1 * s, 1.9 * s, 2 * s, x, y + 1.1 * s, z)], b.bajaCat);
  k.tambah("saringan_udara", Array.from({ length: 9 }, (_, i) => b.kotak(0.05, 0.12 * s, 1.8 * s, x - 0.58 * s, y + (0.35 + i * 0.19) * s, z)), b.karet);
}
function cerobong(k, b, x, z, t, r = 0.4) {
  k.tambah("cerobong", [k.silinder(r, r * 1.1, t, x, t / 2, z), k.silinder(r * 1.12, r * 1.12, 0.1, x, t - 0.2, z)], b.baja);
  for (const d of [-0.12, 0.12]) k.alir("cerobong", [[x + d, t, z], [x + d * 2, t + 0.8, z], [x + d * 4 + 0.3, t + 1.6, z]], "buang", { pipa: 0, butir: 0.1, laju: 0.8, jarak: 0.35 });
}

function pltg(THREE, b) {
  const k = bengkel(THREE, b), y = 1.5;
  generator(k, b, -3.4, y, 0); saringan(k, b, -1.9, y - 0.2, 0);
  k.tambah("saringan_udara", [b.kotak(0.9, 0.9, 0.9, -1.9, y - 0.1, 0)], k.kulit);
  const g = turbinGas(k, b, -1.3, y, 0);
  k.tambah("cerobong", [b.kotak(1.1, 1.7, 1.5, g.keluar + 0.55, y, 0)], b.bajaCatTua);
  cerobong(k, b, g.keluar + 0.75, 0, 5, 0.5);
  trafo(k, b, [-3.4, 1, 0.5], -3.4, 2.4);
  return k.selesai({ miring: [0.35, 0.45, 1], rapat: 0.82 });
}

function pltgu(THREE, b) {
  const k = bengkel(THREE, b), y = 1.5;
  generator(k, b, -5, y, 0); saringan(k, b, -3.7, y - 0.2, 0, 0.95);
  const g = turbinGas(k, b, -3, y, 0, 0.9), x = g.keluar;
  // ketel uap panas buang: corong, rumah tembus pandang, deret pipa
  const corong = new THREE.CylinderGeometry(0.9, 1.7, 1.1, 4, 1, true, Math.PI / 4).rotateZ(Math.PI / 2).translate(x + 0.55, y + 0.1, 0);
  k.tambah("ketel_panas_buang", [corong], b.bajaBelah);
  k.tambah("ketel_panas_buang", [b.kotak(2.4, 2.7, 2.2, x + 2.3, 1.55, 0)], k.kulit);
  k.tambah("ketel_panas_buang", [0, 1, 2].flatMap((i) => Array.from({ length: 7 }, (_, j) => b.tabung(0.055, 2.3, x + 1.5 + i * 0.75, 1.55, -0.85 + j * 0.28, 10))), k.warna("panas"));
  k.tambah("ketel_panas_buang", [k.silinder(0.24, 0.24, 1.8, x + 1.6, 3.2, 0, "z"), k.silinder(0.2, 0.2, 1.8, x + 2.6, 3.2, 0, "z")], b.baja);
  cerobong(k, b, x + 3.95, 0, 4.6, 0.42);
  const u = turbinUap(k, b, x + 0.6, 4, { kunci: "turbin_uap" });
  k.alir("jalur_uap", [[x + 1.6, 3.4, 0.6], [x + 1.6, 3.6, 2], [u.masuk[0], 3.4, 4], u.masuk], "uap", { pipa: 0.11 });
  k.alir("jalur_uap", [u.keluar, [u.keluar[0] - 0.6, 0.3, 3], [x + 0.4, 0.3, 1.9], [x + 2, 0.3, 1.5], [x + 2.6, 0.6, 1.1]], "air", { pipa: 0.09 });
  k.tambah("generator", [k.silinder(0.5, 0.5, 1.3, x + 2.4, 1.7, 4, "x", 32)], b.bajaCat); k.tambah("generator", [b.kotak(1.2, 1.25, 0.7, x + 2.4, 0.62, 4)], b.beton);
  menara(k, b, THREE, -3.6, 4.4, 0.72);
  k.alir("menara_pendingin", [[x, 0.35, 4.3], [-1, 0.2, 4.6], [-2.3, 0.3, 4.6]], "panas", { pipa: 0.09 }); k.alir("menara_pendingin", [[-2.3, 0.25, 4], [-1, 0.2, 3.9], [x, 0.35, 3.8]], "air", { pipa: 0.09 });
  trafo(k, b, [x + 2.9, 1.2, 4.4], x + 4.1, 5.2);
  return k.selesai({ miring: [0.4, 0.75, 1], rapat: 0.82 });
}

function pltmg(THREE, b) {
  const k = bengkel(THREE, b), y = 1.05, n = 6;
  k.tambah("blok_mesin", [b.kotak(4.2, 0.9, 1.1, 0, y - 0.1, 0), b.kotak(4.6, 0.3, 1.5, 0, 0.35, 0)], b.bajaCat);
  k.tambah("blok_mesin", [b.kotak(5.6, 0.25, 2, 0.4, 0.12, 0)], b.beton);
  for (const sisi of [-1, 1]) {
    const miring = (g) => g.rotateX(sisi * 0.5).translate(0, y + 0.25, sisi * 0.22);
    k.tambah("silinder", Array.from({ length: n }, (_, i) => miring(k.silinder(0.29, 0.29, 0.95, -1.75 + i * 0.7, 0.55, 0, "y", 24, true))), k.kulit);
    k.tambah("silinder", Array.from({ length: n }, (_, i) => miring(b.kotak(0.62, 0.16, 0.62, -1.75 + i * 0.7, 1.1, 0))), b.bajaCatTua);
    for (let i = 0; i < n; i++) {
      const p = k.hidup("torak", [-1.75 + i * 0.7, y + 0.25, sisi * 0.22], [[k.silinder(0.27, 0.27, 0.24, 0, 0, 0), b.aluminium], [b.tabung(0.05, 0.5, 0, -0.32, 0, 10), b.baja]], (o, t) => {
        const h = 0.62 + 0.2 * Math.sin(t * 7 + i * 1.05 + sisi); o.position.y = y + 0.25 + h * Math.cos(0.5); o.position.z = sisi * (0.22 + h * Math.sin(0.5));
      });
      p.rotation.x = sisi * 0.5;
    }
  }
  k.putar("poros_engkol", [0, y - 0.3, 0], "x", 7, [[[k.silinder(0.11, 0.11, 5, 0.3, 0, 0, "x", 16), k.silinder(0.55, 0.55, 0.16, 2.35, 0, 0, "x", 32)], b.perak]]);
  k.tambah("generator", [k.silinder(0.62, 0.62, 1.3, 3.25, y - 0.1, 0, "x", 32), ...Array.from({ length: 5 }, (_, i) => k.silinder(0.66, 0.66, 0.05, 2.85 + i * 0.2, y - 0.1, 0, "x", 32))], b.biru);
  k.alir("saluran_gas", [[-3.4, 0.2, 1.8], [-2.6, 0.2, 1.8], [-2.4, y + 0.6, 1.3], [-1.5, y + 0.9, 1.05], [1.8, y + 0.9, 1.05]], "gas", { pipa: 0.075 });
  k.alir("saluran_buang", [[1.9, y + 1.45, 0], [-1.9, y + 1.45, 0], [-2.7, y + 1.5, 0], [-2.9, y + 2.6, 0]], "buang", { pipa: 0.15 });
  k.tambah("saluran_buang", [k.silinder(0.34, 0.34, 1, -2.9, y + 3, 0), k.silinder(0.2, 0.2, 0.7, -2.9, y + 3.8, 0)], b.baja);
  k.tambah("pendingin", [b.kotak(3.2, 1.3, 0.6, -0.2, 0.95, -2.6)], b.bajaCatTua);
  for (const dx of [-1, 0, 1]) k.putar("pendingin", [-0.2 + dx, 0.95, -2.26], "z", 6, [[Array.from({ length: 5 }, (_, i) => b.kotak(0.1, 0.42, 0.03, 0, 0.22, 0).rotateZ((i * Math.PI * 2) / 5)), b.perak]]);
  k.alir("pendingin", [[-1.6, y, -0.6], [-1.6, 0.6, -1.4], [-1.4, 0.6, -2.3]], "panas", { pipa: 0.08 }); k.alir("pendingin", [[1.2, 0.6, -2.3], [1.5, 0.6, -1.4], [1.5, y, -0.6]], "air", { pipa: 0.08 });
  trafo(k, b, [3.3, y, 0.6], 3.6, 2.2);
  return k.selesai({ miring: [0.6, 0.6, 0.95], rapat: 0.82 });
}

function bergerak(THREE, b) {
  const k = bengkel(THREE, b);
  const gandengan = (kunci, x0, x1, z, m) => {
    k.tambah(kunci, [b.kotak(x1 - x0, 0.16, 1.5, (x0 + x1) / 2, 0.75, z)], b.besiInti);
    k.tambah(kunci, [0, 0.55, 1.1].flatMap((d) => [-0.62, 0.62].map((s) => k.silinder(0.33, 0.33, 0.24, x1 - 0.55 - d * 1.3, 0.33, z + s, "z", 22))), b.karet);
    k.tambah(kunci, [b.kotak(0.12, 0.7, 0.12, x0 + 0.6, 0.35, z - 0.5), b.kotak(0.12, 0.7, 0.12, x0 + 0.6, 0.35, z + 0.5)], b.baja);
    return m;
  };
  gandengan("gandengan", -3.6, 3.4, 0);
  const g = turbinGas(k, b, -1.2, 1.75, 0, 0.62);
  k.tambah("saringan_udara", [b.kotak(1.2, 1.25, 1.35, -2, 2.2, 0)], b.bajaCat); k.tambah("saringan_udara", Array.from({ length: 6 }, (_, i) => b.kotak(1, 0.09, 0.05, -2, 1.75 + i * 0.18, 0.69)), b.karet);
  k.tambah("generator", [k.silinder(0.42, 0.42, 0.8, -3.1, 1.7, 0, "x", 28)], b.biru);
  k.tambah("cerobong", [b.kotak(0.7, 1.1, 1, g.keluar + 0.35, 1.7, 0)], b.bajaCatTua); cerobong(k, b, g.keluar + 0.4, 0, 3.9, 0.34);
  gandengan("gandengan_kendali", -3, 1.6, 3);
  k.tambah("gandengan_kendali", [b.kotak(2.4, 1.5, 1.4, -1.4, 1.6, 3)], b.plastikPutih); k.tambah("gandengan_kendali", [b.kotak(0.55, 1.1, 0.03, -2, 1.45, 3.71), ...[0, 0.5].map((d) => b.kotak(0.38, 0.4, 0.03, -1 + d, 1.85, 3.71))], b.selSurya);
  k.tambah("trafo", [b.kotak(1.1, 0.95, 1, 0.85, 1.3, 3), ...Array.from({ length: 5 }, (_, i) => b.kotak(0.06, 0.7, 0.18, 0.45 + i * 0.2, 1.3, 3.55))], b.bajaCatTua);
  k.alir("trafo", [[-3.1, 1.3, 0.4], [-3.1, 0.12, 1], [-3.1, 0.12, 2], [0.85, 0.12, 2], [0.85, 1, 2.6]], "listrik", { pipa: 0.045, lurus: true });
  return k.selesai({ miring: [0.4, 0.6, 1], rapat: 0.82 });
}

function kogenerasi(THREE, b) {
  const k = bengkel(THREE, b), y = 1.35;
  generator(k, b, -4.2, y, 0, 0.8); saringan(k, b, -3, y - 0.2, 0, 0.8);
  const g = turbinGas(k, b, -2.5, y, 0, 0.75), x = g.keluar;
  k.tambah("ketel_panas_buang", [new THREE.CylinderGeometry(0.7, 1.3, 0.8, 4, 1, true, Math.PI / 4).rotateZ(Math.PI / 2).translate(x + 0.4, y, 0)], b.bajaBelah);
  k.tambah("ketel_panas_buang", [b.kotak(1.6, 2.1, 1.7, x + 1.6, 1.25, 0)], k.kulit);
  k.tambah("ketel_panas_buang", [0, 1].flatMap((i) => Array.from({ length: 6 }, (_, j) => b.tabung(0.055, 1.8, x + 1.25 + i * 0.7, 1.25, -0.62 + j * 0.25, 10))), k.warna("panas"));
  cerobong(k, b, x + 2.7, 0, 3.9, 0.32);
  // pabrik beratap gergaji
  const px = 1.4, pz = 4.4;
  k.tambah("pabrik", [b.kotak(4.4, 1.5, 2.6, px, 0.75, pz)], b.plastikPutih);
  const gigi = new THREE.Shape([[0, 0], [1.1, 0], [1.1, 0.75]].map((p) => new THREE.Vector2(...p)));
  k.tambah("pabrik", Array.from({ length: 4 }, (_, i) => new THREE.ExtrudeGeometry(gigi, { depth: 2.6, bevelEnabled: false }).translate(px - 2.2 + i * 1.1, 1.5, pz - 1.3)), b.biru);
  k.tambah("pabrik", Array.from({ length: 5 }, (_, i) => b.kotak(0.55, 0.5, 0.03, px - 1.7 + i * 0.85, 0.85, pz + 1.31)), b.selSurya);
  k.alir("jalur_panas", [[x + 1.4, 2.35, 0.4], [x + 1.4, 2.6, 1.4], [x + 1.2, 2.4, 2.4], [px + 0.8, 1.2, 3.1]], "uap", { pipa: 0.11 });
  k.alir("jalur_panas", [[px + 1.8, 0.35, 3.05], [px + 1.9, 0.25, 2.2], [x + 2, 0.25, 1.4], [x + 2, 0.5, 0.85]], "air", { pipa: 0.09 });
  k.alir("jalur_listrik", [[-4.2, 0.9, 0.4], [-4.2, 0.15, 1.2], [-4.2, 0.15, 4.4], [px - 2.2, 0.4, 4.4]], "listrik", { pipa: 0.05, lurus: true });
  return k.selesai({ miring: [0.35, 0.75, 1], rapat: 0.82 });
}
export const JENIS = { pltg, pltgu, pltmg, "pltg-bergerak": bergerak, kogenerasi };
