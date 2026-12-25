// kalender_gabungan.js: satu kalender untuk semua sumber (SURAT-ANGGOTA-UNIT.md P-12): kalender.json, agenda, usulan acara tayang, acara sponsor,
// kegiatan wilayah, rapat pokja, program kerja, dan kewajiban. Akses disaring per sumber, ganda digabung, bentrok ditandai. Baca saja; D1 lewat hak.js.
import * as hak from "./hak.js";
import { batasKewajiban, geserHari, tandaiBentrok, tanpaGanda, tglSah, UNIT_KODE } from "../public/inti/unit.js";
import { bacaPotret, json, perlu, PRIVAT } from "./util.js";
import { MASUK, salahMedan } from "./unit.js";

export const JENIS = ["acara", "rapat", "program", "kewajiban", "tenggat"];
const BESAR = ["munas", "pleno", "gabungan", "rakernas"];
const metiBaris = (b) => b.sumber?.label === "arsip-meti" || (/^ac_/.test(b.id) && Array.isArray(b.sumber) && b.sumber.some((x) => x?.label === "situs-meti"));
const butir = (sumber, ref, judul, mulai, selesai, jenis, tautan, lain = {}) =>
  ({ id: `${sumber}:${ref}`, judul, mulai, selesai: selesai && selesai > mulai ? selesai : mulai, unit: null, jenis, sumber, tautan, akses: "akun", besar: false, kegiatan: jenis === "acara" || jenis === "rapat", ...lain });

/** Murni: rakit butir dari baris sumber (arsip = baris kalender.json, d = keluaran hak.kalenderSumber), urut prioritas sumber untuk tanpa ganda. */
export function rakitKalender(arsip, d, dari, sampai) {
  const semua = [
    // acara di luar METI tampil, tetapi tidak dihitung bentrok
    ...arsip.filter((b) => tglSah(b.tanggal) && b.tanggal >= dari && b.tanggal <= sampai).map((b) =>
      butir("kalender", b.id, b.judul, b.tanggal, null, "acara", `/kalender#acara-${encodeURIComponent(b.id)}`, { kegiatan: metiBaris(b), besar: metiBaris(b) && b.jenis === "konferensi" })),
    ...(d.agenda_kegiatan ?? []).map((r) => butir("agenda", r.ref, r.judul, r.mulai, r.selesai, "acara", `/kalender#acara-${r.ref}`)),
    ...(d.event_usul ?? []).map((r) => butir("usul", r.slug, r.judul, r.mulai, r.selesai, "acara", `/kalender#acara-${r.slug}`, { besar: r.jenis === "konferensi", akses: r.terlihat === "undangan" ? "undangan" : "akun" })),
    ...(d.acara_ruang ?? []).map((r) => butir("ruang", r.kode, r.judul, r.mulai, r.selesai, "acara", `/acara/${r.kode}`,
      { besar: ["munas", "rakernas", "konferensi"].includes(r.templat), akses: r.akses === "pengurus" || r.akses === "panitia" ? r.akses : "akun" })),
    ...(d.sponsor_acara ?? []).map((r) => butir("sponsor", r.id, r.judul, r.mulai, r.selesai, "acara", "/sponsor")),
    ...(d.wilayah_laporan ?? []).map((r) => butir("wilayah", r.id, r.judul, r.mulai, r.selesai, "acara", "/meti-wilayah", { unit: "wilayah" })),
    ...(d.pokja_rapat ?? []).map((r) => butir("pokja", r.id, r.judul, r.mulai, r.selesai, "rapat", `/pokja?id=${r.pokja_id}`, { akses: "pokja" })),
    ...(d.perwakilan ?? []).map((r) => butir("perwakilan", r.id, r.judul, r.mulai, r.selesai, "acara", `/sekretariat#perwakilan-${r.id}`, { akses: "pengurus" })),
    ...(d.proker ?? []).map((r) => butir("proker", r.id, r.judul, r.mulai, r.selesai, "program", `/program-kerja#p-${r.id}`, { unit: r.unit, akses: r.status === "usulan" ? "pengurus" : "akun" })),
    ...(d.kewajiban ?? []).flatMap((r) => {
      const t = `/ad-art#kewajiban-${r.id}`, o = { akses: "pengurus" };
      const jadwal = r.tanggal && r.tanggal >= dari && r.tanggal <= sampai
        ? [butir("kewajiban", r.id, r.judul, r.tanggal, null, "kewajiban", t, { ...o, kegiatan: true, besar: BESAR.includes(r.kode) })] : [];
      const batas = r.status === "selesai" && !r.aturan.tiap ? [] : batasKewajiban(r, dari, sampai);
      return [...jadwal, ...batas.map((b) => butir("kewajiban", `${r.id}:${b}`, r.judul, b, null, "tenggat", t, o))];
    }),
  ];
  const hasil = tandaiBentrok(tanpaGanda(semua)).sort((a, b) => a.mulai.localeCompare(b.mulai) || a.judul.localeCompare(b.judul));
  for (const b of hasil) delete b.kegiatan;
  return hasil;
}

export const rute = {
  // ?dari=&sampai= (bawaan 31 hari lalu sampai setahun ke depan, paling panjang 3 tahun) &unit=&jenis=
  "GET /api/kalender-gabungan": async (req, env, ctx, p) => {
    const akun = perlu(p, MASUK), q = new URL(req.url).searchParams;
    const kini = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); // tanggal WIB
    const dari = q.get("dari") || geserHari(kini, -31), unit = q.get("unit"), jenis = q.get("jenis");
    const sampai = q.get("sampai") || (tglSah(dari) ? geserHari(dari, 396) : "");
    const medan = [!tglSah(dari) && "dari", (!tglSah(sampai) || sampai < dari || (tglSah(dari) && sampai > geserHari(dari, 1100))) && "sampai",
      unit && !UNIT_KODE.includes(unit) && "unit", jenis && !JENIS.includes(jenis) && "jenis"].filter(Boolean);
    if (medan.length) return salahMedan(medan);
    const [k, d] = await Promise.all([bacaPotret(env, req, "kalender"), hak.kalenderSumber(env, akun, dari, sampai)]);
    if (!k) d.belum_aktif.push("kalender");
    // bentrok dihitung sebelum disaring, supaya bentrok dengan unit lain tetap tertanda
    const semua = rakitKalender(Array.isArray(k?.baris) ? k.baris : [], d, dari, sampai);
    const butirnya = semua.filter((b) => (!unit || b.unit === unit) && (!jenis || b.jenis === jenis));
    return json({ dari, sampai, butir: butirnya, belum_aktif: d.belum_aktif }, 200, PRIVAT);
  },
};
