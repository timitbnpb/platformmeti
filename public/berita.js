import { mulaiHalaman } from "/inti/kepala.js";
import { tabHalaman } from "/inti/tab_halaman.js";
import { khUbin } from "/inti/kh.js";
import { pasangBasi } from "/inti/umur.js";
import { pasangTerbitan, RE_LELANG } from "/inti/kabar_resmi.js";
import { t, angka, tanggal } from "/i18n.js";
import { esc, nanti, debounce, hantuHtml, galatHtml, ikon, fotoBerita, saatDekat } from "/inti/umum.js";
import { cariHtml, pilihHtml, hapusHtml, hitungHtml, exHtml, sumberHtml, unduhRegHtml, bagikanHtml } from "/inti/komponen.js";
import { aksiHtml, hlHtml } from "/inti/aksi_ex.js";
import { namaMedia, logoLokal } from "/inti/nama_media.js";
import { paginasiHtml, sorotHalaman, perLayar } from "/inti/paginasi.js";
import { pasangTampilan } from "/inti/tampilan.js";
import { volumeSvg, batangMendatar, jumlahJendela } from "/berita_grafik.js";
import { muat, label, urlAman, norm, namaRegulasi } from "/publik.js";
import { IKON_TEK as IKT, pilTek } from "/inti/ikon_tek.js";
import { LOGO_ORG } from "/inti/logo_org.js";
import { petaHtml, pasangPeta, agregat } from "/berita_peta.js";
import { gambarAnalisis } from "/berita_analisis.js";
import { rekapHarian } from "/berita_kamus.js";
import { beritaRelevan } from "/inti/berita_saring.js";
import { ringkasPonsel } from "/inti/ringkas_ponsel.js";
import { tombolDiskusiHtml, isiHitung, bukaDiskusi } from "/inti/diskusi.js";

const LANJUT = perLayar(15) < 15 ? 6 : 15; // kartu per halaman (3 baris x 5; ponsel 6)
const HARI = 86400000;
const S = { mode: "hari", tab: "berita", q: "", tek: "", media: "", periode: "", bahasa: "", org: "", n: 1 };
let TAMPIL = "kartu"; // daftar atau kartu, diingat inti/tampilan.js
let DIBANGUN = "", PRG = [], REG = [], B = null, V = null, FOTO = {}, ORG = new Map(), SEKARANG = Date.now();

const umur = (iso) => (SEKARANG - Date.parse(iso)) / HARI;
/** Jumlah 30 hari sampai berita terakhir: hitungan yang sama dengan grafik volume, supaya satu halaman tidak menulis dua angka. */
const n30 = (xs) => jumlahJendela(xs, "hari", B[0].terbit);
const tek = (k) => label("brt.tek.", k);
const baris = () => (S.tab === "berita" ? B : V);

function saring() {
  const q = norm(S.q.trim()), mak = S.periode ? +S.periode : 0;
  return baris().filter((r) => (!S.tek || (r.kepakaran || []).some((k) => S.tek.split(",").includes(k))) && (!S.media || (r.media || r.kanal) === S.media) && (!S.org || (r.organisasi_ids || []).includes(S.org))
    && (!S.bahasa || r.bahasa === S.bahasa) && (!mak || umur(r.terbit) <= mak) && (!q || r._cari.includes(q)));
}

