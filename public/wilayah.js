/* /wilayah: peta koroplet 38 provinsi + profil provinsi (?prov=XX). Data statis /data/wilayah.json. */
import { mulaiHalaman } from "/inti/kepala.js";
import { geserPanel } from "/inti/panel_geser.js";
import { unduhRegHtml } from "/inti/komponen.js";
import { nanti, esc, hantuHtml, debounce } from "/inti/umum.js";
import { t, tanggal } from "/i18n.js";
import { potensiTotal, rasioPersen } from "/inti/rasio_rumus.js";
import { exHtml } from "/inti/komponen.js";
import { aksiHtml } from "/inti/aksi_ex.js";
import { pilTek } from "/inti/ikon_tek.js";
import { batang } from "/grafik.js";
import { muatTeks, tt } from "/info_kerangka.js";
import { kapasitasPerOrang, bauranEbt, TEK_BAURAN, rentangTahun, lantai2 } from "/tertaut.js";
import { muatData, tampilGalat, sumberHtml, sumberLipat, pasangAksi, kartuHtml, batangHtml, pasangBar, temuanHtml, heroVisual, ubinHtml, pil, teksTek, teksStatus, num, saatBahasa, amanUrl } from "/analisis.js";

const $ = (id) => document.getElementById(id);
const param = new URLSearchParams(location.search).get("prov") || location.pathname.match(/^\/wilayah\/(\d{2})$/)?.[1]; /* dua alamat: ?prov=35 dan /wilayah/35 */
const paramKab = new URLSearchParams(location.search).get("kab"); /* profil kabupaten/kota: modul sendiri (wilayah_kab.js) */
const REG = new Map();
let data = null, geo = null, metrik = "terpasang", peta = null, petaSiap = false, tek = "semua";
const PEL = new Map(), CAP = new Map(); let PELMETA = null, CAPTGL = null;
const TEKS = ["surya", "bayu", "hidro", "mikrohidro", "panas_bumi", "bioenergi", "laut"], TEKIK = { panas_bumi: "panas-bumi", mikrohidro: "hidro", semua: "jaringan" };
const daftarTek = () => (tek === "semua" ? TEKS : [tek]);
const jumlah = (a) => (a.length ? a.reduce((x, y) => x + y, 0) : null);
const sumberEbt = () => ({ sumber: t(tek === "panas_bumi" ? "wl.src.heesi" : tek === "semua" ? "wl.src.gabung" : "wl.src.ruen"), tanggal: PELMETA });

const METRIK = {
  terpasang: { ambil: (p) => p.terpasang_mw?.nilai ?? null, satuan: "MW", d: 1, sumber: (p) => p.terpasang_mw, kedua: ["proyek", "ebt"] },
  ebt: { ambil: (p) => jumlah(daftarTek().map((k) => PEL.get(p.kode)?.potensi[k]?.mw).filter((v) => v != null)), satuan: "MW", d: 0, sumber: sumberEbt, kedua: ["terpasang", "proyek"] },
  sisa: { ambil: (p) => jumlah(daftarTek().map((k) => { const b = PEL.get(p.kode), a = b?.potensi[k]?.mw, c = b?.terpasang?.[k]?.mw; return a != null && c != null ? Math.max(0, a - c) : null; }).filter((v) => v != null)), satuan: "MW", d: 0, sumber: sumberEbt, kedua: ["ebt", "terpasang"] },
  /* F65-112: terpasang (HEESI) dibagi jumlah potensi semua teknologi (sama dengan /banding); potensi kosong = tanpa angka, tidak dipotong di 100 */
  pakai: { ambil: (p) => rasioPersen(p.terpasang_mw?.nilai ?? null, potensiTotal(PEL.get(p.kode)?.potensi)), satuan: "%", d: 1, sumber: () => ({ sumber: t("wl.src.gabung"), tanggal: PELMETA }), kedua: ["terpasang", "ebt"] },
  proyek: { ambil: (p) => p.jumlah_proyek, satuan: "", d: 0, sumber: () => null, kedua: ["terpasang", "ebt"] },
  capaian: { ambil: (p) => CAP.get(p.kode)?.rasio_persen ?? null, satuan: "%", d: 0, sumber: (p) => (CAP.has(p.kode) ? { sumber: t("wl.sumber_capaian"), tanggal: CAPTGL } : null), kedua: ["terpasang", "rued"] },
  rued: { ambil: (p) => (p.rued.perda ? 1 : null), satuan: "", d: 0, sumber: (p) => (p.rued.perda ? { sumber: t("wl.sumber_rued"), url: p.rued.url, tanggal: p.rued.tanggal } : null), kedua: ["terpasang", "proyek"] },
};
const nilaiTeks = (m, p) => {
  if (m === "rued") return p.rued.perda ? t("wl.rued_ada", { perda: p.rued.perda }) : t("an.tanpa_data");
  const v = METRIK[m].ambil(p);
  return v === null ? t("an.tanpa_data") : `${num(v, METRIK[m].d)}${METRIK[m].satuan ? " " + METRIK[m].satuan : ""}`;
};
/* SATU ikon info di kepala: semua sumber peta + tautan cara menghitung (/metode#peta-wilayah) */
const infoSumber = () => {
  const tg = data.dibangun_pada, B = data.baris;
  return sumberLipat([B.find((p) => p.terpasang_mw)?.terpasang_mw, { sumber: t("wl.src.gabung"), tanggal: PELMETA || tg }, { sumber: t("wl.sumber_proyek"), tanggal: tg }, { sumber: t("wl.sumber_rued"), url: B.find((p) => p.rued.url)?.rued.url, tanggal: B.find((p) => p.rued.tanggal)?.rued.tanggal || tg }, CAP.size && { sumber: t("wl.sumber_capaian"), tanggal: CAPTGL || tg }], `<span><a href="/metode#peta-wilayah">${esc(t("wl.cara_link"))}</a></span>`);
};
const urutM = (m) => data.baris.toSorted((a, b) => (METRIK[m].ambil(b) ?? -1) - (METRIK[m].ambil(a) ?? -1) || a.nama.localeCompare(b.nama));
const berdata = (m) => data.baris.filter((p) => METRIK[m].ambil(p) !== null);
const peringkat = (m, p) => urutM(m).findIndex((x) => x.kode === p.kode) + 1;
const hlHtml = (kunci, v, sorot) => esc(t(kunci, { ...v, hl: "\u0001" + String(sorot).replace(/(\d) (?=(?:[KMG]Wp?|%)$)/, "$1\u00a0") + "\u0002" })).replace("\u0001", '<span class="jm-hl">').replace("\u0002", "</span>");
const lambang = (p, u = 24) => `<img class="jm-wl-lb" src="/img/provinsi/${esc(p.kode)}.png" width="${u}" height="${u}" alt="" loading="lazy" decoding="async">`;

