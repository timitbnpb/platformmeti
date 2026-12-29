/* Permintaan perkenalan (G45-206, G45-208; ALUR gelombang 4 §2): tombol "Minta perkenalan" di profil organisasi, dan kartu Perkenalan di /saya
   (keluar, masuk, pilihan menerima). Sekretariat yang menyambungkan; kontak tidak pernah lewat platform (KPV gelombang 4 §3 butir 68).
   Pesan ditampilkan sebagai teks (esc), tidak pernah HTML. INP: tab dan tombol berubah seketika, daftar digambar lewat nanti(). */
import { t, angka, tanggal, tanggalDariUnix } from "/i18n.js";
import { api, esc, ikon, nanti, galatTeks, galatHtml, hantuHtml, pesanHtml } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { pasangTabel } from "/admin_tabel.js";
import { tautOrang, siapTautan, naikkan } from "/inti/tautan.js";

export const TUJUAN = ["kerja_sama", "pendanaan", "pasokan", "riset", "lain"];
const MIN = 20, MAKS = 500;
const HIDUP = ["baru", "ditinjau", "menunggu_target"]; // masih bisa ditarik pemohon
const KELAS = { selesai: "jm-pil-ok", diteruskan: "jm-pil-ok", disetujui_target: "jm-pil-ok", ditolak: "jm-pil-bad", ditolak_target: "jm-pil-bad", ditarik: "jm-pil-mati", kedaluwarsa: "jm-pil-mati" };
export const pilStatusHtml = (s) => `<span class="jm-pil ${KELAS[s] || "jm-pil-warn"}">${esc(t("pkn.st." + s))}</span>`;
/** Pola yang sama dengan server (src/portal.js adaDataPribadi): surel atau deret 9 angka lebih. Server tetap hakimnya. */
export const adaKontak = (s) => /[^\s@]+@[^\s@]+\.[^\s@]+/.test(s) || /\d{9,}/.test(s.replace(/(?<=\d)[\s.\-()+](?=\d)/g, ""));
export const tautSasaranHtml = (jenis, ref, nama) => (jenis === "organisasi" ? `<a href="/o/${encodeURIComponent(ref)}">${esc(nama || ref)}</a>` : tautOrang(ref, nama || ref));
const tglHtml = (u) => (u ? esc(tanggal(tanggalDariUnix(u))) : "-");

/** Tombol di profil. jenis: "organisasi" | "orang". rujukan (opsional): id proyek atau pendana (fitur 74). */
export const tombolPerkenalanHtml = ({ jenis, id, nama, tujuan = "", rujukan = "", kelas = "jm-tbl" }) =>
  `<button type="button" class="${esc(kelas)}" data-perkenalan="${esc(id)}" data-jenis="${esc(jenis)}" data-nama="${esc(nama || "")}" data-tujuan="${esc(tujuan)}" data-rujukan="${esc(rujukan)}">${ikon("sambung", 18)}<span>${esc(t("pkn.minta"))}</span></button>`;

