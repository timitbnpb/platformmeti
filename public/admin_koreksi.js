/* /admin: tab Koreksi (antrean usulan perbaikan) dan tab Jejak audit. Server: /api/admin/koreksi, /api/admin/jejak.
   Cari, saringan, urut, dan halaman diurus tabel bersama (admin_tabel.js); jejak disaring server. */
import { t, ada, tanggal, tanggalDariUnix, jam, kamusMalas } from "/i18n.js";
import { esc, api, nanti, hantuHtml, galatTeks, ikon, pesanHtml } from "/inti/umum.js";
import { logoOrgSatu } from "/inti/logo_org.js";
import { data, kepalaTab, ubinKepala, keadaan, aman, detik, semuaHalaman } from "/admin_umum.js";
import { pasangTabel } from "/admin_tabel.js";
import { nilaiKolom, labelKolom } from "/inti/koreksi.js";
import { PROV } from "/inti/prov_singkat.js";

const STATUS = ["baru", "setuju", "tolak"];
const BERKAS = { organisasi: "organisasi", proyek: "proyek", regulasi: "regulasi", orang: "orang" };
const tglHtml = (w) => { const d = detik(w); return Number.isFinite(d) ? `${esc(tanggal(tanggalDariUnix(d)))}<small>${esc(jam(d))}</small>` : "-"; };
const tglTeks = (w) => { const d = detik(w); return Number.isFinite(d) ? `${tanggal(tanggalDariUnix(d))} ${jam(d)}` : ""; };
const pilSt = (s) => `<span class="jm-pil ${s === "setuju" ? "jm-pil-ok" : s === "tolak" ? "jm-pil-bad" : "jm-pil-warn"}">${esc(ada("kor.s." + s) ? t("kor.s." + s) : s)}</span>`;
const href = (ent, id, rec) => (ent === "organisasi" ? "/o/" + encodeURIComponent(id) : ent === "proyek" ? "/p/" + encodeURIComponent(id) : ent === "regulasi" ? "/regulasi?id=" + encodeURIComponent(id) : rec?.organisasi_id ? "/o/" + encodeURIComponent(rec.organisasi_id) : "");

/* pencarian entitas dari data publik (nama + logo); gagal diam: tampil id */
async function peta(baris) {
  const perlu = [...new Set(baris.map((r) => r.entitas).filter((e) => BERKAS[e]))], hasil = {};
  await Promise.all(perlu.map(async (e) => { try { hasil[e] = new Map((await data(BERKAS[e])).baris.map((x) => [x.id, x])); } catch (err) { hasil[e] = new Map(); } }));
  return hasil;
}

function entitasSel(r, P) {
  const rec = P[r.entitas]?.get(r.entitas_id), nama = rec ? rec.nama || rec.judul : r.entitas_id, h = href(r.entitas, r.entitas_id, rec);
  const lg = r.entitas === "organisasi" ? logoOrgSatu(r.entitas_id, nama, rec?.logo) : "";
  const ini = lg ? `<img class="jm-adm-lg" src="${esc(lg)}" width="28" height="28" alt="" loading="lazy">` : `<span class="jm-adm-lg jm-adm-lg-ik">${ikon(r.entitas === "proyek" ? "proyek" : r.entitas === "regulasi" ? "regulasi" : r.entitas === "orang" ? "orang" : "direktori", 16)}</span>`;
  return `<span class="jm-adm-ent">${ini}<span class="jm-adm-id">${h ? `<a href="${esc(h)}">${esc(nama)}</a>` : `<b>${esc(nama)}</b>`}<small>${esc(ada("kor.e." + r.entitas) ? t("kor.e." + r.entitas) : r.entitas)}</small></span></span>`;
}

/* Koreksi yang disetujui hanya mengubah statusnya; nilainya baru berubah di layar lewat isian pembetulan (docs/perencanaan/SISTEM-ISIAN.md §6).
   Usulan berupa teks bebas, jadi hanya yang cocok dengan medan spek yang diisikan; sisanya diisi admin di formulir sebelum dikirim. */