/* ---------- daftar ---------- */

function jawab() {
  const urut = [...data.baris].filter((p) => p.terpasang_mw).sort((a, b) => b.terpasang_mw.nilai - a.terpasang_mw.nilai), a = urut[0];
  const tot = urut.reduce((x, p) => x + p.terpasang_mw.nilai, 0), rued = data.baris.filter((p) => p.rued.perda).length;
  $("jawab").textContent = t("wl.kh.lead");
  $("ubin").innerHTML = ubinHtml([
    { ikon: "analisis", nilai: num(a.terpasang_mw.nilai, 0), satuan: "MW", label: t("wl.kh.u1", { nama: a.nama }), href: "#peta" },
    { ikon: "regulasi", nilai: num(rued), satuan: t("wl.kh.u2s", { n: data.baris.length }), label: t("wl.kh.u2"), href: "#urutan" },
    { ikon: "peta", nilai: num((a.terpasang_mw.nilai / tot) * 100, 0), satuan: "%", label: t("wl.kh.u3", { nama: a.nama }), href: "#urutan", turunan: true },
  ]);
}

function kartu() {
  const B = data.baris, tp = B.filter((p) => p.terpasang_mw), pb = B.filter((p) => p.potensi_panas_bumi);
  const jp = B.reduce((s, p) => s + p.jumlah_proyek, 0);
  $("kartu").innerHTML =
    kartuHtml({ ikon: "analisis", judul: t("wl.k.terpasang"), nilai: num(tp.reduce((s, p) => s + p.terpasang_mw.nilai, 0), 0), satuan: "MW", turunan: true, penyebut: t("wl.sub_prov", { n: tp.length, total: B.length }), sumber: sumberHtml(tp[0]?.terpasang_mw) }) +
    kartuHtml({ ikon: "peta", judul: t("wl.k.potensi"), nilai: num(pb.reduce((s, p) => s + p.potensi_panas_bumi.nilai, 0), 0), satuan: "MW", turunan: true, penyebut: t("wl.sub_panas", { n: pb.length, total: B.length }), sumber: sumberHtml(pb[0]?.potensi_panas_bumi) }) +
    kartuHtml({ ikon: "proyek", judul: t("wl.k.proyek"), nilai: num(jp), satuan: t("wl.proyek_sat"), penyebut: t("wl.tanpa_prov", { n: data.proyek_tanpa_provinsi }), sumber: sumberHtml({ sumber: t("wl.sumber_proyek"), tanggal: data.dibangun_pada }) }) +
    kartuHtml({ ikon: "regulasi", judul: t("wl.k.rued"), nilai: num(B.filter((p) => p.rued.perda).length), satuan: t("wl.prov_sat"), penyebut: t("wl.sub_prov", { n: B.filter((p) => p.rued.perda).length, total: B.length }), sumber: sumberHtml({ sumber: t("wl.sumber_rued"), tanggal: B.find((p) => p.rued.tanggal)?.rued.tanggal }) });
}

