/* Hitungan "apa yang baru" untuk titik di kepala (G45-1504). Server yang menghitung (catatan terbit sesudah baru_lihat, maksimal 99);
   hasilnya diingat 10 menit per tab supaya tiap halaman tidak menambah bacaan D1. Gagal atau fitur belum aktif = 0, tanpa galat di layar. */
import { api } from "/inti/umum.js";

const KUNCI = "jm-baru", UMUR = 600;
const kini = () => Math.floor(Date.now() / 1000);

export async function jumlahBaru() {
  try { const s = JSON.parse(sessionStorage.getItem(KUNCI) || "null"); if (s && kini() - s.t < UMUR) return s.n; } catch { /* tanpa penyimpanan: tanya server */ }
  let n = 0;
  try { n = (await api("/api/baru?sejak=" + kini())).jumlah_baru || 0; } catch { n = 0; }
  ingatBaru(n);
  return n;
}
/** Simpan hitungan (0 sesudah /baru dibuka) dan kabari kepala. */
export function ingatBaru(n) {
  try { sessionStorage.setItem(KUNCI, JSON.stringify({ n, t: kini() })); } catch { /* abaikan */ }
  document.dispatchEvent(new CustomEvent("jm:baru", { detail: n }));
}
