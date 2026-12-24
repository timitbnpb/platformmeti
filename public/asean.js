/* /asean: 10 negara ASEAN, empat metrik, bauran listrik per sumber, tren 10 tahun, Indonesia disorot. Data statis /data/asean.json dan asean_energi.json. */
import { mulaiHalaman } from "/inti/kepala.js";
import { nanti, esc, hantuHtml, ikon } from "/inti/umum.js";
import { t, tanggal } from "/i18n.js";
import { pasangProfil } from "/asean_profil.js";
import { pasangBanding } from "/asean_banding.js";
import { bauranAsean, SUMBER_LISTRIK } from "/asean_banding_hitung.js";
import { muatData, tampilGalat, pasangAksi, sumberHtml, kartuHtml, batangHtml, pasangBar, temuanHtml, heroVisual, ubinHtml, pil, num, saatBahasa } from "/analisis.js";

const $ = (id) => document.getElementById(id);
let d = null, energi = null, metrik = "bauran", pilih = null, profil = null;
const M = {
  bauran: { nilai: "bauran_persen", tren: "tren_bauran", satuan: "%", d: 1, sumber: "bauran" },
  kapasitas: { nilai: "kapasitas_ebt_mw", tren: "tren_kapasitas", satuan: "MW", d: 0, sumber: "kapasitas" },
  akses: { nilai: "akses_persen", tren: "tren_akses", satuan: "%", d: 1, sumber: "akses" },
  karbon: { nilai: "karbon", satuan: "gCO2/kWh", d: 0 }, // tanpa tren
};
const sumberEnergiHtml = () => sumberHtml({ sumber: energi.sumber.bauran.sumber, url: energi.sumber.bauran.url, tanggal: energi.tanggal_ambil });
const namaM = (m) => (m === "karbon" ? t("arg.karbon.tab") : t("as.m." + m));
const sumber = (m) => { if (m === "karbon") return sumberEnergiHtml(); const s = d.sumber[M[m].sumber]; return sumberHtml({ sumber: s.sumber, halaman: s.keterangan, url: s.url, tanggal: s.tanggal }); };
const ISO2 = { IDN: "id", VNM: "vn", PHL: "ph", THA: "th", MYS: "my", SGP: "sg", LAO: "la", KHM: "kh", MMR: "mm", BRN: "bn", TLS: "tl" };
const bendera = (n, u = 20) => `<img class="jm-bd${u > 20 ? " jm-bd-b" : ""}" src="/img/bendera/${ISO2[n.iso3]}.svg" width="${u}" height="${Math.round(u * 0.75)}" alt="" loading="lazy">`;
const ISO_URUT = Object.keys(ISO2);
const benderaHtml = (n) => bendera(n);
const namaN = (n) => t("as.n." + n.iso3);
const nilaiN = (n, m) => n[M[m].nilai]?.nilai ?? null;
const urutan = (m) => d.baris.filter((n) => nilaiN(n, m) !== null).sort((a, b) => nilaiN(b, m) - nilaiN(a, m));
const peringkat = (m) => urutan(m).findIndex((n) => n.iso3 === "IDN") + 1;
const idn = () => d.baris.find((n) => n.iso3 === "IDN");

function jawab() {
  const i = idn();
  $("jawab").textContent = t("as.kh.lead");
  $("ubin").innerHTML = ubinHtml([
    { ikon: "analisis", ikonHtml: bendera(idn(), 32), nilai: `${peringkat("bauran")}/${urutan("bauran").length}`, label: t("as.kh.u1"), href: "#h-band" },
    { ikon: "peta", nilai: num(nilaiN(i, "bauran"), 1), satuan: "%", label: t("as.kh.u2"), href: "#h-band" },
    { ikon: "status", nilai: `${peringkat("kapasitas")}/${urutan("kapasitas").length}`, label: t("as.kh.u3"), href: "#h-tren" },
  ]);
}

function kartu() {
  const i = idn();
  $("kartu").innerHTML = ["bauran", "kapasitas", "akses"].map((m) => kartuHtml({
    ikonHtml: bendera(i, 32), ikon: { bauran: "analisis", kapasitas: "tabel", akses: "status" }[m], judul: t("as.k." + m), nilai: num(nilaiN(i, m), M[m].d), satuan: M[m].satuan,
    penyebut: t("as.peringkat", { r: peringkat(m), n: urutan(m).length }) + " | " + t("as.tahun", { tahun: i[M[m].nilai].tahun }), sumber: sumber(m),
  })).join("");
}

