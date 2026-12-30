// worker.js (JM-A05): router objek "METODE /path/:id" + penjaga halaman terkunci. Satu try/catch untuk semua galat.
import { rute as ruteSesi } from "./sesi.js";
import { rute as ruteGoogle, googleAktif } from "./google.js";
import { rute as ruteTotp } from "./totp.js";
import { rute as ruteAkun } from "./akun.js";
import { rute as ruteAgenda } from "./agenda.js";
import { rute as ruteRiwayat } from "./riwayat.js";
import { rute as ruteKontenMeti } from "./konten_meti.js";
import { rute as ruteNaskah } from "./naskah.js";
import { rute as ruteSosmed, perbaruiSosmed } from "./sosmed.js";
import { rute as ruteEvent } from "./event.js";
import { rute as ruteDirektori } from "./direktori.js";
import { rute as ruteFoto } from "./foto_berita.js";
import { rute as ruteAdmin } from "./admin.js";
import { rute as ruteLangganan } from "./langganan.js";
import { rute as ruteKelayakan } from "./kelayakan.js";
import { rute as rutePustaka } from "./pustaka.js";
import { rute as ruteMetiWilayah, namaProvinsi } from "./meti_wilayah.js";
import { rute as rutePesan } from "./pesan.js";
import { rute as ruteProfilAkun } from "./profil_akun.js";
import { rute as ruteKta } from "./kta.js";
import { rute as ruteIkuti, catatStatusRegulasi } from "./ikuti.js";
import { rute as rutePortal } from "./portal.js";
import { rute as ruteWilayahKelola } from "./wilayah_kelola.js";
import { rute as ruteWilayahAdmin } from "./wilayah_admin.js";
import { rute as ruteWilayahLengkap } from "./wilayah_lengkap.js";
import { rute as ruteDaftar } from "./daftar.js";
import { rute as ruteKonsultasi } from "./konsultasi.js";
import { rute as ruteRoadmap } from "./roadmap.js";
import { rute as ruteKerja } from "./kerja.js";
import { rute as ruteSurel } from "./surel.js";
import { rute as ruteHukum } from "./hukum.js";
import { tujuanAlihTek } from "./alih_tek.js";
import { rute as ruteTanya } from "./tanya.js";
import { rute as ruteWa } from "./wa.js";
import { rute as ruteKeyakinan } from "./keyakinan.js";
import { rute as ruteSurvei } from "./survei.js";
import { rute as ruteAkademi } from "./akademi.js";
import { rute as ruteKiriman } from "./kiriman.js";
import { rute as ruteJejaring } from "./jejaring.js";
import { rute as ruteIuran } from "./iuran.js";
import { rute as ruteOrgPengguna } from "./org_pengguna.js";
import { rute as rutePerkenalan } from "./perkenalan.js";
import { rute as ruteStatistikAnggota } from "./statistik_anggota.js";
import { rute as ruteMacet } from "./macet.js";
import { rute as ruteSikap } from "./sikap.js";
import { rute as ruteKlub } from "./klub.js";
import { rute as ruteSetoran } from "./setoran.js";
import { rute as ruteHalamanLembaga } from "./halaman_lembaga.js";
import { rute as ruteSurat } from "./surat.js";
import { rute as ruteDiskusi } from "./diskusi.js";
import { rute as rutePengumuman } from "./pengumuman.js";
import { rute as ruteSuara } from "./suara.js";
import { rute as ruteRuangKerja } from "./ruang_kerja.js";
import { rute as ruteSaran } from "./saran.js";
import { rute as ruteTrafik } from "./trafik.js";
import { rute as rutePokja } from "./pokja.js";
import { rute as ruteKas } from "./kas.js";
import { rute as ruteAcaraMateri } from "./acara_materi.js";
import { rute as ruteDirektoriAnggota } from "./direktori_anggota.js";
import { rute as ruteEventUsul } from "./event_usul.js";
import { rute as ruteIuranIngat } from "./iuran_ingat.js";
import { rute as ruteBeranda } from "./beranda_saya.js";
import { rute as ruteRilis } from "./rilis.js";
import { rute as ruteTulisan } from "./tulisan.js";
import { rute as ruteIsian } from "./isian.js";
import { rute as ruteSponsor } from "./sponsor.js";
import { rute as rutePersuratan } from "./persuratan.js";
import { rute as ruteUnit } from "./unit.js";
import { rute as ruteProker } from "./proker.js";
import { rute as ruteTindakLanjut } from "./tindak_lanjut.js";
import { rute as ruteAdart } from "./adart.js";
import { rute as ruteKalenderGabungan } from "./kalender_gabungan.js";
import { rute as ruteAnggotaBasis } from "./anggota_basis.js";
import { rute as ruteAnggotaLayanan } from "./anggota_layanan.js";
import { rute as ruteArsip } from "./arsip.js";
import { rute as ruteKotakAman, sapuKotakAman } from "./kotak_aman.js";
import { rute as ruteNaskahKebijakan } from "./naskah_kebijakan.js";
import { rute as ruteMitra } from "./mitra.js";
import { rute as ruteGaleriAlbum } from "./galeri_album.js";
import { rute as ruteRuangAcara } from "./ruang_acara.js";
import { rute as ruteAcaraSponsor } from "./acara_sponsor.js";
import { rute as ruteIklan } from "./iklan.js";
import { rute as ruteBacaArtikel } from "./baca_artikel.js";
import { jalankanPengingatAcara, rute as rutePengingat } from "./pengingat.js";
import { BERKAS_SAJI, sajiData } from "./isian_saji.js";
import { jalankanKabar, rute as ruteKabarLangsung } from "./kabar_langsung.js";
import { icsLengkap } from "./kalender_ics.js";
import { rute as ruteSurelKeluar, jalankanPengingat, buletinTerjadwal } from "./surel_keluar.js";
import { catatHit, perbaruiRentang } from "./lalin.js";
import { rute as rutePantau, catatTugas } from "./kesehatan.js";
import { rute as ruteSekretariat } from "./sekretariat.js";
import { rute as rutePengurus } from "./pengurus.js";
import * as hak from "./hak.js";
import { halamanProfil } from "./profil.js";
import { halamanSiaran } from "./siaran.js";
import { halamanOg, sisipOg } from "./og.js";
import { halamanSematan } from "./sematan.js";
import { AKUN_BACA, galatSementara, halamanGangguan, jagaSah, kukiJaga, navigasi, TERTUTUP_DARURAT } from "./tahan.js";
import { bacaCookie, bacaPotret, gagal, gantiJudul, halamanHtml, json, NAMA_TEKNOLOGI, peringatSalt, PRIVAT, sha } from "./util.js";

