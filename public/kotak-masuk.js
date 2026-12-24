/* /kotak-masuk: percakapan dengan anggota dan lembaga, permintaan, arsip, dan utas sekretariat (data /api/pesan apa adanya).
   Alamat: ?c=<id> membuka percakapan, ?ke=akun:1|org:x|orang:y menulis pesan baru. Penyegaran 20 detik hanya saat tab terlihat. */
import { t, ada, angka, tanggal, tanggalDariUnix, bahasa } from "/i18n.js";
import { api, esc, ikon, nanti, galatTeks, galatHtml, kosongHtml, hantuHtml, pesanHtml } from "/inti/umum.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { pilihHtml } from "/inti/komponen.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";
import { tombolPerkenalanHtml } from "/perkenalan.js";

await mulaiHalaman();
const akar = document.getElementById("isi");
const KOTAK = [["masuk", "surel"], ["permintaan", "orang"], ["arsip", "unduh"], ["sekretariat", "perisai"]];
const PIL = { permintaan: "jm-pil-warn", aktif: "jm-pil-ok", ditolak: "jm-pil-bad", diblokir: "jm-pil-bad", ditutup: "jm-pil-bad", berhenti: "jm-pil-bad" };
const q = new URLSearchParams(location.search);
const S = { kotak: "masuk", hal: 1, c: Number(q.get("c")) || null, ke: q.get("ke"), sek: null, daftar: null, utas: null, terima: "semua", belum: { belum: 0, permintaan: 0 }, ORG: new Map() };
let nomor = 0; // jawaban lama tidak boleh menimpa pilihan baru

const teksGalat = (k) => (ada("srt.galat." + k) ? t("srt.galat." + k) : galatTeks(k));
const sek = () => S.kotak === "sekretariat";
const namaLawan = (p) => (p.organisasi_id && p.sisi === "pembuat" ? S.ORG.get(p.organisasi_id) || p.organisasi_id : p.lawan || t("srt.anggota"));
const waktuHtml = (u) => `${esc(tanggal(tanggalDariUnix(u)))}, ${esc(new Intl.DateTimeFormat(bahasa(), { hour: "2-digit", minute: "2-digit" }).format(u * 1000))}`;
const jumlahHtml = (k) => { const n = k === "permintaan" ? S.belum.permintaan : k === "masuk" ? S.belum.belum - S.belum.permintaan : 0; return n > 0 ? ` <span class="jm-pil jm-pil-warn">${esc(angka(n))}</span>` : ""; };
const tabHtml = () => KOTAK.map(([k, ik]) => `<button type="button" role="tab" data-kotak="${esc(k)}" aria-selected="${k === S.kotak ? "true" : "false"}">${ikon(ik, 16)}<span>${esc(t("srt.tab." + k))}</span>${jumlahHtml(k)}</button>`).join("");

