/* /admin tab Jabatan pengurus (0087, SURAT-ANGGOTA-UNIT.md §7): jabatan dicatat dari SK bernomor, masa jabatan, kursi kosong, komitmen,
   dan usul pengisian kursi dari anggota. Susunan hanya bertambah lewat SK; jabatan tidak dihapus, hanya diakhiri atau dibatalkan.
   INP: tabel bersama (admin_tabel.js) mengurus cari, saring, urut, dan halaman; isi menyusul lewat nanti(). */
import { t, angka, tanggal, tanggalDariUnix } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml, pesanHtml } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { kepalaTab, ubinKepala, keadaan } from "/admin_umum.js";
import { pasangTabel } from "/admin_tabel.js";
import { jendelaBorang } from "/inti/borang.js";
import { masaTeks, PIL_USUL } from "/pengurus_jabatan.js";
import { hariIni } from "/keanggotaan_putusan.js";

const PIL_J = { berlaku: "jm-pil-ok", akan: "jm-pil-warn", berakhir: "", dibatalkan: "jm-pil-bad" };
const keadaanJabatan = (r, kini) => (r.batal ? "dibatalkan" : r.mulai > kini ? "akan" : r.selesai && r.selesai < kini ? "berakhir" : "berlaku");
const pilHtml = (kelas, teks) => `<span class="jm-pil ${esc(kelas)}">${esc(teks)}</span>`;
const tblHtml = (data, id, ik, kunci, utama = false) => `<button type="button" class="jm-tbl jm-tbl-kecil${utama ? " jm-tbl-utama" : ""}" data-${esc(data)}="${Number(id)}">${ikon(ik, 16)}<span>${esc(t(kunci))}</span></button>`;
const selHtml = (utama, kecil) => `<span class="kg-sel"><b>${esc(utama)}</b>${kecil ? `<small>${esc(kecil)}</small>` : ""}</span>`;
const waktu = (w) => tanggal(tanggalDariUnix(Number(w)));
const rinciHtml = (pasangan) => `<dl class="kg-dl">${pasangan.filter(([, v]) => v).map(([k, v]) => `<div><dt>${esc(t(k))}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>`;

export function panelJabatan(panel) {
  let jabatan = [], usul = [], terakhir = {};
  panel.innerHTML = `${kepalaTab("medali", "apj.ey", "apj.j", "apj.d")}<div class="kg-papan"><div data-st aria-live="polite"></div>
    <div class="bo-saring"><button type="button" class="jm-tbl jm-tbl-utama" data-baru>${ikon("tambah", 16)}<span>${esc(t("apj.baru"))}</span></button></div><div data-jabatan>${hantuHtml(5)}</div>
    ${exHtml({ id: "apjUsul", ikon: "kutip", topik: t("apj.ey"), judulHtml: esc(t("apj.usul_j")), subHtml: esc(t("apj.usul_d")), isiHtml: `<div data-usul>${hantuHtml(3)}</div>` })}</div>`;
  const elJ = panel.querySelector("[data-jabatan]"), elU = panel.querySelector("[data-usul]"), st = panel.querySelector("[data-st]");
  const kabari = (teks) => { st.innerHTML = pesanHtml("ok", teks); };
  const K = (awalan, k, tampil, lain = {}) => ({ k, judul: t(awalan + k), tampil, ...lain });

  function gambarJabatan() {
    const kini = hariIni(), hidup = jabatan.filter((r) => keadaanJabatan(r, kini) === "berlaku");
    ubinKepala(panel, [{ ikon: "medali", nilai: hidup.length, label: t("apj.u.berlaku") }, { ikon: "orang", nilai: hidup.filter((r) => !r.nama).length, label: t("apj.u.kosong") },
      { ikon: "centang", nilai: hidup.filter((r) => r.akun_id && !r.komitmen_pada).length, label: t("apj.u.belum_komit") }, { ikon: "kutip", nilai: usul.filter((u) => ["diajukan", "ditinjau"].includes(u.status)).length, label: t("apj.u.usul") }]);
    pasangTabel(elJ, {
      baris: jabatan.map((r) => ({ ...r, keadaan: keadaanJabatan(r, kini) })), per: 15, cari: true, kosong: "apj.kosong", galatHtml: keadaan, pilAwal: [["keadaan", "berlaku"]],
      kolom: [
        K("apj.k.", "jabatan", (r) => selHtml(r.jabatan, r.unit), { teks: (r) => `${r.jabatan} ${r.unit}`, nilai: (r) => `${r.unit} ${String(r.urut).padStart(4, "0")}` }),
        K("apj.k.", "unit", (r) => esc(r.unit), { saring: true, sembunyi: true }),
        K("apj.k.", "nama", (r) => (r.nama ? selHtml(r.nama, r.akun_id ? t("apj.berakun") : t("apj.tanpa_akun")) : pilHtml("jm-pil-warn", t("pjb.kursi_kosong"))), { teks: (r) => r.nama || t("pjb.kursi_kosong") }),
        K("apj.k.", "masa", (r) => selHtml(masaTeks(r), r.sk_nomor ? t("apj.sk_n", { nomor: r.sk_nomor }) : ""), { teks: (r) => `${r.mulai} ${r.sk_nomor || ""}`, nilai: (r) => r.mulai }),
        K("apj.k.", "komitmen", (r) => (!r.akun_id ? "-" : r.komitmen_pada ? pilHtml("jm-pil-ok", waktu(r.komitmen_pada)) : pilHtml("jm-pil-warn", t("pjb.komit_belum"))), { cari: false, nilai: (r) => r.komitmen_pada || 0 }),
        K("apj.k.", "keadaan", (r) => pilHtml(PIL_J[r.keadaan], t("apj.s." + r.keadaan)), { saring: true, label: (v) => t("apj.s." + v) }),
        K("apj.k.", "aksi", (r) => tblHtml("ubah", r.id, "ubah", "apj.ubah"), { urut: false, cari: false, csv: false }),
      ],
    });
  }
  function gambarUsul() {
    pasangTabel(elU, {
      baris: usul, per: 10, kosong: "apj.usul_kosong", galatHtml: keadaan,
      kolom: [
        K("apj.uk.", "nama", (u) => selHtml(u.nama, [t("pjb.u.j." + u.jenis), u.unit].filter(Boolean).join(", ")), { teks: (u) => u.nama }),
        K("apj.uk.", "pengusul", (u) => selHtml(u.pengusul, waktu(u.dibuat)), { teks: (u) => u.pengusul, nilai: (u) => u.dibuat }),
        K("apj.uk.", "status", (u) => pilHtml(PIL_USUL[u.status] ?? "", t("pjb.u.s." + u.status)), { nilai: (u) => u.status }),
        K("apj.uk.", "aksi", (u) => tblHtml("tinjau", u.id, ["diajukan", "ditinjau"].includes(u.status) ? "ubah" : "info", ["diajukan", "ditinjau"].includes(u.status) ? "apj.tinjau" : "apj.lihat"), { urut: false }),
      ],
    });
  }
  async function muat() {
    try { [jabatan, usul] = (await Promise.all([api("/api/pengurus/jabatan"), api("/api/pengurus/usul")])).map((d) => d.baris); }
    catch (e) { elJ.innerHTML = keadaan(e.kode || "umum"); elU.innerHTML = ""; return; }
    nanti(() => { gambarJabatan(); gambarUsul(); });
  }

  async function bukaBaru() {
    const sk = await api("/api/persuratan/keluar?jenis=sk").then((d) => (d.baris || []).filter((s) => ["bernomor", "terkirim", "dijawab"].includes(s.status)), () => []);
    const d = jendelaBorang({
      judul: t("apj.baru"), tombol: t("jm.simpan"), isiHtml: () => (sk.length ? `<p class="jm-bantu">${esc(t("apj.baru_d"))}</p>` : pesanHtml("galat", t("apj.sk_belum"))),
      medan: sk.length ? [
        { nama: "sk_id", label: "apj.f.sk", jenis: "pilih", wajib: true, nomor: true, penuh: true, nilai: terakhir.sk_id, opsi: sk.map((s) => [s.id, `${s.nomor} ${s.perihal || ""}`.trim().slice(0, 90)]) },
        { nama: "unit", label: "apj.f.unit", jenis: "teks", wajib: true, min: 2, maks: 80, nilai: terakhir.unit, bantu: "apj.f.unit_b" }, { nama: "jabatan", label: "apj.f.jabatan", jenis: "teks", wajib: true, min: 2, maks: 120 },
        { nama: "surel", label: "apj.f.surel", jenis: "teks", maks: 160, bantu: "apj.f.surel_b" }, { nama: "nama", label: "apj.f.nama", jenis: "teks", min: 2, maks: 160, bantu: "apj.f.nama_b" },
        { nama: "mulai", label: "apj.f.mulai", jenis: "tanggal", wajib: true, nilai: terakhir.mulai }, { nama: "selesai", label: "apj.f.selesai", jenis: "tanggal", nilai: terakhir.selesai, bantu: "apj.f.selesai_b" },
        { nama: "urut", label: "apj.f.urut", jenis: "angka", bulat: true, min: 0, maks: 9999, nilai: 0, bantu: "apj.f.urut_b" }] : [],
      kirim: async (v) => {
        if (!sk.length) return;
        if (v.selesai && v.selesai < v.mulai) throw { teks: t("apj.g.selesai") };
        let akun_id = null;
        if (v.surel) {
          const cocok = ((await api("/api/admin/akun?cari=" + encodeURIComponent(v.surel))).akun || []).find((a) => String(a.surel).toLowerCase() === v.surel.toLowerCase());
          if (!cocok) throw { teks: t("apj.g.akun") };
          akun_id = cocok.id;
        }
        const baris = { unit: v.unit, jabatan: v.jabatan, mulai: v.mulai, urut: v.urut ?? 0, ...(v.selesai && { selesai: v.selesai }), ...(akun_id ? { akun_id } : v.nama ? { nama: v.nama } : {}) };
        try { await api("/api/pengurus/jabatan", { metode: "POST", badan: { sk_id: v.sk_id, baris: [baris] } }); } catch (x) { throw x.status === 422 ? { teks: t("apj.g.isian") } : x; }
        terakhir = { sk_id: v.sk_id, unit: v.unit, mulai: v.mulai, selesai: v.selesai };
        kabari(t(akun_id || v.nama ? "apj.tercatat" : "apj.tercatat_kosong", { jabatan: v.jabatan })); await muat();
      },
    });
    if (!sk.length) d.querySelector("[type=submit]").hidden = true;
  }
  const bukaUbah = (r) => jendelaBorang({
    judul: t("apj.ubah_j"), tombol: t("jm.simpan"),
    isiHtml: () => rinciHtml([["apj.k.jabatan", `${r.jabatan}, ${r.unit}`], ["apj.k.nama", r.nama || t("pjb.kursi_kosong")], ["apj.k.masa", masaTeks(r)], ["apj.f.sk", r.sk_nomor]]) + `<p class="jm-bantu">${esc(t("apj.ubah_d"))}</p>`,
    medan: [{ nama: "selesai", label: "apj.f.selesai", jenis: "tanggal", nilai: r.selesai, bantu: "apj.f.selesai_b" }, { nama: "urut", label: "apj.f.urut", jenis: "angka", bulat: true, min: 0, maks: 9999, nilai: r.urut, wajib: true },
      { nama: "batal", label: "apj.f.batal", jenis: "cek", nilai: !!r.batal }],
    kirim: async (v) => {
      if (v.selesai && v.selesai < r.mulai) throw { teks: t("apj.g.selesai") };
      await api("/api/pengurus/jabatan/" + Number(r.id), { metode: "PATCH", badan: { selesai: v.selesai, urut: v.urut, batal: v.batal } });
      kabari(t("apj.tersimpan")); await muat();
    },
  });
  function bukaTinjau(u) {
    const terbuka = ["diajukan", "ditinjau"].includes(u.status), opsi = (u.status === "diajukan" ? ["ditinjau", "diterima", "ditolak"] : ["diterima", "ditolak"]);
    const d = jendelaBorang({
      judul: t("apj.tinjau_j"), tombol: t("jm.simpan"),
      isiHtml: () => rinciHtml([["apj.uk.nama", u.nama], ["pjb.u.jenis", t("pjb.u.j." + u.jenis)], ["pjb.u.unit", u.unit], ["apj.uk.pengusul", u.pengusul], ["pjb.u.alasan", u.alasan], ["apj.uk.status", t("pjb.u.s." + u.status)], ["apj.f.putusan", u.putusan]]),
      medan: terbuka ? [{ nama: "status", label: "apj.f.status", jenis: "pilih", wajib: true, opsi: opsi.map((s) => [s, t("pjb.u.s." + s)]) }, { nama: "putusan", label: "apj.f.putusan", jenis: "panjang", min: 5, maks: 1000, bantu: "apj.f.putusan_b" }] : [],
      kirim: async (v) => {
        if (!terbuka) return;
        if (v.status !== "ditinjau" && !v.putusan) throw { teks: t("apj.g.putusan") };
        try { await api("/api/pengurus/usul/" + Number(u.id), { metode: "PATCH", badan: { status: v.status, ...(v.putusan && { putusan: v.putusan }) } }); } catch (x) { throw x.kode === "konflik" ? { teks: t("apj.g.konflik") } : x; }
        kabari(t("apj.tersimpan")); await muat();
      },
    });
    if (!terbuka) d.querySelector("[type=submit]").hidden = true;
  }
  panel.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if ("baru" in b.dataset) bukaBaru();
    else if (b.dataset.ubah) bukaUbah(jabatan.find((x) => x.id === Number(b.dataset.ubah)));
    else if (b.dataset.tinjau) bukaTinjau(usul.find((x) => x.id === Number(b.dataset.tinjau)));
    else if (b.dataset.aksi === "ulang" && b.closest("[data-jabatan]")) { elJ.innerHTML = hantuHtml(5); muat(); }
  });
  muat();
}
