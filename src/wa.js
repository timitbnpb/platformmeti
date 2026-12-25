// wa.js: POST /api/wa/tanya, satu-satunya pintu bot WhatsApp (scripts/wa). Bersecret WA_RAHASIA, tanpa sesi.
// Mesin perintah (jawabPerintah) MURNI: data masuk, teks keluar; diuji tanpa WhatsApp. Kalimat bebas ke Tanya data.
import * as hak from "./hak.js";
import { bacaBody, Galat, ipHash, json, PRIVAT, samaTetap } from "./util.js";
import { muatData, tanya } from "./tanya.js";
import { alatNasional, alatProyek, alatProvinsi, alatRegulasi, cariProvinsi, rata, TAK_PAHAM } from "./tanya_alat.js";
import { adaLonceng, kelasTenggat } from "../public/inti/tenggat.js";

export const MAKS_WA = 900, BATAS_NOMOR = 30, BATAS_SEMUA = 300, BATAS_GAGAL = 20;
const BANTU = ["Perintah:", "angka [kata]", "proyek <kata>", "provinsi <nama>", "regulasi <kata>", "agenda", "pengingat", "berita", "ringkasan pekan", "langganan ringkasan", "berhenti langganan", "Atau tulis pertanyaan biasa, misalnya: berapa kapasitas surya terpasang?"];

const penuh = (dasar, u) => (!u ? "" : /^https:/.test(u) ? u : dasar + u);
/** Judul + butir sebanyak yang muat + tautan; tidak pernah lewat MAKS_WA. */
export function rangkai(judul, butir, tautan) {
  const kaki = tautan ? "\n\n" + tautan : ""; let t = judul;
  for (const b of butir) { if ((t + "\n\n" + b).length + kaki.length > MAKS_WA) break; t += "\n\n" + b; }
  return t.slice(0, MAKS_WA - kaki.length) + kaki;
}
const dariAlat = (judul, r, dasar) => {
  const p = r.potongan[0];
  return rangkai(judul, [...r.klaim.map((k) => "- " + k.pernyataan), p.sumber ? "Sumber: " + p.sumber : ""].filter(Boolean), penuh(dasar, p.url));
};
const hari = (ms) => new Date(ms + 7 * 3600e3).toISOString().slice(0, 10);
const butirAgenda = (a) => `- ${a.tanggal}: ${a.judul}${a.penyelenggara?.length ? " (" + a.penyelenggara.join(", ") + ")" : ""}`;
const butirBerita = (b) => `- ${String(b.terbit).slice(0, 10)} ${b.media}: ${b.judul}\n${b.url}`;

// Argumen berupa kalimat ("provinsi mana yang ...?") bukan perintah: biar Tanya data yang menjawab.
const KALIMAT = /\?\s*$|\b(berapa|apa|apakah|siapa|mana|kenapa|mengapa|bagaimana|gimana|yang)\b/i;

