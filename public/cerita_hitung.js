/* /cerita: hitungan murni (tanpa DOM, tanpa teks) dari JSON METI. Dipakai scripts/pipa/cerita_bangun.mjs dan tests/cerita.test.mjs.
   Panel: { id, p (angka kalimat temuan: [nilai, desimal] | teks | {id,en} | {k}), est, grafik, sumber }. Kalimat ada di /data/teks_cerita.json.
   Data yang tidak ada: panel tidak dibuat (tidak dikarang). Sumber yang bentuknya salah: galat. */
export const SERI = ["hidro", "panas-bumi", "bioenergi", "surya", "bayu"];
export const STATUS = ["tercapai", "dijalur", "tertinggal", "jauh-tertinggal", "tidak-ada-data"];

const wajib = (s, nama, k) => { if (!Array.isArray(s?.[nama]?.[k]) || !s[nama][k].length) throw new Error(`cerita: ${nama}.${k} kosong`); return s[nama][k]; };
const bulat = (v, d = 2) => Math.round(v * 10 ** d) / 10 ** d;
const jumlah = (a, f) => bulat(a.reduce((t, x) => t + (f(x) || 0), 0));
const unik = (a) => [...new Map(a.filter(Boolean).map((x) => [x.url || x.sumber, x])).values()];
const src = (sumber, url, tanggal, halaman) => ({ sumber, url: url ?? null, tanggal, ...(halaman ? { halaman } : {}) });
const srcPeristiwa = (a) => unik(a.flatMap((e) => e.sumber.map((s) => src(`${s.judul} (${s.penerbit})`, s.url, e.tanggal_ambil))));
const waktu = (a) => ({ jenis: "waktu", baris: a.map((e) => ({ l: String(e.tahun), teks: e.judul })) });
const tek = (k) => ({ k: "tek." + k });

function seabad(s) {
  const ev = wajib(s, "sejarah", "peristiwa"), tren = wajib(s, "tren", "baris");
  const awal = ev.filter((e) => e.tahun < 1945), sumur = ev.find((e) => e.id === "kamojang-sumur-1926"), pltp = ev.find((e) => e.id === "kamojang-1983");
  const reg = ev.filter((e) => e.kat === "regulasi"), dekade = [...new Set(reg.map((e) => e.dekade))].sort();
  const per = {};
  for (const b of tren) {
    const k = b.taksonomi === "biomassa-sampah" ? "bioenergi" : b.taksonomi;
    if (SERI.includes(k) && b.kapasitas_mw != null) (per[b.tahun] ??= {})[k] = bulat((per[b.tahun]?.[k] ?? 0) + b.kapasitas_mw);
  }
  const tahun = Object.keys(per).map(Number).sort(), a = tahun[0], z = tahun.at(-1), tot = (y) => jumlah(SERI, (k) => per[y][k]);
  const irena = unik(s.tren.sumber.filter((x) => x.id === "s-irena").map((x) => src(x.judul, x.url, s.tren.dibangun_pada)));
  const top = SERI.toSorted((x, y) => (per[z][y] ?? 0) - (per[z][x] ?? 0));
  return [
    awal.length && { id: "awal", p: { n: [awal.length, 0], tahun: Math.min(...awal.map((e) => e.tahun)) }, grafik: waktu(awal), sumber: srcPeristiwa(awal) },
    sumur && pltp && { id: "kamojang", est: true, p: { selisih: [pltp.tahun - sumur.tahun, 0], sumur: sumur.tahun, pltp: pltp.tahun }, grafik: waktu([sumur, pltp]), sumber: srcPeristiwa([sumur, pltp]) },
    reg.length && { id: "regulasi", p: { n: [reg.length, 0], m: [ev.length, 0] }, grafik: { jenis: "kolom", d: 0, baris: dekade.map((d) => ({ l: String(d), v: reg.filter((e) => e.dekade === d).length })) }, sumber: srcPeristiwa(reg) },
    { id: "tumbuh", est: true, p: { a: [bulat(tot(a) / 1000), 1], z: [bulat(tot(z) / 1000), 1], ta: a, tz: z, x: [bulat(tot(z) / tot(a)), 1] }, grafik: { jenis: "kolom", d: 1, baris: tahun.map((y) => ({ l: String(y), v: bulat(tot(y) / 1000) })) }, sumber: irena },
    { id: "komposisi", est: true, p: { persen: [bulat(((per[z][top[0]] ?? 0) / tot(z)) * 100), 0], tek: tek(top[0]), tz: z }, grafik: { jenis: "batang", d: 0, baris: top.map((k) => ({ l: tek(k), v: per[z][k] ?? 0 })) }, sumber: irena },
  ].filter(Boolean);
}