/* ---------- daftar ---------- */
function barisDaftarHtml() {
  if (sek()) return S.daftar.utas.map((u) => `<li><button type="button" class="srt-butir" data-sek="${esc(u.id)}" aria-current="${u.id === S.sek ? "true" : "false"}"><b>${esc(t("ps.topik." + u.topik))}${u.dibaca_akun ? "" : ` <span class="jm-pil jm-pil-warn">${esc(t("srt.baru"))}</span>`}</b><small>${esc(u.terakhir || "")}</small></button></li>`).join("");
  return S.daftar.baris.map((p) => `<li><button type="button" class="srt-butir" data-c="${Number(p.id)}" aria-current="${p.id === S.c ? "true" : "false"}"><b>${esc(namaLawan(p))}${p.baru ? ` <span class="jm-pil jm-pil-warn">${esc(t("srt.baru"))}</span>` : ""}</b>${p.status === "aktif" ? "" : `<span><span class="jm-pil ${esc(PIL[p.status])}">${esc(t("srt.st." + p.status))}</span></span>`}<small>${esc(p.terakhir || "")}</small></button></li>`).join("");
}
function gambarDaftar() {
  const el = document.getElementById("srtDaftar"), d = S.daftar;
  if (!el || !d) return;
  if (d.galat) { el.innerHTML = galatHtml(d.galat); return; }
  const n = sek() ? d.utas.length : d.baris.length;
  el.innerHTML = `${sek() ? `<button type="button" class="jm-tbl" data-aksi="sek-baru">${ikon("tambah", 16)}<span>${esc(t("srt.sek_baru"))}</span></button>` : ""}${n ? `<ul class="srt-daftar">${barisDaftarHtml()}</ul>` : kosongHtml("srt.kosong." + S.kotak)}${sek() || !n ? "" : paginasiHtml({ hal: S.hal, total: d.total, per: d.per })}`;
}
async function muatDaftar({ diam = false } = {}) {
  const k = S.kotak, h = S.hal;
  let d, belum = S.belum;
  try { [d, belum] = await Promise.all([api(sek() ? "/api/pesan" : `/api/surat?kotak=${k}&hal=${h}`), api("/api/surat/belum").catch(() => S.belum)]); }
  catch (e) { if (diam) return; d = { galat: e.kode }; }
  if (k !== S.kotak || h !== S.hal) return;
  if (JSON.stringify(belum) !== JSON.stringify(S.belum)) { S.belum = belum; document.getElementById("srtTab").innerHTML = tabHtml(); }
  if (diam && JSON.stringify(d) === JSON.stringify(S.daftar)) return;
  S.daftar = d;
  nanti(gambarDaftar);
}

/* ---------- utas ---------- */
const kembaliHtml = () => `<button type="button" class="jm-tbl srt-kembali" data-aksi="kembali">${ikon("panah-kiri", 16)}<span>${esc(t("srt.kembali"))}</span></button>`;
const tulisHtml = (berkas) => `<form class="jm-form srt-tulis" id="srtForm" novalidate><div class="jm-medan"><label for="srtIsi">${esc(t("srt.tulis"))}</label><textarea class="jm-isian" id="srtIsi" maxlength="2000" rows="3" required></textarea></div>
  ${berkas ? `<div class="jm-medan"><label for="srtBerkas">${esc(t("srt.lampiran"))}</label><input type="file" id="srtBerkas" accept="image/png,image/jpeg,image/webp,application/pdf"></div>` : ""}
  <div id="srtStatus" aria-live="polite"></div><div class="jm-aksi"><button type="submit" class="jm-tbl jm-tbl-utama">${ikon("surel", 16)}<span>${esc(t("srt.kirim"))}</span></button></div></form>`;
