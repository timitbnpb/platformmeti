/* /profil-saya, dialog Keamanan: pengaturan masuk dua langkah (TOTP, opt-in). Kontrak: LAPORAN-BACKEND gelombang 4, "Sisa audit" butir 29.
   Dimuat malas (import()) oleh profil-saya.js saat dialog Keamanan dibuka, jadi tidak menambah muatan awal profil.
   Alur: status -> mulai (QR + kunci untuk diketik) -> aktifkan dengan kode -> 10 kode pemulihan tampil SEKALI (salin, unduh, penjaga tutup) -> matikan (kode atau sandi).
   Rahasia dan kode pemulihan hanya hidup di DOM dialog ini; tidak disimpan di localStorage, tidak dikirim ke mana pun selain rute di atas.
   Server yang belum dipasangi TOTP_RAHASIA menjawab 503: layar berkata jujur bahwa fitur belum aktif. */
import { t, angka, tanggal } from "/i18n.js";
import { api, esc, ikon, galatTeks, pesanHtml } from "/inti/umum.js";

const $ = (id) => document.getElementById(id);
const JALUR = "/api/profil/saya/totp";
let C = null;                                  // { dlg, buka, kembali } dari profil-saya.js
const Z = { pulih: [], sandi: false };         // keadaan dialog yang sedang terbuka

const ketHtml = (ik, teks, kelas = "") => `<p class="tp-ket ${esc(kelas)}">${ikon(ik, 18)}<span>${esc(teks)}</span></p>`;
/* satu isian (bukan enam kotak) supaya isi otomatis dan tempel bekerja; petunjuk di ATAS isian agar tidak tertutup papan ketik */
const medanKodeHtml = () => `<div class="jm-medan"><label for="tpKode">${esc(t("totp.m.kode"))}</label><small class="pf-bantu" id="tpKodeB">${esc(t("totp.m.kode_bantu"))}</small>
  <input class="jm-isian tp-kode" id="tpKode" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9 ]*" maxlength="7" spellcheck="false" aria-describedby="tpKodeB" aria-invalid="false"></div>`;
const galatUmum = (e) => (e.status === 429 ? t("totp.g.laju") : e.status === 503 ? t("totp.s.belum_tersedia") : galatTeks(e.kode || "umum"));
const salah = (el, teks) => { $("psDlgPesan").innerHTML = pesanHtml("galat", teks); if (el) { el.setAttribute("aria-invalid", "true"); el.focus(); el.select?.(); } };
const sibuk = (ya) => { const b = C.dlg.querySelector("[type=submit]"); if (b) { b.disabled = ya; b.setAttribute("aria-busy", String(ya)); } };

/* ---------- status di dialog Keamanan ---------- */
function statusHtml(s) {
  if (!s.aktif && !s.tersedia) return ketHtml("info", t("totp.s.belum_tersedia"));
  if (!s.aktif) return `<p class="pf-bantu">${esc(t("totp.s.ket"))}</p><button type="button" class="jm-tbl" data-aksi="totp-mulai">${ikon("perisai", 18)}<span>${esc(t("totp.s.aktifkan"))}</span></button><div id="tpPesan" aria-live="polite"></div>`;
  const sisa = Number(s.sisa_pemulihan) || 0;
  return `<p class="tp-aktif"><span class="jm-pil jm-pil-ok">${esc(t("totp.s.aktif"))}</span><span>${esc(t("totp.s.sisa", { n: angka(sisa) }))}</span></p>
    ${sisa <= 2 ? ketHtml("peringatan", t("totp.s.sisa_tipis"), "tp-ket-awas") : ""}${s.tersedia ? "" : ketHtml("peringatan", t("totp.s.kunci_kosong"), "tp-ket-awas")}
    <button type="button" class="jm-tbl jm-tbl-bahaya" data-aksi="totp-matikan">${ikon("silang", 18)}<span>${esc(t("totp.s.matikan"))}</span></button>`;
}
export async function muatStatus() {
  let html;
  try { html = statusHtml(await api(JALUR)); } catch (e) { html = ketHtml("info", galatUmum(e)); }
  const el = $("pfTotp");
  if (el) el.innerHTML = html;
}

