/* /data: bagian "Kesegaran data" (kesegaran_publik.json) dan "Riwayat perubahan" (riwayat_publik.json).
   Status selalu bertulisan + berikon (bukan hanya warna). Riwayat: 500 baris terbaru, paginasi bernomor, tiap baris menaut ke profil
   entitasnya bila jenisnya punya halaman profil. Nilai lama/baru hanya ditampilkan bila barisnya memang membawanya (jenis "ubah"). */
import { segarkan } from "/inti/kesegaran.js";
import { esc, ikon, debounce } from "/inti/umum.js";
import { t, ada, tanggal, angka } from "/i18n.js";
import { cariHtml, pilihHtml, hapusHtml, hitungHtml } from "/inti/komponen.js";
import { seksi, catatan, tabel, L } from "/info_kerangka.js";
import { hrefEntitas, IKON_DS } from "/inti/riwayat.js";

const $ = (id) => document.getElementById(id);
const STATUS = { segar: ["ok", "centang"], lambat: ["warn", "jam"], gagal: ["bad", "peringatan"] };
const stripHtml = (kunci) => `<span class="jm-bantu" title="${esc(t(kunci))}">-</span>`;
const statusHtml = (s) => { const [warna, ik] = STATUS[s] || STATUS.lambat; return `<span class="jm-pil jm-pil-${esc(warna)} kdt-st">${ikon(ik, 14)}${esc(t("kdt.seg.s." + (STATUS[s] ? s : "lambat")))}</span>`; };
const MAKS_SUMBER = 4; // sisanya diringkas "+n lainnya" (daftar lengkap di title dan di CSV)
const sumberSelHtml = (r) => (r.sumber?.length ? `<ul class="kdt-sum">${r.sumber.slice(0, MAKS_SUMBER).map((s) => `<li>${esc(s)}</li>`).join("")}${r.sumber.length > MAKS_SUMBER ? `<li class="kdt-sum-l" title="${esc(r.sumber.slice(MAKS_SUMBER).join(", "))}">${esc(t("kdt.seg.sumber_lain", { n: angka(r.sumber.length - MAKS_SUMBER) }))}</li>` : ""}</ul>` : stripHtml("kdt.seg.tanpa_sumber"));

export function kesegaranBagian(el, potret) {
  const K = segarkan(potret);
  const n = K.baris.length, r = K.ringkas || {};
  el.innerHTML = seksi({ id: "kesegaran", ik: "jam", topik: t("kdt.seg.t"), judul: t("kdt.seg.j", { n: angka(r.segar ?? 0), total: angka(n) }), turunan: false, csv: true,
    sub: t("kdt.seg.s", { lambat: angka(r.lambat ?? 0), gagal: angka(r.gagal ?? 0), tgl: tanggal(K.dibangun_pada) }),
    isi: `<div id="kdtSeg"></div>${catatan(t("kdt.seg.c"))}` });
  if (!n) { $("kdtSeg").innerHTML = `<p class="jm-bantu">${esc(t("kdt.seg.kosong"))}</p>`; return; }
  tabel($("kdtSeg"), { baris: K.baris, per: 15, label: t("kdt.seg.t"), kolom: [
    { k: "nama", label: t("kdt.seg.k.nama"), v: (b) => L(b.nama), f: (b) => `<b class="kdt-nm">${esc(L(b.nama))}</b>` },
    { k: "status", label: t("kdt.seg.k.status"), tengah: true, v: (b) => t("kdt.seg.s." + (STATUS[b.status] ? b.status : "lambat")), f: (b) => statusHtml(b.status) },
    { k: "panen", label: t("kdt.seg.k.panen"), tengah: true, v: (b) => b.tanggal_panen_terakhir, f: (b) => (b.tanggal_panen_terakhir ? esc(tanggal(b.tanggal_panen_terakhir)) : stripHtml("kdt.seg.tanpa_tanggal")) },
    { k: "umur", label: t("kdt.seg.k.umur"), num: true, v: (b) => b.umur_hari, f: (b) => (b.umur_hari == null ? stripHtml("kdt.seg.tanpa_tanggal") : esc(t("kdt.seg.hari", { n: angka(b.umur_hari) }))) },
    { k: "jadwal", label: t("kdt.seg.k.jadwal"), num: true, v: (b) => b.jadwal?.target_hari, f: (b) => (b.jadwal?.target_hari == null ? stripHtml("kdt.seg.tanpa_jadwal") : `<span title="${esc(L(b.jadwal))}">${esc(t("kdt.seg.tiap", { n: angka(b.jadwal.target_hari) }))}</span>`) },
    { k: "sumber", label: t("kdt.seg.k.sumber"), v: (b) => (b.sumber || []).join(", "), f: sumberSelHtml },
  ] });
}