/* kelas 5 tingkat berdasar kuantil; "rued" hanya ada/tidak. Kelas tanpa anggota tidak masuk legenda. */
function kelasPeta(m) {
  const B = data.baris, v = berdata(m).map(METRIK[m].ambil).sort((a, b) => a - b), kelas = new Map();
  const q = (f) => v[Math.min(v.length - 1, Math.floor(f * v.length))], pem = m === "rued" ? [] : [q(0.2), q(0.4), q(0.6), q(0.8)];
  for (const p of B) { const x = METRIK[m].ambil(p); kelas.set(p.kode, x === null ? -1 : m === "rued" ? 4 : pem.filter((b) => x >= b).length); }
  const rentang = [];
  for (let k = 0; k < 5; k++) { const a = B.filter((p) => kelas.get(p.kode) === k).map(METRIK[m].ambil); if (a.length) rentang.push({ k, min: Math.min(...a), max: Math.max(...a), n: a.length }); }
  return { kelas, rentang };
}

function urutan() {
  const m = metrik, B = urutM(m);
  const kolNilai = m !== "rued"; // metrik RUED: kolom Perda sudah memuat nilainya
  const th = (k, s = "") => `<th class="${s}">${esc(t(k))}</th>`;
  const rr = (p) => { if (!p.rued.perda) return null; const [no, th] = p.rued.perda.split("/"), x = p.perda.find((q) => q.nomor === no && String(q.tahun) === th); return x && REG.get(x.id); };
  const perda = (p) => {
    if (!p.rued.perda) return `<span class="jm-wl-belum">${esc(t("wl.rued_belum_ada"))}</span>`;
    const r = rr(p), isi = esc(t("wl.rued_ada", { perda: p.rued.perda })), u = amanUrl(p.rued.url);
    return r ? `<a class="jm-pil jm-wl-perda" href="/regulasi?id=${encodeURIComponent(r.id)}">${isi}</a>` : u ? `<a class="jm-pil jm-wl-perda" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${isi}</a>` : `<span class="jm-pil jm-wl-perda">${isi}</span>`;
  };
  const dok = (p) => (p.rued.perda ? `<span class="jm-wl-pd">${unduhRegHtml(rr(p) || { url_sumber: p.rued.url, judul: t("wl.rued_ada", { perda: p.rued.perda }) })}</span>` : `<span class="jm-wl-belum">-</span>`);
  $("urutan").innerHTML = `<div class="jm-gulir"><table class="jm-tabel jm-wl-tabel"><colgroup><col class="jm-wl-c1"><col>${kolNilai ? '<col class="jm-wl-c3">' : ""}<col class="jm-wl-c4"><col class="jm-wl-c5"></colgroup><thead><tr><th>#</th>${th("wl.col.prov")}${kolNilai ? `<th class="jm-num">${esc(t("wl.m." + m))}</th>` : ""}${th("wl.col.rued")}${th("wl.col.dok", "jm-tengah")}</tr></thead><tbody>${B.map((p, i) => {
    const v = METRIK[m].ambil(p), lbl = (k) => esc(t(k));
    return `<tr data-href="/wilayah?prov=${esc(p.kode)}"><td data-label="#"><span class="jm-wl-no">${i + 1}</span></td><td data-label="${lbl("wl.col.prov")}"><a class="jm-wl-nama" href="/wilayah?prov=${esc(p.kode)}">${lambang(p)}<span>${esc(p.nama)}</span></a></td>${kolNilai ? `<td data-label="${esc(t("wl.col.nilai"))}" class="jm-num"><b class="jm-wl-nil">${esc(nilaiTeks(m, p))}</b></td>` : ""}<td data-label="${lbl("wl.col.rued")}">${perda(p)}</td><td data-label="${lbl("wl.col.dok")}" class="jm-tengah">${dok(p)}</td></tr>`;
  }).join("")}</tbody></table></div>`;
  pasangBar($("urutan"));
}

