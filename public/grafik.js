/* Modul grafik bersama (SVG tanpa pustaka), dipakai /insight, beranda, dan /berita. Gaya: (kolom dengan puncak dan
   garis rata-rata putus-putus, batang berlabel ujung, garis dengan label langsung) dan dirapikan ala konsultan: satu warna sorot (token METI), abu untuk konteks,
   tanpa legenda, tanpa kotak sumbu. Gaya ada di /grafik.css. Semua fungsi mengembalikan string; judul <title> jadi tooltip dan teks alternatif.
   SVG digambar ulang selebar wadah nyata (<jm-grafik>), jadi viewBox = piksel layar dan teks tidak pernah mengecil di bawah 12px. */
import { esc } from "/inti/umum.js";
import "/inti/tip_grafik.js";
import { t, angka } from "/i18n.js";

const fmt = (n, d = 0) => angka(n, { desimal: d });
const potong = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);
const lebarAwal = () => (globalThis.innerWidth < 640 ? 360 : 680);
const ukuran = (W) => ({ M: W < 520, W, fs: 13, L: W < 520 ? 118 : 150, ch: W < 520 ? 18 : 22 });
const svg = (W, H, isi, label) => `<svg class="jm-gf" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label ?? "")}" focusable="false">${isi}</svg>`;
/* status proyek, warna sama dengan pin peta */

const antre = new Map();
let urut = 0;
function bungkus(gambar, data) {
  const isiHtml = gambar(lebarAwal());
  if (!isiHtml) return "";
  antre.set(String(++urut), { gambar, data });
  return `<jm-grafik data-g="${Number(urut)}">${isiHtml}</jm-grafik>`;
}
if (globalThis.customElements && !customElements.get("jm-grafik")) {
  customElements.define("jm-grafik", class extends HTMLElement {
    connectedCallback() {
      this.isian ||= antre.get(this.dataset.g);
      antre.delete(this.dataset.g);
      if (!this.isian) return;
      this.angka ||= tombolAngka(this.isian.data);
      this.append(this.angka);
      this.ro = new ResizeObserver(([e]) => { const w = Math.round(e.contentRect.width); if (w && w !== this.lebar) { this.innerHTML = this.isian.gambar((this.lebar = w)); this.append(this.angka); } });
      this.ro.observe(this);
    }
    disconnectedCallback() { this.ro?.disconnect(); }
  });
}

/* "Lihat angka": padanan tabel tiap grafik (pembaca layar, salin angka). <details> asli: bisa dipakai papan ketik tanpa kode tambahan.
   Tabel baru disusun saat pertama kali dibuka, dari data yang sama dengan gambarnya. */
