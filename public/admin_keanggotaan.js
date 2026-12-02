/* /admin tab Keanggotaan (G45-305; ALUR gelombang 4 §3): satu respons agregat, tanpa nama atau kontak. Sel di bawah ambang datang null dari server
   (src/anon.js) dan tampil "<5"; layar tidak menghitung ulang dan tidak menebak. Wilayah terkunci ke provinsinya oleh server.
   Tanpa unduhan (Q-20): tombol Cetak memakai gaya cetak. INP: pilihan berubah seketika, isi digambar lewat nanti(). */
import { t, angka, tanggal, tanggalDariUnix, jam } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml } from "/inti/umum.js";
import { kepalaTab, ubinKepala, keadaan } from "/admin_umum.js";
import { pasangTabel } from "/admin_tabel.js";
import { buktiHtml } from "/inti/bukti.js";
import { namaProvinsi } from "/profil_tampil.js";
import { K_ANON_STAT } from "/inti/anon.js";

const RENTANG = [12, 24, 36, 60];
/* "2026-11" -> "Nov 2026" (zh "2026年11月"): tanggal() tanggal 1 tanpa angka harinya */
const bulanTeks = (ym) => tanggal(ym + "-01").replace(/^1 |1日$/g, "");
const bulanWib = (ms) => new Date(ms + 7 * 3600e3).toISOString().slice(0, 7);
const mundur = (ym, n) => { const [y, m] = ym.split("-").map(Number), k = y * 12 + (m - 1) - n; return `${Math.floor(k / 12)}-${String((k % 12) + 1).padStart(2, "0")}`; };

/* Cetak (tombol atau Ctrl+P) memuat SEMUA baris tiap tabel, bukan hanya halaman yang tampil; sesudah cetak kembali berhalaman.
   beforeprint harus sinkron, jadi gambar ulang langsung tanpa nanti(). Satu pasang pendengar untuk panel yang sedang terpasang. */
let cetakPanel = null;
if (typeof addEventListener === "function") for (const [ev, on] of [["beforeprint", true], ["afterprint", false]]) addEventListener(ev, () => cetakPanel?.(on));

