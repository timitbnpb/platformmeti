/* /jejaring: graf pengetahuan yang bisa dijelajahi. Simpul dan sisi dari grafJejaring() (inti/tautan.js), graf yang sama dengan panel Terkait.
   Layout gaya-pegas sederhana dihitung sekali per tampilan (tanpa pustaka); jumlah simpul dibatasi MAKS. */
import { mulaiHalaman } from "/inti/kepala.js";
import { khUbin } from "/inti/kh.js";
import { t, angka, ada } from "/i18n.js";
import { esc, ikon, hantuHtml, nanti } from "/inti/umum.js";
import { cariHtml, hitungHtml, pilihHtml } from "/inti/komponen.js";
import { grafJejaring, bangun } from "/inti/tautan.js";
import { geserPanel } from "/inti/panel_geser.js";
import "/inti/tip_grafik.js";
import { jalur, calon } from "/jejaring_jalur.js";

const JENIS = ["org", "pendana", "proyek", "provinsi", "regulasi", "orang", "teknologi", "pakar", "riset"];
const IKON = { org: "direktori", pendana: "analisis", proyek: "proyek", provinsi: "wilayah", regulasi: "regulasi", orang: "orang", teknologi: "petir", pakar: "wisuda", riset: "kajian" };
const MAKS = 140, L = 1000, H = 620;
let G, S = { aktif: new Set(JENIS), q: "", pilih: null, fokus: false }, tetangga, derajat;

const kunciTaut = (n) => [n.j === "pendana" ? "org" : n.j, n.id];
const norm = (s) => String(s ?? "").toLowerCase();

function pilihTampil() {
  const aktif = G.simpul.filter((n) => S.aktif.has(n.j) && derajat.get(n.k));
  const pakai = new Map();
  if (S.fokus && S.pilih) { pakai.set(S.pilih.k, S.pilih); for (const m of tetangga.get(S.pilih.k) || []) if (S.aktif.has(m.n.j)) pakai.set(m.n.k, m.n); return [...pakai.values()].slice(0, MAKS + 60); }
  const tambah = (n) => pakai.set(n.k, n);
  if (S.q) aktif.filter((n) => norm(n.nama).includes(S.q)).slice(0, 30).forEach((n) => { tambah(n); for (const m of tetangga.get(n.k) || []) if (S.aktif.has(m.n.j)) tambah(m.n); });
  else aktif.sort((a, b) => derajat.get(b.k) - derajat.get(a.k)).slice(0, MAKS).forEach(tambah);
  if (S.pilih) { tambah(S.pilih); for (const m of tetangga.get(S.pilih.k) || []) if (S.aktif.has(m.n.j)) tambah(m.n); }
  return [...pakai.values()].slice(0, MAKS + 60);
}

function tata(nodes, edges) {
  let r = 7;
  const rand = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const P = nodes.map((n, i) => ({ n, x: L / 2 + (rand() - 0.5) * 600, y: H / 2 + (rand() - 0.5) * 400, vx: 0, vy: 0 }));
  const ix = new Map(P.map((p, i) => [p.n.k, i]));
  const E = edges.map((e) => [ix.get(e.a), ix.get(e.b)]);
  for (let it = 0; it < 220; it++) {
    const kuat = 1 - it / 240;
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
      const dx = P[i].x - P[j].x, dy = P[i].y - P[j].y, d2 = dx * dx + dy * dy + 30, f = 2600 / d2;
      const d = Math.sqrt(d2); P[i].vx += (dx / d) * f; P[i].vy += (dy / d) * f; P[j].vx -= (dx / d) * f; P[j].vy -= (dy / d) * f;
    }
    for (const [a, b] of E) {
      const dx = P[b].x - P[a].x, dy = P[b].y - P[a].y, d = Math.sqrt(dx * dx + dy * dy) + 0.01, f = (d - 70) * 0.02;
      P[a].vx += (dx / d) * f; P[a].vy += (dy / d) * f; P[b].vx -= (dx / d) * f; P[b].vy -= (dy / d) * f;
    }
    for (const p of P) {
      p.vx += (L / 2 - p.x) * 0.004; p.vy += (H / 2 - p.y) * 0.006;
      p.x = Math.min(L - 30, Math.max(30, p.x + p.vx * kuat)); p.y = Math.min(H - 20, Math.max(20, p.y + p.vy * kuat));
      p.vx *= 0.6; p.vy *= 0.6;
    }
  }
  return P;
}

