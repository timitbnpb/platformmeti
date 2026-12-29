/* Panduan interaktif per energi di /hitung#panduan-<id> (K-3 PENGETAHUAN-MITRA). Data: /data/panduan_energi.json.
   Cek kelayakan memakai mesin hitung yang sama (nalar.js + alat/<id>.js): isian ringkas saja, asumsi yang dibaca hitungan ditampilkan bersama sumbernya.
   Biaya dibaca dari hitung_asumsi.json, izin dari izin_kontrak.json lewat inti/izin_alur.js. Tidak ada angka yang ditulis di berkas ini. */
import { t, bahasaData, angka } from "/i18n.js";
import { esc, ikon, nanti, debounce, hantuHtml } from "/inti/umum.js";
import { sumberHtml, exHtml } from "/inti/komponen.js";
import { hipPil } from "/inti/bukti.js";
import { ANGKA, buatD, nilaiAwal, jalankan, keAlamat } from "/hitung/nalar.js";

const ambil = async (u) => { const r = await fetch(u, { credentials: "same-origin" }); if (!r.ok) throw new Error(u); return r.json(); };
const TAB = [["cek", "kalkulator"], ["data", "daftar2"], ["langkah", "palu"], ["biaya", "kartu"], ["risiko", "peringatan"], ["rawat", "metode"]];