/** Teks masuk -> balasan, atau null bila bukan perintah (diteruskan ke Tanya data). */
export function jawabPerintah(data, teks, { dasar = "", kini = Date.now() } = {}) {
  const t = String(teks ?? "").trim(), [, kata = "", arg = ""] = t.match(/^\/?(\p{L}+)\s*([\s\S]*)$/u) || [], p = kata.toLowerCase(), a = arg.trim();
  const agenda = (sampai) => (data.kalender || []).filter((x) => x.tanggal >= hari(kini) && (!sampai || x.tanggal <= sampai)).sort((x, y) => x.tanggal.localeCompare(y.tanggal));
  const berita = () => [...(data.berita || [])].sort((x, y) => String(y.terbit).localeCompare(String(x.terbit)));
  if (["angka", "proyek", "provinsi", "regulasi"].includes(p) && KALIMAT.test(a)) return null;
  if (!t || (["bantu", "menu", "help", "halo"].includes(p) && !a)) return BANTU.join("\n");
  if (p === "angka") {
    const semua = data.angka || [], cari = rata(a).split(" ").filter(Boolean);
    const alat = a && alatNasional(semua, a);
    if (alat) return dariAlat("Angka", alat, dasar);
    const pilih = a ? semua.filter((x) => cari.every((w) => rata(x.nama?.id).includes(w))) : ["bauran_energi_primer", "kapasitas_terbarukan", "pangsa_listrik_terbarukan", "rasio_elektrifikasi"].map((id) => semua.find((x) => x.id === id)).filter(Boolean);
    if (!pilih.length) return "Belum ada angka kunci dengan kata itu. Coba: angka surya, angka bauran, angka elektrifikasi.";
    return rangkai("Angka kunci", pilih.slice(0, 5).map((x) => `- ${x.nama?.id}: ${x.nilai.toLocaleString("id-ID")} ${x.satuan} (${x.tahun}, ${x.sumber?.nama})`), penuh(dasar, "/insight"));
  }
  // null dari alat = tidak paham (bukan nol), diteruskan ke Tanya data. Pengingkaran tidak boleh dijawab terbalik.
  if (p === "proyek" && a) { const r = !TAK_PAHAM.test(rata(a)) && alatProyek(data, "proyek " + a); return r ? dariAlat("Proyek", r, dasar) : null; }
  if (p === "provinsi" && a) {
    if (TAK_PAHAM.test(rata(a))) return null;
    const { kena } = cariProvinsi(a, data.wilayah || []), r = kena.length === 1 && alatProvinsi(data, kena[0].nama);
    return r ? dariAlat("Provinsi " + kena[0].nama, r, dasar) : "Provinsi tidak dikenali. Contoh: provinsi Jawa Barat.";
  }
  if (p === "regulasi" && a) { const r = alatRegulasi(data.regulasi, "regulasi " + a); return r ? dariAlat("Regulasi", r, dasar) : null; }
  if (p === "agenda" && !a) { const x = agenda(); return rangkai("Agenda mendatang", x.length ? x.slice(0, 6).map(butirAgenda) : ["Belum ada agenda mendatang yang tercatat."], penuh(dasar, "/kalender")); }
  // B68: agenda dan tenggat konsultasi pada H-14, H-7, H-3, H-1. "pengingat hari ini" dipakai kiriman terjadwal: kosong = tidak ada yang dikirim.
  if (p === "pengingat" && (!a || /^hari ini$/i.test(a))) {
    const kena = (tgl) => { const k = kelasTenggat(tgl, kini); return adaLonceng(k.sisa) ? k.sisa : 0; };
    const butir = [...(data.konsultasi || []).filter((x) => kena(x.tenggat)).map((x) => `- Tenggat ${kena(x.tenggat)} hari lagi (${x.tenggat}): ${x.judul}${x.instansi ? " (" + x.instansi + ")" : ""}`),
      ...agenda().filter((x) => kena(x.tanggal)).map((x) => `- Agenda ${kena(x.tanggal)} hari lagi: ${butirAgenda(x).slice(2)}`)];
    if (!butir.length) return a ? "" : "Tidak ada agenda atau tenggat yang jatuh 14, 7, 3, atau 1 hari lagi.";
    return rangkai("Pengingat " + hari(kini), butir, penuh(dasar, "/kalender"));
  }
  if (p === "berita" && !a) { const x = berita(); return rangkai("Berita terbaru", x.length ? x.slice(0, 5).map(butirBerita) : ["Belum ada data berita."], penuh(dasar, "/berita")); }
  if (p === "ringkasan" && /^(pekan|minggu)( ini)?$/i.test(a)) {
    const batas = hari(kini - 7 * 864e5), baru = berita().filter((x) => String(x.terbit).slice(0, 10) >= batas), akhir = String(berita()[0]?.terbit || "").slice(0, 10);
    const ag = agenda(hari(kini + 14 * 864e5)), bauran = (data.angka || []).find((x) => x.id === "bauran_energi_primer");
    return rangkai("Ringkasan pekan " + hari(kini), [
      bauran ? `${bauran.nama.id}: ${bauran.nilai.toLocaleString("id-ID")}% (${bauran.tahun}, ${bauran.sumber?.nama})` : "",
      "Agenda 14 hari ke depan:\n" + (ag.length ? ag.slice(0, 3).map(butirAgenda).join("\n") : "- belum ada yang tercatat"),
      "Berita 7 hari terakhir:" + (baru.length ? "" : `\n- belum ada data${akhir ? ", berita terakhir " + akhir : ""}`),
      ...baru.slice(0, 3).map(butirBerita)].filter(Boolean), penuh(dasar, "/"));
  }
  return null;
}