/* ---------- riwayat perubahan ---------- */
const JENIS = { tambah: 1, hapus: 1, ubah: 1 };
const jenisHtml = (j) => `<span class="jm-rw-j jm-rw-${esc(JENIS[j] ? j : "ubah")}">${esc(t("rw.j." + (JENIS[j] ? j : "ubah")))}</span>`;
const dsTeks = (d) => (ada("rw.d." + d) ? t("rw.d." + d) : String(d ?? "-"));
const dsHtml = (d) => `<span class="kdt-tp">${ikon(IKON_DS[d] || "tabel", 14)}${esc(dsTeks(d))}</span>`;
function entitasHtml(b) {
  const href = b.jenis === "hapus" ? "" : hrefEntitas(b.dataset, b.id), nama = b.nama || b.id || "";
  if (!nama) return stripHtml("kdt.rw.tanpa_nama");
  return `<div class="kdt-rw-e">${href ? `<a href="${esc(href)}">${esc(nama)}</a>` : `<span>${esc(nama)}</span>`}${ubahHtml(b)}</div>`;
}
/* nilai lama dan baru hanya untuk baris "ubah" yang membawa kolomnya */
function ubahHtml(b) {
  return b.jenis === "ubah" && b.kolom ? `<p class="kdt-rw-ubah"><span>${esc(ada("rw.m." + b.kolom) ? t("rw.m." + b.kolom) : b.kolom)}</span><del>${esc(b.lama ?? t("rw.v.kosong"))}</del>${ikon("panah-kanan", 14)}<ins>${esc(b.baru ?? t("rw.v.kosong"))}</ins></p>` : "";
}
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
const sumberTautHtml = (b) => (/^https?:\/\//.test(b.sumber || "") && host(b.sumber) ? `<a class="kdt-rw-s" href="${esc(b.sumber)}" target="_blank" rel="noopener noreferrer">${esc(host(b.sumber))}</a>` : stripHtml("kdt.rw.tanpa_sumber"));

export function riwayatBagian(el, K) {
  const st = { q: "", ds: "", j: "" };
  const hitung = (k) => K.baris.reduce((m, b) => m.set(b[k], (m.get(b[k]) || 0) + 1), new Map());
  const ds = [...hitung("dataset")].sort((a, z) => z[1] - a[1]), jn = [...hitung("jenis")];
  el.innerHTML = seksi({ id: "riwayat", ik: "linimasa", topik: t("kdt.rw.t"), judul: t("kdt.rw.j", { n: angka(K.baris.length) }), turunan: false, csv: true,
    sub: t("kdt.rw.s", { total: angka(K.jumlah_total_30_hari ?? K.baris.length), awal: tanggal(K.awal), tgl: tanggal(K.dibangun_pada) }),
    isi: `<div class="jm-saring kdt-sar">${cariHtml({ id: "kdtRwQ", label: t("kdt.rw.cari"), placeholder: t("kdt.rw.cari.ph") })}${pilihHtml({ id: "kdtRwDs", ikon: "tabel", label: t("kdt.rw.k.dataset"), opsi: [["", t("kdt.rw.k.dataset")], ...ds.map(([d, n]) => [d, dsTeks(d), "", n])] })}${pilihHtml({ id: "kdtRwJ", ikon: "linimasa", label: t("kdt.rw.k.jenis"), opsi: [["", t("kdt.rw.k.jenis")], ...jn.map(([j, n]) => [j, t("rw.j." + (JENIS[j] ? j : "ubah")), "", n])] })}${hitungHtml({ id: "kdtRwN", teks: "" })}${hapusHtml({ id: "kdtRwHapus", label: t("kdt.hapus") })}</div><div id="kdtRw"></div>${catatan(t("kdt.rw.c"))}` });
  const ex = $("riwayat");
  let csvFn = null;
  const isi = () => {
    const q = st.q.trim().toLowerCase();
    const a = K.baris.filter((b) => (!st.ds || b.dataset === st.ds) && (!st.j || b.jenis === st.j) && (!q || String(b.nama || "").toLowerCase().includes(q) || String(b.id || "").toLowerCase().includes(q)));
    $("kdtRwN").textContent = t("kdt.rw.hitung", { n: angka(a.length), total: angka(K.baris.length) });
    $("kdtRwHapus").hidden = !st.q && !st.ds && !st.j;
    const wadah = document.createElement("div"); // wadah baru tiap saring: tanpa pendengar ganda
    $("kdtRw").replaceChildren(wadah);
    if (csvFn) ex.removeEventListener("jm:csv", csvFn);
    csvFn = (e) => { e.detail.baris = [[t("kdt.rw.k.tanggal"), t("kdt.rw.k.jenis"), t("kdt.rw.k.dataset"), t("kdt.rw.k.entitas"), "id", t("kdt.rw.k.kolom"), t("kdt.rw.k.lama"), t("kdt.rw.k.baru"), t("kdt.rw.k.sumber")], ...a.map((b) => [b.tanggal ?? "", b.jenis ?? "", b.dataset ?? "", b.nama ?? "", b.id ?? "", b.kolom ?? "", b.lama ?? "", b.baru ?? "", b.sumber ?? ""])]; };
    if (!a.length) { wadah.innerHTML = `<p class="jm-bantu">${esc(t(K.baris.length ? "kdt.rw.kosong_saring" : "kdt.rw.kosong"))}</p>`; ex.addEventListener("jm:csv", csvFn); return; }
    tabel(wadah, { baris: a, per: 20, label: t("kdt.rw.t"), satuan: "kdt.rw.u", kolom: [
      { k: "tanggal", label: t("kdt.rw.k.tanggal"), tengah: true, v: (b) => b.tanggal, f: (b) => (b.tanggal ? esc(tanggal(b.tanggal)) : stripHtml("kdt.seg.tanpa_tanggal")) },
      { k: "jenis", label: t("kdt.rw.k.jenis"), tengah: true, v: (b) => b.jenis, f: (b) => jenisHtml(b.jenis) },
      { k: "dataset", label: t("kdt.rw.k.dataset"), tengah: true, v: (b) => dsTeks(b.dataset), f: (b) => dsHtml(b.dataset) },
      { k: "nama", label: t("kdt.rw.k.entitas"), v: (b) => b.nama || b.id, f: entitasHtml },
      { k: "sumber", label: t("kdt.rw.k.sumber"), v: (b) => host(b.sumber), f: sumberTautHtml },
    ] });
    ex.addEventListener("jm:csv", csvFn); // dipasang sesudah tabel agar menimpa CSV kolom tampilan
  };
  isi();
  const ulang = debounce(isi, 150);
  ex.addEventListener("input", (e) => { if (e.target.id === "kdtRwQ") { st.q = e.target.value; ulang(); } });
  ex.addEventListener("change", (e) => { if (e.target.id === "kdtRwDs") { st.ds = e.target.value; ulang(); } else if (e.target.id === "kdtRwJ") { st.j = e.target.value; ulang(); } });
  ex.addEventListener("click", (e) => { if (!e.target.closest("#kdtRwHapus")) return; st.q = st.ds = st.j = ""; $("kdtRwQ").value = ""; $("kdtRwDs").value = ""; $("kdtRwJ").value = ""; isi(); });
}
