/* /sikap (G45-705; ALUR gelombang 4 §7): sikap resmi METI per isu. Data GET /api/sikap (hanya yang naskahnya disahkan; draf tidak pernah sampai ke sini).
   Cari, saring isu, riwayat versi per sikap (GET /api/sikap/:ref), rujukan naskah, paginasi bernomor. Alamat #<ref> menyorot satu sikap (bisa dibagikan).
   Pernyataan ditampilkan sebagai teks (esc). INP: saringan dan nomor halaman berubah seketika; daftar digambar lewat nanti(). */
import { t, angka, tanggal } from "/i18n.js";
import { api, esc, ikon, nanti, debounce, galatHtml, hantuHtml } from "/inti/umum.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { cariHtml, pilihHtml } from "/inti/komponen.js";
import { khUbin } from "/inti/kh.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";

const saya = await mulaiHalaman();
const STAF = ["pengurus", "admin", "super"].includes(saya?.peran); // staf: server mengabaikan riwayat=1, jadi yang dicabut diminta terpisah
const akar = document.getElementById("isi");
const PER = 10;
const PIL = { berlaku: "jm-pil-ok", diganti: "jm-pil-mati", dicabut: "jm-pil-bad", draf: "jm-pil-warn" };
const S = { baris: null, isu: new Map(), q: "", f: "", riwayat: false, hal: 1, versi: new Map(), sorot: "" };

export const pilSikapHtml = (s) => `<span class="jm-pil ${PIL[s] || "jm-pil-mati"}">${esc(t("skp.st." + s))}</span>`;
const namaIsu = (id) => (id === "lainnya" ? t("skp.isu_lain") : S.isu.get(id) || id);
const tautIsuHtml = (id) => (S.isu.has(id) ? `<a href="/isu#${encodeURIComponent(id)}">${esc(namaIsu(id))}</a>` : esc(namaIsu(id)));
const tersaring = () => S.baris.filter((r) => (!S.f || r.isu === S.f) && (S.riwayat || r.status === "berlaku") && (!S.q || `${r.judul} ${r.pernyataan} ${namaIsu(r.isu)}`.toLowerCase().includes(S.q)));

function versiHtml(ref) {
  const v = S.versi.get(ref);
  if (v === "muat") return hantuHtml(2);
  if (v === "galat") return `<p class="jm-bantu" role="alert">${esc(t("skp.versi_galat"))}</p>`;
  if (!v || v.length < 2) return `<p class="jm-bantu">${esc(t("skp.versi_satu"))}</p>`;
  return `<ol class="skp-versi">${v.map((x) => `<li${x.ini ? ' aria-current="true"' : ""}><span class="jm-nowrap">${esc(tanggal(x.berlaku_dari))}</span>${x.ini ? `<b>${esc(x.judul)}</b>` : `<a href="#${encodeURIComponent(x.ref)}">${esc(x.judul)}</a>`}${pilSikapHtml(x.status)}</li>`).join("")}</ol>`;
}
const kartuHtml = (r) => `<article class="skp-kartu${r.ref === S.sorot ? " skp-sorot" : ""}" id="${esc(r.ref)}" aria-labelledby="j-${esc(r.ref)}">
    <header><p class="skp-isu">${ikon("topik", 14)}${tautIsuHtml(r.isu)}</p><h3 id="j-${esc(r.ref)}">${esc(r.judul)}</h3>${pilSikapHtml(r.status)}</header>
    <p class="skp-pernyataan">${esc(r.pernyataan)}</p>
    ${r.status === "dicabut" && r.alasan_cabut ? `<p class="skp-cabut">${ikon("info", 16)}<span>${esc(t("skp.dicabut_karena", { alasan: r.alasan_cabut }))}</span></p>` : ""}
    <dl class="skp-meta"><div><dt>${esc(t("skp.m.berlaku"))}</dt><dd>${esc(tanggal(r.berlaku_dari))}</dd></div>
      ${r.tinjau_ulang ? `<div><dt>${esc(t("skp.m.tinjau"))}</dt><dd>${esc(tanggal(r.tinjau_ulang))}</dd></div>` : ""}
      <div><dt>${esc(t("skp.m.naskah"))}</dt><dd>${STAF ? `<a href="/otorisasi#sah">${esc(r.naskah_judul || r.naskah_ref)}</a>` : esc(r.naskah_judul || r.naskah_ref)}${r.naskah_jenis ? ` <span class="jm-pil jm-pil-mati">${esc(t("ot.j." + r.naskah_jenis))}</span>` : ""}</dd></div>
      ${r.regulasi_ref ? `<div><dt>${esc(t("skp.m.regulasi"))}</dt><dd><a href="/regulasi?id=${encodeURIComponent(r.regulasi_ref)}">${esc(r.regulasi_ref)}</a></dd></div>` : ""}
      ${r.konsultasi_id ? `<div><dt>${esc(t("skp.m.konsultasi"))}</dt><dd><a href="/regulasi?kd=${encodeURIComponent(r.konsultasi_id)}#konsultasi">${esc(t("skp.buka_konsultasi"))}</a></dd></div>` : ""}</dl>
    <details class="skp-riwayat" data-versi="${esc(r.ref)}"${S.versi.has(r.ref) ? " open" : ""}><summary>${ikon("jejak", 16)}<span>${esc(t("skp.versi"))}</span></summary><div class="skp-versi-isi">${S.versi.has(r.ref) ? versiHtml(r.ref) : ""}</div></details></article>`;