function legenda() {
  const m = metrik, { rentang } = kelasPeta(m), kosong = data.baris.length - berdata(m).length;
  const fmt = (v) => num(v, METRIK[m].d);
  $("lg-j").textContent = t("wl.m." + m);
  $("lg-isi").innerHTML = `<div class="jm-wl-rp"><div class="jm-wl-rp-s">${rentang.map((r) => `<span><i class="jm-wl-k${r.k}" aria-hidden="true"></i><small>${esc(m === "rued" ? t("wl.lg.ada") : fmt(r.min) + (m === "pakai" ? " %" : ""))}</small></span>`).join("")}</div>${kosong ? `<span class="jm-wl-rp-k"><i class="jm-wl-sw-kos" aria-hidden="true"></i><small>${esc(t("an.tanpa_data"))}</small></span>` : ""}</div>`;
  const pra = (m === "ebt" || m === "sisa" || m === "pakai") && daftarTek().some((k) => PEL.get("91")?.potensi[k]?.pra_pemekaran);
  const lebih = m === "pakai" && berdata(m).some((p) => METRIK[m].ambil(p) > 100);
  const kecil = m === "capaian" && CAP.get(urutM(m)[0].kode); // rasio besar bisa datang dari basis kecil
  $("lg-pita").hidden = !(pra || m === "pakai" || kecil); $("lg-pita").textContent = [m === "pakai" ? t("wl.rasio.cat") : "", lebih ? t("wl.rasio.lebih") : "", pra ? t("wl.pita.pra") : "", kecil ? t("wl.capaian.basis", { nama: urutM(m)[0].nama, ebt: num(kecil.ebt_mw, 0), total: num(kecil.total_mw, 0) }) : ""].filter(Boolean).join(" ");
  const tp = urutM(m)[0], tgt = METRIK[m].ambil(tp);
  const sumP = berdata(m).reduce((a, p) => a + METRIK[m].ambil(p), 0), top10 = urutM(m).slice(0, 10).reduce((a, p) => a + (METRIK[m].ambil(p) ?? 0), 0);
  $("j-peta").innerHTML = m === "rued" ? hlHtml("wl.j.rued", { n: data.baris.length }, num(berdata(m).length)) : hlHtml("wl.j.peta", { mj: t("wl.mj." + m), nilai: nilaiTeks(m, tp) }, tp.nama);
  $("sub-peta").innerHTML = `${esc(t("wl.sub.peta", { metrik: t("wl.m." + m), n: berdata(m).length, total: data.baris.length }))} ${pil("an.est")}`;
  const bd = berdata("pakai"), gab = rasioPersen(bd.reduce((a, p) => a + p.terpasang_mw.nilai, 0), bd.reduce((a, p) => a + potensiTotal(PEL.get(p.kode).potensi), 0));
  $("j-urut").innerHTML = m === "pakai" ? hlHtml("wl.rasio.j_urut", { n: bd.length }, gab === null ? "-" : num(gab, 1) + "%") : m === "rued" ? hlHtml("wl.j.rued", { n: data.baris.length }, num(berdata(m).length)) : m === "capaian" ? hlHtml("wl.j.capaian", { n: berdata(m).length }, num(berdata(m).filter((p) => METRIK[m].ambil(p) >= 100).length)) : hlHtml("wl.j.urut", { mj: t("wl.mj." + m) }, num((top10 / sumP) * 100, 0) + "%");
  $("sub-urut").innerHTML = `${esc(t("wl.sub.urut", { metrik: t("wl.m." + m) }))} ${pil(m === "capaian" ? "wp.cap.hip" : "an.est")}`;
  for (const id of ["aksi-peta", "aksi-urut"]) { const el = $(id); el.querySelector(".jm-an-src")?.remove(); el.insertAdjacentHTML("beforeend", infoSumber()); }
}

/* ---------- peta (SVG: tiap provinsi satu jalur yang bisa difokus) ---------- */

const W = 1000, H = 337, BAT = [[88, 6.5], [141.5, -11.5]];
const jalur = (g) => {
  const X = (lng) => ((lng - BAT[0][0]) / (BAT[1][0] - BAT[0][0])) * W, Y = (lat) => ((BAT[0][1] - lat) / (BAT[0][1] - BAT[1][1])) * H;
  let d = "";
  for (const poli of g.type === "Polygon" ? [g.coordinates] : g.coordinates) for (const ring of poli.slice(0, 1)) {
    let px = Infinity, py = Infinity, s = "", n = 0;
    for (const [lng, lat] of ring) { const x = X(lng), y = Y(lat); if (Math.hypot(x - px, y - py) < 0.8) continue; s += (n++ ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1); px = x; py = y; }
    if (n > 3) d += s + "Z";
  }
  return d;
};

/* catatan potensi RUEN yang tak bisa dialokasikan per provinsi: kelompok wilayah, induk sebelum pemekaran */
function catatTip(p) {
  if (metrik !== "ebt" && metrik !== "sisa") return "";
  const b = PEL.get(p.kode), baris = [];
  for (const k of daftarTek()) {
    const c = b?.potensi[k]; if (!c) continue;
    const tk = t("wl.tek." + k);
    if (c.pra_pemekaran) baris.push(t("wl.cat.pra", { tek: tk }));
    else if (c.mw == null && c.induk_mw != null) baris.push(t("wl.cat.ind", { tek: tk, induk: data.baris.find((x) => x.kode === c.induk_kode)?.nama || "" , mw: num(c.induk_mw, 0) }));
    else if (c.mw == null && c.kelompok_mw != null) baris.push(t("wl.cat.kel", { tek: tk, mw: num(c.kelompok_mw, 0), grup: (c.kelompok || []).join(", ") || "-" }));
  }
  return baris.length ? `<small class="jm-wl-cat">${baris.slice(0, 3).map(esc).join("<br>")}</small>` : "";
}

function tipHtml(p) {
  const m = metrik, kd = METRIK[m].kedua.map((k) => `<li><span>${esc(t("wl.m." + k))}</span><b>${esc(nilaiTeks(k, p))}</b></li>`).join("");
  const rk = METRIK[m].ambil(p) === null ? esc(t("an.tanpa_data")) : esc(t("wl.peringkat", { r: peringkat(m, p), n: data.baris.length }));
  return `<header>${lambang(p, 36)}<div><strong>${esc(p.nama)}</strong><small>${rk}</small></div></header><p><span>${esc(t("wl.m." + m))}</span><b>${esc(nilaiTeks(m, p))}</b></p><ul>${kd}</ul>${catatTip(p)}<small class="jm-wl-ajak">${esc(t("wl.tip.klik"))}</small>`;
}