const rutePemilik = {
  // Publik; satu SELECT 1 lewat hak.js.
  // Tautan langganan kalender bertoken per akun (Google Calendar tak membawa cookie).
  "GET /api/kalender/tautan": async (req, env, ctx, { akun }) => {
    if (!akun) return gagal("belum_masuk");
    const t = await tokenIcs(env, akun.id, (await hak.sistem.icsVersi(env, akun.id)) || 0);
    if (!t) return gagal("layanan");
    return json({ url: new URL("/kalender.ics?t=" + t, req.url).href }, 200, { "cache-control": "private, no-store" });
  },
  // Cabut semua tautan kalender lama akun sendiri dan terbitkan yang baru. Gerbang: sesi (baris pertama), CSRF oleh router.
  "POST /api/kalender/tautan/cabut": async (req, env, ctx, { akun }) => {
    if (!akun) return gagal("belum_masuk");
    const v = await hak.icsCabut(env, akun);
    const t = await tokenIcs(env, akun.id, v || 0);
    if (!t) return gagal("layanan");
    return json({ url: new URL("/kalender.ics?t=" + t, req.url).href }, 200, { "cache-control": "private, no-store" });
  },
  "GET /api/status": async (req, env) => {
    const db = await hak.ping(env).then(() => "ok", () => "galat");
    // tugas_sehat false = ada tugas harian yang tidak sukses lebih dari 36 jam (dibaca .github/workflows/pantau.yml); gagal baca = null.
    const t = await hak.tugasHarianSukses(env).catch(() => null);
    return json({ versi: env.CF_VERSION_METADATA?.id || env.VERSI || "dev", db, google: googleAktif(env), tugas_terakhir: t, tugas_sehat: t === null || Date.now() / 1000 - t <= 36 * 3600 }, db === "ok" ? 200 : 503, { "cache-control": "no-store" });
  },
};

// Tabel rute dikompilasi sekali: { metode, bagian[], fn }.
const DAFTAR = Object.entries({ ...rutePersuratan, ...ruteSekretariat, ...rutePengurus, ...ruteIklan, ...ruteBacaArtikel, ...ruteSesi, ...ruteGoogle, ...ruteTotp, ...ruteAkun, ...ruteAgenda, ...ruteRiwayat, ...ruteKontenMeti, ...ruteNaskah, ...ruteSosmed, ...ruteKabarLangsung, ...ruteEvent, ...ruteDirektori, ...ruteFoto, ...ruteAdmin, ...ruteLangganan, ...ruteKelayakan, ...rutePustaka, ...ruteKta, ...ruteMetiWilayah, ...rutePesan, ...ruteProfilAkun, ...ruteIkuti, ...rutePortal, ...ruteWilayahKelola, ...ruteWilayahAdmin, ...ruteWilayahLengkap, ...ruteKonsultasi, ...ruteRoadmap, ...ruteKerja, ...ruteSurel, ...ruteHukum, ...ruteTanya, ...ruteWa, ...ruteKeyakinan, ...ruteSurvei, ...ruteAkademi, ...ruteKiriman, ...ruteJejaring, ...ruteIuran, ...ruteOrgPengguna, ...rutePerkenalan, ...ruteStatistikAnggota, ...ruteMacet, ...ruteSikap, ...ruteKlub, ...ruteSetoran, ...ruteHalamanLembaga, ...ruteSurat, ...ruteDiskusi, ...rutePengumuman, ...ruteSuara, ...ruteRuangKerja, ...ruteSaran, ...ruteTrafik, ...rutePokja, ...ruteKas, ...ruteAcaraMateri, ...ruteDirektoriAnggota, ...ruteEventUsul, ...ruteIuranIngat, ...ruteBeranda, ...ruteRilis, ...ruteTulisan, ...ruteIsian, ...ruteSponsor, ...ruteUnit, ...ruteProker, ...ruteTindakLanjut, ...ruteAdart, ...ruteKalenderGabungan, ...ruteAnggotaBasis, ...ruteAnggotaLayanan, ...ruteArsip, ...ruteKotakAman, ...ruteNaskahKebijakan, ...ruteMitra, ...ruteGaleriAlbum, ...ruteRuangAcara, ...ruteAcaraSponsor, ...rutePengingat, ...ruteSurelKeluar, ...ruteDaftar, ...rutePantau, ...rutePemilik }).map(([k, fn]) => {
  const [metode, jalur] = k.split(" ");
  return { metode, bagian: jalur.split("/").slice(1), fn };
});

function cocok(r, bagian) {
  if (r.bagian.length !== bagian.length) return null;
  const params = {};
  for (let i = 0; i < bagian.length; i++) {
    if (r.bagian[i][0] === ":") {
      try { params[r.bagian[i].slice(1)] = decodeURIComponent(bagian[i]); } catch { return null; }
    }
    else if (r.bagian[i] !== bagian[i]) return null;
  }
  return params;
}