function tombolAngka(data) {
  const d = document.createElement("details"), s = document.createElement("summary");
  d.className = "jm-gf-angka";
  s.textContent = t("gf.angka.tombol");
  d.append(s);
  d.addEventListener("toggle", () => { if (d.open && !d.querySelector("table")) d.insertAdjacentHTML("beforeend", tabelHtml(data())); });
  d.addEventListener("click", (e) => e.stopPropagation()); // grafik di dalam kartu yang bisa diklik
  return d;
}
/* kepala [str], baris [[label, ...nilai]] */
export const tabelHtml = ({ judul = "", kepala, baris }) => `<div class="jm-gulir"><table class="jm-tabel"${judul ? ` aria-label="${esc(judul)}"` : ""}><thead><tr>${kepala.map((k) => `<th scope="col">${esc(k)}</th>`).join("")}</tr></thead><tbody>${baris.map(([l, ...sel]) => `<tr><th scope="row">${esc(l)}</th>${sel.map((x) => `<td>${esc(x)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
const angkaSel = (v, d) => (Number.isFinite(v) ? fmt(v, d) : "-");
const NAMA = () => t("gf.angka.nama"), NILAI = () => t("gf.pn.nilai");

/* pil bernilai: [svg, lebar]; anchor start|middle|end */
export function pil(x, y, teks, { fs = 12, anchor = "start", kelas = "jm-gf-pil" } = {}) {
  const w = teks.length * fs * 0.62 + 14, h = fs + 9, x0 = anchor === "end" ? x - w : anchor === "middle" ? x - w / 2 : x;
  return [`<rect class="${kelas}" x="${x0.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="${h / 2}"/><text class="jm-gf-pilt" x="${(x0 + w / 2).toFixed(1)}" y="${(y + h / 2 + fs * 0.35).toFixed(1)}" text-anchor="middle" font-size="${fs}">${esc(teks)}</text>`.replace(' style-x=""', ""), w];
}

/* Margin kiri selebar label sumbu Y terpanjang: angka yang terpotong terbaca sebagai angka lain. */
const kiri = (mx, d, fs) => Math.max(38, Math.ceil(fmt(mx, d).length * (fs - 1) * 0.62) + 12);

/* Kolom: items [{label, v, sorot?, tip?}]. Puncak diberi pil, sorot default = puncak. rata: garis putus-putus. */
export const kolom = (...a) => bungkus((W) => gambar_kolom(W, ...a), () => tabel_kolom(...a));
const tabel_kolom = (items, { d = 0, label = "" } = {}) => ({ judul: label, kepala: [NAMA(), NILAI()], baris: items.map((x) => [x.nama ?? x.label, angkaSel(x.v, d)]) });
function gambar_kolom(W, items, { rata = null, teksRata = "", d = 0, label = "", nilai = true } = {}) {
  const { M, fs } = ukuran(W), H = M ? 240 : 220, R = 10, T = 34, B = H - 28, n = items.length;
  const mx = Math.max(1, ...items.map((x) => x.v), rata ?? 0), L = kiri(mx, d, fs), gap = (W - L - R) / n, bw = gap * 0.68, Y = (v) => B - (v / mx) * (B - T);
  const ip = items.reduce((m, x, i) => (x.v > items[m].v ? i : m), 0), adaS = items.some((x) => x.sorot), langkah = Math.max(1, Math.ceil((n * (Math.max(1, ...items.map((x) => String(x.label).length)) * fs * 0.6 + 8)) / (W - L - R)));
  let g = [0, 0.5, 1].map((f) => `<line class="jm-gf-grid" x1="${L}" x2="${W - R}" y1="${Y(mx * f).toFixed(1)}" y2="${Y(mx * f).toFixed(1)}"/><text class="jm-gf-t2" x="${L - 6}" y="${(Y(mx * f) + 4).toFixed(1)}" text-anchor="end" font-size="${fs - 1}">${esc(fmt(mx * f, d && mx < 10 ? 1 : 0))}</text>`).join("");
  items.forEach((x, i) => {
    const px = L + i * gap + (gap - bw) / 2, y = Y(x.v), s = adaS ? x.sorot : i === ip;
    g += `<rect class="jm-gf-b${s ? " jm-gf-sorot" : ""}" x="${px.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1, B - y).toFixed(1)}" rx="${Math.min(4, bw / 3).toFixed(1)}"><title>${esc(x.tip ?? `${x.label}: ${fmt(x.v, d)}`)}</title></rect>`;
    if ((n - 1 - i) % langkah === 0) g += `<text class="jm-gf-t2" x="${(px + bw / 2).toFixed(1)}" y="${B + 16}" text-anchor="middle" font-size="${fs}">${esc(x.label)}</text>`;
    if (i === ip && !x.sorot) g += pil(px + bw / 2, y - 26, fmt(x.v, d), { fs: fs, anchor: "middle" })[0];
    else if (nilai && gap >= fmt(mx, d).length * fs * 0.6 + 4) g += `<text class="jm-gf-t1${s ? " jm-gf-tb" : ""}" x="${(px + bw / 2).toFixed(1)}" y="${(y - 6).toFixed(1)}" text-anchor="middle" font-size="${fs - 1}">${esc(fmt(x.v, d))}</text>`;
    if (x.sorot) g += pil(px + bw / 2, y - 26, fmt(x.v, d), { fs: fs, anchor: "middle" })[0];
  });
  if (rata != null) g += `<line class="jm-gf-ref" x1="${L}" x2="${W - R}" y1="${Y(rata).toFixed(1)}" y2="${Y(rata).toFixed(1)}"/><text class="jm-gf-t1" x="${L + 4}" y="${(Y(rata) - 5).toFixed(1)}" font-size="${fs - 1}">${esc(teksRata)}</text>`;
  return svg(W, H, g, label);
}

/* Batang horizontal tipis: rows [{label, v, v0?, teks?, sorot?}]; v0 = bagian dasar abu, v = bagian sorot yang ditumpuk. ref: garis putus-putus vertikal. */
export const batang = (...a) => bungkus((W) => gambar_batang(W, ...a), () => tabel_batang(...a));
const tabel_batang = (rows, { label = "" } = {}) => {
  const dasar = rows.some((r) => r.v0);
  return { judul: label, kepala: [NAMA(), ...(dasar ? [t("gf.angka.dasar")] : []), NILAI()], baris: rows.map((r) => [r.label, ...(dasar ? [fmt(r.v0 ?? 0)] : []), r.teks ?? fmt(r.v)]) };
};
function gambar_batang(W, rows, { maks, ref = null, teksRef = "", label = "" } = {}) {
  const { M, fs, L: kiri } = ukuran(W), tumpuk = rows.some((r) => r.label.length * fs * 0.58 > kiri - (r.img ? 34 : 10));
  const L = tumpuk ? 0 : kiri, rh = tumpuk ? 42 : M ? 34 : 28, R = Math.max(M ? 70 : 84, ...rows.map((r) => String(r.teks ?? fmt(r.v)).length * fs * 0.62 + 12)), T = ref != null ? 18 : 4, H = T + rows.length * rh + 4;
  const mx = maks ?? Math.max(1, ...rows.map((r) => (r.v0 ?? 0) + r.v), ref ?? 0), X = (v) => (v / mx) * (W - L - R), bt = 10;
  const ip = rows.findIndex((r) => r.sorot), s = ip < 0 ? 0 : ip;
  let g = "";
  rows.forEach((r, i) => {
    const y = T + i * rh, on = i === s, b0 = r.v0 ?? 0, ym = tumpuk ? y + 24 : y + (rh - bt) / 2, yt = tumpuk ? y + 16 : ym + bt - 1, w = r.bend ? 20 : 18, h = r.bend ? 15 : 18;
    g += `<text class="jm-gf-t1${on ? " jm-gf-tb" : ""}" x="${tumpuk ? (r.img ? w + 6 : 0) : L - 8}" y="${yt.toFixed(1)}" text-anchor="${tumpuk ? "start" : "end"}" font-size="${fs}">${esc(potong(r.label, Math.floor((W - 30) / (fs * 0.58))))}<title>${esc(r.label)}</title></text>`;
    if (r.img) g += `<image href="${esc(r.img)}" x="${tumpuk ? 0 : 2}" y="${(yt - 5 - h / 2).toFixed(1)}" width="${w}" height="${h}" preserveAspectRatio="${r.bend ? "xMidYMid slice" : "xMidYMid meet"}"/>`;
    if (b0) g += `<rect class="jm-gf-abu" x="${L}" y="${ym}" width="${X(b0).toFixed(1)}" height="${bt}" rx="2"/>`;
    g += `<rect class="${on || b0 ? "jm-gf-sorot" : "jm-gf-abu"}" x="${(L + X(b0)).toFixed(1)}" y="${ym}" width="${Math.max(1, X(r.v)).toFixed(1)}" height="${bt}" rx="2"><title>${esc(r.label)}: ${esc(r.teks ?? fmt(r.v))}</title></rect>`;
    g += `<text class="jm-gf-t1${on ? " jm-gf-tb" : ""}" x="${(L + X(b0 + r.v) + 6).toFixed(1)}" y="${(ym + bt - 1).toFixed(1)}" font-size="${fs}">${esc(r.teks ?? fmt(r.v))}</text>`;
  });
  if (ref != null) g += `<line class="jm-gf-ref" x1="${(L + X(ref)).toFixed(1)}" x2="${(L + X(ref)).toFixed(1)}" y1="${T - 4}" y2="${H}"/><text class="jm-gf-t1" x="${Math.max(30, L + X(ref)).toFixed(1)}" y="12" text-anchor="middle" font-size="${fs - 1}">${esc(teksRef)}</text>`;
  return svg(W, H, g, label);
}

/* Dumbbell: rows [{label, a, b, sorot?, tekA?, tekB?}]; titik abu = a (dulu), titik sorot = b (kini). kepA/kepB = judul kecil di atas. */
export const dumbbell = (...a) => bungkus((W) => gambar_dumbbell(W, ...a), () => tabel_dumbbell(...a));
const tabel_dumbbell = (rows, { kepA = "A", kepB = "B", d = 0, label = "" } = {}) => ({ judul: label, kepala: [NAMA(), kepA, kepB], baris: rows.map((r) => [r.label, r.tekA ?? fmt(r.a, d), r.tekB ?? fmt(r.b, d)]) });
function gambar_dumbbell(W, rows, { kepA = "", kepB = "", d = 0, label = "" } = {}) {
  const { M, fs, L } = ukuran(W), rh = M ? 34 : 30, R = 18, T = 26, H = T + rows.length * rh + 4, pad = 34;
  const mx = Math.max(1, ...rows.flatMap((r) => [r.a, r.b])), X = (v) => L + pad + (v / mx) * (W - L - R - 2 * pad);
  const ip = rows.findIndex((r) => r.sorot), s = ip < 0 ? 0 : ip;
  let g = `<circle class="jm-gf-da" cx="${L}" cy="10" r="5"/><text class="jm-gf-t2" x="${L + 10}" y="14" font-size="${fs}">${esc(kepA)}</text><circle class="jm-gf-db" cx="${L + 20 + kepA.length * fs * 0.6 + 14}" cy="10" r="5"/><text class="jm-gf-t2" x="${L + 30 + kepA.length * fs * 0.6 + 14}" y="14" font-size="${fs}">${esc(kepB)}</text>`;
  rows.forEach((r, i) => {
    const y = T + i * rh + rh / 2, on = i === s, xa = X(r.a), xb = X(r.b), kiriA = r.a <= r.b;
    g += `<text class="jm-gf-t1${on ? " jm-gf-tb" : ""}" x="${L - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="${fs}">${esc(potong(r.label, Math.floor((L - 8) / (fs * 0.56))))}<title>${esc(r.label)}</title></text>`;
    g += `<line class="jm-gf-hub${on ? " jm-gf-sorot-g" : ""}" x1="${xa.toFixed(1)}" x2="${xb.toFixed(1)}" y1="${y}" y2="${y}"/>`;
    g += `<circle class="jm-gf-da" cx="${xa.toFixed(1)}" cy="${y}" r="5"><title>${esc(r.tipA ?? `${kepA}: ${r.tekA ?? fmt(r.a, d)}`)}</title></circle><circle class="jm-gf-db${on ? "" : " jm-gf-db-lemah"}" cx="${xb.toFixed(1)}" cy="${y}" r="5.5"><title>${esc(r.tipB ?? `${kepB}: ${r.tekB ?? fmt(r.b, d)}`)}</title></circle>`;
    g += `<text class="jm-gf-t2" x="${(xa + (kiriA ? -9 : 9)).toFixed(1)}" y="${y + 4}" text-anchor="${kiriA ? "end" : "start"}" font-size="${fs - 1}">${esc(r.tekA ?? fmt(r.a, d))}</text><text class="jm-gf-t1${on ? " jm-gf-tb" : ""}" x="${(xb + (kiriA ? 9 : -9)).toFixed(1)}" y="${y + 4}" text-anchor="${kiriA ? "start" : "end"}" font-size="${fs - 1}">${esc(r.tekB ?? fmt(r.b, d))}</text>`;
  });
  return svg(W, H, g, label);
}

/* Garis waktu: labels [str], seri [{nama, v:[angka|null], sorot?}]. Seri sorot hijau, lainnya abu; label langsung di ujung kanan, titik akhir ditebalkan. */
export const garis = (...a) => bungkus((W) => gambar_garis(W, ...a), () => tabel_garis(...a));
const tabel_garis = (labels, seri, { d = 0, label = "", sel = (v) => angkaSel(v, d), satuan = "" } = {}) => ({ judul: label, kepala: [NAMA(), ...seri.map((s) => (satuan ? `${s.nama} (${satuan})` : s.nama))], baris: labels.map((l, i) => [l, ...seri.map((s) => sel(s.v[i]))]) });
function gambar_garis(W, labels, seri, { area = false, d = 0, label = "", teksAkhir = true } = {}) {
  const { M, fs } = ukuran(W), H = M ? 240 : 220, T = 14, B = H - 28, n = labels.length;
  // tepi kanan mengikuti teks ujung terpanjang supaya tidak terpotong
  const namaUjung = (s) => potong(s.nama, M ? 12 : 16);
  const R = Math.max(M ? 108 : 130, ...(teksAkhir ? seri.map((s) => (namaUjung(s).length + fmt(s.v.findLast((v) => v != null) ?? 0, d).length + 1) * fs * 0.62 + 12) : []));
  const mx = Math.max(1, ...seri.flatMap((s) => s.v.filter((x) => x != null))) * 1.1, L = kiri(mx, d, fs), X = (i) => L + (n > 1 ? (i / (n - 1)) * (W - L - R) : 0), Y = (v) => B - (v / mx) * (B - T);
  let g = [0, 1 / 3, 2 / 3, 1].map((f) => `<line class="jm-gf-grid" x1="${L}" x2="${W - R}" y1="${Y(mx * f).toFixed(1)}" y2="${Y(mx * f).toFixed(1)}"/><text class="jm-gf-t2" x="${L - 6}" y="${(Y(mx * f) + 4).toFixed(1)}" text-anchor="end" font-size="${fs - 1}">${esc(fmt(mx * f, d && mx < 10 ? 1 : 0))}</text>`).join("");
  const langkah = Math.max(1, Math.ceil(n / (M ? 5 : 8)));
  g += labels.map((l, i) => (i === n - 1 || (i % langkah === 0 && X(n - 1) - X(i) >= fs * 4) ? `<text class="jm-gf-t2" x="${X(i).toFixed(1)}" y="${B + 16}" text-anchor="${i === n - 1 && n > 1 ? "end" : "middle"}" font-size="${fs}">${esc(l)}</text>` : "")).join("");
  const adaS = seri.some((s) => s.sorot), ujung = [];
  seri.toSorted((a, b) => (adaS ? !!a.sorot - !!b.sorot : 0)).forEach((s, si, arr) => {
    const on = adaS ? !!s.sorot : si === arr.length - 1, p = s.v.map((v, i) => (v == null ? null : [X(i), Y(v), v, i])).filter(Boolean);
    if (!p.length) return;
    const pts = p.map((q) => q[0].toFixed(1) + "," + q[1].toFixed(1)).join(" "), z = p[p.length - 1];
    if (area && on) g += `<polygon class="jm-gf-area" points="${p[0][0].toFixed(1)},${B} ${pts} ${z[0].toFixed(1)},${B}"/>`;
    g += `<polyline class="${on ? "jm-gf-gar jm-gf-sorot-g" : "jm-gf-gar jm-gf-gar-abu"}" points="${pts}"/>`;
    if (p.length <= 16) g += p.map((q) => `<circle class="${on ? "jm-gf-tt" : "jm-gf-tt-abu"}" cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="2.6"><title>${esc(s.nama)}, ${esc(labels[q[3]])}: ${esc(fmt(q[2], d))}</title></circle>`).join("");
    g += `<circle class="${on ? "jm-gf-db" : "jm-gf-da"}" cx="${z[0].toFixed(1)}" cy="${z[1].toFixed(1)}" r="${on ? 5 : 4}"/>`;
    ujung.push({ y: z[1], on, teks: namaUjung(s), v: fmt(z[2], d), x: z[0] });
  });
  if (teksAkhir) {
    ujung.sort((a, b) => a.y - b.y);
    for (let i = 1; i < ujung.length; i++) if (ujung[i].y - ujung[i - 1].y < fs + 3) ujung[i].y = ujung[i - 1].y + fs + 3;
    g += ujung.map((u) => `<text class="jm-gf-t1${u.on ? " jm-gf-tb" : ""}" x="${(u.x + 10).toFixed(1)}" y="${(u.y + 4).toFixed(1)}" font-size="${fs}">${esc(u.teks)} ${esc(u.v)}</text>`).join("");
  }
  return svg(W, H, g, label);
}

/* Susun treemap "squarified": luas tiap kotak sebanding nilai dan seluruh bidang w x h terisi. Nilai kosong, nol, atau negatif tidak digambar. Murni. */
export function susunTreemap(items, w, h) {
  const sah = items.filter((x) => Number.isFinite(x.v) && x.v > 0).toSorted((a, b) => b.v - a.v);
  const total = sah.reduce((a, x) => a + x.v, 0), out = [];
  if (!total || !(w > 0) || !(h > 0)) return out;
  const sisa = sah.map((x) => ({ ...x, luas: (x.v / total) * w * h }));
  const jumlah = (r) => r.reduce((a, x) => a + x.luas, 0);
  const rasio = (r, sisi) => { const s = jumlah(r); return Math.max((sisi * sisi * r[0].luas) / (s * s), (s * s) / (sisi * sisi * r[r.length - 1].luas)); };
  let x = 0, y = 0, lebar = w, tinggi = h;
  while (sisa.length) {
    const sisi = Math.min(lebar, tinggi), baris = [sisa.shift()];
    while (sisa.length && rasio([...baris, sisa[0]], sisi) <= rasio(baris, sisi)) baris.push(sisa.shift());
    const s = jumlah(baris), tegak = lebar >= tinggi, tebal = s / sisi;
    let geser = 0;
    for (const { luas, ...it } of baris) {
      const panjang = luas / tebal;
      out.push(tegak ? { ...it, x, y: y + geser, w: tebal, h: panjang } : { ...it, x: x + geser, y, w: panjang, h: tebal });
      geser += panjang;
    }
    if (tegak) { x += tebal; lebar -= tebal; } else { y += tebal; tinggi -= tebal; }
  }
  return out;
}

/* Treemap: items [{label, v, tip?, href?}], satu satuan untuk semua. Nama lengkap dan nilai ada di <title>; label hanya di kotak yang muat.
   href (jalur internal atau https) membungkus petak dengan tautan. */
export const treemap = (...a) => bungkus((W) => gambar_treemap(W, ...a), () => tabel_treemap(...a));
const tabel_treemap = (items, { label = "", satuan = "", d = 0 } = {}) => ({ judul: label, kepala: [NAMA(), satuan ? `${NILAI()} (${satuan})` : NILAI()], baris: items.filter((x) => Number.isFinite(x.v) && x.v > 0).toSorted((a, b) => b.v - a.v).map((x) => [x.label, fmt(x.v, d)]) });
function gambar_treemap(W, items, { label = "", satuan = "", d = 0 } = {}) {
  const { M, fs } = ukuran(W), H = M ? 440 : 360;
  const g = susunTreemap(items, W, H).map((k) => {
    const nilai = `${fmt(k.v, d)} ${satuan}`.trim(), hf = Math.min(fs, (k.w - 12) / (k.label.length * 0.62)), muatNama = hf >= fs * 0.7 && k.h >= fs * 1.8; // huruf mengecil sampai 70% sebelum label dilepas
    // <path>, bukan <rect>: tip_grafik membandingkan sisi terpanjang rect, yang di treemap bukan nilai
    const isi = `<path class="jm-gf-tm" d="M${Number(k.x.toFixed(1))} ${Number(k.y.toFixed(1))}h${Number(k.w.toFixed(1))}v${Number(k.h.toFixed(1))}h-${Number(k.w.toFixed(1))}z"><title>${esc(k.tip ?? `${k.label}: ${nilai}`)}</title></path>`
      + (muatNama ? `<text class="jm-gf-tmt" x="${Number(k.x + 6)}" y="${Number(k.y + fs + 5)}" font-size="${Number(hf.toFixed(1))}">${esc(k.label)}</text>` : "")
      + (muatNama && k.h >= fs * 3.2 ? `<text class="jm-gf-tmt" x="${Number(k.x + 6)}" y="${Number(k.y + fs * 2.4 + 5)}" font-size="${Number(Math.min(fs - 1, hf).toFixed(1))}">${esc(nilai)}</text>` : "");
    return /^(\/(?!\/)|https:\/\/)/.test(k.href ?? "") ? `<a href="${esc(k.href)}" aria-label="${esc(k.tip ?? `${k.label}: ${nilai}`)}">` + isi + "</a>" : isi;
  }).join("");
  /* role="img" menyembunyikan tautan dari pembaca layar: pakai "group" bila ada petak bertautan */
  const hasil = svg(W, H, g, label);
  return g.includes("<a href=") ? hasil.replace('role="img"', 'role="group"') : hasil;
}

export const median = (a) => { const s = a.filter(Number.isFinite).toSorted((x, y) => x - y), n = s.length; return n ? (s[(n - 1) >> 1] + s[n >> 1]) / 2 : null; };
const rapi = (v) => { const p = 10 ** Math.floor(Math.log10(v)); return (Math.ceil((v / p) * 2) / 2) * p; };

/* Sebar: titik [{label, x, y, tip?}], sumbu mulai nol, garis median, `terluar` titik terjauh dari median diberi label langsung.
   Titik tanpa angka tidak digambar (pemanggil yang menyebutnya). */
export const sebar = (...a) => bungkus((W) => gambar_sebar(W, ...a), () => tabel_sebar(...a));
const tabel_sebar = (titik, { kepX = "X", kepY = "Y", d = 1, label = "" } = {}) => ({ judul: label, kepala: [NAMA(), kepX, kepY], baris: titik.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y) && p.x >= 0 && p.y >= 0).map((p) => [p.label, fmt(p.x, d), fmt(p.y, d)]) });
function gambar_sebar(W, titik, { kepX = "", kepY = "", d = 1, terluar = 6, label = "" } = {}) {
  const sah = titik.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y) && p.x >= 0 && p.y >= 0);
  if (!sah.length) return "";
  const { M, fs, ch } = ukuran(W), H = M ? 380 : 340, L = 44, R = 16, T = 26, B = H - 40;
  const mx = rapi(Math.max(1, ...sah.map((p) => p.x))), my = rapi(Math.max(1, ...sah.map((p) => p.y)));
  const X = (v) => L + (v / mx) * (W - L - R), Y = (v) => B - (v / my) * (B - T), medX = median(sah.map((p) => p.x)), medY = median(sah.map((p) => p.y));
  let g = [0, 0.5, 1].map((f) => `<line class="jm-gf-grid" x1="${L}" x2="${Number(W - R)}" y1="${Number(Y(my * f).toFixed(1))}" y2="${Number(Y(my * f).toFixed(1))}"/><text class="jm-gf-t2" x="${Number(L - 6)}" y="${Number((Y(my * f) + 4).toFixed(1))}" text-anchor="end" font-size="${Number(fs - 1)}">${esc(fmt(my * f, my < 10 ? 1 : 0))}</text><text class="jm-gf-t2" x="${Number(X(mx * f).toFixed(1))}" y="${B + 15}" text-anchor="${f === 1 ? "end" : "middle"}" font-size="${Number(fs - 1)}">${esc(fmt(mx * f, mx < 10 ? 1 : 0))}</text>`).join("");
  g += `<text class="jm-gf-t2" x="0" y="12" font-size="${Number(fs)}">${esc(kepY)}</text><text class="jm-gf-t2" x="${Number(W - R)}" y="${Number(H - 6)}" text-anchor="end" font-size="${Number(fs)}">${esc(kepX)}</text>`;
  g += `<line class="jm-gf-ref" x1="${Number(X(medX).toFixed(1))}" x2="${Number(X(medX).toFixed(1))}" y1="${T}" y2="${B}"/><line class="jm-gf-ref" x1="${L}" x2="${Number(W - R)}" y1="${Number(Y(medY).toFixed(1))}" y2="${Number(Y(medY).toFixed(1))}"/>`;
  const jauh = (p) => Math.hypot((p.x - medX) / mx, (p.y - medY) / my), luar = new Set(sah.toSorted((a, b) => jauh(b) - jauh(a)).slice(0, terluar));
  g += sah.map((p) => `<circle class="${luar.has(p) ? "jm-gf-db" : "jm-gf-da"}" cx="${Number(X(p.x).toFixed(1))}" cy="${Number(Y(p.y).toFixed(1))}" r="5"><title>${esc(p.tip ?? `${p.label}: ${fmt(p.x, d)}, ${fmt(p.y, d)}`)}</title></circle>`).join("");
  const taruh = [];
  for (const p of [...luar].sort((a, b) => Y(a.y) - Y(b.y))) {
    const teks = potong(p.label, M ? 16 : ch), w = teks.length * fs * 0.62, kanan = X(p.x) + 9 + w > W - 2, x0 = kanan ? X(p.x) - 9 - w : X(p.x) + 9;
    let y = Y(p.y) + 4;
    while (taruh.some((q) => x0 < q.x0 + q.w && q.x0 < x0 + w && Math.abs(q.y - y) < fs + 2)) y += fs + 2;
    taruh.push({ x0, w, y });
    g += `<text class="jm-gf-t1" x="${x0.toFixed(1)}" y="${y.toFixed(1)}" font-size="${Number(fs)}">${esc(teks)}</text>`;
  }
  return svg(W, H, g, label);
}