function target(s) {
  const T = wajib(s, "target", "target"), cari = (id) => T.find((x) => x.id === id);
  const sm = (x) => unik([x.sumberRealisasi && src(x.sumberRealisasi.judul, x.sumberRealisasi.url, x.sumberRealisasi.tgl), src(x.dokumen, x.url, s.target.dibangun_pada)]);
  const deret = (id, pid) => {
    const x = cari(id), a = x?.seri?.at(-1);
    return a && { id: pid, p: { v: [a.v, 1], t: Math.floor(a.t), n: x.maks ? `${x.nilai}-${x.maks}` : [x.nilai, x.nilai % 1 ? 1 : 0], th: x.tahun }, grafik: { jenis: "kolom", d: 1, rata: x.nilai, baris: x.seri.map((r) => ({ l: String(Math.floor(r.t)), v: r.v })) }, sumber: sm(x) };
  };
  const listrik = deret("rukn-2030", "listrik");
  if (listrik) { const x = cari("rukn-2030"), a = x.seri.at(-1); Object.assign(listrik, { est: true }); listrik.p.laju = [bulat((x.nilai - a.v) / (x.tahun - Math.floor(a.t))), 1]; }
  const duaBatang = (id, pid) => {
    const x = cari(id), a = x?.seri?.at(-1);
    return a && { id: pid, est: true, p: { v: [bulat(a.v / 1000), 1], t: Math.floor(a.t), n: [bulat(x.nilai / 1000), 1], th: x.tahun, persen: [bulat((a.v / x.nilai) * 100), 1] },
      grafik: { jenis: "batang", d: 1, baris: [{ l: { k: "g.realisasi", tahun: Math.floor(a.t) }, v: bulat(a.v / 1000) }, { l: { k: "g.target", tahun: x.tahun }, v: bulat(x.nilai / 1000) }] }, sumber: sm(x) };
  };
  const hit = STATUS.map((k) => ({ k, n: T.filter((x) => x.status === k).length })).filter((x) => x.n);
  return [
    deret("ken-2030", "primer"), listrik, duaBatang("ruptl-ebt-2034", "ruptl"), duaBatang("plts-100gw", "plts"),
    { id: "status", est: true, p: { n: [T.filter((x) => x.status === "jauh-tertinggal").length, 0], m: [T.length, 0] }, grafik: { jenis: "batang", d: 0, baris: hit.map((x) => ({ l: { k: "status." + x.k }, v: x.n })) }, sumber: [src("METI, /target", "/target", s.target.dibangun_pada)] },
  ].filter(Boolean);
}

function potensi(s) {
  const P = wajib(s, "wilayah", "baris");
  const pot = P.filter((p) => p.potensi_panas_bumi?.nilai != null), terp = P.filter((p) => p.terpasang_mw?.nilai != null);
  const pb = (p) => p.per_teknologi_mw?.["panas-bumi"] ?? 0;
  const smPot = unik(pot.map((p) => p.potensi_panas_bumi).map((x) => src(x.sumber, x.url, x.tanggal, x.halaman)));
  const smTerp = unik(terp.map((p) => p.terpasang_mw).map((x) => src(x.sumber, x.url, x.tanggal, x.halaman)));
  const urutPot = pot.toSorted((a, b) => b.potensi_panas_bumi.nilai - a.potensi_panas_bumi.nilai), urutTerp = terp.toSorted((a, b) => b.terpasang_mw.nilai - a.terpasang_mw.nilai);
  const totPot = jumlah(pot, (p) => p.potensi_panas_bumi.nilai), totPb = jumlah(pot, pb), kosong = urutPot.filter((p) => p.potensi_panas_bumi.nilai > 0 && !pb(p));
  return [
    pot.length && { id: "potensi", est: true, p: { total: [bulat(totPot / 1000), 1], prov: urutPot[0].nama, v: [urutPot[0].potensi_panas_bumi.nilai, 0] }, grafik: { jenis: "batang", d: 0, baris: urutPot.slice(0, 10).map((p) => ({ l: p.nama, v: p.potensi_panas_bumi.nilai })) }, sumber: smPot },
    pot.length && { id: "terpakai", est: true, p: { persen: [bulat((totPb / totPot) * 100), 1], mw: [totPb, 0] }, grafik: { jenis: "dumbbell", d: 0, kepA: "g.terpasang", kepB: "g.potensi", baris: urutPot.slice(0, 8).map((p) => ({ l: p.nama, a: pb(p), b: p.potensi_panas_bumi.nilai })) }, sumber: unik([...smPot, ...smTerp]) },
    kosong.length && { id: "kosong", est: true, p: { n: [kosong.length, 0], prov: kosong[0].nama, v: [kosong[0].potensi_panas_bumi.nilai, 0] }, grafik: { jenis: "batang", d: 0, baris: kosong.slice(0, 10).map((p) => ({ l: p.nama, v: p.potensi_panas_bumi.nilai })) }, sumber: unik([...smPot, ...smTerp]) },
    terp.length && { id: "terpasang", est: true, p: { prov: urutTerp[0].nama, v: [bulat(urutTerp[0].terpasang_mw.nilai / 1000), 1], persen: [bulat((urutTerp[0].terpasang_mw.nilai / jumlah(terp, (p) => p.terpasang_mw.nilai)) * 100), 0] }, grafik: { jenis: "batang", d: 0, baris: urutTerp.slice(0, 10).map((p) => ({ l: p.nama, v: p.terpasang_mw.nilai })) }, sumber: smTerp },
  ].filter(Boolean);
}