function opsiTab() {
  const dari = (f) => [...new Set(baris().map(f).filter(Boolean))].sort((a, b) => a.localeCompare(b)).map((v) => [v, v]);
  return {
    tek: [["", t("brt.f.tek")], ...[...new Set(B.flatMap((r) => r.kepakaran || []))].map((k) => [k, tek(k), "tek:" + k]).sort((a, b) => a[1].localeCompare(b[1])), ...(S.tek.includes(",") ? [[S.tek, S.tek.split(",").map(tek).join(" + ")]] : [])],
    media: [["", t(S.tab === "berita" ? "brt.f.media" : "brt.f.kanal")], ...dari((r) => r.media || r.kanal)],
    periode: [["", t("brt.f.periode")], ...["7", "30", "90"].map((v) => [v, t("brt.p." + v)])],
    bahasa: [["", t("brt.f.bahasa")], ["id", t("brt.b.id")], ["en", t("brt.b.en")]],
  };
}
function gambarSaring() {
  const o = opsiTab();
  document.getElementById("saring").innerHTML = cariHtml({ id: "f-q", label: t("brt.cari") })
    + pilihHtml({ id: "f-tek", ikon: "topik", label: t("brt.f.tek"), opsi: o.tek, nilai: S.tek })
    + pilihHtml({ id: "f-media", ikon: "jenis", label: t(S.tab === "berita" ? "brt.f.media" : "brt.f.kanal"), opsi: o.media, nilai: S.media })
    + pilihHtml({ id: "f-periode", ikon: "tahun", label: t("brt.f.periode"), opsi: o.periode, nilai: S.periode })
    + pilihHtml({ id: "f-bahasa", ikon: "bahasa", label: t("brt.f.bahasa"), opsi: o.bahasa, nilai: S.bahasa })
    + hapusHtml({ id: "f-hapus", label: t("jm.hapus_filter") });
  document.getElementById("f-q").value = S.q;
  aturSaring();
}
/** Teknologi dan bahasa hanya untuk berita (video tidak berlabel). */
function aturSaring() {
  const v = S.tab === "video";
  for (const id of ["f-tek", "f-bahasa"]) document.getElementById(id).closest("label").hidden = v;
  document.getElementById("f-hapus").hidden = !(S.q || S.org || S.tek || S.media || S.periode || (!v && S.bahasa));
  const pt = document.getElementById("pilTek");
  pt.hidden = v; document.getElementById("brtTampilBaris").hidden = v;
  for (const b of pt.children) b.setAttribute("aria-pressed", String(b.dataset.tek === S.tek));
}
/** Pil topik berhitungan (jumlah berita per topik); pilihannya sama dengan saringan teknologi. */
function gambarPil() {
  const el = document.getElementById("pilTek");
  el.setAttribute("aria-label", t("brt.pil.grup"));
  const pilB = (k, l, n) => `<button type="button" class="jm-pilh" data-tek="${esc(k)}" aria-pressed="${esc(String(S.tek === k))}">${k ? (IKT[k] || ikon(TEMA_IKON[k] || "tek-listrik", 18)) : ikon("berita", 18)}<span>${esc(l)}</span><b>${esc(angka(n))}</b></button>`;
  el.innerHTML = pilB("", t("brt.pil.semua"), B.length) + urutHitung((r) => r.kepakaran || []).map(([k, n]) => pilB(k, tek(k), n)).join("");
}
function gambarTab() {
  document.getElementById("tab").innerHTML = ["berita", "video"].map((k) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${S.tab === k}">${ikon(k, 18)}<span>${esc(t("brt.tab." + k))}</span></button>`).join("");
}
const TEMA_IKON = { kebijakan: "regulasi", pembiayaan: "analisis", "transisi-adil": "orang", karbon: "insight", industri: "tabel", elektrifikasi: "tek-listrik", efisiensi: "analisis" };
const TEK_WARNA = new Set(["surya", "bayu", "hidro", "panas-bumi", "bioenergi", "biomassa-sampah", "penyimpanan", "nuklir"]);
const ikTek = (k) => IKT[k] || ikon(TEMA_IKON[k] || "tek-listrik", 18);
const klsTek = (k) => "jm-tek-" + (TEK_WARNA.has(k) ? k : "lain");
const PROGRAM = { "plts-100gw": [/100\s*GW/i, "100 GW"], b50: [/\bB-?50\b|biodiesel/i, "B50"], e20: [/\bE-?20\b|etanol/i, "E20"], jetp: [/\bJETP\b/i, "JETP"], wte: [/\bPSEL\b|waste to energy|\bWtE\b|sampah.{0,25}(energi|listrik)|(energi|listrik).{0,25}sampah/i, "sampah"], ruptl: [/RUPTL/i, "RUPTL"], psn: [/\bPSN\b|Proyek Strategis Nasional/i, "PSN"] };
const regulasiDisebut = () => { const m = new Map(); for (const r of B) for (const id of r.regulasi_ids || []) m.set(id, (m.get(id) || 0) + 1); return [...m].map(([id, n]) => ({ g: REG.find((q) => q.id === id), n })).filter((x) => x.g).sort((a, b) => b.n - a.n); };
/** Perubahan 7 hari terakhir terhadap 7 hari sebelumnya (kosong bila sebelumnya di bawah 5 berita: persennya tidak bermakna). */
const tren = (f) => { const ak = Date.parse(B[0].terbit), d = (r) => (ak - Date.parse(r.terbit)) / HARI; const a = B.filter((r) => f(r) && d(r) < 7).length, b = B.filter((r) => f(r) && d(r) >= 7 && d(r) < 14).length; return b >= 5 ? Math.round((a / b - 1) * 100) : null; };
const urutHitung = (f) => { const m = new Map(); for (const r of B) for (const k of f(r)) m.set(k, (m.get(k) || 0) + 1); return [...m].sort((a, b) => b[1] - a[1]); };

function gambarPeta() {
  const A = agregat(B), est = `<span class="jm-pil jm-pil-est">${esc(t("an.est"))}</span>`;
  const el = document.getElementById("r-peta");
  if (!A.prov.length) { el.replaceChildren(); return; }
  el.innerHTML = exHtml({ id: "ex-peta", ikon: "wilayah", topik: t("brt.ex.peta.ey"), tingkat: "h2", judulHtml: esc(t("brt.ex.peta.ey")),
    subHtml: `${esc(t("brt.ex.peta.sub", { p: angka(Math.round(A.berlokasi / B.length * 100)) }))} ${est}`, isiHtml: "",
    aksiHtml: aksiHtml({ csv: false }) + sumberHtml(`${esc(t("brt.sumber.peta"))} ${esc(tanggal(DIBANGUN))}.`) }) + petaHtml();
  saatDekat(document.getElementById("brPeta"), () => pasangPeta(B, { onCari: (nama) => cariKe(nama), baris: barisMini }), { jarak: 60, jeda: 600 }); // peta 360 KB, di ponsel tepat di bawah layar pertama
}
let tabUtama;
/** Penyaringan dari grafik atau kartu menampilkan daftarnya di tab Semua berita. */
const keSemua = () => { tabUtama?.buka("semua"); document.getElementById("brtTab").scrollIntoView({ block: "start" }); };
function cariKe(q) { ubah(() => { S.tab = "berita"; S.q = q; gambarTab(); gambarSaring(); }); keSemua(); }

function gambarRingkas() {
  const ak = B[0].terbit, est = `<span class="jm-pil jm-pil-est">${esc(t("an.est"))}</span>`;
  const sumber = (kunci) => sumberHtml(`${esc(t(kunci || "brt.sumber"))} ${esc(tanggal(DIBANGUN))}.`);
  const ex = (o) => { const { sumberKunci, ...r } = o; return exHtml({ tingkat: "h2", ...r, aksiHtml: aksiHtml({ csv: false }) + sumber(sumberKunci) }); };
  const mode = `<span class="brt-mode" id="mode">${["hari", "minggu"].map((m) => `<button type="button" class="brt-chip" data-mode="${m}" aria-pressed="${S.mode === m}">${esc(t("brt.g.per_" + m))}</button>`).join("")}</span>`;
  document.getElementById("r-volume").innerHTML = ex({ id: "ex-volume", ikon: "berita", topik: t("brt.ex.vol.ey"), judulHtml: hlHtml("brt.ex.vol.j", angka(jumlahJendela(B, S.mode, ak)), { rentang: t("brt.ex.r_" + S.mode) }),
    subHtml: `${esc(t("brt.ex.vol.sub", { unit: t("brt.ex.u_" + S.mode), n: angka(B.length) }))}${mode}`, isiHtml: volumeSvg(B, S.mode, ak) });
  const tekTop = urutHitung((r) => r.kepakaran || []).slice(0, 10), orgTop = urutHitung((r) => r.organisasi_ids || []).slice(0, 8);
  const prg = PRG.map((p) => [p, B.filter((r) => PROGRAM[p.id]?.[0].test(r.judul)).length]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]);
  const reg = regulasiDisebut();
  const logo = (id, nama) => { const s = LOGO_ORG[id]; return `<span class="brt-lg">${s ? `<img src="/img/logo/${s}.png" width="22" height="22" alt="" loading="lazy">` : ikon("berita", 14)}</span>`; };
  let h = ex({ id: "ex-teknologi", ikon: "topik", topik: t("brt.ex.tek.ey"), judulHtml: esc(t("brt.ex.tek.ey")), subHtml: `${esc(t("brt.ex.tek.sub"))} ${est}`,
    isiHtml: batangMendatar(tekTop.map(([k, v]) => [tek(k), v, k, { ikon: ikTek(k), kelas: klsTek(k), tren: tren((r) => (r.kepakaran || []).includes(k)) }]), "topik") });
  if (orgTop.length && ORG.size) h += ex({ id: "ex-pelaku", ikon: "orang", topik: t("brt.ex.org.ey"), judulHtml: esc(t("brt.ex.org.ey")), subHtml: esc(t("brt.ex.org.sub")), sumberKunci: "brt.sumber.tag",
    isiHtml: batangMendatar(orgTop.filter(([id]) => ORG.has(id)).map(([id, v]) => [ORG.get(id), v, id, { ikon: logo(id, ORG.get(id)) }]), "org") });
  if (prg.length) h += ex({ id: "ex-program", ikon: "proyek", topik: t("brt.ex.prg.ey"), judulHtml: esc(t("brt.ex.prg.ey")), subHtml: `${esc(t("brt.ex.prg.sub"))} ${est}`, sumberKunci: "brt.sumber.tag",
    isiHtml: batangMendatar(prg.map(([p, v]) => [p.nama, v, PROGRAM[p.id][1], { ikon: ikon("proyek", 18) }]), "cari") });
  if (reg.length) h += ex({ id: "ex-regulasi", ikon: "regulasi", topik: t("brt.ex.reg.ey"), judulHtml: esc(t("brt.ex.reg.ey")), subHtml: `${esc(t("brt.ex.reg.sub"))} ${est}`, sumberKunci: "brt.sumber.tag",
    isiHtml: batangMendatar(reg.slice(0, 8).map((x) => [namaRegulasi(x.g), x.n, namaRegulasi(x.g), { ikon: ikon("regulasi", 18), aksi: unduhRegHtml(x.g) }]), "cari") });
  document.getElementById("r-lain").innerHTML = h;
}
/* Rekap judul harian (F65-305): judul hari terbaru di data, dikelompokkan menurut kamus isu. Tanpa AI, tanpa kalimat buatan; tiap judul menaut ke sumbernya.
   Tanpa hari yang punya cukup judul, kartu tidak tampil. */
