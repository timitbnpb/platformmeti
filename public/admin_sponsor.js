/* /admin tab Sponsor (SISTEM-ISIAN §6): acara, paket, logo, dan minat masuk untuk /sponsor. Hak ditegakkan server (admin, super).
   Yang berstatus terbit langsung tampil ke tamu. Minat memuat data pribadi: hanya tampil di sini, tidak diekspor.
   INP: bagian aktif berubah seketika; tabel menyusul lewat nanti(). */
import { t, angka, tanggal } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml, rupiah } from "/inti/umum.js";
import { jendelaBorang } from "/inti/borang.js";
import { unggahHtml } from "/inti/unggah.js";
import { gambarBersih } from "/unggah.js";
import { pasangTabel } from "/admin_tabel.js";
import { kepalaTab, ubinKepala, keadaan } from "/admin_umum.js";

const BAGIAN = [["minat", "surel"], ["acara", "kalender-bintang"], ["paket", "tiket"], ["logo", "lencana"]];
const STATUS = ["draf", "terbit", "arsip"], MINAT_STATUS = ["baru", "dihubungi", "sepakat", "tidak"];
const PIL = { terbit: "jm-pil-ok", draf: "jm-pil-warn", arsip: "", baru: "jm-pil-warn", dihubungi: "", sepakat: "jm-pil-ok", tidak: "jm-pil-bad" };
const BERKAS = { acara: { terima: ".pdf,application/pdf", maks: 20 * 1024 * 1024, bantu: "adm.spo.b.proposal", ikon: "pdf" }, logo: { terima: "image/jpeg,image/png,image/webp", maks: 2 * 1024 * 1024, bantu: "adm.spo.b.logo", ikon: "gambar" } };
const tgl = (u) => tanggal(new Date(u * 1000).toISOString().slice(0, 10));
const pilHtml = (awalan, s) => `<span class="jm-pil ${esc(PIL[s] || "")}">${esc(t(awalan + s))}</span>`;
const selHtml = (utama, kecil) => `<span class="spo-adm-sel"><b>${esc(utama)}</b>${kecil ? `<small>${esc(kecil)}</small>` : ""}</span>`;
const tombolHtml = (kunci, id, ik = "ubah") => `<button type="button" class="jm-tbl jm-tbl-kecil" data-buka="${Number(id)}">${ikon(ik, 14)}<span>${esc(t(kunci))}</span></button>`;

async function unggah(tabel, id, file) {
  const badan = tabel === "logo" ? await gambarBersih(file).catch(() => file) : file;
  const r = await fetch(`/api/admin/sponsor/${tabel}/${id}/berkas?nama=${encodeURIComponent(file.name)}`, { method: "POST", credentials: "same-origin", headers: { "x-pb": "1", "content-type": badan.type || "application/octet-stream" }, body: badan }).catch(() => null);
  if (!r?.ok) throw { teks: t("adm.spo.gagal_berkas") };
}

