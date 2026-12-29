/* /otorisasi tab Sikap (G45-706; ALUR gelombang 4 §7): admin atau super menambah sikap (draf) dari naskah yang sudah disahkan; pengurus atau super yang
   bukan pembuatnya menyetujui (draf menjadi berlaku) dan mencabut (alasan wajib). Dua kunci ditegakkan server dan trigger 0047; layar hanya menampilkan tombol sesuai peran.
   Atribut aksi memakai data-skp agar tidak tertangkap pendengar klik otorisasi.js. INP: tombol seketika, tabel lewat nanti(). */
import { t, tanggal } from "/i18n.js";
import { api, esc, ikon, nanti, galatTeks, galatHtml, hantuHtml, pesanHtml } from "/inti/umum.js";
import { pasangTabel } from "/admin_tabel.js";

const PIL = { berlaku: "jm-pil-ok", diganti: "jm-pil-mati", dicabut: "jm-pil-bad", draf: "jm-pil-warn" };
const JENIS_NASKAH = ["keputusan", "kajian"];
const hariIni = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);

export function panelSikap(panel, saya) {
  const MASUK = ["admin", "super"].includes(saya?.peran), PUTUS = ["pengurus", "super"].includes(saya?.peran);
  const S = { baris: [], isu: [], naskah: [], kons: [], pilih: null };
  panel.innerHTML = `<header class="skp-bhd"><div><h2 class="skp-j">${esc(t("sks.j"))}</h2><p class="jm-bantu">${esc(t(MASUK && PUTUS ? "sks.d_super" : MASUK ? "sks.d_admin" : "sks.d_pengurus"))}</p></div>${MASUK ? `<button type="button" class="jm-tbl jm-tbl-utama" data-skp="baru">${ikon("tambah", 16)}<span>${esc(t("sks.tambah"))}</span></button>` : ""}</header>
    <div id="askPesan" aria-live="polite"></div><div id="askDaftar" aria-live="polite"></div><dialog class="jm-dlg skp-dlg" id="askDlg" aria-labelledby="askDlgJ"></dialog>`;
  const $ = (i) => panel.querySelector("#" + i), dlg = $("askDlg");
  const kabari = (jenis, teks) => { $("askPesan").innerHTML = teks ? pesanHtml(jenis, teks) : ""; };
  /* Setujui membawa stempel `diubah` yang dilihat pengesah (kontrak backend: tanpa stempel 422, stempel basi 409), supaya draf yang berubah sesudah dibuka tidak ikut disahkan. */
  const stempel = (ref) => { const d = S.baris.find((x) => x.ref === ref)?.diubah; return d === undefined || d === null ? {} : { diubah: d }; };
  const namaIsu = (id) => (id === "lainnya" ? t("skp.isu_lain") : S.isu.find((x) => x.id === id)?.judul || id);

  async function muat() {
    $("askDaftar").innerHTML = hantuHtml(4);
    try { S.baris = (await api("/api/sikap?status=semua")).baris || []; } catch (e) { $("askDaftar").innerHTML = galatHtml(e.kode || "umum", true); return; }
    if (!S.isu.length) S.isu = await fetch("/data/isu.json").then((r) => (r.ok ? r.json() : { baris: [] })).then((d) => d.baris || []).catch(() => []);
    nanti(gambar);
  }
  function gambar() {
    const wadah = document.createElement("div"); $("askDaftar").replaceChildren(wadah);
    pasangTabel(wadah, { baris: S.baris, per: 10, kosong: MASUK ? "sks.kosong_admin" : "sks.kosong", satuan: "skp.u.sikap", awal: { k: "berlaku_dari", arah: -1 }, kolom: [
      { k: "judul", judul: t("sks.k.sikap"), tampil: (r) => `${r.status === "draf" ? `<span class="skp-orang">${esc(r.judul)}</span>` : `<a href="/sikap#${encodeURIComponent(r.ref)}">${esc(r.judul)}</a>`}<small>${esc(namaIsu(r.isu))}</small>` },
      { k: "status", judul: t("sks.k.status"), tampil: (r) => `<span class="jm-pil ${PIL[r.status] || "jm-pil-mati"}">${esc(t("skp.st." + r.status))}</span>${r.naskah_sah ? "" : `<small class="skp-peringatan">${esc(t("sks.naskah_tak_sah"))}</small>`}` },
      { k: "berlaku_dari", judul: t("skp.m.berlaku"), tampil: (r) => `<span class="jm-nowrap">${esc(tanggal(r.berlaku_dari))}</span>` },
      { k: "naskah_judul", judul: t("skp.m.naskah"), tampil: (r) => `${esc(r.naskah_judul || r.naskah_ref)}${r.naskah_jenis ? `<small>${esc(t("ot.j." + r.naskah_jenis))}</small>` : ""}` },
      { k: "aksi", judul: t("sks.k.aksi"), urut: false, tampil: (r) => {
        const a = [];
        if (MASUK && r.status === "draf") a.push(`<button type="button" class="jm-tbl jm-tbl-kecil" data-skp="ubah" data-ref="${esc(r.ref)}">${ikon("ubah", 16)}<span>${esc(t("sks.ubah"))}</span></button>`);
        if (PUTUS && r.status === "draf") a.push(`<button type="button" class="jm-tbl jm-tbl-kecil jm-tbl-utama" data-skp="setujui" data-ref="${esc(r.ref)}">${ikon("centang", 16)}<span>${esc(t("sks.setujui"))}</span></button>`);
        if (PUTUS && r.status === "berlaku") a.push(`<button type="button" class="jm-tbl jm-tbl-kecil jm-tbl-bahaya" data-skp="cabut" data-ref="${esc(r.ref)}">${ikon("blokir", 16)}<span>${esc(t("sks.cabut"))}</span></button>`);
        return a.length ? `<div class="jm-sel-aksi">${a.join("")}</div>` : `<span class="jm-bantu">${esc(t(r.status === "draf" ? "sks.menunggu_pengurus" : "sks.tanpa_aksi"))}</span>`;
      } }] });
  }
  const medanHtml = (id, kunci, isiFn, bantu = "") => `<div class="jm-medan"><label for="${esc(id)}">${esc(t(kunci))}</label>${isiFn()}${bantu ? `<small class="jm-bantu" id="${esc(id)}B">${esc(t(bantu))}</small>` : ""}</div>`;
  const opsiHtml = (arr, nilai, kosong) => (kosong ? `<option value="">${esc(t(kosong))}</option>` : "") + arr.map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(nilai ?? "") ? " selected" : ""}>${esc(l)}</option>`).join("");
  async function bukaForm(r) {
    S.pilih = { aksi: "simpan", ref: r?.ref || null };
    try {
      if (!S.naskah.length) S.naskah = ((await api("/api/naskah?status=disahkan")).baris || []).filter((n) => JENIS_NASKAH.includes(n.jenis));
      if (!S.kons.length) S.kons = (await api("/api/konsultasi").catch(() => ({ baris: [] }))).baris || [];
    } catch (e) { kabari("galat", galatTeks(e.kode || "umum")); return; }
    if (!S.naskah.length) { kabari("galat", t("sks.g.tanpa_naskah")); return; }
    const pengganti = S.baris.filter((x) => x.status === "berlaku" && x.ref !== r?.ref);
    dlg.innerHTML = `<form class="jm-form" novalidate><h2 id="askDlgJ">${esc(t(r ? "sks.form_ubah" : "sks.form_baru"))}</h2><p class="jm-bantu">${esc(t("sks.form_d"))}</p><div class="skp-form">
      ${medanHtml("askIsu", "sks.f.isu", () => `<select class="jm-pilih" id="askIsu" data-ikon="topik" required autofocus>${opsiHtml([...S.isu.map((x) => [x.id, x.judul]), ["lainnya", t("skp.isu_lain")]], r?.isu, "sks.f.pilih")}</select>`)}
      ${medanHtml("askNaskah", "sks.f.naskah", () => `<select class="jm-pilih" id="askNaskah" data-ikon="buku" required aria-describedby="askNaskahB">${opsiHtml(S.naskah.map((n) => [n.ref, `${n.judul} (${t("ot.j." + n.jenis)})`]), r?.naskah_ref, "sks.f.pilih")}</select>`, "sks.f.naskah_b")}
      <div class="skp-penuh">${medanHtml("askJudul", "sks.f.judul", () => `<input class="jm-isian" id="askJudul" type="text" minlength="5" maxlength="200" required autocomplete="off">`)}</div>
      <div class="skp-penuh">${medanHtml("askPernyataan", "sks.f.pernyataan", () => `<textarea class="jm-isian" id="askPernyataan" rows="5" minlength="20" maxlength="600" required aria-describedby="askPernyataanB"></textarea>`, "sks.f.pernyataan_b")}</div>
      ${medanHtml("askBerlaku", "sks.f.berlaku", () => `<input class="jm-isian" id="askBerlaku" type="date" required>`)}
      ${medanHtml("askTinjau", "sks.f.tinjau", () => `<input class="jm-isian" id="askTinjau" type="date" aria-describedby="askTinjauB">`, "sks.f.opsional")}
      ${medanHtml("askRegulasi", "sks.f.regulasi", () => `<input class="jm-isian" id="askRegulasi" type="text" maxlength="80" autocomplete="off" aria-describedby="askRegulasiB">`, "sks.f.regulasi_b")}
      ${medanHtml("askKons", "sks.f.konsultasi", () => `<select class="jm-pilih" id="askKons" data-ikon="palu">${opsiHtml(S.kons.map((k) => [k.id, k.judul]), r?.konsultasi_id, "sks.f.tidak_ada")}</select>`)}
      <div class="skp-penuh">${medanHtml("askGanti", "sks.f.menggantikan", () => `<select class="jm-pilih" id="askGanti" data-ikon="jejak" aria-describedby="askGantiB">${opsiHtml(pengganti.map((x) => [x.ref, x.judul]), r?.menggantikan_ref, "sks.f.tidak_ada")}</select>`, "sks.f.menggantikan_b")}</div></div>
      <div id="askDlgPesan" aria-live="polite"></div>
      <div class="jm-aksi"><button type="submit" class="jm-tbl jm-tbl-utama">${esc(t("sks.simpan_draf"))}</button><button type="button" class="jm-tbl" data-skp="tutup">${esc(t("jm.batal"))}</button></div></form>`;
    const isi = (id, v) => { dlg.querySelector("#" + id).value = v ?? ""; };
    isi("askJudul", r?.judul); isi("askPernyataan", r?.pernyataan); isi("askBerlaku", r?.berlaku_dari || hariIni()); isi("askTinjau", r?.tinjau_ulang); isi("askRegulasi", r?.regulasi_ref);
    dlg.showModal();
  }
  function bukaYa(aksi, r) {
    S.pilih = { aksi, ref: r.ref };
    dlg.innerHTML = `<form class="jm-form" novalidate><h2 id="askDlgJ">${esc(t("sks.q." + aksi + "_j"))}</h2><p class="jm-bantu">${esc(t("sks.q." + aksi + "_d", { judul: r.judul }))}</p>
      ${aksi === "cabut" ? `<div class="jm-medan"><label for="askAlasan">${esc(t("sks.f.alasan"))}</label><textarea class="jm-isian" id="askAlasan" rows="3" minlength="5" maxlength="500" required aria-describedby="askAlasanB"></textarea><small class="jm-bantu" id="askAlasanB">${esc(t("sks.f.alasan_b"))}</small></div>` : `<blockquote class="skp-kutip">${esc(r.pernyataan)}</blockquote>`}
      <div id="askDlgPesan" aria-live="polite"></div>
      <div class="jm-aksi"><button type="button" class="jm-tbl" data-skp="tutup" autofocus>${esc(t("jm.batal"))}</button><button type="submit" class="jm-tbl ${aksi === "cabut" ? "jm-tbl-bahaya" : "jm-tbl-utama"}">${esc(t("sks.q." + aksi + "_ya"))}</button></div></form>`;
    dlg.showModal();
  }
  panel.addEventListener("click", (e) => {
    const b = e.target.closest("[data-skp]"); if (!b) return;
    const a = b.dataset.skp, r = S.baris.find((x) => x.ref === b.dataset.ref);
    if (a === "tutup") dlg.close();
    else if (a === "baru") bukaForm(null);
    else if (a === "ubah" && r) bukaForm(r);
    else if ((a === "setujui" || a === "cabut") && r) bukaYa(a, r);
  });
  dlg.addEventListener("submit", async (e) => {
    e.preventDefault();
    const v = (id) => dlg.querySelector("#" + id)?.value.trim() ?? "", pesan = dlg.querySelector("#askDlgPesan"), kirim = e.target.querySelector("button[type=submit]");
    const tolak = (kunci, id) => { pesan.innerHTML = pesanHtml("galat", t(kunci)); dlg.querySelector("#" + id)?.focus(); };
    const { aksi, ref } = S.pilih;
    let jalan;
    if (aksi === "simpan") {
      if (!v("askIsu") || !v("askNaskah")) return tolak("sks.g.pilih", v("askIsu") ? "askNaskah" : "askIsu");
      if (v("askJudul").length < 5) return tolak("sks.g.judul", "askJudul");
      if (v("askPernyataan").length < 20) return tolak("sks.g.pernyataan", "askPernyataan");
      if (!v("askBerlaku")) return tolak("sks.g.berlaku", "askBerlaku");
      const badan = { isu: v("askIsu"), judul: v("askJudul"), pernyataan: v("askPernyataan"), naskah_ref: v("askNaskah"), berlaku_dari: v("askBerlaku"), tinjau_ulang: v("askTinjau") || null, regulasi_ref: v("askRegulasi") || null, konsultasi_id: v("askKons") || null, menggantikan_ref: v("askGanti") || null };
      jalan = () => api("/api/admin/sikap", ref ? { metode: "PATCH", badan: { ...badan, ref } } : { metode: "POST", badan });
    } else {
      if (aksi === "cabut" && v("askAlasan").length < 5) return tolak("sks.g.alasan", "askAlasan");
      jalan = () => api(`/api/admin/sikap/${encodeURIComponent(ref)}/${aksi}`, { metode: "POST", badan: aksi === "cabut" ? { alasan: v("askAlasan") } : stempel(ref) });
    }
    kirim.disabled = true;
    try { await jalan(); dlg.close(); await muat(); nanti(() => kabari("ok", t("sks.ok." + aksi))); }
    catch (er) {
      if (er.status === 409 && aksi !== "simpan") { dlg.close(); await muat(); nanti(() => kabari("galat", t("sks.g.konflik_putus"))); return; } // daftar dimuat ulang supaya pengesah melihat isi terbaru
      kirim.disabled = false; pesan.innerHTML = pesanHtml("galat", er.status === 409 ? t(aksi === "simpan" ? "sks.g.konflik_simpan" : "sks.g.konflik_putus") : er.status === 403 ? t("sks.g.dua_kunci") : er.status === 422 ? t("sks.g.isian") : galatTeks(er.kode || "umum"));
    }
  });
  muat();
}
