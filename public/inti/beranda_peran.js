/* Modul beranda per peran (G45-1303, G45-1304; ALUR gelombang 4 §12). Satu respons GET /api/beranda/saya; SERVER yang memutuskan kunci per peran,
   layar hanya menggambar kunci yang datang. Modul tanpa data tidak digambar (bukan kotak kosong); tanpa satu modul pun, seksinya tetap tersembunyi.
   Semua modul berupa tautan biasa (tanpa penangan klik), jadi tidak ada kerja sinkron saat diklik (INP). Isi digambar lewat nanti() sesudah beranda tampil.
   Hitungan tertekan (null) tampil sebagai "<5", tidak ditebak. */
import { t, angka, tanggal } from "/i18n.js";
import { api, esc, ikon, nanti, galatHtml, hantuHtml, rupiah } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { K_ANON_STAT } from "/inti/anon.js";
import { jumlahBaru } from "/inti/baru_hitung.js";
import { tagihanBuka, statusKta } from "/inti/tagihan_buka.js";

/* ke mana tiap antrean dibuka, menurut peran. /admin hanya admin dan super (pemilik 7 Nov 2026); peran lain memakai /otorisasi. Tanpa tujuan = angka saja. */
const KE_ADMIN = { koreksi: "/admin?tab=koreksi", pendaftar: "/admin?tab=persetujuan", perkenalan: "/admin?tab=perkenalan", naskah: "/otorisasi#tunggu", klub: "/admin?tab=klub", portal: "/admin?tab=portal" };
const KE_LAIN = { koreksi: "/otorisasi#koreksi", perkenalan: "/otorisasi#perkenalan", naskah: "/otorisasi#tunggu" };
const IK_ANTRE = { koreksi: "ubah", pendaftar: "daftar", perkenalan: "sambung", naskah: "perisai", klub: "petir", portal: "gedung", ajuan_wilayah: "wilayah" };
const IK_TUNGGU = { acara: "tiket", undangan: "surel", suara: "centang", tugas: "daftar" };
const adminPeran = (peran) => peran === "admin" || peran === "super";
/* antrean yang punya halaman tujuan; angka yang tidak bisa dibuka tidak ditampilkan kepada selain admin */
const antreanTampil = (d) => Object.entries(d.antrean || {}).filter(([k]) => adminPeran(d.peran) || KE_LAIN[k]);
const ambilTagihan = () => api("/api/iuran-tagihan").then((x) => x.tagihan, () => []);
const NADA_KTA = { aktif: "jm-pil-ok", segera: "jm-pil-warn", habis: "jm-pil-bad", tertunda: "jm-pil-warn", dicabut: "jm-pil-bad" };
const KELAS_TENGGAT = { kritis: "jm-pil-bad", dekat: "jm-pil-warn", ada: "jm-pil-ok" };

const kartu = ({ ik, judul, isiHtml, href, aksi, kelas = "" }) => { const isi = () => isiHtml; return `<article class="bp-kartu ${esc(kelas)}"><header class="bp-kh"><span class="bp-ik">${ikon(ik, 18)}</span><h3>${esc(judul)}</h3></header><div class="bp-isi">${isi()}</div>${href ? `<a class="bp-taut" href="${esc(href)}">${esc(aksi)}${ikon("panah-kanan", 14)}</a>` : ""}</article>`; };
const angkaHtml = (n, satuan) => `<p class="bp-angka"><b>${esc(n)}</b><span>${esc(satuan)}</span></p>`;