/* ---------- mulai: QR dari otpauth_uri (pustaka qrcode yang sudah di-vendor) + kunci Base32 untuk diketik ---------- */
async function qrHtml(teks) {
  const qr = (await import("/vendor/qrcode/qrcode.mjs")).default(0, "M");
  qr.addData(teks); qr.make();
  const n = qr.getModuleCount(), m = 3, sisi = n + 2 * m;
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
  /* hitam di atas putih di kedua tema: pemindai butuh kontras penuh, jadi warnanya tidak ikut token tema */
  return `<svg class="tp-qr" viewBox="0 0 ${Number(sisi)} ${Number(sisi)}" role="img" aria-label="${esc(t("totp.a.qr"))}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${esc(d)}" fill="#000"/></svg>`;
}
async function mulai(b) {
  b.disabled = true; b.setAttribute("aria-busy", "true");
  let d, qr = "";
  try { d = await api(JALUR + "/mulai", { metode: "POST", badan: {} }); }
  catch (e) {
    if (e.status === 503 || e.status === 409) return muatStatus();   // 503: fitur belum aktif di server; 409: sudah aktif di perangkat lain. Status terbaru yang berbicara.
    b.disabled = false; b.removeAttribute("aria-busy");
    const p = $("tpPesan"); if (p) p.innerHTML = pesanHtml("galat", galatUmum(e));
    return;
  }
  try { qr = await qrHtml(d.otpauth_uri); } catch { /* pustaka QR gagal dimuat: kunci di bawah tetap bisa diketik */ }
  const kunci = String(d.rahasia_base32 || "");
  C.buka({ judul: t("totp.a.judul"), ik: "perisai", form: "totp-aktif", simpanKunci: "totp.a.kirim", isi: `<ol class="tp-langkah">
      <li><b>${esc(t("totp.a.l1"))}</b><span>${esc(t("totp.a.l1_ket"))}</span></li>
      <li><b>${esc(t("totp.a.l2"))}</b><span class="tp-qr-bungkus" id="tpQr" hidden></span><span>${esc(t(qr ? "totp.a.l2_ket" : "totp.a.l2_tanpa_qr"))}</span>
        <span class="tp-kunci"><code id="tpKunci" data-kunci="${esc(kunci)}">${esc(kunci.replace(/(.{4})(?=.)/g, "$1 "))}</code><button type="button" class="jm-tbl jm-tbl-kecil" data-aksi="totp-salin-kunci">${ikon("salin", 16)}<span>${esc(t("totp.a.salin"))}</span></button></span>
        <span class="pf-bantu" id="tpSalin" role="status"></span></li>
      <li><b>${esc(t("totp.a.l3"))}</b>${medanKodeHtml()}</li></ol>
    <p class="pf-bantu">${esc(t("totp.a.batas"))}</p>` });
  if (qr) { $("tpQr").innerHTML = qr; $("tpQr").hidden = false; }
  $("tpKode")?.focus();
}
async function kirimAktif() {
  const el = $("tpKode"), kode = el.value.replace(/\D/g, "");
  if (kode.length !== 6) return salah(el, t("totp.m.g_kosong"));
  sibuk(true);
  try { tampilPulih((await api(JALUR + "/aktifkan", { metode: "POST", badan: { kode } })).pemulihan || []); }
  catch (e) { sibuk(false); salah(el, e.status === 422 ? t("totp.g.kode_salah") : e.status === 404 || e.status === 409 ? t("totp.g.siap_habis") : galatUmum(e)); }
}