function gambarRekap() {
  const r = rekapHarian(B), lama = document.getElementById("rekap");
  if (!r) { lama?.remove(); return; }
  const wadah = lama || (document.getElementById("semua").parentElement.insertAdjacentHTML("beforebegin", `<section class="brt-bagian" id="rekap"><div class="jm-wadah"></div></section>`), document.getElementById("rekap"));
  const butir = (x) => { const u = urlAman(x.url); return `<li>${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(x.judul)}</a>` : `<span>${esc(x.judul)}</span>`}<small>${esc(x.media)}</small></li>`; };
  wadah.firstElementChild.innerHTML = exHtml({ id: "ex-rekap", ikon: "daftar", topik: t("brt.rk.ey"), tingkat: "h2", judulHtml: hlHtml("brt.rk.j", angka(r.n), { tgl: tanggal(r.tanggal), media: angka(r.media) }),
    subHtml: `<span class="jm-pil">${ikon("info", 14)}${esc(t("brt.rk.pil"))}</span> ${esc(t("brt.rk.sub"))}`, aksiHtml: sumberHtml(`${esc(t("brt.sumber"))} ${esc(tanggal(DIBANGUN))}.`),
    isiHtml: `<div class="brt-rk">${r.kelompok.map((k) => `<section><h3>${esc(k.id === "lain" ? t("brt.rk.lain") : t("brt.an.i." + k.id))} <span class="jm-pil">${esc(angka(k.n))}</span></h3><ul>${k.judul.map(butir).join("")}</ul>${k.lagi ? `<p class="jm-bantu">${esc(t("brt.rk.lagi", { n: angka(k.lagi) }))}</p>` : ""}</section>`).join("")}</div>` });
}
function gambarAngka() {
  khUbin("khUbin", [["berita", B.length, "brt.n.berita"], ["jenis", new Set(B.map((r) => r.media)).size, "brt.n.media"], ["tahun", n30(B), "brt.n.30"], ["video", V.length, "brt.n.video"]].map(([ik, v, k]) => ({ ikon: ik, nilai: angka(v), label: t(k) })));
}

const FOTO_URL = (r) => fotoBerita(FOTO, r.id);
/** Favicon media (cadangan thumbnail dan logo baris media); gagal dimuat ditangani listener error di bawah, bukan onerror inline (CSP). */
const hostDari = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
const favUrl = (h) => logoLokal(h);
const favMedia = (nama) => { const r = B.find((x) => x.media === nama); return favUrl(r ? hostDari(r.url) : ""); };
const logoMedia = (nama, fv) => `<span class="brt-lg" aria-hidden="true">${ikon("berita", 14)}${fv ? `<img src="${esc(fv)}" width="22" height="22" alt="" loading="lazy" decoding="async" data-galat="hapus">` : ""}</span>`;
const ikonSampul = (r) => ikTek((r.kepakaran || [])[0]);
/** Gambar sampul; tanpa foto = latar bermerek dengan ikon teknologi (tidak pernah inisial). Gambar gagal dimuat dicopot oleh penangan error. */
const sampulHtml = (r, kelas, w, h, tag = false) => {
  const f = FOTO_URL(r), fv = favUrl(hostDari(r.url));
  const img = f ? `<img src="${esc(f)}" width="${w}" height="${h}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-fav="${esc(fv)}">` : fv ? `<img class="brt-fv" src="${esc(fv)}" width="40" height="40" alt="" loading="lazy" decoding="async" data-galat="hapus">` : "";
  return `<span class="brt-sampul ${kelas}">${ikonSampul(r)}${img}${tag ? pil(r) : ""}</span>`;
};
const tautanHtml = (r, isi, kelas) => `<a class="${kelas}" href="${esc(urlAman(r.url))}" target="_blank" rel="noopener noreferrer" title="${esc(t("brt.buka"))}">${isi}</a>`;
const metaHtml = (r) => `<p class="brt-meta">${esc(r.media)}, ${esc(tanggal(r.terbit.slice(0, 10)))}</p>`;
const pil = (r) => (r.kepakaran?.[0] ? `<span class="brt-pil">${pilTek(r.kepakaran[0])}</span>` : "");
const tagHtml = (r, n = 2) => (r.kepakaran || []).slice(0, n).map((k) => `<button type="button" class="brt-tek" data-topik="${esc(k)}">${esc(tek(k))}</button>`).join("");
const orgHtml = (r) => (r.organisasi_ids || []).filter((id) => ORG.has(id)).slice(0, 2).map((id) => `<a class="brt-org" href="/o/${esc(id)}">${LOGO_ORG[id] ? `<img class="brt-org-lg" src="/img/logo/${esc(LOGO_ORG[id])}.png" width="16" height="16" alt="" loading="lazy" data-galat="hapus">` : ""}${esc(ORG.get(id))}</a>`).join("");
const BAGIAN = [["surya", ["surya"], "tek-surya"], ["panas", ["panas-bumi"], "tek-panas"], ["bio", ["bioenergi", "biomassa-sampah"], "tek-bio"], ["kebijakan", ["kebijakan", "pembiayaan", "transisi-adil"], "regulasi"]];
const utama = (r) => (r.kepakaran || [])[0];
/** Berita milik satu bagian menurut teknologi UTAMA saja (kepakaran pertama), 90 hari terakhir. */
const dalamBagian = (ks) => B.filter((r) => umur(r.terbit) <= 90 && ks.includes(utama(r)));
const KANAL_TV = /^video\b|\btv\b|cnbc|cnn/i;
/** Pilihan cerita utama: foto bukan tangkapan layar video dahulu, lalu foto lain, lalu tanpa foto. */
const urutFoto = (xs) => [...xs.filter((r) => FOTO_URL(r) && !KANAL_TV.test(r.judul) && !KANAL_TV.test(r.media)), ...xs.filter((r) => FOTO_URL(r) && (KANAL_TV.test(r.judul) || KANAL_TV.test(r.media))), ...xs.filter((r) => !FOTO_URL(r))];
const chipMediaHtml = (r) => `<span class="brt-meta brt-meta-m">${logoMedia(r.media, favUrl(hostDari(r.url)))}<span>${esc(r.media)}, ${esc(tanggal(r.terbit.slice(0, 10)))}</span></span>`;
const barisMini = (r) => `<li class="brt-br">${tautanHtml(r, sampulHtml(r, "brt-sm", 120, 80), "brt-gbr")}<div class="brt-brt">${tautanHtml(r, esc(r.judul), "brt-judul")}${chipMediaHtml(r)}</div></li>`;
/** Blok majalah: satu cerita utama besar + 4 baris ringkas; pil teknologi hanya di cerita utama dan hanya bila beda dari bagiannya. */
function majalah(xs, ks, balik) {
  const u = urutFoto(xs.slice(0, 24)), [lead, ...sisa] = u, pilLead = !ks || !(ks.length === 1 && ks[0] === utama(lead));
  if (!lead) return "";
  return `<div class="brt-mag${balik ? " brt-mag-b" : ""}"><article class="brt-lead-k">${tautanHtml(lead, sampulHtml(lead, "brt-s169", 800, 450), "brt-gbr")}
    <div class="brt-isi">${tautanHtml(lead, esc(lead.judul), "brt-judul brt-judul-b")}${chipMediaHtml(lead)}<div class="brt-label">${pilLead ? tagHtml(lead, 1) : ""}${orgHtml(lead)}</div></div></article>
    <ul class="brt-rows">${sisa.slice(0, 4).map(barisMini).join("")}</ul></div>`;
}
const angkaBagian = (xs) => `<span class="brt-sp">${ikon("direktori", 14)}${esc(t("brt.hero.media", { n: angka(new Set(xs.map((r) => r.media)).size) }))}</span><span class="brt-sp">${ikon("kalender", 14)}${esc(t("brt.hero.30", { n: angka(n30(xs)) }))}</span>`;
function gambarBagian() {
  const el = document.getElementById("bagian"), sumber = sumberHtml(`${esc(t("brt.sumber"))} ${esc(tanggal(DIBANGUN))}.`);
  const blok = (id, ik, topik, judulHtml, lihat, isi, i, sub = "") => `<section class="brt-bagian"><div class="jm-wadah">${exHtml({ id, ikon: ik, topik, tingkat: "h2", judulHtml, subHtml: sub, isiHtml: isi, aksiHtml: lihat + aksiHtml({ csv: false }) + sumber })}</div></section>`;
  let html = blok("ex-sorotan", "berita", t("brt.sek.sorotan"), esc(t("brt.sek.sorotan.p")), "", majalah(B.filter((r) => umur(r.terbit) <= 30), null, false), 0, angkaBagian(B.filter((r) => umur(r.terbit) <= 30)));
  BAGIAN.forEach(([kunci, ks, ik], i) => {
    const xs = dalamBagian(ks); if (xs.length < 2) return;
    const semua = B.filter((r) => (r.kepakaran || []).some((k) => ks.includes(k))).length;
    const lihat = `<button type="button" class="brt-semua" data-lihat="${esc(ks.join(","))}">${ikon("daftar2", 16)}<span>${esc(t("brt.lihat.t"))}</span><b class="brt-semua-n">${esc(angka(semua))}</b></button>`;
    html += blok("ex-" + kunci, ik, t("brt.sek." + kunci), hlHtml("brt.sek.j", angka(xs.length), { tek: t("brt.sek." + kunci).toLowerCase() }), lihat, majalah(xs, ks, i % 2 === 0), i + 1, angkaBagian(xs));
  });
  el.innerHTML = html;
}
const GRUP = [["hari", (u) => u < 1], ["minggu", (u) => u < 7], ["bulan", (u) => u < 30], ["lama", () => true]];
const grupDari = (iso) => { const u = umur(iso); return GRUP.find(([, f]) => f(u))[0]; };

