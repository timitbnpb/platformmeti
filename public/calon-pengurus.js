/* /calon-pengurus: ajukan diri, pantau status, lihat SK yang memuat nama akun ini, dan nyatakan komitmen (SURAT-ANGGOTA-UNIT.md §4).
   Susunan pengurus di situs tidak berubah dari halaman ini (P-13): ajuan ditinjau admin dan baru sah lewat SK bernomor. */
import { t, angka, tanggal, tanggalDariUnix } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml, galatTeks, pesanHtml } from "/inti/umum.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { exHtml } from "/inti/komponen.js";
import { khSisi } from "/inti/kh.js";
import { medanHtml, bacaBorang, kirimBorang } from "/inti/borang.js";
import { PROV } from "/inti/prov_singkat.js";
import { keadaanHtml, LINGKUP, PIL_CP } from "/keanggotaan_umum.js";
import { tabHalaman } from "/inti/tab_halaman.js";

const saya = await mulaiHalaman();
const isi = document.getElementById("isi");
let D = null, tarik = null;
const provOpsi = () => Object.entries(PROV).map(([k, v]) => [k, v[0]]).sort((a, b) => a[1].localeCompare(b[1], "id"));
const namaProv = (k) => PROV[k]?.[0] ?? k;
const medan = () => [
  { nama: "lingkup", label: "cpg.f.lingkup", jenis: "pilih", wajib: true, opsi: LINGKUP.map((l) => [l, t("cpg.l." + l)]), nilai: "pusat", bantu: "cpg.b.lingkup" },
  { nama: "kode_prov", label: "cpg.f.prov", jenis: "pilih", opsi: [["", t("cpg.prov_kosong")], ...provOpsi()], bantu: "cpg.b.prov" },
  { nama: "unit", label: "cpg.f.unit", jenis: "teks", maks: 80, bantu: "cpg.b.unit" }, { nama: "jabatan", label: "cpg.f.jabatan", jenis: "teks", wajib: true, min: 2, maks: 120, bantu: "cpg.b.jabatan" },
  { nama: "alasan", label: "cpg.f.alasan", jenis: "panjang", wajib: true, min: 10, maks: 1000, bantu: "cpg.b.alasan" }, { nama: "komitmen", label: "cpg.f.komitmen", jenis: "panjang", maks: 500, bantu: "cpg.b.komitmen" },
];
const borangHtml = () => `<form class="jm-form" id="cpgForm"><div class="jm-form-grid">${medan().map((m) => medanHtml(m)).join("")}</div><div class="bo-status" aria-live="polite"></div><div class="jm-aksi"><button type="submit" class="jm-tbl jm-tbl-utama">${ikon("centang", 16)}<span>${esc(t("cpg.ajukan"))}</span></button></div></form>`;
const waktu = (w) => tanggal(tanggalDariUnix(Number(w)));
const tarikHtml = (a) => (!["diajukan", "ditinjau"].includes(a.status) ? "" : tarik === a.id
  ? `<div class="jm-aksi" role="alert"><span>${esc(t("cpg.tarik_tanya"))}</span><button type="button" class="jm-tbl jm-tbl-kecil jm-tbl-bahaya" data-tarik-ya="${Number(a.id)}">${esc(t("cpg.tarik_ya"))}</button><button type="button" class="jm-tbl jm-tbl-kecil" data-tarik-batal>${esc(t("jm.batal"))}</button></div>`
  : `<div class="jm-aksi"><button type="button" class="jm-tbl jm-tbl-kecil" data-tarik="${Number(a.id)}">${ikon("silang", 16)}<span>${esc(t("cpg.tarik"))}</span></button></div>`);
const ajuanHtml = (a) => `<li><div class="kg-bar"><span class="kg-sel"><b>${esc(a.jabatan)}</b><small>${esc([t("cpg.l." + a.lingkup), a.kode_prov ? namaProv(a.kode_prov) : "", a.unit].filter(Boolean).join(", "))}</small></span><span class="jm-pil ${PIL_CP[a.status] ?? ""}">${esc(t("cpg.s." + a.status))}</span></div>
  <p>${esc(a.alasan)}</p>${a.komitmen ? `<p class="jm-bantu">${esc(t("cpg.komitmen_isi", { isi: a.komitmen }))}</p>` : ""}${a.catatan ? `<p class="jm-bantu">${esc(t("cpg.catatan", { isi: a.catatan }))}</p>` : ""}
  <p class="jm-bantu">${esc(t("cpg.diajukan_pada", { tanggal: waktu(a.waktu) }))}</p>${tarikHtml(a)}</li>`;
const skHtml = (s) => `<li><div class="kg-bar"><span class="kg-sel"><b>${esc(s.jabatan)}</b><small>${esc([s.unit, s.nomor ? t("cpg.sk_nomor", { nomor: s.nomor }) : "", s.tanggal ? tanggal(s.tanggal, { gaya: "panjang" }) : ""].filter(Boolean).join(", "))}</small></span>${s.komitmen_pada ? `<span class="jm-pil jm-pil-ok">${esc(t("cpg.komit_sudah", { tanggal: waktu(s.komitmen_pada) }))}</span>` : `<span class="jm-pil jm-pil-warn">${esc(t("cpg.komit_belum"))}</span>`}</div>
  ${s.perihal ? `<p>${esc(s.perihal)}</p>` : ""}${s.mulai || s.selesai ? `<p class="jm-bantu">${esc(t("cpg.masa", { mulai: s.mulai ? tanggal(s.mulai) : "-", selesai: s.selesai ? tanggal(s.selesai) : "-" }))}</p>` : ""}
  ${s.komitmen_pada ? "" : `<p class="jm-bantu">${esc(t("cpg.komit_d"))}</p><div class="jm-aksi"><button type="button" class="jm-tbl jm-tbl-kecil jm-tbl-utama" data-komit="${Number(s.id)}">${ikon("centang", 16)}<span>${esc(t("cpg.komit"))}</span></button></div>`}</li>`;