const tbl = (aksi, ik, kunci) => `<button type="button" class="jm-tbl jm-tbl-kecil" data-aksi="${esc(aksi)}">${ikon(ik, 16)}<span>${esc(t(kunci))}</span></button>`;
function aksiHtml(p) {
  const t_ = p.sisi === "tujuan";
  return `${(t_ && ["permintaan", "ditolak"].includes(p.status)) || p.status === "diblokir" ? tbl("terima", "centang", p.status === "diblokir" ? "srt.buka_blokir" : "srt.terima") : ""}${t_ && p.status === "permintaan" ? tbl("tolak", "silang", "srt.tolak") : ""}${p.status === "aktif" || (t_ && ["permintaan", "ditolak"].includes(p.status)) ? tbl("blokir", "blokir", "srt.blokir") : ""}${tbl(p.arsip ? "keluar-arsip" : "arsip", "unduh", p.arsip ? "srt.keluar_arsip" : "srt.arsipkan")}`;
}
const lampiranHtml = (m) => (m.lampiran ? `<a href="/api/surat/${Number(S.c)}/berkas/${Number(m.id)}" target="_blank" rel="noopener">${ikon(m.lampiran.tipe === "application/pdf" ? "pdf" : "gambar", 18)}<span>${esc(m.lampiran.nama)}</span></a>` : "");
function pesanDaftarHtml() {
  if (sek()) return S.utas.pesan.map((m) => `<li class="${m.dari === "akun" ? "srt-milik" : ""}"><small>${esc(m.dari === "akun" ? t("srt.anda") : t("srt.tab.sekretariat"))}, ${waktuHtml(m.waktu)}</small><p>${esc(m.isi)}</p>${m.lampiran ? `<a href="/api/pesan/${encodeURIComponent(S.sek)}/berkas/${encodeURIComponent(m.id)}" target="_blank" rel="noopener">${ikon("unduh", 18)}<span>${esc(m.lampiran.nama)}</span></a>` : ""}</li>`).join("");
  return S.utas.pesan.map((m) => `<li class="${m.milik ? "srt-milik" : ""}"><small>${esc(m.nama || t("srt.anggota"))}, ${waktuHtml(m.waktu)}</small><p>${esc(m.isi)}</p>${lampiranHtml(m)}${m.milik ? "" : `<button type="button" class="jm-tbl jm-tbl-kecil" data-lapor="${Number(m.id)}">${ikon("bendera", 14)}<span>${esc(t("srt.lapor"))}</span></button>`}</li>`).join("");
}
function panelBukaHtml() { return S.ke !== null || (sek() ? S.sek : S.c) ? "1" : "0"; }
const buka = () => { const k = document.getElementById("srtKisi"); if (k) k.dataset.buka = panelBukaHtml(); };
function tandaiPilihan() {
  for (const b of akar.querySelectorAll(".srt-butir")) b.setAttribute("aria-current", String(b.dataset.sek ? b.dataset.sek === S.sek : Number(b.dataset.c) === S.c));
}
// kerangka utas digambar sekali; penyegaran hanya mengganti kepala dan daftar pesan supaya tulisan yang sedang diketik tidak hilang
function gambarUtas() {
  const el = document.getElementById("srtUtas"), u = S.utas;
  if (!el || !u) return;
  if (u.galat) { el.innerHTML = kembaliHtml() + galatHtml(u.galat); return; }
  const p = sek() ? null : u.percakapan, id = sek() ? "s" + S.sek : "c" + S.c;
  const terbuka = sek() || p.status === "aktif";
  const tanda = id + (terbuka ? "a" : p.status + p.sisi);
  if (el.dataset.tanda !== tanda) {
    el.dataset.tanda = tanda;
    el.innerHTML = `${kembaliHtml()}<div class="srt-kepala" id="srtKepala"></div><ol class="srt-pesan" id="srtPesan" tabindex="0"></ol>${terbuka ? tulisHtml(!sek()) : `<p class="jm-bantu" role="note">${esc(t("srt.ket." + p.status + "." + p.sisi))}</p>`}`;
  }
  document.getElementById("srtKepala").innerHTML = sek() ? `<h2>${esc(t("ps.topik." + u.utas.topik))}</h2>` : `<h2>${esc(namaLawan(p))}</h2><div class="srt-aksi">${aksiHtml(p)}</div>`;
  const log = document.getElementById("srtPesan");
  log.innerHTML = pesanDaftarHtml();
  log.scrollTop = log.scrollHeight;
}
async function muatUtas({ diam = false } = {}) {
  const n = diam ? nomor : ++nomor, url = sek() ? (S.sek && "/api/pesan/" + encodeURIComponent(S.sek)) : (S.c && "/api/surat/" + Number(S.c));
  if (!url) return;
  let u;
  try { u = await api(url); } catch (e) { if (diam) return; u = { galat: e.kode }; }
  if (n !== nomor || (diam && JSON.stringify(u) === JSON.stringify(S.utas))) return;
  S.utas = u;
  // tautan langsung ke permintaan masuk: tab ikut pindah supaya daftarnya cocok
  const p = u.percakapan;
  if (!diam && S.kotak === "masuk" && p?.status === "permintaan" && p.sisi === "tujuan") { S.kotak = "permintaan"; S.daftar = null; document.getElementById("srtTab").innerHTML = tabHtml(); }
  nanti(() => { gambarUtas(); if (!diam) muatDaftar({ diam: true }); });
}
function panelKosong() {
  const el = document.getElementById("srtUtas");
  el.dataset.tanda = "";
  el.innerHTML = kosongHtml("srt.pilih");
}
async function panelBaru() {
  const el = document.getElementById("srtUtas"), ke = S.ke, n = ++nomor;
  el.dataset.tanda = ""; el.innerHTML = hantuHtml(3);
  let r;
  try { r = await api("/api/surat/tujuan?ke=" + encodeURIComponent(ke)); } catch (e) { if (n === nomor) el.innerHTML = kembaliHtml() + galatHtml(e.kode); return; }
  if (n !== nomor) return;
  if (r.bisa === "ada") { S.ke = null; S.c = r.id; history.replaceState(null, "", "?c=" + Number(r.id)); return void muatUtas(); }
  const [jenis, ref] = ke.split(":");
  const nama = jenis === "org" ? S.ORG.get(ref) || ref : r.nama || t("srt.anggota");
  el.innerHTML = kembaliHtml() + (r.bisa === "langsung" ? `<h2>${esc(t("srt.baru_ke", { nama }))}</h2><p class="jm-bantu">${esc(t("srt.baru_bantu"))}</p>${tulisHtml(true)}`
    : r.bisa === "sekretariat" ? `<h2>${esc(nama)}</h2><p>${esc(t("srt.galat.lewat_sekretariat"))}</p><div class="jm-aksi">${jenis === "orang" ? tombolPerkenalanHtml({ jenis: "orang", id: ref, nama }) : tbl("ke-sek", "perisai", "srt.tab.sekretariat")}</div>`
    : kosongHtml("srt.tidak_ada"));
}

