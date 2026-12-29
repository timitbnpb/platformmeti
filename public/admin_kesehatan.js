/* /admin: tab Kesehatan. Atas (B74): data basi (kesegaran.json), galat peramban, tugas terjadwal, kecepatan halaman (GET /api/admin/pantau, admin saja).
   Bawah: kelengkapan data, dihitung di peramban dari /data/*.json. Ubin = jumlah masalah; klik ubin memilih daftar. Logo: resolver inti/logo_org.js (petunjuk di data, bukan cek berkas). */
import { t, angka, tanggal, tanggalDariUnix, jam } from "/i18n.js";
import { esc, api, nanti, hantuHtml, kosongHtml, ikon } from "/inti/umum.js";
import { segarkan } from "/inti/kesegaran.js";
import { pasangTabel } from "/admin_tabel.js";
import { LOGO_ORG, LOGO_NAMA } from "/inti/logo_org.js";
import { data, kepalaTab, ubinKepala, keadaan } from "/admin_umum.js";
import { exHtml } from "/inti/komponen.js";
import { paginasiHtml, sorotHalaman, perLayar } from "/inti/paginasi.js";
import { tombolKoreksi } from "/inti/koreksi.js";

/* [kunci, ikon, entitas, kolom koreksi] */
const MASALAH = [
  ["org_prov", "peta", "organisasi", "provinsi"], ["org_logo", "gambar", "organisasi", "logo"],
  ["pj_sumber", "tautan", "proyek", "nama"], ["pj_kap", "analisis", "proyek", "kapasitas"], ["pj_dev", "orang", "proyek", "pengembang"], ["pj_koor", "wilayah", "proyek", "koordinat"],
  ["rg_pdf", "pdf", "regulasi", "url_pdf"], ["br_foto", "berita", "berita", ""], ["tua", "kalender", "organisasi", "nama"],
];
const BATAS = 12;

/* ---------- B74: papan kesehatan ---------- */
const PAPAN = [["basi", "jam"], ["galat", "peringatan"], ["tugas", "kalender"], ["cepat", "analisis"]];
const pilHtml = (nada, teks) => `<span class="jm-pil jm-pil-${esc(nada)}">${esc(teks)}</span>`;
const waktu = (u) => `${tanggal(tanggalDariUnix(u))} ${jam(u)}`;
const persen = (a, b) => angka(Math.round((a / b) * 100)) + "%";
const kol = (k, nilai, tampil, num) => ({ k, judul: t("keh.p.c." + k), nilai, tampil, num });
const KOLOM = {
  basi: () => [kol("data", (r) => r.kunci, (r) => esc(t("rw.d." + r.kunci))), kol("status", (r) => r.status, (r) => pilHtml(r.status === "basi" ? "bad" : "warn", t("kes.s." + r.status))),
    kol("umur", (r) => r.umur, (r) => esc(t("kes.umur", { n: angka(r.umur) })), true), kol("dibangun", (r) => r.dibangun, (r) => esc(tanggal(r.dibangun)))],
  galat: () => [kol("pesan", (r) => r.pesan, (r) => esc(r.pesan)), kol("tempat", (r) => r.berkas, (r) => esc(r.berkas ? r.berkas + ":" + r.baris : "-")), kol("halaman", (r) => r.halaman, (r) => esc(r.halaman)),
    kol("peramban", (r) => r.peramban, (r) => esc(r.peramban)), kol("kali", (r) => r.jumlah, (r) => esc(angka(r.jumlah)), true), kol("terakhir", (r) => r.terakhir, (r) => esc(waktu(r.terakhir)))],
  tugas: () => [kol("tugas", (r) => r.nama, (r) => esc(r.nama)), kol("status", (r) => r.ok, (r) => (r.ok ? pilHtml("ok", t("keh.p.berhasil")) : `${pilHtml("bad", t("keh.p.gagal"))} <small>${esc(r.catatan || "")}</small>`)),
    kol("terakhir", (r) => r.mulai, (r) => esc(waktu(r.mulai))), kol("lama", (r) => r.ms, (r) => esc(t("keh.p.ms", { n: angka(r.ms) })), true),
    kol("gagal", (r) => r.gagal, (r) => esc(t("keh.p.dari", { a: angka(r.gagal), b: angka(r.jalan) })), true)],
  cepat: () => [kol("halaman", (r) => r.halaman, (r) => esc(r.halaman)), kol("metrik", (r) => r.metrik, (r) => esc(r.metrik.toUpperCase())), kol("cuplikan", (r) => r.n, (r) => esc(angka(r.n)), true),
    kol("rata", (r) => r.jumlah / r.n, (r) => esc(r.metrik === "cls" ? angka(r.jumlah / r.n, { desimal: 2 }) : t("keh.p.ms", { n: angka(Math.round(r.jumlah / r.n)) })), true),
    kol("baik", (r) => r.baik / r.n, (r) => esc(persen(r.baik, r.n)), true), kol("buruk", (r) => r.buruk / r.n, (r) => esc(persen(r.buruk, r.n)), true)],
};

