/* /rekonsiliasi (G45-405, G45-406; ALUR gelombang 4 §4): besaran yang punya lebih dari satu sumber, disandingkan.
   Data: /data/rekonsiliasi.json (pipa scripts/pipa/rekonsiliasi.mjs, rumus inti/rekon_rumus.js). Layar tidak menghitung ulang kelas atau rujukan.
   Alamat #<id besaran> membuka rinciannya (bisa dibagikan; tujuan tautan "ada angka lain"). Antrean "perlu ditelaah" hanya untuk kurator ke atas.
   INP: pilihan dan nomor halaman berubah seketika; tabel dan rincian digambar lewat nanti(). */
import { t, angka, tanggal, bahasaData } from "/i18n.js";
import { esc, ikon, nanti, debounce, galatHtml } from "/inti/umum.js";
import { exHtml, cariHtml, pilihHtml } from "/inti/komponen.js";
import { khUbin } from "/inti/kh.js";
import { buktiHtml } from "/inti/bukti.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";
import { AMBANG_SELARAS, AMBANG_KECIL } from "/inti/rekon_rumus.js";

const akar = document.getElementById("rknIsi");
const PER = 10, KELAS = ["besar", "kecil", "selaras", "satu_sumber", "beda_tahun", "tak_sebanding"];
const PIL = { besar: "jm-pil-bad", kecil: "jm-pil-warn", selaras: "jm-pil-ok" };
let KURATOR = false; // diisi pasang() dari peran akun
const S = { d: null, q: "", kelas: "", hal: 1, buka: "" };
const R = { d: null, hal: 1 }; // B52: riwayat angka kunci (/data/riwayat_angka.json)