/** Jawaban Tanya data -> teks WhatsApp. */
export function teksTanya(d, dasar = "") {
  const sumber = (x) => `- ${x.judul}: ${penuh(dasar, x.url) || x.sumber}`;
  if (d.status === "jawab") {
    const n = [...new Set(d.klaim.map((k) => k.n))], p = d.potongan.filter((x) => n.includes(x.n));
    return rangkai(d.model ? "Ringkasan mesin, periksa sumber" : "Dari data METI", [...d.klaim.map((k) => "- " + k.pernyataan), "Sumber:\n" + p.slice(0, 2).map(sumber).join("\n")], penuh(dasar, "/tanya?q=" + encodeURIComponent(d.pertanyaan.slice(0, 120))));
  }
  if (d.status === "potongan") return rangkai("Belum ada jawaban ringkas. Data yang paling dekat:", d.potongan.slice(0, 3).map(sumber), "");
  return "Tidak ditemukan di data. Ketik bantu untuk daftar perintah.";
}

const BERKAS_WA = { kalender: "kalender", berita: "berita", konsultasi: "konsultasi" };
async function muatWa(env) {
  const tambah = await Promise.all(Object.entries(BERKAS_WA).map(async ([k, f]) => {
    try { const r = await env.ASSETS.fetch(new Request(`https://aset.internal/data/${f}.json`)); return [k, r.ok ? (await r.json()).baris || [] : []]; } catch { return [k, []]; }
  }));
  return { ...(await muatData(env)), ...Object.fromEntries(tambah) };
}

export async function waTanya(env, { teks, dari }, dasar) {
  if (typeof teks !== "string" || !teks.trim() || teks.length > 300 || !/^[0-9a-f]{16,64}$/.test(dari ?? "")) throw new Galat("masukan_salah");
  if ((await hak.catatLaju(env, "ringkasan-ai:wa-" + dari, 3600)) > BATAS_NOMOR || (await hak.catatLaju(env, "ringkasan-ai:wa-semua", 3600)) > BATAS_SEMUA) throw new Galat("laju_terlampaui");
  const balasan = jawabPerintah(await muatWa(env), teks, { dasar });
  if (balasan != null) return balasan;
  if (teks.trim().length < 5) return "Ketik bantu untuk daftar perintah.";
  return teksTanya(await tanya(env, { id: "wa" + dari.slice(0, 16) }, teks), dasar);
}

/** Pesan pengumuman untuk WhatsApp. Murni. */
export const teksPengumuman = (x, dasar) => rangkai((x.tingkat === "info" ? "Pengumuman METI: " : x.tingkat === "penting" ? "Pengumuman penting METI: " : "Pengumuman mendesak METI: ") + x.judul, [x.isi.length > 600 ? x.isi.slice(0, 597) + "..." : x.isi], penuh(dasar, x.tautan));

/** Pintu bot: tiap percobaan dihitung per koneksi SEBELUM secret dibandingkan, yang benar dikembalikan. Lewat batas, secret tidak diperiksa sama sekali. */
export async function pintuBot(req, env) {
  if (!env.WA_RAHASIA?.trim()) throw new Galat("layanan");
  const kunci = "ringkasan-ai:wa-gagal-" + (await ipHash(env, req).catch(() => "tanpa-ip"));
  if ((await hak.catatLaju(env, kunci, 3600)) > BATAS_GAGAL) throw new Galat("laju_terlampaui");
  if (!samaTetap(req.headers.get("authorization") || "", "Bearer " + env.WA_RAHASIA)) throw new Galat("belum_masuk");
  await hak.kurangiLaju(env, kunci, 3600);
}

export const rute = {
  "POST /api/wa/tanya": async (req, env) => {
    await pintuBot(req, env);
    const b = await bacaBody(req, 2000);
    return json({ balasan: await waTanya(env, b, new URL(req.url).origin) }, 200, PRIVAT);
  },
  // { sejak: id terakhir yang sudah dikirim mesin }. Hanya pengumuman bertanda WhatsApp yang sedang berlaku.
  "POST /api/wa/pengumuman": async (req, env) => {
    await pintuBot(req, env);
    const b = await bacaBody(req, 200);
    if (!Number.isInteger(b.sejak) || b.sejak < 0) throw new Galat("masukan_salah", 422);
    const dasar = new URL(req.url).origin, r = (await hak.pengumumanWa(env, b.sejak)) ?? [];
    return json({ baris: r.map((x) => ({ id: x.id, teks: teksPengumuman(x, dasar) })) }, 200, PRIVAT);
  },
};
