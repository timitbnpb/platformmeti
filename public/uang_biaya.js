/* /investasi tab Biaya, subtab "Biaya per MW" (UP-07): titik per proyek menurut teknologi, pita kisaran katalog, dan garis nilai tengah
   (hanya bila ringkasan punya nilai tengah, paling sedikit 5 proyek). MWp tidak dicampur dengan MW. Tiap titik dan baris menaut ke /p/<id>.
   Angka dari /data/uang_proyek.json; tidak ada hitungan di sini. INP: saringan berubah seketika, grafik dan tabel menyusul lewat nanti(). */
import { t, angka, tanggal } from "/i18n.js";
import { esc, nanti, hantuHtml, ikon } from "/inti/umum.js";
import { exHtml, pilihHtml } from "/inti/komponen.js";
import { pilTek } from "/inti/ikon_tek.js";
import { estPil } from "/inti/bukti.js";
import { ubinHtml } from "/analisis.js";
import { legendaHtml, tabel, tipHtml } from "/info_hijau.js";
import { kelasSatuan } from "/inti/uang_rumus.js";
import { muatUang, urlAman, refHtml, labTek, jutaUsd, perMw, pilSifatHtml, alasan, BANDING } from "/uang_proyek.js";

const $ = (id) => document.getElementById(id);
const isi = $("upbIsi");
const sorot = new URLSearchParams(location.search).get("sorot") || "";
const juta = (v, d = 2) => angka(v / 1e6, { desimal: d });
const kunci = (b) => b.tek + "|" + kelasSatuan(b.satuan_mw);
const tautHtml = (b) => `<a href="/p/${esc(encodeURIComponent(b.id))}"><b>${esc(b.nama)}</b></a>`;
const sumberSel = (b) => { const u = urlAman(b.sumber); return u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(new URL(u).hostname.replace(/^www\./, ""))}</a>` : "-"; };
let U, tek = "";

/* Batas atas sumbu yang rapi (langkah 1, 2, 5 kali pangkat sepuluh), sekitar lima selang. */
function sumbu(maks) {
  const kasar = maks / 5, p = 10 ** Math.floor(Math.log10(kasar)), f = kasar / p, s = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p, n = Math.ceil(maks / s - 1e-9);
  return { atas: s * n, tick: Array.from({ length: n + 1 }, (_, i) => s * i) };
}

/* Grafik titik: satu jalur per teknologi dan satuan. Titik yang berimpit digeser tegak supaya tetap bisa ditunjuk satu per satu.
   Angka koordinat lewat Number() dan potongan SVG disambung dengan +, supaya tidak ada sisipan mentah di template. */
function grafikSvg(rows, W) {
  const per = new Map();
  for (const b of rows) per.set(kunci(b), [...(per.get(kunci(b)) || []), b]);
  const grup = [...per].map(([k, a]) => ({ k, tek: k.split("|")[0], sat: k.split("|")[1], a, r: U.ringkas.find((x) => x.tek + "|" + x.satuan === k) }));
  const L = 190, R = 24, T = 44, rh = 64, H = T + grup.length * rh + 14;
  const maks = Math.max(...rows.map((b) => b.usd_per_mw), ...grup.map((g) => U.acuan[g.tek]?.tinggi || 0));
  const { atas, tick } = sumbu(maks / 1e6), x = (v) => Math.round((L + (v / 1e6 / atas) * (W - L - R)) * 10) / 10;
  const grid = tick.map((v) => `<line class="ih-grid" x1="${Number(x(v * 1e6))}" x2="${Number(x(v * 1e6))}" y1="${Number(T - 4)}" y2="${Number(H - 14)}"/><text class="ih-lbl" x="${Number(x(v * 1e6))}" y="${Number(T - 18)}" text-anchor="middle">${esc(angka(v))}</text>`).join("");
  const jalur = grup.map((g, i) => {
    const y = T + i * rh + rh / 2, ac = U.acuan[g.tek];
    const pita = ac ? `<rect class="up-pita" x="${Number(x(ac.rendah))}" y="${Number(y - 20)}" width="${Number(x(ac.tinggi) - x(ac.rendah))}" height="40" rx="4"><title>${esc(t("up.b.tip.pita", { nama: ac.nama, a: juta(ac.rendah), b: juta(ac.tinggi) }))}</title></rect>` : "";
    const tengah = g.r?.tengah != null ? `<line class="up-tengah" x1="${Number(x(g.r.tengah))}" x2="${Number(x(g.r.tengah))}" y1="${Number(y - 26)}" y2="${Number(y + 26)}"/><text class="ih-lbl up-tengah-l" x="${Number(x(g.r.tengah))}" y="${Number(y - 30)}" text-anchor="middle">${esc(juta(g.r.tengah))}</text>` : "";
    let lalu = -99, geser = 0;
    const titik = g.a.toSorted((p, q) => p.usd_per_mw - q.usd_per_mw).map((b) => {
      const cx = x(b.usd_per_mw);
      geser = cx - lalu < 13 ? (geser <= 0 ? -geser + 9 : -geser) : 0; lalu = cx;
      const th = tipHtml(b.nama, [[t("up.u.biaya"), perMw(b)], [t("up.u.investasi"), `${jutaUsd(b.usd)}${b.tahun ? ", " + b.tahun : ""}`], ...(b.sifat ? [[t("up.c.sifat"), t("up.sf." + b.sifat)]] : []), ...(b.keadaan === "perlu-periksa" ? [[t("up.c.tanda"), t("up.periksa")]] : [])]);
      return `<a class="up-ttk${b.keadaan === "perlu-periksa" ? " up-ttk-periksa" : ""}${b.id === sorot ? " up-ttk-sorot" : ""}" href="/p/${esc(encodeURIComponent(b.id))}" data-tip="${esc(b.nama)}" data-th="${esc(th)}" aria-label="${esc(`${b.nama}, ${perMw(b)}`)}"><circle cx="${Number(cx)}" cy="${Number(y + geser)}" r="${b.id === sorot ? 8 : 6}"/></a>`;
    }).join("");
    return `<g><text class="ih-lbl ih-lbl-b" x="4" y="${Number(y - 2)}">${esc(labTek(g.tek))}</text><text class="ih-lbl" x="4" y="${Number(y + 14)}">${esc(t("up.b.jalur", { sat: g.sat, n: angka(g.a.length) }))}</text><line class="ih-grid" x1="${Number(L)}" x2="${Number(W - R)}" y1="${Number(y)}" y2="${Number(y)}"/>` + pita + tengah + titik + "</g>";
  }).join("");
  return `<svg class="ih-svg up-svg" viewBox="0 0 ${Number(W)} ${Number(H)}" role="group" aria-label="${esc(t("up.b.j"))}" focusable="false"><text class="ih-lbl" x="4" y="10">${esc(t("up.b.sumbu"))}</text>` + grid + jalur + "</svg>";
}

const ringkasTabel = (grup) => `<div class="jm-gulir"><table class="jm-tabel"><thead><tr>${["pj.c.tek", "up.c.satuan", "up.c.jumlah", "up.c.tengah", "up.c.kuartil", "up.c.katalog"].map((k, i) => `<th scope="col"${i > 1 ? ' class="jm-num"' : ""}>${esc(t(k))}</th>`).join("")}</tr></thead><tbody>${grup.map((r) => {
  const ac = U.acuan[r.tek], selHtml = (k, h, num) => `<td data-label="${esc(t(k))}"${num ? ' class="jm-num"' : ""}>` + h + "</td>";
  return `<tr>${selHtml("pj.c.tek", pilTek(r.tek))}${selHtml("up.c.satuan", esc(r.satuan))}${selHtml("up.c.jumlah", esc(angka(r.jumlah)), 1)}${selHtml("up.c.tengah", r.tengah == null ? `<span class="jm-bantu">${esc(t("up.b.kurang", { n: U.metode.min_contoh }))}</span>` : `<b>${esc(juta(r.tengah))}</b>`, 1)}${selHtml("up.c.kuartil", r.bawah == null ? "-" : esc(`${juta(r.bawah)} - ${juta(r.atas)}`), 1)}${selHtml("up.c.katalog", ac ? `${esc(`${juta(ac.rendah)} - ${juta(ac.tinggi)}`)} ${refHtml(ac.url, ac.nama)}` : `<span class="jm-bantu">${esc(t("up.kosong"))}</span>`, 1)}</tr>`;
}).join("")}</tbody></table></div>`;

function gambar() {
  const cocok = (b) => !tek || b.tek === tek;
  const rows = U.baris.filter((b) => BANDING.has(b.keadaan) && cocok(b)), tak = U.baris.filter((b) => b.investasi && !BANDING.has(b.keadaan) && cocok(b));
  const bagan = $("upbBagan");
  bagan.innerHTML = rows.length ? grafikSvg(rows, Math.max(560, bagan.clientWidth || 900)) : `<p class="jm-bantu">${esc(t("up.b.kosong"))}</p>`;
  $("upbRingkas").innerHTML = ringkasTabel(U.ringkas.filter((r) => !tek || r.tek === tek));
  tabel($("upbTabel"), { per: 10, satuan: "up.satuan", urutAwal: 4, kelasBaris: (b) => (b.id === sorot ? "up-baris-sorot" : ""), baris: rows, kolom: [
    { label: t("pj.c.nama"), v: (b) => b.nama, f: tautHtml },
    { label: t("pj.c.tek"), v: (b) => labTek(b.tek), f: (b) => pilTek(b.tek) },
    { label: t("up.c.lingkup"), num: true, v: (b) => b.mw_lingkup, f: (b) => esc(`${angka(b.mw_lingkup, { desimal: Number.isInteger(b.mw_lingkup) ? 0 : 1 })} ${b.satuan_mw || "MW"}`) },
    { label: t("up.c.investasi"), num: true, v: (b) => b.usd, f: (b) => `${esc(jutaUsd(b.usd))}${b.tahun ? ` <small class="jm-bantu">${esc(String(b.tahun))}</small>` : ""}` },
    { label: t("up.c.biaya"), num: true, v: (b) => b.usd_per_mw, f: (b) => `<b>${esc(juta(b.usd_per_mw))}</b>` },
    { label: t("up.c.sifat"), v: (b) => b.sifat || "", f: (b) => pilSifatHtml(b) || "-" },
    { label: t("up.c.tanda"), v: (b) => b.keadaan, f: (b) => (b.keadaan === "perlu-periksa" ? `<span class="jm-pil jm-pil-warn" title="${esc(alasan(b))}">${esc(t("up.periksa"))}</span>` : "-") },
    { label: t("up.c.sumber"), v: (b) => b.sumber || "", f: sumberSel },
  ] });
  $("upbTakEx").hidden = !tak.length;
  if (tak.length) tabel($("upbTak"), { per: 10, satuan: "up.satuan", urutAwal: 0, menurun: false, kelasBaris: (b) => (b.id === sorot ? "up-baris-sorot" : ""), baris: tak, kolom: [
    { label: t("pj.c.nama"), v: (b) => b.nama, f: tautHtml },
    { label: t("pj.c.tek"), v: (b) => labTek(b.tek), f: (b) => pilTek(b.tek) },
    { label: t("up.c.investasi"), num: true, v: (b) => b.usd, f: (b) => esc(b.usd == null ? "-" : jutaUsd(b.usd)) },
    { label: t("up.c.alasan"), v: (b) => b.keadaan, f: (b) => esc(alasan(b)) },
    { label: t("up.c.sumber"), v: (b) => b.sumber || "", f: sumberSel },
  ] });
}

async function mulai() {
  isi.innerHTML = hantuHtml(6);
  U = await muatUang();
  const banding = U.baris.filter((b) => BANDING.has(b.keadaan)), tengah = U.ringkas.filter((r) => r.tengah != null);
  const tekAda = [...new Set(U.baris.filter((b) => b.investasi).map((b) => b.tek))].sort((a, b) => labTek(a).localeCompare(labTek(b)));
  $("upbUbin").innerHTML = ubinHtml([
    { ikon: "proyek", nilai: angka(banding.length), satuan: "", label: t("up.b.u1"), href: "#upbTabelEx" },
    { ikon: "analisis", nilai: angka(tengah.length), satuan: "", label: t("up.b.u2"), href: "#upbRingkasEx" },
    { ikon: "info", nilai: angka(U.baris.filter((b) => b.investasi && !BANDING.has(b.keadaan)).length), satuan: "", label: t("up.b.u3"), href: "#upbTakEx" },
  ]);
  const leg = legendaHtml([{ kelas: "up-lg-ttk", label: t("up.b.lg.titik") }, { kelas: "up-lg-periksa", label: t("up.b.lg.periksa") }, { kelas: "up-lg-pita", label: t("up.b.lg.pita") }, { kelas: "up-lg-tengah", label: t("up.b.lg.tengah", { n: U.metode.min_contoh }) }]);
  const saring = `<div class="up-alat">${pilihHtml({ id: "upbTek", ikon: "proyek", label: t("pj.c.tek"), opsi: [["", t("up.semua_tek")], ...tekAda.map((k) => [k, labTek(k), "tek:" + k])] })}</div>`;
  const sb = U.baris.find((b) => b.id === sorot);
  const sorotHtml = sb ? `<p class="up-sorot">${ikon("info", 18)}<span>${esc(t("up.b.sorot"))}</span>${tautHtml(sb)}<span>${esc(sb.usd_per_mw != null ? perMw(sb) : alasan(sb) || t("up.kosong"))}</span></p>` : "";
  const catatan = `<p class="jm-bantu ih-catatan">${esc(t("up.b.catatan", { tgl: tanggal(U.dibangun_pada) }))} ${U.kurs_sumber.map((s) => refHtml(s.url, s.nama)).join(" ")}</p>`;
  isi.innerHTML = [
    exHtml({ id: "upbGrafikEx", ikon: "analisis", topik: t("up.b.ey"), judulHtml: esc(t("up.b.j")) + " " + estPil({ cara: t("up.cara") }), subHtml: esc(t("up.b.sub")), aksiHtml: saring, isiHtml: sorotHtml + '<div class="up-bagan-w">' + leg + `<div id="upbBagan" class="ih-bagan"></div></div><p class="jm-bantu up-bagan-hp">${esc(t("up.b.hp"))}</p>` + catatan }),
    exHtml({ id: "upbRingkasEx", ikon: "tabel", topik: t("up.b.ey.ringkas"), judulHtml: esc(t("up.b.ringkas.j")), subHtml: esc(t("up.b.ringkas.sub", { n: U.metode.min_contoh })), isiHtml: `<div id="upbRingkas"></div>` }),
    exHtml({ id: "upbTabelEx", ikon: "tabel", topik: t("up.b.ey.tabel"), judulHtml: esc(t("up.b.tabel.j")), subHtml: esc(t("up.b.tabel.sub")), isiHtml: `<div id="upbTabel" class="ih-tabel"></div>` }),
    exHtml({ id: "upbTakEx", ikon: "info", topik: t("up.b.ey.tak"), judulHtml: esc(t("up.b.tak.j")), subHtml: esc(t("up.b.tak.sub")), isiHtml: `<div id="upbTak" class="ih-tabel"></div>` }),
  ].join("");
  gambar();
  $("upbTek").addEventListener("change", (e) => { tek = e.target.value; nanti(gambar); }); // select berubah seketika; grafik dan tabel sesudah satu bingkai
  let lebar = innerWidth;
  addEventListener("resize", () => { if (innerWidth !== lebar && !isi.closest("[hidden]")) { lebar = innerWidth; nanti(gambar); } });
  if (sorot) nanti(() => (document.querySelector(".up-baris-sorot") || $("upbGrafikEx")).scrollIntoView({ block: "center" }));
}
await mulai();
