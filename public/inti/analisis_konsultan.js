/* Bentuk grafik gaya kajian strategi (KEPUTUSAN-METI E-35): marimekko, jembatan, kurva biaya, gelembung berkuadran, rentang, Harvey, tornado,
   aliran, panel kecil, penyusutan (konsentrasi), kipas skenario, peringkat, linimasa titik, wafel. Dimuat hanya saat dipakai (analisis_grafik.js).
   Aturan rupa: satu aksen, sisanya diredupkan; angka ditulis di datanya, bukan di sumbu; legenda hanya bila nama tidak muat.
   Janji data tiap bentuk ada di docs/perencanaan/RUANG-ANALISIS.md. Tanpa gaya inline (CSP); semua teks dari data di-esc. */
import { angka, t } from "/i18n.js";
import { esc } from "/inti/umum.js";
import { L, nf, pxHtml, W1, huruf, teksHtml, labelHtml, lipat, warnaSeri, kotakHtml, titikHtml, garisHtml, svgHtml, legendaHtml, atap, bagi, ringkasAngka } from "/inti/analisis_grafik.js";

const jumlah = (a) => a.reduce((x, y) => x + (y || 0), 0);
const lebarTeks = (s) => String(s).length * W1;
const pct = (v) => `${angka(v, { desimal: v > 0 && v < 10 && Math.abs(v - Math.round(v)) > 0.04 ? 1 : 0 })}%`;
const jalurHtml = (d, kelas, tip) => `<path class="${esc(kelas)}" d="${esc(d)}">${tip ? `<title>${esc(tip)}</title>` : ""}</path>`;
const kiriTengah = (x, w, lebar) => Math.max(w / 2, Math.min(x, lebar - w / 2));

/* ---------- marimekko: lebar = besar kelompok, tinggi = komposisinya ---------- */
export function mekko(h, o) {
  const rows = h.baris.map((r) => ({ ...r, n: L(r.label), tot: jumlah(h.seri.map((s) => r[s.k])) })).filter((r) => r.tot > 0).toSorted((a, b) => b.tot - a.tot);
  const semua = jumlah(rows.map((r) => r.tot)), W = o.lebar, tip = (r, s) => `${r.n}: ${L(s.nama)} ${nf(r[s.k], o.d)} ${o.satuan} (${pct((r[s.k] / r.tot) * 100)})`;
  const wrn = warnaSeri(h.seri); let s = "";
  if (W < 480) { /* ponsel: diputar, tebal baris = besar kelompok */
    let y = 0;
    for (const r of rows) {
      const tb = Math.max(12, (r.tot / semua) * 220); let x = 0;
      s += teksHtml(0, y + 13, huruf(r.n, W - 90), "jm-gf-t1") + teksHtml(W, y + 13, nf(r.tot, o.d), "jm-gf-tb", "end");
      h.seri.forEach((q, i) => { const w = ((r[q.k] || 0) / r.tot) * W; if (w <= 0) return; s += kotakHtml(x, y + 19, Math.max(w - 1.5, 0.5), tb, `an-s${wrn[i] % 7}`, tip(r, q)); if (w > 40 && tb >= 16) s += teksHtml(x + w / 2, y + 19 + tb / 2 + 4, pct((w / W) * 100), `an-i${wrn[i] % 7}`, "middle"); x += w; });
      y += tb + 34;
    }
    return svgHtml(W, y, () => s, o.judul) + legendaHtml(h.seri);
  }
  const T = o.ringkas ? 220 : 320, atas = 38, sela = 3, lw = W - sela * (rows.length - 1); let x = 0;
  for (const r of rows) {
    const w = (r.tot / semua) * lw; let y = atas + T;
    h.seri.forEach((q, i) => { const v = r[q.k] || 0, hh = (v / r.tot) * T; if (hh <= 0) return; y -= hh; s += kotakHtml(x, y, w, Math.max(hh - 1.5, 0.5), `an-s${wrn[i] % 7}`, tip(r, q)); if (hh > 17 && w > 34) s += teksHtml(x + w / 2, y + hh / 2 + 4, pct((v / r.tot) * 100), `an-i${wrn[i] % 7}`, "middle"); });
    if (w > 44) s += teksHtml(x + w / 2, 14, nf(r.tot, o.d), "jm-gf-tb", "middle") + teksHtml(x + w / 2, 30, pct((r.tot / semua) * 100), "jm-gf-t2", "middle") + teksHtml(x + w / 2, atas + T + 18, huruf(r.n, w), "jm-gf-t1", "middle");
    x += w + sela;
  }
  const kecil = rows.filter((r) => (r.tot / semua) * lw <= 44).map((r) => `${r.n} ${nf(r.tot, o.d)}`);
  return svgHtml(W, atas + T + 26, () => s, o.judul) + legendaHtml(h.seri) + (kecil.length ? `<p class="an-ket">${esc(t("ra.kg.kolom_sempit"))}: ${esc(kecil.join(", "))} ${esc(o.satuan)}</p>` : "");
}

