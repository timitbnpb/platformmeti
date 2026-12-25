/* macet_rumus.js (G45-501): skor peringatan proyek macet. Murni (tanpa DOM, tanpa fetch); ALGORITMA §2.
   Semua bobot dan ambang di bawah adalah Hipotesis (C-16): hasilnya "diduga macet", bukan penilaian atau tuduhan.
   Aturan bersama: komponen tanpa data dikeluarkan dan rata-rata dihitung dari yang ada; data kurang = "tak dinilai", bukan nol. */

export const BOBOT_MACET = { cod: 0.35, kabar: 0.25, geser: 0.15, tahap: 0.15, tapak: 0.10 };
export const KOMPONEN_MACET = Object.keys(BOBOT_MACET);
export const BATAS_KELAS = [0.25, 0.50, 0.75];
export const KELAS_MACET = ["normal", "waspada", "tinggi", "kritis"];
const HARI_PER_BULAN = 30.4375, BULAN_COD_PENUH = 24, BATAS_KABAR = { konstruksi: 6, rencana: 12 }, SPAN_KABAR = 12, SPAN_GESER = 3;

const tglMs = (s) => { const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?/.exec(String(s ?? "")); return m ? Date.UTC(+m[1], +m[2] - 1, +(m[3] || 1)) : null; };
/** bulan(a, b) = floor(hari(a, b) / 30,4375); a dan b ms UTC. */
export const bulanAntara = (a, b) => Math.floor(((b - a) / 86400000) / HARI_PER_BULAN);
const klem = (x) => Math.min(1, Math.max(0, x));
const bulat4 = (x) => Math.round(x * 1e4) / 1e4;
export const kelasSkor = (s) => KELAS_MACET[BATAS_KELAS.filter((b) => s >= b).length];
/** naik bila kelas sekarang lebih tinggi daripada kelas potret sebelumnya (kelas lama kosong = bukan naik). */
export const naikKelas = (kelasBaru, kelasLama) => KELAS_MACET.includes(kelasLama) && KELAS_MACET.indexOf(kelasBaru) > KELAS_MACET.indexOf(kelasLama);

/** p = { status, cod_target: [tahun | {nilai, sumber_id}], tanggal_bukti: ['YYYY-MM-DD'...], risiko: 0..100 | null }; T = 'YYYY-MM-DD' (tanggal bangun potret).
 *  Hasil { dinilai, skor, kelas, komponen: {kode: 0..1|null}, alasan? }. */
export function hitungMacet(p, T) {
  const t = tglMs(T), tak = (alasan) => ({ dinilai: false, skor: null, kelas: "tak_dinilai", komponen: {}, alasan });
  if (t == null) throw new TypeError("T must be YYYY-MM-DD");
  if (p?.status !== "rencana" && p?.status !== "konstruksi") return tak("di_luar_cakupan");
  const cod = (p.cod_target ?? []).map((c) => (typeof c === "object" && c ? { v: Number(c.nilai), s: c.sumber_id ?? null } : { v: Number(c), s: null })).filter((c) => Number.isInteger(c.v));
  const k = { cod: null, kabar: null, geser: null, tahap: null, tapak: null };
  const tahunT = new Date(t).getUTCFullYear();
  if (cod.length) {
    const c = Math.min(...cod.map((x) => x.v));
    k.cod = klem(Math.max(0, bulanAntara(Date.UTC(c, 11, 31), t)) / BULAN_COD_PENUH);
    if (p.status === "rencana") { const s = c - tahunT; k.tahap = s <= 0 ? 1 : s === 1 ? 0.5 : 0; }
  }
  const bukti = (p.tanggal_bukti ?? []).map(tglMs).filter((x) => x != null);
  if (bukti.length) k.kabar = klem((bulanAntara(Math.max(...bukti), t) - BATAS_KABAR[p.status]) / SPAN_KABAR);
  // geser: dua nilai dari sumber berbeda (tanpa sumber_id: tiap nilai dianggap sumbernya sendiri)
  const sumberUnik = new Set(cod.map((x, i) => x.s ?? `#${i}`));
  if (sumberUnik.size >= 2) k.geser = Math.min(1, (Math.max(...cod.map((x) => x.v)) - Math.min(...cod.map((x) => x.v))) / SPAN_GESER);
  if (Number.isFinite(p.risiko)) k.tapak = klem(p.risiko / 100);
  const ada = KOMPONEN_MACET.filter((n) => k[n] != null);
  if (ada.length < 2 || !(k.cod != null || k.kabar != null)) return { ...tak("data_kurang"), komponen: k };
  const skor = bulat4(ada.reduce((a, n) => a + BOBOT_MACET[n] * k[n], 0) / ada.reduce((a, n) => a + BOBOT_MACET[n], 0));
  return { dinilai: true, skor, kelas: kelasSkor(skor), komponen: Object.fromEntries(KOMPONEN_MACET.map((n) => [n, k[n] == null ? null : bulat4(k[n])])) };
}

/** Uji balik (E-19): dari proyek yang kemudian ditunda atau dibatalkan, berapa yang masuk K skor tertinggi (K = jumlah proyek bermasalah),
 *  dibanding pilihan acak dan aturan sederhana "tahun COD sudah lewat". Semua dinilai seolah masih 'rencana', tanpa tanggal bukti
 *  (tanggal bukti dicatat sesudah status diketahui, jadi membocorkan jawaban).
 *  baris = [{ id, buruk: bool, cod_target, risiko }]; T = tanggal potret. */
export function ujiMacet(baris, T, minCukup = 10) {
  const tahun = Number(String(T).slice(0, 4));
  const nilai = baris.map((b) => ({
    id: b.id, buruk: b.buruk,
    skor: hitungMacet({ status: "rencana", cod_target: b.cod_target, tanggal_bukti: [], risiko: b.risiko }, T).skor,
    lewat: (b.cod_target ?? []).some((c) => Number(c?.nilai ?? c) < tahun),
  }));
  const k = nilai.filter((b) => b.buruk).length, n = nilai.length;
  const atas = nilai.filter((b) => b.skor != null).toSorted((a, b) => b.skor - a.skor || a.id.localeCompare(b.id)).slice(0, k);
  const lewat = nilai.filter((b) => b.lewat);
  const skor = { kena: atas.filter((b) => b.buruk).length, ditandai: atas.length };
  const aturan = { kena: lewat.filter((b) => b.buruk).length, ditandai: lewat.length };
  const acak = { kena: n ? (k * atas.length) / n : 0, ditandai: atas.length };
  const tepat = (x) => (x.ditandai ? x.kena / x.ditandai : 0);
  const burukTernilai = nilai.filter((b) => b.buruk && b.skor != null).length;
  return { n, k, burukTernilai, skor, aturan, acak, vonis: burukTernilai < minCukup ? "data_kurang" : tepat(skor) > tepat(aturan) && tepat(skor) > tepat(acak) ? "lebih_baik" : "tidak_lebih_baik" };
}
