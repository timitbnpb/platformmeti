/* Alat bersama /jalan-uruguay: pemuat data yang tahan berkas belum terbit, hitungan model yang dipakai tiga tab,
   meteran dua ukuran (listrik lawan seluruh energi), kartu klaim dua pihak, dan grafik area buatan sendiri.
   Rumus tidak disalin: semuanya dari /inti/jalan_terbarukan.js. Hasil hitungan selalu berlabel hipotesis oleh pemanggil. */
import { t, angka } from "/i18n.js";
import { esc, ikon, debounce } from "/inti/umum.js";
import { teksHtml, garisHtml, svgHtml, pxHtml, atap, bagi, ringkasAngka } from "/inti/analisis_grafik.js";
import { jalan, hemat, gantiEnergi } from "/inti/jalan_terbarukan.js";
import { L, ada, nf, tabelHtml, rujukHtml } from "/kajian_program_alat.js";

const simpan = new Map();
/** Berkas /data/uruguay/<nama>.json; null bila belum terbit (halaman menulis "belum tersedia", bukan galat). */
export const muatUru = (nama) => {
  if (!simpan.has(nama)) simpan.set(nama, fetch(`/data/uruguay/${nama}.json`, { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : null)).catch(() => null));
  return simpan.get(nama);
};
export const belumHtml = (kunci = "jru.belum_data") => `<p class="jm-bantu jru-belum">${ikon("info", 16)}<span>${esc(t(kunci))}</span></p>`;
export const pct = (v, d = 1) => (ada(v) ? `${angka(v * 100, { desimal: d })}%` : t("kjp.belum"));
export const nilaiNya = (x) => (x && typeof x === "object" ? x.nilai : x);
export const celahHtml = (D) => ((D?.celah || []).length ? `<details class="an-cara"><summary>${ikon("peringatan", 16)}${esc(t("jru.celah", { n: angka(D.celah.length) }))}</summary><ul class="kjp-daftar">${D.celah.map((c) => `<li>${esc(L(c))}</li>`).join("")}</ul></details>` : "");

/* ---------- model: satu keadaan untuk tab Hitung, Dampak, dan Dana ---------- */
/** Nomor warna seri mesin grafik bersama, supaya surya selalu kuning jingga dan tidak kembar dengan sumber lain. */
export const WARNA = { hidro: 0, bioenergi: 1, bayu: 2, panas_bumi: 3, baterai: 4, surya: 5, jaringan: 6 };
export const BAWAAN = { akhir: 2040, porsi: 0.98, tumbuh: null, surya: null, baterai: null };
export const O = { ...BAWAAN };
export const modelSiap = (M) => !!(M?.sistem?.length && M.teknologi?.length && M.sistem.every((s) => ada(s.listrik_twh)) && M.teknologi.every((x) => ada(x.capex?.nilai)) && M.profil_beban?.length === 24 && M.profil_surya?.length === 24);
let kunciLalu = "", hasilLalu = null;
/** Jalan menurut kendali sekarang; hasil disimpan sampai kendali berubah. */
export function hitungJalan(M) {
  const k = JSON.stringify(O);
  if (k !== kunciLalu) {
    const biaya = {};
    if (O.surya != null) biaya.surya = O.surya;
    if (O.baterai != null) biaya.baterai = O.baterai;
    hasilLalu = jalan(M, { akhir: O.akhir, porsi: O.porsi, ...(O.tumbuh == null ? {} : { tumbuh: O.tumbuh }), biaya });
    kunciLalu = k;
  }
  return hasilLalu;
}
/** Penghematan dan porsi energi akhir dari berkas dampak; null bila masukan belum ada. */
export function hitungDampak(M, D, j) {
  const p = (id) => D?.penghematan?.find((x) => x.id === id)?.per_satuan?.nilai;
  const bb = p("bahan-bakar-pembangkit"), fe = p("emisi");
  const S = D?.energi_akhir?.sektor || [], porsi = j.baris.at(-1).porsi;
  const ganti = (k) => { const a = S.map((s) => ({ id: s.id, energi: s.energi, listrik: s.listrik, bisa_listrik: s.bisa_listrik?.[k] ?? nilaiNya(s.bisa_listrik), hemat: s.hemat?.[k] ?? nilaiNya(s.hemat) })); return a.length && a.every((s) => ada(s.energi) && ada(s.listrik) && ada(s.bisa_listrik) && ada(s.hemat)) ? gantiEnergi(a, porsi) : null; };
  return {
    hemat: ada(bb) ? hemat(j, M, { bahan_bakar_usd_mwh: bb, ...(ada(fe) ? { faktor_fosil: fe } : {}) }) : null,
    energi: ganti("nilai"), energi_min: ganti("min"), energi_maks: ganti("maks"), // rentang: semua asumsi peralihan di batas bawah, lalu di batas atas
    bahan_bakar_usd_mwh: bb,
  };
}