/* ---------- jembatan: dari angka awal ke angka akhir, tiap langkah terlihat ---------- */
export function jembatan(h, o) {
  let kini = 0;
  const rows = h.baris.map((r) => { const dari = r.total ? 0 : kini, ke = r.total ? r.v : kini + r.v; kini = ke; return { ...r, n: L(r.label), dari, ke }; });
  const maks = Math.max(...rows.flatMap((r) => [r.dari, r.ke])), min = Math.min(0, ...rows.flatMap((r) => [r.dari, r.ke])), W = o.lebar;
  const kls = (r) => (r.total ? "an-s0" : r.v >= 0 ? "an-naik" : "an-turun"), lab = (r) => (r.total ? "" : r.v > 0 ? "+" : "") + nf(r.v, o.d), tip = (r) => `${r.n}: ${lab(r)} ${o.satuan}`;
  let s = "";
  if (W < 80 * rows.length) { /* mendatar */
    const rh = 44, sk = (v) => ((v - min) / (maks - min || 1)) * (W - 74);
    rows.forEach((r, i) => { const y = i * rh, a = sk(Math.min(r.dari, r.ke)), b = sk(Math.max(r.dari, r.ke)); s += teksHtml(0, y + 13, huruf(r.n, W), "jm-gf-t1") + kotakHtml(a, y + 19, Math.max(b - a, 2), 15, kls(r), tip(r)) + teksHtml(b + 6, y + 31, lab(r), "jm-gf-tb"); if (i < rows.length - 1) s += garisHtml(sk(r.ke), y + 19, sk(r.ke), y + rh + 34, "an-sambung"); });
    return svgHtml(W, rows.length * rh + 2, () => s, o.judul);
  }
  const T = o.ringkas ? 190 : 270, atas = 22, slot = W / rows.length, bw = Math.min(96, slot * 0.72), y = (v) => atas + T - ((v - min) / (maks - min || 1)) * T;
  rows.forEach((r, i) => {
    const cx = slot * i + slot / 2, a = y(Math.max(r.dari, r.ke)), b = y(Math.min(r.dari, r.ke)), kata = huruf(r.n, slot * 2 - 12).split(" "); let b1 = "", b2 = "";
    for (const k of kata) if (!b2 && lebarTeks(`${b1} ${k}`) < slot - 6) b1 = `${b1} ${k}`.trim(); else b2 = `${b2} ${k}`.trim();
    s += kotakHtml(cx - bw / 2, a, bw, Math.max(b - a, 2), kls(r), tip(r)) + teksHtml(cx, a - 6, lab(r), "jm-gf-tb", "middle") + teksHtml(cx, atas + T + 18, b1 || huruf(b2, slot), "jm-gf-t1", "middle") + (b1 && b2 ? teksHtml(cx, atas + T + 33, huruf(b2, slot), "jm-gf-t1", "middle") : "");
    if (i < rows.length - 1) s += garisHtml(cx + bw / 2, y(r.ke), cx + slot - bw / 2, y(r.ke), "an-sambung");
  });
  return svgHtml(W, atas + T + 40, () => garisHtml(0, y(0), W, y(0), "an-nol") + s, o.judul);
}

/* ---------- kurva biaya: lebar = besarnya, tinggi = biayanya, urut dari yang termurah ---------- */
export function biaya(h, o) {
  const rows = h.baris.map((r) => ({ ...r, n: L(r.label) })).toSorted((a, b) => a.v - b.v), W = o.lebar, kiri = 46, atas = 34, T = o.ringkas ? 210 : 290;
  const tot = jumlah(rows.map((r) => r.lebar)), mk = atap(Math.max(...rows.map((r) => r.v), h.ref ?? 0, 0)), mn = Math.min(...rows.map((r) => r.v), 0) < 0 ? -atap(-Math.min(...rows.map((r) => r.v))) : 0;
  const y = (v) => atas + T - ((v - mn) / (mk - mn)) * T, x = (v) => kiri + (v / tot) * (W - kiri); let s = "", label = "", kum = 0;
  for (const v of mn ? [mn, 0, mk / 2, mk] : Array.from({ length: bagi(mk) + 1 }, (_, i) => (mk * i) / bagi(mk))) s += garisHtml(kiri, y(v), W, y(v), v ? "jm-gf-grid" : "an-nol") + teksHtml(kiri - 6, y(v) + 4, ringkasAngka(v), "jm-gf-t2", "end");
  const muat = [], sempit = [];
  rows.forEach((r, i) => {
    const a = x(kum), w = x(kum + r.lebar) - a; kum += r.lebar;
    s += kotakHtml(a, Math.min(y(r.v), y(0)), Math.max(w - 1.5, 1), Math.abs(y(0) - y(r.v)) || 1, h.ref != null && r.v > h.ref ? "an-redup" : "an-s0", `${r.n}: ${nf(r.v, o.d)} ${o.satuan}, ${L(h.sumbu.x)} ${nf(r.lebar)}`);
    (w > 58 ? muat : sempit).push(r);
    const ty = r.v >= 0 ? y(r.v) - 7 : y(r.v) + 16, dn = r.v < 0;
    if (w > 58) label += teksHtml(a + w / 2, dn ? ty + 14 : ty - 14, huruf(r.n, w - 4), "jm-gf-t1 an-halo", "middle") + teksHtml(a + w / 2, ty, nf(r.v, o.d), "jm-gf-tb an-halo", "middle");
    else if (w > 14) label += teksHtml(a + w / 2, ty, String(i + 1), "jm-gf-tb", "middle");
  });
  if (h.ref != null) s += garisHtml(kiri, y(h.ref), W, y(h.ref), "jm-gf-ref") + teksHtml(kiri + 6, y(h.ref) - 6, `${L(h.refNama)} ${nf(h.ref, o.d)}`, "jm-gf-tb an-halo");
  s += teksHtml(0, 12, huruf(L(h.sumbu.y), W), "jm-gf-tb") + teksHtml(kiri, atas + T + 18, "0", "jm-gf-t2") + teksHtml(W, atas + T + 18, `${L(h.sumbu.x)}: ${nf(tot)}`, "jm-gf-tb", "end");
  return svgHtml(W, atas + T + 26, () => s + label, o.judul) + (sempit.length ? `<ol class="an-nomor">${rows.map((r, i) => (sempit.includes(r) ? `<li value="${Number(i + 1)}">${esc(r.n)}: ${esc(nf(r.v, o.d))}, ${esc(nf(r.lebar))}</li>` : "")).join("")}</ol>` : "");
}