function gambarGraf() {
  const nodes = pilihTampil(), pak = new Set(nodes.map((n) => n.k));
  const edges = G.sisi.filter((e) => pak.has(e.a) && pak.has(e.b));
  const P = tata(nodes, edges), at = new Map(P.map((p) => [p.n.k, p]));
  /* nama: yang paling terhubung dulu; nama yang menindih nama lain disembunyikan (tetap ada di tip dan pembaca layar) */
  const jari = (p) => 5 + Math.sqrt(derajat.get(p.n.k) || 1) * 1.8, terpakai = [], berlabel = new Set();
  for (const p of P.toSorted((x, y) => (y.n.k === S.pilih?.k) - (x.n.k === S.pilih?.k) || (derajat.get(y.n.k) || 0) - (derajat.get(x.n.k) || 0))) {
    if (S.pilih?.k !== p.n.k && !S.q && (derajat.get(p.n.k) || 0) < 14) continue;
    const w = Math.min(p.n.nama.length, 30) * 3.9, y = p.y + jari(p) + 7, k = [p.x - w, p.x + w, y - 9, y + 9];
    if (terpakai.some((q) => k[0] < q[1] && k[1] > q[0] && k[2] < q[3] && k[3] > q[2])) continue;
    terpakai.push(k); berlabel.add(p.n.k);
  }
  const garis = edges.map((e) => { const a = at.get(e.a), b = at.get(e.b), sorot = S.pilih && (e.a === S.pilih.k || e.b === S.pilih.k); return `<line class="jj-sisi${sorot ? " jj-sorot" : ""}" data-a="${esc(e.a)}" data-b="${esc(e.b)}" x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}"/>`; }).join("");
  const bulat = P.map((p) => {
    const r = jari(p), on = S.pilih?.k === p.n.k;
    return `<g class="jj-n jj-n-${p.n.j}${on ? " jj-on" : ""}" data-k="${esc(p.n.k)}" tabindex="0" role="button" aria-label="${esc(p.n.nama)}"><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${r.toFixed(1)}"/>${p.n.j === "provinsi" ? `<image href="/img/provinsi/${esc(p.n.id)}.png" x="${(p.x - r).toFixed(1)}" y="${(p.y - r).toFixed(1)}" width="${(2 * r).toFixed(1)}" height="${(2 * r).toFixed(1)}" preserveAspectRatio="xMidYMid meet"/>` : ""}<title>${esc(`${p.n.nama}: ${t("jj.k." + p.n.j)}, ${t("jj.sisi")} ${angka(derajat.get(p.n.k) || 0)}`)}</title></g>`;
  }).join("");
  /* nama digambar sesudah semua titik supaya tidak tertutup */
  const namaHtml = P.filter((p) => berlabel.has(p.n.k)).map((p) => `<text x="${esc(p.x.toFixed(1))}" y="${esc((p.y + jari(p) + 11).toFixed(1))}" text-anchor="middle">${esc(p.n.nama.length > 28 ? p.n.nama.slice(0, 27) + "..." : p.n.nama)}</text>`).join("");
  document.getElementById("jjKanvas").innerHTML = nodes.length ? `<svg class="jj-svg jm-gx" viewBox="0 0 ${L} ${H}" role="img" aria-label="${esc(t("jj.graf"))}">${garis}${bulat}<g class="jj-nama" aria-hidden="true">${namaHtml}</g></svg>` : `<p class="jm-kosong">${esc(t("jj.kosong"))}</p>`;
  document.getElementById("jjKet").textContent = t("jj.ket", { n: angka(nodes.length), m: angka(edges.length), maks: angka(MAKS) });
  document.getElementById("jjHitung").textContent = t("jj.hitung", { n: angka(nodes.length), total: angka(derajat.size) });
}