/* ---------- meteran: batang 0 sampai 100 persen dengan angka di depan ---------- */
/** baris: [{ label, v (0..1 atau null), ket, kelas }] */
export const ukurHtml = (baris) => `<dl class="jru-ukur">${baris.map((b) => `<div class="${esc(b.kelas || "")}"><dt>${esc(b.label)}</dt><dd><b>${esc(pct(b.v, b.d ?? 0))}</b>${ada(b.v) ? `<svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true"><rect class="jru-ukur-l" width="100" height="8" rx="4"/><rect class="jru-ukur-i" width="${pxHtml(Math.max(0, Math.min(1, b.v)) * 100)}" height="8" rx="4"/></svg>` : ""}${b.ket ? `<small>${esc(b.ket)}</small>` : ""}</dd></div>`).join("")}</dl>`;

/* ---------- klaim dua pihak: angka yang masih diperdebatkan tidak pernah ditulis sebagai fakta ---------- */
const sisiHtml = (a, kunci, sumber) => `<div class="jru-klaim-sisi"><span class="jm-pil jm-pil-${kunci === "jru.klaim.a" ? "info" : "warn"}">${esc(t(kunci))}</span><p class="jru-klaim-angka"><b>${esc(nf(a.nilai))}</b> <span>${esc(L(a.satuan))}</span></p><p>${esc(L(a.label))}${a.tahun ? `, ${esc(a.tahun)}` : ""} ${rujukHtml(a.sumber, sumber)}</p></div>`;
/** Sepasang angka dari daftar yang sama, dicari menurut id butirnya; kosong bila salah satunya tidak ada di data. */
export function klaimHtml(daftar, idA, idB, sumber, judul) {
  const a = daftar?.find((x) => x.id === idA), b = daftar?.find((x) => x.id === idB);
  return a && b ? `<div class="jru-klaim" role="group" aria-label="${esc(judul)}"><h3>${ikon("banding", 18)}<span>${esc(judul)}</span></h3><div class="jru-klaim-dua">${sisiHtml(a, "jru.klaim.a", sumber)}${sisiHtml(b, "jru.klaim.b", sumber)}</div><p class="jm-bantu">${esc(t("jru.klaim.ket"))}</p></div>` : "";
}