function jetp(s) {
  const B = wajib(s, "jetp", "baris"), T = wajib(s, "target", "target");
  const dana = T.find((x) => x.id === "jetp-dana"), ebt = T.find((x) => x.id === "jetp-ebt"), a = dana?.seri?.at(-1), e = ebt?.seri?.at(-1);
  const porto = unik(s.jetp.sumber.filter((x) => x.id === "s-jetp-portofolio").map((x) => src(x.judul, x.url, s.jetp.dibangun_pada)));
  const proyek = B.filter((x) => x.jenis === "proyek"), berMw = proyek.filter((x) => x.ebt && x.kapasitas_mw != null);
  return [
    a && { id: "dana", est: true, p: { v: [a.v, 1], n: [dana.nilai, 1], persen: [bulat((a.v / dana.nilai) * 100), 0], tahun: Number(a.tgl.slice(0, 4)) }, grafik: { jenis: "batang", d: 1, baris: [{ l: { k: "g.tersalur" }, v: a.v }, { l: { k: "g.komitmen" }, v: dana.nilai }] }, sumber: unik([src(dana.sumberRealisasi.judul, dana.sumberRealisasi.url, dana.sumberRealisasi.tgl), src(dana.dokumen, dana.url, s.target.dibangun_pada)]) },
    { id: "porto", p: { n: [B.length, 0], proyek: [proyek.length, 0], program: [B.length - proyek.length, 0] }, grafik: { jenis: "batang", d: 0, baris: [{ l: { k: "g.proyek_ebt" }, v: proyek.filter((x) => x.ebt).length }, { l: { k: "g.proyek_lain" }, v: proyek.filter((x) => !x.ebt).length }, { l: { k: "g.program" }, v: B.length - proyek.length }] }, sumber: porto },
    berMw.length && { id: "kapasitas", p: { mw: [jumlah(berMw, (x) => x.kapasitas_mw), 0], n: [berMw.length, 0] }, grafik: { jenis: "batang", d: 0, baris: berMw.map((x) => ({ l: { id: x.nama_id ?? x.nama, en: x.nama }, v: x.kapasitas_mw })) }, sumber: porto },
    e && { id: "bauran", p: { v: [e.v, 1], t: Math.floor(e.t), n: [ebt.nilai, 0], th: ebt.tahun }, grafik: { jenis: "kolom", d: 1, rata: ebt.nilai, baris: ebt.seri.map((r) => ({ l: String(Math.floor(r.t)), v: r.v })) }, sumber: unik([src(ebt.sumberRealisasi.judul, ebt.sumberRealisasi.url, ebt.sumberRealisasi.tgl), src(ebt.dokumen, ebt.url, s.target.dibangun_pada)]) },
  ].filter(Boolean);
}

