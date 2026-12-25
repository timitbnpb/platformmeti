/* /teknologi, GM-19: matriks kematangan teknologi energi baru dari ukuran mentah energi_baru.json (tahap paling maju, jumlah proyek, jumlah regulasi).
   Tanpa skor pendapat. Hitungan di kematangan() murni; bagian layar mengimpor modul lain saat dipasang supaya fungsi itu bisa diuji di Node. */
export const TAHAP = ["kerja-sama", "rencana", "persiapan", "konstruksi", "beroperasi"]; /* urutan maju; "tertunda" di luar tangga */
export const JENIS_PROYEK = new Set(["proyek", "unit", "pilot", "reaktor-riset", "wilayah-kerja", "rencana-pltn"]);

export function kematangan(baris) {
  const grup = new Map();
  for (const r of Array.isArray(baris) ? baris : []) {
    if (!r?.bagian) continue;
    if (!grup.has(r.bagian)) grup.set(r.bagian, []);
    grup.get(r.bagian).push(r);
  }
  return [...grup].map(([bagian, a]) => {
    const tahap = Math.max(-1, ...a.map((r) => TAHAP.indexOf(r.status)));
    return {
      bagian, butir: a.length, tahap: tahap < 0 ? null : tahap,
      contoh: tahap < 0 ? [] : a.filter((r) => r.status === TAHAP[tahap]),
      proyek: a.filter((r) => JENIS_PROYEK.has(r.jenis)).length,
      regulasi: new Set(a.flatMap((r) => (r.regulasi || []).map((g) => g.id || g.label))).size,
    };
  }).sort((a, z) => (z.tahap ?? -1) - (a.tahap ?? -1) || z.regulasi - a.regulasi);
}

export async function pasangKematangan(akar) {
  const [{ muatTeks, tt, seksi, sumber, catatan, tabel, L, num }, { esc }, { muat }] = await Promise.all([import("/info_kerangka.js"), import("/inti/umum.js"), import("/publik.js")]);
  await import("/inti/tip_grafik.js");
  const [d] = await Promise.all([muat("energi_baru"), muatTeks("kematangan")]);
  const gambar = () => {
    const H = kematangan(d?.baris);
    if (!H.length) return akar.replaceChildren();
    const nama = (b) => tt("km.n." + b), thp = (i) => (i == null ? "-" : tt("km.t." + TAHAP[i]));
    akar.innerHTML = seksi({ id: "tk-matang", ik: "analisis", topik: tt("km.topik"), judul: tt("km.judul", { n: num(H.length) }), sub: tt("km.sub"), csv: true,
      isi: matriksSvg(H, { esc, tt, nama, thp }) + catatan(tt("km.cara")) + '<div id="t-km"></div>' + sumber([{ sumber: tt("km.sumber"), tanggal: d.meta.diperbarui }]) });
    tabel(akar.querySelector("#t-km"), { per: 10, label: tt("km.sub"), baris: H, kolom: [
      { k: "nama", label: tt("km.kol.tek"), v: (r) => nama(r.bagian) },
      { k: "tahap", label: tt("km.kol.tahap"), v: (r) => r.tahap, f: (r) => esc(thp(r.tahap)) },
      { k: "contoh", label: tt("km.kol.contoh"), v: (r) => r.contoh.map((x) => L(x.nama)).join("; ") || null },
      { k: "proyek", label: tt("km.kol.proyek"), v: (r) => r.proyek, num: true, f: (r) => num(r.proyek) },
      { k: "reg", label: tt("km.kol.reg"), v: (r) => r.regulasi, num: true, f: (r) => num(r.regulasi) },
    ] });
  };
  gambar();
  document.addEventListener("jm:bahasa", gambar);
}

/* mendatar = tahap, tegak = jumlah regulasi, luas gelembung = jumlah proyek. Teknologi tanpa tahap (hanya tertunda) tidak digambar, tetap di tabel. */
function matriksSvg(H, { esc, tt, nama, thp }) {
  const M = innerWidth < 640, W = M ? 420 : 680, T = 340, L = 34, R = 10, A = 22, B = T - 34, fs = M ? 12 : 11.5;
  const maksR = Math.max(1, ...H.map((r) => r.regulasi)), maksP = Math.max(1, ...H.map((r) => r.proyek)), kol = (W - L - R) / TAHAP.length;
  const Y = (v) => B - 24 - (v / maksR) * (B - A - 48);
  let g = TAHAP.map((_, i) => `<line class="jm-gf-grid" x1="${Number(L + kol * (i + 0.5))}" x2="${Number(L + kol * (i + 0.5))}" y1="${A}" y2="${B}"/><text class="jm-gf-t2" x="${Number(L + kol * (i + 0.5))}" y="${B + 16}" text-anchor="middle" font-size="${Number(M ? 10 : fs)}">${esc(thp(i))}</text>`).join("");
  for (let v = 0; v <= maksR; v += Math.max(1, Math.ceil(maksR / 5))) g += `<text class="jm-gf-t2" x="${Number(L - 8)}" y="${Number(Y(v) + 4)}" text-anchor="end" font-size="${Number(fs)}">${Number(v)}</text>`;
  const dipakai = new Map(); /* titik yang berimpit digeser mendatar */
  for (const r of H.filter((x) => x.tahap != null)) {
    const kunci = r.tahap + ":" + r.regulasi, k = dipakai.get(kunci) || 0;
    dipakai.set(kunci, k + 1);
    const x = L + kol * (r.tahap + 0.5) - k * 30, y = Y(r.regulasi), rad = 6 + 16 * Math.sqrt(r.proyek / maksP), kiri = r.tahap >= 2; /* nama di samping gelembung supaya tidak menimpa tetangga atas/bawah */
    const tip = `${nama(r.bagian)}: ${thp(r.tahap)}, ${tt("km.tip", { p: r.proyek, r: r.regulasi })}`;
    g += `<circle class="jm-gf-gel" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rad.toFixed(1)}"><title>${esc(tip)}</title></circle><text class="jm-gf-t1" x="${Number(kiri ? x - rad - 6 : x + rad + 6)}" y="${Number(y + 4 + k * 14)}" text-anchor="${esc(kiri ? "end" : "start")}" font-size="${Number(fs)}">${esc(nama(r.bagian))}</text>`;
  }
  g += `<text class="jm-gf-t2" x="2" y="12" font-size="${Number(fs)}">${esc(tt("km.sumbu_y"))}</text>`;
  return '<svg class="jm-gf" viewBox="0 0 ' + W + " " + T + '" role="img" aria-label="' + esc(tt("km.sub")) + '" focusable="false">' + g + "</svg>";
}
