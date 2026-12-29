/* /berkas-proyek: berkas siap ajukan untuk 12 jenis proyek, dan cara mengubah dampak menjadi rupiah (#dampak).
   Data: /data/berkas_proyek/<id>.json (kurasi), pemain.json (scripts/pipa/berkas_proyek.mjs), nilai_dampak.json.
   Biaya dan SROI tidak disimpan di data: dihitung di sini dengan alat /hitung yang sama, jadi angkanya selalu sejalan. */
import { t, angka, bahasa, bahasaData, tanggal } from "/i18n.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { esc, ikon, nanti, galatHtml, hantuHtml, rupiah } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { kabar } from "/inti/aksi_ex.js";
import { batang } from "/grafik.js";
import { buatD, nilaiAwal, jalankan, kepekaan, keAlamat } from "/hitung/nalar.js";

const isi = document.getElementById("isi"), SIMPAN = new Map(), L = (o) => (typeof o === "string" ? o : o?.[bahasa()] || o?.id || "");
const TAB = [["alasan", "ringkasan"], ["teknologi", "kajian"], ["biaya", "kalkulator"], ["pihak", "sambung"], ["jalan", "centang"]], DAMPAK = "dampak", PROYEK = "proyek";
let DAFTAR = [], kini = "", tabKini = TAB[0][0];
const ambil = (u) => { if (!SIMPAN.has(u)) SIMPAN.set(u, fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.json(); }).catch((e) => { SIMPAN.delete(u); throw e; })); return SIMPAN.get(u); };
const aman = (u) => (/^(https:\/\/|\/(?!\/))/.test(u || "") ? u : "");
const waktu = (w) => (w.length === 10 ? tanggal(w) : w);
const luarHtml = (url, nama) => (aman(url) ? `<a href="${esc(aman(url))}"${url.startsWith("/") ? "" : ' target="_blank" rel="noopener noreferrer"'}>${esc(nama)}</a>` : esc(nama));
const sumberHtml = (l) => (l?.length ? `<details class="kn-sumber"><summary>${esc(t("jm.sumber"))} (${angka(l.length)})</summary><ul class="pg-sumber">${l.map((s) => `<li>${luarHtml(s.url, s.nama)}, ${esc(waktu(s.tanggal))}</li>`).join("")}</ul></details>` : "");
const kartuHtml = (x, tambahHtml = "") => `<article class="kn-butir"><h3>${esc(L(x.judul))}</h3>${x.isi ? `<p>${esc(L(x.isi))}</p>` : ""}` + tambahHtml + `${x.href ? `<p class="kb-lanjut"><a class="jm-tbl jm-tbl-kecil" href="${esc(aman(x.href))}"><span>${esc(t("bp.buka"))}</span></a></p>` : ""}${sumberHtml(x.sumber)}</article>`;
const dlHtml = (a) => `<dl class="kn-dl">${a.map(([k, v]) => `<div><dt>${esc(t(k))}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>`;
const seksiHtml = (kunci, dalamHtml) => `<section class="kn-seksi"><h2>${esc(t("bp.s." + kunci))}</h2>` + dalamHtml + "</section>";
const kisiHtml = (a) => `<div class="kn-kisi">` + a.join("") + "</div>";
const barisTabelHtml = (kepala, r) => "<tr>" + r.map((selHtml, i) => `<td data-label="${esc(t(kepala[i]))}">` + selHtml + "</td>").join("") + "</tr>";
const tabelHtml = (kepala, baris) => `<div class="jm-gulir"><table class="jm-tabel"><thead><tr>${kepala.map((k) => `<th scope="col">${esc(t(k))}</th>`).join("")}</tr></thead><tbody>${baris.map((r) => barisTabelHtml(kepala, r)).join("")}</tbody></table></div>`;
const kosongTeksHtml = () => `<p class="jm-bantu">${esc(t("bp.kosong"))}</p>`;

/* ---------- hitungan: alat /hitung dijalankan dengan isian berkas ---------- */
async function hitung(id, isian) {
  const [{ alat }, berkas, teks, umum] = await Promise.all([import(`/hitung/alat/${id}.js`), ambil("/data/hitung_asumsi.json"), ambil(`/data/hitung/${id}.json`), ambil("/data/hitung/_umum.json")]);
  const data = {};
  await Promise.all([...new Set([...(alat.data || []), "potensi_atlas"])].map(async (n) => { data[n] = await ambil(`/data/${n}.json`); }));
  const D = buatD(data, berkas), { m } = nilaiAwal(alat, D, isian), b = bahasaData();
  return { alat, m, data, berkas, h: jalankan(alat, m, D), tt: (k) => teks[b]?.[k] ?? umum[b]?.[k] ?? teks.id[k] ?? umum.id[k] ?? k };
}
/** Kaki grafik hasil hitungan: asumsi alat Hitung yang dipakai, beserta sumber dan tanggalnya. */
const kakiHitungHtml = (sumber) => sumberHtml(sumber.filter((s) => /^https:/.test(s.url)).map((s) => ({ url: s.url, nama: s.judul, tanggal: String(s.tahun) })));
const nilaiTeks = (v, s, tt) => (v == null || !Number.isFinite(v) ? "-" : s === "Rp" ? rupiah(v, { ringkas: true }) : `${angka(v, { desimal: Math.abs(v) >= 100 || Number.isInteger(v) ? 0 : Math.abs(v) >= 10 ? 1 : 2 })}${s === "%" ? "%" : " " + (tt("satuan." + s) === "satuan." + s ? s : tt("satuan." + s))}`);
const petakHtml = (a) => `<dl class="pr-kpi">${a.map(([l, v]) => `<div><dt>${esc(l)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>`;
const keAlat = (id, isian) => `/hitung#${id}?${keAlamat(isian)}`;

async function biayaHtml(b) {
  const { h, tt, berkas } = await hitung(b.alat, b.isian);
  if (h.tolak.length) return seksiHtml("biaya", kosongTeksHtml());
  const u = h.ukuran ?? {}, ukur = [["irr", u.irr == null ? null : u.irr * 100, "%"], ["npv", u.npv, "Rp"], ["balik", u.balik, "tahun"], ["lcoe", u.lcoe, "Rp/kWh"], ["dscr", u.dscr, "x"]].filter(([, v]) => v != null);
  const utama = h.utama.map((x) => [tt("hasil." + x.id), nilaiTeks(x.nilai, x.satuan, tt)]), nama = new Set(utama.map(([l]) => l));
  const barisBiaya = (j) => (h[j] ? h[j].baris.filter((x) => x.nilai).map((x) => ({ label: tt("biaya." + x.id), v: Math.abs(x.nilai), teks: rupiah(x.nilai, { ringkas: true }) })).toSorted((x, y) => y.v - x.v) : []);
  const grafikHtml = (j) => { const a = barisBiaya(j); return a.length ? exHtml({ id: "bp-" + j, ikon: "kalkulator", tingkat: "h3", judulHtml: esc(tt("kotak." + j)), subHtml: esc(rupiah(h[j].total, { ringkas: true })), isiHtml: `<div class="kb-badan">` + batang(a, { label: tt("kotak." + j) }) + "</div>", kakiHtml: kakiHitungHtml(berkas.sumber) + esc(tanggal(berkas.dibangun_pada)) }) : ""; };
  return seksiHtml("biaya", petakHtml([...utama, ...ukur.map(([k, v, s]) => [tt("ukuran." + k), nilaiTeks(v, s, tt)]).filter(([l]) => !nama.has(l))]) + `<div class="pg-galeri">${grafikHtml("capex")}${grafikHtml("opex")}</div><p class="jm-bantu">${esc(t("bp.biaya_ket"))}</p><p class="kb-lanjut"><a class="jm-tbl jm-tbl-utama" href="${esc(keAlat(b.alat, b.isian))}"><span>${esc(t("bp.ubah_biaya"))}</span></a></p>`);
}
async function sroiHtml(b) {
  const { alat, m, data, berkas, h, tt } = await hitung("sroi", b.sroi);
  if (h.tolak.length) return seksiHtml("sroi", kosongTeksHtml());
  const k = kepekaan(alat, m, data, berkas).skenario, rasio = (x) => x?.utama?.[0]?.nilai, r = [k.buruk, k.tengah, k.baik].map(rasio), teksnya = (v) => (v == null ? "-" : angka(v, { desimal: 2 }));
  const barHtml = (id) => { const g = h.grafik.find((x) => x.id === id); return exHtml({ id: "bp-sroi-" + id, ikon: "grafik", tingkat: "h3", judulHtml: esc(tt("grafik." + id)), isiHtml: `<div class="kb-badan">` + batang(g.x.map((l, i) => ({ label: tt(l), v: g.seri[0].y[i], teks: rupiah(g.seri[0].y[i], { ringkas: true }) })).filter((x) => x.v > 0).toSorted((x, y) => y.v - x.v), { label: tt("grafik." + id) }) + "</div>", kakiHtml: kakiHitungHtml(berkas.sumber) + esc(tanggal(berkas.dibangun_pada)) }); };
  const baris = h.rancangan.map((x) => [esc(tt("rancang." + x.id)), esc(nilaiTeks(x.jumlah, x.satuan, tt)), esc(rupiah(x.nilai)), esc(tt(x.ket))]);
  return seksiHtml("sroi", petakHtml([["bp.rendah", r[0]], ["bp.tengah", r[1]], ["bp.tinggi", r[2]]].map(([l, v]) => [t(l), teksnya(v)])) + `<p>${esc(t("bp.sroi_arti", { n: teksnya(r[1]) }))}</p><div class="pg-galeri">${barHtml("dampak")}${barHtml("pihak")}</div>${tabelHtml(["bp.k.dampak", "bp.k.jumlah", "bp.k.harga", "bp.k.cara"], baris)}<p class="jm-bantu">${esc(L(b.sroi_ket))}</p><p class="kb-lanjut"><a class="jm-tbl jm-tbl-utama" href="${esc(keAlat("sroi", b.sroi))}"><span>${esc(t("bp.ubah_sroi"))}</span></a><a class="jm-tbl" href="#${DAMPAK}"><span>${esc(t("bp.dampak"))}</span></a></p>`);
}

/* ---------- lima tab ---------- */
const alasanHtml = (b) => seksiHtml("alasan", kisiHtml(b.alasan.map((x) => kartuHtml(x)))) + seksiHtml("integrasi", kisiHtml(b.integrasi.map((x) => kartuHtml(x))));
async function teknologiHtml(b) {
  const p = (await ambil("/data/berkas_proyek/pemain.json")).baris[b.id];
  const pilihan = b.pilihan_teknologi.map((x) => kartuHtml(x, `<p><span class="jm-pil${x.matang === "komersial" ? " jm-pil-ok" : x.matang === "riset" ? " jm-pil-warn" : ""}">${esc(t("bp.m." + x.matang))}</span></p>${dlHtml([["bp.cocok", L(x.cocok)]])}`));
  const risetHtml = p.riset.length ? `<ul class="bp-daftar">${p.riset.map((r) => `<li>${luarHtml(r.url, r.judul)}<small>${esc([r.kampus, r.jurnal, r.tahun].filter(Boolean).join(", "))}</small></li>`).join("")}</ul>` : kosongTeksHtml();
  const pakarHtml = p.pakar.length ? `<ul class="bp-daftar">${p.pakar.map((r) => `<li>${luarHtml(r.url, r.nama)}<small>${esc([r.kampus, t("bp.karya", { n: angka(r.karya) })].join(", "))}</small></li>`).join("")}</ul>` : kosongTeksHtml();
  const hibahHtml = p.hibah.length ? `<ul class="bp-daftar">${p.hibah.map((r) => `<li>${luarHtml(r.url, r.nama)}<small>${esc(t("bp.karya", { n: angka(r.karya) }))}</small></li>`).join("")}</ul>` : kosongTeksHtml();
  return seksiHtml("teknologi", kisiHtml(pilihan)) + seksiHtml("riset_buka", kisiHtml(b.riset_terbuka.map((x) => kartuHtml(x)))) + `<div class="kn-kisi">${seksiHtml("riset", risetHtml)}${seksiHtml("pakar", pakarHtml)}${seksiHtml("hibah", hibahHtml)}</div>`;
}
async function pihakHtml(b) {
  const p = (await ambil("/data/berkas_proyek/pemain.json")).baris[b.id], usd = (v) => (v == null ? "" : `USD ${angka(v / 1e6, { desimal: v < 1e7 ? 1 : 0 })} ${t("bp.juta")}`);
  const orgHtml = (id, nama) => (id ? luarHtml("/o/" + id, nama) : esc(nama ?? "-"));
  const pihakTabelHtml = tabelHtml(["bp.k.pihak", "bp.k.bayar", "bp.k.dapat", "bp.k.jaga"], b.pihak.map((x) => [`<b>${esc(L(x.judul))}</b>`, esc(L(x.bayar)), esc(L(x.dapat)), esc(L(x.jaga))]));
  const kerja = b.kerjasama.map((x) => kartuHtml(x, dlHtml([["bp.peran", L(x.peran)]])));
  const proyekHtml = p.proyek.length ? tabelHtml(["bp.k.proyek", "bp.k.mw", "bp.k.status", "bp.k.pemilik"], p.proyek.map((x) => [luarHtml("/p/" + encodeURIComponent(x.id), x.nama) + `<br><small>${esc(x.prov ?? "")}</small>`, x.mw == null ? "-" : angka(x.mw, { desimal: x.mw < 10 ? 1 : 0 }), esc(t("bp.st." + x.status)), orgHtml(x.org, x.pemilik)])) : kosongTeksHtml();
  const penyediaHtml = p.penyedia.length ? `<ul class="bp-daftar">${p.penyedia.map((x) => `<li>${x.org ? orgHtml(x.org, x.nama) : luarHtml(x.url, x.nama)}<small>${esc([...x.layanan, x.kota].filter(Boolean).join(", "))}</small></li>`).join("")}</ul>` : kosongTeksHtml();
  const pendanaHtml = p.pendana.length ? `<ul class="bp-daftar">${p.pendana.map((x) => `<li>${luarHtml(x.url, x.nama)}<small>${esc([x.jenis, x.min == null ? "" : t("bp.tiket", { a: usd(x.min), b: usd(x.maks) })].filter(Boolean).join(", "))}</small></li>`).join("")}</ul>` : kosongTeksHtml();
  return seksiHtml("untung", pihakTabelHtml) + seksiHtml("kerjasama", kisiHtml(kerja)) + seksiHtml("proyek", proyekHtml) + `<div class="kn-kisi">${seksiHtml("penyedia", penyediaHtml)}${seksiHtml("pendana", pendanaHtml)}</div><p class="kb-lanjut"><a class="jm-tbl" href="/jejaring?tek=${esc(b.teknologi[0])}"><span>${esc(t("bp.jejaring"))}</span></a></p>`;
}
const kunciUkur = (id) => "jm-berkas-ukur-" + id;
const baca = (id) => { try { return JSON.parse(localStorage.getItem(kunciUkur(id))) || {}; } catch { return {}; } };
const capai = (r) => (r?.a > 0 && Number.isFinite(r?.b) ? angka((r.b / r.a) * 100) + "%" : "-");
function jalanHtml(b) {
  const s = baca(b.id), isianHtml = (i, k, label) => `<input class="jm-isian bp-isian" type="number" min="0" step="any" data-ukur="${esc(i)}" data-sisi="${esc(k)}" value="${esc(s[i]?.[k] ?? "")}" aria-label="${esc(label)}">`;
  const ukurHtml = tabelHtml(["bp.k.ukur", "bp.k.cara_ukur", "bp.k.rencana", "bp.k.nyata", "bp.k.capai"], b.ukur.map((x, i) => [`<b>${esc(L(x.judul))}</b><br><small>${esc(L(x.satuan))}</small>`, esc(L(x.cara)), isianHtml(i, "a", `${L(x.judul)}: ${t("bp.k.rencana")}`), isianHtml(i, "b", `${L(x.judul)}: ${t("bp.k.nyata")}`), `<output data-capai="${Number(i)}">${esc(capai(s[i]))}</output>`]));
  const tahapHtml = `<ol class="bp-tahap">${b.pengembangan.map((x) => `<li><h3>${esc(L(x.judul))}</h3><p>${esc(L(x.isi))}</p><p class="kn-kenapa"><b>${esc(t("bp.syarat"))}</b> ${esc(L(x.syarat))}</p></li>`).join("")}</ol>`;
  return seksiHtml("tahap", tahapHtml) + seksiHtml("risiko", kisiHtml(b.risiko.map((x) => kartuHtml(x)))) + seksiHtml("ukur", ukurHtml + `<p class="jm-bantu">${esc(t("bp.ukur_ket"))}</p>`);
}
const GAMBAR = { alasan: alasanHtml, teknologi: teknologiHtml, biaya: async (b) => (await biayaHtml(b)) + (await sroiHtml(b)), pihak: pihakHtml, jalan: jalanHtml };

/* ---------- dari dampak ke rupiah ---------- */
async function dampakHtml() {
  const d = await ambil("/data/nilai_dampak.json"), bd = bahasaData(), met = new Map(d.metode.map((x) => [x.k, L(x.judul)]));
  const nilaiHtml = tabelHtml(["bp.k.dampak", "bp.k.satuan", "bp.rendah", "bp.tengah", "bp.tinggi", "bp.k.asal"], d.baris.map((x) => [`<b>${esc(x.dampak[bd])}</b>`, esc(x.satuan), esc(rupiah(x.rendah)), esc(rupiah(x.tengah)), esc(rupiah(x.tinggi)), `${esc(x.cara[bd])}${sumberHtml(x.sumber)}`]));
  const langkahHtml = `<ol class="bp-tahap">${d.langkah.map((x) => `<li><h3>${esc(L(x.judul))}</h3><p>${esc(L(x.isi))}</p></li>`).join("")}</ol>`;
  const metodeKartu = d.metode.map((x) => kartuHtml(x, `<p class="pg-rumus">${esc(L(x.rumus))}</p>${dlHtml([["bp.kapan", L(x.kapan)], ["bp.jebakan", L(x.jebakan)]])}`));
  const proksiHtml = tabelHtml(["bp.k.dampak", "bp.k.cara", "bp.k.rumus", "bp.k.data", "bp.k.angka", "bp.jebakan"], d.proksi.map((x) => [`<b>${esc(L(x.dampak))}</b><br><small>${esc(t("bp.p." + x.pihak))}</small>`, esc(met.get(x.metode) ?? ""), esc(L(x.rumus)), esc(L(x.data)), (x.angka ? `${esc(angka(x.angka.nilai))} ${esc(x.angka.satuan)}<br><small>${esc(L(x.angka.ket))}</small>` : "-") + sumberHtml(x.sumber), esc(L(x.jebakan))]));
  const kasusKartu = d.kasus.map((x) => kartuHtml({ judul: x.nama, isi: x.ket, sumber: x.sumber }, `<p class="kn-besar"><b>${esc(angka(x.sroi, { desimal: 2 }))}</b> ${esc(L(x.tempat))}, ${esc(x.tahun)}</p>`));
  return `<h2 id="bpJ" tabindex="-1">${esc(t("bp.dampak"))}</h2><p class="kn-jawab">${esc(t("bp.dampak_lead"))}</p><p class="kb-lanjut"><a class="jm-tbl jm-tbl-utama" href="/hitung#sroi"><span>${esc(t("bp.hitung_sroi"))}</span></a></p>${seksiHtml("langkah", langkahHtml)}${seksiHtml("nilai", nilaiHtml)}${seksiHtml("metode", kisiHtml(metodeKartu))}${seksiHtml("proksi", proksiHtml)}${seksiHtml("kasus", `<p class="kn-lead">${esc(t("bp.kasus_lead"))}</p>` + kisiHtml(kasusKartu))}${seksiHtml("aturan", kisiHtml(d.aturan.map((x) => kartuHtml(x))))}`;
}

/* ---------- rangka ---------- */
async function tab() {
  const w = document.getElementById("bpTab"), k = kini, tb = tabKini;
  w.innerHTML = hantuHtml(5);
  try { const b = await ambil(`/data/berkas_proyek/${k}.json`), dalamHtml = await GAMBAR[tb](b); if (k === kini && tb === tabKini && w.isConnected) w.innerHTML = dalamHtml; } catch (e) { console.error(e); if (k === kini) w.innerHTML = galatHtml("umum"); }
}
async function berkas() {
  const w = document.getElementById("bpIsi"), k = kini;
  w.innerHTML = hantuHtml(6);
  if (k === PROYEK) { try { const [m, d] = await Promise.all([import("/berkas-proyek_saya.js"), ambil("/data/plts_atap_hitung.json")]); if (k === kini) await m.gambarProyek(w, d.provinsi); } catch (e) { console.error(e); w.innerHTML = galatHtml("umum"); } return; }
  if (k === DAMPAK) { try { const dalamHtml = await dampakHtml(); if (k === kini) w.innerHTML = dalamHtml; } catch (e) { console.error(e); w.innerHTML = galatHtml("umum"); } return; }
  const b = DAFTAR.find((x) => x.id === k);
  w.innerHTML = `<div class="bp-kepala"><h2 id="bpJ" tabindex="-1">${esc(L(b.nama))}</h2><button type="button" class="jm-tbl" data-cetak>${ikon("pdf", 18)}<span>${esc(t("bp.cetak"))}</span></button></div><p class="kn-jawab">${esc(L(b.ringkas))}</p>
<div class="jm-seg kn-pilah" role="group" aria-label="${esc(t("bp.bagian"))}">${TAB.map(([x, ik]) => `<button type="button" data-tab="${esc(x)}" aria-pressed="${x === tabKini ? "true" : "false"}">${ikon(ik, 18)}<span>${esc(t("bp.t." + x))}</span></button>`).join("")}</div><div id="bpTab" class="kb-isi"></div>`;
  await tab();
}
function gambar() {
  const tombolHtml = (k, ik, nama, ket) => `<li><button type="button" data-k="${esc(k)}" aria-pressed="${k === kini ? "true" : "false"}">${ikon(ik, 20)}<span><b>${esc(nama)}</b>${ket ? `<small>${esc(ket)}</small>` : ""}</span></button></li>`;
  isi.innerHTML = `<div class="kb-tata"><ul class="kb-pilih" aria-label="${esc(t("bp.jenis"))}">${DAFTAR.map((b) => tombolHtml(b.id, b.ikon, L(b.nama))).join("")}${tombolHtml(DAMPAK, "transaksi", t("bp.dampak"), t("bp.dampak_kecil"))}${tombolHtml(PROYEK, "ubah", t("py.judul"), t("py.kecil"))}</ul><div id="bpIsi" class="kb-isi"></div></div>`;
  return berkas();
}
const simpanHash = () => history.replaceState(null, "", "#" + kini + (kini !== DAMPAK && kini !== PROYEK && tabKini !== TAB[0][0] ? "/" + tabKini : ""));
function dariHash() {
  const [k, tb] = decodeURIComponent(location.hash.slice(1)).split("/");
  if (k !== DAMPAK && k !== PROYEK && !DAFTAR.some((b) => b.id === k)) return false;
  kini = k; tabKini = TAB.some(([x]) => x === tb) ? tb : TAB[0][0]; return true;
}
/** Cetak: kelima tab digambar berurutan, sumber dibuka, lalu tampilan semula dikembalikan. */
async function cetak(tombol) {
  tombol.disabled = true;
  try {
    const w = document.getElementById("bpTab"), b = await ambil(`/data/berkas_proyek/${kini}.json`);
    const bagian = []; for (const [k] of TAB) bagian.push(await GAMBAR[k](b));
    const semuaHtml = bagian.map((x) => x).join("");
    w.innerHTML = semuaHtml;
    for (const d of w.querySelectorAll("details")) d.open = true;
    requestAnimationFrame(() => requestAnimationFrame(() => { print(); tombol.disabled = false; tab(); }));
  } catch (e) { console.error(e); tombol.disabled = false; kabar(t("galat.umum")); }
}

isi.addEventListener("click", (e) => {
  if (e.target.closest('[data-aksi="ulang"]')) { if (DAFTAR.length) nanti(berkas); else location.reload(); return; }
  const c = e.target.closest("[data-cetak]"); if (c) { nanti(() => cetak(c)); return; }
  const v = e.target.closest("[data-tab]"), b = e.target.closest("[data-k]");
  if (v && v.dataset.tab !== tabKini) { tabKini = v.dataset.tab; for (const x of isi.querySelectorAll("[data-tab]")) x.setAttribute("aria-pressed", String(x === v)); simpanHash(); nanti(tab); }
  if (b && b.dataset.k !== kini) { kini = b.dataset.k; for (const x of isi.querySelectorAll("[data-k]")) x.setAttribute("aria-pressed", String(x === b)); simpanHash(); nanti(async () => { await berkas(); if (matchMedia("(max-width:899px)").matches) document.getElementById("bpIsi").scrollIntoView({ block: "start" }); }); }
});
isi.addEventListener("input", (e) => {
  const { ukur, sisi } = e.target.dataset; if (ukur === undefined) return;
  const s = baca(kini); (s[ukur] ??= {})[sisi] = e.target.value === "" ? null : Number(e.target.value);
  try { localStorage.setItem(kunciUkur(kini), JSON.stringify(s)); } catch {}
  isi.querySelector(`[data-capai="${Number(ukur)}"]`).textContent = capai(s[ukur]);
});
addEventListener("hashchange", () => { if (DAFTAR.length && dariHash()) nanti(gambar); });
document.addEventListener("jm:bahasa", () => DAFTAR.length && nanti(gambar));

await mulaiHalaman();
try { DAFTAR = (await ambil("/data/berkas_proyek/indeks.json")).baris; if (!dariHash()) kini = DAFTAR[0].id; await gambar(); } catch (e) { console.error(e); isi.innerHTML = galatHtml("umum"); }