/* ---------- dialog minta perkenalan (satu untuk seluruh halaman) ---------- */
let dlg = null, sasaran = null;
function bukaMinta(b) {
  sasaran = { jenis: b.dataset.jenis, ref: b.dataset.perkenalan, nama: b.dataset.nama, rujukan: b.dataset.rujukan };
  if (!dlg) {
    dlg = document.createElement("dialog"); dlg.className = "jm-dlg pkn-dlg"; dlg.setAttribute("aria-labelledby", "pknJ");
    document.body.append(dlg);
    dlg.addEventListener("click", (e) => { if (e.target.closest("[data-aksi=tutup]")) dlg.close(); });
    dlg.addEventListener("input", (e) => { if (e.target.id === "pknPesan") dlg.querySelector("#pknN").textContent = t("pkn.f.hitung", { n: angka(e.target.value.trim().length), maks: angka(MAKS) }); });
    dlg.addEventListener("submit", kirim);
  }
  dlg.innerHTML = `<form class="jm-form" novalidate><h2 id="pknJ">${esc(t("pkn.dlg_j", { nama: sasaran.nama }))}</h2><p class="jm-bantu">${esc(t("pkn.dlg_d"))}</p>
    <div class="jm-medan"><label for="pknTujuan">${esc(t("pkn.f.tujuan"))}</label><select class="jm-pilih" id="pknTujuan" data-ikon="sasaran">${TUJUAN.map((k) => `<option value="${esc(k)}"${k === b.dataset.tujuan ? " selected" : ""}>${esc(t("pkn.tujuan." + k))}</option>`).join("")}</select></div>
    <div class="jm-medan"><label for="pknPesan">${esc(t("pkn.f.pesan"))}</label><textarea class="jm-isian" id="pknPesan" rows="5" minlength="${MIN}" maxlength="${MAKS}" required autofocus aria-describedby="pknB pknN"></textarea>
      <small class="jm-bantu" id="pknB">${esc(t("pkn.f.pesan_b", { min: angka(MIN), maks: angka(MAKS) }))}</small><small class="jm-bantu pkn-hitung" id="pknN">${esc(t("pkn.f.hitung", { n: angka(0), maks: angka(MAKS) }))}</small></div>
    <p class="pkn-catat">${ikon("perisai", 16)}<span>${esc(t("pkn.privasi"))}</span></p><div id="pknStatus" aria-live="polite"></div>
    <div class="jm-aksi"><button type="submit" class="jm-tbl jm-tbl-utama">${ikon("centang", 16)}<span>${esc(t("pkn.kirim"))}</span></button><button type="button" class="jm-tbl" data-aksi="tutup">${esc(t("jm.batal"))}</button></div></form>`;
  dlg.showModal();
}
async function kirim(e) {
  e.preventDefault();
  const pesan = dlg.querySelector("#pknPesan"), isi = pesan.value.trim(), st = dlg.querySelector("#pknStatus"), tbl = e.target.querySelector("button[type=submit]");
  const tolak = (kunci, param) => { st.innerHTML = pesanHtml("galat", t(kunci, param)); pesan.setAttribute("aria-invalid", "true"); pesan.focus(); };
  if (isi.length < MIN) return tolak("pkn.g.pendek", { min: angka(MIN) });
  if (adaKontak(isi)) return tolak("pkn.g.kontak");
  pesan.removeAttribute("aria-invalid"); tbl.disabled = true;
  try {
    await api("/api/perkenalan", { metode: "POST", badan: { jenis: sasaran.jenis, ref: sasaran.ref, tujuan: dlg.querySelector("#pknTujuan").value, pesan: isi, ...(sasaran.rujukan ? { rujukan: sasaran.rujukan } : {}) } });
    dlg.innerHTML = `<div class="jm-form"><h2 id="pknJ">${esc(t("pkn.ok_j"))}</h2>${pesanHtml("ok", t("pkn.ok_d"))}<div class="jm-aksi"><a class="jm-tbl jm-tbl-utama" href="/saya#syPerkenalan" autofocus>${ikon("jejak", 16)}<span>${esc(t("pkn.lihat_status"))}</span></a><button type="button" class="jm-tbl" data-aksi="tutup">${esc(t("jm.tutup"))}</button></div></div>`;
    dlg.querySelector("a").focus();
    document.dispatchEvent(new CustomEvent("jm:perkenalan"));
  } catch (er) {
    tbl.disabled = false;
    st.innerHTML = pesanHtml("galat", er.kode === "kuota_penuh" ? t("pkn.g.kuota") : er.status === 409 ? t("pkn.g.tidak_tersedia") : er.status === 422 ? t("pkn.g.kontak") : galatTeks(er.kode || "umum"));
  }
}
document.addEventListener("click", (e) => { const b = e.target.closest("[data-perkenalan]"); if (b) bukaMinta(b); });