function daftarHtml() {
  const a = tersaring(), hal = S.hal = Math.min(S.hal, Math.max(1, Math.ceil(a.length / PER)));
  if (!a.length) return `<div class="jm-kosong" role="status">${ikon("bendera", 32)}<p>${esc(t(S.baris.length ? "skp.kosong_saring" : "skp.kosong"))}</p>${S.q || S.f ? `<button type="button" class="jm-tbl" data-aksi="reset">${esc(t("jm.kosong.reset"))}</button>` : ""}</div>`;
  return `<div class="skp-daftar">${a.slice((hal - 1) * PER, hal * PER).map((r) => kartuHtml(r)).join("")}</div>${paginasiHtml({ hal, total: a.length, per: PER, satuan: "skp.u.sikap" })}`;
}
const segar = () => { const el = document.getElementById("skpDaftar"); if (el) el.innerHTML = daftarHtml(); };

/* Belum ada sikap disahkan: tanpa ubin nol dan saringan, arahkan ke pandangan METI yang sudah terbit */
const belumHtml = () => `<div class="jm-kosong" role="status">${ikon("bendera", 32)}<p>${esc(t("skp.kosong"))}</p><p>${esc(t("skp.belum.ket"))}</p><p><a class="jm-tbl" href="/kebijakan#masukan">${esc(t("skp.belum.arsip"))}</a> <a class="jm-tbl" href="/siaran-pers">${esc(t("skp.belum.siaran"))}</a></p></div>`;

function gambar() {
  if (!S.baris.length) { document.getElementById("skpUbin")?.replaceChildren(); akar.innerHTML = belumHtml(); return; }
  const berlaku = S.baris.filter((r) => r.status === "berlaku"), isuAda = [...new Set(S.baris.map((r) => r.isu))];
  khUbin("skpUbin", [{ ikon: "bendera", nilai: angka(berlaku.length), label: t("skp.u.berlaku") }, { ikon: "topik", nilai: angka(new Set(berlaku.map((r) => r.isu)).size), label: t("skp.u.isu") }, { ikon: "jejak", nilai: angka(S.baris.length - berlaku.length), label: t("skp.u.lama") }]);
  akar.innerHTML = `<section class="jm-ex" aria-labelledby="skpDaftarJ"><header class="jm-ex-hd"><div class="jm-ex-teks"><span class="jm-ex-ey">${ikon("bendera", 14)}${esc(t("skp.daftar.ey"))}</span><h2 class="jm-ex-j" id="skpDaftarJ">${esc(t("skp.daftar.j"))}</h2><p class="jm-ex-sub">${esc(t("skp.daftar.sub"))}</p></div></header>
    <div class="jm-ex-bd"><div class="jm-saring skp-saring" role="group" aria-label="${esc(t("skp.saring"))}">${cariHtml({ id: "skpCari", label: t("skp.cari"), placeholder: t("skp.cari") })}${pilihHtml({ id: "skpIsu", ikon: "topik", label: t("skp.f.isu"), opsi: [["", t("skp.f.isu")], ...isuAda.map((i) => [i, namaIsu(i)]).toSorted((a, z) => a[1].localeCompare(z[1]))], nilai: S.f })}</div>
      <label class="skp-saklar"><input type="checkbox" id="skpRiwayat"${S.riwayat ? " checked" : ""}><span>${esc(t("skp.f.riwayat"))}</span></label>
      <div id="skpDaftar" aria-live="polite">${daftarHtml()}</div></div></section>`;
}