function tampilTip(p, x, y) {
  const tip = $("tip");
  tip.innerHTML = tipHtml(p);
  tip.hidden = false;
  const b = $("peta").parentElement.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
  tip.style.left = Math.max(8, Math.min(b.width - tw - 8, x + 14)) + "px";
  tip.style.top = Math.max(8, Math.min(b.height - th - 8, y + 14)) + "px";
}

function warnai() {
  const svg = $("peta").querySelector("svg");
  if (!svg) return;
  const { kelas } = kelasPeta(metrik);
  for (const pa of svg.querySelectorAll("path[data-k]")) {
    const p = data.baris.find((x) => x.kode === pa.dataset.k), k = kelas.get(pa.dataset.k);
    pa.setAttribute("class", "jm-wl-p " + (k < 0 ? "jm-wl-kos-p" : "jm-wl-k" + k));
    pa.setAttribute("aria-label", `${p.nama}: ${t("wl.m." + metrik)}, ${nilaiTeks(metrik, p)}`);
  }
  // kotak peta menyesuaikan bentuk wadah (tepi ke tepi), daratan di tengah-bawah
  const rc = svg.getBoundingClientRect(), asp = (rc.width || 1200) / (rc.height || 620), vh = Math.max(H, W / asp);
  svg.setAttribute("viewBox", `0 ${((H - vh) / 2 - vh * 0.04).toFixed(1)} ${W} ${vh.toFixed(1)}`);
  const s = (rc.width || 1200) / W; // piksel per satuan
  const g = svg.querySelector(".jm-wl-lbl"), ns = "http://www.w3.org/2000/svg", el = (n, a) => { const e = document.createElementNS(ns, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
  g.replaceChildren();
  const dipakai = [{ x: W - 340 / s, y: -1e4, w: 340 / s, h: 1e4 + 340 / s }]; // panel peringkat di kanan atas
  for (const p of urutM(metrik).slice(0, metrik === "rued" ? 0 : 5)) {
    const pa = svg.querySelector(`path[data-k="${p.kode}"]`), bb = pa.getBBox(), cx = bb.x + bb.width / 2, cy = bb.y + bb.height / 2;
    const nm = p.nama, vl = nilaiTeks(metrik, p), iw = 16 / s, w = (Math.max(nm.length * 5.8, vl.length * 6.4) + 6) / s + iw, h = 26 / s;
    const kand = [];
    for (const jar of [10, 26, 46, 72, 100]) for (const a of [90, 270, 0, 180, 45, 315, 135, 225]) {
      const r = (a * Math.PI) / 180, ax = cx + (Math.cos(r) * jar) / s, ay = cy - (Math.sin(r) * jar) / s;
      kand.push({ x: Math.cos(r) > 0.3 ? ax : Math.cos(r) < -0.3 ? ax - w : ax - w / 2, y: Math.sin(r) > 0.3 ? ay - h : Math.sin(r) < -0.3 ? ay : ay - h / 2, w, h, jar });
    }
    const tb = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    const k = kand.find((c) => !dipakai.some((o) => tb(c, o))) || kand[0];
    dipakai.push(k);
    if (k.jar > 10) g.append(el("line", { class: "jm-wl-gl", x1: cx.toFixed(1), y1: cy.toFixed(1), x2: Math.max(k.x, Math.min(k.x + w, cx)).toFixed(1), y2: Math.max(k.y, Math.min(k.y + h, cy)).toFixed(1) }));
    const hw = (2.5 / s).toFixed(2), t1 = el("text", { class: "jm-wl-lt", x: (k.x + 3 / s + iw).toFixed(1), y: (k.y + 10 / s).toFixed(1), "font-size": (10.5 / s).toFixed(2), "stroke-width": hw }), t2 = el("text", { class: "jm-wl-lv", x: (k.x + 3 / s + iw).toFixed(1), y: (k.y + 22 / s).toFixed(1), "font-size": (11 / s).toFixed(2), "stroke-width": hw });
    t1.textContent = nm; t2.textContent = vl; t1.style.fontSize = (10.5 / s).toFixed(2) + "px"; t2.style.fontSize = (11 / s).toFixed(2) + "px";
    g.append(el("image", { href: `/img/provinsi/${p.kode}.png`, x: (k.x + 2 / s).toFixed(1), y: (k.y + 4 / s).toFixed(1), width: (14 / s).toFixed(2), height: (14 / s).toFixed(2) }), el("circle", { class: "jm-wl-gd", cx: cx.toFixed(1), cy: cy.toFixed(1), r: (2.6 / s).toFixed(2) }), t1, t2);
  }
  peringkatPanel();
}

function peringkatPanel() {
  const m = metrik, B = urutM(m).filter((p) => METRIK[m].ambil(p) !== null).slice(0, 10);
  $("pr-isi").innerHTML = `<ol>${B.map((p, i) => `<li data-k="${esc(p.kode)}" tabindex="0"><span class="jm-wl-no">${i + 1}</span>${lambang(p, 18)}<span class="jm-wl-pn">${esc(p.nama)}</span><b>${esc(nilaiTeks(m, p))}</b></li>`).join("")}</ol>`;
}

async function bukaPeta() {
  try { geo = await (await fetch("/geo/provinsi.json", { credentials: "same-origin" })).json(); }
  catch (e) { $("peta").innerHTML = `<p class="jm-bantu">${esc(t("wl.peta_gagal"))}</p>`; return; }
  const nama = new Map(data.baris.map((p) => [p.kode, p]));
  const paths = geo.features.filter((f) => nama.has(f.properties.kode)).map((f) => `<path tabindex="0" role="link" data-k="${esc(f.properties.kode)}" d="${jalur(f.geometry)}"/>`).join("");
  $("peta").innerHTML = `<svg class="jm-wl-svg" viewBox="0 0 ${W} ${H}" focusable="false"><defs><pattern id="wl-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" class="jm-wl-hb"/><line x1="0" y1="0" x2="0" y2="7" class="jm-wl-hg"/></pattern><filter id="wl-bayang" x="-5%" y="-5%" width="110%" height="115%"><feDropShadow dx="0" dy="3" stdDeviation="3" class="jm-wl-fds"/></filter></defs><g class="jm-wl-prov" filter="url(#wl-bayang)">${paths}</g><path class="jm-wl-sorot" d="" aria-hidden="true"/><g class="jm-wl-lbl" aria-hidden="true"></g></svg>`;
  const svg = $("peta").querySelector("svg"), sorot = svg.querySelector(".jm-wl-sorot"), tip = $("tip");
  const naik = (pa) => { sorot.setAttribute("d", pa ? pa.getAttribute("d") : ""); for (const li of $("peringkat").querySelectorAll("li")) li.classList.toggle("jm-wl-aktif", !!pa && li.dataset.k === pa.dataset.k); };
  const bingkai = () => $("peta").parentElement.getBoundingClientRect();
  const dipa = (k) => svg.querySelector(`path[data-k="${k}"]`);
  svg.addEventListener("mousemove", (e) => {
    const pa = e.target.closest("path[data-k]");
    if (!pa) { naik(null); tip.hidden = true; return; }
    naik(pa); const b = bingkai(); tampilTip(nama.get(pa.dataset.k), e.clientX - b.left, e.clientY - b.top);
  });
  svg.addEventListener("mouseover", (e) => { const pa = e.target.closest("path[data-k]"); if (pa && e.isTrusted === false) { naik(pa); const bb = pa.getBoundingClientRect(), b = bingkai(); tampilTip(nama.get(pa.dataset.k), bb.left - b.left + bb.width / 2, bb.top - b.top + bb.height / 2); } });
  svg.addEventListener("mouseleave", () => { naik(null); tip.hidden = true; });
  svg.addEventListener("focusin", (e) => { const pa = e.target.closest("path[data-k]"); if (!pa) return; naik(pa); const bb = pa.getBoundingClientRect(), b = bingkai(); tampilTip(nama.get(pa.dataset.k), bb.left - b.left + bb.width / 2, bb.top - b.top + bb.height / 2); });
  svg.addEventListener("focusout", () => { naik(null); tip.hidden = true; });
  const buka = (k) => k && location.assign(`/wilayah?prov=${encodeURIComponent(k)}`);
  svg.addEventListener("click", (e) => buka(e.target.closest("path[data-k]")?.dataset.k));
  svg.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); buka(e.target.closest("path[data-k]")?.dataset.k); } });
  // panel peringkat: sorot dua arah
  const pr = $("peringkat");
  pr.addEventListener("mouseover", (e) => { const li = e.target.closest("li[data-k]"); if (li) naik(dipa(li.dataset.k)); });
  pr.addEventListener("mouseleave", () => naik(null));
  pr.addEventListener("click", (e) => buka(e.target.closest("li[data-k]")?.dataset.k));
  pr.addEventListener("keydown", (e) => { if (e.key === "Enter") buka(e.target.closest("li[data-k]")?.dataset.k); });
  if (innerWidth >= 900) for (const [id, k] of [["peringkat", "peringkat"], ["legenda", "legenda"]]) geserPanel($(id), { kunci: k });
  petaSiap = true;
  warnai();
  new ResizeObserver(debounce(warnai, 150)).observe($("peta"));
}