const heksa = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const kunciIcs = (env) => {
  const r = env.ICS_RAHASIA || env.IP_SALT;
  peringatSalt("ICS_RAHASIA", env, r);
  return r ? crypto.subtle.importKey("raw", new TextEncoder().encode("ics|" + r), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]) : null;
};
// Versi 0 = format lama id.hmac(ics:id) (langganan beredar tetap sah); versi >= 1 = id.versi.hmac(ics:id:versi). Cabut menaikkan versi.
async function tokenIcs(env, id, versi = 0) {
  const k = kunciIcs(env);
  if (!k) return null;
  const mac = heksa(await crypto.subtle.sign("HMAC", await k, new TextEncoder().encode(versi ? `ics:${id}:${versi}` : "ics:" + id)));
  return versi ? `${id}.${versi}.${mac}` : `${id}.${mac}`;
}
// Token sah = HMAC cocok DAN akun aktif DAN versi token = versi akun (nonaktifkan atau cabut = tautan mati).
async function icsSah(env, t) {
  const m = (t || "").match(/^(\d{1,12})(?:\.(\d{1,7}))?\.[0-9a-f]{64}$/);
  if (!m) return false;
  try {
    const versi = Number(m[2] || 0);
    if (m[2] !== undefined && versi < 1) return false;
    const benar = await tokenIcs(env, m[1], versi);
    if (!benar || benar.length !== t.length) return false;
    let d = 0;
    for (let i = 0; i < t.length; i++) d |= benar.charCodeAt(i) ^ t.charCodeAt(i);
    return d === 0 && (await hak.sistem.icsVersi(env, Number(m[1]))) === versi;
  } catch { return false; }
}

// Seluruh situs di balik login (KEPUTUSAN 7 Nov 2026): hanya alur masuk, aset yang dibutuhkannya, dan API masuk yang terbuka.
const PUBLIK = /^\/(index\.html|beranda\.(js|css))?$|^\/data\/(beranda|beranda_peta|angka_kunci)\.json$|^\/spekulasi\.json$|^\/a\/[\w.-]+$|^\/((masuk|aktivasi|ganti-sandi|404)(\.html)?|masuk\.js|kta_v\.js|sertifikat_v\.js|surat_v\.js|surat\/v\/[0-9a-f]{32}|kta\.css|tema\.js|i18n\.js|404\.js|langganan(\.html|\.js|\.css)?|sponsor(\.html|\.js|\.css)?|daftar(\.html|\.js|\.css)?|daftar\/lacak(\/[0-9a-f]{64})?|berhenti|favicon[^/]*|robots\.txt)$|^\/inti\/[^/]+\.(css|js)$|^\/i18n\/|^\/img\/(logo|ikon)[^/]*$|^\/img\/logo\/meti(-vertikal-611)?\.png$|^\/img\/logo\/(org|mitra)\/[a-z0-9._-]+\.(png|webp|svg|jpg)$|^\/img\/mitra\/[a-z0-9._-]+\.(png|webp|svg|jpg)$|^\/img\/bendera\/(id|gb|us|cn)\.svg$|^\/img\/beranda\/[^/]+\.webp$|^\/fonts\/|^\/kta\/v\/\d{1,9}\.[0-9a-f]{32}$|^\/sertifikat\/[va]\/\d{1,9}\.[0-9a-f]{32}$|^\/data\/keanggotaan\.json$/;
// /api/langganan(/berhenti): ajakan publik newsletter (K19 turunan); rute lain di langganan.js tetap menagih sesi lewat perlu().
const API_PUBLIK = new Set(["/api/masuk", "/api/masuk/totp", "/api/masuk/google", "/api/masuk/google/kembali", "/api/keluar", "/api/status", "/api/aktivasi", "/api/saya", "/api/langganan", "/api/langganan/berhenti",
  // Pendaftaran anggota mandiri (8 Nov 2026): tamu boleh mendaftar, melacak lewat token (di badan), dan mengunggah bukti iuran.
  "/api/daftar", "/api/daftar/undangan", "/api/aktivasi/dibuka", "/api/daftar/foto", "/api/daftar/lacak", "/api/daftar/bukti", "/api/daftar/bayar-online", "/api/daftar/midtrans/notifikasi",
  // Halaman sponsor (SISTEM-ISIAN I-9): tamu hanya menerima yang terbit dan mengirim minat; berkasnya lewat API_SPONSOR_PUBLIK.
  "/api/sponsor", "/api/sponsor/minat",
  // Bot WhatsApp: tanpa sesi, dijaga secret WA_RAHASIA dan batas laju di src/wa.js.
  "/api/wa/tanya", "/api/wa/pengumuman", "/api/wa/pengingat"]);

// Verifikasi KTA publik (token HMAC di jalur; salah = 404 seragam): satu-satunya rute data terbuka selain alur masuk.
const API_KTA_PUBLIK = /^\/api\/((kta\/verifikasi|event\/sertifikat|akademi\/sertifikat)\/[^/]+|surat-verifikasi\/[^/]+|pengingat\/ics\/[0-9a-f]{64}\.ics)$/; // + verifikasi sertifikat acara dan akademi: token rusak tetap 404 seragam (bukan 401), jadi segmen terakhir tidak dipersempit di sini; rute bertuan tetap ditagih perlu(). Langganan kalender pribadi: token rahasia di jalur.
const API_SPONSOR_PUBLIK = /^\/api\/sponsor\/(proposal|logo)\/\d{1,12}$/; // berkas milik acara atau logo yang terbit; selain itu 404
const TULIS = new Set(["POST", "PATCH", "PUT", "DELETE"]);
const RE_TOKEN = /^[0-9a-f]{64}$/;
const BOLEH_WAJIB_GANTI = new Set(["/api/ganti-sandi", "/api/keluar", "/api/saya", "/api/status"]);