function itemBerita(r) {
  const chips = orgHtml(r), bagi = urlAman(r.url) ? `<details class="brt-bagi"><summary title="${esc(t("bagi.grup"))}" aria-label="${esc(t("bagi.grup"))}">${ikon("bagikan", 18)}</summary><div class="brt-bagi-m">${bagikanHtml({ url: urlAman(r.url), judul: r.judul, kelas: "kecil" })}</div></details>` : "";
  return `<li class="brt-item">${tautanHtml(r, sampulHtml(r, "brt-s169", 320, 180, true), "brt-gbr")}<div class="brt-isi">${tautanHtml(r, esc(r.judul), "brt-judul")}${chipMediaHtml(r)}${chips ? `<div class="brt-label">${chips}</div>` : ""}${tombolDiskusiHtml(r.id)}</div>${bagi}</li>`;
}
/** Tampilan daftar: baris ringkas (gambar kecil, judul, media dan tanggal, label). */
const barisBerita = (r) => `<li class="brt-br">${tautanHtml(r, sampulHtml(r, "brt-sm", 120, 80), "brt-gbr")}<div class="brt-brt">${tautanHtml(r, esc(r.judul), "brt-judul")}${chipMediaHtml(r)}<div class="brt-label">${tagHtml(r, 2)}${orgHtml(r)}</div>${tombolDiskusiHtml(r.id)}</div></li>`;
function durasi(d) { const j = Math.floor(d / 3600), m = Math.floor((d % 3600) / 60), s = String(d % 60).padStart(2, "0"); return j ? `${j}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`; }
function itemVideo(r) {
  const lencana = r.jenis === "resmi" ? "jm-pil-ok" : "";
  return `<li><a class="brt-kartu" href="${esc(urlAman(r.url))}" target="_blank" rel="noopener noreferrer" title="${esc(t("brt.buka"))}">
    <span class="brt-gambar"><img src="https://i.ytimg.com/vi/${encodeURIComponent(r.id)}/mqdefault.jpg" width="320" height="180" alt="" loading="lazy" decoding="async">${r.durasi_detik ? `<span class="brt-durasi">${durasi(r.durasi_detik)}</span>` : ""}</span>
    <span class="brt-judul">${esc(r.judul)}</span>
    <span class="brt-meta"><span>${esc(r.kanal)}</span><span class="jm-pil ${lencana}">${esc(t("brt." + r.jenis))}</span><span>${esc(tanggal(r.terbit.slice(0, 10)))}</span></span></a></li>`;
}