const daftarHtml = (butir, kosong) => (butir ? '<ul class="kg-tautan">' + butir + "</ul>" : `<p class="jm-bantu">${esc(t(kosong))}</p>`);

function gambar() {
  isi.innerHTML = `<div class="kg-papan"><div id="cpgSt" aria-live="polite"></div>${exHtml({ id: "ajukan", ikon: "ubah", topik: t("cpg.ey"), judulHtml: esc(t("cpg.form_j")), subHtml: esc(t("cpg.form_d")), isiHtml: borangHtml() })}
    ${exHtml({ id: "ajuan", ikon: "daftar", topik: t("cpg.ey"), judulHtml: esc(t("cpg.ajuan_j", { n: angka(D.ajuan.length) })), isiHtml: daftarHtml(D.ajuan.map((a) => ajuanHtml(a)).join(""), "cpg.ajuan_kosong") })}
    ${exHtml({ id: "sk", ikon: "medali", topik: t("cpg.ey"), judulHtml: esc(t("cpg.sk_j", { n: angka(D.sk.length) })), subHtml: esc(t("cpg.sk_d")), isiHtml: daftarHtml(D.sk.map((x) => skHtml(x)).join(""), "cpg.sk_kosong") })}</div>`;
  const n = (s) => D.ajuan.filter((a) => s.includes(a.status)).length;
  khSisi("#kh", { ubin: [{ ikon: "jam", nilai: angka(n(["diajukan", "ditinjau"])), label: t("cpg.u.proses") }, { ikon: "centang", nilai: angka(n(["diterima", "masuk_sk"])), label: t("cpg.u.diterima") }, { ikon: "medali", nilai: angka(D.sk.length), label: t("cpg.u.sk") }] });
}
const kabari = (j, teks) => { const el = document.getElementById("cpgSt"); if (el) el.innerHTML = teks ? pesanHtml(j, teks) : ""; };
async function muat() {
  try { D = await api("/api/calon-pengurus/saya"); } catch (e) { isi.innerHTML = keadaanHtml(e.kode); khSisi("#kh", { fakta: [{ ikon: "kartu", label: t("ps.s.anggota"), nilai: t("ps.h.kta"), href: "/kta" }] }); return; }
  nanti(gambar);
}
isi.addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target;
  if (f.id !== "cpgForm") return;
  const d = bacaBorang(f, medan());
  if (d.lingkup === "wilayah" && !d.kode_prov) { f.querySelector(".bo-status").innerHTML = pesanHtml("galat", t("cpg.perlu_prov")); return; }
  if (await kirimBorang(f, async () => { try { await api("/api/calon-pengurus", { metode: "POST", badan: d }); } catch (x) { throw x.kode === "konflik" ? { teks: t("cpg.sudah_ada") } : x; } })) { await muat(); nanti(() => kabari("ok", t("cpg.terkirim"))); }
});
isi.addEventListener("click", async (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const d = b.dataset;
  if (d.aksi === "ulang") { isi.innerHTML = hantuHtml(4); muat(); }
  else if (d.tarik) { tarik = Number(d.tarik); gambar(); }
  else if ("tarikBatal" in d) { tarik = null; gambar(); }
  else if (d.tarikYa || d.komit) {
    b.disabled = true;
    try { await api(d.tarikYa ? `/api/calon-pengurus/${Number(d.tarikYa)}/tarik` : `/api/calon-pengurus/komitmen/${Number(d.komit)}`, { metode: "POST", badan: {} }); tarik = null; await muat(); nanti(() => kabari("ok", t(d.tarikYa ? "cpg.ditarik" : "cpg.komit_ok"))); }
    catch (x) { b.disabled = false; kabari("galat", galatTeks(x.kode || "jaringan")); }
  }
});
document.addEventListener("jm:bahasa", () => { if (D) gambar(); });
if (!saya.masuk) location.replace("/masuk?ke=" + encodeURIComponent("/calon-pengurus"));
else {
  isi.innerHTML = hantuHtml(4);
  /* tiga tab: pengajuan diri (halaman ini), jabatan menurut SK beserta bagan, dan usul pengisian kursi (pengurus_jabatan.js, dimuat saat dibuka) */
  const modul = (id, pasang) => { let janji; return () => (janji ??= import("/pengurus_jabatan.js").then((m) => m[pasang](document.getElementById(id)))); };
  let awal;
  tabHalaman("cpgTab", { label: "cpg.tab", judul: "cpg.title", tab: [
    { k: "ajuan", ikon: "ubah", teks: "cpg.t.ajuan", panel: "isi", muat: () => (awal ??= muat()) },
    { k: "jabatan", ikon: "medali", teks: "cpg.t.jabatan", panel: "pjIsi", muat: modul("pjIsi", "pasangJabatan") },
    { k: "usul", ikon: "kutip", teks: "cpg.t.usul", panel: "puIsi", muat: modul("puIsi", "pasangUsul") },
  ] });
}