const nama = (b) => b.nama?.[bahasaData()] || b.nama?.id || b.id;
const nilaiHtml = (n, satuan) => `${esc(angka(n, { desimal: [0, 1, 2].find((d) => +n.toFixed(d) === n) ?? (n < 10 ? 3 : 2) }))} <span class="rkn-sat">${esc(satuan)}</span>`;
const persenHtml = (x) => (x === null || x === undefined ? "-" : esc(angka(x * 100, { desimal: 1 })) + "%");
const pilHtml = (k) => `<span class="jm-pil ${PIL[k] || "jm-pil-mati"}">${esc(t("rkn.kelas." + k))}</span>`;
const SINGKATAN = ["irena", "esdm", "pln", "iea", "gem", "bps", "ruptl"]; // singkatan lembaga ditulis kapital; nama lain huruf awal saja
const NAMA_SUMBER = { "lakin-ebtke": "ESDM", heesi: "HEESI", "energy-institute": "Energy Institute" };
const namaSumber = (id) => NAMA_SUMBER[id] ?? (SINGKATAN.includes(id) ? id.toUpperCase() : id.charAt(0).toUpperCase() + id.slice(1));
const aman = (u) => (/^https?:\/\//i.test(u || "") ? u : "");
const tersaring = () => S.d.besaran.filter((b) => (!S.kelas || b.kelas === S.kelas) && (!S.q || nama(b).toLowerCase().includes(S.q)))
  .toSorted((a, z) => (z.selisih_rel ?? -1) - (a.selisih_rel ?? -1) || nama(a).localeCompare(nama(z)));

function caraHtml() {
  const a = S.d.ambang || {};
  return `<details class="jm-ex rkn-cara" open><summary class="jm-ex-hd"><div class="jm-ex-teks"><span class="jm-ex-ey">${ikon("metode", 14)}${esc(t("rkn.cara.ey"))}</span><h2 class="jm-ex-j">${esc(t("rkn.cara.j"))}</h2><p class="jm-ex-sub">${esc(t("rkn.cara.sub"))} ${buktiHtml("hipotesis", { tag: "span" })}</p></div></summary>
    <div class="jm-ex-bd"><ol class="rkn-langkah">${[1, 2, 3, 4].map((i) => `<li>${esc(t("rkn.cara." + i, { selaras: angka((a.selaras ?? AMBANG_SELARAS) * 100), kecil: angka((a.kecil ?? AMBANG_KECIL) * 100) }))}</li>`).join("")}</ol>
    <p class="rkn-batas">${ikon("info", 16)}<span>${esc(t("rkn.cara.batas"))}</span></p></div></details>`;
}

function daftarHtml() {
  const a = tersaring(), hal = Math.min(S.hal, Math.max(1, Math.ceil(a.length / PER))), potong = a.slice((hal - 1) * PER, hal * PER);
  S.hal = hal;
  const thHtml = () => ["besaran", "rujukan", "selisih", "kelas", "sumber"].map((k) => `<th scope="col"${k === "selisih" || k === "sumber" ? ' class="jm-num"' : ""}>${esc(t("rkn.k." + k))}</th>`).join("");
  return a.length ? `<div class="jm-gulir"><table class="jm-tabel" data-urut-terpasang="1"><thead><tr>${thHtml()}</tr></thead><tbody>${potong.map((b) => `<tr${b.id === S.buka ? ' class="rkn-aktif"' : ""}>
      <td data-l="${esc(t("rkn.k.besaran"))}"><a class="rkn-nama" href="#${encodeURIComponent(b.id)}"${b.id === S.buka ? ' aria-current="true"' : ""}>${esc(nama(b))}</a></td>
      <td data-l="${esc(t("rkn.k.rujukan"))}">${b.rujukan ? `<span class="rkn-angka">${nilaiHtml(b.rujukan.nilai, b.rujukan.satuan)}</span><small>${esc(namaSumber(b.rujukan.id))}, ${esc(String(b.rujukan.tahun_data))}</small>` : "-"}</td>
      <td class="jm-num" data-l="${esc(t("rkn.k.selisih"))}">${persenHtml(b.selisih_rel)}</td>
      <td data-l="${esc(t("rkn.k.kelas"))}">${pilHtml(b.kelas)}${b.belum_dijelaskan ? `<small>${esc(t("rkn.belum_dijelaskan"))}</small>` : ""}</td>
      <td class="jm-num" data-l="${esc(t("rkn.k.sumber"))}">${esc(angka(b.sumber.length))}</td></tr>`).join("")}</tbody></table></div>${paginasiHtml({ hal, total: a.length, per: PER, satuan: "rkn.u.besaran" })}`
    : `<div class="jm-kosong" role="status">${ikon("cari", 32)}<p>${esc(t(S.d.besaran.length ? "rkn.kosong_saring" : "rkn.kosong"))}</p>${S.d.besaran.length ? `<button type="button" class="jm-tbl" data-aksi="reset">${esc(t("jm.kosong.reset"))}</button>` : ""}</div>`;
}

function rinciHtml(b) {
  const kalah = new Set(b.kalah || []);
  const sumberHtml = () => b.sumber.map((s) => {
    const u = aman(s.url), ruj = b.rujukan?.id === s.id;
    return `<article class="rkn-sumber${ruj ? " rkn-rujukan" : ""}"><header><h3>${esc(namaSumber(s.id))}</h3>${ruj ? `<span class="jm-pil jm-pil-ok">${ikon("centang", 14)}${esc(t("rkn.dipakai"))}</span>` : kalah.has(s.id) ? `<span class="jm-pil jm-pil-mati">${esc(t("rkn.tidak_dipakai"))}</span>` : ""}</header>
      <p class="rkn-besar">${nilaiHtml(s.nilai, s.satuan)}</p>
      <dl class="rkn-meta"><div><dt>${esc(t("rkn.m.tahun"))}</dt><dd>${esc(String(s.tahun_data ?? "-"))}</dd></div><div><dt>${esc(t("rkn.m.bukti"))}</dt><dd>${buktiHtml(s.tingkat_bukti, { sumber: namaSumber(s.id), tanggal: s.tanggal_periksa })}</dd></div><div><dt>${esc(t("rkn.m.periksa"))}</dt><dd>${esc(tanggal(s.tanggal_periksa))}</dd></div></dl>
      ${u ? `<a class="jm-tbl jm-tbl-kecil" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${ikon("tautan", 16)}<span>${esc(t("rkn.buka_sumber", { nama: namaSumber(s.id) }))}</span></a>` : ""}</article>`;
  }).join("");
  const sebabHtml = () => b.satu_sumber ? `<p class="rkn-catat">${ikon("info", 16)}<span>${esc(t("rkn.satu_sumber_d"))}</span></p>`
    : `<dl class="rkn-ringkas"><div><dt>${esc(t("rkn.k.selisih"))}</dt><dd>${persenHtml(b.selisih_rel)} ${pilHtml(b.kelas)}</dd></div>
      <div><dt>${esc(t("rkn.sebab"))}</dt><dd>${b.sebab?.length ? b.sebab.map((x) => `<span class="jm-pil jm-pil-mati">${esc(t("rkn.sebab." + x))}</span>`).join(" ") : esc(t(b.belum_dijelaskan ? "rkn.sebab_belum" : "rkn.sebab_tidak_perlu"))}</dd></div>
      <div><dt>${esc(t("rkn.dasar"))}</dt><dd>${esc(t("rkn.dasar." + (b.dasar_rujukan === "putusan" ? "putusan" : "bukti")))}</dd></div></dl>`;
  const pakaiHtml = () => b.dipakai_di?.length ? `<p class="rkn-pakai">${ikon("tabel", 16)}<span>${esc(t("rkn.dipakai_di"))} ${b.dipakai_di.map((p) => `<code>${esc(p.berkas)}</code>`).join(", ")}</span></p>` : "";
  return exHtml({ id: "rknRinci", ikon: "banding", topik: t("rkn.rinci.topik"), judulHtml: esc(nama(b)), subHtml: esc(t("rkn.rinci.sub", { n: angka(b.sumber.length) })), aksiHtml: `<a class="jm-tbl jm-tbl-kecil" href="#" data-aksi="tutup">${ikon("silang", 16)}<span>${esc(t("jm.tutup"))}</span></a>`,
    isiHtml: `<div class="rkn-berdamping">${sumberHtml()}</div>${sebabHtml()}${pakaiHtml()}` });
}

function cakupanHtml() {
  const c = S.d.cakupan || []; if (!c.length) return "";
  const barisHtml = () => c.map((r) => `<tr><td data-l="${esc(t("rkn.c.tek"))}">${esc(t("rkn.c." + r.id))}</td><td class="jm-num" data-l="${esc(t("rkn.c.terlacak"))}">${nilaiHtml(r.terlacak, "MW")}</td><td class="jm-num" data-l="${esc(t("rkn.c.nasional"))}">${nilaiHtml(r.nasional, "MW")}</td><td class="jm-num" data-l="${esc(t("rkn.c.persen"))}">${esc(angka(r.persen, { desimal: 1 }))}%</td><td data-l="${esc(t("rkn.k.kelas"))}"><span class="jm-pil ${r.melebihi ? "jm-pil-bad" : "jm-pil-ok"}">${esc(t(r.melebihi ? "rkn.c.melebihi" : "rkn.c.wajar"))}</span></td></tr>`).join("");
  return exHtml({ id: "rknCakupan", ikon: "proyek", topik: t("rkn.c.topik"), judulHtml: esc(t("rkn.c.j")), subHtml: `${esc(t("rkn.c.sub"))} ${buktiHtml("est")}`, tingkat: "h2",
    isiHtml: `<div class="jm-gulir"><table class="jm-tabel" data-urut-terpasang="1"><thead><tr>${["tek", "terlacak", "nasional", "persen"].map((k) => `<th scope="col"${k === "tek" ? "" : ' class="jm-num"'}>${esc(t("rkn.c." + k))}</th>`).join("")}<th scope="col">${esc(t("rkn.k.kelas"))}</th></tr></thead><tbody>${barisHtml()}</tbody></table></div>` });
}
function antreanHtml() {
  const a = S.d.antrean || []; if (!KURATOR || !a.length) return "";
  const peta = new Map(S.d.besaran.map((b) => [b.id, b]));
  return exHtml({ id: "rknAntrean", ikon: "peringatan", topik: t("rkn.q.topik"), judulHtml: esc(t("rkn.q.j", { n: angka(a.length) })), subHtml: esc(t("rkn.q.sub")),
    isiHtml: `<ul class="rkn-antrean">${a.map((x) => `<li><a href="#${encodeURIComponent(x.id)}">${esc(peta.has(x.id) ? nama(peta.get(x.id)) : x.id)}</a><span class="jm-pil jm-pil-warn">${esc(t("rkn.q." + (x.alasan === "melebihi" ? "melebihi" : "belum")))}</span></li>`).join("")}</ul>` });
}

function riwayatDaftar() {
  const a = R.d.baris, hal = Math.min(R.hal, Math.max(1, Math.ceil(a.length / PER)));
  if (!a.length) return `<div class="jm-kosong" role="status">${ikon("linimasa", 32)}<p>${esc(t("rkn.riw.kosong", { tgl: tanggal(R.d.sejak) }))}</p></div>`;
  const lbl = (k) => esc(t("rkn.riw." + k));
  const nilaiThHtml = (n, sat, th) => (n === null || n === undefined ? "-" : `<span class="rkn-angka">${nilaiHtml(n, sat)}</span><small>${esc(t("rkn.riw.tahun", { th: esc(String(th ?? "-")) }))}</small>`);
  return `<div class="jm-gulir"><table class="jm-tabel" data-urut-terpasang="1"><thead><tr><th scope="col">${lbl("angka")}</th><th scope="col" class="jm-num">${lbl("lama")}</th><th scope="col" class="jm-num">${lbl("baru")}</th><th scope="col">${lbl("tanggal")}</th><th scope="col">${lbl("sumber")}</th></tr></thead><tbody>${a.slice((hal - 1) * PER, hal * PER).map((r) =>
    `<tr><td data-l="${lbl("angka")}">${esc(nama(r))}</td><td class="jm-num" data-l="${lbl("lama")}">${nilaiThHtml(r.lama, r.satuan_lama, r.tahun_lama)}</td><td class="jm-num" data-l="${lbl("baru")}">${nilaiThHtml(r.baru, r.satuan, r.tahun_baru)}</td><td data-l="${lbl("tanggal")}">${esc(tanggal(r.tanggal))}</td><td data-l="${lbl("sumber")}">${aman(r.url) ? `<a href="${esc(aman(r.url))}" target="_blank" rel="noopener noreferrer">${esc(r.sumber)}</a>` : esc(r.sumber)}</td></tr>`).join("")}</tbody></table></div>${paginasiHtml({ hal, total: a.length, per: PER, satuan: "rkn.riw.u" })}`;
}
function riwayatHtml() {
  if (!R.d?.baris) return "";
  return exHtml({ id: "rknRiwayat", ikon: "linimasa", topik: t("rkn.riw.ey"), judulHtml: esc(t("rkn.riw.j")), subHtml: esc(t("rkn.riw.sub", { n: angka(R.d.jumlah_besaran), tgl: tanggal(R.d.sejak) })), tingkat: "h2", isiHtml: `<div id="rknRiwDaftar">${riwayatDaftar()}</div>` });
}

function gambar() {
  const d = S.d, r = d.ringkasan || {};
  khUbin("rknUbin", [{ ikon: "tabel", nilai: angka(d.besaran.length), label: t("rkn.u.total") }, { ikon: "centang", nilai: angka(r.selaras || 0), label: t("rkn.u.selaras") }, { ikon: "peringatan", nilai: angka(r.besar || 0), label: t("rkn.u.besar") }, { ikon: "info", nilai: angka(r.satu_sumber || 0), label: t("rkn.u.satu") }]);
  akar.innerHTML = `${caraHtml()}
    <section class="jm-ex" aria-labelledby="rknDaftarJ"><header class="jm-ex-hd"><div class="jm-ex-teks"><span class="jm-ex-ey">${ikon("banding", 14)}${esc(t("rkn.daftar.ey"))}</span><h2 class="jm-ex-j" id="rknDaftarJ">${esc(t("rkn.daftar.j"))}</h2><p class="jm-ex-sub">${esc(t("rkn.daftar.sub", { tgl: tanggal(d.dibangun_pada) }))}</p></div></header>
      <div class="jm-ex-bd"><div class="jm-saring rkn-saring" role="group" aria-label="${esc(t("rkn.saring"))}">${cariHtml({ id: "rknCari", label: t("rkn.cari"), placeholder: t("rkn.cari") })}${pilihHtml({ id: "rknKelas", ikon: "status", label: t("rkn.k.kelas"), opsi: [["", t("rkn.k.kelas")], ...KELAS.map((k) => [k, t("rkn.kelas." + k)])], nilai: S.kelas })}</div>
      <div id="rknDaftar">${daftarHtml()}</div></div></section>
    <div id="rknRinciW" aria-live="polite"></div>${antreanHtml()}${cakupanHtml()}${riwayatHtml()}
    <p class="rkn-batas rkn-kaki">${ikon("info", 16)}<span>${esc(t("rkn.batas"))}</span></p>`;
  rinci(false);
}
const segarDaftar = () => { const el = document.getElementById("rknDaftar"); if (el) el.innerHTML = daftarHtml(); };
function rinci(gulir = true) {
  const w = document.getElementById("rknRinciW"); if (!w) return;
  const b = S.d.besaran.find((x) => x.id === S.buka);
  w.innerHTML = b ? rinciHtml(b) : "";
  if (b && gulir) w.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}
const dariHash = () => { let h = ""; try { h = decodeURIComponent(location.hash.slice(1)); } catch { /* fragmen rusak: abaikan */ } S.buka = S.d?.besaran.some((b) => b.id === h) ? h : ""; };

akar.addEventListener("click", (e) => {
  const hal = e.target.closest("[data-hal]");
  if (hal && !hal.disabled && hal.closest("#rknRiwayat")) { R.hal = +hal.dataset.hal; sorotHalaman(hal, R.hal); nanti(() => { document.getElementById("rknRiwDaftar").innerHTML = riwayatDaftar(); }); return; }
  if (hal && !hal.disabled) { S.hal = +hal.dataset.hal; sorotHalaman(hal, S.hal); nanti(segarDaftar); return; }
  const a = e.target.closest("[data-aksi]"); if (!a) return;
  if (a.dataset.aksi === "ulang") muat();
  else if (a.dataset.aksi === "reset") { S.q = ""; S.kelas = ""; S.hal = 1; document.getElementById("rknCari").value = ""; document.getElementById("rknKelas").value = ""; nanti(segarDaftar); }
  else if (a.dataset.aksi === "tutup") { e.preventDefault(); history.replaceState(null, "", location.pathname + location.search); S.buka = ""; nanti(() => { segarDaftar(); rinci(false); }); }
});
akar.addEventListener("input", debounce((e) => { if (e.target.id === "rknCari") { S.q = e.target.value.trim().toLowerCase(); S.hal = 1; segarDaftar(); } }, 120));
akar.addEventListener("change", (e) => { if (e.target.id === "rknKelas") { S.kelas = e.target.value; S.hal = 1; nanti(segarDaftar); } });
addEventListener("hashchange", () => { if (!S.d) return; dariHash(); nanti(() => { segarDaftar(); rinci(); }); });
document.addEventListener("jm:bahasa", () => { if (S.d) gambar(); });

async function muat() {
  try {
    const [r, riw] = await Promise.all([fetch("/data/rekonsiliasi.json"), fetch("/data/riwayat_angka.json").then((x) => (x.ok ? x.json() : null)).catch(() => null)]);
    R.d = riw;
    if (!r.ok) throw new Error(String(r.status));
    S.d = await r.json();
    if (!Array.isArray(S.d.besaran)) throw new Error("bentuk");
  } catch { S.d = null; akar.innerHTML = galatHtml("layanan"); return; }
  dariHash();
  gambar();
  if (S.buka) rinci();
}
export async function pasang(_el, saya) {
  KURATOR = ["kurator", "admin", "super"].includes(saya?.peran);
  await muat();
}