// CSRF (R10 §2.2): header x-pb wajib; Sec-Fetch-Site harus same-origin bila ada; Origin harus sama bila ada;
// tanpa keduanya = tolak.
export function csrfSah(req, url) {
  if (req.headers.get("x-pb") !== "1") return false;
  const sfs = req.headers.get("sec-fetch-site"), origin = req.headers.get("origin");
  if (sfs && sfs !== "same-origin") return false;
  if (origin) return origin === url.origin;
  return sfs === "same-origin";
}

// sendBeacon tak bisa memasang x-pb: rute statistik publik cukup dengan asal sama-situs.
const asalSama = (req, url) => req.headers.get("origin") === url.origin || req.headers.get("sec-fetch-site") === "same-origin";

export { bacaCookie };

// Sesi tak sah, akun nonaktif, peran tak dikenal, atau galat baca = tamu (tidak pernah fail-open ke hak lebih).
export async function muatSesi(req, env) {
  const token = bacaCookie(req);
  if (!token || !RE_TOKEN.test(token)) return { sesi: null, akun: null };
  const idHash = await sha(token);
  try {
    const s = await hak.bacaSesiTahan(env, idHash);
    if (!s || s.status !== "aktif" || s.sampai <= Date.now() / 1000) return { sesi: null, akun: null };
    return { sesi: { idHash, sampai: s.sampai }, akun: {
      id: s.akun_id ?? s.id, peran: s.peran, nama: s.nama, bahasa: s.bahasa, cakupan_prov: s.cakupan_prov ?? null,
      wajib_ganti: !!s.wajib_ganti, surel: s.surel,
    } };
  } catch (e) {
    // D1 mati bukan berarti sesi habis: tidak ada hak yang diberikan, tetapi orangnya juga tidak dikeluarkan (src/tahan.js).
    console.error("sesi: D1 galat", e?.message);
    return { sesi: null, akun: null, gangguan: true, baca: await jagaSah(env, req, idHash).catch(() => false) };
  }
}