/* ---------- kode pemulihan: tampil sekali ---------- */
function tampilPulih(kode) {
  Z.pulih = kode;
  C.buka({ judul: t("totp.p.judul"), ik: "kunci", form: "totp-pulih", kaki: "tutup",
    kakiHtml: `<button type="button" class="jm-tbl jm-tbl-utama" data-aksi="totp-selesai">${ikon("centang", 18)}<span>${esc(t("totp.p.selesai"))}</span></button>`,
    isi: `<div data-jaga="totp.p.yakin">${pesanHtml("ok", t("totp.p.aktif"))}</div>
      <div class="tp-awas" role="note">${ikon("peringatan", 20)}<div><b>${esc(t("totp.p.awas"))}</b><p>${esc(t("totp.p.awas_ket"))}</p></div></div>
      <ol class="tp-pulih" aria-label="${esc(t("totp.m.pulih"))}">${kode.map((k) => `<li><code>${esc(k)}</code></li>`).join("")}</ol>
      <div class="tp-aksi"><button type="button" class="jm-tbl" data-aksi="totp-salin">${ikon("salin", 18)}<span>${esc(t("totp.p.salin"))}</span></button><button type="button" class="jm-tbl" data-aksi="totp-unduh">${ikon("unduh", 18)}<span>${esc(t("totp.p.unduh"))}</span></button></div>
      <p class="pf-bantu" id="tpSalin" role="status"></p>
      <p class="pf-bantu">${esc(t("totp.p.simpan_di"))}</p>` });
  C.dlg.querySelector("[data-aksi=totp-salin]")?.focus();
}
async function salin(teks, kunciOk) {
  const st = $("tpSalin");
  try { await navigator.clipboard.writeText(teks); if (st) st.textContent = t(kunciOk); } catch { if (st) st.textContent = t("totp.p.salin_gagal"); }
}
function unduh() {
  const isi = [t("totp.p.berkas_judul"), tanggal(new Date().toISOString().slice(0, 10)), "", ...Z.pulih, "", t("totp.p.berkas_ket"), ""].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([isi], { type: "text/plain;charset=utf-8" })); a.download = "kode-pemulihan-meti.txt";
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  const st = $("tpSalin"); if (st) st.textContent = t("totp.p.terunduh");
}
function selesai() { Z.pulih = []; C.dlg.querySelector("[data-jaga]")?.removeAttribute("data-jaga"); C.kembali(); }

/* ---------- matikan: bukti kode aplikasi ATAU sandi (tepat satu) ---------- */
function bukaMatikan(sandi = false) {
  Z.sandi = sandi;
  const medanBuktiHtml = () => sandi
    ? `<div class="jm-medan"><label for="tpSandi">${esc(t("totp.x.sandi"))}</label><input class="jm-isian" id="tpSandi" type="password" autocomplete="current-password" maxlength="128" aria-invalid="false"></div>`
    : medanKodeHtml();
  C.buka({ judul: t("totp.x.judul"), ik: "perisai", form: "totp-mati", simpanKunci: "totp.x.kirim", bahaya: true,
    isi: `<p class="pf-bantu pf-bantu-atas">${esc(t("totp.x.ket"))}</p>${medanBuktiHtml()}
      <button type="button" class="jm-tbl jm-tbl-kecil tp-ganti" data-aksi="totp-bukti">${ikon(sandi ? "ponsel" : "kunci", 16)}<span>${esc(t(sandi ? "totp.x.ke_kode" : "totp.x.ke_sandi"))}</span></button>` });
  $(sandi ? "tpSandi" : "tpKode")?.focus();
}
async function kirimMati() {
  const el = $(Z.sandi ? "tpSandi" : "tpKode"), nilai = Z.sandi ? el.value : el.value.replace(/\D/g, "");
  if (Z.sandi ? !nilai : nilai.length !== 6) return salah(el, t(Z.sandi ? "totp.x.g_sandi_kosong" : "totp.m.g_kosong"));
  sibuk(true);
  try { await api(JALUR + "/matikan", { metode: "POST", badan: Z.sandi ? { sandi: nilai } : { kode: nilai } }); C.kembali(); }
  catch (e) {
    sibuk(false);
    if (e.status === 404) return C.kembali();   // sudah tidak aktif (dimatikan dari perangkat lain): tampilkan status terbaru
    salah(el, e.status === 422 ? t(Z.sandi ? "totp.x.g_sandi" : "totp.g.kode_salah") : e.status === 503 && !Z.sandi ? t("totp.x.g_layanan") : galatUmum(e));
  }
}

const KIRIM = { "totp-aktif": kirimAktif, "totp-mati": kirimMati };
export function aksiTotp(a, b) {
  if (a === "totp-mulai") mulai(b);
  else if (a === "totp-matikan") bukaMatikan(false);
  else if (a === "totp-bukti") bukaMatikan(!Z.sandi);
  else if (a === "totp-salin-kunci") salin($("tpKunci").dataset.kunci, "totp.a.disalin");
  else if (a === "totp-salin") salin(Z.pulih.join("\n"), "totp.p.disalin");
  else if (a === "totp-unduh") unduh();
  else if (a === "totp-selesai") selesai();
}
export function pasangTotp(c) {
  if (C) return;
  C = c;
  C.dlg.addEventListener("submit", (e) => { const f = KIRIM[e.target.dataset.form]; if (f) { e.preventDefault(); f(); } });
  C.dlg.addEventListener("input", (e) => { if (e.target.getAttribute("aria-invalid") === "true") { e.target.setAttribute("aria-invalid", "false"); $("psDlgPesan")?.replaceChildren(); } });
}