function kerangka() {
  akar.innerHTML = `<div class="jm-tab jm-tab-rata" role="tablist" id="srtTab" aria-label="${esc(t("srt.judul"))}">${tabHtml()}</div>
    <div class="srt-atur"><b aria-hidden="true">${esc(t("srt.terima_label"))}</b>${pilihHtml({ id: "srtTerima", ikon: "perisai", label: t("srt.terima_label"), nilai: S.terima, opsi: ["semua", "sekretariat", "tidak"].map((k) => [k, t("srt.pilihan." + k)]) })}<span id="srtTerimaStatus" role="status" class="jm-bantu"></span></div>
    <div class="srt-kisi" id="srtKisi" data-buka="${panelBukaHtml()}"><section class="srt-panel srt-kiri" id="srtDaftar" aria-label="${esc(t("srt.daftar"))}">${hantuHtml(4)}</section><section class="srt-panel srt-kanan" id="srtUtas" aria-label="${esc(t("srt.percakapan"))}"></section></div>
    <dialog class="jm-dlg" id="srtDlg" aria-labelledby="srtDlgJ"><form class="jm-form" id="srtLapor" novalidate><h2 id="srtDlgJ">${esc(t("srt.lapor_j"))}</h2><p class="jm-bantu">${esc(t("srt.lapor_d"))}</p>
      <div class="jm-medan"><label for="srtAlasan">${esc(t("srt.lapor_alasan"))}</label><textarea class="jm-isian" id="srtAlasan" rows="3" maxlength="500" required></textarea></div><div id="srtLaporStatus" aria-live="polite"></div>
      <div class="jm-aksi"><button type="submit" class="jm-tbl jm-tbl-utama">${esc(t("srt.lapor_kirim"))}</button><button type="button" class="jm-tbl" data-aksi="tutup">${esc(t("jm.batal"))}</button></div></form></dialog>`;
  gambarDaftar();
  if (S.ke !== null) panelBaru(); else if (sek() ? S.sek : S.c) muatUtas(); else panelKosong();
}
function gantiKotak(k) {
  S.kotak = k; S.hal = 1; S.ke = null; S.c = null; S.sek = null; S.daftar = null; S.utas = null; nomor++;
  for (const b of akar.querySelectorAll("#srtTab [role=tab]")) b.setAttribute("aria-selected", String(b.dataset.kotak === k));
  history.replaceState(null, "", location.pathname);
  document.getElementById("srtDaftar").innerHTML = hantuHtml(4);
  buka(); panelKosong(); nanti(muatDaftar);
}