const TERKUNCI = [
  { re: /^\/direktori\/?$/, aset: "/direktori", peran: null, ke: "/direktori" },
  { re: /^\/admin(\/.*)?$/, aset: "/admin", peran: ["admin", "super"], ke: "/admin" },
];
const NAMA_BIDANG = { organisasi: "Organisasi & antarlembaga", advokasi: "Advokasi & regulasi", sdm: "SDM & sertifikasi", pendanaan: "Pendanaan & investasi", umkm: "UMKM & koperasi", esg: "ESG", komunikasi: "Komunikasi publik", internasional: "Kerja sama internasional", data: "Data & digital", institute: "METI Institute", "energi-muda": "METI Energi Muda", wilayah: "METI Wilayah", sdu: "Strategic Delivery Unit", "dewan-pakar": "Dewan Pakar", komite: "Komite" };
const TIDAK_ADA = () => new Response("Tidak ditemukan", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
/* profil atau halaman yang alamatnya sah tetapi isinya tidak ada: halaman 404 situs, bukan teks polos */
async function tidakAdaHalaman(env, url) {
  const r = await env.ASSETS.fetch(new Request(new URL("/404", url)));
  if (!r.ok && r.status !== 404) return TIDAK_ADA();
  const h = new Headers(r.headers); h.set("cache-control", "no-store"); h.delete("etag");
  return new Response(r.body, { status: 404, headers: h });
}
const LANGSUNG_404 = /^\/(direktori|admin)\.html$/;
// Halaman yang digabung (Peluang+Kelayakan, Kalender+Event, Galeri+Video+Podcast): tautan lama dialihkan 301 ke tab barunya, query dipertahankan.
// Tujuan ?tab= (bukan #) dipakai bila halaman lama punya jangkar sendiri (#lahan, #<besaran>): peramban membawanya ke alamat baru.
const ALIH_GABUNG = { "/kelayakan": "/investasi#hitung", "/event": "/kalender#daftar", "/video": "/galeri#video", "/podcast": "/galeri#sosmed", "/tender": "/lelang#putaran", "/data/tender.json": "/data/lelang.json", "/psn": "/program#psn", "/hukum": "/regulasi#hukum", "/pelacak-proyek": "/proyek#terpadu", "/proyek-besar": "/proyek#besar", "/proyek-berhenti": "/proyek#henti", "/energi-baru": "/transisi-pltu?tab=enb", "/transisi": "/target#transisi", "/strategi": "/target#strategi", "/rapor": "/target#rapor", "/ringkasan": "/insight#ringkasan", "/rantai": "/rantai-global?tab=tkdn", "/akademi": "/panduan#akademi", "/istilah": "/panduan#istilah", "/peluang": "/investasi#peluang", "/model-keuangan": "/investasi#model", "/keuangan-hijau": "/investasi#pembiayaan", "/harga-komponen": "/investasi#harga-komponen", "/biaya-listrik": "/investasi#biaya", "/lokasi-hijau": "/cek-lokasi#kawasan-hijau", "/indeks-keyakinan": "/indeks?tab=keyakinan", "/asean": "/banding?tab=asean", "/lembar": "/data?tab=lembar", "/rekonsiliasi": "/data?tab=rekonsiliasi", "/izin-kontrak": "/perizinan?tab=izin", "/kuadran": "/sektor?tab=kuadran", "/pelacak": "/teknologi?tab=pelacak", "/diikuti": "/saya#diikuti", "/pokja": "/ruang-kerja#pokja" };

function halamanPrivat(res) {
  const r = new Response(res.body, res);
  r.headers.set("cache-control", "private, no-store");
  r.headers.set("vary", "Cookie");
  r.headers.set("x-robots-tag", "noindex, nofollow");
  return r;
}

// Peta id->nama per isolat per potret (dibangun sekali lewat bacaPotret); halaman detail hanya butuh <title>, jangan parse ulang potret besar tiap permintaan.
const PETA_NAMA = new WeakMap(); // kunci ASSETS: isolat produksi punya satu, uji dengan env berbeda tak saling bocor
function petaNama(env, url, potret, kunci, nama) {
  let per = PETA_NAMA.get(env.ASSETS);
  if (!per) PETA_NAMA.set(env.ASSETS, (per = new Map()));
  if (!per.has(potret)) {
    const p = bacaPotret(env, url, potret).then((d) => new Map((d?.baris || []).map((b) => [b[kunci], nama(b)]).filter(([k, n]) => k && n)));
    per.set(potret, p);
    p.then((m) => { if (!m.size) per.delete(potret); }, () => per.delete(potret)); // kosong/galat tak di-cache
  }
  return per.get(potret);
}
const namaStr = (b) => (typeof b.nama === "string" ? b.nama : b.nama?.id) || null;

// /video/<id>: halaman yang sama, judul <title> diisi dari data (SSR judul); id tak dikenal tetap 200 agar klien menampilkan keadaan kosong.
async function halamanVideo(req, env, url, id) {
  const res = await env.ASSETS.fetch(new Request(new URL("/video_detail", url), req));
  if (!res.ok || req.method === "HEAD") return res;
  let judul = null;
  for (const n of ["video_kanal", "video"]) {
    judul = (await petaNama(env, url, n, "id", (v) => v.judul)).get(id);
    if (judul) break;
  }
  const aman = String(judul || "").slice(0, 140);
  return halamanHtml(gantiJudul(await res.text(), aman ? aman + " | Video METI" : "Video | Direktori METI"), res);
}

async function halaman(req, env, url, akun, ctx) {
  const path = url.pathname;
  if (LANGSUNG_404.test(path)) return TIDAK_ADA();
  // Kartu bagikan: terbuka untuk perayap (hanya angka ringkas publik), dilayani sebelum gerbang masuk.
  if (path.startsWith("/og/")) return halamanOg(req, env, url);
  // Sematan <iframe>: satu-satunya rute yang boleh dibingkai (src/sematan.js); hanya angka ringkas publik.
  if (path.startsWith("/sematan/")) return halamanSematan(req, env, url);
  // kalender.ics = berkas statis + tenggat konsultasi terbit dari D1 (fitur 84). Sesi sah atau token ics sah (token lama tetap sah); akun nonaktif tak lolos keduanya.
  if (path === "/kalender.ics" && (req.method === "GET" || req.method === "HEAD") && (akun || (await icsSah(env, url.searchParams.get("t"))))) return halamanPrivat(await icsLengkap(env, req, url));
  if (!akun && !PUBLIK.test(path)) {
    if (path === "/kalender.ics") return gagal("belum_masuk", 401, PRIVAT);
    return new Response(null, { status: 302, headers: { location: "/masuk?ke=" + encodeURIComponent(path + url.search), ...PRIVAT,
      ...(/(?:^|;\s*)sesi=\w/.test(req.headers.get("cookie") || "") && { "clear-site-data": '"cache"' }) } });
  }
  if (req.method === "GET" || req.method === "HEAD") {
    const ke = tujuanAlihTek(url);
    if (ke) return new Response(null, { status: 301, headers: { location: ke } });
  }
  if (ALIH_GABUNG[path] && (req.method === "GET" || req.method === "HEAD")) {
    const [dasar, hash] = ALIH_GABUNG[path].split("#"), [ke, qsBaru = ""] = dasar.split("?");
    const q = new URLSearchParams(url.search); for (const [k, v] of new URLSearchParams(qsBaru)) q.set(k, v);
    if (path === "/kuadran" && q.has("id")) { q.set("pemain", q.get("id")); q.delete("id"); } // ?id= di /sektor berarti satu sektor
    return new Response(null, { status: 301, headers: { location: ke + (q.size ? "?" + q : "") + (hash ? "#" + hash : "") } });
  }
  // /sektor?id=<id> (rincian satu sektor) dialihkan ke /direktori; /sektor tanpa id tetap peta sektor.
  if (path === "/sektor" && url.searchParams.has("id") && (req.method === "GET" || req.method === "HEAD")) return new Response(null, { status: 301, headers: { location: "/direktori?sektor=" + encodeURIComponent(url.searchParams.get("id")) } });
  for (const k of TERKUNCI) {
    if (!k.re.test(path)) continue;
    if (k.peran && !k.peran.includes(akun.peran)) return halamanPrivat(new Response("Dilarang", { status: 403, headers: { "content-type": "text/plain; charset=utf-8" } }));
    return halamanPrivat(await env.ASSETS.fetch(new Request(new URL(k.aset, url), req)));
  }
  let m;
  if ((m = path.match(/^\/([op])\/([^/]+)$/)) && (req.method === "GET" || req.method === "HEAD")) {
    return (await halamanProfil(req, env, url, m[1], m[2])) ?? tidakAdaHalaman(env, url);
  }
  // Tautan berhenti newsletter (terbuka, bertoken di query): halaman yang sama dengan /langganan, mode dipilih skrip dari jalurnya.
  // Token lacak hidup di fragmen (/daftar/lacak#<token>), tidak pernah dikirim ke server. Rute lama bertoken di jalur dialihkan ke versi fragmen.
  if (path === "/daftar/lacak") return halamanPrivat(await env.ASSETS.fetch(new Request(new URL("/daftar", url), { method: req.method })));
  if ((m = path.match(/^\/daftar\/lacak\/([0-9a-f]{64})$/))) return new Response(null, { status: 302, headers: { location: "/daftar/lacak#" + m[1], "referrer-policy": "no-referrer", ...PRIVAT } });
  if (path === "/berhenti") return halamanPrivat(await env.ASSETS.fetch(new Request(new URL("/langganan", url), { method: req.method })));
  if (/^\/sertifikat\/[va]\/\d{1,9}\.[0-9a-f]{32}$/.test(path) && (req.method === "GET" || req.method === "HEAD")) return halamanPrivat(await env.ASSETS.fetch(new Request(new URL("/sertifikat_v", url), { method: req.method })));
  if (/^\/surat\/v\/[0-9a-f]{32}$/.test(path) && (req.method === "GET" || req.method === "HEAD")) return halamanPrivat(await env.ASSETS.fetch(new Request(new URL("/surat_v", url), { method: req.method })));
  if (/^\/kta\/v\/\d{1,9}\.[0-9a-f]{32}$/.test(path) && (req.method === "GET" || req.method === "HEAD")) return halamanPrivat(await env.ASSETS.fetch(new Request(new URL("/kta_v", url), { method: req.method })));
  if ((m = path.match(/^\/siaran-pers\/([^/]+)$/)) && (req.method === "GET" || req.method === "HEAD")) {
    return (await halamanSiaran(req, env, url, m[1])) ?? tidakAdaHalaman(env, url);
  }
  // /meti-wilayah/<kode BPS>: halaman yang sama dengan /meti-wilayah, judul diisi dari katalog (SSR judul); kode tak dikenal = 404.
  if ((m = path.match(/^\/meti-wilayah\/(\d{2})\/kelola$/)) && namaProvinsi(m[1])) return halamanPrivat(await env.ASSETS.fetch(new Request(new URL("/meti-wilayah-kelola", url), req)));
  if ((m = path.match(/^\/meti-wilayah\/([^/]+)$/))) {
    const nama = namaProvinsi(m[1]);
    if (!nama) return tidakAdaHalaman(env, url);
    const res = await env.ASSETS.fetch(new Request(new URL("/meti-wilayah", url), req));
    if (!res.ok || req.method === "HEAD") return res;
    return halamanPrivat(halamanHtml(gantiJudul(await res.text(), `METI Wilayah ${nama} | Direktori METI`), res));
  }
  if ((m = path.match(/^\/wilayah\/([^/]+)$/))) {
    if (!/^\d{2}$/.test(m[1])) return tidakAdaHalaman(env, url);
    return env.ASSETS.fetch(new Request(new URL("/wilayah", url), req));
  }
  // Naskah kebijakan: /pustaka/kebijakan/<id> memakai cangkang statis; isi dan hak dari /api/naskah-kebijakan/<id> (belum berizin = keadaan "tidak ada" di layar).
  if ((m = path.match(/^\/pustaka\/kebijakan\/\d{1,12}$/))) return halamanPrivat(await env.ASSETS.fetch(new Request(new URL("/pustaka_kebijakan", url), req)));
  if ((m = path.match(/^\/event\/([a-z0-9][a-z0-9-]{0,78})$/))) return env.ASSETS.fetch(new Request(new URL("/event_detail", url), req));
  if ((m = path.match(/^\/video\/([\w-]{11})$/))) return halamanVideo(req, env, url, m[1]);
  // Media: /media/tulis (penyunting) dan /media/<slug> (baca) memakai cangkang statis.
  if ((m = path.match(/^\/media\/([a-z0-9-]{3,100})$/))) return halamanPrivat(await env.ASSETS.fetch(new Request(new URL(m[1] === "tulis" ? "/media_tulis" : "/media_baca", url), req)));
  // Profil anggota lain: cangkang statis /anggota (public/anggota.html); data dari /api/profil/<id> menurut privasi.
  if ((m = path.match(/^\/anggota\/\d{1,12}$/))) return halamanPrivat(await env.ASSETS.fetch(new Request(new URL("/anggota", url), req)));
  // Ruang acara: /acara/<kode> dan /acara/<kode>/hadir memakai cangkang statis /acara; isi dan hak dari /api/acara-ruang/<kode> (kode tak dikenal atau tertutup = keadaan "tidak ada" di layar).
  if ((m = path.match(/^\/acara\/[a-z0-9-]{2,60}(\/hadir)?$/))) return halamanPrivat(await env.ASSETS.fetch(new Request(new URL("/acara", url), req)));
  if ((m = path.match(/^\/(event|video)\/.+$/))) return tidakAdaHalaman(env, url);
  if ((m = path.match(/^\/alat-3d\/denah\/([a-z0-9-]{1,60})$/)) && (req.method === "GET" || req.method === "HEAD")) return halamanAlat(req, env, url, m[1], "alat_denah");
  if ((m = path.match(/^\/alat-3d\/([a-z0-9-]{1,60})$/)) && (req.method === "GET" || req.method === "HEAD")) return halamanAlat(req, env, url, m[1]);
  if ((m = path.match(/^\/teknologi\/([^/]+)$/))) {
    const nama = NAMA_TEKNOLOGI[m[1]];
    if (!nama) return tidakAdaHalaman(env, url);
    const res = await env.ASSETS.fetch(new Request(new URL("/teknologi", url), req));
    if (!res.ok || req.method === "HEAD") return res;
    return halamanHtml(gantiJudul(await res.text(), `${nama} | Direktori METI`), res);
  }
  // Ruang bidang METI (menu Bidang): satu cangkang statis /bidang, isi dari public/bidang.js menurut slug.
  if ((m = path.match(/^\/bidang\/([a-z-]{2,20})$/))) {
    const nama = NAMA_BIDANG[m[1]];
    if (!nama) return tidakAdaHalaman(env, url);
    const res = await env.ASSETS.fetch(new Request(new URL("/bidang", url), req));
    if (!res.ok || req.method === "HEAD") return res;
    return halamanHtml(gantiJudul(await res.text(), `${nama} | Direktori METI`), res);
  }
  if ((m = path.match(/^\/program\/([a-z0-9-]{1,40})$/)) && (req.method === "GET" || req.method === "HEAD")) return halamanProgram(req, env, url, m[1]);
  // /sistem/<id> dan /kawasan/<id>: cangkang statis, <title> diisi dari potret; id tak dikenal = 404.
  if ((m = path.match(/^\/(sistem|kawasan)\/([a-z0-9_.-]{1,80})$/)) && (req.method === "GET" || req.method === "HEAD")) return halamanSistemKawasan(req, env, url, m[1], m[2]);
  // Data yang menerima isian (0092): digabung dengan isian terbit dan tidak pernah immutable.
  if ((m = path.match(/^\/data\/([\w/-]+)\.json$/)) && BERKAS_SAJI.has(m[1]) && (req.method === "GET" || req.method === "HEAD")) return sajiData(req, env, ctx, url, m[1]);
  const aset = await env.ASSETS.fetch(req);
  // /a/* disimpan peramban setahun (_headers); saat versi berganti, berkas yang belum atau sudah tidak ada jangan ikut tersimpan sebagai 404
  if (path.startsWith("/a/") && !aset.ok && aset.status !== 304) { const h = new Headers(aset.headers); h.set("Cache-Control", "no-store"); return new Response(aset.body, { status: aset.status, headers: h }); }
  // Data beralamat versi (?v= dipasang hasil terbit) tidak pernah berubah isi: simpan 30 hari di peramban ini saja; keluar akun membersihkannya (clear-site-data di /api/keluar), begitu juga sesi yang dicabut. Data orang dan lembaga cukup sehari, sebab sesi yang habis sendiri tidak meninggalkan tanda.
  if (aset.ok && /^\/(data|geo)\//.test(path) && /^[0-9a-f]{10}$/.test(url.searchParams.get("v") || "")) { const r = new Response(aset.body, aset); r.headers.set("cache-control", `private, max-age=${/\/(orang|organisasi|pengurus|pakar)[\w.-]*\.json$|\/cari\/(orang|org|pakar)/.test(path) ? 86400 : 2592000}, immutable`); return r; }
  return aset;
}

// /sistem/<id> (sistem_pln.json) dan /kawasan/<id> (kawasan_industri.json): judul dari potret, kode tak dikenal = 404.
export async function halamanSistemKawasan(req, env, url, jenis, id) {
  let nama = null;
  try {
    nama = (await petaNama(env, url, jenis === "sistem" ? "sistem_pln" : "kawasan_industri", "id", namaStr)).get(id) ?? null;
  } catch { nama = null; }
  if (!nama) return tidakAdaHalaman(env, url);
  const res = await env.ASSETS.fetch(new Request(new URL("/" + jenis, url), req));
  if (!res.ok || req.method === "HEAD") return res;
  return halamanHtml(gantiJudul(await res.text(), `${String(nama).slice(0, 140)} | ${jenis === "sistem" ? "Sistem kelistrikan PLN" : "Kawasan industri dan KEK"} | Direktori METI`), res);
}

// /alat-3d/<id> dan /alat-3d/denah/<id>: cangkang /alat-3d, <title> diisi dari data/alat.json atau alat_denah.json; id tak dikenal = 404.
export async function halamanAlat(req, env, url, id, potret = "alat") {
  const nama = (await petaNama(env, url, potret, "id", (b) => b.nama?.id)).get(id);
  if (!nama) return tidakAdaHalaman(env, url);
  const res = await env.ASSETS.fetch(new Request(new URL("/alat-3d", url), req));
  if (!res.ok || req.method === "HEAD") return res;
  return halamanHtml(gantiJudul(await res.text(), `${nama} | Direktori METI`), res);
}

// /program/<kode>: cangkang /program, <title> diisi dari potret program_analisis (SSR judul); kode tak dikenal = 404.
export async function halamanProgram(req, env, url, kode) {
  let nama = null;
  nama = (await petaNama(env, url, "program_analisis", "kode", (g) => g.nama?.id)).get(kode) ?? null;
  if (!nama) return tidakAdaHalaman(env, url);
  const res = await env.ASSETS.fetch(new Request(new URL("/program", url), req));
  if (!res.ok || req.method === "HEAD") return res;
  return halamanHtml(gantiJudul(await res.text(), `${String(nama).slice(0, 140)} | Program energi METI`), res);
}

async function api(req, env, ctx, url) {
  const bagian = url.pathname.split("/").slice(1);
  let params = null, ada = null, metodeLain = false;
  for (const r of DAFTAR) {
    const p = cocok(r, bagian);
    if (!p) continue;
    if (r.metode === req.method) { ada = r; params = p; break; }
    metodeLain = true;
  }
  if (!ada) return metodeLain ? gagal("metode") : gagal("tidak_ditemukan");
  if (TULIS.has(req.method) && !(["/api/statistik", "/api/trafik"].includes(url.pathname) ? asalSama(req, url) : url.pathname === "/api/daftar/midtrans/notifikasi" || csrfSah(req, url))) return gagal("dilarang");
  const { sesi, akun, gangguan, baca } = await muatSesi(req, env);
  if (gangguan && baca && req.method === "GET" && url.pathname === "/api/saya") return json({ masuk: true, ...AKUN_BACA }, 200, PRIVAT);
  if (gangguan && (url.pathname === "/api/saya" || (!API_PUBLIK.has(url.pathname) && !API_KTA_PUBLIK.test(url.pathname) && !API_SPONSOR_PUBLIK.test(url.pathname)))) return gagal("gangguan", 503, { ...PRIVAT, "retry-after": "30" });
  if (!akun && !API_PUBLIK.has(url.pathname) && !API_KTA_PUBLIK.test(url.pathname) && !API_SPONSOR_PUBLIK.test(url.pathname)) return gagal("belum_masuk", 401, PRIVAT);
  if (akun?.wajib_ganti && !BOLEH_WAJIB_GANTI.has(url.pathname)) return gagal("dilarang");
  const res = await ada.fn(req, env, ctx, { params, sesi, akun, gangguan });
  const r = new Response(res.body, res);
  // Semua respons API kini berautentikasi. "public, max-age=N" milik handler (dipakai Cache API Worker) keluar sebagai "private, max-age=N".
  const cc = (r.headers.get("cache-control") || "").match(/^(?:public|private), (max-age=\d+(?:, immutable)?)$/);
  r.headers.set("cache-control", cc ? "private, " + cc[1] : "private, no-store");
  r.headers.set("vary", "Cookie");
  return r;
}

// Aset statis publik (bukan HTML): sesi tak dimuat, tak ada baca D1. halaman() hanya memakai akun untuk gerbang !PUBLIK dan TERKUNCI (/direktori, /admin), keduanya tak menyentuh jalur ini.
const RE_ASET = /\.(js|css|svg|png|webp|jpg|woff2|json)$|^\/(i18n|inti|fonts)\//;
const asetPublik = (req, { pathname }) => (req.method === "GET" || req.method === "HEAD") && PUBLIK.test(pathname) && RE_ASET.test(pathname);

export default {
  async fetch(req, env, ctx) {
    let res;
    const idMinta = req.headers.get("cf-ray") || crypto.randomUUID();
    try {
      const url = new URL(req.url);
      if (url.pathname.startsWith("/api/")) res = await api(req, env, ctx, url);
      else {
        const s = asetPublik(req, url) ? {} : await muatSesi(req, env);
        if (s.gangguan && !PUBLIK.test(url.pathname) && !/^\/(og|sematan)\//.test(url.pathname) && (!s.baca || !["GET", "HEAD"].includes(req.method) || TERTUTUP_DARURAT.test(url.pathname))) {
          res = navigasi(req) ? await halamanGangguan(env, url) : gagal("gangguan", 503, { ...PRIVAT, "retry-after": "30" });
        } else {
          res = await sisipOg(await halaman(req, env, url, s.akun ?? (s.baca ? AKUN_BACA : null), ctx), req, url);
          // Kuki jaga hanya untuk halaman orang yang baru dibuktikan D1; sandi wajib ganti tidak mendapatkannya.
          const jaga = s.akun && !s.akun.wajib_ganti && navigasi(req) ? await kukiJaga(env, req, s.sesi) : null;
          if (jaga) { res = new Response(res.body, res); res.headers.append("set-cookie", jaga); }
        }
      }
    } catch (e) {
      if (e?.kode === "fitur_belum_aktif") res = json({ galat: "Fitur belum aktif.", kode: "fitur_belum_aktif" }, 503, PRIVAT); // skema belum dimigrasi (hak.js tanpaTabel sudah mencatat)
      else if (e?.kode && Number.isInteger(e.status)) res = gagal(e.kode, e.status);
      else {
        console.error("galat-tak-terduga", idMinta, e?.name, e?.message);
        const sementara = galatSementara(e);
        res = !new URL(req.url).pathname.startsWith("/api/") && navigasi(req) ? await halamanGangguan(env, new URL(req.url), sementara ? 503 : 500).catch(() => gagal("server"))
          : sementara ? gagal("gangguan", 503, { ...PRIVAT, "retry-after": "30" }) : gagal("server");
      }
    }
    res = new Response(res.body, res);
    if (!res.headers.has("x-content-type-options")) res.headers.set("x-content-type-options", "nosniff");
    if (!res.headers.has("strict-transport-security")) res.headers.set("strict-transport-security", "max-age=31536000; includeSubDomains");
    res.headers.set("x-permintaan", idMinta);
    // Lalu lintas orang vs AI: dihitung sebelum gerbang masuk berlaku (bot yang menabrak /masuk tetap tercatat); galat tak pernah mengganggu respons.
    ctx?.waitUntil?.(catatHit(env, req, res.status).catch((e) => console.error("lalin", e?.message)));
    return res;
  },
  async scheduled(ev, env, ctx) {
    // B73: tiap tugas dicatat (mulai, lama, berhasil atau gagal); galat satu tugas tidak menghentikan yang lain.
    const tugas = (nama, fn) => ctx?.waitUntil?.(catatTugas(env, nama, fn));
    // R-9: jadwal tiap jam hanya pengingat acara (idempoten, aman bila bertumpuk dengan jadwal harian); tugas harian tidak ikut.
    tugas("pengingat-acara", () => jalankanPengingatAcara(env));
    if (ev?.cron !== "0 18 * * *") tugas("kabar-langsung", () => jalankanKabar(env)); // jam 18 UTC kedua jadwal menyala bersamaan: cukup satu yang menulis R2
    if (ev?.cron === "0 * * * *") return;
    tugas("sapu", async () => { await hak.sistem.sapu(env); });
    tugas("sapu-kotak-aman", () => sapuKotakAman(env));
    tugas("sapu-gagal-masuk", () => hak.sapuGagalMasuk(env));
    tugas("rentang-ip", async () => { await perbaruiRentang(env); });
    tugas("regulasi-status", () => catatStatusRegulasi(env));
    tugas("sosmed", () => perbaruiSosmed(env));
    // F65-215, 216: hanya MENGANTREKAN pengingat dan MERAKIT draf buletin (Senin). Tidak ada pengiriman surel di sini (K19).
    tugas("pengingat", () => jalankanPengingat(env));
    tugas("buletin", () => buletinTerjadwal(env));
  },
};