/* ---------- /saya: kartu Perkenalan ---------- */
export async function pasangPerkenalanSaya(el) {
  const S = { tab: new URLSearchParams(location.search).get("pkn") === "masuk" ? "masuk" : "keluar", keluar: [], masuk: [], kuota: null, terima: true, galat: null };
  const bungkus = (isiHtml) => exHtml({ id: "syPerkenalan", ikon: "sambung", topik: t("pkn.topik"), judulHtml: esc(t("pkn.j")), subHtml: esc(t("pkn.sub")), isiHtml });
  const tabHtml = () => `<div class="sy-seg pkn-seg" role="tablist" aria-label="${esc(t("pkn.tab.label"))}">${["keluar", "masuk"].map((k) => `<button type="button" role="tab" id="pknTab-${esc(k)}" data-pkn-tab="${esc(k)}" aria-controls="pknDaftar" aria-selected="${esc(k === S.tab)}"${k === S.tab ? "" : ' tabindex="-1"'}>${ikon(k === "keluar" ? "panah-kanan" : "panah-kiri", 16)}<span>${esc(t("pkn.tab." + k))}</span><b>${esc(angka(S[k].length))}</b></button>`).join("")}</div>`;
  async function muat() {
    el.innerHTML = bungkus(hantuHtml(3));
    try {
      const [k, m, p] = await Promise.all([api("/api/perkenalan"), api("/api/perkenalan/masuk"), api("/api/perkenalan/pilihan")]);
      Object.assign(S, { keluar: k.baris || [], kuota: k.kuota || null, masuk: m.baris || [], terima: p.terima !== false, galat: null });
    } catch (e) { S.galat = e.kode || "umum"; }
    nanti(gambar);
  }
  function gambar() {
    if (S.galat === "fitur_belum_aktif") { el.innerHTML = ""; return; }
    if (S.galat) { el.innerHTML = bungkus(galatHtml(S.galat)); return; }
    const q = S.kuota;
    el.innerHTML = bungkus(`${tabHtml()}
      ${q ? `<p class="pkn-kuota">${ikon("info", 16)}<span>${esc(t("pkn.kuota", { a: angka(q.aktif), ma: angka(q.maks_aktif), b: angka(q.bulan), mb: angka(q.maks_bulan) }))}</span></p>` : ""}
      <div id="pknPesanSaya" aria-live="polite"></div><div id="pknDaftar" role="tabpanel" aria-labelledby="pknTab-${esc(S.tab)}"></div>
      <div class="pkn-pilihan"><label class="pkn-saklar"><input type="checkbox" id="pknTerima"${S.terima ? " checked" : ""}><span>${esc(t("pkn.pilihan"))}</span></label><p class="jm-bantu" id="pknTerimaB">${esc(t("pkn.pilihan_d"))}</p></div>`);
    el.querySelector("#pknTerima").setAttribute("aria-describedby", "pknTerimaB");
    daftar();
  }
  function daftar() {
    const wadah = el.querySelector("#pknDaftar"); if (!wadah) return;
    wadah.setAttribute("aria-labelledby", "pknTab-" + S.tab);
    const isi = document.createElement("div"); wadah.replaceChildren(isi);
    const keluar = S.tab === "keluar";
    const pesan = { k: "pesan", judul: t("pkn.k.pesan"), urut: false, tampil: (r) => `<span class="pkn-pesan">${esc(r.pesan)}</span>` };
    const umum = [{ k: "tujuan", judul: t("pkn.k.tujuan"), nilai: (r) => t("pkn.tujuan." + r.tujuan), tampil: (r) => esc(t("pkn.tujuan." + r.tujuan)) }, pesan,
      { k: "status", judul: t("pkn.k.status"), tampil: (r) => pilStatusHtml(r.status) + (r.status === "ditolak" && r.alasan ? `<small class="pkn-alasan">${esc(t("pkn.alasan", { alasan: r.alasan }))}</small>` : r.status === "ditolak_target" ? `<small class="pkn-alasan">${esc(t("pkn.tidak_diteruskan"))}</small>` : "") },
      { k: "diubah", judul: t("pkn.k.diubah"), nilai: (r) => r.diubah, tampil: (r) => `<span class="jm-nowrap">${tglHtml(r.diubah)}</span>` }];
    pasangTabel(isi, { baris: S[S.tab], per: 5, kosong: keluar ? "pkn.kosong_keluar" : "pkn.kosong_masuk", satuan: "jm.pag.u.permohonan", awal: { k: "diubah", arah: -1 },
      kolom: keluar
        ? [{ k: "ke_nama", judul: t("pkn.k.kepada"), tampil: (r) => tautSasaranHtml(r.ke_jenis, r.ke_ref, r.ke_nama) }, ...umum,
          { k: "aksi", judul: t("pkn.k.aksi"), urut: false, tampil: (r) => (HIDUP.includes(r.status) ? `<button type="button" class="jm-tbl jm-tbl-kecil jm-tbl-bahaya" data-pkn="tarik" data-id="${esc(r.id)}">${ikon("silang", 16)}<span>${esc(t("pkn.tarik"))}</span></button>` : "-") }]
        : [{ k: "dari_nama", judul: t("pkn.k.dari"), tampil: (r) => `<span class="pkn-nama">${esc(r.dari_nama)}</span>` }, ...umum,
          { k: "aksi", judul: t("pkn.k.aksi"), urut: false, tampil: (r) => (r.status === "menunggu_target" ? `<div class="jm-sel-aksi"><button type="button" class="jm-tbl jm-tbl-kecil jm-tbl-utama" data-pkn="ya" data-id="${esc(r.id)}">${ikon("centang", 16)}<span>${esc(t("pkn.bersedia"))}</span></button><button type="button" class="jm-tbl jm-tbl-kecil" data-pkn="tidak" data-id="${esc(r.id)}">${ikon("silang", 16)}<span>${esc(t("pkn.tidak_bersedia"))}</span></button></div>` : "-") }] });
    siapTautan("orang").then(() => naikkan(isi)).catch(() => {});
  }
  const kabari = (jenis, teks) => { const p = el.querySelector("#pknPesanSaya"); if (p) p.innerHTML = pesanHtml(jenis, teks); };
  el.addEventListener("click", async (e) => {
    const tab = e.target.closest("[data-pkn-tab]");
    if (tab) {
      S.tab = tab.dataset.pknTab;
      for (const b of tab.parentElement.children) { const on = b === tab; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; }
      nanti(daftar); return;
    }
    if (e.target.closest("[data-aksi=ulang]")) return muat();
    const b = e.target.closest("[data-pkn]"); if (!b) return;
    const id = encodeURIComponent(b.dataset.id), a = b.dataset.pkn;
    b.disabled = true;
    try {
      if (a === "tarik") await api("/api/perkenalan/" + id, { metode: "DELETE" });
      else await api(`/api/perkenalan/${id}/jawab`, { metode: "POST", badan: { ya: a === "ya" } });
      await muat();
      nanti(() => kabari("ok", t("pkn.ok." + a)));
    } catch (er) { b.disabled = false; kabari("galat", er.status === 409 ? t("pkn.g.berubah") : galatTeks(er.kode || "umum")); }
  });
  el.addEventListener("keydown", (e) => {
    const b = e.target.closest?.("[data-pkn-tab]"), s = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!b || !s) return;
    const semua = [...b.parentElement.children], n = semua[(semua.indexOf(b) + s + semua.length) % semua.length];
    n.focus(); n.click();
  });
  el.addEventListener("change", async (e) => {
    if (e.target.id !== "pknTerima") return;
    const k = e.target; k.disabled = true;
    try { S.terima = (await api("/api/perkenalan/pilihan", { metode: "PUT", badan: { terima: k.checked } })).terima !== false; kabari("ok", t(S.terima ? "pkn.ok.terima" : "pkn.ok.tolak_semua")); }
    catch (er) { k.checked = S.terima; kabari("galat", galatTeks(er.kode || "umum")); }
    k.checked = S.terima; k.disabled = false;
  });
  document.addEventListener("jm:perkenalan", muat);
  await muat();
}
