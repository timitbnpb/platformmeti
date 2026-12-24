/* Rapor triwulanan dan deret angka kunci: rumus murni (tanpa DOM, tanpa jam), dipakai scripts/pipa/rapor_bulanan.mjs,
   /insight#ringkasan (ringkasan.js), dan tests/rapor_triwulan.test.mjs. Teks layar ada di /data/teks_rapor.json; di sini hanya kode. */

export const AMBANG = { ukuran_persen: 2, hitungan: 1 };
export const BIDANG = ["bauran", "kapasitas", "pengadaan", "regulasi", "pendanaan", "emisi"];
const MAKS_PERISTIWA = 30;
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, "");
const bulat = (n, d = 1) => Math.round(n * 10 ** d) / 10 ** d;
const tglSah = (s) => /^\d{4}-\d{2}(-\d{2})?/.test(String(s || ""));
const amanUrl = (u) => (/^https?:\/\//.test(u || "") && !/antaranews/i.test(u) ? u : null);
const rapi = (s) => String(s ?? "").replace(/[\u2013\u2014]/g, "-").replace(/\s*\u00b7\s*/g, ", ").replace(/\s+/g, " ").trim();
/* judul yang seluruhnya kapital di sumber ditulis huruf kalimat */
const judulRapi = (s) => { const t = rapi(s); return /[A-Z]{4}/.test(t) && t === t.toUpperCase() ? t[0] + t.slice(1).toLowerCase() : t; };

export function rentang(periode) {
  const m = /^(\d{4})-T([1-4])$/.exec(periode || "");
  if (!m) throw new Error("periode_tidak_sah:" + periode);
  const [y, q] = [Number(m[1]), Number(m[2])], dua = (n) => String(n).padStart(2, "0");
  return { tahun: y, q, mulai: `${y}-${dua(q * 3 - 2)}-01`, akhir: `${y}-${dua(q * 3)}-${q === 1 || q === 4 ? 31 : 30}` };
}
export const triwulanSebelum = (p) => { const r = rentang(p); return r.q === 1 ? `${r.tahun - 1}-T4` : `${r.tahun}-T${r.q - 1}`; };
export function triwulanAda(dibekukan) {
  const y = dibekukan.slice(0, 4), q = Math.ceil(Number(dibekukan.slice(5, 7)) / 3);
  return Array.from({ length: q }, (_, i) => `${y}-T${q - i}`);
}

/* ---------- deret satu sumber ---------- */
const sumberDari = (daftar, id) => { const s = (daftar || []).find((x) => x.id === id) || {}; return { judul: rapi(s.judul), url: amanUrl(s.url) }; };
function satuSumber(baris, ambilT, ambilV, daftar, tanggal) {
  const ada = (baris || []).filter((b) => Number.isFinite(ambilV(b)) && Number.isFinite(ambilT(b))).sort((a, z) => ambilT(a) - ambilT(z));
  if (!ada.length) return null;
  const id = ada.at(-1).sumber_id;
  return { seri: ada.filter((b) => b.sumber_id === id).map((b) => ({ t: ambilT(b), v: ambilV(b) })), sumber: { ...sumberDari(daftar, id), tanggal } };
}
const DERET = {
  kapasitas: (D) => satuSumber(D.target?.kapasitas_ebt, (b) => b.tahun, (b) => b.total_ebt_mw, D.target?.sumber, D.target?.meta?.diperbarui),
  bauran: (D) => satuSumber(D.target?.realisasi?.pembangkitan_ebt_persen, (b) => b.tahun, (b) => b.nilai, D.target?.sumber, D.target?.meta?.diperbarui),
  modul: (D) => satuSumber(D.harga?.deret?.find((d) => d.id === "modul")?.titik, (b) => b.x, (b) => b.y, D.harga?.sumber, D.harga?.dibangun_pada),
  emisi: (D) => satuSumber(D.ember?.baris?.filter((b) => b.agregat && b.sumber_listrik === "Total generation"), (b) => b.tahun, (b) => b.emisi_mtco2e, D.ember?.sumber, D.ember?.meta?.diperbarui),
};
export const deret = (kode, D) => (Object.hasOwn(DERET, kode) ? DERET[kode](D) : null);

/** Dua titik terakhir bila tahunnya berurutan; selain itu null (tidak sebanding). */
export function selisih(seri) {
  const [a, b] = [seri?.at(-2), seri?.at(-1)];
  if (!a || !b || b.t - a.t !== 1 || !a.v) return null;
  return { sebelum: a, sekarang: b, persen: bulat(((b.v - a.v) / Math.abs(a.v)) * 100) };
}

/** Deret untuk satu angka ringkasan: hanya bila titik terakhirnya sama dengan angka yang tampil. */
export function deretAngka(a, D, desimal = 0) {
  const d = deret(a?.kode, D);
  if (!d) return null;
  const seri = d.seri.filter((p) => p.t <= a.tahun), akhir = seri.at(-1);
  if (seri.length < 2 || akhir.t !== a.tahun || bulat(akhir.v, desimal) !== bulat(a.nilai, desimal)) return null;
  return { seri, selisih: selisih(seri) };
}

/* ---------- arah ---------- */
export function arahUkuran(persen) {
  if (!Number.isFinite(persen)) return null;
  return Math.abs(persen) <= AMBANG.ukuran_persen ? "tetap" : persen > 0 ? "naik" : "turun";
}
export function arahHitungan(sekarang, sebelum) {
  if (!Number.isFinite(sekarang) || !Number.isFinite(sebelum)) return null;
  const d = sekarang - sebelum;
  return Math.abs(d) <= AMBANG.hitungan ? "tetap" : d > 0 ? "naik" : "turun";
}

/* ---------- peristiwa ---------- */
/* Kelompok siaran pers ESDM menurut judul; urutan = prioritas, satu siaran hanya masuk satu bidang. */
const KELOMPOK = [["emisi", /^(?!.*\b(storage|stok|cadangan) minyak\b).*(biodiesel|bioetanol|biofuel|\bemisi|karbon|\bB[345]0\b)/i], ["kapasitas", /\bPLT[A-Z]{0,3}\b|pembangkit|waduk/i], ["bauran", /bauran|\bRUKN\b|\bRUPTL\b|\bNZE\b|\bEBT\b|transisi|energi bersih/i]];
export const kelompokSiaran = (judul) => KELOMPOK.find(([, re]) => re.test(judul || ""))?.[0] || null;

const butir = (tanggal, judul, url, sumber) => ({ tanggal: String(tanggal).slice(0, 10), judul: judulRapi(judul), url: amanUrl(url), sumber: rapi(sumber) });
function semuaPeristiwa(D) {
  const siaran = (k) => (D.peristiwa?.baris || []).filter((b) => kelompokSiaran(b.judul) === k).map((b) => butir(b.tanggal, b.judul, b.sumber_url, "Kementerian ESDM"));
  const sekali = new Set();
  const proyek = (D.proyek?.baris || []).filter((b) => amanUrl(b.sumber_url)).filter((b) => { const k = `${b.proyek_id}|${b.peristiwa}|${b.tanggal}`; return !sekali.has(k) && sekali.add(k); }).map((b) => butir(b.tanggal, b.judul, b.sumber_url, b.media));
  const sumberLelang = new Map((D.lelang?.sumber || []).map((s) => [s.id, s]));
  const lelang = (D.lelang?.putaran || []).flatMap((p) => (p.riwayat || []).map((r) => { const s = sumberLelang.get(r.sumber_id) || {}; return butir(r.tanggal, `${p.nama}: ${r.catatan || r.tahap}`, s.url, s.penerbit || s.judul); }));
  const tender = (D.tender?.baris || []).map((t) => butir(t.tanggal, t.judul, t.sumber_url, t.instansi));
  return {
    bauran: siaran("bauran"),
    kapasitas: [...siaran("kapasitas"), ...proyek],
    pengadaan: [...lelang, ...tender],
    regulasi: (D.regulasi?.baris || []).map((r) => butir(r.tanggal_ditetapkan, r.judul, r.url_sumber, r.instansi_penerbit)),
    pendanaan: (D.dana?.baris || []).map((x) => butir(x.tanggal_mulai, `${x.pemberi}: ${x.nama}`, x.sumber_url, "IATI")),
    emisi: siaran("emisi"),
  };
}
/* tanggal sesudah tanggal beku = rencana, bukan peristiwa */
const dalam = (daftar, r, beku) => daftar.filter((x) => tglSah(x.tanggal) && x.tanggal >= r.mulai.slice(0, x.tanggal.length) && x.tanggal <= r.akhir && x.tanggal <= beku.slice(0, x.tanggal.length)).sort((a, z) => z.tanggal.localeCompare(a.tanggal) || a.judul.localeCompare(z.judul));

/* ---------- enam bidang ---------- */
const UKURAN = { bauran: ["persen", 1], kapasitas: ["mw", 0], emisi: ["mt_co2e", 1] };
const HITUNGAN = { pengadaan: ["tahap", ["lelang", "tender"]], regulasi: ["aturan", ["regulasi"]] };

export function triwulan(periode, D, dibekukan) {
  const r = rentang(periode), lalu = triwulanSebelum(periode), rl = rentang(lalu), acara = semuaPeristiwa(D);
  const bidang = BIDANG.map((kode) => {
    const semua = acara[kode], kini = dalam(semua, r, dibekukan);
    const b = { kode, angka: null, arah: null, alasan: null, banding: null, seri: null, jumlah_peristiwa: kini.length, peristiwa: kini.slice(0, MAKS_PERISTIWA) };
    if (UKURAN[kode]) {
      const d = deret(kode, D), seri = d?.seri.filter((p) => p.t < r.tahun) || [], [satuan, desimal] = UKURAN[kode];
      if (!seri.length) { b.alasan = "tanpa_data"; return b; }
      b.angka = { nilai: bulat(seri.at(-1).v, desimal), satuan, label: String(seri.at(-1).t), sumber: d.sumber };
      b.seri = seri.slice(-10).map((p) => ({ t: p.t, v: bulat(p.v, 2) }));
      const s = selisih(seri);
      if (s) { b.arah = arahUkuran(s.persen); b.banding = { sebelum: bulat(s.sebelum.v, desimal), label_sebelum: String(s.sebelum.t), sekarang: b.angka.nilai, label_sekarang: b.angka.label, persen: s.persen }; }
      else b.alasan = "tak_sebanding";
    } else if (HITUNGAN[kode]) {
      const [satuan, berkas] = HITUNGAN[kode], dibangun = berkas.map((k) => D[k]?.dibangun_pada).filter(Boolean).sort()[0] || "";
      const awal = semua.map((x) => x.tanggal).filter(tglSah).sort()[0] || "";
      const n = kini.length, nl = dalam(semua, rl, dibekukan).length;
      /* triwulan yang belum selesai: hitungannya belum final, jadi tidak ada angka (layar "-"), bukan nol */
      if (r.akhir > dibangun) { b.alasan = "triwulan_berjalan"; return b; }
      b.angka = { nilai: n, satuan, label: periode, sumber: { judul: null, url: kode === "regulasi" ? "/regulasi" : "/proyek#tender", tanggal: dibangun } };
      if (!awal || awal > rl.mulai) b.alasan = "tak_sebanding";
      else { b.arah = arahHitungan(n, nl); b.banding = { sebelum: nl, label_sebelum: lalu, sekarang: n, label_sekarang: periode }; }
    } else {
      /* pendanaan: realisasi JETP yang dilaporkan; arah hanya bila ada dua tahun berurutan */
      const t = (D.capaian?.target || []).find((x) => x.id === "jetp-dana");
      const titik = (t?.seri || []).filter((p) => String(p.tgl || "").slice(0, 7) <= r.akhir.slice(0, 7)), p = titik.at(-1);
      if (p) b.angka = { nilai: p.v, satuan: "usd_miliar", label: String(p.tgl).slice(0, 7), sumber: { judul: rapi(t.sumberRealisasi?.judul), url: amanUrl(p.url), tanggal: t.sumberRealisasi?.tgl } };
      const s = selisih(titik.map((x) => ({ t: Math.floor(x.t), v: x.v })));
      if (s) { b.arah = arahUkuran(s.persen); b.banding = { sebelum: s.sebelum.v, label_sebelum: String(s.sebelum.t), sekarang: s.sekarang.v, label_sekarang: String(s.sekarang.t), persen: s.persen }; }
      else b.alasan = p ? "tak_sebanding" : "tanpa_data";
    }
    return b;
  });
  return { jenis: "triwulanan", periode, mulai: r.mulai, akhir: r.akhir, dibekukan, berjalan: r.akhir > dibekukan, sebelumnya: lalu, ambang: AMBANG, bidang };
}

/** Matriks bidang x triwulan dari berkas rapor/<periode>.json. Triwulan berjalan tanpa peristiwa = null (layar "-"), bukan nol. */
export function matriksTriwulan(daftar) {
  const r = daftar.filter((x) => x?.bidang).sort((a, b) => a.periode.localeCompare(b.periode));
  const jumlah = (x, b) => (!b || (x.berjalan && !b.jumlah_peristiwa) ? null : b.jumlah_peristiwa);
  const sel = (x, kode) => { const b = x.bidang.find((y) => y.kode === kode); return { periode: x.periode, berjalan: !!x.berjalan, arah: b?.arah ?? null, angka: b?.angka ?? null, jumlah: jumlah(x, b) }; };
  return {
    periode: r.map((x) => ({ periode: x.periode, berjalan: !!x.berjalan, jumlah: x.bidang.reduce((s, b) => s + b.jumlah_peristiwa, 0) || (x.berjalan ? null : 0) })),
    baris: BIDANG.map((kode) => ({ kode, sel: r.map((x) => sel(x, kode)) })),
  };
}

/** Deret mini satu garis (teks SVG); kosong bila kurang dari dua titik. */
export function deretSvgHtml(seri, label, kelas = "jm-deret") {
  if (!seri || seri.length < 2) return "";
  const v = seri.map((p) => p.v), min = Math.min(...v), r = Math.max(...v) - min || 1;
  const titik = v.map((y, i) => [bulat((i / (v.length - 1)) * 116 + 2), bulat(30 - ((y - min) / r) * 26)]);
  const [x, y] = titik.at(-1);
  return `<svg class="${esc(kelas)}" viewBox="0 0 120 34" preserveAspectRatio="none" role="img" aria-label="${esc(label)}"><polyline points="${esc(titik.join(" "))}"/><circle cx="${esc(x)}" cy="${esc(y)}" r="2.5"/></svg>`;
}