function gambarIsi() {
  const rows = saring();
  document.querySelector("#ex-semua .jm-ex-j").innerHTML = hlHtml("brt.ex.semua.j", angka(rows.length), { total: angka(baris().length), jenis: t("brt.tab." + S.tab).toLowerCase() });
  const el = document.getElementById("isi");
  if (!rows.length) { el.innerHTML = `<p class="brt-lead">${esc(t("brt.kosong"))}</p>`; return; }
  S.n = Math.min(S.n, Math.ceil(rows.length / LANJUT));
  const potong = rows.slice((S.n - 1) * LANJUT, S.n * LANJUT);
  let html;
  if (S.tab === "video") html = `<ul class="brt-video">${potong.map(itemVideo).join("")}</ul>`;
  else {
    html = "";
    let g = "";
    for (const r of potong) {
      const k = grupDari(r.terbit);
      if (k !== g) { html += `${g ? "</ul>" : ""}<h3 class="brt-grup">${esc(t("brt.g." + k))}</h3><ul class="brt-daftar ${TAMPIL === "daftar" ? "brt-ldf" : "brt-grid"}">`; g = k; }
      html += TAMPIL === "daftar" ? barisBerita(r) : itemBerita(r);
    }
    html += "</ul>";
  }
  html += paginasiHtml({ hal: S.n, total: rows.length, per: LANJUT, satuan: "jm.pag.u.berita" });
  el.innerHTML = html;
  if (S.tab === "berita") isiHitung(el, "berita");
}