async function bukaVersi(ref) {
  if (S.versi.has(ref)) return;
  S.versi.set(ref, "muat");
  const isiVersi = () => { const el = akar.querySelector(`[data-versi="${CSS.escape(ref)}"] .skp-versi-isi`); if (el) el.innerHTML = versiHtml(ref); };
  isiVersi();
  try { S.versi.set(ref, (await api(`/api/sikap/${encodeURIComponent(ref)}?riwayat=1`)).versi || []); } catch { S.versi.set(ref, "galat"); }
  isiVersi();
}
/* #<ref>: pastikan sikapnya terlihat (riwayat dinyalakan bila ia bukan yang berlaku), pindah ke halamannya, lalu sorot */
function keSorot(gulir = true) {
  let h = ""; try { h = decodeURIComponent(location.hash.slice(1)); } catch { /* fragmen rusak: abaikan */ }
  const r = S.baris?.find((x) => x.ref === h);
  S.sorot = r ? h : "";
  if (!r) return;
  if (r.status !== "berlaku") S.riwayat = true;
  S.q = ""; S.f = "";
  S.hal = Math.floor(tersaring().findIndex((x) => x.ref === h) / PER) + 1;
  gambar();
  if (gulir) document.getElementById(h)?.scrollIntoView({ block: "start" });
}

akar.addEventListener("click", (e) => {
  const hal = e.target.closest("[data-hal]");
  if (hal && !hal.disabled) { S.hal = +hal.dataset.hal; sorotHalaman(hal, S.hal); nanti(() => { segar(); document.getElementById("skpDaftarJ")?.scrollIntoView({ block: "start" }); }); return; }
  const a = e.target.closest("[data-aksi]"); if (!a) return;
  if (a.dataset.aksi === "ulang") muat();
  else if (a.dataset.aksi === "reset") { S.q = ""; S.f = ""; S.hal = 1; nanti(gambar); }
});
akar.addEventListener("toggle", (e) => { const d = e.target.closest?.("[data-versi]"); if (d?.open) bukaVersi(d.dataset.versi); }, true);
akar.addEventListener("input", debounce((e) => { if (e.target.id === "skpCari") { S.q = e.target.value.trim().toLowerCase(); S.hal = 1; segar(); } }, 120));
akar.addEventListener("change", async (e) => {
  if (e.target.id === "skpIsu") { S.f = e.target.value; S.hal = 1; nanti(segar); }
  else if (e.target.id === "skpRiwayat") { S.riwayat = e.target.checked; S.hal = 1; if (S.riwayat && !S.adaRiwayat) await muat(true); else nanti(segar); }
});
addEventListener("hashchange", () => keSorot());
document.addEventListener("jm:bahasa", () => { if (S.baris) gambar(); });

async function muat(riwayat = S.riwayat) {
  if (!S.baris) akar.innerHTML = hantuHtml(5);
  try {
    const [d, isu] = await Promise.all([api("/api/sikap" + (riwayat ? "?riwayat=1" : "")), S.isu.size ? null : fetch("/data/isu.json").then((r) => (r.ok ? r.json() : null)).catch(() => null)]);
    if (isu) S.isu = new Map((isu.baris || []).map((x) => [x.id, x.judul]));
    S.baris = (d.baris || []).concat(riwayat && STAF ? (await api("/api/sikap?status=dicabut")).baris || [] : []); S.adaRiwayat = riwayat;
  } catch (e) { S.baris = null; akar.innerHTML = galatHtml(e.kode || "umum"); return; }
  gambar();
}
await muat(/^#sk-\d+$/.test(location.hash));
if (S.baris) keSorot();
