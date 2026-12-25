/* /admin tab Iklan (KEPUTUSAN-METI E-68): daftar, buat, ubah, hentikan, pratinjau, tayang, dan klik. Hak ditegakkan server (admin, super).
   Iklan tampil di Siaran pers hanya selama statusnya tayang, bergambar, dan hari ini di dalam masa tayang. Tayang dan klik adalah angka agregat.
   INP: tombol berubah seketika; tabel menyusul lewat nanti(). */
import { t, angka, tanggal } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml } from "/inti/umum.js";
import { jendelaBorang } from "/inti/borang.js";
import { unggahHtml } from "/inti/unggah.js";
import { gambarBersih } from "/unggah.js";
import { pasangTabel } from "/admin_tabel.js";
import { kepalaTab, ubinKepala, keadaan } from "/admin_umum.js";

const LETAK = ["samping", "sela", "popup"], STATUS = ["draf", "tayang", "henti"];
const UKURAN = { samping: [96, 80], sela: [160, 40], popup: [96, 72] }; // pratinjau, rasio sama dengan slot di halaman
const PIL = { tayang: "jm-pil-ok", draf: "jm-pil-warn", jadwal: "", lewat: "jm-pil-mati", henti: "jm-pil-bad" };
// keadaan yang terlihat pembaca: tayang di luar masa tayang berarti terjadwal atau sudah lewat
const keadaanIklan = (r, hari) => (r.status !== "tayang" ? r.status : hari < r.mulai ? "jadwal" : hari > r.selesai ? "lewat" : "tayang");
const pratinjauHtml = (r, v) => `<img class="aik-pratinjau aik-${esc(r.letak)}" src="/api/iklan/gambar/${Number(r.id)}?v=${Number(v)}" alt="${esc(r.alt)}" width="${Number(UKURAN[r.letak][0])}" height="${Number(UKURAN[r.letak][1])}" loading="lazy" decoding="async">`;

async function unggah(id, file) {
  const badan = await gambarBersih(file).catch(() => file);
  const r = await fetch(`/api/admin/iklan/${Number(id)}/gambar`, { method: "POST", credentials: "same-origin", headers: { "x-pb": "1", "content-type": badan.type || "application/octet-stream" }, body: badan }).catch(() => null);
  if (!r?.ok) throw { teks: t("aik.gagal_gambar") };
}