/* gambar dikecilkan di peramban lewat kanvas: metadata (termasuk lokasi) ikut terbuang */
async function gambarBersih(file) {
  const bmp = await createImageBitmap(file), skala = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = Object.assign(document.createElement("canvas"), { width: Math.round(bmp.width * skala), height: Math.round(bmp.height * skala) });
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((ok, gagal) => c.toBlob((b) => (b ? ok(b) : gagal(new Error("kanvas"))), "image/webp", 0.85));
}
async function kirim(form) {
  const isi = document.getElementById("srtIsi").value.trim(), st = document.getElementById("srtStatus"), b = form.querySelector("button[type=submit]");
  // requestSubmit (Enter) tetap jalan walau tombol nonaktif
  if (b.disabled) return;
  if (!isi) { st.innerHTML = pesanHtml("galat", t("srt.isi_wajib")); return; }
  b.disabled = true; st.textContent = t("srt.mengirim");
  // tujuan dikunci sekarang: pengguna bisa berpindah percakapan selagi gambar diproses
  const url = sek() ? "/api/pesan" : S.ke !== null ? "/api/surat" : "/api/surat/" + Number(S.c);
  const tujuan = sek() ? { utas: S.sek } : S.ke !== null ? { ke: S.ke } : {};
  try {
    let file = document.getElementById("srtBerkas")?.files[0], nama = file?.name;
    if (file?.type.startsWith("image/")) { file = await gambarBersih(file).catch(() => { throw Object.assign(new Error("tipe"), { kode: "lampiran_salah" }); }); nama = nama.replace(/\.[^.]*$/, "") + ".webp"; }
    const badan = { ...tujuan, isi };
    let hasil;
    if (file) {
      const fd = new FormData();
      for (const [k, v] of Object.entries(badan)) fd.set(k, v);
      fd.set("berkas", file, nama);
      const r = await fetch(url, { method: "POST", credentials: "same-origin", headers: { "x-pb": "1" }, body: fd });
      hasil = await r.json().catch(() => ({}));
      if (!r.ok) throw Object.assign(new Error("kirim"), { kode: r.status === 415 ? "lampiran_salah" : r.status === 413 ? "terlalu-besar" : hasil.kode || "umum" });
    } else hasil = await api(url, { metode: "POST", badan });
    form.reset(); st.textContent = "";
    if (tujuan.ke && S.ke === tujuan.ke) { S.ke = null; S.c = hasil.id; history.replaceState(null, "", "?c=" + Number(S.c)); }
    await muatUtas(); muatDaftar();
  } catch (e) { st.innerHTML = pesanHtml("galat", teksGalat(e.kode || "umum")); }
  finally { b.disabled = false; }
}

