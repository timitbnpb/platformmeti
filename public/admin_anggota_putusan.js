/* /admin tab Keputusan anggota (0087, SURAT-ANGGOTA-UNIT.md §7): keputusan nonaktif atau berhenti beserta keberatannya, dan pemeriksaan
   basis anggota (ganda, kosong, meragukan) dengan perbaikan langsung. Keputusan tidak dihapus; server menegakkan tenggat keberatan
   dan menolak admin memutus perkaranya sendiri. Data pribadi hanya ada di memori tab ini selama terbuka.
   INP: tabel bersama (admin_tabel.js) mengurus cari, saring, urut, dan halaman; isi menyusul lewat nanti(). */
import { t, ada, tanggal, tanggalDariUnix } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml, pesanHtml } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { kepalaTab, ubinKepala, keadaan } from "/admin_umum.js";
import { pasangTabel } from "/admin_tabel.js";
import { jendelaBorang } from "/inti/borang.js";
import { PIL_PUTUSAN, hariIni } from "/keanggotaan_putusan.js";

const JENIS = ["individu", "utama", "perusahaan", "organisasi", "koperasi", "baru-registrasi"], STATUS = ["aktif", "pasif", "nonaktif", "tidak-ditemukan", "wafat"];
const PIL_T = { ganda: "jm-pil-bad", kosong: "jm-pil-warn", meragukan: "" };
const label = (awalan, v) => (ada(awalan + v) ? t(awalan + v) : v || "");
const pilHtml = (kelas, teks) => `<span class="jm-pil ${esc(kelas)}">${esc(teks)}</span>`;
const tblHtml = (data, id, ik, kunci) => `<button type="button" class="jm-tbl jm-tbl-kecil" data-${esc(data)}="${esc(id)}">${ikon(ik, 16)}<span>${esc(t(kunci))}</span></button>`;
const selHtml = (utama, kecil) => `<span class="kg-sel"><b>${esc(utama)}</b>${kecil ? `<small>${esc(kecil)}</small>` : ""}</span>`;
const waktu = (w) => tanggal(tanggalDariUnix(Number(w)));
const rinciHtml = (pasangan) => `<dl class="kg-dl">${pasangan.filter(([, v]) => v).map(([k, v]) => `<div><dt>${esc(t(k))}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>`;
const terbuka = (r) => ["diberitahukan", "keberatan"].includes(r.status);
const tambahHari = (n) => new Date(Date.parse(hariIni()) + n * 86400e3).toISOString().slice(0, 10);
const pilihanHtml = (id, baris) => `<datalist id="${esc(id)}">${baris.map((b) => `<option value="${esc(b.nama)}${b.no_anggota ? ` (${esc(b.no_anggota)})` : ""}"></option>`).join("")}</datalist>`;
const namaPilih = (b) => b.nama + (b.no_anggota ? ` (${b.no_anggota})` : "");

export function panelPutusan(panel) {
  let putusan = [], basis = [], temuan = [], P = null;
  panel.innerHTML = `${kepalaTab("palu", "apt.ey", "apt.j", "apt.d")}<div class="kg-papan"><div data-st aria-live="polite"></div>
    <div class="bo-saring"><button type="button" class="jm-tbl jm-tbl-utama" data-baru>${ikon("tambah", 16)}<span>${esc(t("apt.baru"))}</span></button></div><div data-putusan>${hantuHtml(4)}</div>
    ${exHtml({ id: "aptPeriksa", ikon: "perisai", topik: t("apt.ey"), judulHtml: esc(t("apt.periksa_j")), subHtml: esc(t("apt.periksa_d")), isiHtml: `<div data-periksa>${hantuHtml(4)}</div>` })}</div>`;
  const elP = panel.querySelector("[data-putusan]"), elT = panel.querySelector("[data-periksa]"), st = panel.querySelector("[data-st]");
  const kabari = (teks) => { st.innerHTML = pesanHtml("ok", teks); st.scrollIntoView({ block: "nearest" }); };
  const K = (awalan, k, tampil, lain = {}) => ({ k, judul: t(awalan + k), tampil, ...lain });
  const anggota = (id) => basis.find((b) => b.id === id);

  function gambarPutusan() {
    ubinKepala(panel, [{ ikon: "jam", nilai: putusan.filter((r) => r.status === "diberitahukan").length, label: t("kpt.s.diberitahukan") }, { ikon: "kutip", nilai: putusan.filter((r) => r.status === "keberatan").length, label: t("kpt.s.keberatan") },
      { ikon: "palu", nilai: putusan.filter((r) => r.status === "ditetapkan").length, label: t("kpt.s.ditetapkan") }, { ikon: "perisai", nilai: temuan.length, label: t("apt.u.temuan") }]);
    pasangTabel(elP, {
      baris: putusan, per: 10, cari: true, kosong: "apt.kosong", galatHtml: keadaan,
      kolom: [
        K("apt.k.", "nama", (r) => selHtml(r.nama || t("apt.tanpa_nama"), waktu(r.dibuat)), { teks: (r) => r.nama || "", nilai: (r) => r.nama || "" }),
        K("apt.k.", "jenis", (r) => selHtml(t("kpt.j." + r.jenis), t("apt.asal." + r.asal)), { saring: true, label: (v) => t("kpt.j." + v), nilai: (r) => r.jenis }),
        K("apt.k.", "batas", (r) => (r.batas_keberatan ? esc(tanggal(r.batas_keberatan)) : "-"), { cari: false, nilai: (r) => r.batas_keberatan || "" }),
        K("apt.k.", "status", (r) => pilHtml(PIL_PUTUSAN[r.status] ?? "", t("kpt.s." + r.status)), { saring: true, label: (v) => t("kpt.s." + v) }),
        K("apt.k.", "aksi", (r) => tblHtml("putus", Number(r.id), terbuka(r) ? "palu" : "info", terbuka(r) ? "apt.putuskan" : "apt.lihat"), { urut: false, cari: false, csv: false }),
      ],
    });
  }
  function gambarPeriksa() {
    if (!P) return;
    const nama = (id) => anggota(id)?.nama || id;
    temuan = [
      ...P.ganda.flatMap((g) => g.id.map((id) => ({ kunci: `g-${g.dasar}-${id}`, id, tipe: "ganda", ket: t("apt.t.ganda", { dasar: t("apt.dasar." + g.dasar), nama: g.id.filter((x) => x !== id).map(nama).join(", ") }), kawan: g.id.filter((x) => x !== id) }))),
      ...P.kosong.map((k) => ({ kunci: "k-" + k.id, id: k.id, tipe: "kosong", ket: t("apt.t.kosong", { medan: k.medan.map((m) => t("apt.f." + m)).join(", ") }), kawan: [] })),
      ...P.meragukan.map((m) => ({ kunci: "m-" + m.id, id: m.id, tipe: "meragukan", ket: label("apt.ragu.", m.alasan), kawan: [] })),
    ];
    const ringkasHtml = `<dl class="bo-angka">${[["apt.u.diperiksa", P.jumlah], ["apt.tipe.ganda", P.ganda.length], ["apt.tipe.kosong", P.kosong.length], ["apt.tipe.meragukan", P.meragukan.length]].map(([k, n]) => `<div><dt>${esc(t(k))}</dt><dd>${Number(n)}</dd></div>`).join("")}</dl>`;
    elT.innerHTML = ringkasHtml + "<div data-tabel></div>";
    pasangTabel(elT.querySelector("[data-tabel]"), {
      baris: temuan, per: 15, cari: true, kosong: "apt.bersih", idBaris: (r) => r.kunci,
      kolom: [
        K("apt.pk.", "tipe", (r) => pilHtml(PIL_T[r.tipe], t("apt.tipe." + r.tipe)), { saring: true, label: (v) => t("apt.tipe." + v) }),
        K("apt.pk.", "nama", (r) => selHtml(nama(r.id), anggota(r.id)?.no_anggota || ""), { teks: (r) => `${nama(r.id)} ${anggota(r.id)?.no_anggota || ""}`, nilai: (r) => nama(r.id) }),
        K("apt.pk.", "ket", (r) => esc(r.ket), { teks: (r) => r.ket, nilai: (r) => r.ket }),
        K("apt.pk.", "aksi", (r) => tblHtml("perbaiki", r.kunci, "ubah", "apt.perbaiki"), { urut: false, cari: false, csv: false }),
      ],
    });
  }
  async function muat() {
    let gagal = false;
    try { putusan = (await api("/api/admin/anggota-putusan")).baris; } catch (e) { elP.innerHTML = keadaan(e.kode || "umum"); putusan = []; gagal = true; }
    try { [basis, P] = await Promise.all([api("/api/admin/anggota-basis").then((d) => d.baris), api("/api/admin/anggota-basis/periksa")]); } catch (e) { elT.innerHTML = keadaan(e.kode || "umum"); P = null; }
    nanti(() => { gambarPeriksa(); if (!gagal) gambarPutusan(); });
  }

  function bukaBaru() {
    const hidup = basis.filter((b) => b.tanda !== "hapus" && !["nonaktif", "wafat"].includes(b.status));
    jendelaBorang({
      judul: t("apt.baru"), tombol: t("apt.beritahukan"),
      isiHtml: () => `<p class="jm-bantu">${esc(t("apt.baru_d"))}</p><div class="jm-form-grid"><div class="jm-medan jm-penuh"><label for="aptAnggota">${esc(t("apt.f.anggota"))}</label><input class="jm-isian" id="aptAnggota" name="anggota" list="aptPilih" required autocomplete="off" aria-describedby="aptAnggotaB"><p class="jm-bantu" id="aptAnggotaB">${esc(t("apt.f.anggota_b"))}</p></div></div>${pilihanHtml("aptPilih", hidup)}`,
      medan: [{ nama: "jenis", label: "apt.k.jenis", jenis: "pilih", wajib: true, opsi: ["nonaktif", "berhenti"].map((k) => [k, t("kpt.j." + k)]) },
        { nama: "batas_keberatan", label: "apt.f.batas", jenis: "tanggal", wajib: true, nilai: tambahHari(14), bantu: "apt.f.batas_b" },
        { nama: "alasan", label: "apt.f.alasan", jenis: "panjang", wajib: true, min: 10, maks: 1000, bantu: "apt.f.alasan_b" }],
      kirim: async (v, f) => {
        const teks = f.elements.anggota.value.trim(), cocok = hidup.filter((b) => namaPilih(b) === teks || b.nama === teks);
        if (cocok.length !== 1) throw { teks: t(cocok.length ? "apt.g.anggota_ganda" : "apt.g.anggota") };
        if (v.batas_keberatan < tambahHari(7)) throw { teks: t("apt.g.batas") };
        try { await api("/api/admin/anggota-putusan", { metode: "POST", badan: { ...v, anggota_id: cocok[0].id } }); } catch (x) { throw x.kode === "konflik" ? { teks: t("apt.g.sudah") } : x; }
        kabari(t("apt.diberitahukan", { nama: cocok[0].nama })); await muat();
      },
    });
  }
  function bukaPutus(r) {
    const buka = terbuka(r);
    const d = jendelaBorang({
      judul: t(buka ? "apt.putus_j" : "apt.lihat_j"), tombol: t("jm.simpan"),
      isiHtml: () => rinciHtml([["apt.k.nama", r.nama], ["apt.k.jenis", `${t("kpt.j." + r.jenis)}, ${t("apt.asal." + r.asal)}`], ["apt.f.alasan", r.alasan], ["apt.k.batas", r.batas_keberatan && tanggal(r.batas_keberatan, { gaya: "panjang" })],
        ["apt.keberatan", r.keberatan], ["apt.k.status", t("kpt.s." + r.status)], ["apt.f.putusan", r.putusan]]) + (buka ? `<p class="jm-bantu">${esc(t("apt.putus_d"))}</p>` : ""),
      medan: buka ? [{ nama: "status", label: "apt.f.putus", jenis: "pilih", wajib: true, opsi: ["ditetapkan", "dibatalkan"].map((s) => [s, t("apt.p." + s)]) }, { nama: "putusan", label: "apt.f.putusan", jenis: "panjang", wajib: true, min: 5, maks: 1000, bantu: "apt.f.putusan_b" }] : [],
      kirim: async (v) => {
        if (!buka) return;
        try { await api("/api/admin/anggota-putusan/" + Number(r.id), { metode: "PATCH", badan: v }); } catch (x) { throw x.kode === "konflik" ? { teks: t("apt.g.konflik") } : x; }
        kabari(t("apt.tersimpan")); await muat();
      },
    });
    if (!buka) d.querySelector("[type=submit]").hidden = true;
  }
  function bukaPerbaiki(x) {
    const b = anggota(x.id);
    if (!b) return;
    const M = [{ nama: "nama", label: "apt.f.nama", jenis: "teks", wajib: true, maks: 200, penuh: true, nilai: b.nama }, { nama: "no_anggota", label: "apt.f.no_anggota", jenis: "teks", maks: 40, nilai: b.no_anggota },
      { nama: "jenis", label: "apt.f.jenis", jenis: "pilih", opsi: [["", t("apt.belum_diisi")], ...JENIS.map((k) => [k, label("adm.anggota.jenis.", k)])], nilai: b.jenis },
      { nama: "status", label: "apt.f.status_a", jenis: "pilih", opsi: [["", t("apt.belum_diisi")], ...STATUS.map((k) => [k, label("adm.anggota.status.", k)])], nilai: b.status },
      { nama: "instansi", label: "apt.f.instansi", jenis: "teks", maks: 200, nilai: b.instansi }, { nama: "surel", label: "apt.f.surel", jenis: "teks", maks: 120, nilai: b.surel }, { nama: "telepon", label: "apt.f.telepon", jenis: "teks", maks: 25, nilai: b.telepon },
      ...(x.kawan.length ? [{ nama: "ganda_dari", label: "apt.f.ganda_dari", jenis: "pilih", opsi: [["", t("apt.bukan_ganda")], ...x.kawan.map((id) => [id, namaPilih(anggota(id) || { nama: id })])], nilai: b.ganda_dari, bantu: "apt.f.ganda_dari_b" }] : []),
      { nama: "catatan", label: "apt.f.catatan", jenis: "panjang", maks: 500, nilai: b.catatan }];
    jendelaBorang({
      judul: t("apt.perbaiki_j"), tombol: t("jm.simpan"), isiHtml: () => pesanHtml(x.tipe === "ganda" ? "galat" : "ok", x.ket), medan: M,
      kirim: async (v) => {
        const ubah = Object.fromEntries(Object.entries(v).map(([k, n]) => [k, n ?? ""]).filter(([k, n]) => n !== (b[k] ?? "")));
        if (ubah.ganda_dari) ubah.tanda = "ganda";
        if (!Object.keys(ubah).length) throw { teks: t("apt.g.tak_berubah") };
        try { await api("/api/admin/anggota-basis/" + encodeURIComponent(b.id), { metode: "PATCH", badan: ubah }); } catch (e) { throw e.status === 422 ? { teks: t("apt.g.isian") } : e; }
        kabari(t("apt.diperbaiki", { nama: v.nama })); await muat();
      },
    });
  }
  panel.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if ("baru" in b.dataset) bukaBaru();
    else if (b.dataset.putus) bukaPutus(putusan.find((x) => x.id === Number(b.dataset.putus)));
    else if (b.dataset.perbaiki) bukaPerbaiki(temuan.find((x) => x.kunci === b.dataset.perbaiki));
    else if (b.dataset.aksi === "ulang" && !b.closest(".jm-tk-bar")) { elP.innerHTML = hantuHtml(4); elT.innerHTML = hantuHtml(4); muat(); }
  });
  muat();
}