/* ---------- gelembung berkuadran: dua ukuran, besar lingkaran ukuran ketiga ---------- */
export function gelembung(h, o) {
  const rows = h.baris.map((r) => ({ ...r, n: L(r.label) })).toSorted((a, b) => b.r - a.r), W = o.lebar, kiri = 46, atas = 24, T = W < 520 ? 290 : o.ringkas ? 270 : 400, kanan = 12;
  const lx = h.logX, X = rows.map((r) => r.x), mx = lx ? Math.max(...X) * 1.6 : atap(Math.max(...X) * 1.1), nx = lx ? Math.max(Math.min(...X) / 1.8, 0.1) : 0, my = atap(Math.max(...rows.map((r) => r.y)) * 1.1), rm = Math.max(...rows.map((r) => r.r)) || 1;
  const x = (v) => kiri + (lx ? Math.log(v / nx) / Math.log(mx / nx) : v / mx) * (W - kiri - kanan), rr = (v) => Math.max(4, Math.sqrt(v / rm) * Math.min(34, W / 15)), bawah = Math.min(26, rr(rm) * 0.8), y = (v) => atas + T - bawah - (v / my) * (T - bawah);
  let s = "";
  const b = h.batas;
  if (b) {
    const bx = x(b.x), by = y(b.y);
    s += jalurHtml(`M${pxHtml(bx)} ${pxHtml(atas)}H${pxHtml(W)}V${pxHtml(by)}H${pxHtml(bx)}Z`, "an-zona") + garisHtml(bx, atas, bx, atas + T, "jm-gf-ref") + garisHtml(kiri, by, W, by, "jm-gf-ref");
  }
  for (let i = 0, m = bagi(my); i <= m; i++) s += teksHtml(kiri - 6, y((my * i) / m) + 4, ringkasAngka((my * i) / m), "jm-gf-t2", "end");
  const tk = lx ? [1, 10, 100, 1000, 1e4, 1e5].filter((v) => v >= nx && v <= mx) : Array.from({ length: bagi(mx) + 1 }, (_, i) => (mx * i) / bagi(mx));
  for (const v of tk) s += teksHtml(kiriTengah(x(v), lebarTeks(ringkasAngka(v)), W), atas + T + 18, ringkasAngka(v), "jm-gf-t2", "middle");
  s += garisHtml(kiri, atas + T, W, atas + T, "an-nol") + teksHtml(0, 12, huruf(L(h.sumbu.y), W), "jm-gf-tb") + teksHtml(W, atas + T + 36, huruf(L(h.sumbu.x) + (lx ? ` (${t("ra.kg.log")})` : ""), W), "jm-gf-tb", "end");
  const pakai = [], bebas = (k) => !pakai.some((p) => k.x < p.x + p.w && k.x + k.w > p.x && k.y < p.y + p.h && k.y + k.h > p.y); let label = "";
  if (h.kuadran) h.kuadran.forEach((q, i) => { const kn = i % 2, bw = i > 1, tx = kn ? W - 6 : kiri + 6, ty = bw ? atas + T - 8 : atas + 14, n = huruf(L(q), (W - kiri) / 2 - 12); label += teksHtml(tx, ty, n, "an-kuad an-halo", kn ? "end" : "start"); pakai.push({ x: kn ? tx - lebarTeks(n) : tx, y: ty - 12, w: lebarTeks(n), h: 16 }); });
  for (const r of rows) pakai.push({ x: x(r.x) - 3, y: y(r.y) - 3, w: 6, h: 6 });
  for (const r of rows) s += titikHtml(x(r.x), y(r.y), pxHtml(rr(r.r)), `an-gb an-gb${(r.kel ?? 0) % 5}`, `${r.n}: ${L(h.sumbu.x)} ${nf(r.x, r.x % 1 ? 1 : 0)}, ${L(h.sumbu.y)} ${nf(r.y, o.d)}, ${L(h.sumbu.r)} ${nf(r.r)}`);
  for (const r of rows) {
    pakai.splice(pakai.findIndex((q) => q.x === x(r.x) - 3 && q.y === y(r.y) - 3), 1); const n = huruf(r.n, 150), w = lebarTeks(n), rj = rr(r.r), cx = x(r.x), cy = y(r.y);
    const calon = [w < rj * 2 - 8 && { x: cx - w / 2, y: cy - 8, dalam: 1 }, { x: cx + rj + 4, y: cy - 8 }, { x: cx - rj - 4 - w, y: cy - 8 }, { x: cx - w / 2, y: cy - rj - 17 }, { x: cx - w / 2, y: cy + rj + 3 }].filter((k) => k && k.x >= kiri && k.x + w <= W && k.y >= atas - 10 && k.y + 14 <= atas + T);
    const k = calon.find((c) => bebas({ ...c, w, h: 14 })); if (!k) continue;
    pakai.push({ x: k.x, y: k.y, w, h: 14 }); label += teksHtml(k.x, k.y + 12, n, k.dalam ? `an-i${(r.kel ?? 0) % 5}` : "jm-gf-tb an-halo");
  }
  return svgHtml(W, atas + T + 44, () => s + label, o.judul) + (h.kelompok ? legendaHtml(h.kelompok.map((n) => (n.nama ? n : { nama: n }))) : "") + `<p class="an-ket">${esc(t("ra.kg.besar"))}: ${esc(L(h.sumbu.r))}</p>`;
}

