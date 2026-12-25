/* /saya kartu Pendana (G45-1004; ALUR gelombang 4 §9). Dua mode: "Proyek saya" (kebutuhan dana disetujui milik organisasiku -> 10 pendana teratas)
   dan "Pilih pendana" (satu profil pendana -> kebutuhan dana disetujui yang cocok). Skor dihitung inti/cocok_pendana.js (ALGORITMA §3), tidak diubah di sini.
   Wajib tampil (Q-03): label "kecocokan data, bukan rekomendasi", tanda Hipotesis, dan untuk bidang asal_bidang = "teramati"
   catatan "teramati dari portofolio, bukan pernyataan pendana". Uraian kebutuhan ditulis pengguna: tampil sebagai teks (esc).
   INP: mode, pilihan, dan nomor halaman berubah seketika; daftar digambar lewat nanti(). */
import { t, ada, angka, tanggal } from "/i18n.js";
import { api, esc, ikon, nanti, rupiah, hantuHtml, galatHtml } from "/inti/umum.js";
import { exHtml, pilihHtml } from "/inti/komponen.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";
import { hipPil } from "/inti/bukti.js";
import { KOMPONEN_PENDANA, skorPendana, cocokkanPendana, keUsd } from "/inti/cocok_pendana.js";
import { siapTautan, rinci, kodeProvinsi, namaProvinsiKode, tautProyek, tautOrg, naikkan } from "/inti/tautan.js";
import { tombolPerkenalanHtml } from "/perkenalan.js";
import { namaProyek } from "/inti/nama_proyek.js";

if (!document.querySelector('link[href="/saya_pendana.css"]')) document.head.insertAdjacentHTML("beforeend", '<link rel="stylesheet" href="/saya_pendana.css">');
const PER = 5;
const ambil = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.json(); });
const hariIni = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const uang = (n, mu) => (mu === "USD" ? `US$ ${angka(n)}` : rupiah(n, { ringkas: true }));
const usd = (n) => `US$ ${angka(n >= 1e6 ? n / 1e6 : n, { desimal: n >= 1e6 && n % 1e6 ? 1 : 0 })}${n >= 1e6 ? " " + t("pdn.juta") : ""}`;
const labelTek = (k) => (ada("pj.tek." + k) ? t("pj.tek." + k) : k);
const persen = (x) => angka(x * 100, { desimal: 0 }) + "%";