function gambarPanel() {
  const el = document.getElementById("jjPanelIsi"), n = S.pilih;
  document.getElementById("jjPanel").hidden = !n; /* panel muncul saat simpul diklik */
  if (!n) { el.replaceChildren(); return; }
  const [j, id] = kunciTaut(n);
  const grup = new Map();
  for (const m of tetangga.get(n.k) || []) { if (!grup.has(m.n.j)) grup.set(m.n.j, []); grup.get(m.n.j).push(m); }
  const peran = (r) => (r && ada("pf.peran." + r) ? ` <small>${esc(t("pf.peran." + r))}</small>` : "");
  el.innerHTML = `<h3>${ikon(IKON[n.j], 18)}<span>${esc(n.nama)}</span></h3><p><span class="jm-pil">${esc(t("jj.k." + n.j))}</span>${n.info ? ` <small>${esc(n.info)}</small>` : ""}</p>
<p class="jj-profil">${n.url ? `<a href="${esc(/^https:\/\//.test(n.url) ? n.url : "")}" target="_blank" rel="noopener noreferrer">${esc(t("jj.buka_sumber"))}</a>` : bangun(j, id, t("jj.buka"))}</p>
${[...grup].map(([jn, arr]) => `<section><h4>${esc(t("jj.k." + jn))} <b>${arr.length}</b></h4><ul>${arr.slice(0, 12).map((m) => `<li><button type="button" class="jj-tombol" data-k="${esc(m.n.k)}">${esc(m.n.nama)}</button>${peran(m.r)}</li>`).join("")}${arr.length > 12 ? `<li class="jm-bantu">${esc(t("terkait.lagi", { n: arr.length - 12 }))}</li>` : ""}</ul></section>`).join("") || `<p class="jm-bantu">${esc(t("jj.tanpa"))}</p>`}`;
}

function gambarSaring() {
  const tot = new Map(JENIS.map((j) => [j, G.simpul.filter((n) => n.j === j && derajat.get(n.k)).length]));
  document.getElementById("jjSaring").innerHTML = cariHtml({ id: "jjQ", label: t("jj.cari") }) + `<div class="jj-jenis" role="group" aria-label="${esc(t("jj.jenis"))}">${JENIS.map((j) => `<button type="button" class="jj-chip jj-n-${j}" data-j="${j}" aria-pressed="${S.aktif.has(j)}">${ikon(IKON[j], 16)}<span>${esc(t("jj.k." + j))}</span><b>${angka(tot.get(j))}</b></button>`).join("")}</div>` + hitungHtml({ id: "jjHitung", teks: "" })
    + `<p class="jm-bantu">${esc(t("jj.hanya_terhubung", { org: angka(tot.get("org")), pendana: angka(tot.get("pendana")), semua: angka(G.simpul.filter((n) => n.j === "org" || n.j === "pendana").length) }))}</p>`;
  document.getElementById("jjQ").value = S.q;
}