/* ---------- rentang: dari terendah ke tertinggi, dengan titik tengah dan garis acuan ---------- */
export function rentang(h, o) {
  const rows = h.baris.slice(0, o.ringkas ? 9 : 40), W = o.lebar, sempit = W < 560, lk = sempit ? 0 : Math.min(210, W * 0.3), rh = sempit ? 46 : rows.some((r) => lebarTeks(L(r.label)) > lk - 14) ? 40 : 34, atas = h.ref != null ? 22 : 4, maks = atap(Math.max(...rows.map((r) => r.b), h.ref ?? 0)), x = (v) => lk + 44 + (v / maks) * (W - lk - 100);
  let s = "";
  rows.forEach((r, i) => {
    const y = atas + i * rh, n = L(r.label), by = sempit ? y + 20 : y + 8, tip = `${n}: ${r.a === r.b ? "" : `${nf(r.a, o.d)} ${t("ra.kg.sampai")} `}${nf(r.b, o.d)} ${o.satuan}`, murah = h.ref != null && (r.t ?? (r.a + r.b) / 2) <= h.ref;
    s += (sempit ? teksHtml(0, y + 13, huruf(n, W), "jm-gf-t1") : labelHtml(lk - 12, by + 13, lipat(n, lk - 14), "jm-gf-t1", "end")) + kotakHtml(x(r.a), by, Math.max(x(r.b) - x(r.a), 3), 17, h.ref == null || murah ? "an-s0" : "an-redup", tip);
    if (r.t != null) s += garisHtml(x(r.t), by - 3, x(r.t), by + 20, "an-tengah");
    s += teksHtml(x(r.b) + 6, by + 13, nf(r.b, o.d), "jm-gf-tb an-halo") + (r.a !== r.b ? teksHtml(x(r.a) - 6, by + 13, nf(r.a, o.d), "jm-gf-t2 an-halo", "end") : "");
  });
  const H = atas + rows.length * rh + 2;
  if (h.ref != null) { const n = `${L(h.refNama)} ${nf(h.ref, o.d)}`; s += garisHtml(x(h.ref), 18, x(h.ref), H, "jm-gf-ref") + teksHtml(kiriTengah(x(h.ref), lebarTeks(n), W), 13, n, "jm-gf-tb", "middle"); }
  return svgHtml(W, H, () => s, o.judul) + (rows.some((r) => r.t != null) ? `<p class="an-ket an-ket-tengah">${esc(L(h.tengahNama))}</p>` : "");
}

/* ---------- bola Harvey: perempat lingkaran per kriteria ---------- */
const bolaHtml = (v, tip) => { const a = Math.PI * 2 * (v / 4), x = 10 + 9 * Math.sin(a), y = 10 - 9 * Math.cos(a); return `<svg class="an-bola" viewBox="0 0 20 20" width="22" height="22" role="img" aria-label="${esc(tip)}"><circle cx="10" cy="10" r="9" class="an-bola-l"/>${v >= 4 ? '<circle cx="10" cy="10" r="9" class="an-s0"/>' : v > 0 ? `<path class="an-s0" d="M10 10V1A9 9 0 ${v > 2 ? "1" : "0"} 1 ${pxHtml(x)} ${pxHtml(y)}Z"/>` : ""}</svg>`; };
export function harvey(h, o) {
  const brs = [...new Map(h.baris.map((r) => [L(r.label), r.label])).keys()].slice(0, o.ringkas ? 8 : 40), kol = [...new Map(h.baris.map((r) => [L(r.kolom), r.kolom])).keys()], m = new Map(h.baris.map((r) => [`${L(r.label)}|${L(r.kolom)}`, r]));
  const selHtml = (b, k) => { const r = m.get(`${b}|${k}`); return r ? bolaHtml(r.v, `${b}, ${k}: ${r.v} / 4`) + (r.teks == null ? "" : `<small>${esc(L(r.teks))}</small>`) : `<small>${esc(t("ra.belum"))}</small>`; };
  return `<div class="jm-gulir" tabindex="0" role="region" aria-label="${esc(o.judul)}"><table class="jm-tabel an-harvey" data-urut-terpasang="1"><thead><tr><th scope="col">${esc(t("ra.nama"))}</th>${kol.map((k) => `<th scope="col">${esc(k)}</th>`).join("")}</tr></thead><tbody>${brs.map((b) => `<tr><td class="an-nama">${esc(b)}</td>${kol.map((k) => `<td data-label="${esc(k)}">${selHtml(b, k)}</td>`).join("")}</tr>`).join("")}</tbody></table></div><ul class="an-legenda">${[0, 1, 2, 3, 4].map((v) => `<li>${bolaHtml(v, String(v))}${v === 0 ? esc(L(h.skala[0])) : v === 4 ? esc(L(h.skala[1])) : ""}</li>`).join("")}</ul>`;
}

