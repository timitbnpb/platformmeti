/* /admin: tab Mitra diskon (manfaat anggota dan potongan harga mitra) dan tab Calon pengurus (tinjau ajuan dan catat nama di SK).
   SURAT-ANGGOTA-UNIT.md §4, P-13: susunan pengurus di situs tidak berubah dari sini; "masuk SK" hanya menautkan ajuan ke surat SK yang sudah bernomor.
   INP: tombol berubah seketika; tabel dan dialog menyusul lewat nanti(). */
import { t, tanggal, tanggalDariUnix } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml, pesanHtml } from "/inti/umum.js";
import { jendelaBorang } from "/inti/borang.js";
import { unggahHtml } from "/inti/unggah.js";
import { gambarBersih } from "/unggah.js";
import { pasangTabel } from "/admin_tabel.js";
import { kepalaTab, ubinKepala, keadaan } from "/admin_umum.js";
import { PROV } from "/inti/prov_singkat.js";
import { JENIS_MANFAAT, PIL_CP, kirimBerkas, tombolHtml } from "/keanggotaan_umum.js";

const pilHtml = (kelas, teks) => `<span class="jm-pil ${esc(kelas)}">${esc(teks)}</span>`;

/* ---------- mitra diskon dan manfaat ---------- */
const PIL_MF = { draf: "jm-pil-warn", terbit: "jm-pil-ok", arsip: "jm-pil-mati" };
export function panelManfaat(panel) {
  let baris = [];
  panel.innerHTML = `${kepalaTab("tag", "amf.ey", "amf.j", "amf.d")}<div class="kg-papan"><div class="kg-bar"><a class="jm-tbl jm-tbl-kecil" href="/manfaat">${ikon("tautan", 16)}<span>${esc(t("amf.lihat"))}</span></a><span>${tombolHtml({ "baru": "" }, "tambah", "amf.tambah", "jm-tbl-utama")}</span></div><div data-st aria-live="polite"></div><div data-tabel>${hantuHtml(4)}</div></div>`;
  const el = panel.querySelector("[data-tabel]"), st = panel.querySelector("[data-st]");
  const K = (k, tampil, lain = {}) => ({ k, judul: t("amf.k." + k), tampil, ...lain });
  const masa = (r) => (r.mulai || r.selesai ? `${r.mulai ? tanggal(r.mulai) : "-"} / ${r.selesai ? tanggal(r.selesai) : "-"}` : "-");
  function gambar() {
    const n = (s) => baris.filter((r) => r.status === s).length;
    ubinKepala(panel, [{ ikon: "centang", nilai: n("terbit"), label: t("amf.s.terbit") }, { ikon: "ubah", nilai: n("draf"), label: t("amf.s.draf") }, { ikon: "tag", nilai: new Set(baris.filter((r) => r.nama).map((r) => r.nama)).size, label: t("amf.u.mitra") }]);
    pasangTabel(el, {
      baris, per: 15, cari: true, kosong: "amf.kosong", galatHtml: keadaan,
      kolom: [
        K("judul", (r) => `<span class="kg-sel"><b>${esc(r.judul)}</b><small>${esc(r.nama || t("amf.tanpa_mitra"))}</small></span>`, { teks: (r) => [r.judul, r.nama].filter(Boolean).join(" ") }),
        K("jenis", (r) => esc(t("kgu.jenis." + r.jenis)), { saring: true, label: (v) => t("kgu.jenis." + v) }),
        K("potongan", (r) => esc(r.potongan || "-")), K("masa", (r) => esc(masa(r)), { nilai: (r) => r.selesai || r.mulai || "" }),
        K("status", (r) => pilHtml(PIL_MF[r.status] ?? "", t("amf.s." + r.status)), { saring: true, label: (v) => t("amf.s." + v) }),
        K("aksi", (r) => tombolHtml({ "ubah": Number(r.id) }, "ubah", "amf.ubah"), { urut: false, cari: false, csv: false }),
      ],
    });
  }
  async function muat() {
    try { baris = (await api("/api/manfaat?semua=1")).baris; } catch (e) { el.innerHTML = keadaan(e.kode || "umum"); return; }
    nanti(gambar);
  }
  function bukaForm(r) {
    const d = jendelaBorang({
      judul: t(r ? "amf.ubah_j" : "amf.tambah"), tombol: t("jm.simpan"),
      medan: [
        { nama: "judul", label: "amf.f.judul", jenis: "teks", wajib: true, min: 3, maks: 160, nilai: r?.judul, penuh: true, bantu: "amf.b.judul" },
        { nama: "nama", label: "amf.f.nama", jenis: "teks", maks: 160, nilai: r?.nama, bantu: "amf.b.nama" }, { nama: "situs", label: "amf.f.situs", jenis: "tautan", maks: 200, nilai: r?.situs },
        { nama: "jenis", label: "amf.k.jenis", jenis: "pilih", wajib: true, opsi: JENIS_MANFAAT.map((j) => [j, t("kgu.jenis." + j)]), nilai: r?.jenis ?? "semua" }, { nama: "potongan", label: "amf.k.potongan", jenis: "teks", maks: 80, nilai: r?.potongan, bantu: "amf.b.potongan" },
        { nama: "isi", label: "amf.f.isi", jenis: "panjang", maks: 2000, nilai: r?.isi }, { nama: "syarat", label: "amf.f.syarat", jenis: "panjang", maks: 1000, nilai: r?.syarat }, { nama: "cara_pakai", label: "amf.f.cara", jenis: "panjang", maks: 1000, nilai: r?.cara_pakai },
        { nama: "mulai", label: "amf.f.mulai", jenis: "tanggal", nilai: r?.mulai }, { nama: "selesai", label: "amf.f.selesai", jenis: "tanggal", nilai: r?.selesai },
        { nama: "status", label: "amf.k.status", jenis: "pilih", wajib: true, opsi: ["draf", "terbit", "arsip"].map((s) => [s, t("amf.s." + s)]), nilai: r?.status ?? "draf", bantu: "amf.b.status" },
      ],
      isiHtml: () => unggahHtml({ id: "amfLogo", terima: "image/jpeg,image/png,image/webp", maks: 500 * 1024, bantu: t(r?.ada_logo ? "amf.b.logo_ganti" : "amf.b.logo"), ikon: "gambar" }),
      kirim: async (isi) => {
        const id = r ? (await api("/api/manfaat/" + r.id, { metode: "PATCH", badan: isi }), r.id) : (await api("/api/manfaat", { metode: "POST", badan: isi })).id;
        const f = d.querySelector("#amfLogo").files[0];
        try { if (f) await kirimBerkas(`/api/manfaat/${id}/logo`, await gambarBersih(f)); st.innerHTML = pesanHtml("ok", t("amf.tersimpan")); }
        catch (x) { st.innerHTML = pesanHtml("galat", t("amf.logo_gagal")); }
        muat();
      },
    });
  }
  panel.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if ("baru" in b.dataset) bukaForm(null);
    else if (b.dataset.ubah) bukaForm(baris.find((x) => x.id === Number(b.dataset.ubah)));
    else if (b.dataset.aksi === "ulang") { el.innerHTML = hantuHtml(4); muat(); }
  });
  muat();
}

