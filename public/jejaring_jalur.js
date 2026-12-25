/* Dua pertanyaan di atas graf /jejaring: lewat siapa sampai ke pihak lain (jalur), dan siapa yang bisa diajak (calon). Murni, tanpa DOM.
   tetangga: Map(kunci simpul -> [{ n: simpul, r: peran }]). */
/* Teknologi, provinsi, dan aturan menyambungkan siapa saja, jadi tidak dianggap perkenalan. */
export const BUKAN_PERANTARA = new Set(["teknologi", "provinsi", "regulasi"]);

/** Jalur terpendek dari a ke b, paling banyak `maks` jalur yang sama pendeknya. -> [[simpul, ...], ...]; kosong bila tidak tersambung. */
export function jalur(tetangga, a, b, { maks = 3, jauh = 8 } = {}) {
  if (!a || !b || a.k === b.k) return [];
  const jarak = new Map([[a.k, 0]]), induk = new Map();
  let lapis = [a];
  for (let d = 1; d <= jauh && lapis.length && !jarak.has(b.k); d++) {
    const lanjut = [];
    for (const x of lapis) for (const { n } of tetangga.get(x.k) || []) {
      if (n.k !== b.k && BUKAN_PERANTARA.has(n.j)) continue;
      const j = jarak.get(n.k);
      if (j === undefined) { jarak.set(n.k, d); induk.set(n.k, [x]); lanjut.push(n); } else if (j === d && !induk.get(n.k).includes(x)) induk.get(n.k).push(x);
    }
    lapis = lanjut;
  }
  if (!jarak.has(b.k)) return [];
  const hasil = [], mundur = (n, ekor) => {
    if (hasil.length >= maks) return;
    if (n.k === a.k) { hasil.push([n, ...ekor]); return; }
    // perantara yang paling banyak kenalannya didahulukan
    for (const p of induk.get(n.k).toSorted((x, y) => (tetangga.get(y.k)?.length ?? 0) - (tetangga.get(x.k)?.length ?? 0))) mundur(p, [n, ...ekor]);
  };
  mundur(b, []);
  return hasil;
}

/** Calon mitra untuk satu teknologi (dan provinsi, boleh kosong), per jenis pihak. Tiap calon membawa alasannya: tek, prov, proyek (jumlah proyek sejenis). */
export function calon(simpul, tetangga, tek, prov = "", { per = 8 } = {}) {
  const hasil = { org: [], pendana: [], pakar: [], proyek: [] };
  for (const n of simpul) {
    if (!hasil[n.j]) continue;
    const t = tetangga.get(n.k) || [], proyek = n.j === "org" || n.j === "pendana" ? t.filter((x) => x.n.j === "proyek" && x.n.info === tek).length : 0;
    const kena = t.some((x) => x.n.k === "teknologi:" + tek) || n.info === tek, dekat = !!prov && t.some((x) => x.n.k === "provinsi:" + prov);
    if (!kena && !proyek) continue;
    const skor = (kena ? 2 : 0) + (dekat ? 4 : 0) + Math.min(5, proyek) + Math.min(1, t.length / 50);
    hasil[n.j].push({ n, skor, alasan: { tek: kena, prov: dekat, proyek } });
  }
  for (const k of Object.keys(hasil)) hasil[k] = hasil[k].toSorted((a, b) => b.skor - a.skor || a.n.nama.localeCompare(b.n.nama)).slice(0, per);
  return hasil;
}