/* Linimasa (gantt): baris [{label, rentang:[{mulai, selesai, tip?}]}] dalam tahun desimal; selesai null = sampai `sampai`.
   Rentang yang masih berjalan disorot, yang sudah berakhir abu. Batang memakai <path> supaya tooltip tidak membandingkan lebarnya dengan rata-rata. */
export const gantt = (baris, opsi = {}) => bungkus((W) => gambar_gantt(W, baris, opsi), () => tabel_gantt(baris, opsi));
const tabel_gantt = (baris, { label = "" }) => ({ judul: label, kepala: [NAMA(), NILAI()], baris: baris.map((r) => [r.label, r.rentang.filter((q) => Number.isFinite(q.mulai)).map((q) => q.tip ?? `${Math.floor(q.mulai)}-${q.selesai == null ? "" : Math.floor(q.selesai)}`).join("; ")]).filter((r) => r[1]) });
function gambar_gantt(W, baris, { dari, sampai, label = "" }) {
  if (!(sampai > dari)) return "";
  const rows = baris.map((r) => ({ label: r.label, rentang: r.rentang.filter((q) => Number.isFinite(q.mulai)).map((q) => ({ ...q, a: Math.max(q.mulai, dari), b: Math.min(q.selesai ?? sampai, sampai) })).filter((q) => q.b >= q.a) })).filter((r) => r.rentang.length);
  if (!rows.length) return "";
  const { M, fs, L } = ukuran(W), rh = M ? 30 : 26, R = 14, T = 4, B = T + rows.length * rh, H = B + 22, bt = 10;
  const X = (v) => L + ((v - dari) / (sampai - dari)) * (W - L - R), awal = Math.ceil(dari), langkah = Math.max(1, Math.ceil((sampai - awal + 1) / (M ? 4 : 8)));
  let g = "";
  for (let th = awal; th <= sampai; th += langkah) g += `<line class="jm-gf-grid" x1="${Number(X(th).toFixed(1))}" x2="${Number(X(th).toFixed(1))}" y1="${T}" y2="${B}"/><text class="jm-gf-t2" x="${Number(X(th).toFixed(1))}" y="${B + 15}" text-anchor="middle" font-size="${Number(fs - 1)}">${Number(th)}</text>`;
  rows.forEach((r, i) => {
    const y = T + i * rh + (rh - bt) / 2;
    g += `<text class="jm-gf-t1" x="${Number(L - 8)}" y="${Number((y + bt - 1).toFixed(1))}" text-anchor="end" font-size="${Number(fs)}">${esc(potong(r.label, M ? 17 : 22))}<title>${esc(r.label)}</title></text>`;
    g += r.rentang.map((q) => `<path class="${q.selesai == null || q.selesai >= sampai ? "jm-gf-sorot" : "jm-gf-abu"}" d="M${Number(X(q.a).toFixed(1))} ${y.toFixed(1)}h${Number(Math.max(3, X(q.b) - X(q.a)).toFixed(1))}v${Number(bt)}h-${Number(Math.max(3, X(q.b) - X(q.a)).toFixed(1))}z"><title>${esc(q.tip ?? `${r.label}: ${Math.floor(q.mulai)}${q.selesai == null ? "" : "-" + Math.floor(q.selesai)}`)}</title></path>`).join("");
  });
  return svg(W, H, g, label);
}

