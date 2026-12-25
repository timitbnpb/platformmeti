/* Hitungan murni /sejarah (tanpa DOM): tata letak garis waktu berlajur dan urutan balapan kapasitas. Diuji tests/sejarah_lajur.test.mjs. */
export const SERI_BALAP = ["hidro", "panas-bumi", "bioenergi", "surya", "bayu"]; // biomassa-sampah dilipat ke bioenergi (sama dengan sejarah_bangun.mjs)

/** Deret per teknologi dari kapasitas_tren.baris (MW). Tahun tanpa angka = null, BUKAN nol. */
export function deretKapasitas(baris) {
  const peta = new Map(), semua = [];
  for (const b of baris) {
    const s = b.taksonomi === "biomassa-sampah" ? "bioenergi" : b.taksonomi;
    if (!SERI_BALAP.includes(s) || !Number.isInteger(b.tahun) || !Number.isFinite(b.kapasitas_mw) || b.kapasitas_mw < 0) continue;
    semua.push(b.tahun);
    const k = s + " " + b.tahun;
    peta.set(k, (peta.get(k) ?? 0) + b.kapasitas_mw);
  }
  const a = Math.min(...semua), z = Math.max(...semua);
  const tahun = semua.length ? Array.from({ length: z - a + 1 }, (_, i) => a + i) : [];
  return { tahun, seri: Object.fromEntries(SERI_BALAP.map((s) => [s, tahun.map((y) => (peta.has(s + " " + y) ? Math.round(peta.get(s + " " + y) * 100) / 100 : null))])) };
}

/** Urutan satu tahun: terbesar di atas; yang tanpa data di bawah, tanpa peringkat. Seri sama nilai mengikuti urutan tetap. */
export function urutanTahun(deret, tahun) {
  const i = deret.tahun.indexOf(tahun);
  return Object.entries(deret.seri)
    .map(([id, v]) => ({ id, mw: v[i] ?? null }))
    .sort((a, b) => (a.mw === null) - (b.mw === null) || b.mw - a.mw)
    .map((r, n) => ({ ...r, peringkat: r.mw === null ? null : n + 1 }));
}

/** Rentang tahun [a, b): satu dekade, atau seluruh dekade yang memuat peristiwa. */
export function rentang(peristiwa, dekade = 0) {
  if (dekade) return [dekade, dekade + 10];
  const t = peristiwa.map((e) => e.tahun);
  return t.length ? [Math.floor(Math.min(...t) / 10) * 10, Math.floor(Math.max(...t) / 10) * 10 + 10] : [0, 0];
}

/** Posisi pecahan tahun dari "YYYY", "YYYY-MM", atau "YYYY-MM-DD". */
export const posisiTahun = (e) => e.tahun + (+e.t.slice(5, 7) || 1) / 12 - 1 / 12 + ((+e.t.slice(8, 10) || 1) - 1) / 365;

/** Satu lajur per kategori; titik yang bertabrakan turun ke sub-baris. x = pusat titik (px). */
export function susunLajur(peristiwa, kategori, [a, b], ppt, { titik = 44, sela = 4, tepi = 24 } = {}) {
  const lajur = kategori.map((kat) => {
    const ujung = [];
    const isi = peristiwa.filter((e) => e.kat === kat && e.tahun >= a && e.tahun < b)
      .sort((x, y) => x.t.localeCompare(y.t))
      .map((e) => {
        const x = tepi + (posisiTahun(e) - a) * ppt;
        let r = ujung.findIndex((u) => x - titik / 2 >= u + sela);
        if (r < 0) r = ujung.length;
        ujung[r] = x + titik / 2;
        return { e, x, r };
      });
    return { kat, baris: Math.max(1, ujung.length), titik: isi };
  });
  return { lebar: tepi * 2 + (b - a) * ppt, lajur };
}