function pasangSakelar() {
  const seg = document.querySelector(".jm-wl-seg"); // F65-112: segmen ketujuh ditambah dari JS; span ber-data-i18n supaya ikut ganti bahasa
  if (!seg.querySelector('[data-m="pakai"]')) seg.querySelector('[data-m="sisa"]').insertAdjacentHTML("afterend", `<button type="button" role="tab" data-m="pakai" aria-selected="false"><svg class="jm-ik" width="18" height="18" aria-hidden="true" focusable="false"><use href="/img/ikon.svg#i-tingkat"/></svg><span data-i18n="wl.m.pakai">${esc(t("wl.m.pakai"))}</span></button>`);
  $("tek").addEventListener("change", () => { tek = $("tek").value; nanti(() => { warnai(); legenda(); urutan(); }); });
  $("urutan").addEventListener("click", (e) => { const tr = e.target.closest("tr[data-href]"); if (tr && !e.target.closest("a")) location.assign(tr.dataset.href); });
  document.querySelector(".jm-wl-seg").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-m]");
    if (!b || b.dataset.m === metrik) return;
    for (const x of b.parentElement.children) x.setAttribute("aria-selected", String(x === b)); // chrome urgent
    metrik = b.dataset.m;
    if (metrik === "pakai" && tek !== "semua") { tek = "semua"; $("tek").value = "semua"; } // rasio memakai jumlah semua teknologi
    const adaTek = metrik === "ebt" || metrik === "sisa";
    $("tek-baris").hidden = !adaTek; b.closest(".jm-wl-bingkai").classList.toggle("jm-wl-ada-tek", adaTek);
    nanti(() => { warnai(); legenda(); urutan(); });
  });
}

