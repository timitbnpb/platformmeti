/* Tiga hitungan dari proyek_terpadu (murni, tanpa DOM): janji COD RUPTL lawan kenyataan (/proyek), MW proyek bernama per tahun COD
   (/target), dan portofolio pengembang (/kuadran). Sumber kanonik = baris tidak "ragu" (E-37). */
import { kanonik, terbarukan } from "./agregat_proyek.js";

export const KAT_JANJI = ["beroperasi", "konstruksi", "rencana", "berhenti", "tanpa_kabar", "tak_tertaut"];
const PIPA = ["konstruksi", "izin", "rencana"]; // izin di depan rencana: sudah lebih jauh
const tambah = (m, k, v) => { m[k] = (m[k] || 0) + v; };
const tahunData = (terpadu) => Number(String(terpadu?.dibangun_pada || "").slice(0, 4));

/** Kategori satu baris RUPTL. Status yang masih bersumber RUPTL sendiri bukan bukti kemajuan, jadi dipisah, bukan dianggap terlambat. */
export function katJanji(p) {
  if (!p) return "tak_tertaut";
  if (p.status_sumber?.jenis === "ruptl" || !p.status || p.status === "tidak-diketahui") return "tanpa_kabar";
  if (p.status === "beroperasi" || p.status === "konstruksi") return p.status;
  return p.status === "ditunda" || p.status === "dibatalkan" ? "berhenti" : "rencana";
}

/** MW tiap baris RUPTL ber-COD, per tahun COD paling awal; jatuh = yang COD-nya sudah sampai tahun data. */
export function janjiRuptl(ruptl, terpadu) {
  const per = new Map((terpadu?.baris || []).map((p) => [p.id, p])), th = tahunData(terpadu), tahun = new Map();
  const jatuh = { n: 0, total: 0, kat: {} };
  for (const r of ruptl?.baris || []) {
    const c = Math.min(...(r.cod_tahun || []));
    if (!Number.isFinite(c)) continue;
    const k = katJanji(per.get(r.proyek_id)), mw = r.kapasitas_mw || 0;
    const t = tahun.get(c) || tahun.set(c, { tahun: c, total: 0, kat: {} }).get(c);
    t.total += mw; tambah(t.kat, k, mw);
    if (c <= th) { jatuh.n++; jatuh.total += mw; tambah(jatuh.kat, k, mw); }
  }
  return { tahun: [...tahun.values()].sort((a, b) => a.tahun - b.tahun), jatuh, tahunData: th };
}

/** MW proyek energi terbarukan bernama yang belum beroperasi, kumulatif per tahun COD (terbaru, atau rencana) dari tahun data sampai `akhir`. */
export function codBernama(terpadu, akhir = 2034) {
  const th = tahunData(terpadu), per = {}, tanpa = {};
  let sesudah = 0;
  for (const r of kanonik(terpadu)) {
    if (!PIPA.includes(r.status) || !terbarukan(r) || !r.mw) continue;
    const c = Number(r.cod_terbaru || r.cod_rencana) || null;
    if (!c) tambah(tanpa, r.tek, r.mw);
    else if (c > akhir) sesudah += r.mw;
    else tambah((per[Math.max(c, th)] ||= {}), r.tek, r.mw);
  }
  const kolom = [], jalan = {};
  for (let y = th; y <= akhir; y++) {
    for (const [k, v] of Object.entries(per[y] || {})) tambah(jalan, k, v);
    kolom.push({ tahun: y, tek: { ...jalan }, total: Object.values(jalan).reduce((a, v) => a + v, 0) });
  }
  return { kolom, tanpa, mwTanpa: Object.values(tanpa).reduce((a, v) => a + v, 0), sesudah, tahunData: th };
}

/** MW energi terbarukan per pemilik (organisasi_id, atau nama bila belum tertaut), menurut status; urut pipeline (konstruksi, izin, rencana). */
export function portofolio(terpadu, maks = 12) {
  const per = new Map();
  let mwPipa = 0, mwBerpemilik = 0;
  for (const r of kanonik(terpadu)) {
    if (!terbarukan(r) || !r.mw || ![...PIPA, "beroperasi"].includes(r.status)) continue;
    const pipa = r.status !== "beroperasi", p = r.pemilik;
    if (pipa) mwPipa += r.mw;
    if (!p?.nama) continue;
    if (pipa) mwBerpemilik += r.mw;
    const kunci = p.org_id || p.nama.toLowerCase();
    const x = per.get(kunci) || per.set(kunci, { nama: p.nama, org_id: p.org_id || null, pipa: 0, total: 0, st: {} }).get(kunci);
    x.total += r.mw; if (pipa) x.pipa += r.mw; tambah(x.st, r.status, r.mw);
  }
  return { baris: [...per.values()].filter((x) => x.pipa > 0).sort((a, b) => b.pipa - a.pipa || a.nama.localeCompare(b.nama)).slice(0, maks), mwPipa, mwBerpemilik };
}