function tulisUrl() {
  const u = new URL(location.href);
  for (const k of ["tab", "q", "tek", "media", "periode", "bahasa"]) { const v = S[k]; !v || (k === "tab" && v === "berita") ? u.searchParams.delete(k) : u.searchParams.set(k, v); }
  history.replaceState(null, "", u);
}
/** Chrome sinkron, daftar berat sesudah satu bingkai tercat. */
function ubah(sinkron) {
  S.n = 1; sinkron && sinkron(); aturSaring(); tulisUrl(); nanti(gambarIsi);
}

async function mulai() {
  document.getElementById("isi").innerHTML = hantuHtml(6);
  try {
    const [b, v, f] = await Promise.all([muat("berita"), muat("video"), muat("berita_foto").catch(() => ({}))]);
    FOTO = f || {};
    SEKARANG = Date.now();
    B = b.baris.filter(beritaRelevan).map((r) => { const media = namaMedia(r.media); return { ...r, media, _cari: norm(`${r.judul} ${media}`) }; }).sort((x, y) => y.terbit.localeCompare(x.terbit));
    V = v.baris.map((r) => ({ ...r, _cari: norm(`${r.judul} ${r.kanal}`) })).sort((x, y) => y.terbit.localeCompare(x.terbit));
    DIBANGUN = b.dibangun_pada;
    pasangBasi(document.getElementById("khUbin")?.closest("section"), DIBANGUN, (n) => t("umur.basi", { tanggal: tanggal(DIBANGUN), n: angka(n) }), 7);
    document.querySelector("#semua .jm-ex-aksi").innerHTML = aksiHtml({ csv: false }) + sumberHtml(`${esc(t("brt.sumber"))} ${esc(tanggal(DIBANGUN))}.`);
  } catch { document.getElementById("isi").innerHTML = galatHtml(); return; }
  const p = new URLSearchParams(location.search);
  for (const k of Object.keys(S)) if (p.has(k) && k !== "n") S[k] = p.get(k);
  if (p.has("teknologi")) S.tek = p.get("teknologi");
  if (S.tab !== "video") S.tab = "berita";
  pasangTerbitan(document.getElementById("rilisResmi"), { judul: "kbl.brt.j", saring: (x) => !x.aturan && !RE_LELANG.test(x.judul) }).then(() => { const b = document.getElementById("bagRilis"); b.hidden = !b.querySelector(".jm-ex"); });
  gambarAngka(); gambarBagian(); gambarRingkas(); gambarTab(); gambarPil(); gambarSaring(); gambarIsi();
  gambarPeta(); gambarRekap();
  gambarAnalisis(document.getElementById("analisis"), { B, FOTO, dibangun: DIBANGUN });
  Promise.all([muat("organisasi?ringkas"), muat("program").catch(() => ({ baris: [] })), muat("regulasi").catch(() => ({ baris: [] }))]).then(([o, p, r]) => { ORG = new Map(o.baris.map((x) => [x.id, x.singkatan || x.nama])); PRG = p.baris; REG = r.baris; gambarBagian(); gambarRingkas(); gambarIsi(); }).catch(() => {});
}