function caraDaftar() {
  $("cara").innerHTML = `<p>${esc(t("wl.cara1"))}</p><p>${esc(t("wl.cara2"))}</p><p>${pil("an.est")} ${esc(t("wl.cara3"))}</p>`;
  $("kutip").textContent = t("wl.kutip", { tanggal: tanggal(data.dibangun_pada, { gaya: "panjang" }) });
}

/* ---------- tiga grafik lintas provinsi: data dimuat saat mendekati layar ---------- */

let FIG = null;
/* total MW di luar ujung batang 100% (CSSOM): sisakan ruang di kanan trek dan sumbu */
function nilaiDiLuar(akar) {
  for (const e of akar.querySelectorAll(".jm-bar-trek,.jm-bar-axis")) e.style.marginRight = "96px";
  for (const e of akar.querySelectorAll(".jm-bar-val")) { e.classList.remove("jm-bar-in"); e.style.right = "auto"; e.style.left = "calc(100% + 8px)"; }
}
/* di ponsel kolom label batang() sempit: singkat awalan nama provinsi */
const namaPendek = (n) => (innerWidth < 640 ? n.replace(/^(Kalimantan|Sumatera|Sulawesi) /, (m) => m.slice(0, 3) + ". ").replace(/^Kepulauan /, "Kep. ").replace(/^Nusa Tenggara /, "NT ") : n);
const figur = (id, ikon, ey, judulHtml, sub, sumber, isiHtml) => { $(id).outerHTML = exHtml({ id, ikon, topik: t(ey), judulHtml, subHtml: sub, aksiHtml: aksiHtml() + sumber, isiHtml }); };

function figPerOrang() {
  const D = FIG.kl, r = kapasitasPerOrang(D.baris), top = r.rows[0]; if (!top) return;
  const w = (v) => num(v, v < 100 ? 1 : 0) + " W", thKap = rentangTahun(D.baris, "kapasitas_tahun"), thPend = rentangTahun(D.baris, "penduduk_tahun"), src = D.sumber[0];
  figur("f-orang", "orang", "wpr.orang.ey", hlHtml("wpr.orang.j", { nama: top.nama, nas: w(r.acuan) }, w(top.w)),
    `${esc(t("wpr.orang.sub", { a: thKap, b: thPend, n: r.rows.length, total: data.baris.length }))} ${pil("an.est")}`,
    sumberLipat([{ sumber: src.judul, url: src.url, tahun: src.tahun, tanggal: D.meta.diperbarui }, { sumber: tt("wil.penduduk"), url: data.baris[0]?.identitas?.penduduk_sumber?.url, tahun: thPend, tanggal: data.baris[0]?.identitas?.penduduk_sumber?.tanggal }]),
    batang(r.rows.map((x) => ({ label: namaPendek(x.nama), v: x.w, teks: w(x.w) })), { ref: r.acuan, teksRef: t("wpr.orang.ref", { v: w(r.acuan) }), label: t("wpr.orang.ey") }));
}

const legendaTekHtml = () => TEK_BAURAN.map((k) => pilTek(k)).join(" ");
function figBauran() {
  const r = bauranEbt(data.baris), nas = TEK_BAURAN.map((k) => [k, r.rows.reduce((a, x) => a + x.bagian.find((b) => b.tek === k).mw, 0)]).sort((a, b) => b[1] - a[1]);
  const total = nas.reduce((a, x) => a + x[1], 0); if (!total) return;
  const nm = (k) => t("an.tek." + k), rinci = (x) => x.bagian.filter((b) => b.mw > 0).map((b) => `${nm(b.tek)} ${num(b.persen, 1)}%`).join(", ");
  const s = data.baris.find((p) => p.terpasang_mw)?.terpasang_mw;
  figur("f-bauran", "analisis", "wpr.bauran.ey", hlHtml("wpr.bauran.j", { tek: nm(nas[0][0]), mw: num(total, 0) }, num((nas[0][1] / total) * 100, 0) + "%"),
    esc(t("wpr.bauran.sub", { tahun: s?.tahun ?? "-", n: r.rows.length, total: data.baris.length })), sumberHtml(s),
    `<p class="jm-wp-pil">${legendaTekHtml()}</p>` + batangHtml(r.rows.map((x) => ({ label: x.nama, bagian: x.bagian.map((b) => ({ nilai: lantai2(b.persen), kelas: "jm-tek-" + b.tek })), teks: num(x.total, 1) + " MW" })), { maks: 100, satuan: "%", label: t("wpr.bauran.ey") }));
  const akar = $("f-bauran");
  akar.querySelectorAll(".jm-batang>li:not(.jm-bar-ax)").forEach((li, i) => { li.title = `${r.rows[i].nama}: ${rinci(r.rows[i])}`; });
  for (const e of akar.querySelectorAll(".jm-bar-trek i")) e.style.background = "var(--tk)";
  pasangBar(akar); nilaiDiLuar(akar);
}