function band() {
  const m = metrik, ada = urutan(m), tanpa = d.baris.filter((n) => nilaiN(n, m) === null), i = idn();
  const isian = { metrik: namaM(m), r: peringkat(m), n: ada.length, v: num(nilaiN(i, m), M[m].d) + " " + M[m].satuan };
  $("temuan-band").innerHTML = temuanHtml(m === "karbon" ? t("arg.karbon.judul", isian) : t("as.t.band", isian), true);
  const baris = [...ada, ...tanpa].map((n) => {
    const v = nilaiN(n, m);
    return { id: n.iso3, pilih: pilih === n.iso3, label: namaN(n), labelHtml: `${bendera(n, n.iso3 === "IDN" ? 32 : 20)}<span>${esc(namaN(n))}${n[M[m].nilai]?.tahun ? ` <small class="jm-bantu">${esc(n[M[m].nilai].tahun)}</small>` : ""}</span>`, sorot: n.iso3 === "IDN", bagian: [{ nilai: v ?? 0, kelas: n.iso3 === "IDN" ? "jm-an-id" : "jm-an-c" + (1 + ISO_URUT.indexOf(n.iso3) % 4) }], teks: v === null ? t("an.tanpa_data") : `${num(v, M[m].d)} ${M[m].satuan} (${n[M[m].nilai].tahun})` };
  });
  const campur = new Set(ada.map((n) => n[M[m].nilai]?.tahun).filter(Boolean)).size > 1;
  $("grafik-band").innerHTML = batangHtml(baris, { label: namaM(m), aksi: true, satuan: M[m].satuan }) + (campur ? `<p class="jm-bantu">${esc(t("as.tahun_campur"))}</p>` : "") + sumber(m);
  pasangBar($("grafik-band"));
  for (const b of $("grafik-band").querySelectorAll("button[data-id]")) { b.setAttribute("aria-haspopup", "dialog"); b.setAttribute("aria-label", t("asp.buka", { nama: namaN(d.baris.find((n) => n.iso3 === b.dataset.id)) })); }
}