/* ---------- tornado: seberapa jauh hasil bergeser bila satu anggapan berubah ---------- */
export function tornado(h, o) {
  const rows = h.baris.map((r) => ({ ...r, n: L(r.label), j: Math.abs(r.b - r.a) })).toSorted((p, q) => q.j - p.j).slice(0, o.ringkas ? 8 : 20), W = o.lebar, semua = rows.flatMap((r) => [r.a, r.b]), mn = Math.min(...semua, h.ref), mk = Math.max(...semua, h.ref), sempit = W < 620, lk = sempit ? 0 : 210, rh = sempit ? 48 : 34, atas = 22, x = (v) => lk + 56 + ((v - mn) / (mk - mn || 1)) * (W - lk - 112);
  let s = "";
  rows.forEach((r, i) => {
    const y = atas + i * rh, by = sempit ? y + 21 : y + 7, [k, b] = [Math.min(r.a, r.b), Math.max(r.a, r.b)], nk = L(r.a < r.b ? r.na : r.nb), nb = L(r.a < r.b ? r.nb : r.na);
    s += teksHtml(0, sempit ? y + 14 : by + 14, huruf(r.n, sempit ? W : lk - 8), "jm-gf-t1") + kotakHtml(x(k), by, Math.max(x(h.ref) - x(k), 1), 19, "an-s0", `${r.n}: ${nk}, ${nf(k, o.d)} ${o.satuan}`) + kotakHtml(x(h.ref), by, Math.max(x(b) - x(h.ref), 1), 19, "an-s2", `${r.n}: ${nb}, ${nf(b, o.d)} ${o.satuan}`);
    s += teksHtml(x(k) - 6, by + 14, nf(k, o.d), "jm-gf-tb", "end") + teksHtml(x(b) + 6, by + 14, nf(b, o.d), "jm-gf-tb");
  });
  const H = atas + rows.length * rh + 2, n = `${L(h.refNama)} ${nf(h.ref, o.d)}`;
  return svgHtml(W, H, () => s + garisHtml(x(h.ref), 18, x(h.ref), H, "an-tengah") + teksHtml(kiriTengah(x(h.ref), lebarTeks(n), W), 13, n, "jm-gf-tb", "middle"), o.judul);
}

/* ---------- aliran: dari mana ke mana, tebal pita = besarnya ---------- */
export function aliran(h, o) {
  const W = o.lebar, lapis = Math.max(...h.baris.map((r) => r.lapis ?? 0)) + 2, T = o.ringkas ? 260 : 380, sela = 10, bw = 12, atas = 20;
  const simpul = Array.from({ length: lapis }, () => new Map()), isi = (i, n) => { if (!simpul[i].has(n)) simpul[i].set(n, { n, masuk: 0, keluar: 0, a: 0, b: 0 }); return simpul[i].get(n); };
  const arus = h.baris.map((r) => { const i = r.lapis ?? 0, a = isi(i, L(r.dari)), b = isi(i + 1, L(r.ke)); a.keluar += r.v; b.masuk += r.v; return { a, b, v: r.v, i }; });
  const besar = (n) => Math.max(n.masuk, n.keluar), sk = Math.min(...simpul.map((m) => (T - sela * (m.size - 1)) / jumlah([...m.values()].map(besar))));
  const kolX = (i) => (i / (lapis - 1)) * (W - bw); let s = "", label = "";
  simpul.forEach((m, i) => {
    const urut = [...m.values()].toSorted((p, q) => besar(q) - besar(p)); let y = atas;
    urut.forEach((n, j) => { n.warna = i ? undefined : j; n.y = y; n.h = Math.max(besar(n) * sk, 1.5); y += n.h + sela; });
  });
  for (const r of arus.toSorted((p, q) => p.i - q.i || p.a.y - q.a.y || p.b.y - q.b.y)) {
    const w = r.v * sk, x0 = kolX(r.i) + bw, x1 = kolX(r.i + 1), y0 = r.a.y + r.a.a, y1 = r.b.y + r.b.b, c = (x0 + x1) / 2; r.a.a += w; r.b.b += w;
    s += jalurHtml(`M${pxHtml(x0)} ${pxHtml(y0)}C${pxHtml(c)} ${pxHtml(y0)} ${pxHtml(c)} ${pxHtml(y1)} ${pxHtml(x1)} ${pxHtml(y1)}V${pxHtml(y1 + w)}C${pxHtml(c)} ${pxHtml(y1 + w)} ${pxHtml(c)} ${pxHtml(y0 + w)} ${pxHtml(x0)} ${pxHtml(y0 + w)}Z`, `an-pita an-s${(r.a.warna ?? 6) % 7}`, `${r.a.n}: ${r.b.n}, ${nf(r.v, o.d)} ${o.satuan}`);
  }
  let dasar = 0;
  simpul.forEach((m, i) => { let akhir = 0; for (const n of [...m.values()].toSorted((p, q) => p.y - q.y)) {
    s += kotakHtml(kolX(i), n.y, bw, n.h, i ? "an-simpul" : `an-s${n.warna % 7}`, `${n.n}: ${nf(besar(n), o.d)} ${o.satuan}`);
    const ty = Math.max(n.y + n.h / 2 + 4, akhir + 14); if (ty > dasar) dasar = ty; if (ty > n.y + n.h + 12 && n.h < 4) continue; akhir = ty;
    const kn = i === lapis - 1, ruang = (W / (lapis - 1)) * (lapis < 3 ? 0.46 : !i ? 0.72 : kn ? 0.44 : 0.5), nilai = ` ${nf(besar(n), o.d)}`; label += teksHtml(kn ? kolX(i) - 6 : kolX(i) + bw + 6, ty, huruf(n.n, ruang - lebarTeks(nilai)) + nilai, "jm-gf-tb an-halo", kn ? "end" : "start");
  } });
  if (h.kepala) label += h.kepala.map((k, i) => teksHtml(i === lapis - 1 ? W : i ? kolX(i) : 0, 11, huruf(L(k), W / lapis), "jm-gf-t2", i === lapis - 1 ? "end" : "start")).join("");
  const H = Math.max(dasar, ...simpul.flatMap((m) => [...m.values()].map((n) => n.y + n.h))) + 8;
  return svgHtml(W, H, () => s + label, o.judul);
}