export async function bukaPanduan(wadah, id, { umum, hidup }) {
  wadah.innerHTML = hantuHtml(6);
  const [d, berkas] = await Promise.all([ambil("/data/panduan_energi.json"), ambil("/data/hitung_asumsi.json")]);
  const e = d.energi.find((x) => x.id === id);
  if (!hidup()) return null;
  if (!e) { location.hash = ""; return null; }
  const L = (o) => o?.[bahasaData()] ?? o?.id ?? "";
  const tu = (k) => umum[bahasaData()]?.[k] ?? umum.id?.[k] ?? k;
  const sumber = new Map([...d.sumber, ...berkas.sumber].map((s) => [s.id, s]));
  let tab = "cek", alatId = e.cek.alat[0] ?? null, muatan = null, ubahan = {}, izin = null;
  const centang = new Set(), sudah = new Set();

  /* rujukan butir: [sumber_id, halaman] | ["reg:<id>"] | ["alat:<id>"] | ["laut:<bagian>"] */
  const rujukHtml = (s) => s.map(([k, hal]) => {
    const [jenis, sisa] = k.split(":");
    if (jenis === "reg") { const r = d.regulasi.find((x) => x.id === sisa); return `<a href="/regulasi?id=${esc(encodeURIComponent(sisa))}">${esc(r.nama)}</a>`; }
    if (jenis === "alat") return `<a href="#${esc(sisa)}">${esc(t("pe.s.alat", { nama: tu(`alat.${sisa}.nama`) }))}</a>`;
    if (jenis === "laut") return `<a href="/energi-laut">${esc(t("pe.s.laut"))}</a>`;
    const x = sumber.get(k), nama = `${x.judul.split(" (")[0]}, ${x.tahun}${hal ? ", " + t("pe.s.hal", { h: hal }) : ""}`;
    return x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(nama)}</a>` : esc(nama);
  }).join("; ");
  const pil = (a) => (a.tingkat_bukti === "hipotesis" ? " " + hipPil() : "");
  const butirHtml = (daftar, urut) => `<${urut ? "ol" : "ul"} class="pe-butir">${daftar.map((x) => `<li><p>${esc(L(x.t))}</p>${sumberHtml(rujukHtml(x.s))}</li>`).join("")}</${urut ? "ol" : "ul"}>`;
  const kotakHtml = (idk, judul, isiHtml) => (isiHtml ? exHtml({ id: idk, judulHtml: esc(judul), isiHtml, tingkat: "h3" }) : "");

  /* ---------- cek kelayakan ---------- */
  const muatAlat = async () => {
    if (!alatId || muatan?.id === alatId) return;
    const [{ alat }, teks] = await Promise.all([import(`/hitung/alat/${alatId}.js`), ambil(`/data/hitung/${alatId}.json`)]);
    const data = {};
    await Promise.all([...new Set([...(alat.data || []), "potensi_atlas"])].map(async (n) => { data[n] = await ambil(`/data/${n}.json`); }));
    muatan = { id: alatId, alat, teks, data };
    ubahan = {};
  };
  const tt = (k, p) => {
    const b = bahasaData(), s = muatan.teks[b]?.[k] ?? umum[b]?.[k] ?? muatan.teks.id?.[k] ?? umum.id?.[k] ?? k;
    return p ? s.replace(/\{(\w+)\}/g, (m, n) => (p[n] === undefined ? m : typeof p[n] === "number" ? angka(p[n], { desimal: Number.isInteger(p[n]) ? 0 : 2 }) : p[n]?.[b] ?? p[n])) : s;
  };
  const des = (v, d0) => d0 ?? (Math.abs(v) >= 100 || Number.isInteger(v) ? 0 : Math.abs(v) >= 10 ? 1 : 2);
  const sat = (s) => (tt("satuan." + s) !== "satuan." + s ? tt("satuan." + s) : s ?? "");
  const nilaiTeks = (v, s, d0) => {
    if (v == null || (typeof v === "number" && !Number.isFinite(v))) return "-";
    if (typeof v !== "number") return tt(String(v));
    if (s === "Rp") return "Rp " + angka(v, { desimal: 0 });
    return `${angka(v, { desimal: s === "tahun" ? 1 : des(v, d0) })}${s === "%" ? "%" : " " + sat(s)}`.trim();
  };
  const hitungCek = () => {
    const dibaca = new Set(), { alat, data } = muatan;
    const { m } = nilaiAwal(alat, buatD(data, berkas), ubahan);
    return { m, h: jalankan(alat, m, buatD(data, berkas, { catat: dibaca })), dibaca };
  };
  const kontrolHtml = (i, m) => {
    const fid = "pe-i-" + i.id, v = m[i.id];
    if (i.jenis === "pilihan" || i.jenis === "provinsi") {
      const opsi = i.jenis === "provinsi" ? muatan.data.potensi_atlas.baris.map((p) => [p.kode, p.provinsi]) : i.pilihan.map((x) => [x, tt(`pilihan.${i.id}.${x}`)]);
      return `<select class="jm-pilih" data-asli id="${esc(fid)}" data-isi="${esc(i.id)}">${opsi.map(([k, l]) => `<option value="${esc(k)}"${k === v ? " selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
    }
    if (i.jenis === "saklar") return `<input type="checkbox" class="hit-cek" id="${esc(fid)}" data-isi="${esc(i.id)}"${v ? " checked" : ""}>`;
    return `<input type="number" inputmode="decimal" class="jm-isian" id="${esc(fid)}" data-isi="${esc(i.id)}" step="any" min="${esc(i.min)}" max="${esc(i.maks)}" value="${esc(v)}" aria-describedby="${esc(fid)}-b">`;
  };
  const isianCek = (m) => muatan.alat.isian.filter((i) => i.ringkas && i.jenis !== "bulanan" && (!i.tampil || i.tampil(m)));
  const formHtml = (m) => `<div class="hit-form" id="pe-form">${isianCek(m).map((i) => `<div class="hit-isian"><p class="hit-label"><label for="pe-i-${esc(i.id)}">${esc(tt("isian." + i.id))}${i.satuan ? ` <small>${esc(sat(i.satuan))}</small>` : i.jenis === "persen" ? " <small>%</small>" : i.jenis === "rupiah" ? " <small>Rp</small>" : ""}</label></p>${kontrolHtml(i, m)}<p class="jm-bantu" id="pe-i-${esc(i.id)}-b">${esc(tt("bantu." + i.id))}</p></div>`).join("")}</div>`;
  const hasilHtml = ({ h, dibaca }) => {
    const { asumsi } = berkas;
    const tolak = h.tolak.length ? `<div class="jm-galat" role="alert">${ikon("peringatan", 24)}<ul>${h.tolak.map((x) => `<li>${esc(tt("isian." + x.isian))}: ${esc(tt(x.kunci, x.param))}</li>`).join("")}</ul></div>` : "";
    const utama = h.tolak.length ? "" : `<dl class="hit-utama">${h.utama.slice(0, 4).map((u) => `<div><dt>${esc(tt("hasil." + u.id))}</dt><dd>${esc(nilaiTeks(u.nilai, u.satuan, u.desimal))}</dd></div>`).join("")}</dl>`;
    const npv = h.ukuran?.npv;
    const vonis = npv == null ? "" : `<p class="pe-vonis">${ikon(npv >= 0 ? "perisai" : "peringatan", 20)}<span>${esc(t(npv >= 0 ? "pe.npv.pos" : "pe.npv.neg"))}</span></p>`;
    const ingat = h.peringatan?.length ? `<ul class="hit-ingat">${h.peringatan.map((p) => `<li>${ikon("peringatan", 16)}<span>${esc(tt(p.kunci, p.nilai))}</span></li>`).join("")}</ul>` : "";
    const nama = (k) => (tt("asumsi." + k) !== "asumsi." + k ? tt("asumsi." + k) : (bahasaData() === "en" ? asumsi[k].catatan_en : asumsi[k].catatan) || "");
    const baris = [...dibaca].filter(nama).map((k) => {
      const a = asumsi[k], s = sumber.get(a.sumber_id);
      return `<tr><td data-label="${esc(t("pe.k.asumsi"))}">${esc(nama(k))}</td><td class="jm-num" data-label="${esc(t("pe.k.nilai"))}">${esc(angka(a.nilai, { desimal: des(a.nilai) }))} ${esc(a.satuan ?? "")}</td><td data-label="${esc(t("pe.k.sumber"))}">${s ? esc(`${s.judul.split(" (")[0]}, ${s.tahun}`) : "-"}` + pil(a) + "</td></tr>";
    });
    const tabel = baris.length ? `<div class="jm-gulir"><table class="jm-tabel" aria-label="${esc(t("pe.rumus"))}"><thead><tr><th>${esc(t("pe.k.asumsi"))}</th><th>${esc(t("pe.k.nilai"))}</th><th>${esc(t("pe.k.sumber"))}</th></tr></thead><tbody>${baris.join("")}</tbody></table></div>` : "";
    return tolak + utama + vonis + ingat + `<p class="jm-bantu">${esc(tu("perkiraan"))}</p>` + kotakHtml("pe-rumus", t("pe.rumus"), `<p>${esc(L(e.cek.rumus))}</p>` + tabel);
  };
  const syaratHtml = () => `<fieldset class="pe-cek"><legend>${esc(t("pe.cek.syarat"))}</legend>${e.cek.syarat.map((x, i) => `<label><input type="checkbox" data-syarat="${esc(i)}"${centang.has(i) ? " checked" : ""}><span>${esc(L(x.t))} <small>${rujukHtml(x.s)}</small></span></label>`).join("")}<p class="pe-hitung" id="pe-hitung" role="status"></p></fieldset>`;
  const hitungSyarat = () => {
    const n = centang.size, m = e.cek.syarat.length, el = wadah.querySelector("#pe-hitung");
    if (el) el.textContent = `${t("pe.cek.hitung", { n, m })} ${t(n === m ? "pe.cek.semua" : "pe.cek.kurang")}`;
  };
  const cekHtml = () => {
    let hitungan = `<p>${esc(L(e.cek.rumus))}</p>`;
    if (muatan) {
      const r = hitungCek();
      const pilih = e.cek.alat.length > 1 ? `<p class="hit-label"><label for="pe-alat">${esc(t("pe.cek.alat"))}</label></p><select class="jm-pilih" data-asli id="pe-alat">${e.cek.alat.map((a) => `<option value="${esc(a)}"${a === alatId ? " selected" : ""}>${esc(tu(`alat.${a}.nama`))}</option>`).join("")}</select>` : "";
      hitungan = pilih + `${formHtml(r.m)}<div id="pe-hasil" aria-live="polite">${hasilHtml(r)}</div><p><a class="jm-tbl jm-tbl-utama" id="pe-buka" href="#${esc(alatId)}?${esc(keAlamat(ubahan))}">${ikon("kalkulator", 16)} ${esc(t("pe.cek.buka"))}</a></p>`;
    }
    const periksa = e.id === "surya" ? kotakHtml("pe-periksa", t("pe.periksa.j"), butirHtml(d.periksa_surya.butir)) : "";
    return syaratHtml() + kotakHtml("pe-hitungan", t("pe.cek.hitungJ"), hitungan) + periksa;
  };

  /* ---------- panel lain ---------- */
  const izinHtml = () => {
    const b = bahasaData(), daftar = izin ? izin.alur.langkahIzin(izin.data.tanya, e.izin.jenis) : [];
    const umumHtml = daftar.length ? `<ul class="hit-daftar">${daftar.map((x) => `<li><details><summary>${esc(x.q[b])}</summary><p>${esc(x.a[b])}</p><p class="jm-bantu">${esc((x.pasal || []).map((p) => `${izin.data.dok?.[p.dok]?.nama ?? p.dok} ${p.pasal}`).join("; "))}</p></details></li>`).join("")}</ul>` : "";
    return (e.izin.butir.length ? butirHtml(e.izin.butir) : "") + umumHtml + `<p><a class="jm-tbl" href="/izin-kontrak">${esc(tu("taut./izin-kontrak"))}</a></p>`;
  };
  const biayaHtml = () => {
    const baris = e.biaya.asumsi.map(({ kunci, nama }) => {
      const a = berkas.asumsi[kunci], s = sumber.get(a.sumber_id), f = (v) => angka(v, { desimal: des(v) });
      return `<tr><td data-label="${esc(t("pe.k.komponen"))}">${esc(L(nama))}</td><td class="jm-num" data-label="${esc(t("pe.k.nilai"))}">${esc(f(a.nilai))} ${esc(a.satuan ?? "")}</td><td class="jm-num" data-label="${esc(t("pe.k.rentang"))}">${a.rendah === a.tinggi ? "-" : esc(`${f(a.rendah)} - ${f(a.tinggi)}`)}</td><td data-label="${esc(t("pe.k.sumber"))}">${s ? esc(`${s.judul.split(" (")[0]}, ${String(a.tanggal ?? s.tahun).slice(0, 4)}${a.halaman ? ", " + t("pe.s.hal", { h: a.halaman }) : ""}`) : "-"}` + pil(a) + "</td></tr>";
    });
    const tabel = baris.length ? `<div class="jm-gulir"><table class="jm-tabel" aria-label="${esc(t("pe.biaya.j"))}"><thead><tr><th>${esc(t("pe.k.komponen"))}</th><th>${esc(t("pe.k.nilai"))}</th><th>${esc(t("pe.k.rentang"))}</th><th>${esc(t("pe.k.sumber"))}</th></tr></thead><tbody>${baris.join("")}</tbody></table></div>` : "";
    return `<p class="jm-bantu">${esc(t("pe.biaya.ket"))}</p>` + tabel + `${e.biaya.butir.length ? butirHtml(e.biaya.butir) : ""}${e.cek.alat.length ? `<p>${e.cek.alat.map((a) => `<a class="jm-tbl" href="#${esc(a)}">${ikon("kalkulator", 16)} ${esc(tu(`alat.${a}.nama`))}</a>`).join(" ")}</p>` : ""}`;
  };
  const isiPanel = (k) =>
    k === "cek" ? cekHtml()
    : k === "data" ? kotakHtml("pe-data", t("pe.data.j"), butirHtml(e.data))
    : k === "langkah" ? kotakHtml("pe-langkah", t("pe.langkah.j"), butirHtml(e.langkah, true) + (e.panduan.length ? `<p class="jm-bantu">${esc(t("pe.langkah.umum"))}</p><p>${e.panduan.map((p) => `<a class="jm-tbl" href="/panduan#g-${esc(p.id)}">${ikon("daftar2", 16)} ${esc(L(p.judul))}</a>`).join(" ")}</p>` : "")) + kotakHtml("pe-izin", t("pe.izin.j"), izin ? izinHtml() : hantuHtml(3))
    : k === "biaya" ? kotakHtml("pe-biaya", t("pe.biaya.j"), biayaHtml())
    : k === "risiko" ? kotakHtml("pe-risiko", t("pe.risiko.j"), butirHtml(e.risiko))
    : kotakHtml("pe-rawat", t("pe.rawat.j"), butirHtml(e.pemeliharaan));
  const gambarPanel = (k) => {
    const p = wadah.querySelector(`#pe-p-${k}`);
    if (!p) return;
    p.firstElementChild.innerHTML = isiPanel(k);
    sudah.add(k);
    if (k === "cek") hitungSyarat();
  };
  const muatIzin = async () => {
    const [data, alur] = await Promise.all([ambil("/data/izin_kontrak.json").catch(() => ({})), import("/inti/izin_alur.js")]);
    izin = { data, alur };
    if (hidup() && tab === "langkah") gambarPanel("langkah");
  };
  const pilihTab = (k, fokus) => {
    tab = k;
    for (const b of wadah.querySelectorAll('[role="tab"]')) { const on = b.dataset.tab === k; b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; if (on && fokus) b.focus(); }
    for (const p of wadah.querySelectorAll('[role="tabpanel"]')) p.hidden = p.dataset.panel !== k;
    wadah.querySelector(`[data-tab="${k}"]`)?.scrollIntoView({ block: "nearest", inline: "nearest" });
    nanti(() => { if (!hidup()) return; if (!sudah.has(k)) gambarPanel(k); if (k === "langkah" && !izin) muatIzin(); });
  };

  const rangka = () => {
    sudah.clear();
    wadah.innerHTML = `<div class="hit-alat pe">
<header class="hit-kepala"><a class="jm-tbl" href="#">${esc(tu("nav.galeri"))}</a><h2>${ikon(e.ikon, 24)} ${esc(t("pe.judul", { nama: L(e.nama) }))}</h2></header>
<p>${esc(L(e.ringkas))}</p>
<nav class="pe-energi" aria-label="${esc(t("pe.energi.label"))}">${d.energi.map((x) => `<a class="jm-chip" href="#panduan-${esc(x.id)}"${x.id === e.id ? ' aria-current="page"' : ""}>${ikon(x.ikon, 16)} ${esc(L(x.nama))}</a>`).join("")}</nav>
<div class="jm-tab" role="tablist" aria-label="${esc(t("pe.tab.label"))}">${TAB.map(([k, ik]) => `<button type="button" role="tab" id="pe-t-${esc(k)}" data-tab="${esc(k)}" aria-selected="${esc(k === tab)}" tabindex="${esc(k === tab ? 0 : -1)}">${ikon(ik, 18)}<span>${esc(t("pe.tab." + k))}</span></button>`).join("")}</div>
${TAB.map(([k]) => `<div role="tabpanel" id="pe-p-${esc(k)}" data-panel="${esc(k)}" aria-labelledby="pe-t-${esc(k)}"${k === tab ? "" : " hidden"}><div class="pe-panel"></div></div>`).join("")}
<p class="jm-bantu">${esc(L(d.penafian))}</p></div>`;
    gambarPanel(tab);
    if (tab === "langkah" && !izin) muatIzin();
  };

  const segarHasil = debounce(() => nanti(() => {
    if (!hidup() || !muatan) return;
    const r = hitungCek(), el = wadah.querySelector("#pe-hasil");
    if (el) el.innerHTML = hasilHtml(r);
    wadah.querySelector("#pe-buka")?.setAttribute("href", `#${alatId}?${keAlamat(ubahan)}`);
    // isian yang muncul atau hilang karena pilihan lain: bangun ulang formulir tanpa menyentuh kolom yang sedang diisi
    const kini = [...wadah.querySelectorAll("#pe-form [data-isi]")].map((x) => x.dataset.isi).join(), perlu = isianCek(r.m).map((i) => i.id).join();
    if (kini !== perlu) { const aktif = document.activeElement?.id; wadah.querySelector("#pe-form").outerHTML = formHtml(r.m); if (aktif) wadah.querySelector("#" + aktif)?.focus(); }
  }), 200);
  wadah.oninput = (ev) => {
    const s = ev.target.closest("[data-syarat]"), k = ev.target.closest("[data-isi]");
    if (s) { if (s.checked) centang.add(+s.dataset.syarat); else centang.delete(+s.dataset.syarat); hitungSyarat(); return; }
    if (ev.target.id === "pe-alat") { alatId = ev.target.value; muatAlat().then(() => { if (hidup()) gambarPanel("cek"); }); return; }
    if (!k || !muatan) return;
    const i = muatan.alat.isian.find((x) => x.id === k.dataset.isi);
    ubahan[i.id] = i.jenis === "saklar" ? k.checked : ANGKA.has(i.jenis) ? (k.value === "" ? NaN : +k.value) : k.value;
    segarHasil();
  };
  wadah.onclick = (ev) => { const b = ev.target.closest('[role="tab"]'); if (b) pilihTab(b.dataset.tab); };
  wadah.onkeydown = (ev) => {
    const b = ev.target.closest('[role="tab"]');
    if (!b || !["ArrowRight", "ArrowLeft", "Home", "End"].includes(ev.key)) return;
    ev.preventDefault();
    const i = TAB.findIndex(([k]) => k === b.dataset.tab), n = TAB.length;
    pilihTab(TAB[ev.key === "Home" ? 0 : ev.key === "End" ? n - 1 : (i + (ev.key === "ArrowRight" ? 1 : n - 1)) % n][0], true);
  };

  await muatAlat();
  if (!hidup()) return null;
  rangka();
  return { bahasaBaru: rangka };
}