/* ---------- grafik area bertumpuk (bauran per tahun, kurva 24 jam) ---------- */
const jalurHtml = (d, kelas) => `<path class="${esc(kelas)}" d="${esc(d)}"/>`;
const kolomTipHtml = (x, y, w, h, tip) => `<rect class="jru-tip" x="${pxHtml(x)}" y="${pxHtml(y)}" width="${pxHtml(w)}" height="${pxHtml(h)}"><title>${esc(tip)}</title></rect>`;
/** h = { baris: [{ label, <k>: nilai }], seri: [{ k, nama, w }], garis?: { k, nama }, pita?: { k, nama, naik, turun }, maks? }; o = { lebar, judul, satuan, d } */
export function areaHtml(h, o) {
  const W = o.lebar, rows = h.baris, n = rows.length, atas = 12, T = W < 520 ? 200 : 280, P = h.pita ? 64 : 0;
  const tumpuk = (r) => h.seri.reduce((s, x) => s + (r[x.k] || 0), 0);
  const maks = h.maks ?? atap(Math.max(...rows.map((r) => Math.max(tumpuk(r), h.garis ? r[h.garis.k] || 0 : 0))));
  const kiri = Math.max(34, ringkasAngka(maks).length * 6.6 + 12), x = (i) => kiri + (i * (W - kiri - 8)) / Math.max(1, n - 1), y = (v) => atas + T - (v / maks) * T;
  let s = "";
  for (let i = 0, m = bagi(maks); i <= m; i++) s += garisHtml(kiri, y((maks * i) / m), W, y((maks * i) / m), "jm-gf-grid") + teksHtml(kiri - 6, y((maks * i) / m) + 4, ringkasAngka((maks * i) / m), "jm-gf-t2", "end");
  const dasar = rows.map(() => 0);
  for (const sr of h.seri) {
    const puncak = rows.map((r, i) => dasar[i] + (r[sr.k] || 0));
    s += jalurHtml(`M${puncak.map((v, i) => `${pxHtml(x(i))} ${pxHtml(y(v))}`).join("L")}L${dasar.map((v, i) => `${pxHtml(x(i))} ${pxHtml(y(v))}`).reverse().join("L")}Z`, `jru-area jru-w-${sr.w}`);
    puncak.forEach((v, i) => { dasar[i] = v; });
  }
  if (h.garis) s += jalurHtml(`M${rows.map((r, i) => `${pxHtml(x(i))} ${pxHtml(y(r[h.garis.k] || 0))}`).join("L")}`, "jru-garis");
  const lompat = Math.max(1, Math.ceil((Math.max(...rows.map((r) => String(r.label).length)) * 6.6 + 14) / ((W - kiri) / n)));
  rows.forEach((r, i) => { if ((n - 1 - i) % lompat === 0) s += teksHtml(Math.min(W - 18, Math.max(kiri + 10, x(i))), atas + T + 18, String(r.label), "jm-gf-t2", "middle"); });
  let H = atas + T + 26;
  if (h.pita) { // pita di bawah grafik: batang ke atas saat baterai diisi, ke bawah saat dipakai
    const mp = Math.max(...rows.map((r) => Math.abs(r[h.pita.k] || 0))) || 1, tengah = H + 24 + P / 2, lb = Math.max(2, (W - kiri) / n - 3);
    s += teksHtml(kiri, H + 16, h.pita.nama, "jm-gf-tb") + garisHtml(kiri, tengah, W, tengah, "an-nol");
    rows.forEach((r, i) => { const v = r[h.pita.k] || 0, t2 = (Math.abs(v) / mp) * (P / 2 - 6); if (t2 > 0.4) s += `<rect class="${v > 0 ? "jru-w-baterai" : "jru-w-pakai"}" x="${pxHtml(Math.min(W - lb, Math.max(kiri, x(i) - lb / 2)))}" y="${pxHtml(v > 0 ? tengah - t2 : tengah)}" width="${pxHtml(lb)}" height="${pxHtml(t2)}" rx="2"/>`; });
    H += P + 30;
  }
  const lw = (W - kiri) / n;
  rows.forEach((r, i) => {
    const bagian = [...h.seri.map((sr) => `${sr.nama} ${nf(r[sr.k] ?? 0, o.d)}`), h.garis ? `${h.garis.nama} ${nf(r[h.garis.k] ?? 0, o.d)}` : "", h.pita && r[h.pita.k] ? `${r[h.pita.k] > 0 ? h.pita.naik : h.pita.turun} ${nf(Math.abs(r[h.pita.k]), o.d)}` : ""].filter(Boolean);
    s += kolomTipHtml(Math.min(W - lw, Math.max(kiri, x(i) - lw / 2)), atas, lw, H - atas, `${r.label}: ${bagian.join(", ")} ${o.satuan}`);
  });
  const legenda = [...h.seri.map((sr) => [`jru-w-${sr.w}`, sr.nama]), ...(h.garis ? [["jru-w-garis", h.garis.nama]] : []), ...(h.pita ? [["jru-w-baterai", h.pita.naik], ["jru-w-pakai", h.pita.turun]] : [])];
  return svgHtml(W, H, () => s, o.judul) + `<ul class="an-legenda">${legenda.map(([k, nama]) => `<li><svg width="12" height="12" aria-hidden="true"><rect class="${esc(k)}" width="12" height="12" rx="3"/></svg>${esc(nama)}</li>`).join("")}</ul>`;
}
/** Pasang grafik area ke el beserta tabel datanya; digambar ulang saat lebar wadah berubah. */
export function lukisArea(el, h, o) {
  if (!el) return;
  const kol = [...h.seri, ...(h.garis ? [h.garis] : []), ...(h.pita ? [h.pita] : []), ...(h.lain || [])];
  el.innerHTML = `<div class="an-grafik"></div><p class="jm-bantu kjp-satuan">${esc(t("kjp.satuan", { satuan: o.satuan }))}</p><details class="an-cara kjp-data"><summary>${ikon("tabel", 16)}${esc(t("kjp.tabel_data"))}</summary>${tabelHtml([o.sumbu, ...kol.map((k) => k.nama)], h.baris.map((r) => [String(r.label), ...kol.map((k) => (ada(r[k.k]) ? +(+r[k.k]).toFixed(2) : t("kjp.belum")))]), o.judul)}</details>`;
  const wadah = el.firstElementChild;
  let lebar = 0;
  const gambar = () => { lebar = wadah.clientWidth || 600; wadah.innerHTML = areaHtml(h, { ...o, lebar }); };
  gambar();
  new ResizeObserver(debounce(() => { if (wadah.isConnected && wadah.clientWidth && Math.abs(wadah.clientWidth - lebar) > 8) gambar(); }, 150)).observe(wadah);
}