export function panelIklan(panel) {
  let D = null;
  panel.innerHTML = `${kepalaTab("siaran", "aik.ey", "aik.j", "aik.d")}
    <div class="spo-adm-bar"><a class="jm-tbl jm-tbl-kecil" href="/siaran-pers" target="_blank" rel="noopener">${ikon("tautan", 14)}<span>${esc(t("aik.lihat"))}</span></a><button type="button" class="jm-tbl jm-tbl-utama" data-tambah>${ikon("tambah", 16)}<span>${esc(t("aik.tambah"))}</span></button></div>
    <div data-host></div>`;
  const host = panel.querySelector("[data-host]");
  const K = (k, tampil, lain = {}) => ({ k, judul: t("aik.k." + k), tampil, ...lain });
  const kolom = () => [
    K("iklan", (r) => `<span class="spo-adm-sel aik-nama"><b>${esc(r.judul)}</b><small>${esc(r.pemasang)}</small></span>`, { teks: (r) => `${r.judul} ${r.pemasang}` }),
    K("pratinjau", (r) => (r.ada ? pratinjauHtml(r, r.diubah) : esc(t("aik.belum_gambar"))), { urut: false, cari: false }),
    K("letak", (r) => esc(t("aik.l." + r.letak)), { saring: true, pilihan: LETAK, label: (v) => t("aik.l." + v), nilai: (r) => r.letak }),
    K("masa", (r) => esc(t("aik.masa", { a: tanggal(r.mulai), b: tanggal(r.selesai) })), { nilai: (r) => r.mulai }),
    K("tayang", (r) => esc(angka(r.tayang)), { num: true }), K("klik", (r) => esc(angka(r.klik)), { num: true }),
    K("status", (r) => `<span class="jm-pil ${esc(PIL[r._keadaan])}">${esc(t("aik.s." + r._keadaan))}</span>`, { saring: true, pilihan: Object.keys(PIL), label: (v) => t("aik.s." + v), nilai: (r) => r._keadaan }),
    K("aksi", (r) => `<span class="jm-aksi"><button type="button" class="jm-tbl jm-tbl-kecil" data-buka="${Number(r.id)}">${ikon("ubah", 14)}<span>${esc(t("aik.ubah"))}</span></button>${r.status === "tayang"
      ? `<button type="button" class="jm-tbl jm-tbl-kecil jm-tbl-bahaya" data-status="henti" data-id="${Number(r.id)}">${ikon("blokir", 14)}<span>${esc(t("aik.hentikan"))}</span></button>`
      : r.ada ? `<button type="button" class="jm-tbl jm-tbl-kecil" data-status="tayang" data-id="${Number(r.id)}">${ikon("putar", 14)}<span>${esc(t("aik.tayangkan"))}</span></button>` : ""}</span>`, { urut: false, cari: false }),
  ];
  function gambar() {
    const aktif = D.iklan.filter((r) => r._keadaan === "tayang"), jumlah = (k) => D.iklan.reduce((a, r) => a + r[k], 0);
    ubinKepala(panel, [{ ikon: "siaran", nilai: aktif.length, label: t("aik.u.aktif") }, { ikon: "grafik", nilai: jumlah("tayang"), label: t("aik.u.tayang") }, { ikon: "tautan", nilai: jumlah("klik"), label: t("aik.u.klik") }]);
    pasangTabel(host, { baris: D.iklan, kolom: kolom(), per: 10, cari: true, kosong: "aik.kosong", galatHtml: keadaan, awal: { k: "masa", arah: -1 } });
  }
  async function muat() {
    try { D = await api("/api/admin/iklan"); } catch (e) { host.innerHTML = keadaan(e.kode || "umum"); return; }
    for (const r of D.iklan) r._keadaan = keadaanIklan(r, D.hari);
    nanti(gambar);
  }
  // Tambah atau ubah. Iklan yang sudah dibuat diingat supaya kirim ulang (gambar gagal) tidak menggandakannya.
  // Iklan baru disimpan sebagai draf, gambarnya dipasang, baru statusnya diatur: server menolak tayang tanpa gambar.
  function bukaIsi(r) {
    let id = r?.id ?? null;
    const d = jendelaBorang({
      judul: t(r ? "aik.ubah.j" : "aik.tambah"), tombol: t("jm.simpan"),
      medan: [
        { nama: "judul", label: "aik.f.judul", jenis: "teks", wajib: true, min: 2, maks: 120, nilai: r?.judul, bantu: "aik.b.judul" },
        { nama: "pemasang", label: "aik.f.pemasang", jenis: "teks", wajib: true, min: 2, maks: 160, nilai: r?.pemasang },
        { nama: "tautan", label: "aik.f.tautan", jenis: "tautan", wajib: true, maks: 500, nilai: r?.tautan, penuh: true, bantu: "aik.b.tautan" },
        { nama: "alt", label: "aik.f.alt", jenis: "teks", wajib: true, min: 2, maks: 200, nilai: r?.alt, penuh: true, bantu: "aik.b.alt" },
        { nama: "letak", label: "aik.k.letak", jenis: "pilih", wajib: true, opsi: LETAK.map((l) => [l, t("aik.l." + l)]), nilai: r?.letak ?? "samping", bantu: "aik.b.letak" },
        { nama: "status", label: "aik.k.status", jenis: "pilih", wajib: true, opsi: STATUS.map((s) => [s, t("aik.s." + s)]), nilai: r?.status ?? "draf" },
        { nama: "mulai", label: "aik.f.mulai", jenis: "tanggal", wajib: true, nilai: r?.mulai ?? D?.hari },
        { nama: "selesai", label: "aik.f.selesai", jenis: "tanggal", wajib: true, nilai: r?.selesai },
      ],
      isiHtml: () => `${r?.ada ? `<p class="aik-kini">${pratinjauHtml(r, r.diubah)}</p>` : ""}${unggahHtml({ id: "aikGambar", terima: "image/jpeg,image/png,image/webp", maks: 2 * 1024 * 1024, bantu: t("aik.b.gambar"), ikon: "gambar" })}`,
      kirim: async (isi) => {
        const file = d.querySelector("#aikGambar")?.files[0], { status, ...lain } = isi;
        if (status === "tayang" && !file && !r?.ada) throw { teks: t("aik.perlu_gambar") };
        if (isi.selesai < isi.mulai) throw { teks: t("aik.salah_masa") };
        const baru = id == null;
        try {
          id = (await api(`/api/admin/iklan/${id ?? "baru"}`, { metode: "PUT", badan: baru || file ? lain : isi })).id;
          if (file) await unggah(id, file);
          if ((baru || file) && status !== (r?.status ?? "draf")) await api(`/api/admin/iklan/${Number(id)}`, { metode: "PUT", badan: { status } });
        } finally { if (id != null) muat(); }
      },
    });
  }
  async function ubahStatus(b) {
    b.disabled = true; b.setAttribute("aria-busy", "true");
    try { await api(`/api/admin/iklan/${Number(b.dataset.id)}`, { metode: "PUT", badan: { status: b.dataset.status } }); muat(); }
    catch (e) { host.innerHTML = keadaan(e.kode || "umum"); }
  }
  panel.addEventListener("click", (e) => {
    const b = e.target.closest("[data-buka]"), s = e.target.closest("[data-status]");
    if (e.target.closest("[data-tambah]")) bukaIsi(null);
    else if (b && D) { const r = D.iklan.find((x) => x.id === Number(b.dataset.buka)); if (r) bukaIsi(r); }
    else if (s) ubahStatus(s);
    else if (e.target.closest('[data-aksi="ulang"]')) { host.innerHTML = hantuHtml(4); nanti(muat); }
  });
  host.innerHTML = hantuHtml(4);
  nanti(muat);
}