/* ---------- panel kecil: satu seri satu panel, seri lain jadi bayangan ---------- */
export function panel(h, o) {
  const rows = h.baris, W = o.lebar, n = h.seri.length, kol = Math.max(1, Math.min(n, Math.floor(W / (W < 420 ? 150 : 190)))), sela = 18, w = (W - sela * (kol - 1)) / kol, T = 84, tb = T + 58;
  const maksS = (q) => Math.max(...rows.map((r) => r[q.k] || 0)), maks = Math.max(...h.seri.map(maksS)) || 1; let s = "";
  h.seri.forEach((q, i) => {
    const ox = (i % kol) * (w + sela), oy = Math.floor(i / kol) * tb, mk = h.skalaSendiri ? maksS(q) || 1 : maks, x = (j) => ox + (j * (w - 8)) / Math.max(1, rows.length - 1) + 3, y = (v) => oy + 30 + T - (v / mk) * T;
    const jalur = (k) => rows.map((r, j) => [j, r[k]]).filter(([, v]) => v != null).map(([j, v], m) => `${m ? "L" : "M"}${pxHtml(x(j))} ${pxHtml(y(v))}`).join("");
    if (!h.skalaSendiri) for (const z of h.seri) if (z !== q) s += jalurHtml(jalur(z.k), "an-bayang");
    const ada = rows.map((r, j) => ({ j, l: L(r.label), v: r[q.k] })).filter((r) => r.v != null), a = ada[0], z = ada.at(-1), nilai = nf(z.v, o.d);
    s += teksHtml(ox, oy + 13, huruf(L(q.nama), w - lebarTeks(nilai) - 8), "jm-gf-tb") + teksHtml(ox + w, oy + 13, nilai, "jm-gf-tb", "end") + garisHtml(ox, oy + 30 + T, ox + w, oy + 30 + T, "an-nol") + jalurHtml(jalur(q.k), "an-gar an-g0");
    for (const r of ada) s += titikHtml(x(r.j), y(r.v), r === z ? 4 : 2.5, "an-s0", `${L(q.nama)} ${r.l}: ${nf(r.v, o.d)} ${o.satuan}`);
    s += teksHtml(ox, oy + 46 + T, a.l, "jm-gf-t2") + teksHtml(ox + w, oy + 46 + T, z.l, "jm-gf-t2", "end");
  });
  return svgHtml(W, Math.ceil(n / kol) * tb, () => s, o.judul) + `<p class="an-ket">${esc(t(h.skalaSendiri ? "ra.kg.skala_sendiri" : "ra.kg.skala_sama"))}</p>`;
}

/* ---------- penyusutan: porsi jumlah lawan porsi nilai ---------- */
export function susut(h, o) {
  const rows = h.baris, W = o.lebar, T = o.ringkas ? 220 : 300, atas = 24, bw = Math.min(150, W * 0.27), x2 = W - bw; let ya = atas, yb = atas, s = "";
  s += teksHtml(0, 13, huruf(L(h.kepA), W / 2 - 6), "jm-gf-tb") + teksHtml(W, 13, huruf(L(h.kepB), W / 2 - 6), "jm-gf-tb", "end");
  rows.forEach((r, i) => {
    const ha = (r.a / 100) * T, hb = (r.b / 100) * T, n = L(r.label), k = `an-s${i % 7}`;
    s += jalurHtml(`M${pxHtml(bw)} ${pxHtml(ya)}L${pxHtml(x2)} ${pxHtml(yb)}V${pxHtml(yb + hb)}L${pxHtml(bw)} ${pxHtml(ya + ha)}Z`, `an-pita ${k}`) + kotakHtml(0, ya, bw, Math.max(ha - 1.5, 1), k, `${n}: ${L(h.kepA)} ${pct(r.a)}`) + kotakHtml(x2, yb, bw, Math.max(hb - 1.5, 1), k, `${n}: ${L(h.kepB)} ${pct(r.b)}`);
    s += ha > 17 ? teksHtml(bw / 2, ya + ha / 2 + 4, pct(r.a), `an-i${i % 7}`, "middle") : teksHtml(bw + 6, Math.min(ya + Math.max(ha / 2 + 4, 10), atas + T), pct(r.a), "jm-gf-tb an-halo");
    s += hb > 17 ? teksHtml(x2 + bw / 2, yb + hb / 2 + 4, pct(r.b), `an-i${i % 7}`, "middle") : teksHtml(x2 - 6, Math.min(yb + Math.max(hb / 2 + 4, 10), atas + T), pct(r.b), "jm-gf-tb an-halo", "end");
    ya += ha; yb += hb;
  });
  return svgHtml(W, atas + T + 4, () => s, o.judul) + legendaHtml(rows.map((r) => ({ nama: r.label })));
}