let pesanLapor = 0;
akar.addEventListener("click", async (e) => {
  const kotak = e.target.closest("[data-kotak]");
  if (kotak) return void gantiKotak(kotak.dataset.kotak);
  const butir = e.target.closest(".srt-butir");
  if (butir) {
    S.ke = null; S.utas = null;
    if (butir.dataset.sek) S.sek = butir.dataset.sek; else { S.c = Number(butir.dataset.c); history.replaceState(null, "", "?c=" + S.c); }
    tandaiPilihan(); buka();
    const el = document.getElementById("srtUtas"); el.dataset.tanda = ""; el.innerHTML = hantuHtml(4);
    return void muatUtas();
  }
  const h = e.target.closest(".jm-pag-b[data-hal]");
  if (h) { S.hal = +h.dataset.hal; sorotHalaman(h, S.hal); return void nanti(muatDaftar); }
  const lapor = e.target.closest("[data-lapor]");
  if (lapor) { pesanLapor = Number(lapor.dataset.lapor); document.getElementById("srtLapor").reset(); document.getElementById("srtLaporStatus").textContent = ""; return void document.getElementById("srtDlg").showModal(); }
  const a = e.target.closest("[data-aksi]");
  if (!a) return;
  const x = a.dataset.aksi;
  if (x === "tutup") return void document.getElementById("srtDlg").close();
  if (x === "ulang") return void (muatDaftar(), muatUtas());
  if (x === "sek-baru") return void document.getElementById("psFab")?.click();
  if (x === "ke-sek") return void gantiKotak("sekretariat");
  if (x === "kembali") { S.ke = null; S.c = null; S.sek = null; S.utas = null; nomor++; history.replaceState(null, "", location.pathname); tandaiPilihan(); buka(); return void panelKosong(); }
  if (x === "blokir" && !confirm(t("srt.blokir_tanya"))) return;
  a.disabled = true;
  try {
    const arsip = x === "arsip" || x === "keluar-arsip";
    await api(`/api/surat/${Number(S.c)}/${arsip ? "arsip" : "sikap"}`, { metode: "POST", badan: arsip ? { arsip: x === "arsip" } : { aksi: x } });
    await muatUtas(); muatDaftar();
  } catch (g) { a.disabled = false; alert(teksGalat(g.kode)); }
});
akar.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (e.target.id === "srtForm") return void kirim(e.target);
  const st = document.getElementById("srtLaporStatus"), alasan = document.getElementById("srtAlasan").value.trim();
  if (alasan.length < 3) { st.innerHTML = pesanHtml("galat", t("srt.alasan_wajib")); return; }
  try {
    await api(`/api/surat/${Number(S.c)}/lapor/${Number(pesanLapor)}`, { metode: "POST", badan: { alasan } });
    st.innerHTML = pesanHtml("ok", t("srt.lapor_terkirim"));
  } catch (g) { st.innerHTML = pesanHtml("galat", g.kode === "konflik" ? t("srt.lapor_ganda") : teksGalat(g.kode)); }
});
// Penunjuk halus (tetikus): Enter mengirim, Shift+Enter baris baru. Layar sentuh: Enter tetap baris baru. Aman untuk metode masukan (IME).
akar.addEventListener("keydown", (e) => {
  if (e.target.id !== "srtIsi" || e.key !== "Enter" || e.shiftKey || !matchMedia("(pointer: fine)").matches) return;
  e.preventDefault();
  if (!e.isComposing && e.keyCode !== 229) e.target.form.requestSubmit();
});
akar.addEventListener("change", async (e) => {
  if (e.target.id !== "srtTerima") return;
  const st = document.getElementById("srtTerimaStatus"), baru = e.target.value;
  try { await api("/api/surat/pilihan", { metode: "POST", badan: { terima: baru } }); S.terima = baru; st.textContent = t("srt.tersimpan"); }
  catch (g) { st.textContent = teksGalat(g.kode); }
});

const segarkan = () => { if (document.hidden || !document.getElementById("srtKisi")) return; muatDaftar({ diam: true }); muatUtas({ diam: true }); };
setInterval(segarkan, 20000);
document.addEventListener("visibilitychange", segarkan);
document.addEventListener("jm:bahasa", () => { kerangka(); });

try {
  const [p, org] = await Promise.all([api("/api/surat/pilihan"), fetch("/data/organisasi.json", { credentials: "same-origin" }).then((r) => r.json()).catch(() => ({ baris: [] }))]);
  S.terima = p.terima; S.ORG = new Map(org.baris.map((o) => [o.id, o.nama]));
  kerangka(); muatDaftar();
} catch (e) { akar.innerHTML = galatHtml(e.kode); akar.querySelector("[data-aksi=ulang]")?.addEventListener("click", () => location.reload()); }
