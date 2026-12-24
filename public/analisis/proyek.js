import { n, TEK, STATUS, nama, num, jumlah, persen, median, turun, kelompok, silang } from "./alat.js";

const sel = (m, baris, kolom) => baris.flatMap((b) => kolom.map((k) => ({ label: b[1], kolom: k[1], v: num(m.get(b[0])?.[k[0]]) })));

/* Satu pemilik, banyak ejaan: PLN dan PLN (Persero) sama; Indonesia Power dan Pembangkitan Jawa Bali kini PLN Indonesia Power dan PLN Nusantara Power. */
const NAMA_KINI = { "pln ip": "pln indonesia power", "indonesia power": "pln indonesia power", "pembangkitan jawa bali": "pln nusantara power" };
export const kunciPemilik = (p) => { const k = p.nama.toLowerCase().replace(/\b(pt|tbk|persero|ltd|pte)\b\.?|[().,]/g, " ").replace(/\s+/g, " ").trim(); return NAMA_KINI[k] || k; };

export const hitung = {
  "status-teknologi": (d, p = {}) => {
    const b = d["proyek_terpadu.json"].baris.filter((x) => !p.provinsi || x.prov_kode === p.provinsi);
    if (!b.some((x) => x.mw > 0)) return { baris: [], ringkas: { nilai: null } }; // tanpa data MW: belum ada data, bukan 0%
    const m = silang(b, (x) => x.tek, (x) => x.status, (x) => x.mw);
    const tek = [...m.keys()].toSorted((a, z) => jumlah(Object.values(m.get(z))) - jumlah(Object.values(m.get(a)))).map((k) => [k, nama(TEK, k)]);
    const st = ["rencana", "izin", "konstruksi", "beroperasi", "ditunda", "dibatalkan"].map((k) => [k, STATUS[k]]);
    return { baris: sel(m, tek, st), ringkas: { nilai: persen(jumlah(b.filter((x) => x.status === "konstruksi" || x.status === "beroperasi"), (x) => x.mw), jumlah(b.filter((x) => x.status !== "dibatalkan"), (x) => x.mw)) } };
  },
  "jarak-gardu": (d) => {
    const b = d["investasi.json"].baris.filter((x) => Number.isFinite(x.m?.jarakKm));
    const BAND = [["a", n("di bawah 10 km", "under 10 km", "10公里以内"), 10], ["b", n("10-30 km", "10-30 km", "10-30公里"), 30], ["c", n("30-100 km", "30-100 km", "30-100公里"), 100], ["d", n("di atas 100 km", "over 100 km", "100公里以上"), Infinity]];
    const m = silang(b, (x) => x.status, (x) => BAND.find((r) => x.m.jarakKm < r[2])[0]);
    return { baris: sel(m, [...m.keys()].map((k) => [k, nama(STATUS, k)]), BAND), ringkas: { nilai: median(b.map((x) => x.m.jarakKm)), nama: `${b.length}` } };
  },
  "konsentrasi-pengembang": (d, p = {}) => {
    const b = d["proyek_terpadu.json"].baris.filter((x) => x.status !== "dibatalkan" && x.pemilik?.nama && x.mw > 0 && (!p.tek || x.tek === p.tek));
    const semua = turun([...kelompok(b, (x) => kunciPemilik(x.pemilik))].map(([, r]) => ({ label: r[0].pemilik.nama, v: jumlah(r, (x) => x.mw) })));
    return { baris: semua.slice(0, 15), ringkas: { nilai: persen(jumlah(semua.slice(0, 10), (x) => x.v), jumlah(semua, (x) => x.v)), nama: `${semua.length}` } };
  },
  "cod-ruptl": (d) => {
    const S = [["PLN", "PLN"], ["SH-PLN", n("Anak usaha PLN", "PLN subsidiaries", "PLN 子公司")], ["IPP", n("Swasta (IPP)", "Private (IPP)", "独立发电商")]];
    const b = d["ruptl.json"].baris.filter((x) => x.cod_tahun?.[0] && x.pengembang_status);
    const m = silang(b, (x) => x.cod_tahun[0], (x) => x.pengembang_status, (x) => num(x.kapasitas_mw) / 1000);
    const baris = [...m].toSorted((a, z) => a[0] - z[0]).map(([th, v]) => ({ label: String(th), ...v }));
    return { baris, seri: S.map(([k, v]) => ({ k, nama: v })), ringkas: { nilai: persen(jumlah(b.filter((x) => x.cod_tahun[0] > 2029), (x) => x.kapasitas_mw), jumlah(b, (x) => x.kapasitas_mw)) } };
  },
  "risiko-vs-skor": (d) => {
    const r = new Map(d["risiko_proyek.json"].baris.map((x) => [x.id, x.skor]));
    const baris = d["investasi.json"].baris.filter((x) => Number.isFinite(x.skor) && Number.isFinite(r.get(x.id))).map((x) => ({ label: x.nama, x: r.get(x.id), y: x.skor }));
    const baik = turun(baris.filter((x) => x.y >= 60 && x.x < 40), (x) => x.y);
    return { baris, sorot: baik.slice(0, 5).map((x) => x.label), sumbu: { x: n("Skor risiko lokasi", "Site risk score", "场址风险分"), y: n("Skor investasi", "Investment score", "投资评分") }, ringkas: { nilai: baik.length, nama: `${baris.length}` } };
  },
  "amdal-tahunan": (d) => {
    const b = d["amdal.json"].baris.filter((x) => x.tanggal_mulai && x.kapasitas_mw > 0);
    const m = silang(b, (x) => x.tanggal_mulai.slice(0, 4), (x) => x.teknologi, (x) => x.kapasitas_mw);
    const baris = [...m].toSorted().map(([th, v]) => ({ label: th, ...v }));
    const tek = [...new Set(b.map((x) => x.teknologi))];
    return { baris, seri: tek.map((k) => ({ k, nama: nama(TEK, k) })), ringkas: { nilai: jumlah(b, (x) => x.kapasitas_mw), nama: `${b.length}` } };
  },
};
