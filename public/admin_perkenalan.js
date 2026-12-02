/* /admin tab Perkenalan (G45-207, G45-208; ALUR gelombang 4 §2): antrean sekretariat. Tinjau, tanya sasaran, tolak (alasan wajib), teruskan, selesai.
   Tidak ada kontak di layar ini (server tidak mengirimnya); sasaran tanpa akun dihubungi di luar platform lalu hanya jawaban dan kanalnya yang dicatat.
   INP: tombol aksi dimatikan seketika; tabel digambar ulang lewat nanti(). */
import { t, tanggal, tanggalDariUnix } from "/i18n.js";
import { api, esc, ikon, nanti, galatTeks, hantuHtml, pesanHtml } from "/inti/umum.js";
import { kepalaTab, ubinKepala, keadaan } from "/admin_umum.js";
import { pasangTabel } from "/admin_tabel.js";
import { pilStatusHtml, tautSasaranHtml, adaKontak } from "/perkenalan.js";
import { siapTautan, naikkan } from "/inti/tautan.js";

const VIA = ["telepon", "surel", "tatap_muka"];
const tgl = (u) => (u ? `<span class="jm-nowrap">${esc(tanggal(tanggalDariUnix(u)))}</span>` : "-");
const tblHtml = (aksi, r, ik, kelas = "") => `<button type="button" class="jm-tbl jm-tbl-kecil ${esc(kelas)}" data-apk="${esc(aksi)}" data-id="${esc(r.id)}">${ikon(ik, 16)}<span>${esc(t("apk.a." + aksi))}</span></button>`;

function aksiHtml(r) {
  const tolakHtml = () => tblHtml("tolak", r, "silang", "jm-tbl-bahaya");
  if (r.status === "baru") return `<div class="jm-sel-aksi">${tblHtml("tinjau", r, "centang", "jm-tbl-utama")}${tolakHtml()}</div>`;
  if (r.status === "ditinjau") return `<div class="jm-sel-aksi">${tblHtml(r.target_ada_akun ? "tanya" : "catat", r, "tanya", "jm-tbl-utama")}${tolakHtml()}</div>`;
  if (r.status === "disetujui_target") return `<div class="jm-sel-aksi">${tblHtml("teruskan", r, "sambung", "jm-tbl-utama")}</div>`;
  if (r.status === "diteruskan") return `<div class="jm-sel-aksi">${tblHtml("selesai", r, "centang", "jm-tbl-utama")}</div>`;
  return `<span class="jm-bantu">${esc(t("apk.menunggu"))}</span>`;
}