export async function pasangPendanaSaya(el) {
  const S = { mode: "proyek", profil: null, dana: [], milik: [], proyek: new Map(), pilihDana: "", pilihPendana: "", hal: 1, galat: null };
  const bungkus = (isiHtml) => exHtml({ id: "syPendana", ikon: "kartu", topik: t("pdn.ey"), judulHtml: esc(t("pdn.j")) + " " + hipPil({ cara: t("pdn.hip") }), subHtml: esc(t("pdn.sub")), isiHtml });

  /* kebutuhan dana -> masukan rumus. Proyek yang tak ada di potret: teknologi kosong, jadi tak ada pendana yang lolos gerbang keras. */
  const kebutuhan = (d) => { const p = S.proyek.get(d.proyek_id); return { teknologi: p?.teknologi, provinsi: kodeProvinsi(p?.lokasi?.provinsi), status: p?.status?.[0]?.nilai, jenis: d.jenis, jumlah: d.jumlah, mata_uang: d.mata_uang }; };
  const opsi = () => ({ kurs: S.profil.kurs?.usd_idr ?? null, T: hariIni() });
  const namaDana = (d) => { const p = S.proyek.get(d.proyek_id); return `${p ? namaProyek(p) : d.proyek_id}, ${uang(d.jumlah, d.mata_uang)}`; };

  async function muat() {
    el.innerHTML = bungkus(hantuHtml(3));
    try {
      const [profil, dana, org, proyek] = await Promise.all([ambil("/data/pendana_profil.json"), api("/api/proyek-dana"), api("/api/org/saya").catch(() => ({ organisasi: [] })), ambil("/data/proyek.json"), siapTautan("org", "proyek").catch(() => {})]);
      const orgSaya = new Set((org.organisasi || []).filter((o) => o.status !== "tertahan").map((o) => o.organisasi_id));
      Object.assign(S, { profil, dana: dana.baris || [], proyek: new Map(proyek.baris.map((p) => [p.id, p])), galat: null });
      S.milik = S.dana.filter((d) => orgSaya.has(d.organisasi_id));
      S.pilihDana = String(S.milik[0]?.id ?? ""); S.pilihPendana = S.profil.baris[0]?.id ?? "";
      if (!S.milik.length) S.mode = "pendana";
    } catch (e) { S.galat = e.kode || "umum"; }
    nanti(gambar);
  }

  /* batang komponen: panjang = nilai 0..1, tanpa lintasan; nilainya juga ditulis sebagai teks */
  function komponenHtml(k, profil) {
    return `<dl class="pd-komp">${KOMPONEN_PENDANA.map((n) => {
      const v = k[n], teramati = profil?.asal_bidang?.[n] === "teramati";
      const alasan = v == null ? t("pdn.a.kosong") : t(`pdn.a.${n}.${v === 1 ? "ya" : v === 0 ? "tidak" : "sebagian"}`);
      return `<div><dt>${esc(t("pdn.k." + n))}${teramati ? `<span class="jm-pil jm-pil-warn pd-amati">${esc(t("pdn.teramati"))}</span>` : ""}</dt><dd>${v == null ? `<span class="pd-kosong">${esc(t("pdn.tanpa_data"))}</span>` : `<svg class="pd-batang" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false"><rect x="0" y="0" width="${esc((Math.max(v, 0.02) * 100).toFixed(1))}" height="8" rx="2"/></svg><b>${esc(persen(v))}</b>`}<small>${esc(alasan)}</small></dd></div>`;
    }).join("")}</dl>`;
  }
  const adaTeramati = (s) => ["tiket", "tahap"].some((n) => s?.asal_bidang?.[n] === "teramati");
  const profilRingkasHtml = (s) => {
    const tiket = s.tiket_min_usd != null || s.tiket_maks_usd != null ? t("pdn.tiket_rentang", { a: s.tiket_min_usd != null ? usd(s.tiket_min_usd) : "?", b: s.tiket_maks_usd != null ? usd(s.tiket_maks_usd) : "?" }) : t("pdn.tanpa_data");
    const u = /^https:\/\//.test(s.sumber_url || "") ? s.sumber_url : "";
    return `<p class="pd-profil"><span>${esc(t("pdn.p.instrumen"))}: ${esc((s.instrumen || []).map((i) => t("kr.dana.jenis." + i)).join(", ") || t("pdn.tanpa_data"))}</span><span>${esc(t(s.asal_bidang?.tiket === "teramati" ? "pdn.p.rentang_nilai" : "pdn.p.tiket"))}: ${esc(tiket)}</span><span>${esc(t("pdn.p.tahap"))}: ${esc((s.tahap || []).map((x) => (ada("pdn.tahap." + x) ? t("pdn.tahap." + x) : x)).join(", ") || t("pdn.tanpa_data"))}</span></p>
      ${adaTeramati(s) ? `<p class="pd-catat pd-catat-amati">${ikon("info", 16)}<span>${esc(t("pdn.teramati_d"))}</span></p>` : ""}
      ${s.jumlah_proyek || s.jumlah_skema ? `<p class="pd-asal">${esc(t("pdn.dari_catatan", { p: angka(s.jumlah_proyek || 0), s: angka(s.jumlah_skema || 0) }))}</p>` : ""}
      <p class="pd-asal">${esc(t("pdn.asal", { tgl: tanggal(s.tanggal_periksa) }))}${u ? ` <a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t("pdn.sumber_profil"))}</a>` : ""}</p>`;
  };
  const kenalHtml = (jenis, id, nama, rujukan) => (id ? tombolPerkenalanHtml({ jenis, id, nama, tujuan: "pendanaan", rujukan, kelas: "jm-tbl jm-tbl-kecil" }) : `<small class="pd-kosong">${esc(t("pdn.tanpa_profil"))}</small>`);
  const orgHtml = (id) => tautOrg(id); // tautOrg meng-escape nama dan id
  const kepalaKartuHtml = (judulFn, skor) => `<header class="pd-kh"><h3>${judulFn()}</h3><p class="pd-skor"><b>${esc(persen(skor))}</b><span>${esc(t("pdn.skor"))}</span></p></header>`;

  function daftarProyek() {
    const d = S.milik.find((x) => String(x.id) === S.pilihDana);
    if (!d) return `<div class="jm-kosong" role="status">${ikon("kartu", 32)}<p>${esc(t("pdn.kosong_milik"))}</p><a class="jm-tbl" href="/portal">${esc(t("pdn.ke_portal"))}</a></div>`;
    const hasil = cocokkanPendana(S.profil.baris, kebutuhan(d), opsi());
    if (!hasil.length) return `<div class="jm-kosong" role="status">${ikon("info", 32)}<p>${esc(t("pdn.kosong_cocok"))}</p></div>`;
    const tampil = hasil.slice((S.hal - 1) * PER, S.hal * PER);
    return `<ul class="pd-daftar">${tampil.map((h) => {
      const s = S.profil.baris.find((x) => x.id === h.id), o = rinci("org", s.nama);
      return `<li class="pd-kartu">${kepalaKartuHtml(() => `${esc(s.nama)}<small>${esc(s.jenis_pendana || "")}</small>`, h.skor)}${komponenHtml(h.komponen, s)}${profilRingkasHtml(s)}<div class="pd-aksi">${o ? `<a class="jm-tbl jm-tbl-kecil" href="${esc(o.href)}">${ikon("gedung", 16)}<span>${esc(t("pdn.profil_org"))}</span></a>` : ""}${kenalHtml("organisasi", o?.id, s.nama, d.proyek_id)}</div></li>`;
    }).join("")}</ul>${paginasiHtml({ hal: S.hal, total: hasil.length, per: PER, satuan: "pdn.u_pendana" })}`;
  }
  function daftarPendana() {
    const s = S.profil.baris.find((x) => x.id === S.pilihPendana);
    if (!s) return `<div class="jm-kosong" role="status">${ikon("info", 32)}<p>${esc(t("pdn.kosong_cocok"))}</p></div>`;
    const hasil = S.dana.map((d) => ({ d, h: skorPendana(s, kebutuhan(d), opsi()) })).filter((x) => x.h?.dinilai).sort((a, z) => z.h.skor - a.h.skor || z.d.id - a.d.id);
    const kepalaHtml = () => `<div class="pd-kartu pd-terpilih"><header class="pd-kh"><h3>${esc(s.nama)}<small>${esc(s.jenis_pendana || "")}</small></h3></header><p class="pd-profil"><span>${esc(t("pdn.p.teknologi"))}: ${esc((s.teknologi || []).map(labelTek).join(", "))}</span></p>${profilRingkasHtml(s)}</div>`;
    if (!hasil.length) return `${kepalaHtml()}<div class="jm-kosong" role="status">${ikon("info", 32)}<p>${esc(t(S.dana.length ? "pdn.kosong_proyek" : "pdn.kosong_dana"))}</p></div>`;
    const tampil = hasil.slice((S.hal - 1) * PER, S.hal * PER);
    return `${kepalaHtml()}<ul class="pd-daftar">${tampil.map(({ d, h }) => {
      const p = S.proyek.get(d.proyek_id), kb = kebutuhan(d), u = keUsd(d.jumlah, d.mata_uang, opsi().kurs);
      return `<li class="pd-kartu">${kepalaKartuHtml(() => tautProyek(d.proyek_id, p ? namaProyek(p) : d.proyek_id), h.skor)}
        <p class="pd-profil"><span>${esc(labelTek(kb.teknologi))}</span>${kb.provinsi ? `<span>${esc(namaProvinsiKode(kb.provinsi))}</span>` : ""}<span>${esc(t("kr.dana.jenis." + d.jenis))}: ${esc(uang(d.jumlah, d.mata_uang))}${d.mata_uang === "IDR" && u ? ` (${esc(t("pdn.setara", { usd: usd(Math.round(u)) }))})` : ""}</span><span>${orgHtml(d.organisasi_id)}</span></p>
        <p class="pd-uraian">${esc(d.uraian)}</p>${komponenHtml(h.komponen, s)}<div class="pd-aksi">${kenalHtml("organisasi", d.organisasi_id, rinci("org", d.organisasi_id)?.nama || d.organisasi_id, d.proyek_id)}</div></li>`;
    }).join("")}</ul>${paginasiHtml({ hal: S.hal, total: hasil.length, per: PER, satuan: "pdn.u_proyek" })}`;
  }

  function daftar() {
    const w = el.querySelector("#pdDaftar"); if (!w) return;
    w.setAttribute("aria-labelledby", "pdTab-" + S.mode);
    const adaPilih = S.mode !== "proyek" || S.milik.length > 0;
    const pilihanHtml = () => S.mode === "proyek"
      ? (S.milik.length ? pilihHtml({ id: "pdPilihDana", ikon: "proyek", label: t("pdn.f.proyek"), opsi: S.milik.map((d) => [d.id, namaDana(d)]), nilai: S.pilihDana }) : "")
      : pilihHtml({ id: "pdPilihPendana", ikon: "kartu", label: t("pdn.f.pendana"), opsi: S.profil.baris.toSorted((a, z) => a.nama.localeCompare(z.nama, "id")).map((s) => [s.id, s.nama]), nilai: S.pilihPendana });
    w.innerHTML = `${adaPilih ? `<div class="pd-bar"><div class="jm-medan"><span class="pd-l">${esc(t(S.mode === "proyek" ? "pdn.f.proyek" : "pdn.f.pendana"))}</span>${pilihanHtml()}</div></div>` : ""}<div id="pdHasil">${S.mode === "proyek" ? daftarProyek() : daftarPendana()}</div>`;
    naikkan(w);
  }
  function hasil() { const h = el.querySelector("#pdHasil"); if (h) { h.innerHTML = S.mode === "proyek" ? daftarProyek() : daftarPendana(); naikkan(h); } }

  function gambar() {
    if (S.galat === "fitur_belum_aktif") { el.innerHTML = ""; return; }
    if (S.galat) { el.innerHTML = bungkus(galatHtml(S.galat)); return; }
    const kurs = S.profil.kurs;
    el.innerHTML = bungkus(`<p class="pd-label">${ikon("info", 18)}<span><strong>${esc(t("pdn.label"))}</strong> ${esc(t("pdn.label_d"))}</span></p>
      <div class="sy-seg pd-seg" role="tablist" aria-label="${esc(t("pdn.tab.label"))}">${["proyek", "pendana"].map((m) => `<button type="button" role="tab" id="pdTab-${esc(m)}" data-pd-mode="${esc(m)}" aria-controls="pdDaftar" aria-selected="${esc(m === S.mode)}"${m === S.mode ? "" : ' tabindex="-1"'}>${ikon(m === "proyek" ? "proyek" : "kartu", 16)}<span>${esc(t("pdn.tab." + m))}</span></button>`).join("")}</div>
      <div id="pdDaftar" role="tabpanel"></div>
      <details class="pd-cara" data-jendela><summary>${ikon("metode", 16)}<span>${esc(t("bukti.cara"))}</span></summary><p>${esc(t("pdn.cara.d"))}</p><p>${esc(t("pdn.cara.kurs", { kurs: kurs?.usd_idr ? angka(kurs.usd_idr) : "-", tgl: kurs?.tanggal ? tanggal(kurs.tanggal) : "-", data: tanggal(S.profil.dibangun_pada) }))}</p></details>`);
    daftar();
  }

  el.addEventListener("click", (e) => {
    const m = e.target.closest("[data-pd-mode]");
    if (m) { S.mode = m.dataset.pdMode; S.hal = 1; for (const b of m.parentElement.children) { const on = b === m; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; } nanti(daftar); return; }
    const h = e.target.closest("[data-hal]");
    if (h && !h.disabled) { S.hal = +h.dataset.hal; sorotHalaman(h, S.hal); nanti(hasil); return; }
    if (e.target.closest("[data-aksi=ulang]")) muat();
  });
  el.addEventListener("change", (e) => {
    if (e.target.id === "pdPilihDana") S.pilihDana = e.target.value; else if (e.target.id === "pdPilihPendana") S.pilihPendana = e.target.value; else return;
    S.hal = 1; nanti(hasil);
  });
  el.addEventListener("keydown", (e) => {
    const b = e.target.closest?.("[data-pd-mode]"), s = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!b || !s) return;
    const semua = [...b.parentElement.children], n = semua[(semua.indexOf(b) + s + semua.length) % semua.length];
    n.focus(); n.click();
  });
  document.addEventListener("jm:bahasa", () => { if (S.profil) nanti(gambar); });
  await muat();
}