/* ---------- lewat siapa, dan siapa yang bisa diajak ---------- */
const A = { tek: "surya", prov: "", dari: null, ke: null };
const simpulHtml = (n) => `<button type="button" class="jj-tombol" data-k="${esc(n.k)}">${ikon(IKON[n.j], 16)} ${esc(n.nama)}</button>`;
function calonHtml() {
  const c = calon(G.simpul, tetangga, A.tek, A.prov);
  const alasanHtml = (a) => [a.proyek ? t("jj.a.proyek", { n: angka(a.proyek) }) : "", a.prov ? t("jj.a.prov") : ""].filter(Boolean).map((x) => `<small>${esc(x)}</small>`).join(" ");
  return `<div class="jj-calon">${["org", "pendana", "pakar", "proyek"].map((j) => `<section><h3>${ikon(IKON[j], 18)}<span>${esc(t("jj.c." + j))}</span></h3>${c[j].length ? `<ul>${c[j].map((x) => `<li>${simpulHtml(x.n)} ${alasanHtml(x.alasan)}</li>`).join("")}</ul>` : `<p class="jm-bantu">${esc(t("jj.tanpa"))}</p>`}</section>`).join("")}</div>`;
}
function jalurHtml() {
  if (!A.dari || !A.ke) return `<p class="jm-bantu">${esc(t("jj.jalur_isi"))}</p>`;
  const j = jalur(tetangga, A.dari, A.ke);
  if (!j.length) return `<p class="jm-bantu">${esc(t("jj.jalur_kosong"))}</p>`;
  return `<p>${esc(t(j[0].length === 2 ? "jj.jalur_langsung" : "jj.jalur_n", { n: angka(j[0].length - 2) }))}</p>${j.map((x) => `<ol class="jj-jalur">${x.map((n) => `<li>${simpulHtml(n)}<small>${esc(t("jj.k." + n.j))}</small></li>`).join("")}</ol>`).join("")}`;
}
function gambarMitra() {
  const tek = G.simpul.filter((n) => n.j === "teknologi").map((n) => [n.id, n.nama]), prov = G.simpul.filter((n) => n.j === "provinsi").map((n) => [n.id, n.nama]).toSorted((a, b) => a[1].localeCompare(b[1]));
  const orang = G.simpul.filter((n) => ["org", "pendana", "proyek", "orang", "pakar"].includes(n.j) && derajat.get(n.k));
  const isianHtml = (id, n) => `<label class="jj-isian"><span>${esc(t("jj." + id))}</span><input class="jm-isian" type="text" list="jjNama" data-ujung="${esc(id)}" value="${esc(n?.nama ?? "")}" autocomplete="off"></label>`;
  document.getElementById("jjMitra").innerHTML = `<div class="jm-saring">${pilihHtml({ id: "jjTek", ikon: "petir", label: t("jj.k.teknologi"), nilai: A.tek, opsi: tek })}${pilihHtml({ id: "jjProv", ikon: "wilayah", label: t("jj.k.provinsi"), nilai: A.prov, opsi: [["", t("jj.semua_prov")], ...prov] })}</div><div id="jjCalon" aria-live="polite">${calonHtml()}</div>`;
  document.getElementById("jjLewat").innerHTML = `<div class="jj-dua">${isianHtml("dari", A.dari)}${isianHtml("ke", A.ke)}</div><datalist id="jjNama">${orang.map((n) => `<option value="${esc(n.nama)}"></option>`).join("")}</datalist><div id="jjHasil" aria-live="polite">${jalurHtml()}</div>`;
}
function semua() { gambarGraf(); gambarPanel(); }
/* Kendali urgent (panel, penanda, kelas), subtree berat (tata letak + SVG) ditunda ke frame berikut. */
function tundaGraf() { clearTimeout(tundaGraf.d); tundaGraf.d = setTimeout(() => nanti(gambarGraf), 0); }
function sorotPilih() {
  for (const g of document.querySelectorAll("#jjKanvas .jj-n")) g.classList.toggle("jj-on", g.dataset.k === S.pilih?.k);
  for (const l of document.querySelectorAll("#jjKanvas .jj-sisi")) l.classList.toggle("jj-sorot", !!S.pilih && (l.dataset.a === S.pilih.k || l.dataset.b === S.pilih.k));
}