function surya(s) {
  const T = wajib(s, "rantai", "teknologi").find((x) => x.id === "surya");
  if (!T) throw new Error("cerita: rantai.surya");
  const sm = (...id) => s.rantai.sumber.filter((x) => id.includes(x.id)).map((x) => src(x.judul, null, x.tanggal));
  const modul = T.komponen.find((k) => k.id === "modul")?.pemasok ?? [], tot = jumlah(modul, (p) => p.mwp), berMwp = modul.filter((p) => p.mwp);
  const per = (f) => [...new Set(berMwp.map(f))].map((k) => ({ k, v: jumlah(berMwp.filter((p) => f(p) === k), (p) => p.mwp) })).sort((a, b) => b.v - a.v);
  const kota = per((p) => p.kota), pasar = per((p) => p.pasar), ekspor = pasar.find((x) => x.k === "ekspor")?.v ?? 0;
  const komp = T.komponen.map((k) => ({ l: { k: "komp." + k.id }, v: k.pemasok.length })), nol = T.komponen.filter((k) => !k.pemasok.length);
  const butuh = T.kebutuhan?.per_tahun ?? [];
  return [
    tot && { id: "pabrik", est: true, p: { gwp: [bulat(tot / 1000), 1], n: [modul.length, 0], kota: kota[0].k, persen: [bulat((kota[0].v / tot) * 100), 0] }, grafik: { jenis: "batang", d: 0, baris: kota.slice(0, 8).map((x) => ({ l: x.k, v: x.v })) }, sumber: sm("djebtke") },
    tot && { id: "pasar", est: true, p: { persen: [bulat((ekspor / tot) * 100), 0], gwp: [bulat(ekspor / 1000), 1] }, grafik: { jenis: "batang", d: 0, baris: pasar.map((x) => ({ l: { k: "pasar." + x.k }, v: x.v })) }, sumber: sm("djebtke") },
    { id: "komponen", p: { n: [nol.length, 0], m: [T.komponen.length, 0] }, grafik: { jenis: "batang", d: 0, baris: komp }, sumber: sm("djebtke", "tkdn", "rantai") },
    butuh.length && { id: "butuh", est: true, p: { mw: [jumlah(butuh, (x) => x.mw), 0], a: butuh[0].tahun, z: butuh.at(-1).tahun }, grafik: { jenis: "kolom", d: 0, baris: butuh.map((x) => ({ l: String(x.tahun), v: x.mw })) }, sumber: sm("ruptl") },
  ].filter(Boolean);
}

function emisi(s) {
  const B = wajib(s, "ember", "baris"), H = wajib(s, "harga", "deret");
  const urut = B.filter((b) => b.emisi_mtco2e != null).toSorted((a, b) => a.tahun - b.tahun);
  const total = urut.filter((b) => b.sumber_listrik === "Total generation"), a = total[0], z = total.at(-1);
  const rinci = urut.filter((b) => !b.agregat && b.tahun === z?.tahun && b.emisi_mtco2e > 0).sort((x, y) => y.emisi_mtco2e - x.emisi_mtco2e);
  const batu = rinci.find((b) => b.sumber_listrik === "Coal");
  const smE = s.ember.sumber.map((x) => src(`${x.judul} (${x.penerbit})`, x.url, s.ember.meta.diperbarui));
  // hanya sejak 2010: sebelum itu tolok harganya lain (bukan pasar Eropa pvXchange)
  const modul = (H.find((x) => x.id === "modul")?.titik ?? []).filter((t) => t.x >= 2010 && t.y != null);
  const smM = unik(modul.map((t) => { const x = s.harga.sumber.find((y) => y.id === t.sumber_id); return x && src(`${x.judul} (${x.penerbit})`, x.url, t.tanggal); }));
  const nama = (k) => ({ k: "bbm." + k.toLowerCase().replaceAll(" ", "_") });
  return [
    total.length > 1 && { id: "total", p: { a: [a.emisi_mtco2e, 1], ta: a.tahun, z: [z.emisi_mtco2e, 1], tz: z.tahun }, grafik: { jenis: "kolom", d: 0, baris: total.map((b) => ({ l: String(b.tahun), v: b.emisi_mtco2e })) }, sumber: smE },
    batu && { id: "batubara", est: true, p: { persen: [bulat((batu.emisi_mtco2e / z.emisi_mtco2e) * 100), 0], tz: z.tahun }, grafik: { jenis: "batang", d: 1, baris: rinci.map((b) => ({ l: nama(b.sumber_listrik), v: b.emisi_mtco2e })) }, sumber: smE },
    modul.length > 1 && { id: "modul", p: { a: [modul[0].y, 2], ta: modul[0].x, z: [modul.at(-1).y, 2], tz: modul.at(-1).x }, grafik: { jenis: "kolom", d: 2, baris: modul.map((t) => ({ l: String(t.x), v: t.y })) }, sumber: smM },
  ].filter(Boolean);
}