(async () => {
  await mulaiHalaman();
  ringkasPonsel({ buka: "#ex-sorotan,#ex-peta", per: 5, daftar: ".brt-daftar,.brt-dua,.brt-an-sorot,.brt-an-grid" });
  document.getElementById("semua").innerHTML = exHtml({ id: "ex-semua", ikon: "berita", topik: t("brt.ex.semua.ey"), judulHtml: "", subHtml: esc(t("brt.ex.semua.sub")),
    isiHtml: `<div class="jm-tab" role="tablist" id="tab"></div><div class="jm-pils brt-pils" id="pilTek" role="group"></div><div class="jm-saring" id="saring"></div><div class="brt-tampil-baris" id="brtTampilBaris"><div id="brtTampil"></div></div><div id="isi" role="tabpanel"></div>`, aksiHtml: " " });
  TAMPIL = pasangTampilan(document.getElementById("brtTampil"), { kunci: "berita", t, ikon, saatUbah: (v) => { TAMPIL = v; nanti(gambarIsi); } })();
  document.getElementById("pilTek").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tek]"); if (!b || b.dataset.tek === S.tek) return;
    ubah(() => { S.tek = b.dataset.tek; document.getElementById("f-tek").value = S.tek; });
  });
  document.addEventListener("jm:bahasa", () => { if (B) { gambarPil(); aturSaring(); nanti(gambarIsi); } });
  document.getElementById("isi").addEventListener("click", (e) => {
    if (e.target.closest("[data-aksi=ulang]")) return mulai();
    const ds = e.target.closest("[data-ds]");
    if (ds) { const r = B.find((x) => x.id === ds.dataset.ds); return bukaDiskusi({ jenis: "berita", id: r.id, judul: r.judul, url: "/diskusi?jenis=berita&id=" + encodeURIComponent(r.id) }, () => isiHitung(ds.parentElement, "berita")); }
    const pg = e.target.closest("[data-hal]"); if (pg) { S.n = Number(pg.dataset.hal); sorotHalaman(pg, S.n); nanti(gambarIsi); return keSemua(); }
    const c = e.target.closest("[data-topik]"); if (c) { ubah(() => { S.tek = c.dataset.topik; document.getElementById("f-tek").value = S.tek; }); }
  });
  document.getElementById("tab").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tab]"); if (!b || b.dataset.tab === S.tab) return;
    ubah(() => { S.tab = b.dataset.tab; S.media = ""; if (S.tab === "video") { S.tek = ""; S.bahasa = ""; } gambarTab(); gambarSaring(); });
  });
  document.getElementById("ringkasan").addEventListener("click", (e) => { const b = e.target.closest("[data-mode]"); if (!b) return; S.mode = b.dataset.mode; for (const x of b.parentElement.children) x.setAttribute("aria-pressed", String(x === b)); nanti(gambarRingkas); });
  document.querySelector("main").addEventListener("click", (e) => {
    if (e.target.closest("#isi, #saring, #tab")) return;
    const c = e.target.closest("[data-cari]"); if (c && !c.closest("#brPn")) return cariKe(c.dataset.cari);
    const k = e.target.closest("[data-topik],[data-media],[data-lihat],[data-org]"); if (!k) return;
    ubah(() => { S.tab = "berita"; if (k.dataset.lihat) S.tek = k.dataset.lihat; else if (k.dataset.topik) S.tek = k.dataset.topik; else if (k.dataset.org) S.org = k.dataset.org; else S.media = k.dataset.media; gambarTab(); gambarSaring(); });
    keSemua();
  });
  addEventListener("error", (e) => { const i = e.target; if (i.tagName !== "IMG" || !i.closest(".brt-sampul,.brt-lg,.brt-lb")) return; if (i.dataset.fav) { i.src = i.dataset.fav; i.className = "brt-fv"; delete i.dataset.fav; } else i.remove(); }, true);
  const cariTunda = debounce(() => ubah(() => {}), 120);
  const sr = document.getElementById("saring");
  sr.addEventListener("input", (e) => { if (e.target.id === "f-q") { S.q = e.target.value; cariTunda(); } });
  sr.addEventListener("change", (e) => { const k = e.target.id.slice(2); if (e.target.id.startsWith("f-") && k in S && k !== "q") ubah(() => { S[k] = e.target.value; }); });
  sr.addEventListener("click", (e) => { if (e.target.closest("#f-hapus")) ubah(() => { Object.assign(S, { q: "", tek: "", media: "", periode: "", bahasa: "", org: "" }); gambarSaring(); }); });
  tabUtama = tabHalaman("brtTab", { label: "brt.eyebrow", judul: "brt.title", tab: [
    { k: "terbaru", ikon: "berita", teks: "brt.t.terbaru", panel: "pnBrTerbaru", muat: async () => {} },
    { k: "analisis", hash: "analisis-berita", ikon: "analisis", teks: "brt.t.analisis", panel: "pnBrAnalisis", muat: async () => {} },
    { k: "semua", hash: "semua-berita", ikon: "daftar", teks: "brt.t.semua", panel: "pnBrSemua", muat: async () => {} },
  ] });
  await mulai();
  if (["q", "tek", "media", "org"].some((k) => S[k])) tabUtama.buka("semua");
})();