/* ---------- tinjau calon pengurus ---------- */
const LANJUT = { diajukan: ["ditinjau", "diterima", "ditolak"], ditinjau: ["diterima", "ditolak"], diterima: ["masuk_sk", "ditolak"] };
export function panelCalonPengurus(panel) {
  let baris = [];
  panel.innerHTML = `${kepalaTab("piala", "acp.ey", "acp.j", "acp.d")}<div class="kg-papan"><div data-st aria-live="polite"></div><div data-tabel>${hantuHtml(4)}</div></div>`;
  const el = panel.querySelector("[data-tabel]"), st = panel.querySelector("[data-st]");
  const K = (k, tampil, lain = {}) => ({ k, judul: t("acp.k." + k), tampil, ...lain });
  const tempat = (r) => [t("cpg.l." + r.lingkup), r.kode_prov ? PROV[r.kode_prov]?.[0] ?? r.kode_prov : "", r.unit].filter(Boolean).join(", ");
  function gambar() {
    const n = (s) => baris.filter((r) => s.includes(r.status)).length;
    ubinKepala(panel, [{ ikon: "jam", nilai: n(["diajukan"]), label: t("cpg.s.diajukan") }, { ikon: "cari", nilai: n(["ditinjau"]), label: t("cpg.s.ditinjau") }, { ikon: "centang", nilai: n(["diterima"]), label: t("cpg.s.diterima") }, { ikon: "medali", nilai: n(["masuk_sk"]), label: t("cpg.s.masuk_sk") }]);
    pasangTabel(el, {
      baris, per: 15, cari: true, kosong: "acp.kosong", galatHtml: keadaan,
      kolom: [
        K("nama", (r) => `<span class="kg-sel"><b>${esc(r.nama)}</b><small>${esc(tanggal(tanggalDariUnix(Number(r.waktu))))}</small></span>`, { teks: (r) => r.nama }),
        K("jabatan", (r) => `<span class="kg-sel"><b>${esc(r.jabatan)}</b><small>${esc(tempat(r))}</small></span>`, { teks: (r) => [r.jabatan, tempat(r)].join(" ") }),
        K("lingkup", (r) => esc(t("cpg.l." + r.lingkup)), { saring: true, label: (v) => t("cpg.l." + v), sembunyi: true }),
        K("status", (r) => pilHtml(PIL_CP[r.status] ?? "", t("cpg.s." + r.status)), { saring: true, label: (v) => t("cpg.s." + v) }),
        K("aksi", (r) => tombolHtml({ "tinjau": Number(r.id) }, LANJUT[r.status] ? "ubah" : "info", LANJUT[r.status] ? "acp.tinjau" : "acp.lihat"), { urut: false, cari: false, csv: false }),
      ],
    });
  }
  async function muat() {
    try { baris = (await api("/api/calon-pengurus")).baris; } catch (e) { el.innerHTML = keadaan(e.kode || "umum"); return; }
    nanti(gambar);
  }
  const rinciHtml = (r) => `<dl class="kg-dl"><div><dt>${esc(t("acp.k.jabatan"))}</dt><dd>${esc(r.jabatan)}</dd></div><div><dt>${esc(t("acp.k.lingkup"))}</dt><dd>${esc(tempat(r))}</dd></div><div><dt>${esc(t("acp.k.status"))}</dt><dd>${pilHtml(PIL_CP[r.status] ?? "", t("cpg.s." + r.status))}</dd></div></dl>
    <p><b>${esc(t("cpg.f.alasan"))}</b></p><p>${esc(r.alasan)}</p>${r.komitmen ? `<p><b>${esc(t("cpg.f.komitmen"))}</b></p><p>${esc(r.komitmen)}</p>` : ""}${r.catatan ? `<p class="jm-bantu">${esc(t("cpg.catatan", { isi: r.catatan }))}</p>` : ""}`;
  async function bukaTinjau(r) {
    const lanjut = LANJUT[r.status] ?? [];
    // surat SK bernomor untuk pilihan "masuk SK"; tanpa akses persuratan atau tanpa surat, pilihan itu tidak ditawarkan
    const sk = lanjut.includes("masuk_sk") ? await api("/api/persuratan/keluar?jenis=sk").then((d) => (d.baris || []).filter((s) => ["bernomor", "terkirim", "dijawab"].includes(s.status)), () => []) : [];
    const opsi = lanjut.filter((s) => s !== "masuk_sk" || sk.length);
    const d = jendelaBorang({
      judul: t("acp.tinjau_j", { nama: r.nama }), tombol: t("jm.simpan"),
      isiHtml: () => rinciHtml(r) + (lanjut.includes("masuk_sk") && !sk.length ? pesanHtml("galat", t("acp.sk_belum")) : ""),
      medan: opsi.length ? [{ nama: "status", label: "acp.f.putusan", jenis: "pilih", wajib: true, opsi: opsi.map((s) => [s, t("acp.p." + s)]) },
        ...(sk.length ? [{ nama: "sk_id", label: "acp.f.sk", jenis: "pilih", nomor: true, opsi: [["", t("acp.sk_pilih")], ...sk.map((s) => [s.id, `${s.nomor} ${s.perihal || ""}`.trim().slice(0, 90)])], bantu: "acp.b.sk" }] : []),
        { nama: "catatan", label: "acp.f.catatan", jenis: "panjang", maks: 500, bantu: "acp.b.catatan" }] : [],
      kirim: async (isi) => {
        if (!opsi.length) return;
        if (isi.status === "masuk_sk" && !isi.sk_id) throw { teks: t("acp.sk_wajib") };
        if (isi.status === "ditolak" && !isi.catatan) throw { teks: t("acp.catatan_wajib") };
        try { await api("/api/calon-pengurus/" + r.id, { metode: "PATCH", badan: { status: isi.status, ...(isi.catatan && { catatan: isi.catatan }), ...(isi.status === "masuk_sk" && { sk_id: isi.sk_id }) } }); }
        catch (x) { throw x.kode === "konflik" ? { teks: t("acp.konflik") } : x; }
        st.innerHTML = pesanHtml("ok", t("acp.tersimpan")); muat();
      },
    });
    if (!opsi.length) d.querySelector("[type=submit]").hidden = true;
  }
  panel.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.tinjau) { const r = baris.find((x) => x.id === Number(b.dataset.tinjau)); if (r) bukaTinjau(r); }
    else if (b.dataset.aksi === "ulang") { el.innerHTML = hantuHtml(4); muat(); }
  });
  muat();
}