function modul(d, baru, statis) {
  const adm = adminPeran(d.peran), m = [];
  // "Yang menunggu Anda": tiap butir tautan ke tindakannya; tanpa butir kartunya tidak digambar
  const tg = tagihanBuka(statis.tagihan);
  const butir = (ik, label, ket, href, tgl = "") => `<li><a href="${esc(href)}">${ikon(ik, 16)}<span><small>${esc(label)}</small> ${esc(ket)}</span>${tgl ? `<small>${esc(tgl)}</small>` : ""}</a></li>`;
  const tunggu = (d.menunggu || []).map((x) => butir(IK_TUNGGU[x.jenis] || "daftar", t("bp.tunggu." + x.jenis), x.nama, x.tautan, x.tgl ? tanggal(x.tgl) : ""));
  if (tg) tunggu.push(butir("transaksi", t("sy3.iuran." + tg.st), t(tg.jatuhTempo ? "sy3.iuran.tagihan_s" : "sy3.iuran.tagihan_s0", { tahun: tg.tahun, nominal: rupiah(tg.nominal), tgl: tg.jatuhTempo ? tanggal(tg.jatuhTempo) : "" }) + (tg.lain ? " " + t("sy3.iuran.lain", { n: angka(tg.lain) }) : ""), "/kta#tagihan"));
  if (tunggu.length) m.push(kartu({ ik: "jam", judul: t("bp.tunggu.j"), kelas: "bp-lebar", isiHtml: `<ul class="bp-antre">${tunggu.join("")}</ul>` }));
  // keanggotaan: status KTA, atau ajakan mengaitkan kartu. Bukan ke /daftar: akun berperan anggota lahir dari pendaftaran yang disetujui atau dibuat admin
  if (d.kta) {
    const { st, sampai, sisa, nomor } = statusKta(d.kta);
    m.push(kartu({ ik: "kartu", judul: t("bp.kta.j"), href: "/kta", aksi: t("bp.kta.buka"),
      isiHtml: `<p class="bp-baris"><span class="jm-pil ${NADA_KTA[st]}">${esc(t("bp.kta.s." + (st === "segera" && !sisa ? "terakhir" : st), { n: angka(sisa ?? 0) }))}</span></p><p class="bp-ket">${esc(st === "tertunda" ? t("bp.kta.tunggu") : sampai ? t(st === "habis" ? "bp.kta.lewat" : "bp.kta.sampai", { tgl: tanggal(sampai) }) : t("bp.kta.tanpa_batas"))}</p>${nomor ? `<p class="bp-ket">${esc(t("bp.kta.nomor", { nomor }))}</p>` : ""}` }));
  } else if (d.peran === "anggota") {
    m.push(kartu({ ik: "kartu", judul: t("bp.gabung.j"), href: "/kta", aksi: t("bp.gabung.buka"), isiHtml: `<p class="bp-ket">${esc(t("bp.gabung.d"))}</p>` }));
  }
  if (d.tenggat?.length) m.push(kartu({ ik: "palu", judul: t("bp.tenggat.j"), href: "/kalender", aksi: t("bp.tenggat.buka"), kelas: "bp-lebar",
    isiHtml: `<ul class="bp-daftar">${d.tenggat.map((x) => `<li><span class="bp-nama">${esc(x.judul)}</span><span class="jm-pil ${KELAS_TENGGAT[x.kelas] || ""}">${esc(x.sisa <= 0 ? t("bp.tenggat.hari_ini") : t("bp.tenggat.sisa", { n: angka(x.sisa) }))}</span><small>${esc(tanggal(x.tenggat))}</small></li>`).join("")}</ul>` }));
  if (d.perkenalan_masuk > 0) m.push(kartu({ ik: "sambung", judul: t("bp.kenal.j"), href: "/saya#syPerkenalan", aksi: t("bp.kenal.buka"), isiHtml: angkaHtml(angka(d.perkenalan_masuk), t("bp.kenal.u")) + `<p class="bp-ket">${esc(t("bp.kenal.d"))}</p>` }));
  if (d.org?.length) {
    const tahan = d.org.filter((o) => o.status === "tertahan").length;
    m.push(kartu({ ik: "gedung", judul: t("bp.org.j"), href: "/portal", aksi: t("bp.org.buka"),
      isiHtml: angkaHtml(angka(d.org.length), t("bp.org.u")) + `<p class="bp-ket">${esc(tahan ? t("bp.org.tahan", { n: angka(tahan) }) : t("bp.org.d"))} <a href="/pasar-listrik-hijau#klub">${esc(t("bp.org.klub"))}</a></p>` }));
  }
  const antre = antreanTampil(d);
  if (antre.length) {
    const ke = adm ? KE_ADMIN : KE_LAIN;
    m.push(kartu({ ik: "lonceng", judul: t("bp.antre.j"), kelas: "bp-lebar", href: adm ? "/admin" : ["pengurus", "kurator", "wilayah"].includes(d.peran) ? "/otorisasi" : "", aksi: t(adm ? "bp.antre.admin" : "bp.antre.otorisasi"),
      isiHtml: `<ul class="bp-antre">${antre.map(([k, n]) => { const isi = () => `${ikon(IK_ANTRE[k] || "daftar", 16)}<span>${esc(t("bp.antre." + k))}</span><b${n ? "" : ' class="bp-nol"'}>${esc(angka(n))}</b>`; return `<li>${ke[k] ? `<a href="${esc(ke[k])}">${isi()}</a>` : `<span>${isi()}</span>`}</li>`; }).join("")}</ul>` }));
  }
  if (d.statistik) m.push(kartu({ ik: "analisis", judul: t(d.peran === "wilayah" ? "bp.stat.j_wil" : "bp.stat.j"), href: adm ? "/admin?tab=keanggotaan" : "/otorisasi#keanggotaan", aksi: t("bp.stat.buka"),
    isiHtml: d.statistik.aktif === null ? `<p class="bp-angka"><b>${esc(t("kgt.tekan", { k: angka(K_ANON_STAT) }))}</b><span>${esc(t("bp.stat.u"))}</span></p><p class="bp-ket">${esc(t("bp.stat.tekan", { k: angka(K_ANON_STAT) }))}</p>` : angkaHtml(angka(d.statistik.aktif), t("bp.stat.u")) }));
  // kurator, admin, super: selisih rekonsiliasi dan peringatan macet dari potret statis (bukan D1)
  if (statis.rekon) { const r = statis.rekon.ringkasan || {}, n = (r.besar || 0) + (r.belum_dijelaskan || 0); if (n) m.push(kartu({ ik: "banding", judul: t("bp.rekon.j"), href: "/data?tab=rekonsiliasi", aksi: t("bp.rekon.buka"), isiHtml: angkaHtml(angka(r.besar || 0), t("bp.rekon.u")) + `<p class="bp-ket">${esc(t("bp.rekon.d", { n: angka(r.belum_dijelaskan || 0), tgl: tanggal(statis.rekon.dibangun_pada) }))}</p>` })); }
  if (statis.macet) { const k = statis.macet.meta?.kelas || {}, n = (k.waspada || 0) + (k.tinggi || 0) + (k.kritis || 0); if (n) m.push(kartu({ ik: "peringatan", judul: t("bp.macet.j"), href: adm ? "/admin?tab=macet" : "/otorisasi#macet", aksi: t("bp.macet.buka"), isiHtml: angkaHtml(angka(n), t("bp.macet.u")) + `<p class="bp-ket">${esc(t("bp.macet.d", { tgl: tanggal(statis.macet.dibangun_pada) }))}</p>` })); }
  if (baru > 0) m.push(kartu({ ik: "bintang", judul: t("bp.baru.j"), href: "/baru", aksi: t("bp.baru.buka"), isiHtml: angkaHtml(baru >= 99 ? "99+" : angka(baru), t("bp.baru.u")) }));
  return m;
}