function tren() {
  const m = metrik;
  $("h-tren").closest("section").hidden = m === "karbon";
  if (m === "karbon") return;
  const seri = d.baris.filter((n) => n[M[m].tren].length > 1);
  const th = seri.flatMap((n) => n[M[m].tren].map((p) => p.tahun)), t0 = Math.min(...th), t1 = Math.max(...th);
  const ymaks = Math.max(...seri.flatMap((n) => n[M[m].tren].map((p) => p.nilai))) * 1.08;
  const W = Math.max(320, Math.round($("grafik-tren").clientWidth || 680)), H = W < 500 ? 260 : 300, L = 56, R = 76, T = 12, B = 28;
  const x = (a) => L + ((a - t0) / (t1 - t0)) * (W - L - R), y = (v) => T + (1 - v / ymaks) * (H - T - B);
  const kisi = [0, 1, 2, 3, 4].map((i) => ymaks * i / 4);
  const grid = kisi.map((v) => `<line class="jm-an-grid" x1="${L}" x2="${W - R}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/><text class="jm-an-lbl" x="${L - 6}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${esc(num(v, M[m].d))}</text>`).join("");
  const sb = [t0, Math.round((t0 + t1) / 2), t1].map((a) => `<text class="jm-an-lbl" x="${x(a).toFixed(1)}" y="${H - 8}" text-anchor="middle">${a}</text>`).join("");
  // label ujung: urut menurut y, geser ke bawah minimal 14px dari label sebelumnya, garis penuntun tipis ke ujung garis
  const LX = W - R + 16, ly = new Map();
  let prev = -1e9;
  for (const n of seri.toSorted((a, b) => y(a[M[m].tren].at(-1).nilai) - y(b[M[m].tren].at(-1).nilai))) { const v = Math.max(y(n[M[m].tren].at(-1).nilai), prev + 14); ly.set(n.iso3, v); prev = v; }
  const garis = seri.toSorted((a, b) => (a.iso3 === "IDN") - (b.iso3 === "IDN") || (a.iso3 === pilih) - (b.iso3 === pilih)).map((n) => {
    const s = n[M[m].tren], id = n.iso3 === "IDN", a = s[s.length - 1], pts = s.map((p) => x(p.tahun).toFixed(1) + "," + y(p.nilai).toFixed(1)).join(" ");
    const titik = s.map((p) => `<circle class="jm-an-titik-tren" cx="${x(p.tahun).toFixed(1)}" cy="${y(p.nilai).toFixed(1)}" r="7"><title>${esc(namaN(n))}, ${p.tahun}: ${esc(num(p.nilai, M[m].d))} ${esc(M[m].satuan)}</title></circle>`).join("");
    return `<g class="jm-an-gars${id ? " jm-an-sorot" : ""}${n.iso3 === pilih ? " jm-an-pilih" : ""}" data-iso="${n.iso3}"><polyline points="${pts}"/><polyline class="jm-an-tangkap" points="${pts}"><title>${esc(namaN(n))}: ${esc(num(s[0].nilai, M[m].d))} ${esc(M[m].satuan)} (${s[0].tahun}), ${esc(num(a.nilai, M[m].d))} ${esc(M[m].satuan)} (${a.tahun})</title></polyline><polyline class="jm-an-penuntun" points="${x(a.tahun).toFixed(1)},${y(a.nilai).toFixed(1)} ${(LX - 4).toFixed(1)},${ly.get(n.iso3).toFixed(1)}"/><text class="jm-an-lbl" x="${LX}" y="${(ly.get(n.iso3) + 4).toFixed(1)}">${esc(n.iso3)}</text>${titik}</g>`;
  }).join("");
  const si = idn()[M[m].tren], pa = si[0], pb = si[si.length - 1];
  $("temuan-tren").innerHTML = temuanHtml(t("as.t.tren", { metrik: t("as.m." + m), a: num(pa.nilai, M[m].d) + " " + M[m].satuan, ta: pa.tahun, b: num(pb.nilai, M[m].d) + " " + M[m].satuan, tb: pb.tahun }));
  const dn = pilih && d.baris.find((n) => n.iso3 === pilih), sd = dn && dn[M[m].tren];
  const detail = sd && sd.length ? `<p class="jm-detail" role="status"><b>${esc(namaN(dn))}</b>: ${esc(num(sd[0].nilai, M[m].d))} ${esc(M[m].satuan)} (${sd[0].tahun}) &rarr; ${esc(num(sd[sd.length - 1].nilai, M[m].d))} ${esc(M[m].satuan)} (${sd[sd.length - 1].tahun})</p>` : "";
  $("grafik-tren").innerHTML = `<svg class="jm-an-garis jm-gx" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t("as.tren_label", { metrik: t("as.m." + m) }))}" focusable="false">${grid}${sb}${garis}</svg>${detail}${sumber(m)}`;
  const ubah = (s) => { const a = s[0], b = s[s.length - 1]; return m === "kapasitas" ? (a.nilai ? `${num(((b.nilai - a.nilai) / a.nilai) * 100, 0)}%` : "-") : `${num(b.nilai - a.nilai, 1)} ${t("as.pp")}`; };
  $("tabel-tren").innerHTML = `<div class="jm-gulir"><table class="jm-tabel"><thead><tr><th>${esc(t("as.col.negara"))}</th><th>${esc(t("as.col.awal"))}</th><th>${esc(t("as.col.akhir"))}</th><th>${esc(t("as.col.ubah"))} ${pil("an.est")}</th></tr></thead><tbody>${seri.map((n) => {
    const s = n[M[m].tren], a = s[0], b = s[s.length - 1];
    return `<tr class="${n.iso3 === "IDN" ? "jm-an-baris-id" : ""}" data-iso="${n.iso3}"><td data-label="${esc(t("as.col.negara"))}"><button type="button" class="jm-asp-buka jm-bd-n" data-iso="${n.iso3}" aria-haspopup="dialog" aria-label="${esc(t("asp.buka", { nama: namaN(n) }))}">${bendera(n, n.iso3 === "IDN" ? 32 : 20)}<span>${esc(namaN(n))}</span></button></td><td data-label="${esc(t("as.col.awal"))}" class="jm-num">${esc(num(a.nilai, M[m].d))} ${esc(M[m].satuan)} (${a.tahun})</td><td data-label="${esc(t("as.col.akhir"))}" class="jm-num">${esc(num(b.nilai, M[m].d))} ${esc(M[m].satuan)} (${b.tahun})</td><td data-label="${esc(t("as.col.ubah"))}" class="jm-num">${esc(ubah(s))}</td></tr>`;
  }).join("")}</tbody></table></div>`;
}