/* ---------- kipas: kenyataan, rentang kemungkinan, dan target ---------- */
export function kipas(h, o) {
  const rows = h.baris, W = o.lebar, kiri = 40, kanan = 64, atas = 16, T = o.ringkas ? 200 : 290, maks = atap(Math.max(...rows.flatMap((r) => [r.v, r.atas, r.tengah]).filter((v) => v != null), ...(h.target || []).map((g) => g.v)));
  const x = (i) => kiri + 6 + (i * (W - kiri - kanan)) / (rows.length - 1), y = (v) => atas + T - (v / maks) * T, ada = (k) => rows.map((r, i) => [i, r[k]]).filter(([, v]) => v != null), jalur = (p) => p.map(([i, v], j) => `${j ? "L" : "M"}${pxHtml(x(i))} ${pxHtml(y(v))}`).join("");
  let s = ""; for (let i = 0, m = bagi(maks); i <= m; i++) s += garisHtml(kiri, y((maks * i) / m), W - kanan + 10, y((maks * i) / m), i ? "jm-gf-grid" : "an-nol") + teksHtml(kiri - 6, y((maks * i) / m) + 4, ringkasAngka((maks * i) / m), "jm-gf-t2", "end");
  s += jalurHtml(`${jalur(ada("atas"))}${jalur(ada("bawah").toReversed()).replace("M", "L")}Z`, "an-kipas") + jalurHtml(jalur(ada("tengah")), "an-gar an-g0 an-putus") + jalurHtml(jalur(ada("v")), "an-gar an-g0");
  for (const [i, v] of ada("v")) s += titikHtml(x(i), y(v), 3.5, "an-s0", `${L(rows[i].label)}: ${nf(v, o.d)} ${o.satuan}`);
  for (const [i, v] of ada("tengah")) if (rows[i].v == null) s += titikHtml(x(i), y(v), 3, "an-t", `${L(rows[i].label)}: ${nf(v, o.d)} ${o.satuan}, ${nf(rows[i].bawah, o.d)} ${t("ra.kg.sampai")} ${nf(rows[i].atas, o.d)}`);
  const ujung = [], tulis = (yy, n, kelas) => ujung.push([yy, n, kelas]);
  for (const g of h.target || []) { const i = rows.findIndex((r) => L(r.label) === String(g.label)); if (i < 0) continue; s += `<path class="an-target" d="M${pxHtml(x(i))} ${pxHtml(y(g.v) - 7)}l7 7l-7 7l-7 -7Z"><title>${esc(`${L(g.nama)}: ${nf(g.v, o.d)} ${o.satuan}`)}</title></path>`; tulis(y(g.v), nf(g.v, o.d), "an-tgt"); }
  const akhir = rows.at(-1); for (const k of ["atas", "tengah", "bawah"]) if (akhir[k] != null && (k === "tengah" || nf(akhir[k], o.d) !== nf(akhir.tengah, o.d))) tulis(y(akhir[k]), nf(akhir[k], o.d), k === "tengah" ? "jm-gf-tb" : "jm-gf-t2");
  let bawahnya = -20; for (const [yy, n, kelas] of ujung.toSorted((p, q) => p[0] - q[0])) { bawahnya = Math.max(yy, bawahnya + 14); s += teksHtml(W - kanan + 14, bawahnya + 4, n, kelas); }
  const lom = Math.max(1, Math.ceil(44 / (x(1) - x(0)))); rows.forEach((r, i) => { if ((rows.length - 1 - i) % lom === 0) s += teksHtml(x(i), atas + T + 18, L(r.label), "jm-gf-t2", "middle"); });
  return svgHtml(W, atas + T + 26, () => s, o.judul) + `<ul class="an-legenda">${ada("v").length > 1 ? `<li><svg width="18" height="12" aria-hidden="true"><path class="an-gar an-g0" d="M0 6H18"/></svg>${esc(t("ra.kg.nyata"))}</li>` : ""}${ada("tengah").length > 1 ? `<li><svg width="18" height="12" aria-hidden="true"><path class="an-gar an-g0 an-putus" d="M0 6H18"/></svg>${esc(L(h.tengahNama) || t("ra.kg.tengah"))}</li>` : ""}<li><svg width="18" height="12" aria-hidden="true"><rect class="an-kipas" width="18" height="12"/></svg>${esc(L(h.kipasNama))}</li>${(h.target || []).length ? `<li><svg width="14" height="14" aria-hidden="true"><path class="an-target" d="M7 0l7 7l-7 7l-7 -7Z"/></svg>${esc(t("ra.kg.target"))}</li>` : ""}</ul>`;
}

/* ---------- peringkat: urutan yang bertukar dari waktu ke waktu ---------- */
export function peringkat(h, o) {
  const rows = h.baris, W = o.lebar, n = h.seri.length, rh = 30, kn = Math.min(170, W * 0.36), kr = 30, x = (i) => kr + (i * (W - kr - kn)) / Math.max(1, rows.length - 1), atas = 22, sorot = new Set(h.sorot || h.seri.slice(0, 1).map((q) => q.k));
  const pos = rows.map((r) => { const u = h.seri.toSorted((a, b) => (r[b.k] ?? -1) - (r[a.k] ?? -1)).map((q) => q.k); return Object.fromEntries(u.map((k, i) => [k, i])); }), y = (p) => atas + p * rh + 12; let s = "", at = "";
  rows.forEach((r, i) => { if (rows.length < 8 || W > 700 || i % 2 === (rows.length - 1) % 2) s += teksHtml(x(i), 12, L(r.label), "jm-gf-t2", "middle"); });
  for (const q of h.seri) {
    const kena = sorot.has(q.k); let d = ""; pos.forEach((p, i) => { const c = (x(i) + x(i - 1)) / 2; d += i ? `C${pxHtml(c)} ${pxHtml(y(pos[i - 1][q.k]))} ${pxHtml(c)} ${pxHtml(y(p[q.k]))} ${pxHtml(x(i))} ${pxHtml(y(p[q.k]))}` : `M${pxHtml(x(0))} ${pxHtml(y(p[q.k]))}`; });
    let isi = jalurHtml(d, kena ? "an-gar an-g0 an-tebal" : "an-gar an-g6 an-samar"); pos.forEach((p, i) => { isi += titikHtml(x(i), y(p[q.k]), kena ? 8 : 5, kena ? "an-s0" : "an-s6", `${L(q.nama)} ${L(rows[i].label)}: ${nf(rows[i][q.k], o.d)} ${o.satuan}`); });
    const p = pos.at(-1)[q.k], nilai = ` ${nf(rows.at(-1)[q.k], o.d)}`; isi += teksHtml(x(rows.length - 1) + 14, y(p) + 4, huruf(L(q.nama), kn - 16 - lebarTeks(nilai)) + nilai, kena ? "jm-gf-tb" : "jm-gf-t1"); if (kena) at += isi; else s += isi;
  }
  for (let i = 0; i < n; i++) s += teksHtml(0, y(i) + 4, String(i + 1), "jm-gf-t2");
  return svgHtml(W, atas + n * rh, () => s + at, o.judul);
}