/** Cacah hal yang menunggu akun ini, untuk satu baris di beranda. Gagal memuat = 0.
    ponytail: "menunggu" dari server dibatasi tiga per jenis, jadi angkanya batas bawah. */
export async function ringkasMenunggu(saya) {
  if (!saya?.masuk) return { jumlah: 0 };
  const [d, tagihan] = await Promise.all([api("/api/beranda/saya").catch(() => null), ambilTagihan()]);
  if (!d) return { jumlah: 0 };
  return { jumlah: (d.menunggu?.length || 0) + (tagihanBuka(tagihan) ? 1 : 0) + (d.perkenalan_masuk || 0) + antreanTampil(d).reduce((n, [, v]) => n + (Number(v) || 0), 0) };
}

export async function pasangBerandaPeran(wadah, saya) {
  if (!wadah || !saya?.masuk) return;
  if (!document.querySelector('link[href="/inti/beranda_peran.css"]')) document.head.insertAdjacentHTML("beforeend", '<link rel="stylesheet" href="/inti/beranda_peran.css">');
  const ambil = (u) => fetch(u).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const kurasi = ["kurator", "admin", "super"].includes(saya.peran);
  const isi = wadah.querySelector("#bpIsi");
  let d = null, baru, rekon, macet, tagihan;
  const gambar = () => {
    if (!d) return;
    const m = modul(d, baru, { rekon, macet, tagihan });
    wadah.hidden = !m.length;
    if (!m.length) return;
    isi.innerHTML = exHtml({ id: "bp", ikon: "mahkota", topik: t("peran." + d.peran), judulHtml: esc(t("bp.j", { nama: saya.nama })), subHtml: esc(t("bp.sub")), isiHtml: `<div class="bp-kisi">${m.join("")}</div>` });
  };
  // Tempatnya disiapkan sejak awal; KTA dan tagihan hanya tampil di sini, jadi gagal memuat harus terlihat dan bisa diulang.
  const muat = async () => {
    wadah.hidden = false; isi.innerHTML = hantuHtml(3);
    try { [d, baru, rekon, macet, tagihan] = await Promise.all([api("/api/beranda/saya"), jumlahBaru(), kurasi ? ambil("/data/rekonsiliasi.json") : null, kurasi ? ambil("/data/proyek_macet.json") : null, ambilTagihan()]); }
    catch (e) { isi.innerHTML = galatHtml(e.kode || "umum"); return; }
    nanti(gambar);
  };
  isi.addEventListener("click", (e) => { if (e.target.closest("[data-aksi=ulang]")) muat(); });
  document.addEventListener("jm:bahasa", () => nanti(gambar));
  await muat();
}