const MEDAN_ISIAN = { provinsi: "prov", pengembang: "pemilik" };
function usulIsian(spek, labelOpsi, r) {
  const v = String(r.nilai_usulan ?? "").trim(), sama = (a) => String(a).toLowerCase() === v.toLowerCase();
  if (r.kolom === "koordinat") { const [lat, lng] = v.split(/[,;]\s*/).map(Number); return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : {}; }
  const m = spek.medan.find((x) => x.nama === (MEDAN_ISIAN[r.kolom] ?? r.kolom));
  if (!m || !v) return {};
  const nilai = m.jenis === "prov" ? Object.keys(PROV).find((k) => sama(PROV[k][0])) : m.jenis === "angka" ? parseFloat(v.replace(",", ".")) // ponytail: "1.200 MW" terbaca 1,2; admin memeriksa formulir sebelum mengirim
    : m.jenis === "pilih" ? m.opsi.find((o) => sama(o) || sama(labelOpsi(m.nama, o))) : ["teks", "panjang", "tautan", "tanggal"].includes(m.jenis) ? v : undefined;
  return nilai == null || Number.isNaN(nilai) ? {} : { [m.nama]: nilai };
}

/* ---------------- Koreksi ---------------- */
export function panelKoreksi(panel) {
  const S = { baris: [], ctl: null, P: {}, pilih: null };
  let tabel = null;
  panel.innerHTML = `${kepalaTab("ubah", "kor.tab.ey", "kor.tab.j", "kor.tab.d")}
    <div id="kKabar" aria-live="polite"></div><details id="kProyek"><summary class="jm-tbl">${esc(t("kor.proyek.buka"))}</summary><div></div></details><div id="kDaftar" aria-live="polite"></div>
    <dialog class="jm-dlg" id="kTinjau" aria-labelledby="kTinjauJ"></dialog>`;
  const $ = (i) => panel.querySelector("#" + i), dlg = $("kTinjau");
  $("kDaftar").addEventListener("click", (e) => {
    const b = e.target.closest("button"), a = b?.dataset.aksi;
    if (a === "ulang") muat();
    else if (a === "setuju" || a === "tolak") tinjau(a, S.baris.find((r) => String(r.id) === b.dataset.id));
    else if (a === "terap") terapkan(b, S.baris.find((r) => String(r.id) === b.dataset.id));
  });
  dlg.addEventListener("click", (e) => { if (e.target.closest('[data-aksi="batal"]')) dlg.close(); });
  dlg.addEventListener("submit", kirim);
  $("kProyek").addEventListener("toggle", async (e) => {
    const d = e.currentTarget;
    if (!d.open || d.dataset.muat) return;
    d.dataset.muat = "1";
    const isi = d.querySelector("div");
    try {
      const [m] = await Promise.all([import("/admin_koreksi_proyek.js"), kamusMalas("/admin_koreksi_proyek.js")]);
      await m.pasang(isi);
    } catch (err) { delete d.dataset.muat; isi.innerHTML = pesanHtml("galat", galatTeks(err.kode || "umum")); }
  });
  muat();

  async function muat() {
    if (S.ctl) S.ctl.abort();
    S.ctl = new AbortController();
    if (!tabel) $("kDaftar").innerHTML = hantuHtml(5);
    try {
      const d = await Promise.all(STATUS.map((x) => semuaHalaman((hal) => `/api/admin/koreksi?status=${x}&hal=${hal}`, { signal: S.ctl.signal })));
      S.baris = d.flatMap((y, i) => y.baris.map((r) => ({ ...r, status: r.status || STATUS[i] })));
      S.P = await peta(S.baris);
    } catch (e) { if (e.name === "AbortError") return; tabel = null; $("kDaftar").innerHTML = keadaan(e.kode || "umum"); return; }
    nanti(gambar);
  }

  const rec = (r) => S.P[r.entitas]?.get(r.entitas_id);
  const namaEnt = (r) => rec(r)?.nama || rec(r)?.judul || r.entitas_id;
  const sekarang = (r) => r.nilai_sekarang ?? r.nilai_tampil ?? nilaiKolom(rec(r), r.kolom);
  const labelEnt = (v) => (ada("kor.e." + v) ? t("kor.e." + v) : v);
  const bandingHtml = (r) => `<div class="jm-adm-banding"><span><small>${esc(t("kor.f.sekarang"))}</small>${esc(sekarang(r) || t("kor.kosong"))}</span><span class="jm-adm-usul"><small>${esc(t("kor.f.usulan"))}</small>${esc(r.nilai_usulan)}</span></div>`;
  const sumberHtml = (r) => { const u = aman(r.sumber_url); const dok = r.dokumen_nama ? `<a class="jm-tbl jm-tbl-kecil" href="/api/koreksi/${encodeURIComponent(r.id)}/dokumen" target="_blank" rel="noopener">${ikon("tautan", 16)}${esc(t("kor.dok_buka"))}</a>` : ""; return (u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(u.replace(/^https?:\/\/(www\.)?/, "").slice(0, 40))}</a>` : "-") + dok; };
  const terapHtml = (r) => (r.status === "setuju" && BERKAS[r.entitas] && !["gabung_ke", "beda"].includes(r.kolom) ? `<button type="button" class="jm-tbl jm-tbl-kecil" data-aksi="terap" data-id="${esc(r.id)}">${ikon("ubah", 16)}${esc(t("kor.terap"))}</button>` : "");
  const putusHtml = (r) => (r.status !== "baru" ? '<div class="jm-sel-aksi">' + pilSt(r.status) + terapHtml(r) + "</div>" : `<div class="jm-sel-aksi"><button type="button" class="jm-tbl jm-tbl-kecil jm-tbl-utama" data-aksi="setuju" data-id="${esc(r.id)}">${ikon("centang", 16)}${esc(t("kor.setujui"))}</button><button type="button" class="jm-tbl jm-tbl-kecil jm-tbl-bahaya" data-aksi="tolak" data-id="${esc(r.id)}">${ikon("silang", 16)}${esc(t("kor.tolak"))}</button></div>`);
  function gambar() {
    const el = $("kDaftar"); if (!el) return;
    ubinKepala(panel, STATUS.map((x, i) => ({ ikon: ["lonceng", "centang", "silang"][i], nilai: S.baris.filter((r) => r.status === x).length, label: t("kor.k." + x) })));
    if (tabel) { tabel.perbarui(S.baris); return; }
    tabel = pasangTabel(el, { baris: S.baris, per: 25, cari: true, url: true, csv: { nama: "koreksi" }, kosong: "kor.kosong_antrean", satuan: "jm.pag.u.koreksi", pilAwal: [["status", "baru"]], awal: { k: "waktu", arah: -1 }, kolom: [
      { k: "entitas", judul: t("kor.c.entitas"), saring: true, nilai: namaEnt, faset: (r) => r.entitas, label: labelEnt, teks: (r) => `${namaEnt(r)} ${labelEnt(r.entitas)}`, tampil: (r) => entitasSel(r, S.P) },
      { k: "kolom", judul: t("kor.c.kolom"), saring: true, label: labelKolom, tampil: (r) => esc(labelKolom(r.kolom)) },
      { k: "banding", judul: t("kor.c.banding"), nilai: (r) => r.nilai_usulan, teks: (r) => `${sekarang(r) || ""} ${r.nilai_usulan}`, tampil: bandingHtml },
      { k: "alasan", judul: t("kor.c.alasan"), tampil: (r) => `${esc(r.alasan || "-")}${r.pengusul ? `<small>${esc(t("kor.c.pengusul"))}: ${esc(r.pengusul)}</small>` : ""}` },
      { k: "sumber", judul: t("kor.c.sumber"), nilai: (r) => r.sumber_url, tampil: sumberHtml },
      { k: "waktu", judul: t("kor.c.waktu"), num: true, kls: "jm-nowrap", nilai: (r) => detik(r.dibuat_pada ?? r.dibuat ?? r.waktu) || null, teks: (r) => tglTeks(r.dibuat_pada ?? r.dibuat ?? r.waktu), tampil: (r) => tglHtml(r.dibuat_pada ?? r.dibuat ?? r.waktu) },
      { k: "status", judul: t("kor.f.status"), sembunyi: true, saring: true, label: (v) => (ada("kor.s." + v) ? t("kor.s." + v) : v) },
      { k: "aksi", judul: t("admin.k.aksi"), urut: false, cari: false, csv: false, nilai: () => null, tampil: putusHtml },
    ] });
  }

  /* Buka pembetulan terisi: nilai yang sekarang tampil ditimpa usulan koreksi. Terbit langsung karena koreksinya sudah disetujui. */
  async function terapkan(tbl, r) {
    if (!r) return;
    const kabar = (jenis, teks) => { $("kKabar").innerHTML = teks ? pesanHtml(jenis, teks) : ""; };
    tbl.disabled = true; kabar("ok", "");
    try {
      const [{ bukaBorangIsian, SPEK, borang: B }] = await Promise.all([import("/admin_isian.js"), kamusMalas("/admin_isian.js")]);
      const lama = await B.nilaiSekarang(r.entitas, r.entitas_id);
      if (!lama) { kabar("galat", t("kor.terap.hilang")); return; }
      bukaBorangIsian({ kode: r.entitas, cara: "ubah", sasaran: r.entitas_id, nilai: { ...lama, ...usulIsian(SPEK.get(r.entitas), B.labelOpsi, r) }, sumber_url: aman(r.sumber_url), catatan: t("kor.terap.catatan", { id: r.id }),
        kirim: async (d) => {
          const h = await B.kirimIsian({ jenis: r.entitas, cara: "ubah", sasaran: r.entitas_id, isi: d.isi, sumber_url: d.sumber_url, catatan: d.catatan, terbit: true }, d.berkas || []);
          kabar(h.berkasGagal ? "galat" : "ok", t(h.berkasGagal ? "kor.terap.gambar" : "kor.terap.ok"));
        } });
    } catch (e) { kabar("galat", galatTeks(e.kode || "umum")); }
    finally { tbl.disabled = false; }
  }

  function tinjau(aksi, r) {
    if (!r) return;
    S.pilih = { aksi, id: r.id };
    dlg.innerHTML = `<form class="jm-form" id="kForm"><h2 id="kTinjauJ">${esc(t(aksi === "setuju" ? "kor.setujui" : "kor.tolak"))}</h2><p class="jm-bantu">${esc(t("kor.konfirm"))}</p>
      <div class="jm-medan"><label for="kCatatan">${esc(t("kor.catatan"))}</label><textarea class="jm-isian" id="kCatatan" rows="3" maxlength="500"></textarea></div><div id="kPesan"></div>
      <div class="jm-aksi"><button type="submit" class="jm-tbl ${aksi === "setuju" ? "jm-tbl-utama" : "jm-tbl-bahaya"}">${esc(t(aksi === "setuju" ? "kor.setujui" : "kor.tolak"))}</button><button type="button" class="jm-tbl" data-aksi="batal">${esc(t("jm.batal"))}</button></div></form>`;
    dlg.showModal();
  }
  async function kirim(e) {
    e.preventDefault();
    const tbl = e.target.querySelector("button[type=submit]");
    tbl.disabled = true;
    try {
      await api(`/api/admin/koreksi/${encodeURIComponent(S.pilih.id)}`, { metode: "POST", badan: { aksi: S.pilih.aksi, catatan: dlg.querySelector("#kCatatan").value.trim() } });
      dlg.close(); muat();
    } catch (err) { tbl.disabled = false; dlg.querySelector("#kPesan").innerHTML = pesanHtml("galat", err.kode === "fitur_belum_aktif" ? t("adm.belum_aktif") : err.status === 409 ? t("kor.sudah_diputus") : err.status === 403 ? t("kor.sendiri") : galatTeks(err.kode || "umum")); }
  }
}

/* ---------------- Jejak audit ---------------- */
const JENIS = ["koreksi", "akun", "entitas", "konten", "masuk"];
const AKSI = ["masuk", "masuk-gagal", "keluar", "tambah", "ubah", "hapus", "hapus-permanen", "aktivasi", "ganti-sandi", "gabung", "tinjau", "kirim", "cabut", "impor"]; // sama dengan AKSI_JEJAK di src/jejak.js
const IK_AKSI = { tinjau: "centang", buat: "tambah", tambah: "tambah", ubah: "ubah", setuju: "centang", tolak: "silang", hapus: "blokir", masuk: "masuk", keluar: "keluar", nonaktif: "blokir" };
export function panelAudit(panel) {
  panel.innerHTML = `${kepalaTab("jejak", "aud.ey", "aud.j", "aud.d")}<div id="aDaftar" aria-live="polite"></div>`;
  const labelAksi = (a) => (ada("aud.aksi." + a) ? t("aud.aksi." + a) : a);
  const pelaku = (r) => r.akun_nama ?? r.akun ?? (r.akun_id != null ? "#" + r.akun_id : t("jejak.sistem"));
  async function muat({ q, pil, hal, signal }) {
    const p = new URLSearchParams({ hal });
    if (q) p.set("cari", q.slice(0, 80));
    for (const [k, v] of pil) if (k === "jenis" || k === "aksi") p.set(k, v);
    const d = await api("/api/admin/jejak?" + p, { signal });
    const b = d.baris || [];
    ubinKepala(panel, [{ ikon: "jejak", nilai: d.total ?? b.length, label: t("aud.k.n") }, { ikon: "orang", nilai: new Set(b.map(pelaku)).size, label: t("aud.k.akun") }, { ikon: "ubah", nilai: new Set(b.map((r) => r.aksi)).size, label: t("aud.k.aksi") }]);
    return { baris: b, total: d.total ?? b.length };
  }
  const aksiHtml = (r) => `<span class="jm-adm-aksi">${ikon(IK_AKSI[r.aksi] || "jejak", 16)}${esc(labelAksi(r.aksi))}</span>`;
  const entitasHtml = (r) => `${esc(r.entitas || "-")}${r.entitas_id ? `<small>${esc("#" + r.entitas_id)}</small>` : ""}`;
  pasangTabel(panel.querySelector("#aDaftar"), { muat, per: 50, cari: true, url: true, csv: { nama: "jejak" }, kosong: "jm.kosong.cocok", satuan: "jm.pag.u.data", galatHtml: keadaan, kolom: [
    { k: "waktu", judul: t("jejak.k.waktu"), urut: false, kls: "jm-nowrap", teks: (r) => tglTeks(r.waktu), tampil: (r) => tglHtml(r.waktu) },
    { k: "akun", judul: t("aud.c.akun"), urut: false, teks: pelaku, tampil: (r) => esc(pelaku(r)) },
    { k: "aksi", judul: t("jejak.k.aksi"), urut: false, saring: true, pilihan: AKSI, label: labelAksi, teks: (r) => labelAksi(r.aksi), tampil: aksiHtml },
    { k: "jenis", judul: t("aud.c.entitas"), urut: false, saring: true, pilihan: JENIS, label: (v) => t("aud.jenis." + v), teks: (r) => [r.entitas, r.entitas_id].filter(Boolean).join(" #"), tampil: entitasHtml },
    { k: "ringkas", judul: t("aud.c.ringkas"), urut: false, tampil: (r) => esc(r.ringkas || "-") },
  ] });
}