function figEmisi() {
  const D = FIG.em, B = D.baris; if (!B.length) return;
  const jt = (v) => t("wpr.emisi.juta", { n: num(v / 1e6, v < 1e6 ? 2 : 1) }), tot = B.reduce((a, x) => a + x.total_tco2e, 0);
  figur("f-emisi", "industri", "wpr.emisi.ey", hlHtml("wpr.emisi.j", { nama: B[0].nama, p: num((B[0].total_tco2e / tot) * 100, 0) }, jt(B[0].total_tco2e)),
    esc(t("wpr.emisi.sub", { tahun: D.tahun, n: B.length, total: D.jumlah_provinsi })), sumberHtml({ sumber: `${D.sumber}, ${D.lisensi}`, url: D.url, tahun: D.tahun, tanggal: D.tanggal }),
    batangHtml(B.map((x) => ({ label: x.nama, labelHtml: `<a href="/wilayah?prov=${encodeURIComponent(x.kode)}">${esc(x.nama)}</a>`, bagian: [{ nilai: x.total_tco2e / 1e6, kelas: "jm-an-b1" }], teks: jt(x.total_tco2e) })), { label: t("wpr.emisi.ey") }));
  pasangBar($("f-emisi"));
}

function gambarFigur() {
  if (!FIG) return;
  if (FIG.kl) figPerOrang();
  figBauran();
  if (FIG.em) figEmisi();
}

function pasangFigur() {
  const ids = ["f-orang", "f-bauran", "f-emisi"];
  const lahan = new IntersectionObserver(async (e) => {
    if (!e.some((x) => x.isIntersecting)) return;
    lahan.disconnect();
    try { await (await import("/wilayah_tumpang.js")).figTumpang("f-tumpang"); } catch { $("f-tumpang")?.remove(); }
  }, { rootMargin: "600px" });
  lahan.observe($("f-tumpang"));
  for (const id of ids) $(id).innerHTML = hantuHtml(3);
  const obs = new IntersectionObserver(async (e) => {
    if (!e.some((x) => x.isIntersecting)) return;
    obs.disconnect();
    await muatTeks("wilayah").catch(() => {});
    const [kl, em] = await Promise.all(["kelistrikan.json", "emisi_peringkat.json"].map((n) => muatData(n).catch(() => null)));
    FIG = { kl, em };
    gambarFigur();
    if (!kl) $("f-orang").remove();
    if (!em) $("f-emisi").remove();
  }, { rootMargin: "600px" });
  for (const id of ids) obs.observe($(id));
}

/* ---------- profil: modul sendiri (wilayah_profil.js), dimuat hanya bila ?prov= ---------- */

const profil = async (p) => (await import("/wilayah_profil.js")).profilProvinsi(p, data, $);

/* ---------- mulai ---------- */

function gambar() {
  if (param) {
    const p = data.baris.find((x) => x.kode === param);
    $("daftar").hidden = true; $("profil").hidden = false;
    if (!p) { $("profil-isi").innerHTML = `<div class="jm-kosong"><p>${esc(t("wl.tidak_ada"))}</p></div>`; return; }
    profil(p);
  } else {
    $("daftar").hidden = false; $("profil").hidden = true;
    jawab(); kartu(); legenda(); urutan(); caraDaftar(); warnai(); gambarFigur();
  }
}

async function mulai() {
  await mulaiHalaman();
  if (paramKab) return (await import("/wilayah_kab.js")).profilKabkota(paramKab, $);
  $("kartu") && ($("kartu").innerHTML = hantuHtml(2));
  try { data = await muatData("wilayah.json"); } catch (e) { tampilGalat($(param ? "profil-isi" : "kartu"), mulai); if (param) { $("daftar").hidden = true; $("profil").hidden = false; } return; }
  try { for (const r of (await muatData("regulasi.json")).baris) REG.set(r.id, r); } catch (e) { /* tanpa naskah: tautan sumber saja */ }
  try { const pl = await muatData("peluang.json"); PELMETA = pl.meta.diperbarui; for (const b of pl.baris) PEL.set(b.kode, b); } catch (e) { /* tanpa peluang: segmen EBT kosong */ }
  try { const cp = await muatData("rued_capaian.json"); CAPTGL = cp.dibangun_pada; for (const b of cp.baris) CAP.set(b.kode, b); } catch (e) { /* tanpa capaian: segmen kosong */ }
  if (!param) pasangAksi(["aksi-urut"]);
  gambar();
  saatBahasa(gambar);
  if (!param) { pasangSakelar(); nanti(bukaPeta); pasangFigur(); }
}
mulai();