/* ---------- penyiapan data grafik (murni, diuji) ---------- */

/* Treemap kapasitas /sistem: tek "" = semua (terpasang_mw), selain itu per_teknologi_mw. Nol dan kosong tidak ikut. */
export const itemKapasitas = (baris, tek = "") => (baris ?? []).map((p) => ({ kode: p.kode, label: p.nama, v: tek ? p.per_teknologi_mw?.[tek] : p.terpasang_mw?.nilai, href: `/wilayah/${p.kode}` })).filter((x) => Number.isFinite(x.v) && x.v > 0);

/* Persen desa maju + mandiri 2023 dan 2024 per provinsi (desa_energi.json): pembagi = jumlah lima status tahun itu (desa tanpa status tidak ikut).
   beda = jumlah desa berstatus kedua tahun berselisih lebih dari BATAS_BEDA_BASIS (pemekaran atau cakupan berubah): tetap digambar, ditaruh
   paling bawah, tidak dihitung di judul. ponytail: ambang 5% pilihan platform; ganti dengan daftar desa yang cocok bila IDM per desa dipanen. */
export const BATAS_BEDA_BASIS = 0.05;
const STATUS_IDM = ["mandiri", "maju", "berkembang", "tertinggal", "sangat_tertinggal"];
export function barisMandiri(baris) {
  const jml = (o) => STATUS_IDM.reduce((s, k) => s + (o?.[k] ?? 0), 0);
  const pct = (o) => (jml(o) > 0 ? (((o.mandiri ?? 0) + (o.maju ?? 0)) / jml(o)) * 100 : null);
  const semua = (baris ?? []).map((p) => { const na = jml(p.status_2023), nb = jml(p); return { label: p.provinsi, a: pct(p.status_2023), b: pct(p), na, nb, beda: Math.abs(nb - na) > na * BATAS_BEDA_BASIS, tanggal: p.tanggal_periksa }; });
  return { rows: semua.filter((r) => r.a != null && r.b != null).sort((x, y) => x.beda - y.beda || y.b - y.a - (x.b - x.a)), kosong: semua.filter((r) => r.a == null || r.b == null).map((r) => r.label) };
}

/* Sebar desa non-PLN (x) lawan desa tertinggal (y) dari desa_akses.json provinsi[]. */
export function titikDesa(provinsi) {
  const sah = (p) => Number.isFinite(p.persen_non_pln) && Number.isFinite(p.persen_tertinggal);
  const titik = (provinsi ?? []).filter(sah).map((p) => ({ label: p.nama, x: p.persen_non_pln, y: p.persen_tertinggal }));
  return { titik, kosong: (provinsi ?? []).filter((p) => !sah(p)).map((p) => p.nama), medX: median(titik.map((p) => p.x)), medY: median(titik.map((p) => p.y)) };
}