export function panelKeanggotaan(panel, saya) {
  const S = { n: 12, prov: "", d: null, nama: new Map(), k: K_ANON_STAT, cetak: false };
  const per = (n, baris) => (S.cetak ? Math.max(1, baris.length) : n);
  cetakPanel = (on) => { if (!panel.isConnected || !S.d || S.cetak === on) return; S.cetak = on; gambar(); };
  const wilayah = saya?.peran === "wilayah";
  panel.innerHTML = `${kepalaTab("analisis", "kgt.ey", "kgt.j", "kgt.d")}
    <div class="jm-bar kgt-bar"><div class="jm-medan"><label for="kgtRentang">${esc(t("kgt.f.rentang"))}</label><select class="jm-pilih" id="kgtRentang" data-ikon="tahun">${RENTANG.map((n) => `<option value="${esc(n)}"${n === S.n ? " selected" : ""}>${esc(t("kgt.f.bulan", { n: angka(n) }))}</option>`).join("")}</select></div>
      <div class="jm-medan"><label for="kgtProv">${esc(t("kgt.f.prov"))}</label><select class="jm-pilih" id="kgtProv" data-ikon="wilayah"${wilayah ? " disabled aria-describedby=\"kgtKunci\"" : ""}><option value="">${esc(t("kgt.f.semua"))}</option></select></div>
      <button type="button" class="jm-tbl kgt-cetak" id="kgtCetak">${ikon("pdf", 16)}<span>${esc(t("kgt.cetak"))}</span></button></div>
    ${wilayah ? `<p class="kgt-catat" id="kgtKunci">${ikon("kunci", 16)}<span>${esc(t("kgt.terkunci"))}</span></p>` : ""}
    <div id="kgtIsi" aria-live="polite"></div>`;
  const $ = (i) => panel.querySelector("#" + i);
  const namaProv = (k) => S.nama.get(String(k)) || String(k);
  /* angka tertekan: tulisan, bukan warna saja */
  const selHtml = (n, desimal = 0) => (n === null || n === undefined ? `<span class="kgt-tekan">${esc(t("kgt.tekan", { k: angka(S.k) }))}</span>` : esc(angka(n, { desimal })));
  const persenHtml = (x) => (x === null || x === undefined ? `<span class="kgt-tekan">${esc(t("kgt.tak_dihitung"))}</span>` : esc(angka(x, { desimal: 1 })) + "%");
  const kartuHtml = (ik, judul, nilaiFn, ketFn) => `<section class="jm-adm-kartu kgt-kartu"><header class="jm-adm-kh">${ikon(ik, 20)}<h3>${esc(t(judul))}</h3></header><div class="jm-adm-isi"><p class="kgt-angka">${nilaiFn()}</p><p class="jm-bantu">${ketFn()}</p></div></section>`;
  const seksiHtml = (ik, judul, sub, id, est = false) => `<section class="jm-adm-kartu kgt-seksi"><header class="jm-adm-kh">${ikon(ik, 20)}<h3>${esc(t(judul))}</h3>${est ? buktiHtml("est") : ""}</header><div class="jm-adm-isi"><p class="jm-bantu kgt-sub">${esc(t(sub))}</p><div id="${esc(id)}"></div></div></section>`;

  async function muat() {
    $("kgtIsi").innerHTML = hantuHtml(6);
    const sampai = bulanWib(Date.now()), dari = mundur(sampai, S.n - 1);
    try {
      if (!S.nama.size) { const p = await namaProvinsi().catch(() => []); S.nama = new Map(p.map(([k, n]) => [String(k), n])); if (!wilayah) $("kgtProv").insertAdjacentHTML("beforeend", p.map(([k, n]) => `<option value="${esc(k)}">${esc(n)}</option>`).join("")); }
      const q = new URLSearchParams({ dari, sampai });
      if (S.prov && !wilayah) q.set("prov", S.prov);
      S.d = await api("/api/admin/keanggotaan/statistik?" + q);
    } catch (e) { $("kgtIsi").innerHTML = keadaan(e.kode || "umum"); return; }
    nanti(gambar);
  }
  function gambar() {
    const d = S.d, el = $("kgtIsi"); if (!el) return;
    S.k = d.k || K_ANON_STAT;
    if (wilayah && d.prov) { const o = $("kgtProv"); o.innerHTML = `<option value="${esc(d.prov)}" selected>${esc(namaProv(d.prov))}</option>`; }
    if (d.kosong || !d.kartu) { ubinKepala(panel, []); el.innerHTML = `<div class="jm-kosong" role="status">${ikon("wilayah", 32)}<p>${esc(t("kgt.kosong_wilayah"))}</p></div>`; return; }
    const c = d.kartu, kv = c.konversi_30h;
    ubinKepala(panel, [{ ikon: "kartu", nilai: c.aktif ?? t("kgt.tekan", { k: angka(S.k) }), label: t("kgt.u.aktif") }, { ikon: "tambah", nilai: d.totals?.baru ?? t("kgt.tekan", { k: angka(S.k) }), label: t("kgt.u.baru") }, { ikon: "jam", nilai: c.jatuh_tempo["30"] ?? t("kgt.tekan", { k: angka(S.k) }), label: t("kgt.u.jt30") }]);
    const asalHtml = () => `<p class="kgt-asal">${ikon("info", 16)}<span>${esc(t("kgt.asal", { tgl: tanggal(tanggalDariUnix(d.dibuat)), jam: jam(d.dibuat), dari: d.rentang.dari, sampai: d.rentang.sampai, k: angka(S.k) }))}</span></p>`;
    el.innerHTML = `${asalHtml()}<div class="kgt-kisi">
        ${kartuHtml("kartu", "kgt.c.aktif", () => selHtml(c.aktif), () => esc(t("kgt.c.aktif_d")))}
        ${kartuHtml("jam", "kgt.c.kedaluwarsa", () => selHtml(c.kedaluwarsa), () => esc(t("kgt.c.kedaluwarsa_d")))}
        ${kartuHtml("centang", "kgt.c.konversi", () => (kv ? persenHtml(kv.persen) : `<span class="kgt-tekan">${esc(t("kgt.tak_dihitung"))}</span>`), () => (kv ? esc(t("kgt.c.konversi_d", { dari: angka(kv.dari) })) + (kv.lunas === null ? "" : " " + esc(t("kgt.c.konversi_lunas", { lunas: angka(kv.lunas) }))) : esc(t("kgt.c.konversi_kosong", { k: angka(S.k) }))))}
        ${kartuHtml("jam", "kgt.c.lama", () => (c.lama_keputusan_hari === null ? `<span class="kgt-tekan">${esc(t("kgt.tak_dihitung"))}</span>` : `${esc(angka(c.lama_keputusan_hari, { desimal: 1 }))}<small>${esc(t("kgt.hari"))}</small>`), () => esc(t("kgt.c.lama_d")))}</div>
      <section class="jm-adm-kartu kgt-seksi"><header class="jm-adm-kh">${ikon("lonceng", 20)}<h3>${esc(t("kgt.jt.j"))}</h3></header><div class="jm-adm-isi"><p class="jm-bantu kgt-sub">${esc(t("kgt.jt.d"))}</p>
        <dl class="kgt-jt">${["30", "60", "90"].map((h) => `<div><dt>${esc(t("kgt.jt.h", { n: h }))}</dt><dd>${selHtml(c.jatuh_tempo[h])}<small>${esc(t("kgt.jt.satuan"))}</small></dd></div>`).join("")}</dl></div></section>
      ${seksiHtml("linimasa", "kgt.bl.j", "kgt.bl.d", "kgtBulan", true)}
      ${seksiHtml("wisuda", "kgt.kh.j", "kgt.kh.d", "kgtKohort")}
      ${seksiHtml("wilayah", "kgt.pv.j", "kgt.pv.d", "kgtProvT")}`;
    const maksProv = Math.max(1, ...d.provinsi.map((r) => r.n || 0));
    pasangTabel($("kgtBulan"), { baris: d.bulanan.toReversed(), per: per(12, d.bulanan), kosong: "kgt.kosong", satuan: "kgt.u.bulan", kolom: [
      { k: "bulan", judul: t("kgt.k.bulan"), tampil: (r) => `<span class="jm-nowrap">${esc(bulanTeks(r.bulan))}</span>` },
      { k: "baru", judul: t("kgt.k.baru"), num: true, tampil: (r) => selHtml(r.baru) },
      { k: "tidak_diperpanjang", judul: t("kgt.k.lepas"), num: true, tampil: (r) => selHtml(r.tidak_diperpanjang) },
      { k: "aktif_awal", judul: t("kgt.k.aktif_awal"), num: true, tampil: (r) => selHtml(r.aktif_awal) },
      { k: "tingkat_lepas", judul: t("kgt.k.tingkat"), num: true, tampil: (r) => persenHtml(r.tingkat_lepas === null ? null : r.tingkat_lepas * 100) }] });
    $("kgtBulan").insertAdjacentHTML("beforeend", `<p class="jm-bantu kgt-total">${esc(t("kgt.bl.total"))} ${selHtml(d.totals?.baru)} ${esc(t("kgt.bl.total_baru"))}, ${selHtml(d.totals?.tidak_diperpanjang)} ${esc(t("kgt.bl.total_lepas"))}.</p>`);
    pasangTabel($("kgtKohort"), { baris: d.kohort.toReversed(), per: per(10, d.kohort), kosong: "kgt.kosong", satuan: "kgt.u.kohort", kolom: [
      { k: "tahun", judul: t("kgt.k.tahun"), num: true, tampil: (r) => esc(String(r.tahun)) },
      { k: "n", judul: t("kgt.k.masuk"), num: true, tampil: (r) => selHtml(r.n) },
      { k: "aktif", judul: t("kgt.k.masih"), num: true, tampil: (r) => selHtml(r.aktif) },
      { k: "bertahan", judul: t("kgt.k.bertahan"), num: true, nilai: (r) => (r.n && r.aktif !== null ? r.aktif / r.n : null), tampil: (r) => persenHtml(r.n && r.aktif !== null ? (r.aktif / r.n) * 100 : null) }] });
    pasangTabel($("kgtProvT"), { baris: d.provinsi, per: per(10, d.provinsi), kosong: "kgt.kosong", satuan: "kgt.u.prov", kolom: [
      { k: "prov", judul: t("kgt.k.prov"), nilai: (r) => namaProv(r.prov), tampil: (r) => `<a href="/wilayah/${encodeURIComponent(r.prov)}">${esc(namaProv(r.prov))}</a>` },
      { k: "n", judul: t("kgt.k.anggota"), num: true, tampil: (r) => selHtml(r.n) },
      { k: "porsi", judul: t("kgt.k.porsi"), urut: false, tampil: (r) => (r.n === null ? "" : `<svg class="kgt-porsi" viewBox="0 0 100 8" preserveAspectRatio="none" role="img" aria-label="${esc(t("kgt.porsi", { nama: namaProv(r.prov), n: angka(r.n) }))}"><title>${esc(namaProv(r.prov))}: ${esc(angka(r.n))}</title><rect x="0" y="0" width="${esc(((r.n / maksProv) * 100).toFixed(2))}" height="8" rx="2"/></svg>`) }] });
  }
  panel.addEventListener("change", (e) => {
    if (e.target.id === "kgtRentang") { S.n = +e.target.value; muat(); } else if (e.target.id === "kgtProv") { S.prov = e.target.value; muat(); }
  });
  panel.addEventListener("click", (e) => {
    if (e.target.closest("#kgtCetak")) print();
    else if (e.target.closest("[data-aksi=ulang]")) muat();
  });
  muat();
}