async function papan(el) {
  const [kes, srv] = await Promise.all([data("kesegaran").then((k) => segarkan(k)).catch(() => null), api("/api/admin/pantau").catch((e) => ({ galat_kode: e.kode || "umum" }))]);
  const isi = { basi: kes && kes.dataset.filter((d) => d.status !== "segar"), ...(srv.galat_kode ? {} : srv) };
  const tampil = PAPAN.filter(([k]) => isi[k]);
  nanti(() => {
    if (!el.isConnected) return;
    el.innerHTML = tampil.map(([k, ik]) => exHtml({ ikon: ik, topik: t("keh.p.ey"), tingkat: "h3", judulHtml: esc(t("keh.p." + k)), subHtml: esc(t(`keh.p.${k}.sub`)), isiHtml: `<div data-papan="${esc(k)}"></div>` })).join("")
      + (srv.galat_kode && srv.galat_kode !== "dilarang" ? keadaan(srv.galat_kode, true) : "");
    for (const [k] of tampil) pasangTabel(el.querySelector(`[data-papan="${k}"]`), { kolom: KOLOM[k](), baris: isi[k], per: 5, kosong: `keh.p.${k}.kosong` });
  });
}

function hitung([org, pj, rg, br, foto]) {
  const M = Object.fromEntries(MASALAH.map(([k]) => [k, []]));
  const lalu = new Date(); lalu.setMonth(lalu.getMonth() - BATAS);
  const batas = lalu.toISOString().slice(0, 10);
  const tambah = (k, ent, r, nama, href) => M[k].push({ ent, id: r.id, nama, href });
  const terbaru = (r) => [r.diperiksa, ...(r.sumber || []).map((s) => s.tanggal)].filter(Boolean).map((s) => String(s).slice(0, 10)).sort().pop();
  for (const o of org.baris) {
    const h = "/o/" + encodeURIComponent(o.id);
    if (!o.lokasi?.provinsi) tambah("org_prov", "organisasi", o, o.nama, h);
    if (!o.logo && !LOGO_ORG[o.id] && !LOGO_NAMA[o.nama]) tambah("org_logo", "organisasi", o, o.nama, h);
    const d = terbaru(o); if (d && d < batas) tambah("tua", "organisasi", o, o.nama, h);
  }
  for (const p of pj.baris) {
    const h = "/p/" + encodeURIComponent(p.id);
    if (!p.sumber?.length) tambah("pj_sumber", "proyek", p, p.nama, h);
    if (!p.kapasitas?.length) tambah("pj_kap", "proyek", p, p.nama, h);
    if (!(p.pihak?.pemilik || []).some((x) => x.nilai)) tambah("pj_dev", "proyek", p, p.nama, h);
    if (p.lokasi?.lat == null || p.lokasi?.lng == null) tambah("pj_koor", "proyek", p, p.nama, h);
    const d = terbaru(p); if (d && d < batas) tambah("tua", "proyek", p, p.nama, h);
  }
  for (const r of rg.baris) if (!/^https?:\/\//i.test(r.url_pdf || "")) tambah("rg_pdf", "regulasi", r, r.judul, "/regulasi?id=" + encodeURIComponent(r.id));
  for (const b of br.baris) if (!foto[b.id]) tambah("br_foto", "berita", b, b.judul, /^https?:\/\//i.test(b.url || "") ? b.url : "");
  return M;
}

export async function panelKesehatan(panel) {
  panel.innerHTML = `${kepalaTab("centang", "keh.ey", "keh.j", "keh.d")}<div class="jm-adm-rapat" id="hPapan">${hantuHtml(3)}</div><h3 class="jm-adm-sub">${ikon("tabel", 20)}${esc(t("keh.p.lengkap"))}</h3><div id="hBadan">${hantuHtml(5)}</div>`;
  papan(panel.querySelector("#hPapan"));
  const badan = panel.querySelector("#hBadan");
  let M;
  try {
    const d = await Promise.all([data("organisasi"), data("proyek"), data("regulasi"), data("berita"), data("berita_foto").catch(() => ({}))]);
    M = hitung(d);
    M.__tgl = d[0].dibangun_pada;
  } catch (e) { badan.innerHTML = keadaan("umum", true); return; }
  let pilih = (MASALAH.find(([k]) => M[k].length) || MASALAH[0])[0], halM = 1;
  nanti(gambar);
  panel.addEventListener("click", (e) => {
    const u = e.target.closest("[data-masalah]");
    if (u) { pilih = u.dataset.masalah; halM = 1; for (const x of panel.querySelectorAll("[data-masalah]")) x.setAttribute("aria-pressed", String(x === u)); nanti(isiTabel); return; }
    const hl = e.target.closest("#hTabel [data-hal]");
    if (hl) { halM = +hl.dataset.hal; sorotHalaman(hl, halM); setTimeout(isiTabel, 0); return; }
    if (e.target.closest("a, button")) return;
    const tr = e.target.closest("tr[data-href]");
    if (tr) location.assign(tr.dataset.href);
  });

  function gambar() {
    const jml = MASALAH.reduce((x, [k]) => x + M[k].length, 0);
    ubinKepala(panel, [{ ikon: "peringatan", nilai: jml, label: t("keh.k.total") }, { ikon: "tabel", nilai: MASALAH.filter(([k]) => M[k].length).length, label: t("keh.k.jenis") }, { ikon: "centang", nilai: MASALAH.filter(([k]) => !M[k].length).length, label: t("keh.k.bersih") }]);
    badan.innerHTML = `<p class="jm-bantu">${esc(t("keh.sumber", { tanggal: tanggal(String(M.__tgl || "").slice(0, 10)) }))}</p>
      <div class="jm-adm-ubin" role="group" aria-label="${esc(t("keh.ubin"))}">${MASALAH.map(([k, ik]) => `<button type="button" class="jm-adm-s jm-adm-u${M[k].length ? "" : " jm-adm-nol"}" data-masalah="${k}" aria-pressed="${k === pilih}"><span class="jm-kpi-ik">${ikon(ik, 18)}</span><strong>${esc(angka(M[k].length))}</strong><small>${esc(t("keh.m." + k))}</small></button>`).join("")}</div>
      <div id="hTabel" aria-live="polite"></div>`;
    isiTabel();
  }
  function isiTabel() {
    const el = panel.querySelector("#hTabel"); if (!el) return;
    const m = MASALAH.find(([k]) => k === pilih), rows = M[pilih];
    if (!rows.length) { el.innerHTML = kosongHtml("keh.bersih"); return; }
    const per = perLayar(15), hal = Math.min(halM, Math.ceil(rows.length / per)), tampil = rows.slice((hal - 1) * per, hal * per);
    el.innerHTML = exHtml({ ikon: "tabel", topik: t("keh.ey"), tingkat: "h3", judulHtml: esc(t("keh.m." + pilih)), subHtml: esc(t("keh.sub.tabel", { n: angka(rows.length) })), isiHtml: `<div class="jm-gulir"><table class="jm-tabel jm-adm-tabel-k"><thead><tr><th scope="col">${esc(t("keh.c.nama"))}</th><th scope="col">${esc(t("keh.c.jenis"))}</th><th scope="col" data-urut="tidak">${esc(t("admin.k.aksi"))}</th></tr></thead><tbody>${tampil.map((r) => `<tr${r.href ? ` data-href="${esc(r.href)}"` : ""}>
        <td data-l="${esc(t("keh.c.nama"))}">${r.href ? `<a href="${esc(r.href)}"${r.ent === "berita" ? ' target="_blank" rel="noopener noreferrer"' : ""}>${esc(r.nama)}</a>` : esc(r.nama)}</td>
        <td data-l="${esc(t("keh.c.jenis"))}">${esc(t("kor.e." + r.ent))}</td>
        <td data-l="${esc(t("admin.k.aksi"))}">${r.ent === "berita" ? `<span class="jm-adm-mati" title="${esc(t("keh.bersih"))}">${ikon("tautan", 16)}</span>` : tombolKoreksi({ entitas: r.ent, id: r.id, nama: r.nama, kolom: m[3] })}</td></tr>`).join("")}</tbody></table></div>
      ${paginasiHtml({ hal, total: rows.length, per })}` });
  }
}

/** Ringkasan untuk Beranda admin: jumlah masalah per jenis, dari berkas yang sama dengan tab ini. */
export async function ringkasKesehatan() {
  const d = await Promise.all([data("organisasi"), data("proyek"), data("regulasi"), data("berita"), data("berita_foto").catch(() => ({}))]);
  const M = hitung(d);
  return { tgl: d[0].dibangun_pada, jenis: MASALAH.map(([k]) => [k, M[k].length]) };
}