export function panelSponsor(panel) {
  let bagian = "minat", D = null;
  panel.innerHTML = `${kepalaTab("sambung", "adm.spo.ey", "adm.spo.j", "adm.spo.d")}
    <div class="jm-tab jm-tab-rata" role="tablist" aria-label="${esc(t("adm.spo.tab"))}">${BAGIAN.map(([k, ik]) => `<button type="button" role="tab" data-bagian="${esc(k)}" aria-selected="${esc(k === bagian)}">${ikon(ik, 16)}<span>${esc(t("adm.spo.t." + k))}</span></button>`).join("")}</div>
    <div class="spo-adm-bar"><a class="jm-tbl jm-tbl-kecil" href="/sponsor" target="_blank" rel="noopener">${ikon("tautan", 14)}<span>${esc(t("adm.spo.lihat"))}</span></a><button type="button" class="jm-tbl jm-tbl-utama" data-tambah hidden>${ikon("tambah", 16)}<span></span></button></div>
    <div data-host></div>`;
  const host = panel.querySelector("[data-host]"), tambah = panel.querySelector("[data-tambah]");
  const acaraNama = (id) => D.acara.find((a) => a.id === id)?.nama || "";
  const opsiAcara = () => [["", t("adm.spo.tanpa_acara")], ...D.acara.filter((a) => a.status !== "arsip").map((a) => [a.id, a.nama])];
  const K = (k, tampil, lain = {}) => ({ k, judul: t("adm.spo.k." + k), tampil, ...lain });
  const kStatus = (awalan, daftar) => K("status", (r) => pilHtml(awalan, r.status), { saring: true, pilihan: daftar, label: (v) => t(awalan + v) });
  const kAksi = (kunci = "adm.spo.ubah") => K("aksi", (r) => tombolHtml(kunci, r.id), { urut: false, cari: false });
  const adaHtml = (r) => esc(t(r.ada ? "adm.spo.ada" : "adm.spo.belum"));
  const KOLOM = {
    minat: () => [
      K("masuk", (r) => esc(tgl(r.dibuat)), { nilai: (r) => r.dibuat, kls: "jm-nowrap" }),
      K("lembaga", (r) => selHtml(r.lembaga, [r.nama, r.jabatan].filter(Boolean).join(", ")), { teks: (r) => `${r.lembaga} ${r.nama}` }),
      K("kontak", (r) => `<span class="spo-adm-sel"><a href="mailto:${esc(r.surel)}">${esc(r.surel)}</a>${r.telepon ? `<small>${esc(r.telepon)}</small>` : ""}</span>`, { nilai: (r) => r.surel }),
      K("minat", (r) => selHtml(diminati(r) || "-", r.bentuk ? bentuk(r.bentuk) : ""), { nilai: diminati }),
      kStatus("adm.spo.ms.", MINAT_STATUS), kAksi("adm.spo.tindak"),
    ],
    acara: () => [
      K("nama", (r) => selHtml(r.nama, r.tempat), { teks: (r) => `${r.nama} ${r.tempat || ""}` }),
      K("tanggal", (r) => esc(r.tanggal ? tanggal(r.tanggal) : "-"), { kls: "jm-nowrap" }),
      K("proposal", adaHtml, { nilai: (r) => (r.ada ? 1 : 0) }), K("urutan", (r) => esc(angka(r.urutan)), { num: true }), kStatus("adm.spo.s.", STATUS), kAksi(),
    ],
    paket: () => [
      K("nama", (r) => selHtml(r.nama, t("adm.spo.jumlah_manfaat", { n: angka(r.manfaat.length) })), { nilai: (r) => r.nama }),
      K("acara", (r) => esc(acaraNama(r.acara_id) || t("adm.spo.tanpa_acara")), { nilai: (r) => acaraNama(r.acara_id) }),
      K("harga", (r) => (r.harga_idr == null ? "-" : esc(rupiah(r.harga_idr))), { nilai: (r) => r.harga_idr, num: true }),
      K("kuota", (r) => (r.kuota ? `${esc(angka(r.sisa))} / ${esc(angka(r.kuota))}` : "-"), { num: true }), K("urutan", (r) => esc(angka(r.urutan)), { num: true }), kStatus("adm.spo.s.", STATUS), kAksi(),
    ],
    logo: () => [
      K("nama", (r) => selHtml(r.nama, [acaraNama(r.acara_id), r.tahun].filter(Boolean).join(", ")), { nilai: (r) => r.nama }),
      K("logo", (r) => (r.ada && r.status === "terbit" ? `<img class="spo-adm-logo" src="/api/sponsor/logo/${Number(r.id)}" alt="" width="96" height="32" loading="lazy">` : adaHtml(r)), { nilai: (r) => (r.ada ? 1 : 0) }),
      K("izin", (r) => esc(r.izin_catatan)), K("urutan", (r) => esc(angka(r.urutan)), { num: true }), kStatus("adm.spo.s.", STATUS), kAksi(),
    ],
  };
  const bentuk = (b) => (["dana", "natura", "lain"].includes(b) ? t("spo.b." + b) : b);
  function diminati(r) {
    const p = D.paket.find((x) => x.id === r.paket_id);
    return [acaraNama(r.acara_id), p?.nama].filter(Boolean).join(": ");
  }
  const umum = (r) => [
    { nama: "urutan", label: "adm.spo.k.urutan", jenis: "angka", bulat: true, min: 0, maks: 9999, wajib: true, nilai: r?.urutan ?? 0, bantu: "adm.spo.b.urutan" },
    { nama: "status", label: "adm.spo.k.status", jenis: "pilih", wajib: true, opsi: STATUS.map((s) => [s, t("adm.spo.s." + s)]), nilai: r?.status ?? "draf" },
  ];
  const pilihAcara = (r) => ({ nama: "acara_id", label: "adm.spo.k.acara", jenis: "pilih", nomor: true, opsi: opsiAcara(), nilai: r?.acara_id ?? "" });
  const MEDAN = {
    acara: (r) => [
      { nama: "nama", label: "adm.spo.k.nama", jenis: "teks", wajib: true, min: 3, maks: 160, nilai: r?.nama, penuh: true },
      { nama: "tanggal", label: "adm.spo.k.tanggal", jenis: "tanggal", nilai: r?.tanggal }, { nama: "tempat", label: "adm.spo.k.tempat", jenis: "teks", maks: 160, nilai: r?.tempat },
      { nama: "ringkas", label: "adm.spo.f.ringkas", jenis: "panjang", maks: 1500, nilai: r?.ringkas }, ...umum(r),
    ],
    paket: (r) => [
      { nama: "nama", label: "adm.spo.k.nama", jenis: "teks", wajib: true, min: 2, maks: 120, nilai: r?.nama }, pilihAcara(r),
      { nama: "harga_idr", label: "adm.spo.k.harga", jenis: "angka", bulat: true, min: 0, maks: 1e11, nilai: r?.harga_idr, bantu: "adm.spo.b.harga" },
      { nama: "catatan_harga", label: "adm.spo.f.catatan_harga", jenis: "teks", maks: 200, nilai: r?.catatan_harga, bantu: "adm.spo.b.catatan_harga" },
      { nama: "manfaat", label: "adm.spo.k.manfaat", jenis: "panjang", maks: 8000, nilai: r?.manfaat.join("\n"), bantu: "adm.spo.b.manfaat" },
      { nama: "kuota", label: "adm.spo.k.kuota", jenis: "angka", bulat: true, min: 1, maks: 1000, nilai: r?.kuota }, ...umum(r),
    ],
    logo: (r) => [
      { nama: "nama", label: "adm.spo.k.nama", jenis: "teks", wajib: true, min: 2, maks: 160, nilai: r?.nama }, { nama: "situs", label: "adm.spo.f.situs", jenis: "tautan", maks: 300, nilai: r?.situs },
      pilihAcara(r), { nama: "tahun", label: "adm.spo.k.tahun", jenis: "angka", bulat: true, min: 1999, maks: 2100, nilai: r?.tahun },
      { nama: "izin_catatan", label: "adm.spo.k.izin", jenis: "panjang", wajib: true, min: 5, maks: 500, nilai: r?.izin_catatan, bantu: "adm.spo.b.izin" }, ...umum(r),
    ],
  };

  function gambar() {
    ubinKepala(panel, [
      { ikon: "surel", nilai: D.minat.filter((m) => m.status === "baru").length, label: t("adm.spo.u.minat") },
      ...["acara", "paket", "logo"].map((k) => ({ ikon: BAGIAN.find((b) => b[0] === k)[1], nilai: D[k].filter((x) => x.status === "terbit").length, label: t("adm.spo.u." + k) })),
    ]);
    pasangTabel(host, { baris: D[bagian], kolom: KOLOM[bagian](), per: 10, cari: true, kosong: "adm.spo.kosong." + bagian, galatHtml: keadaan, awal: bagian === "minat" ? { k: "masuk", arah: -1 } : { k: "urutan", arah: 1 } });
  }
  async function muat() {
    try { D = await api("/api/admin/sponsor"); } catch (e) { host.innerHTML = keadaan(e.kode || "umum"); return; }
    nanti(gambar);
  }
  function pilihBagian(k) {
    bagian = k;
    for (const b of panel.querySelectorAll("[data-bagian]")) b.setAttribute("aria-selected", String(b.dataset.bagian === k));
    tambah.hidden = k === "minat";
    if (k !== "minat") tambah.lastElementChild.textContent = t("adm.spo.tambah." + k);
    if (D) { host.innerHTML = hantuHtml(4); nanti(gambar); }
  }
  // Tambah atau ubah acara, paket, logo. Baris yang sudah dibuat diingat supaya kirim ulang (berkas gagal) tidak menggandakannya.
  function bukaIsi(tabel, r) {
    let id = r?.id ?? null;
    const b = BERKAS[tabel];
    const d = jendelaBorang({
      judul: t(`adm.spo.${r ? "ubah" : "tambah"}.${tabel}`), tombol: t("jm.simpan"), medan: MEDAN[tabel](r),
      isiHtml: () => (b ? unggahHtml({ id: "spoBerkas", terima: b.terima, maks: b.maks, bantu: t(b.bantu), ikon: b.ikon }) : ""),
      kirim: async (isi) => {
        if (tabel === "paket") isi.manfaat = (isi.manfaat || "").split("\n").map((x) => x.trim()).filter(Boolean);
        id = (await api(`/api/admin/sponsor/${tabel}/${id ?? "baru"}`, { metode: "PUT", badan: isi })).id;
        const file = d.querySelector("#spoBerkas")?.files[0];
        try { if (file) await unggah(tabel, id, file); } finally { muat(); }
      },
    });
  }
  function bukaMinat(r) {
    jendelaBorang({
      judul: t("adm.spo.tindak.j"), tombol: t("jm.simpan"),
      isiHtml: () => `<div class="spo-adm-rinci"><b>${esc(r.lembaga)}</b><span>${esc([r.nama, r.jabatan].filter(Boolean).join(", "))}</span><span><a href="mailto:${esc(r.surel)}">${esc(r.surel)}</a>${r.telepon ? `, ${esc(r.telepon)}` : ""}</span>${diminati(r) ? `<span>${esc(diminati(r))}</span>` : ""}${r.bentuk ? `<span>${esc(bentuk(r.bentuk))}</span>` : ""}${r.pesan ? `<p>${esc(r.pesan)}</p>` : ""}</div>`,
      medan: [
        { nama: "status", label: "adm.spo.k.status", jenis: "pilih", wajib: true, opsi: MINAT_STATUS.map((s) => [s, t("adm.spo.ms." + s)]), nilai: r.status },
        { nama: "catatan", label: "adm.spo.f.catatan", jenis: "panjang", maks: 1000, nilai: r.catatan },
      ],
      kirim: async (isi) => { await api(`/api/admin/sponsor/minat/${r.id}`, { metode: "POST", badan: isi }); muat(); },
    });
  }
  panel.addEventListener("click", (e) => {
    const s = e.target.closest("[data-bagian]"), b = e.target.closest("[data-buka]");
    if (s) pilihBagian(s.dataset.bagian);
    else if (e.target.closest("[data-tambah]")) bukaIsi(bagian, null);
    else if (b && D) { const r = D[bagian].find((x) => x.id === Number(b.dataset.buka)); if (r) (bagian === "minat" ? bukaMinat : bukaIsi)(bagian === "minat" ? r : bagian, r); }
    else if (e.target.closest('[data-aksi="ulang"]')) { host.innerHTML = hantuHtml(4); nanti(muat); }
  });
  host.innerHTML = hantuHtml(4);
  nanti(muat);
}