export const CERITA = [
  { slug: "seabad", ikon: "linimasa", rumah: "/sejarah", buat: seabad },
  { slug: "target", ikon: "sasaran", rumah: "/target", buat: target },
  { slug: "potensi", ikon: "panas-bumi", rumah: "/wilayah", buat: potensi },
  { slug: "jetp", ikon: "kartu", rumah: "/transisi-pltu?tab=dana", buat: jetp },
  { slug: "surya", ikon: "panel-surya", rumah: "/rantai-global?tab=tkdn", buat: surya },
  { slug: "emisi", ikon: "karbon", rumah: "/transisi-pltu", buat: emisi },
];
/** Nama sumber -> berkas di public/data. */
export const SUMBER = { sejarah: "sejarah.json", target: "target_realisasi.json", wilayah: "wilayah.json", jetp: "jetp_cipp.json", rantai: "rantai_pasok.json", tren: "kapasitas_tren.json", ember: "ember_bulanan.json", harga: "harga_komponen.json" };

export const hitungCerita = (s, dibekukan) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dibekukan ?? "")) throw new Error("cerita: dibekukan");
  return { lapis: "publik", dibangun_pada: dibekukan, cerita: CERITA.map(({ buat, ...c }) => ({ ...c, panel: buat(s) })) };
};

/* ---------- tautan ke panel ---------- */
/** "#slug" atau "#slug/idPanel" -> { c, panel } (panel null bila tak disebut atau tak dikenal); slug tak dikenal -> null. */
export function uraiHash(hash, cerita) {
  let h = String(hash ?? "").replace(/^#/, "");
  try { h = decodeURIComponent(h); } catch { return null; }
  const [slug, id] = h.split("/"), c = (cerita ?? []).find((x) => x.slug === slug);
  return c ? { c, panel: c.panel.some((p) => p.id === id) ? id : null } : null;
}

/* ---------- hitungan grafik /isu, /dpr-energi, /program, /siaran-pers (paket isu-cerita; murni) ---------- */
/** Cacah per tahun dari tanggal "YYYY[-MM[-DD]]"; tahun di antaranya yang kosong bernilai 0. */
export function perTahun(daftar, ambil = (x) => x.tanggal) {
  const th = (daftar ?? []).map((x) => Number(/^\d{4}/.exec(ambil(x) ?? "")?.[0])).filter(Boolean);
  if (!th.length) return [];
  const a = Math.min(...th);
  return Array.from({ length: Math.max(...th) - a + 1 }, (_, i) => ({ tahun: a + i, n: th.filter((y) => y === a + i).length }));
}
export const BUKTI = ["resmi", "kajian", "media", "lain"];
/** Isu per tema, dipecah menurut kekuatan bukti; jumlah segmen = total tema. */
export function temaBukti(isu) {
  const m = new Map();
  for (const i of isu ?? []) {
    const r = m.get(i.tema) ?? { tema: i.tema, total: 0, resmi: 0, kajian: 0, media: 0, lain: 0 };
    r.total++; r[BUKTI.includes(i.bukti) ? i.bukti : "lain"]++;
    m.set(i.tema, r);
  }
  return [...m.values()].sort((a, b) => b.total - a.total);
}
/** Kursi per kode provinsi dapil. */
export function kursiProv(anggota) {
  const m = new Map();
  for (const a of anggota ?? []) if (a.kode_provinsi) m.set(String(a.kode_provinsi), (m.get(String(a.kode_provinsi)) ?? 0) + 1);
  return m;
}
/** Isi daftar /siaran-pers: butir segmen aktif; saat tahun dipilih, liputan media (tanpa segmen sendiri) ikut tampil. */
export const poolSiaran = (baris, jenis, tahun) => (baris ?? []).filter((r) => r.jenis === jenis || (tahun && r.jenis === "liputan_media"));
/** Anggota DPR menurut fraksi ("semua") dan provinsi dapil ("" = semua). */
export const saringAnggota = (anggota, fraksi, prov) => (anggota ?? []).filter((a) => (fraksi === "semua" || a.fraksi === fraksi) && (!prov || String(a.kode_provinsi) === prov));
/** Porsi status proyek per program nasional (program.json). Tanpa proyek: total 0, bagian kosong. */
export function statusProgram(baris) {
  return (baris ?? []).map((p) => {
    const e = Object.entries(p.per_status ?? {}).filter(([, n]) => n > 0).sort((a, b) => (a[0] === "tidak-diketahui") - (b[0] === "tidak-diketahui") || b[1] - a[1]);
    const total = e.reduce((t, [, n]) => t + n, 0);
    return { id: p.id, nama: p.nama, total, bagian: e.map(([status, n]) => ({ status, n, persen: (n / total) * 100 })) };
  });
}