async function mulai() {
  document.getElementById("jjKanvas").innerHTML = hantuHtml(6);
  G = await grafJejaring();
  tetangga = new Map(); derajat = new Map();
  const per = new Map(G.simpul.map((n) => [n.k, n]));
  for (const e of G.sisi) {
    for (const [x, y] of [[e.a, e.b], [e.b, e.a]]) { if (!tetangga.has(x)) tetangga.set(x, []); tetangga.get(x).push({ n: per.get(y), r: e.r }); derajat.set(x, (derajat.get(x) || 0) + 1); }
  }
  G.per = per;
  khUbin("ubin", [{ ikon: "direktori", nilai: angka(G.simpul.filter((n) => n.j === "org" || n.j === "pendana").length), label: t("jj.k.org") }, { ikon: "proyek", nilai: angka(G.simpul.filter((n) => n.j === "proyek").length), label: t("jj.k.proyek") }, { ikon: "tautan", nilai: angka(G.sisi.length), label: t("jj.sisi") }]);
  { const qs = new URLSearchParams(location.search), k = qs.get("proyek") ? "proyek:" + qs.get("proyek") : qs.get("org") ? "org:" + qs.get("org") : ""; const n = k && (G.per.get(k) || (qs.get("org") && G.per.get("pendana:" + qs.get("org")))); if (n) { S.pilih = n; S.fokus = true; } }
  gambarSaring();
  semua();
  { const k = new URLSearchParams(location.search).get("tek"), n = G.per.get("teknologi:" + k); if (n) A.tek = k; }
  nanti(gambarMitra);
  const NAMA = new Map(G.simpul.filter((n) => derajat.get(n.k)).map((n) => [norm(n.nama), n]));
  const kawan = document.getElementById("jjKawan");
  kawan.addEventListener("change", (e) => {
    if (e.target.id === "jjTek") A.tek = e.target.value; else if (e.target.id === "jjProv") A.prov = e.target.value;
    else if (e.target.dataset.ujung) { A[e.target.dataset.ujung] = NAMA.get(norm(e.target.value.trim())) ?? null; nanti(() => { const hasilHtml = jalurHtml(); document.getElementById("jjHasil").innerHTML = hasilHtml; }); return; } else return;
    nanti(() => { const hasilHtml = calonHtml(); document.getElementById("jjCalon").innerHTML = hasilHtml; });
  });
  const dok = document.getElementById("jjSaring");
  dok.addEventListener("input", (e) => { if (e.target.id !== "jjQ") return; clearTimeout(mulai.d); mulai.d = setTimeout(() => { S.q = norm(e.target.value.trim()); if (S.q) S.fokus = false; gambarPanel(); tundaGraf(); }, 160); });
  dok.addEventListener("click", (e) => {
    const b = e.target.closest(".jj-chip"); if (!b) return;
    S.aktif.has(b.dataset.j) ? S.aktif.delete(b.dataset.j) : S.aktif.add(b.dataset.j);
    b.setAttribute("aria-pressed", String(S.aktif.has(b.dataset.j))); tundaGraf();
  });
  const pilih = (e) => {
    const k = e.target.closest("[data-k]")?.dataset.k; if (!k || (e.type === "keydown" && e.key !== "Enter" && e.key !== " ")) return;
    e.preventDefault(); S.pilih = G.per.get(k); gambarPanel();
    if (document.querySelector(`#jjKanvas .jj-n[data-k="${CSS.escape(k)}"]`)) sorotPilih(); else tundaGraf(); // simpul sudah tampil: cukup sorot, tanpa tata ulang
  };
  geserPanel(document.getElementById("jjPanel"), { kunci: "panel", batas: document.querySelector(".jj-kisi") });
  kawan.addEventListener("click", (e) => { if (e.target.closest("[data-k]")) { pilih(e); document.getElementById("jjKanvas").scrollIntoView({ block: "center" }); } });
  for (const id of ["jjKanvas", "jjPanelIsi"]) { const el = document.getElementById(id); el.addEventListener("click", pilih); el.addEventListener("keydown", pilih); }
  document.addEventListener("jm:bahasa", () => { gambarSaring(); gambarMitra(); semua(); });
}
mulaiHalaman().then(mulai);