export function panelPerkenalan(panel) {
  const S = { baris: [], pilih: null };
  panel.innerHTML = `${kepalaTab("sambung", "apk.ey", "apk.j", "apk.d")}<div id="apkPesan" aria-live="polite"></div><div id="apkDaftar" aria-live="polite"></div><dialog class="jm-dlg" id="apkDlg" aria-labelledby="apkDlgJ"></dialog>`;
  const $ = (i) => panel.querySelector("#" + i), dlg = $("apkDlg");
  const kabari = (jenis, teks) => { $("apkPesan").innerHTML = teks ? pesanHtml(jenis, teks) : ""; };

  async function muat() {
    $("apkDaftar").innerHTML = hantuHtml(5);
    try { S.baris = (await api("/api/admin/perkenalan")).baris || []; } catch (e) { $("apkDaftar").innerHTML = keadaan(e.kode || "umum"); return; }
    nanti(gambar);
  }
  function gambar() {
    const n = (...s) => S.baris.filter((r) => s.includes(r.status)).length;
    ubinKepala(panel, [{ ikon: "lonceng", nilai: n("baru"), label: t("apk.u.baru") }, { ikon: "cari", nilai: n("ditinjau"), label: t("apk.u.ditinjau") }, { ikon: "jam", nilai: n("menunggu_target"), label: t("apk.u.menunggu") }, { ikon: "sambung", nilai: n("disetujui_target", "diteruskan"), label: t("apk.u.sambung") }]);
    const wadah = document.createElement("div"); $("apkDaftar").replaceChildren(wadah);
    pasangTabel(wadah, { baris: S.baris, per: 10, kosong: "apk.kosong", satuan: "jm.pag.u.permohonan", kolom: [
      { k: "dari_nama", judul: t("apk.k.pemohon"), tampil: (r) => `<span class="pkn-nama">${esc(r.dari_nama)}</span>` },
      { k: "ke_nama", judul: t("apk.k.sasaran"), tampil: (r) => `${tautSasaranHtml(r.ke_jenis, r.ke_ref, r.ke_nama)}<small>${esc(t(r.target_ada_akun ? "apk.ada_akun" : "apk.tanpa_akun"))}</small>` },
      { k: "tujuan", judul: t("pkn.k.tujuan"), nilai: (r) => t("pkn.tujuan." + r.tujuan), tampil: (r) => esc(t("pkn.tujuan." + r.tujuan)) + (r.rujukan ? `<small>${esc(t("apk.rujukan", { ref: r.rujukan }))}</small>` : "") },
      { k: "pesan", judul: t("pkn.k.pesan"), urut: false, tampil: (r) => `<span class="pkn-pesan">${esc(r.pesan)}</span>` },
      { k: "status", judul: t("pkn.k.status"), tampil: (r) => pilStatusHtml(r.status) + (r.jawab_via ? `<small>${esc(t("apk.via." + r.jawab_via))}</small>` : "") },
      { k: "dibuat", judul: t("apk.k.masuk"), nilai: (r) => r.dibuat, tampil: (r) => tgl(r.dibuat) },
      { k: "aksi", judul: t("pkn.k.aksi"), urut: false, tampil: aksiHtml }] });
    siapTautan("orang").then(() => naikkan(wadah)).catch(() => {});
  }
  async function jalankan(id, aksi, badan = {}) {
    await api(`/api/admin/perkenalan/${encodeURIComponent(id)}/${aksi}`, { metode: "POST", badan });
    document.dispatchEvent(new CustomEvent("jm:antrean"));
    await muat();
    nanti(() => kabari("ok", t("apk.ok." + aksi)));
  }
  const galat = (e) => (e.status === 409 ? t("pkn.g.berubah") : galatTeks(e.kode || "umum"));
  function bukaDlg(aksi, r) {
    S.pilih = { aksi, id: r.id };
    const kepalaHtml = () => `<h2 id="apkDlgJ">${esc(t("apk.dlg." + aksi + "_j"))}</h2><p class="jm-bantu">${esc(t("apk.dlg." + aksi + "_d", { nama: r.ke_nama, pemohon: r.dari_nama }))}</p>`;
    const isiHtml = () => (aksi === "tolak"
      ? `<div class="jm-medan"><label for="apkAlasan">${esc(t("apk.f.alasan"))}</label><textarea class="jm-isian" id="apkAlasan" rows="3" minlength="3" maxlength="500" required autofocus aria-describedby="apkAlasanB"></textarea><small class="jm-bantu" id="apkAlasanB">${esc(t("apk.f.alasan_b"))}</small></div>`
      : `<fieldset class="jm-medan apk-set"><legend>${esc(t("apk.f.jawaban"))}</legend><label><input type="radio" name="apkYa" value="ya" required autofocus><span>${esc(t("pkn.bersedia"))}</span></label><label><input type="radio" name="apkYa" value="tidak" required><span>${esc(t("pkn.tidak_bersedia"))}</span></label></fieldset>
        <div class="jm-medan"><label for="apkVia">${esc(t("apk.f.via"))}</label><select class="jm-pilih" id="apkVia" data-ikon="surel">${VIA.map((v) => `<option value="${esc(v)}">${esc(t("apk.via." + v))}</option>`).join("")}</select></div>`);
    dlg.innerHTML = `<form class="jm-form">${kepalaHtml()}${isiHtml()}<div id="apkDlgPesan" aria-live="polite"></div><div class="jm-aksi"><button type="submit" class="jm-tbl ${aksi === "tolak" ? "jm-tbl-bahaya" : "jm-tbl-utama"}">${esc(t("apk.dlg." + aksi + "_ya"))}</button><button type="button" class="jm-tbl" data-aksi="tutup">${esc(t("jm.batal"))}</button></div></form>`;
    dlg.showModal();
  }
  panel.addEventListener("click", async (e) => {
    if (e.target.closest("[data-aksi=ulang]")) return muat();
    if (e.target.closest("[data-aksi=tutup]")) return dlg.close();
    const b = e.target.closest("[data-apk]"); if (!b) return;
    const r = S.baris.find((x) => String(x.id) === b.dataset.id), a = b.dataset.apk; if (!r) return;
    if (a === "tolak" || a === "catat") return bukaDlg(a, r);
    b.disabled = true;
    try { await jalankan(r.id, a); } catch (er) { b.disabled = false; kabari("galat", galat(er)); }
  });
  dlg.addEventListener("submit", async (e) => {
    e.preventDefault();
    const kirim = e.target.querySelector("button[type=submit]"), pesan = dlg.querySelector("#apkDlgPesan");
    let badan;
    if (S.pilih.aksi === "tolak") {
      const alasan = dlg.querySelector("#apkAlasan").value.trim();
      if (alasan.length < 3 || adaKontak(alasan)) { pesan.innerHTML = pesanHtml("galat", t("apk.g.alasan")); dlg.querySelector("#apkAlasan").focus(); return; }
      badan = { alasan };
    } else {
      const ya = dlg.querySelector("input[name=apkYa]:checked");
      if (!ya) { pesan.innerHTML = pesanHtml("galat", t("apk.g.jawaban")); return; }
      badan = { ya: ya.value === "ya", jawab_via: dlg.querySelector("#apkVia").value };
    }
    kirim.disabled = true;
    try { await jalankan(S.pilih.id, S.pilih.aksi === "catat" ? "tanya" : "tolak", badan); dlg.close(); nanti(() => kabari("ok", t("apk.ok." + S.pilih.aksi))); }
    catch (er) { kirim.disabled = false; pesan.innerHTML = pesanHtml("galat", galat(er)); }
  });
  muat();
}