/* bauran listrik per sumber, batang 100%, urut batu bara */
function bauranSumber() {
  const rows = bauranAsean(energi.baris), r = rows.findIndex((x) => x.iso3 === "IDN"), namaS = (k) => t("arg.sumber." + k), p = (v) => num(v, 1) + "%";
  const el = $("bauran-sumber");
  el.innerHTML = `<section class="jm-ex" aria-labelledby="h-bs"><header class="jm-ex-hd"><div class="jm-ex-teks"><span class="jm-ex-ey">${ikon("tek-listrik", 14)}<span>${esc(t("arg.bs.ey"))}</span></span><h2 class="jm-ex-j" id="h-bs">${esc(t("arg.bs.judul", { v: num(rows[r].batubara, 1), r: r + 1, n: rows.length }))}</h2><p class="jm-ex-sub">${esc(t("arg.bs.sub"))}</p></div></header><div class="jm-ex-bd">
  <p class="jm-asp-lgd">${SUMBER_LISTRIK.map((k) => `<span><i class="jm-asp-sw arg-s-${esc(k)}"></i>${esc(namaS(k))}</span>`).join("")}</p>
  ${batangHtml(rows.map((x) => { const n = d.baris.find((b) => b.iso3 === x.iso3); return { label: `${namaN(n)} ${x.th}`, labelHtml: `${benderaHtml(n)}<span>${esc(namaN(n))} ${esc(x.th)}</span><small>${esc(namaS("batubara"))} ${esc(p(x.batubara))}</small>`, sorot: x.iso3 === "IDN", teks: "", bagian: x.bagian.map((b) => ({ nilai: b.v, kelas: "arg-s-" + b.k })) }; }), { sumbu: 100, satuan: "%", label: t("arg.bs.sub") })}
  <p class="jm-bantu">${esc(t("arg.bs.cakupan", { n: rows.length, m: energi.baris.length }))}</p>${sumberEnergiHtml()}</div></section>`;
  pasangBar(el);
  el.querySelectorAll(".jm-batang>li:not(.jm-bar-ax)").forEach((li, i) => { li.title = `${namaN(d.baris.find((b) => b.iso3 === rows[i].iso3))} ${rows[i].th}: ${rows[i].bagian.filter((b) => b.v > 0).map((b) => `${namaS(b.k)} ${p(b.v)}`).join(", ")}`; });
}

function cara() {
  $("cara").innerHTML = `<p>${esc(t("as.cara1"))}</p><p>${esc(t("as.cara2"))}</p><p>${esc(t("as.cara3"))}</p>`;
  $("kutip").textContent = t("as.kutip", { tanggal: tanggal(d.dibangun_pada, { gaya: "panjang" }) });
}

function gambar() { $("tab-karbon").textContent = t("arg.karbon.tab"); jawab(); kartu(); band(); bauranSumber(); tren(); cara(); profil?.segar(); }

async function mulai() {
  await mulaiHalaman();
  $("kartu").innerHTML = hantuHtml(2);
  try { [d, energi] = await Promise.all([muatData("asean.json"), muatData("asean_energi.json")]); } catch (e) { tampilGalat($("kartu"), mulai); return; }
  for (const n of d.baris) { const k = energi.baris.find((e) => e.iso3 === n.iso3)?.intensitas_karbon_gco2_kwh; n.karbon = k ? { nilai: k.nilai, tahun: k.tahun } : null; }
  pasangAksi(["aksi-tren"]);
  profil = pasangProfil({ data: () => d, M, iso2: ISO2, namaN, sumber });
  gambar();
  saatBahasa(gambar);
  document.querySelector(".jm-tab").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-m]");
    if (!b || b.dataset.m === metrik) return;
    for (const x of b.parentElement.children) x.setAttribute("aria-selected", String(x === b));
    metrik = b.dataset.m;
    nanti(() => { band(); tren(); });
  });
  /* klik negara di mana pun membuka profilnya; sorotan tren menyusul (urgent dulu, berat dideferred) */
  const buka = (iso, el) => {
    pilih = iso;
    for (const x of $("grafik-band").querySelectorAll("button[data-id]")) x.setAttribute("aria-pressed", String(x.dataset.id === pilih));
    profil.buka(iso, el);
    nanti(tren);
  };
  $("grafik-band").addEventListener("click", (e) => { const b = e.target.closest("button[data-id]"); if (b) buka(b.dataset.id, b); });
  $("grafik-tren").addEventListener("click", (e) => { const g = e.target.closest("g[data-iso]"); if (g) buka(g.dataset.iso, g.querySelector("circle")); });
  $("grafik-tren").addEventListener("keydown", (e) => { const g = e.key === "Enter" || e.key === " " ? e.target.closest("g[data-iso]") : null; if (g) { e.preventDefault(); buka(g.dataset.iso, e.target); } });
  $("tabel-tren").addEventListener("click", (e) => { const tr = e.target.closest("tr[data-iso]"); if (tr) buka(tr.dataset.iso, tr.querySelector("button")); });
  profil.dariUrl();
  pasangBanding($("banding"));
  /* Pemain dunia: modul dan datanya baru dimuat saat bagian mendekati layar */
  const dunia = $("dunia");
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); import("/dunia.js").then((m) => m.pasangPemain(dunia, { grafik: true })); } }, { rootMargin: "400px" });
  io.observe(dunia);
  if (location.hash === "#dunia") dunia.scrollIntoView();
}
mulai();