/* ---------- linimasa titik: tiap baris satu wilayah atau pihak, tiap titik satu kejadian pada tahunnya ---------- */
export function linimasa(h, o) {
  const rows = h.baris.slice(0, o.ringkas ? 8 : 40), W = o.lebar, sempit = W < 620, lk = sempit ? 0 : 170, lb = sempit ? 0 : 130, kiri = lk + lb + 20, th = rows.flatMap((r) => r.titik.map((q) => q.x)), a = Math.min(...th), z = Math.max(...th), rh = sempit ? 52 : 38, atas = 38, x = (v) => kiri + ((v - a) / (z - a || 1)) * (W - kiri - 16), mv = Math.max(...rows.map((r) => r.v)) || 1, mr = Math.max(...rows.flatMap((r) => r.titik.map((q) => q.r || 1))); let s = "";
  const H = atas + rows.length * rh, lom = Math.max(1, Math.ceil(((z - a + 1) * 40) / (W - kiri)));
  if (h.zona) s += jalurHtml(`M${pxHtml(x(h.zona[0]) - 8)} ${atas - 8}H${pxHtml(x(h.zona[1]) + 8)}V${H}H${pxHtml(x(h.zona[0]) - 8)}Z`, "an-zona");
  for (let v = a; v <= z; v += lom) s += garisHtml(x(v), atas - 8, x(v), H, "jm-gf-grid") + teksHtml(x(v), 24, String(v), "jm-gf-t2", "middle");
  if (!sempit) s += teksHtml(lk, 24, huruf(o.satuan, lb), "jm-gf-t2");
  rows.forEach((r, i) => {
    const y = atas + i * rh, cy = sempit ? y + 32 : y + rh / 2, n = L(r.label); s += garisHtml(0, y + rh, W, y + rh, "an-baris") + teksHtml(0, sempit ? y + 14 : cy + 4, huruf(n, sempit ? W - 80 : lk - 8), "jm-gf-t1") + (sempit ? teksHtml(W, y + 14, `${nf(r.v, o.d)} ${o.satuan}`, "jm-gf-tb", "end") : kotakHtml(lk, cy - 8, (r.v / mv) * (lb - 48), 16, "an-redup", `${n}: ${nf(r.v, o.d)} ${o.satuan}`) + teksHtml(lk + (r.v / mv) * (lb - 48) + 5, cy + 4, nf(r.v, o.d), "jm-gf-tb"));
    for (const q of r.titik.toSorted((p, m) => (m.r || 1) - (p.r || 1))) s += titikHtml(x(q.x), cy, pxHtml(Math.max(4, Math.sqrt((q.r || 1) / mr) * 14)), `an-gb an-gb${Number(q.k || 0) % 7}`, `${L(q.nama)}: ${q.x}${q.r ? `, ${nf(q.r, o.d)} ${o.satuan}` : ""}`);
  });
  return svgHtml(W, H + 2, () => s, o.judul) + (h.kelompok ? legendaHtml(h.kelompok.map((n) => (n.nama ? n : { nama: n }))) : "");
}

/* ---------- wafel: seratus kotak, satu kotak satu persen ---------- */
export function wafel(h, o) {
  let abu = 0, wrn = 0; const RD = ["an-simpul", "an-s6", "an-redup"]; /* redup: pembanding (misalnya fosil) abu bertingkat, sisanya berwarna */
  const tot = jumlah(h.baris.map((r) => r.v)), bag = h.baris.map((r, i) => ({ n: L(r.label), v: r.v, i, e: (r.v / tot) * 100, kls: r.redup ? RD[abu++ % 3] : `an-s${wrn++ % 7}` })), isi = bag.map((b) => Math.floor(b.e)); /* sisa terbesar: jumlah tepat 100 */
  for (const b of bag.toSorted((p, q) => (q.e % 1) - (p.e % 1)).slice(0, 100 - jumlah(isi))) isi[b.i]++;
  const W = Math.min(o.lebar, 300), u = W / 10, urut = bag.flatMap((b) => Array(isi[b.i]).fill(b)); let s = "";
  urut.forEach((b, j) => { s += `<path class="${esc(b.kls)}" d="M${pxHtml((j % 10) * u + 1)} ${pxHtml(Math.floor(j / 10) * u + 1)}h${pxHtml(u - 3)}v${pxHtml(u - 3)}h-${pxHtml(u - 3)}Z"><title>${esc(`${b.n}: ${pct(b.e)}, ${nf(b.v, o.d)} ${o.satuan}`)}</title></path>`; });
  return `<div class="an-wafel">${svgHtml(W, W, () => s, o.judul)}<ul>${bag.map((b) => `<li><svg width="14" height="14" aria-hidden="true"><rect class="${esc(b.kls)}" width="14" height="14" rx="3"/></svg><b>${esc(pct(b.e))}</b><span>${esc(b.n)}</span>${/%/.test(o.satuan) ? "" : `<small>${esc(nf(b.v, o.d))} ${esc(o.satuan)}</small>`}</li>`).join("")}</ul></div>`;
}
