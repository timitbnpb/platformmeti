// hak.js: SATU-SATUNYA pintu D1 (KP D7, KPV 2, DT 5). RLS tiruan: matriks sebagai data, klausa cakupan,
// daftar putih tabel/kolom, nilai selalu .bind(), tiap tulis = batch([tulis, jejak]).
// K15: tidak ada jenis data / klausa / kolom `dummy`.

import { Galat } from "./util.js"; // satu kelas galat dengan router (util.js murni, tanpa D1)
import { bersihTeks } from "../public/inti/naskah.js"; // murni; forum Konsultasi (0024)
import { PROV } from "../public/inti/prov_singkat.js"; // murni; nama provinsi untuk papan wilayah
import { tekan } from "../public/inti/anon.js";
import { K_ANON_KLUB, K_ANON_STAT, tekanAngka, tekanBaris } from "./anon.js"; // murni; supresi sel kecil statistik keanggotaan (fitur 70)
export { Galat };
const mk = (kode, status, alasan) => Object.assign(new Galat(kode, status), { alasan }); // alasan = untuk uji/log, bukan klien
const tolak = (pesan) => mk("dilarang", 403, pesan);
const salah = (pesan) => mk("masukan_salah", 422, pesan);

/* Isi jejak (murni): kolom rahasia tak pernah masuk dari/ke; entitas orang hanya nama kolom (DT 3.2). Diekspor ulang oleh jejak.js. */
const RAHASIA_JEJAK = ["garam", "sandi", "iterasi", "aktivasi_hash", "aktivasi_sampai", "id_hash", "pengaju_kontak", "kunci_r2", "foto_r2", "token_hash", "surel_hash"];
// Teks bebas panjang (bisa memuat data pribadi) dicatat panjangnya saja, bukan isinya (K20, temuan security-reviewer).
const RINGKAS_JEJAK = { agenda_bukti: ["notulensi"], agenda_dokumen: ["keterangan", "dari"], berita_meti: ["isi", "ringkasan"], pustaka_unggah: ["ringkasan"], naskah: ["isi", "ringkasan"], naskah_catatan: ["isi"], event_daftar: ["catatan", "telepon"], perkenalan: ["pesan"] };
export function susunJejak({ tabel, jenisEntitas, dari, ke }) {
  const hanyaNama = tabel === "entitas" && jenisEntitas === "orang";
  const ringkas = RINGKAS_JEJAK[tabel] ?? [];
  const bentuk = (o) => {
    if (o == null) return null;
    const s = Object.fromEntries(Object.entries(o).filter(([k]) => !RAHASIA_JEJAK.includes(k))
      .map(([k, v]) => (ringkas.includes(k) && typeof v === "string" ? [k + "_panjang", v.length] : [k, v])));
    let teks = JSON.stringify(hanyaNama ? Object.keys(s) : s);
    if (teks.length > 3900) teks = JSON.stringify(Object.keys(s)); // ponytail: batas CHECK 4000; nama kolom cukup untuk audit
    return teks;
  };
  return { dari: bentuk(dari), ke: bentuk(ke) };
}

/* ========================= KONTRAK DIKUNCI INDUK (sistem; tanpa peran) ========================= */
// Semua pernyataan tetap, semua nilai .bind(). Diurai di bagian bawah berkas.
//   cariAkunUntukMasuk(env, surel)                      -> baris akun (+ garam, sandi, iterasi) atau null
//   catatSesi(env, { idHash, akunId, sampai?, ipHash? }) -> sesi + masuk_terakhir + jejak 'masuk' (satu batch)
//   bacaSesi(env, idHash)                               -> akun aktif + sampai, atau null (kedaluwarsa/nonaktif)
//   hapusSesi(env, idHash)                              -> jejak 'keluar' + hapus (satu batch)
//   catatLaju(env, kunci, jendela?, kini?)              -> jumlah hit dalam jendela (UPSERT satu tulis)
//   bacaLaju(env, kunci, jendela?, kini?)               -> jumlah hit jendela berjalan, hanya SELECT
//   kurangiLaju(env, kunci, jendela?, kini?)            -> turunkan satu hit (min 0), tanpa jejak
//   periksaTautanAktivasi(env, tokenHash)               -> akun atau null, TANPA menghanguskan (rute memvalidasi sandi dulu)
//   pakaiTautanAktivasi(env, tokenHash, hash, garam, iterasi) -> hangus + sandi + aktif + cabut sesi + jejak, atomik; akun atau null
//   ubahSandi(env, akunId, hash, garam, iterasi, kecualiIdHash?) -> set sandi, aktifkan, cabut sesi lain, jejak

/* ============================================= MATRIKS ============================================ */
export const PERAN = ["publik", "anggota", "pengurus", "kurator", "wilayah", "admin", "super"];
//                      PB        AN         PG         KR         WL         AD       SA
export const MATRIKS = {
  entitas:         ["B", "B", "B", "T", "B", "T", "T"],
  fakta:           ["B", "B", "B", "T", "B", "T", "T"],
  ikatan:          ["B", "B", "B", "T", "B", "T", "T"],
  orang:           ["B", "B", "B", "T", "B", "T", "T"],
  kontak:          ["-", "-", "T", "B", "B prov", "T", "T"],
  terlarang:       ["-", "-", "-", "-", "-", "-", "-"],
  potret_publik:   ["B", "B", "B", "B", "B", "B", "B"],
  potret_anggota:  ["-", "B", "B", "B", "B", "B", "B"],
  potret_pengurus: ["-", "-", "B", "B", "-", "B", "B"],
  akun:            ["-", "T diri", "T diri", "T diri", "T diri", "T bukan-super", "T"],
  sesi:            ["-", "T diri", "T diri", "T diri", "T diri", "T cabut bukan-super", "T"],
  koreksi:         ["-", "T kirim", "T kirim", "T", "T kirim prov", "T", "T"],
  riwayat:         ["-", "-", "T milik", "-", "-", "T", "T"], // PG membaca semua riwayat target, tetapi ubah/hapus hanya baris yang ia tulis (klausa milik)
  agenda:          ["-", "B", "B", "B", "B", "T", "T"], // K20: bukti agenda + kegiatan + dokumen; baca semua yang login, tulis hanya admin dan super (8 Nov 2026: kurator turun jadi baca)
  konten_meti:     ["-", "B konten", "B konten", "B konten", "B konten", "T", "T"], // 8 Nov 2026: berita METI + pustaka unggahan; tulis hanya admin dan super; 9 Nov: non-admin/pengurus hanya melihat yang sah (klausa konten, lewat konten_otorisasi); draf/akses pengurus disaring rute
  konten_otorisasi: ["-", "-", "T tinjau", "-", "-", "T", "T"], // antrean otorisasi berita/pustaka (0036): pengurus/super memutus (dijaga kontenStatus + trigger); admin membaca status
  naskah:          ["-", "B sah", "T putus", "B sah", "B sah", "T", "T"], // Portal otorisasi (0036), dua kunci: admin/super memasukkan, pengurus/super (bukan pembuat) mengotorisasi; anggota/kurator/wilayah hanya status disahkan; pengurus tak melihat draf (klausa naskah)
  naskah_catatan:  ["-", "-", "T catat", "-", "-", "B sah", "T catat"], // linimasa catatan naskah (C-29: admin membaca, tidak mencatat); tambah saja (append-only dijaga trigger); pengurus hanya untuk naskah bukan draf
  event_atur:      ["-", "B", "B", "B", "B", "T", "T"], // pengaturan pendaftaran acara; ubah hanya admin
  event_daftar:    ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T", "T"], // RSVP: tiap akun hanya miliknya; admin semua
  jejak:           ["-", "-", "-", "-", "-", "B", "B"],
  daftar_tolak:    ["-", "-", "-", "-", "-", "-", "B"],
  pendaftaran:     ["-", "-", "T", "-", "-", "T", "T"], // 8 Nov 2026: persetujuan anggota mandiri (setujui/tolak, bukti iuran) oleh pengurus, admin, super
  konsultasi:      ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T", "T"], // forum Konsultasi: anggota aktif berkomentar/usul/dukung; menyunting hanya miliknya (15 menit, dijaga fungsi); tamu tidak
  sesi_admin:      ["-", "-", "-", "-", "-", "T cabut bukan-super", "T cabut"], // 8 Nov 2026: daftar semua sesi aktif + cabut per sesi + riwayat gagal masuk + matriks hak (tab Keamanan); admin tak mencabut sesi super (klausa bukan-super, baris = akun sasaran)
  surel_minta:     ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T", "T"], // 8 Nov 2026: permintaan alamat @metiires.or.id; ajukan/lihat miliknya = akun masuk; antrean + putusan hanya admin, super (dijaga gerbangAdm)
  konsultasi_putus: ["-", "-", "T", "T", "-", "T", "T"], // moderasi + keputusan + kelola naskah: pengurus, kurator, admin, super
  keyakinan:       ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T", "T"], // 8 Nov 2026: survei triwulanan keyakinan bisnis EBT; akun masuk menjawab/membaca agregat (n >= 5); jawaban satu per akun per periode
  akademi_nilai:   ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T", "T"], // 15 Nov 2026 (F65-205): nilai kuis akademi dan kuis rekaman milik akun; dihitung server; bank soal rekaman diisi admin, super
  proyek_foto:     ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T", "T"], // 15 Nov 2026 (F65-206): foto tonggak proyek; kirim hanya akun berklaim organisasi (dijaga fungsi); yang lain hanya melihat yang disetujui; tinjau admin, super
  permintaan_hijau: ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T", "T"], // 15 Nov 2026 (F65-207): minat listrik hijau; akun hanya miliknya; publik hanya agregat per provinsi (n >= 3); tinjau admin, super
  proyek_dana:     ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T", "T"], // 15 Nov 2026 (F65-208): kebutuhan dana proyek; kirim hanya akun berklaim organisasi; yang lain hanya melihat yang disetujui; tinjau admin, super
  kerja_minat:     ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T", "T"], // 15 Nov 2026 (F65-212): minat lowongan tanpa CV; akun hanya miliknya; peminat hanya terlihat pemasang lowongan itu dan admin, super (dijaga fungsi)
  mentor:          ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T", "T"], // 15 Nov 2026 (F65-211): pendaftaran mentor; yang lain hanya melihat yang disetujui; tinjau admin, super
  mentor_minta:    ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T", "T"], // 15 Nov 2026 (F65-211): permintaan mentor; akun hanya miliknya; mentor yang dituju hanya melihat yang disetujui admin; tinjau admin, super
  lencana:         ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T", "T"], // 15 Nov 2026 (F65-213): lencana verifikasi organisasi; kirim hanya akun berklaim organisasi; yang lain hanya melihat yang disetujui; tinjau admin, super
  laporan_warga:   ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T", "T"], // 15 Nov 2026 (F65-214): laporan warga atas proyek; akun hanya miliknya; yang lain hanya melihat isi yang disetujui, tanpa nama pelapor; tinjau admin, super
  surel_keluar:    ["-", "-", "-", "-", "-", "T", "T"], // 15 Nov 2026 (F65-215, 216): antrean surel keluar dan draf buletin; hanya admin dan super; cron menulis lewat jalur sistem; tidak ada pengiriman (K19)
  minat_unit:      ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T", "T"], // 15 Nov 2026 (F65-303): papan minat REC dan karbon, tanpa transaksi; akun hanya miliknya; yang lain hanya melihat yang disetujui, nama organisasi hanya bila pengirim memilih; tinjau admin, super
  event_stan:      ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T", "T"], // 15 Nov 2026 (F65-302): minat stan pameran per acara, tanpa bayar; akun hanya miliknya; tinjau admin, super
  cek_fakta:       ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T", "T"], // 15 Nov 2026 (F65-306): klaim untuk dicek; akun hanya miliknya; yang lain hanya melihat yang sudah diputus; putusan hanya admin, super
  hukum_ringkas:   ["-", "B", "B", "B", "B", "T", "T"], // 15 Nov 2026 (F65-304): ringkasan mesin per peraturan (tembolok); akun masuk membaca; dibuat hanya admin, super (memanggil AI, berbatas laju dan plafon harian)
  iuran_bayar:     ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T", "T"], // 15 Nov 2026 (F65-301): pembayaran perpanjangan iuran; akun hanya miliknya; jumlah ditentukan server; tinjau bukti hanya admin, super; lunas via Midtrans lewat jalur sistem
  org_anggota:     ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T", "T"], // 1 Des 2026 (G45-103, fitur 65): tim organisasi; akun hanya baris organisasinya sendiri, peran organisasi diperiksa orgPeran (dijaga fungsi); admin, super semua
  org_undangan:    ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T", "T"], // 1 Des 2026 (G45-103): undangan ke organisasi; hanya pemilik atau pengelola organisasi itu; hanya hash tersimpan
  org_atur:        ["-", "-", "B", "B", "B", "T", "T"], // 1 Des 2026 (G45-103): kategori dan kursi organisasi; admin menetapkan
  perkenalan:      ["-", "T daftar", "T", "T daftar", "T daftar", "T", "T"], // 1 Des 2026 (G45-203, fitur 68): permintaan perkenalan; AN, KR, WL hanya sebagai pemohon atau target (klausa sendiri); PG, AD, SA antrean sekretariat (dijaga gerbangAdm); tanpa kontak
  perkenalan_pilihan: ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T daftar", "T daftar"], // G45-203: opt-out perkenalan; milik sendiri, semua peran (AD, SA ikut: fungsi mengizinkan, matriks disamakan)
  statistik_anggota: ["-", "-", "B", "-", "B prov", "B", "B"], // 1 Des 2026 (G45-302, fitur 70): agregat keanggotaan tanpa nama atau kontak, sel di bawah 5 ditekan; WL hanya provinsinya (cakupan_prov dari akun, bukan parameter klien)
  macet_tinjau:    ["-", "B", "T", "T", "B", "T", "T"], // 1 Des 2026 (G45-505, fitur 71): putusan atas peringatan proyek macet; semua yang masuk membaca putusan aktif, kurator, pengurus, admin, super menulis (abaikan wajib alasan dan tanggal)
  klub_anggota:    ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T", "T"], // G45-1103 (fitur 80): keanggotaan klub; hanya pemilik atau pengelola organisasi (orgBerhak), putusan admin, super
  klub_agregat:    ["-", "B", "B", "B", "B", "B", "B"], // G45-1103: agregat dengan supresi; fungsi menolak non-anggota klub aktif (AD, SA selalu)
  rilis_catatan:   ["-", "B", "B", "B", "B", "T", "T"], // G45-1501 (fitur 100): baca semua yang masuk (hanya terbit; draf disaring fungsi), tulis admin dan super
  baru_lihat:      ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T daftar", "T daftar"], // G45-1501: penanda sudah dilihat; milik sendiri (AD, SA ikut, disamakan dengan fungsi)
  tur_selesai:     ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T daftar", "T daftar"], // G45-1403 (fitur 94): tur selesai atau dilewati; milik sendiri
  sikap_meti:      ["-", "B sah", "T putus", "B sah", "B sah", "T", "T"], // 1 Des 2026 (G45-703, fitur 85): sikap resmi METI; AN, KR, WL hanya yang naskahnya disahkan (kueri menggabung status naskah); AD memasukkan; PG menyetujui dan mencabut (dijaga gerbangAdm + trigger dua kunci 0047)
  forum:           ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T", "T"], // 15 Nov 2026 (F65-210): forum per bidang; akun masuk membaca yang tidak disembunyikan, menulis utas, balasan, laporan; sembunyi hanya admin, super (dijaga gerbangAdm)
};
export const AKSI = ["baca", "tambah", "ubah", "hapus", "kirim", "cabut", "tinjau", "hapus_keras"];

// Tambahan aksi untuk sel 'T' menurut jenis data (DT 5.2).
const TAMBAHAN_T = { koreksi: ["tinjau", "kirim"], entitas: ["hapus_keras"], orang: ["hapus_keras"], riwayat: ["hapus"], agenda: ["hapus"], konten_meti: ["hapus"], naskah: ["tinjau"], konten_otorisasi: ["tinjau"], sesi: ["cabut"], rilis_catatan: ["hapus"] };
// Kode sel -> { aksi, klausa } (peta kode ke aksi, KPV 1 / DT 5.2). 'T diri' menurut jenis: akun ubah, sesi cabut.
const KODE = {
  "-":            () => ({ aksi: [], klausa: [] }),
  "B":            () => ({ aksi: ["baca"], klausa: ["lapis"] }),
  "B prov":       () => ({ aksi: ["baca"], klausa: ["prov", "lapis"] }),
  "T":            (j) => ({ aksi: ["baca", "tambah", "ubah", ...(TAMBAHAN_T[j] ?? [])], klausa: [] }),
  "T diri":       (j) => ({ aksi: j === "sesi" ? ["baca", "cabut"] : ["baca", "ubah"], klausa: ["sendiri"] }),
  "T milik":      (j) => ({ aksi: ["baca", "tambah", "ubah", ...(TAMBAHAN_T[j] ?? [])], klausa: ["milik"] }),
  "T daftar":     () => ({ aksi: ["baca", "tambah", "ubah"], klausa: ["sendiri"] }),
  "T bukan-super": (j) => ({ aksi: ["baca", "tambah", "ubah", ...(TAMBAHAN_T[j] ?? [])], klausa: ["bukan-super"] }),
  "T cabut":      () => ({ aksi: ["baca", "cabut"], klausa: [] }),
  "T cabut bukan-super": () => ({ aksi: ["baca", "cabut"], klausa: ["bukan-super"] }),
  "T kirim":      () => ({ aksi: ["kirim", "baca"], klausa: ["sendiri"] }),
  "T kirim prov": () => ({ aksi: ["kirim", "baca"], klausa: ["sendiri", "prov"] }),
  "B sah":        () => ({ aksi: ["baca"], klausa: ["naskah"] }),
  "B konten":     () => ({ aksi: ["baca"], klausa: ["konten"] }),
  "T tinjau":     () => ({ aksi: ["baca", "tinjau"], klausa: [] }),
  "T putus":      () => ({ aksi: ["baca", "tinjau"], klausa: ["naskah"] }),
  "T catat":      () => ({ aksi: ["baca", "tambah"], klausa: ["naskah"] }),
};
// Sel kontak 'B prov' tanpa klausa lapis: WL tak punya lapis pengurus, kontak WL justru lewat rute berpenjaga prov (KPV 1 butir 2).
const BUANG_KLAUSA = { kontak: ["lapis"] };

export const selMatriks = (peran, jenis) => MATRIKS[jenis]?.[PERAN.indexOf(peran)];

/* ============================================== KLAUSA ============================================ */
const LAPIS_JENIS = ["entitas", "orang", "fakta", "ikatan", "kontak"];
const LAPIS_SQL_TABEL = ["entitas", "fakta", "ikatan"];
const PEMILIK = { akun: "id", sesi: "akun_id", koreksi: "pengaju_akun", event_daftar: "akun_id", riwayat: "oleh" };
const PROV_SQL = {
  entitas: "prov = ?",
  fakta: "entitas_id IN (SELECT id FROM entitas WHERE prov = ?)",
  koreksi: "entitas_id IN (SELECT id FROM entitas WHERE prov = ?)",
};
export function lapisBoleh(akun) {
  const p = peranEfektif(akun);
  if (p === "publik") return ["publik"];
  if (p === "anggota" || p === "wilayah") return ["publik", "anggota"];
  return ["publik", "anggota", "pengurus"];
}
// Dua bentuk setara (R11 2.7): sql -> { s, b } | null (tak berlaku); baris -> boolean. Digabung dengan AND.
export const KLAUSA = {
  lapis: {
    sql: (akun, tabel) => {
      if (!LAPIS_SQL_TABEL.includes(tabel)) return null;
      const l = lapisBoleh(akun);
      return { s: `lapis IN (${l.map(() => "?").join(",")})`, b: l };
    },
    baris: (akun, r, jenis) => !LAPIS_JENIS.includes(jenis) || lapisBoleh(akun).includes(r.lapis),
  },
  prov: {
    // WL tanpa cakupan: NOL baris, bukan semua (R11 2.6).
    sql: (akun, tabel) => (!akun?.cakupan_prov || !PROV_SQL[tabel] ? { s: "0 = 1", b: [] } : { s: PROV_SQL[tabel], b: [akun.cakupan_prov] }),
    baris: (akun, r) => !!akun?.cakupan_prov && r.prov === akun.cakupan_prov,
  },
  sendiri: {
    sql: (akun, tabel) => (!PEMILIK[tabel] || akun?.id == null ? { s: "0 = 1", b: [] } : { s: `${PEMILIK[tabel]} = ?`, b: [akun.id] }),
    baris: (akun, r, jenis) => akun?.id != null && !!PEMILIK[jenis] && r[PEMILIK[jenis]] === akun.id,
  },
  // Bacaan tak difilter; ubah/hapus menuntut baris milik sendiri. Baris tanpa kolom pemilik (tambah baru) lolos: pemilik diisi server dari sesi.
  milik: {
    sql: () => null,
    baris: (akun, r, jenis) => akun?.id != null && !!PEMILIK[jenis] && (r[PEMILIK[jenis]] === undefined || r[PEMILIK[jenis]] === akun.id),
  },
  "bukan-super": {
    // Hanya tabel akun punya kolom peran; pada sesi klausa dinilai lewat baris (peran akun sasaran), bacaan daftar tak difilter.
    sql: (akun, tabel) => (tabel === "akun" ? { s: "peran <> 'super'", b: [] } : null),
    baris: (akun, r) => r.peran !== "super",
  },
  // Berita/pustaka: pengesahan lewat konten_otorisasi; konten tanpa baris di sana (lama) dianggap sah. Admin, super, pengurus melihat semuanya (pengurus untuk menilai antrean).
  konten: {
    sql: (akun, tabel) => (!["berita_meti", "pustaka_unggah"].includes(tabel) || ["admin", "super", "pengurus"].includes(akun?.peran) ? null
      : { s: `NOT EXISTS (SELECT 1 FROM konten_otorisasi k WHERE k.sumber = '${tabel}' AND k.ref = ${tabel}.ref AND k.status <> 'disahkan')`, b: [] }),
    baris: () => true,
  },
  // Portal otorisasi: admin/super melihat semua status; pengurus semua kecuali draf; peran lain hanya yang sah. 404 (bukan 403) lahir dari baris yang tak terbaca.
  naskah: {
    sql: (akun, tabel) => {
      if (!["naskah", "naskah_catatan"].includes(tabel) || ["admin", "super"].includes(akun?.peran)) return null;
      const lihat = akun?.peran === "pengurus" ? "status <> 'draf'" : "status = 'disahkan'";
      return tabel === "naskah_catatan" ? { s: `(naskah_id IS NULL OR naskah_id IN (SELECT id FROM naskah WHERE ${lihat}))`, b: [] } : { s: lihat, b: [] };
    },
    baris: (akun, r, jenis) => jenis !== "naskah" || ["admin", "super"].includes(akun?.peran) || (akun?.peran === "pengurus" ? r.status !== "draf" : r.status === "disahkan"),
  },
};

/* =============================================== boleh ============================================ */
// Sesi valid BUKAN izin (R11 2): peran tak dikenal, akun tak aktif, atau peran tak cocok dengan akun = publik.
export function peranEfektif(akun, peran) {
  const p = peran ?? akun?.peran;
  if (!PERAN.includes(p)) return "publik";
  if (akun && akun.status !== undefined && akun.status !== "aktif") return "publik";
  if (akun?.peran && akun.peran !== p) return "publik";
  return p;
}

export function boleh(peran, aksi, jenisData, baris, akun) {
  const p = peranEfektif(akun ?? { peran }, peran);
  const kode = selMatriks(p, jenisData);
  if (kode === undefined) return { ok: false, klausa: [], alasan: `jenis data ${jenisData} tidak dikenal` };
  const sel = KODE[kode](jenisData);
  const tidak = (a) => ({ ok: false, klausa: [], alasan: a ?? `peran ${p} tidak boleh ${aksi} pada ${jenisData}` });
  if (!AKSI.includes(aksi) || !sel.aksi.includes(aksi)) return tidak();
  const buang = BUANG_KLAUSA[jenisData] ?? [];
  const klausa = sel.klausa.filter((k) => !buang.includes(k));
  if (baris) {
    const pelaku = { ...(akun ?? {}), peran: p };
    for (const k of klausa) {
      if (!KLAUSA[k].baris(pelaku, baris, jenisData)) return { ok: false, klausa, alasan: `peran ${p} tidak boleh ${aksi} pada ${jenisData}: klausa ${k} gagal` };
    }
  }
  return { ok: true, klausa };
}

/* ====================================== daftar putih tabel/kolom ================================== */
const KOLOM_RAHASIA = {
  akun: ["garam", "sandi", "iterasi", "aktivasi_hash", "aktivasi_sampai"],
  sesi: ["id_hash"], koreksi: ["pengaju_kontak"],
};
const FAKTA = ["id", "entitas_id", "kunci", "nilai_teks", "nilai_en", "nilai_num", "satuan", "per_tanggal", "est", "rumus",
  "alasan_kosong", "tingkat_bukti", "lapis", "sumber_id", "dibuat", "dibuat_oleh"];
const KOLOM_BACA = {
  entitas: ["id", "kunci", "slug", "jenis", "kategori", "nama", "nama_en", "nama_badan_hukum", "ringkas", "ringkas_en", "sektor",
    "prov", "lat", "lon", "situs", "lapis", "tampil", "status", "digabung_ke", "di_sensus", "anggota_meti", "sumber_id", "dibuat", "diubah", "dibuat_oleh"],
  sumber: ["id", "url", "domain", "jenis", "judul", "lisensi", "tanggal_dokumen", "diperiksa", "kutipan"],
  fakta: FAKTA,
  kontak: FAKTA,
  ikatan: ["id", "dari", "ke", "jenis", "jenis_pasok", "rincian", "rincian_en", "persen", "nilai_num", "satuan", "mulai", "selesai",
    "per_tanggal", "kutipan", "tingkat_bukti", "lapis", "sumber_id", "dibuat", "dibuat_oleh"],
  akun: ["id", "surel", "nama", "peran", "cakupan_prov", "bahasa", "status", "wajib_ganti", "masuk_terakhir", "dibuat", "dibuat_oleh"],
  sesi: ["akun_id", "dibuat", "sampai", "ip_hash"],
  koreksi: ["id", "entitas_id", "jenis", "kunci", "usulan", "sumber_url", "pengaju_akun", "status", "alasan", "ditinjau_oleh", "ditinjau_pada", "dibuat"],
  riwayat: ["id", "target_id", "jenis", "tanggal", "tanggal_selesai", "judul", "kegiatan_ref", "catatan", "penilaian", "oleh", "dibuat", "diubah"],
  jejak: ["id", "kapan", "siapa", "peran", "aksi", "tabel", "baris_id", "dari", "ke", "ip_hash"],
  agenda_bukti: ["id", "kegiatan_ref", "tempat", "notulensi", "oleh", "dibuat", "diubah"],
  agenda_foto: ["id", "bukti_id", "kunci_r2", "tipe", "ukuran", "keterangan", "urutan", "oleh", "dibuat"],
  agenda_kegiatan: ["id", "ref", "judul", "tanggal", "tanggal_selesai", "tempat", "jenis", "oleh", "dibuat", "diubah"],
  agenda_dokumen: ["id", "bukti_id", "kunci_r2", "tipe", "ukuran", "nama_berkas", "asal", "dari", "akses", "sumber_resmi", "penerbit", "tanggal_terbit", "keterangan", "oleh", "dibuat"],
  berita_meti: ["id", "ref", "jenis", "judul", "tanggal", "media", "url", "ringkasan", "isi", "kota", "penulis", "foto_r2", "foto_tipe", "terbit", "oleh", "dibuat", "diubah"],
  pustaka_unggah: ["id", "ref", "judul", "penerbit", "tanggal_terbit", "jenis", "ringkasan", "bahasa", "akses", "kunci_r2", "tipe", "ukuran", "nama_berkas", "oleh", "dibuat", "diubah"],
  naskah: ["id", "ref", "jenis", "judul", "ringkasan", "isi", "tanggal", "kunci_r2", "tipe", "ukuran", "nama_berkas", "status", "versi", "oleh", "penyunting", "diajukan", "disahkan_oleh", "disahkan_pada", "dibuat", "diubah"],
  konten_otorisasi: ["id", "sumber", "ref", "status", "versi", "oleh", "penyunting", "disahkan_oleh", "disahkan_pada", "dibuat", "diubah"],
  naskah_catatan: ["id", "naskah_id", "otorisasi_id", "versi", "oleh", "peran", "jenis", "isi", "kapan"],
  event_atur: ["id", "event_id", "terbuka", "kuota", "batas", "kontak_nama", "kontak_peran", "kontak_wa", "kontak_surel", "kontak_setuju", "oleh", "dibuat", "diubah"],
  event_daftar: ["id", "event_id", "akun_id", "jumlah", "instansi", "telepon", "catatan", "status", "waktu", "diubah"],
};
// tabel baca -> tabel fisik, jenis data dasar, filter tetap
const TABEL_BACA = {
  entitas: { t: "entitas", jenis: "entitas" }, sumber: { t: "sumber", jenis: "fakta" }, fakta: { t: "fakta", jenis: "fakta" },
  kontak: { t: "fakta", jenis: "kontak", tetap: "kunci LIKE 'kontak\\_%' ESCAPE '\\'" },
  ikatan: { t: "ikatan", jenis: "ikatan" }, akun: { t: "akun", jenis: "akun" }, sesi: { t: "sesi", jenis: "sesi" },
  koreksi: { t: "koreksi", jenis: "koreksi" }, riwayat: { t: "riwayat", jenis: "riwayat" }, jejak: { t: "jejak", jenis: "jejak" },
  agenda_bukti: { t: "agenda_bukti", jenis: "agenda" }, agenda_foto: { t: "agenda_foto", jenis: "agenda" },
  agenda_kegiatan: { t: "agenda_kegiatan", jenis: "agenda" }, agenda_dokumen: { t: "agenda_dokumen", jenis: "agenda" },
  berita_meti: { t: "berita_meti", jenis: "konten_meti" }, pustaka_unggah: { t: "pustaka_unggah", jenis: "konten_meti" },
  naskah: { t: "naskah", jenis: "naskah" }, naskah_catatan: { t: "naskah_catatan", jenis: "naskah_catatan" }, konten_otorisasi: { t: "konten_otorisasi", jenis: "konten_otorisasi" },
  event_atur: { t: "event_atur", jenis: "event_atur" }, event_daftar: { t: "event_daftar", jenis: "event_daftar" },
};
// Pemetaan tabel -> jenis data menurut baris (satu tabel data, bukan percabangan tersebar). Tabel baru tanpa entri = temuan.
const JENIS_TABEL = {
  entitas: (b) => (b?.jenis === "orang" ? "orang" : "entitas"),
  fakta: (b) => (/^kontak_/.test(b?.kunci ?? "") ? "kontak" : "fakta"),
  kontak: () => "kontak", sumber: () => "fakta", ikatan: () => "ikatan", akun: () => "akun", sesi: () => "sesi",
  koreksi: () => "koreksi", riwayat: () => "riwayat", jejak: () => "jejak",
  agenda_bukti: () => "agenda", agenda_foto: () => "agenda", agenda_kegiatan: () => "agenda", agenda_dokumen: () => "agenda", berita_meti: () => "konten_meti", pustaka_unggah: () => "konten_meti", naskah: () => "naskah", naskah_catatan: () => "naskah_catatan", konten_otorisasi: () => "konten_otorisasi", event_atur: () => "event_atur", event_daftar: () => "event_daftar",
};
export function jenisData(tabel, baris) {
  const f = JENIS_TABEL[tabel];
  if (!f) throw mk("dilarang", 403, `tabel ${tabel} tidak terpetakan ke jenis data`);
  return f(baris);
}

const KOLOM_TULIS = {
  entitas: { tambah: ["jenis", "kategori", "nama", "nama_en", "nama_badan_hukum", "ringkas", "ringkas_en", "sektor", "prov", "lat", "lon", "situs", "lapis", "tampil", "di_sensus", "anggota_meti", "sumber"],
    ubah: ["nama", "nama_en", "nama_badan_hukum", "ringkas", "ringkas_en", "sektor", "kategori", "prov", "lat", "lon", "situs", "lapis", "tampil", "status", "di_sensus", "anggota_meti"] },
  fakta: { tambah: ["entitas_id", "kunci", "nilai_teks", "nilai_en", "nilai_num", "satuan", "per_tanggal", "est", "rumus", "alasan_kosong", "tingkat_bukti", "lapis", "sumber"],
    ubah: ["nilai_teks", "nilai_en", "nilai_num", "satuan", "per_tanggal", "est", "rumus", "alasan_kosong", "tingkat_bukti", "lapis"] },
  ikatan: { tambah: ["dari", "ke", "jenis", "jenis_pasok", "rincian", "rincian_en", "persen", "nilai_num", "satuan", "mulai", "selesai", "per_tanggal", "kutipan", "tingkat_bukti", "lapis", "sumber"],
    ubah: ["jenis_pasok", "rincian", "rincian_en", "persen", "nilai_num", "satuan", "mulai", "selesai", "per_tanggal", "kutipan", "tingkat_bukti", "lapis"] },
  akun: { tambah: ["surel", "nama", "peran", "cakupan_prov"], ubah: ["nama", "peran", "cakupan_prov", "status", "bahasa"], diri: ["nama", "bahasa"] },
  koreksi: { tambah: ["entitas_id", "jenis", "kunci", "usulan", "sumber_url", "pengaju_kontak"], tinjau: ["status", "alasan"] },
  riwayat: { tambah: ["target_id", "jenis", "tanggal", "tanggal_selesai", "judul", "kegiatan_ref", "catatan", "penilaian"],
    ubah: ["jenis", "tanggal", "tanggal_selesai", "judul", "kegiatan_ref", "catatan", "penilaian"] },
  agenda_bukti: { tambah: ["kegiatan_ref", "tempat", "notulensi"], ubah: ["tempat", "notulensi"] },
  agenda_foto: { tambah: ["bukti_id", "keterangan", "urutan"], ubah: ["keterangan", "urutan"] },
  agenda_kegiatan: { tambah: ["judul", "tanggal", "tanggal_selesai", "tempat", "jenis"], ubah: ["judul", "tanggal", "tanggal_selesai", "tempat", "jenis"] },
  agenda_dokumen: { tambah: ["bukti_id", "nama_berkas", "asal", "dari", "akses", "keterangan"],
    ubah: ["keterangan", "akses", "dari", "sumber_resmi", "penerbit", "tanggal_terbit"] },
  berita_meti: { tambah: ["jenis", "judul", "tanggal", "media", "url", "ringkasan", "isi", "kota", "penulis", "terbit"],
    ubah: ["jenis", "judul", "tanggal", "media", "url", "ringkasan", "isi", "kota", "penulis", "terbit"] },
  pustaka_unggah: { tambah: ["judul", "penerbit", "tanggal_terbit", "jenis", "ringkasan", "bahasa", "akses"],
    ubah: ["judul", "penerbit", "tanggal_terbit", "jenis", "ringkasan", "bahasa", "akses"] },
  naskah: { tambah: ["jenis", "judul", "ringkasan", "isi", "tanggal"], ubah: ["jenis", "judul", "ringkasan", "isi", "tanggal"] },
  naskah_catatan: { tambah: ["jenis", "isi"], ubah: [] },
  event_atur: { tambah: ["event_id", "terbuka", "kuota", "batas", "kontak_nama", "kontak_peran", "kontak_wa", "kontak_surel", "kontak_setuju"],
    ubah: ["terbuka", "kuota", "batas", "kontak_nama", "kontak_peran", "kontak_wa", "kontak_surel", "kontak_setuju"] },
  event_daftar: { tambah: ["event_id", "jumlah", "instansi", "telepon", "catatan"], ubah: ["jumlah", "instansi", "telepon", "catatan", "status"] },
};
// Kolom yang HANYA boleh diisi server (argumen `server`), tak pernah dari klien. id, dibuat, slug-ubah, dummy tak ada di mana pun.
const KOLOM_SERVER = {
  entitas: { tambah: ["kunci", "slug"], ubah: [] },
  fakta: { tambah: [] }, ikatan: { tambah: [] },
  akun: { tambah: ["aktivasi_hash", "aktivasi_sampai"], ubah: ["aktivasi_hash", "aktivasi_sampai"] },
  agenda_foto: { tambah: ["kunci_r2", "tipe", "ukuran"], ubah: [] }, // hasil periksa unggahan di server, tak pernah dari klien
  agenda_kegiatan: { tambah: ["ref"], ubah: [] }, // ref 'k-<angka>' dibuat server
  agenda_dokumen: { tambah: ["kunci_r2", "tipe", "ukuran"], ubah: [] }, // tipe dari magic bytes, ukuran dari badan
  berita_meti: { tambah: ["ref"], ubah: ["foto_r2", "foto_tipe"] }, // ref 'bm-<angka>' dari server; foto hasil periksa unggahan (null = lepas foto)
  pustaka_unggah: { tambah: ["ref", "kunci_r2", "tipe", "ukuran", "nama_berkas"], ubah: [] }, // semua hasil periksa server
  naskah: { tambah: ["ref"], ubah: ["kunci_r2", "tipe", "ukuran", "nama_berkas"] }, // ref 'nk-<angka>' dari server; lampiran hasil periksa unggahan (null = lepas)
  naskah_catatan: { tambah: ["naskah_id", "otorisasi_id", "versi", "peran"], ubah: [] }, // dari naskah yang dibaca server, tak pernah dari klien
};
const OTOMATIS_TAMBAH = { entitas: "dibuat_oleh", fakta: "dibuat_oleh", ikatan: "dibuat_oleh", akun: "dibuat_oleh", koreksi: "pengaju_akun", riwayat: "oleh",
  agenda_bukti: "oleh", agenda_foto: "oleh", agenda_kegiatan: "oleh", agenda_dokumen: "oleh", berita_meti: "oleh", pustaka_unggah: "oleh", naskah: "oleh", naskah_catatan: "oleh", event_atur: "oleh", event_daftar: "akun_id" };
const PAKAI_SUMBER = ["entitas", "fakta", "ikatan"];
// SELECT baris untuk keputusan hak + isi jejak: kolom daftar putih (tanpa rahasia), plus prov entitas induk.
const PROV_INDUK = ", (SELECT prov FROM entitas WHERE id = entitas_id) AS prov";
const BARIS_SQL = Object.fromEntries(["entitas", "fakta", "ikatan", "akun", "koreksi", "riwayat", "agenda_bukti", "agenda_foto", "agenda_kegiatan", "agenda_dokumen", "berita_meti", "pustaka_unggah", "naskah", "naskah_catatan", "konten_otorisasi", "event_atur", "event_daftar"].map((t) =>
  [t, `SELECT ${KOLOM_BACA[t].join(", ")}${t === "fakta" || t === "koreksi" ? PROV_INDUK : ""} FROM ${t} WHERE id = ?`]));
// Sesi dicabut per akun sasaran: baris hak = { akun_id, peran } (peran akun sasaran menimbang klausa bukan-super).
BARIS_SQL.sesi = "SELECT id AS akun_id, peran FROM akun WHERE id = ?";
const AKSI_JEJAK = { tambah: "tambah", ubah: "ubah", hapus: "hapus", hapus_keras: "hapus-permanen", kirim: "kirim", tinjau: "tinjau", cabut: "cabut" };
const RE_ID = /^\d{1,12}$/;
const kini = () => Math.floor(Date.now() / 1000);
const hariIni = () => new Date().toISOString().slice(0, 10);

/* ================================================ baca ============================================ */
const LIMIT = 50;
export async function baca(env, akun, tabel, kueri = {}) {
  const def = TABEL_BACA[tabel];
  if (!def) throw tolak(`tabel ${tabel} tidak ada di daftar putih baca`);
  const p = peranEfektif(akun);
  const izin = boleh(p, "baca", def.jenis, undefined, akun);
  if (!izin.ok) throw tolak(izin.alasan);
  const staf = ["kurator", "admin", "super"].includes(p);
  const kolomOk = KOLOM_BACA[tabel].concat(tabel === "koreksi" && staf ? ["pengaju_kontak"] : []);
  const pilih = kueri.kolom ?? kolomOk;
  if (!Array.isArray(pilih) || !pilih.length || pilih.some((k) => !kolomOk.includes(k))) throw salah("kolom di luar daftar putih");

  const bagian = [], binds = [];
  if (def.tetap) bagian.push(def.tetap);
  for (const [k, v] of Object.entries(kueri.where ?? {})) {
    if (!kolomOk.includes(k)) throw salah(`kolom ${k} di luar daftar putih`);
    if (Array.isArray(v)) {
      if (!v.length || v.length > 50) throw salah("daftar nilai harus 1..50");
      bagian.push(`${k} IN (${v.map(() => "?").join(",")})`); binds.push(...v);
    } else if (v === null) bagian.push(`${k} IS NULL`);
    else if (["string", "number"].includes(typeof v)) { bagian.push(`${k} = ?`); binds.push(v); }
    else throw salah(`nilai ${k} tidak sah`);
  }
  if (kueri.cari?.teks) {
    const ks = kueri.cari.kolom ?? [];
    if (!ks.length || ks.some((k) => !kolomOk.includes(k))) throw salah("kolom cari di luar daftar putih");
    const teks = String(kueri.cari.teks).slice(0, 100).replace(/[\\%_]/g, "\\$&");
    bagian.push(`(${ks.map((k) => `${k} LIKE ? ESCAPE '\\'`).join(" OR ")})`);
    binds.push(...ks.map(() => `%${teks}%`));
  }
  const pelaku = { ...(akun ?? {}), peran: p };
  for (const k of izin.klausa) {
    const c = KLAUSA[k].sql(pelaku, def.t);
    if (c) { bagian.push(c.s); binds.push(...c.b); }
  }
  let urut = tabel === "sesi" ? "akun_id" : "id", arah = "ASC";
  if (kueri.urut) {
    arah = kueri.urut.startsWith("-") ? "DESC" : "ASC";
    urut = kueri.urut.replace(/^-/, "");
    if (!kolomOk.includes(urut)) throw salah("kolom urut di luar daftar putih");
  }
  const hal = Math.min(Math.max(parseInt(kueri.hal ?? 1, 10) || 1, 1), 10000);
  const sql = `SELECT ${pilih.join(", ")} FROM ${def.t}${bagian.length ? ` WHERE ${bagian.map((b) => `(${b})`).join(" AND ")}` : ""} ORDER BY ${urut} ${arah} LIMIT ${LIMIT} OFFSET ${(hal - 1) * LIMIT}`;
  return (await env.DB.prepare(sql).bind(...binds).all()).results;
}

/* =============================================== tulis ============================================ */
function terjemah(e) {
  if (e instanceof Galat) return e;
  const m = String(e?.message ?? e);
  if (/UNIQUE|trigger|ABORT|tidak boleh|terakhir|harus ke|FOREIGN/i.test(m) && !/CHECK|NOT NULL/i.test(m)) return mk("konflik", 409, "konflik data");
  if (/CHECK|NOT NULL|constraint/i.test(m)) return mk("masukan_salah", 422, "masukan tidak sah");
  return e;
}
const nilaiOk = (v) => v === null || ["string", "number", "boolean"].includes(typeof v);
const bind1 = (v) => (typeof v === "boolean" ? (v ? 1 : 0) : v);

// tulis(env, akun, tabel, aksi, data, id, server?) -> { id }
// server = kolom hasil hitung server (kunci, slug, aktivasi_hash, ...) + { ipHash, jejakKe, koreksiId }; tak pernah dari klien.
export async function tulis(env, akun, tabel, aksi, data = {}, id = null, server = {}) {
  if (!AKSI.includes(aksi)) throw tolak(`aksi ${aksi} tidak dikenal`);
  if (!data || typeof data !== "object" || Array.isArray(data)) throw salah("data harus objek");
  const p = peranEfektif(akun);
  const pelaku = { ...(akun ?? {}), peran: p };
  const khusus = tabel === "sesi";
  if (khusus && aksi !== "cabut") throw tolak("sesi hanya bisa dicabut");
  if (!khusus && !KOLOM_TULIS[tabel]) throw tolak(`tabel ${tabel} tidak ada di daftar putih tulis`);
  if (id != null && !RE_ID.test(String(id))) throw salah("id tidak sah");

  // 1. baris yang dibaca dulu (ubah/hapus/tinjau/cabut) + jenis data
  let lama = null;
  if (khusus) lama = (await env.DB.prepare(BARIS_SQL.sesi).bind(Number(id)).first()) ?? { akun_id: Number(id) };
  else if (id != null) {
    lama = await env.DB.prepare(BARIS_SQL[tabel]).bind(Number(id)).first();
    if (!lama) throw mk("tidak_ditemukan", 404, "baris tidak ada");
  } else if (!["tambah", "kirim"].includes(aksi)) throw salah("id wajib");
  let barisHak = lama;
  if (!lama) {
    barisHak = { ...data };
    if (tabel === "event_daftar") barisHak.akun_id = akun?.id;
    if (tabel === "koreksi") {
      barisHak.pengaju_akun = akun?.id;
      const e = data.entitas_id != null && RE_ID.test(String(data.entitas_id))
        ? await env.DB.prepare("SELECT prov FROM entitas WHERE id = ?").bind(Number(data.entitas_id)).first() : null;
      barisHak.prov = e?.prov;
    }
  }
  const jenis = jenisData(tabel, barisHak);
  const izin = boleh(p, aksi, jenis, barisHak, pelaku);
  if (!izin.ok) throw tolak(izin.alasan);

  // 2. aturan akun yang SQL tak bisa jaga: Admin tak menaikkan ke super, tak menyentuh super, tak ubah peran sendiri (KPV 4)
  if (tabel === "akun" && p === "admin") {
    if (data.peran === "super") throw tolak("Admin tidak boleh menetapkan peran super");
    if (lama && lama.id === akun.id && data.peran !== undefined && data.peran !== lama.peran) throw tolak("Admin tidak boleh mengubah perannya sendiri");
  }

  // 3. daftar putih kolom
  const sel = selMatriks(p, jenis);
  const kunciSet = aksi === "kirim" ? "tambah" : aksi;
  const diri = tabel === "akun" && aksi === "ubah" && sel === "T diri";
  const boleh_ = khusus || ["hapus", "hapus_keras"].includes(aksi) ? [] : (KOLOM_TULIS[tabel][diri ? "diri" : kunciSet] ?? null);
  if (boleh_ === null) throw tolak(`aksi ${aksi} tidak punya kolom tulis pada ${tabel}`);
  for (const k of Object.keys(data)) {
    if (!boleh_.includes(k)) throw salah(`kolom ${k} tidak boleh ditulis`);
    if (!nilaiOk(data[k]) && !(k === "sumber" && typeof data[k] === "object")) throw salah(`nilai ${k} tidak sah`);
  }
  const srvOk = KOLOM_SERVER[tabel]?.[kunciSet] ?? [];
  const srv = Object.fromEntries(Object.entries(server).filter(([k]) => srvOk.includes(k)));

  // 4. kolom tulis akhir
  const kolom = { ...Object.fromEntries(Object.entries(data).filter(([k]) => k !== "sumber")), ...srv };
  const stmtAwal = []; // sebelum pernyataan utama (upsert sumber)
  const stmtAkhir = []; // sesudah jejak (efek samping)
  let sumberSql = null, sumberBind = null;
  if (aksi === "tambah" || aksi === "kirim") {
    if (OTOMATIS_TAMBAH[tabel]) kolom[OTOMATIS_TAMBAH[tabel]] = akun?.id ?? null;
    if (tabel === "koreksi") kolom.pengaju_akun = akun?.id ?? null;
    if (PAKAI_SUMBER.includes(tabel)) {
      const s = data.sumber;
      if (!s || typeof s !== "object" || typeof s.url !== "string") throw mk("sumber_wajib", 422, "sumber wajib untuk semua peran");
      let host;
      try { host = new URL(s.url).hostname.toLowerCase(); } catch { throw salah("url sumber tidak sah"); }
      stmtAwal.push(env.DB.prepare(
        "INSERT INTO sumber (url, domain, jenis, judul, tanggal_dokumen, diperiksa, kutipan) VALUES (?, ?, ?, ?, ?, ?, ?) " +
        "ON CONFLICT (url) DO UPDATE SET diperiksa = excluded.diperiksa")
        .bind(s.url, host, s.jenis ?? null, s.judul ?? null, s.tanggal_dokumen ?? null, s.diperiksa ?? hariIni(), s.kutipan ?? null));
      sumberSql = "(SELECT id FROM sumber WHERE url = ?)"; sumberBind = s.url;
    }
  }
  if (aksi === "tinjau" && tabel === "koreksi") { kolom.ditinjau_oleh = akun?.id ?? null; kolom.ditinjau_pada = kini(); }
  if (aksi === "ubah" && tabel === "naskah") kolom.penyunting = akun?.id ?? null; // dua kunci: penyunting terakhir juga tak boleh mengesahkan
  if (aksi === "ubah" && ["berita_meti", "pustaka_unggah"].includes(tabel)) stmtAkhir.push(env.DB.prepare(`UPDATE konten_otorisasi SET penyunting = ? WHERE sumber = ? AND ref = (SELECT ref FROM ${tabel} WHERE id = ?)`).bind(akun?.id ?? null, tabel, Number(id)));
  if (aksi === "ubah" && ["entitas", "riwayat", "agenda_bukti", "agenda_kegiatan", "berita_meti", "pustaka_unggah", "naskah", "event_atur", "event_daftar"].includes(tabel)) kolom.diubah = kini();
  if (tabel === "akun" && aksi === "ubah" && data.status === "nonaktif") stmtAkhir.push(env.DB.prepare("DELETE FROM sesi WHERE akun_id = ?").bind(Number(id)));

  // 5. pernyataan utama
  const nama = Object.keys(kolom);
  const nilai = nama.map((k) => bind1(kolom[k]));
  let utama;
  if (khusus) {
    utama = env.DB.prepare("DELETE FROM sesi WHERE akun_id = ?").bind(Number(id));
  } else if (aksi === "tambah" || aksi === "kirim") {
    const kol = nama.concat(sumberSql ? ["sumber_id"] : []);
    const ph = nama.map(() => "?").concat(sumberSql ? [sumberSql] : []);
    utama = env.DB.prepare(`INSERT INTO ${tabel} (${kol.join(", ")}) VALUES (${ph.join(", ")})`).bind(...nilai, ...(sumberSql ? [sumberBind] : []));
  } else if (aksi === "ubah" || aksi === "tinjau") {
    if (!nama.length) throw salah("tidak ada kolom untuk diubah");
    utama = env.DB.prepare(`UPDATE ${tabel} SET ${nama.map((k) => `${k} = ?`).join(", ")} WHERE id = ?`).bind(...nilai, Number(id));
  } else if (aksi === "hapus" || aksi === "hapus_keras") {
    if (aksi === "hapus_keras") {
      const kid = server.koreksiId;
      const ok = kid != null && await env.DB.prepare("SELECT 1 AS x FROM koreksi WHERE id = ? AND entitas_id = ? AND status = 'diterima' AND jenis IN ('keluar','hapus-data')").bind(Number(kid), Number(id)).first();
      if (!ok) throw tolak("hapus permanen hanya dengan koreksi diterima untuk entitas itu");
    }
    utama = env.DB.prepare(`DELETE FROM ${tabel} WHERE id = ?`).bind(Number(id));
  } else throw tolak(`aksi ${aksi} tidak didukung pada ${tabel}`);

  // 6. jejak dalam batch yang sama
  const hapusan = ["hapus", "hapus_keras"].includes(aksi);
  const { dari, ke } = susunJejak({
    tabel, jenisEntitas: lama?.jenis ?? data.jenis,
    dari: khusus || !lama ? null : hapusan ? lama : Object.fromEntries(Object.keys({ ...data, ...srv }).filter((k) => k in lama).map((k) => [k, lama[k]])),
    ke: server.jejakKe ?? (khusus ? { cabut: "semua-sesi" } : hapusan ? null : { ...data, ...srv }),
  });
  const jejak = env.DB.prepare(
    "INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, dari, ke, ip_hash) VALUES (?, ?, ?, ?, COALESCE(?, CAST(last_insert_rowid() AS TEXT)), ?, ?, ?)")
    .bind(akun?.id ?? null, p, AKSI_JEJAK[aksi], tabel === "sesi" ? "sesi" : tabel, id != null ? String(id) : null, dari, ke,
      server.ipHash && String(server.ipHash).length === 16 ? server.ipHash : null);

  try {
    const urutan = [...stmtAwal, utama, jejak, ...stmtAkhir];
    const hasil = await env.DB.batch(urutan);
    return { id: id != null ? Number(id) : hasil[stmtAwal.length].meta.last_row_id };
  } catch (e) { throw terjemah(e); }
}

// namaAkun(env, akun, ids) -> Map id -> nama. Hanya pengurus/admin/super (yang memeriksa antrean); peran lain mendapat Map kosong.
export async function namaAkun(env, akun, ids) {
  const u = [...new Set(ids.filter((x) => Number.isInteger(x)))].slice(0, 200);
  if (!u.length || !["pengurus", "admin", "super"].includes(peranEfektif(akun))) return new Map();
  const r = (await env.DB.prepare(`SELECT id, nama FROM akun WHERE id IN (${u.map(() => "?").join(",")})`).bind(...u).all()).results;
  return new Map(r.map((x) => [x.id, x.nama]));
}

/* ========================= Portal otorisasi (0036): perubahan status naskah, dua kunci ========================= */
// Satu pintu untuk ajukan/setujui/tolak/revisi/tarik: catatan + status + jejak dalam SATU batch. Trigger DB menegakkan ulang semua aturan di bawah.
const NASKAH_AKSI = {
  ajukan: { dari: ["draf", "revisi"], ke: "menunggu", peran: ["admin", "super"] },
  setujui: { dari: ["menunggu"], ke: "disahkan", peran: ["pengurus", "super"], putus: true },
  tolak: { dari: ["menunggu"], ke: "ditolak", peran: ["pengurus", "super"], putus: true, wajib: true },
  revisi: { dari: ["menunggu"], ke: "revisi", peran: ["pengurus", "super"], putus: true, wajib: true },
  tarik: { dari: ["disahkan"], ke: "ditarik", peran: ["admin", "super"], wajib: true },
};
export const AKSI_NASKAH = Object.keys(NASKAH_AKSI);
// naskahStatus(env, akun, id, aksi, catatan?) -> { id, status, versi }. Galat: 404 baris, 403 peran/pembuat, 422 catatan kosong, 409 status tak cocok.
export async function naskahStatus(env, akun, id, aksi, catatan = null) {
  const a = NASKAH_AKSI[aksi];
  if (!a) throw salah("aksi naskah tidak dikenal");
  if (!RE_ID.test(String(id))) throw salah("id tidak sah");
  const p = peranEfektif(akun);
  const pelaku = { ...(akun ?? {}), peran: p };
  const lama = await env.DB.prepare(BARIS_SQL.naskah).bind(Number(id)).first();
  if (!lama) throw mk("tidak_ditemukan", 404, "baris tidak ada");
  const izin = boleh(p, "tinjau", "naskah", lama, pelaku);
  if (!izin.ok) throw tolak(izin.alasan);
  if (!a.peran.includes(p)) throw tolak(`peran ${p} tidak boleh ${aksi} naskah`);
  if (a.putus && (lama.oleh === akun.id || lama.penyunting === akun.id)) throw tolak("pembuat naskah tidak boleh memutus naskahnya sendiri");
  if (!a.dari.includes(lama.status)) throw mk("konflik", 409, `status ${lama.status} tidak bisa ${aksi}`);
  const isi = catatan == null ? null : String(catatan).trim();
  if (isi !== null && isi.length > 4000) throw salah("catatan terlalu panjang");
  if (a.wajib && (!isi || isi.length < 3)) throw salah("catatan wajib");
  const versi = lama.status === "revisi" && aksi === "ajukan" ? lama.versi + 1 : lama.versi;
  const t = kini();
  const set = { status: a.ke, versi, diubah: t };
  if (aksi === "ajukan") set.diajukan = t;
  if (aksi === "setujui") { set.disahkan_oleh = akun.id; set.disahkan_pada = t; }
  const nama = Object.keys(set);
  const { dari, ke } = susunJejak({ tabel: "naskah", dari: { status: lama.status, versi: lama.versi }, ke: { status: a.ke, versi, catatan_panjang: isi ? isi.length : 0 } });
  const stmt = [
    env.DB.prepare("INSERT INTO naskah_catatan (naskah_id, versi, oleh, peran, jenis, isi) SELECT ?, ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM naskah WHERE id = ? AND status = ?)")
      .bind(lama.id, versi, akun.id, p, aksi, isi || null, lama.id, lama.status),
    env.DB.prepare(`UPDATE naskah SET ${nama.map((k) => `${k} = ?`).join(", ")} WHERE id = ? AND status = ?`).bind(...nama.map((k) => set[k]), lama.id, lama.status),
    env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, dari, ke) SELECT ?, ?, 'tinjau', 'naskah', ?, ?, ? WHERE EXISTS (SELECT 1 FROM naskah WHERE id = ? AND status = ?)")
      .bind(akun.id, p, String(lama.id), dari, ke, lama.id, a.ke),
  ];
  let hasil;
  try { hasil = await env.DB.batch(stmt); } catch (e) { throw terjemah(e); }
  if (!hasil[1].meta.changes) throw mk("konflik", 409, "status naskah berubah oleh pihak lain");
  return { id: lama.id, status: a.ke, versi };
}

// kontenStatus(env, akun, id, aksi, catatan?): setujui/tolak/revisi atas baris konten_otorisasi (berita/pustaka). Aturan sama dengan naskahStatus; trigger menegakkan ulang.
export async function kontenStatus(env, akun, id, aksi, catatan = null, versi = null) {
  const a = { setujui: ["disahkan", false], tolak: ["ditolak", true], revisi: ["revisi", true] }[aksi];
  if (!a) throw salah("aksi konten tidak dikenal");
  if (!RE_ID.test(String(id))) throw salah("id tidak sah");
  const p = peranEfektif(akun);
  const lama = await env.DB.prepare(BARIS_SQL.konten_otorisasi).bind(Number(id)).first();
  if (!lama) throw mk("tidak_ditemukan", 404, "baris tidak ada");
  const izin = boleh(p, "tinjau", "konten_otorisasi", lama, { ...(akun ?? {}), peran: p });
  if (!izin.ok) throw tolak(izin.alasan);
  if (!["pengurus", "super"].includes(p)) throw tolak(`peran ${p} tidak boleh ${aksi} konten`);
  if (lama.oleh === akun.id || lama.penyunting === akun.id) throw tolak("pembuat konten tidak boleh memutus kontennya sendiri");
  if (lama.status !== "menunggu") throw mk("konflik", 409, `status ${lama.status} tidak bisa ${aksi}`);
  if (!Number.isInteger(versi)) throw salah("versi yang dibaca wajib");
  if (versi !== lama.versi) throw mk("konflik", 409, "isi berubah sejak dibaca (versi beda)");
  const isi = catatan == null ? null : String(catatan).trim();
  if (isi !== null && isi.length > 4000) throw salah("catatan terlalu panjang");
  if (a[1] && (!isi || isi.length < 3)) throw salah("catatan wajib");
  const t = kini();
  const set = aksi === "setujui" ? { status: a[0], disahkan_oleh: akun.id, disahkan_pada: t, diubah: t } : { status: a[0], diubah: t };
  const nama = Object.keys(set);
  const { dari, ke } = susunJejak({ tabel: "konten_otorisasi", dari: { status: lama.status, versi: lama.versi }, ke: { status: a[0], versi: lama.versi, sumber: lama.sumber, ref: lama.ref } });
  const stmt = [
    env.DB.prepare("INSERT INTO naskah_catatan (otorisasi_id, versi, oleh, peran, jenis, isi) SELECT ?, ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM konten_otorisasi WHERE id = ? AND status = 'menunggu' AND versi = ?)")
      .bind(lama.id, lama.versi, akun.id, p, aksi, isi || null, lama.id, versi),
    env.DB.prepare(`UPDATE konten_otorisasi SET ${nama.map((k) => `${k} = ?`).join(", ")} WHERE id = ? AND status = 'menunggu' AND versi = ?`).bind(...nama.map((k) => set[k]), lama.id, versi),
    env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, dari, ke) SELECT ?, ?, 'tinjau', 'konten_otorisasi', ?, ?, ? WHERE EXISTS (SELECT 1 FROM konten_otorisasi WHERE id = ? AND status = ?)")
      .bind(akun.id, p, String(lama.id), dari, ke, lama.id, a[0]),
  ];
  let hasil;
  try { hasil = await env.DB.batch(stmt); } catch (e) { throw terjemah(e); }
  if (!hasil[1].meta.changes) throw mk("konflik", 409, "status konten berubah oleh pihak lain");
  return { id: lama.id, status: a[0], versi: lama.versi };
}

/* ========================= Anggota METI (basis di R2; penyuntingan = baris pencatat di anggota_ubah) ========================= */
const PENYUNTING_ANGGOTA = ["pengurus", "kurator", "admin", "super"];
// Baca log berurutan (id naik) untuk digabung ke dasar R2 oleh direktori.js.
export async function anggotaLog(env, akun) {
  if (!akun || !PENYUNTING_ANGGOTA.includes(akun.peran)) throw tolak("anggota_ubah: peran tidak berhak");
  try { return (await env.DB.prepare("SELECT id, anggota_id, aksi, data, dibuat FROM anggota_ubah ORDER BY id LIMIT 5000").all()).results; }
  catch (e) { if (/no such table/i.test(String(e?.message) + String(e?.cause?.message))) return null; throw e; } // migrasi 0009 belum diterapkan
}
// Satu tulis = batch([anggota_ubah, jejak]). `data` sudah divalidasi pemanggil; jejak tanpa catatan bebas.
export async function anggotaCatat(env, akun, { anggotaId, aksi, data = null, catatan = null }) {
  if (!akun || !PENYUNTING_ANGGOTA.includes(akun.peran)) throw tolak("anggota_ubah: peran tidak berhak");
  if (!["tambah", "ubah", "hapus"].includes(aksi)) throw salah("aksi tidak dikenal");
  const j = susunJejak({ tabel: "anggota_ubah", dari: null, ke: data ? { anggota_id: anggotaId, kolom: Object.keys(data) } : { anggota_id: anggotaId } });
  try {
    await env.DB.batch([
      env.DB.prepare("INSERT INTO anggota_ubah (anggota_id, aksi, data, oleh, catatan) VALUES (?, ?, ?, ?, ?)").bind(anggotaId, aksi, data ? JSON.stringify(data) : null, akun.id, catatan),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, dari, ke) VALUES (?, ?, ?, 'anggota_ubah', ?, ?, ?)").bind(akun.id, akun.peran, aksi, anggotaId, j.dari, j.ke),
    ]);
  } catch (e) { throw terjemah(e); }
}

/* ========================= Admin 0010: koreksi_usul, statistik_harian, konten_beranda, daftar jejak ========================= */
// Hasil null = tabel belum ada (migrasi 0010 belum diterapkan); pemanggil membalas 503.
const ADM_HAK = ["admin", "super"];
const KURASI_HAK = ["kurator", "admin", "super"]; // koreksi: MATRIKS sel T untuk KR, AD, SA
const gerbangAdm = (akun, himpunan = ADM_HAK) => { if (!akun || !himpunan.includes(akun.peran)) throw tolak("admin: peran tidak berhak"); };
// lunak=true: pembaca opsional yang boleh turun ke null (tetap dicatat); selebihnya galat keras agar rute membalas 503.
const tanpaTabel = async (fn, lunak = false) => {
  try { return await fn(); }
  catch (e) {
    const m = /no such table:?\s*([\w.]+)/i.exec(String(e?.message) + String(e?.cause?.message));
    if (!m) throw e;
    // Galat keras berlabel (bukan null senyap): log di server, klien hanya menerima 503 "layanan" tanpa SQL.
    console.error(`skema: tabel ${m[1]} belum ada, migrasi belum diterapkan`);
    if (lunak) return null;
    throw new Galat("fitur_belum_aktif", 503);
  }
};
const HALAMAN_ADM = 50;
const jejakAdm = (env, akun, aksi, tabel, barisId, ringkas) =>
  env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, ?, ?, ?, ?)")
    .bind(akun.id, akun.peran, aksi, tabel, String(barisId).slice(0, 80), JSON.stringify({ ringkas: String(ringkas).slice(0, 300) }));

// Publik; nilai sudah divalidasi rute. Batas laju dipanggil rute lewat sistem.catatLaju.
export async function koreksiBaru(env, d) {
  return tanpaTabel(async () => {
    try {
      const r = await env.DB.prepare("INSERT INTO koreksi_usul (entitas, entitas_id, kolom, nilai_usulan, alasan, sumber_url) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(d.entitas, d.entitas_id, d.kolom, d.nilai_usulan, d.alasan, d.sumber_url ?? null).run();
      return { id: r.meta.last_row_id };
    } catch (e) { throw terjemah(e); }
  });
}
export async function koreksiDaftar(env, akun, status, hal = 1) {
  gerbangAdm(akun, KURASI_HAK);
  const h = Math.min(Math.max(Number(hal) || 1, 1), 10000);
  return tanpaTabel(async () => {
    const [b, t] = await env.DB.batch([
      env.DB.prepare("SELECT id, entitas, entitas_id, kolom, nilai_usulan, alasan, sumber_url, status, catatan_admin, dibuat_pada, diputus_pada, diputus_oleh FROM koreksi_usul WHERE status = ? ORDER BY id DESC LIMIT ? OFFSET ?")
        .bind(status, HALAMAN_ADM, (h - 1) * HALAMAN_ADM),
      env.DB.prepare("SELECT COUNT(*) AS n FROM koreksi_usul WHERE status = ?").bind(status),
    ]);
    return { baris: b.results, total: t.results[0].n };
  });
}
// Putus sekali: UPDATE hanya bila masih 'baru'; jejak hanya bila UPDATE mengubah baris (changes()), satu batch.
export async function koreksiPutus(env, akun, id, aksi, catatan) {
  gerbangAdm(akun, KURASI_HAK);
  if (!["setuju", "tolak"].includes(aksi)) throw salah("aksi tidak dikenal");
  if (!/^\d{1,12}$/.test(String(id))) throw salah("id tidak sah");
  return tanpaTabel(async () => {
    const [u] = await env.DB.batch([
      env.DB.prepare("UPDATE koreksi_usul SET status = ?, catatan_admin = ?, diputus_pada = ?, diputus_oleh = ? WHERE id = ? AND status = 'baru'")
        .bind(aksi, catatan ?? null, kini(), akun.id, Number(id)),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'tinjau', 'koreksi_usul', ?, ? WHERE changes() > 0")
        .bind(akun.id, akun.peran, String(id), JSON.stringify({ ringkas: "koreksi " + aksi })),
    ]);
    return { ubah: u.meta.changes };
  });
}

export const BATAS_KATA_BARU = 500, MIN_UNIK_CARI = 3;
// unik = 1 bila koneksi ini baru bagi kunci hari ini (diputuskan pemanggil lewat laju). Kata cari baru dibatasi per hari.
export async function statistikHit(env, jenis, kunci, unik = 0) {
  return tanpaTabel(async () => {
    const tgl = new Date().toISOString().slice(0, 10);
    await env.DB.prepare("INSERT INTO statistik_harian (tanggal, jenis, kunci, unik) SELECT ?1, ?2, ?3, ?4 WHERE ?2 <> 'cari' OR EXISTS (SELECT 1 FROM statistik_harian WHERE tanggal = ?1 AND jenis = 'cari' AND kunci = ?3) OR (SELECT COUNT(*) FROM statistik_harian WHERE tanggal = ?1 AND jenis = 'cari') < ?5 ON CONFLICT (tanggal, jenis, kunci) DO UPDATE SET jumlah = jumlah + 1, unik = unik + ?4")
      .bind(tgl, jenis, kunci, unik ? 1 : 0, BATAS_KATA_BARU).run();
    return true;
  });
}
export async function statistikAdmin(env, akun, hari = 30) {
  gerbangAdm(akun);
  const dari = new Date(Date.now() - (Math.min(Math.max(Number(hari) || 30, 1), 90) - 1) * 86400000).toISOString().slice(0, 10);
  const top = (j) => env.DB.prepare("SELECT kunci, SUM(jumlah) AS jumlah FROM statistik_harian WHERE jenis = ? AND tanggal >= ? GROUP BY kunci HAVING ? = 'halaman' OR SUM(unik) >= ? ORDER BY jumlah DESC, kunci LIMIT 20").bind(j, dari, j, MIN_UNIK_CARI);
  return tanpaTabel(async () => {
    const [h, c, d] = await env.DB.batch([top("halaman"), top("cari"),
      env.DB.prepare("SELECT tanggal, SUM(CASE WHEN jenis = 'halaman' THEN jumlah ELSE 0 END) AS halaman, SUM(CASE WHEN jenis = 'cari' AND unik >= 3 THEN jumlah ELSE 0 END) AS cari FROM statistik_harian WHERE tanggal >= ? GROUP BY tanggal ORDER BY tanggal").bind(dari)]);
    return { halaman: h.results, cari: c.results, harian: d.results };
  });
}

const KUNCI_KONTEN = ["sorotan", "berita_pilihan", "agenda", "program"];
export async function kontenBaca(env) {
  return tanpaTabel(async () => {
    const o = Object.fromEntries(KUNCI_KONTEN.map((k) => [k, null]));
    for (const r of (await env.DB.prepare("SELECT kunci, isi FROM konten_beranda").all()).results) { try { o[r.kunci] = JSON.parse(r.isi); } catch { /* isi rusak = null */ } }
    return o;
  }, true);
}
export async function kontenSimpan(env, akun, kunci, isi) {
  gerbangAdm(akun);
  if (!KUNCI_KONTEN.includes(kunci)) throw salah("kunci tidak dikenal");
  const teks = JSON.stringify(isi);
  if (teks === undefined || teks.length > 20000) throw salah("isi tidak sah");
  return tanpaTabel(async () => {
    try {
      await env.DB.batch([
        env.DB.prepare("INSERT INTO konten_beranda (kunci, isi, diubah_pada, diubah_oleh) VALUES (?, ?, ?, ?) ON CONFLICT (kunci) DO UPDATE SET isi = excluded.isi, diubah_pada = excluded.diubah_pada, diubah_oleh = excluded.diubah_oleh")
          .bind(kunci, teks, kini(), akun.id),
        jejakAdm(env, akun, "ubah", "konten_beranda", kunci, "konten beranda " + kunci),
      ]);
    } catch (e) { throw terjemah(e); }
    return true;
  });
}

// Daftar jejak untuk layar admin: bentuk {id, waktu, akun_id, akun_nama, peran, aksi, entitas, entitas_id, ringkas}. Tanpa ip_hash.
export async function jejakDaftar(env, akun, { tabel, baris, hal = 1 } = {}) {
  gerbangAdm(akun);
  const h = Math.min(Math.max(Number(hal) || 1, 1), 10000);
  const w = [], b = [];
  if (tabel) { w.push("j.tabel = ?"); b.push(tabel); }
  if (baris) { w.push("j.baris_id = ?"); b.push(baris); }
  const where = w.length ? " WHERE " + w.join(" AND ") : "";
  const [r, t] = await env.DB.batch([
    env.DB.prepare("SELECT j.id, j.kapan, j.siapa, a.nama AS akun_nama, j.peran, j.aksi, j.tabel, j.baris_id, j.ke FROM jejak j LEFT JOIN akun a ON a.id = j.siapa" + where + " ORDER BY j.id DESC LIMIT ? OFFSET ?")
      .bind(...b, HALAMAN_ADM, (h - 1) * HALAMAN_ADM),
    env.DB.prepare("SELECT COUNT(*) AS n FROM jejak j" + where).bind(...b),
  ]);
  const ringkas = (ke) => { if (!ke) return ""; try { const o = JSON.parse(ke); return String(o?.ringkas ?? (Array.isArray(o?.kolom) ? "kolom: " + o.kolom.join(", ") : "(rincian disembunyikan)")).slice(0, 300); } catch { return "(rincian disembunyikan)"; } };
  return { baris: r.results.map((x) => ({ id: x.id, waktu: x.kapan, akun_id: x.siapa, akun_nama: x.akun_nama ?? null, peran: x.peran, aksi: x.aksi, entitas: x.tabel, entitas_id: x.baris_id, tabel: x.tabel, baris_id: x.baris_id, ringkas: ringkas(x.ke) })), total: t.results[0].n };
}

/* ========================= Pustaka 0012: profil unduh + log dokumen_unduh ========================= */
// Semua akun yang masuk boleh mengunduh; log hanya ditulis lewat pustakaCatat (satu batch), dibaca Admin lewat pustakaRekap.
export const TUJUAN_PUSTAKA = ["riset", "kebijakan", "bisnis", "media", "lainnya"];
const gerbangMasuk = (akun) => { if (!akun || peranEfektif(akun) === "publik") throw tolak("pustaka: wajib masuk"); };

// { instansi, telepon, pernah, tujuan } milik akun sendiri; null bila migrasi 0012 belum diterapkan.
export async function pustakaProfil(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const [p, u] = await env.DB.batch([
      env.DB.prepare("SELECT instansi, telepon FROM akun_profil WHERE akun_id = ?").bind(akun.id),
      env.DB.prepare("SELECT tujuan FROM dokumen_unduh WHERE akun_id = ? ORDER BY id DESC LIMIT 1").bind(akun.id),
    ]);
    return { instansi: p.results[0]?.instansi ?? null, telepon: p.results[0]?.telepon ?? null, pernah: u.results.length > 0, tujuan: u.results[0]?.tujuan ?? null };
  });
}
// Agregat saja (tanpa siapa): { dokumen_id: jumlah }, boleh dibaca semua akun masuk.
export async function pustakaJumlah(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => Object.fromEntries((await env.DB.prepare("SELECT dokumen_id, COUNT(*) AS n FROM dokumen_unduh GROUP BY dokumen_id").all()).results.map((r) => [r.dokumen_id, r.n])));
}
// Satu batch: profil (hanya kolom yang masih kosong) + baris log.
export async function pustakaCatat(env, akun, { dokumenId, berkasId, tujuan, via, instansi = null, telepon = null }) {
  gerbangMasuk(akun);
  const s = [];
  if (instansi || telepon) {
    s.push(env.DB.prepare("INSERT INTO akun_profil (akun_id, instansi, telepon) VALUES (?1, ?2, ?3) ON CONFLICT (akun_id) DO UPDATE SET instansi = COALESCE(instansi, ?2), telepon = COALESCE(telepon, ?3), diubah = unixepoch()")
      .bind(akun.id, instansi, telepon));
  }
  s.push(env.DB.prepare("INSERT INTO dokumen_unduh (akun_id, dokumen_id, berkas_id, tujuan, via) VALUES (?, ?, ?, ?, ?)").bind(akun.id, dokumenId, berkasId, tujuan, via));
  return tanpaTabel(async () => {
    try { await env.DB.batch(s); } catch (e) { throw terjemah(e); }
    return true;
  });
}
// Admin: rekap per dokumen + daftar terbaru (nama, surel, instansi, telepon dari akun/profil).
export async function pustakaRekap(env, akun, hal = 1) {
  gerbangAdm(akun);
  const h = Math.min(Math.max(Number(hal) || 1, 1), 10000);
  return tanpaTabel(async () => {
    const [rek, daf, tot] = await env.DB.batch([
      env.DB.prepare("SELECT dokumen_id, COUNT(*) AS n, COUNT(DISTINCT akun_id) AS akun, MAX(waktu) AS terakhir FROM dokumen_unduh GROUP BY dokumen_id ORDER BY n DESC, dokumen_id LIMIT 200"),
      env.DB.prepare("SELECT u.id, u.waktu, u.dokumen_id, u.berkas_id, u.tujuan, u.via, u.akun_id, a.nama, a.surel, p.instansi, p.telepon FROM dokumen_unduh u LEFT JOIN akun a ON a.id = u.akun_id LEFT JOIN akun_profil p ON p.akun_id = u.akun_id ORDER BY u.id DESC LIMIT ? OFFSET ?")
        .bind(HALAMAN_ADM, (h - 1) * HALAMAN_ADM),
      env.DB.prepare("SELECT COUNT(*) AS n FROM dokumen_unduh"),
    ]);
    return { rekap: rek.results, daftar: daf.results, total: tot.results[0].n, hal: h };
  });
}

/* ========================= Langganan newsletter 0014 ========================= */
// Publik (tamu) boleh mendaftar dan berhenti; daftar dan CSV hanya admin. Hasil null = migrasi 0014 belum diterapkan (rute membalas 503).
// Tidak pernah mengembalikan apakah suatu surel sudah terdaftar kepada pemanggil publik.
export const MINAT_LANGGANAN = ["kebijakan", "proyek", "acara", "kajian", "lowongan"];
const jejakLg = (aksi, kunciSql) =>
  `INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke, ip_hash) SELECT ?, ?, '${aksi}', 'langganan', CAST(id AS TEXT), ?, ? FROM langganan WHERE ${kunciSql} = ? AND changes() > 0`;
export async function langgananDaftar(env, akun, d) {
  return tanpaTabel(async () => {
    const peran = akun?.peran ?? "publik", ke = JSON.stringify({ ringkas: "langganan newsletter" });
    try {
      const [u] = await env.DB.batch([
        // surel sudah ada dan aktif: tidak diubah (data milik orang lain tak boleh ditimpa lewat formulir publik). Berhenti: diaktifkan lagi.
        env.DB.prepare("INSERT INTO langganan (surel, nama, instansi, minat, token_berhenti, akun_id) VALUES (?1, ?2, ?3, ?4, ?5, ?6) " +
          "ON CONFLICT (surel) DO UPDATE SET status = 'aktif', nama = excluded.nama, instansi = excluded.instansi, minat = excluded.minat, token_berhenti = excluded.token_berhenti, " +
          "setuju_pada = unixepoch(), diubah = unixepoch(), akun_id = COALESCE(langganan.akun_id, excluded.akun_id) WHERE langganan.status = 'berhenti'")
          .bind(d.surel, d.nama, d.instansi ?? null, JSON.stringify(d.minat), d.token, akun?.id ?? null),
        env.DB.prepare(jejakLg("gabung", "surel")).bind(akun?.id ?? null, peran, ke, ip16(d.ipHash), d.surel),
      ]);
      return { baru: u.meta.changes > 0 };
    } catch (e) { throw terjemah(e); }
  });
}
// Berhenti lewat token (tautan) atau lewat akun masuk (surel akun). Idempoten: sudah berhenti tetap { ada: true }.
export async function langgananBerhenti(env, akun, token, ipHash = null) {
  const lewatAkun = token == null;
  if (lewatAkun ? !akun?.surel : !/^[0-9a-f]{64}$/.test(String(token))) return { ada: false };
  const kolom = lewatAkun ? "surel" : "token_berhenti", nilai = lewatAkun ? String(akun.surel).trim().toLowerCase() : token;
  const peran = akun?.peran ?? "publik", ke = JSON.stringify({ ringkas: "berhenti langganan" });
  return tanpaTabel(async () => {
    try {
      const [u, , s] = await env.DB.batch([
        env.DB.prepare(`UPDATE langganan SET status = 'berhenti', diubah = unixepoch() WHERE ${kolom} = ? AND status = 'aktif'`).bind(nilai),
        env.DB.prepare(jejakLg("cabut", kolom)).bind(akun?.id ?? null, peran, ke, ip16(ipHash), nilai),
        env.DB.prepare(`SELECT 1 AS x FROM langganan WHERE ${kolom} = ?`).bind(nilai),
      ]);
      return { ada: u.meta.changes > 0 || s.results.length > 0 };
    } catch (e) { throw terjemah(e); }
  });
}
// Status langganan akun yang masuk (untuk mengisi formulir dan tombol berhenti). Tanpa token.
export async function langgananSaya(env, akun) {
  if (!akun?.surel) return { terdaftar: false };
  return tanpaTabel(async () => {
    const r = await env.DB.prepare("SELECT status, minat, instansi FROM langganan WHERE surel = ?").bind(String(akun.surel).trim().toLowerCase()).first();
    if (!r) return { terdaftar: false };
    let minat = []; try { minat = JSON.parse(r.minat); } catch { /* minat rusak = kosong */ }
    return { terdaftar: true, aktif: r.status === "aktif", minat, instansi: r.instansi };
  });
}
const BATAS_CSV = 20000;
export async function langgananAdmin(env, akun, { hal = 1, status, csv = false } = {}) {
  gerbangAdm(akun);
  if (status && !["aktif", "berhenti"].includes(status)) throw salah("status tidak sah");
  const h = Math.min(Math.max(Number(hal) || 1, 1), 10000);
  const w = status ? " WHERE status = ?" : "", b = status ? [status] : [];
  const kolom = "id, surel, nama, instansi, minat, status, setuju_pada, dibuat, diubah, akun_id";
  return tanpaTabel(async () => {
    const ambil = csv
      ? env.DB.prepare(`SELECT ${kolom} FROM langganan${w} ORDER BY id LIMIT ?`).bind(...b, BATAS_CSV)
      : env.DB.prepare(`SELECT ${kolom} FROM langganan${w} ORDER BY id DESC LIMIT ? OFFSET ?`).bind(...b, HALAMAN_ADM, (h - 1) * HALAMAN_ADM);
    const [r, t, m] = await env.DB.batch([ambil,
      env.DB.prepare("SELECT COALESCE(SUM(status = 'aktif'), 0) AS aktif, COALESCE(SUM(status = 'berhenti'), 0) AS berhenti FROM langganan"),
      env.DB.prepare("SELECT j.value AS minat, COUNT(*) AS n FROM langganan l, json_each(l.minat) j WHERE l.status = 'aktif' GROUP BY j.value")]);
    const perMinat = Object.fromEntries(MINAT_LANGGANAN.map((k) => [k, 0]));
    for (const x of m.results) if (x.minat in perMinat) perMinat[x.minat] = x.n;
    const baris = r.results.map((x) => { let minat = []; try { minat = JSON.parse(x.minat); } catch { /* kosong */ } return { ...x, minat }; });
    if (csv) await env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, 'kirim', 'langganan', 'csv', ?)")
      .bind(akun.id, akun.peran, JSON.stringify({ ringkas: "unduh csv langganan, " + baris.length + " baris" })).run();
    return { baris, aktif: t.results[0].aktif, berhenti: t.results[0].berhenti, total: t.results[0].aktif + t.results[0].berhenti, per_minat: perMinat };
  });
}

/* ========================= Pesan 0016: chat akun ke admin ========================= */
// Akun hanya menyentuh utas miliknya (WHERE akun_id = ?); admin dan super melihat semua. Hasil null = migrasi 0016 belum diterapkan (rute membalas 503).
// Tiap tulis = batch([tulis, jejak]); jejak hanya memuat panjang isi, bukan isinya (data pribadi, K20).
export const TOPIK_PESAN = ["umum", "koreksi", "keanggotaan", "kerja_sama", "wilayah", "teknis"];
export const STATUS_PESAN = ["baru", "dibalas", "selesai"];
const bacaLampiran = (s) => { try { return s ? JSON.parse(s) : null; } catch { return null; } };
const SEL_PESAN = "SELECT id, dari, isi, lampiran, waktu FROM pesan WHERE utas_id = ? ORDER BY waktu, rowid LIMIT 500";

export async function pesanDaftarSaya(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const [u, b] = await env.DB.batch([
      env.DB.prepare("SELECT u.id, u.topik, u.status, u.dibuat, u.diubah, u.dibaca_akun, " +
        "(SELECT substr(isi, 1, 120) FROM pesan WHERE utas_id = u.id ORDER BY waktu DESC, rowid DESC LIMIT 1) AS terakhir, " +
        "(SELECT dari FROM pesan WHERE utas_id = u.id ORDER BY waktu DESC, rowid DESC LIMIT 1) AS terakhir_dari " +
        "FROM pesan_utas u WHERE u.akun_id = ? ORDER BY u.diubah DESC LIMIT 50").bind(akun.id),
      env.DB.prepare("SELECT COUNT(*) AS n FROM pesan_utas WHERE akun_id = ? AND dibaca_akun = 0").bind(akun.id),
    ]);
    return { utas: u.results, belum: b.results[0].n };
  });
}

// Buka satu utas dan tandai dibaca oleh pembukanya. Akun: hanya miliknya (bukan miliknya = null = 404, tidak membedakan "ada" dan "milik orang lain").
export async function pesanBuka(env, akun, id, { admin = false } = {}) {
  if (admin) gerbangAdm(akun); else gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const [u, m] = await env.DB.batch([
      admin
        ? env.DB.prepare("SELECT u.id, u.topik, u.status, u.dibuat, u.diubah, u.dibaca_admin, u.akun_id, a.nama, a.surel FROM pesan_utas u LEFT JOIN akun a ON a.id = u.akun_id WHERE u.id = ?").bind(id)
        : env.DB.prepare("SELECT id, topik, status, dibuat, diubah, dibaca_admin FROM pesan_utas WHERE id = ? AND akun_id = ?").bind(id, akun.id),
      env.DB.prepare(SEL_PESAN).bind(id),
    ]);
    const utas = u.results[0];
    if (!utas) return { utas: null, pesan: [] };
    await env.DB.prepare(admin ? "UPDATE pesan_utas SET dibaca_admin = 1 WHERE id = ? AND dibaca_admin = 0" : "UPDATE pesan_utas SET dibaca_akun = 1 WHERE id = ? AND akun_id = ? AND dibaca_akun = 0")
      .bind(...(admin ? [id] : [id, akun.id])).run();
    if (admin) utas.dibaca_admin = 1;
    return { utas, pesan: m.results.map((x) => ({ ...x, lampiran: bacaLampiran(x.lampiran) })) };
  });
}

// Akun mengirim: utas baru (utasId kosong, butuh topik) atau tambahan di utas miliknya. Utas yang bukan miliknya = { ada: false }.
export async function pesanKirim(env, akun, { utasId, uid, topik, isi, lampiran = null, pid }) {
  gerbangMasuk(akun);
  if (!utasId && !TOPIK_PESAN.includes(topik)) throw salah("topik tidak sah");
  if (typeof isi !== "string" || isi.length < 1 || isi.length > 2000) throw salah("isi tidak sah");
  return tanpaTabel(async () => {
    const ket = (utasId ? "pesan akun" : "utas baru") + ", " + isi.length + " karakter";
    const lamp = lampiran ? JSON.stringify(lampiran) : null;
    try {
      if (utasId) {
        const ada = await env.DB.prepare("SELECT 1 AS x FROM pesan_utas WHERE id = ? AND akun_id = ?").bind(utasId, akun.id).first();
        if (!ada) return { ada: false };
        await env.DB.batch([
          env.DB.prepare("UPDATE pesan_utas SET status = 'baru', dibaca_admin = 0, dibaca_akun = 1, diubah = unixepoch() WHERE id = ? AND akun_id = ?").bind(utasId, akun.id),
          env.DB.prepare("INSERT INTO pesan (id, utas_id, dari, akun_id, isi, lampiran) VALUES (?, ?, 'akun', ?, ?, ?)").bind(pid, utasId, akun.id, isi, lamp),
          jejakAdm(env, akun, "tambah", "pesan", pid, ket),
        ]);
        return { ada: true, utas_id: utasId, id: pid };
      }
      await env.DB.batch([
        env.DB.prepare("INSERT INTO pesan_utas (id, akun_id, topik) VALUES (?, ?, ?)").bind(uid, akun.id, topik),
        env.DB.prepare("INSERT INTO pesan (id, utas_id, dari, akun_id, isi, lampiran) VALUES (?, ?, 'akun', ?, ?, ?)").bind(pid, uid, akun.id, isi, lamp),
        jejakAdm(env, akun, "tambah", "pesan_utas", uid, ket),
      ]);
      return { ada: true, utas_id: uid, id: pid };
    } catch (e) { throw terjemah(e); }
  });
}

export async function pesanLampiran(env, akun, utasId, pid, { admin = false } = {}) {
  if (admin) gerbangAdm(akun); else gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const r = await env.DB.prepare("SELECT m.lampiran FROM pesan m JOIN pesan_utas u ON u.id = m.utas_id WHERE m.id = ? AND m.utas_id = ? AND m.lampiran IS NOT NULL" + (admin ? "" : " AND u.akun_id = ?"))
      .bind(...(admin ? [pid, utasId] : [pid, utasId, akun.id])).first();
    return { lampiran: bacaLampiran(r?.lampiran) };
  });
}

export async function pesanBelumAdmin(env, akun) {
  gerbangAdm(akun);
  return tanpaTabel(async () => (await env.DB.prepare("SELECT COUNT(*) AS n FROM pesan_utas WHERE dibaca_admin = 0").first()).n);
}

export async function pesanAdminDaftar(env, akun, { status, topik, hal = 1 } = {}) {
  gerbangAdm(akun);
  if (status && !STATUS_PESAN.includes(status)) throw salah("status tidak sah");
  if (topik && !TOPIK_PESAN.includes(topik)) throw salah("topik tidak sah");
  const h = Math.min(Math.max(Number(hal) || 1, 1), 10000);
  const w = [], b = [];
  if (status) { w.push("u.status = ?"); b.push(status); }
  if (topik) { w.push("u.topik = ?"); b.push(topik); }
  const where = w.length ? " WHERE " + w.join(" AND ") : "";
  return tanpaTabel(async () => {
    const [r, t, n] = await env.DB.batch([
      env.DB.prepare("SELECT u.id, u.topik, u.status, u.dibuat, u.diubah, u.dibaca_admin, u.akun_id, a.nama, a.surel, " +
        "(SELECT substr(isi, 1, 120) FROM pesan WHERE utas_id = u.id ORDER BY waktu DESC, rowid DESC LIMIT 1) AS terakhir, " +
        "(SELECT dari FROM pesan WHERE utas_id = u.id ORDER BY waktu DESC, rowid DESC LIMIT 1) AS terakhir_dari " +
        "FROM pesan_utas u LEFT JOIN akun a ON a.id = u.akun_id" + where + " ORDER BY u.diubah DESC, u.rowid DESC LIMIT ? OFFSET ?").bind(...b, HALAMAN_ADM, (h - 1) * HALAMAN_ADM),
      env.DB.prepare("SELECT COUNT(*) AS n FROM pesan_utas u" + where).bind(...b),
      env.DB.prepare("SELECT COUNT(*) AS n FROM pesan_utas WHERE dibaca_admin = 0"),
    ]);
    return { baris: r.results, total: t.results[0].n, belum: n.results[0].n, hal: h };
  });
}

export async function pesanAdminBalas(env, akun, utasId, { pid, isi, lampiran = null }) {
  gerbangAdm(akun);
  if (typeof isi !== "string" || isi.length < 1 || isi.length > 2000) throw salah("isi tidak sah");
  return tanpaTabel(async () => {
    const ada = await env.DB.prepare("SELECT 1 AS x FROM pesan_utas WHERE id = ?").bind(utasId).first();
    if (!ada) return { ada: false };
    try {
      await env.DB.batch([
        env.DB.prepare("UPDATE pesan_utas SET status = 'dibalas', dibaca_admin = 1, dibaca_akun = 0, diubah = unixepoch() WHERE id = ?").bind(utasId),
        env.DB.prepare("INSERT INTO pesan (id, utas_id, dari, akun_id, isi, lampiran) VALUES (?, ?, 'admin', ?, ?, ?)").bind(pid, utasId, akun.id, isi, lampiran ? JSON.stringify(lampiran) : null),
        jejakAdm(env, akun, "kirim", "pesan", pid, "balasan admin, " + isi.length + " karakter, utas " + utasId),
      ]);
    } catch (e) { throw terjemah(e); }
    return { ada: true, id: pid };
  });
}

// Tandai selesai atau buka lagi. Idempoten; jejak hanya bila status benar-benar berubah.
export async function pesanAdminStatus(env, akun, utasId, status) {
  gerbangAdm(akun);
  if (!["baru", "selesai"].includes(status)) throw salah("status tidak sah");
  return tanpaTabel(async () => {
    const [u, , s] = await env.DB.batch([
      env.DB.prepare("UPDATE pesan_utas SET status = ? WHERE id = ? AND status <> ?").bind(status, utasId, status),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'ubah', 'pesan_utas', ?, ? WHERE changes() > 0")
        .bind(akun.id, akun.peran, utasId, JSON.stringify({ ringkas: "status utas menjadi " + status })),
      env.DB.prepare("SELECT 1 AS x FROM pesan_utas WHERE id = ?").bind(utasId),
    ]);
    return { ada: u.meta.changes > 0 || s.results.length > 0 };
  });
}

/* ========================================= event (RSVP) ========================================== */
// Jumlah peserta terdaftar per acara: semua akun masuk boleh melihat angka (bukan baris orang lain).
export async function eventHitung(env, akun) {
  if (peranEfektif(akun) === "publik") throw tolak("event: harus masuk");
  const r = await env.DB.prepare("SELECT event_id, coalesce(sum(jumlah), 0) AS n FROM event_daftar WHERE status = 'terdaftar' GROUP BY event_id").all();
  return Object.fromEntries(r.results.map((x) => [x.event_id, x.n]));
}
// Peserta satu acara beserta nama/surel akun: admin dan super saja. `unduh` mencatat jejak 'tinjau' (ekspor berisi data pribadi).
export async function eventPeserta(env, akun, eventId, { unduh = false } = {}) {
  const p = peranEfektif(akun);
  if (!["admin", "super"].includes(p)) throw tolak("event: peserta hanya untuk admin");
  const KOL = "d.id, d.akun_id, a.nama, a.surel, d.jumlah, d.instansi, d.telepon, d.catatan, d.status, d.waktu";
  // hadir_pada ikut bila migrasi 0038 sudah diterapkan; sebelum itu daftar peserta tetap jalan tanpa kolom hadir.
  const r = (await tanpaTabel(() => env.DB.prepare(`SELECT ${KOL}, h.hadir_pada FROM event_daftar d JOIN akun a ON a.id = d.akun_id LEFT JOIN event_hadir h ON h.daftar_id = d.id WHERE d.event_id = ? ORDER BY d.id`).bind(String(eventId)).all()))
    ?? (await env.DB.prepare(`SELECT ${KOL} FROM event_daftar d JOIN akun a ON a.id = d.akun_id WHERE d.event_id = ? ORDER BY d.id`).bind(String(eventId)).all());
  if (unduh) await jejakTulis(env, { siapa: akun.id, peran: p, aksi: "tinjau", tabel: "event_daftar", barisId: String(eventId).slice(0, 80) });
  return r.results;
}

/* ============ event: tiket, hadir, tutup, sertifikat, survei, laporan (0038_event_hadir.sql; F65-201..204) ============ */
// Tabel baru tidak menambah jenis data: tiket/hadir/survei milik peserta mengikuti sel `event_daftar` (tiap akun hanya miliknya),
// pencatatan hadir, penutupan, agregat, dan laporan mengikuti sel `event_atur` (tulis hanya admin dan super). null = migrasi belum diterapkan.
export const BUTIR_SURVEI_EVENT = ["puas", "relevan", "selenggara", "minat"];
const KOL_SURVEI_EVENT = BUTIR_SURVEI_EVENT.map((k) => "k_" + k);
const gEventAdm = (akun) => { const r = boleh(akun?.peran, "ubah", "event_atur", undefined, akun); if (!r.ok) throw tolak(r.alasan); };
const gEventMasuk = (akun) => { if (peranEfektif(akun) === "publik" || !akun?.id) throw tolak("event: harus masuk"); };

// Pendaftaran milik akun ini di satu acara + status hadir, penutupan, dan sudah-survei. false = tidak terdaftar.
export async function eventTiketSaya(env, akun, eventId) {
  gEventMasuk(akun);
  return tanpaTabel(async () => (await env.DB.prepare(
    `SELECT d.id, d.event_id, d.status, d.waktu, d.jumlah, h.hadir_pada, t.ditutup,
       EXISTS (SELECT 1 FROM event_survei s WHERE s.event_id = d.event_id AND s.akun_id = d.akun_id) AS sudah_survei
     FROM event_daftar d LEFT JOIN event_hadir h ON h.daftar_id = d.id LEFT JOIN event_tutup t ON t.event_id = d.event_id
     WHERE d.event_id = ? AND d.akun_id = ?`).bind(String(eventId), akun.id).first()) ?? false);
}

// Baris pendaftaran untuk MEMERIKSA TOKEN (tiket oleh admin, sertifikat publik). Tanpa penjaga peran karena pemanggil belum tentu punya sesi:
// rute WAJIB membandingkan token (waktu tetap) sebelum memakai satu kolom pun, dan hanya meneruskan nama peserta. false = tidak ada.
export async function eventDaftarUntukToken(env, daftarId) {
  return tanpaTabel(async () => (await env.DB.prepare(
    `SELECT d.id, d.event_id, d.status, d.waktu, d.jumlah, a.nama, h.hadir_pada, t.ditutup
     FROM event_daftar d JOIN akun a ON a.id = d.akun_id LEFT JOIN event_hadir h ON h.daftar_id = d.id LEFT JOIN event_tutup t ON t.event_id = d.event_id
     WHERE d.id = ?`).bind(Number(daftarId)).first()) ?? false);
}

// Catat hadir SEKALI: INSERT OR IGNORE pada PRIMARY KEY (atomik, juga saat dua pindai bersamaan). Pindai kedua mengembalikan jam pindai pertama.
// false = pendaftaran tidak aktif atau bukan milik acara itu (ditolak trigger event_hadir_sah).
export async function eventHadirCatat(env, akun, daftarId, eventId) {
  gEventAdm(akun);
  return tanpaTabel(async () => {
    let ins;
    try { ins = await env.DB.prepare("INSERT OR IGNORE INTO event_hadir (daftar_id, event_id, oleh) VALUES (?, ?, ?)").bind(Number(daftarId), String(eventId), akun.id).run(); }
    catch (e) { if (/tidak boleh/i.test(String(e?.message) + String(e?.cause?.message))) return false; throw terjemah(e); }
    const baru = ins.meta.changes > 0;
    const r = await env.DB.prepare("SELECT hadir_pada FROM event_hadir WHERE daftar_id = ?").bind(Number(daftarId)).first();
    if (!r) return false;
    if (baru) await jejakAdm(env, akun, "tinjau", "event_hadir", daftarId, "hadir " + String(eventId)).run();
    return { baru, hadir_pada: r.hadir_pada };
  });
}

// Tutup (atau buka lagi) acara: sertifikat dan survei terbuka hanya selama baris ini ada.
export async function eventTutupAtur(env, akun, eventId, tutup) {
  gEventAdm(akun);
  return tanpaTabel(async () => {
    const id = String(eventId);
    await env.DB.batch([
      tutup ? env.DB.prepare("INSERT OR IGNORE INTO event_tutup (event_id, oleh) VALUES (?, ?)").bind(id, akun.id) : env.DB.prepare("DELETE FROM event_tutup WHERE event_id = ?").bind(id),
      jejakAdm(env, akun, "ubah", "event_tutup", id, tutup ? "acara ditutup" : "acara dibuka lagi"),
    ]);
    const r = await env.DB.prepare("SELECT ditutup FROM event_tutup WHERE event_id = ?").bind(id).first();
    return { ditutup: r?.ditutup ?? null };
  });
}

/** Murni: { puas, relevan, selenggara, minat } bulat 1-5, tanpa kunci lain; selain itu galat 422. */
export function periksaSurveiEvent(d) {
  if (!d || typeof d !== "object" || Array.isArray(d)) throw salah("jawaban tidak sah");
  const kunci = Object.keys(d);
  if (kunci.length !== BUTIR_SURVEI_EVENT.length || kunci.some((k) => !BUTIR_SURVEI_EVENT.includes(k))) throw salah("butir tidak sah");
  for (const k of BUTIR_SURVEI_EVENT) if (!Number.isInteger(d[k]) || d[k] < 1 || d[k] > 5) throw salah("nilai butir tidak sah");
  return d;
}
// Simpan jawaban survei akun ini (akun dari sesi). Ganda = 409 (PRIMARY KEY); belum hadir atau acara belum ditutup = 409 (trigger). Jejak tanpa nilai.
export async function eventSurveiJawab(env, akun, eventId, d) {
  gEventMasuk(akun);
  periksaSurveiEvent(d);
  return tanpaTabel(async () => {
    try {
      await env.DB.batch([
        env.DB.prepare(`INSERT INTO event_survei (event_id, akun_id, ${KOL_SURVEI_EVENT.join(", ")}) VALUES (?, ?, ?, ?, ?, ?)`).bind(String(eventId), akun.id, ...BUTIR_SURVEI_EVENT.map((k) => d[k])),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, 'kirim', 'event_survei', ?, ?)")
          .bind(akun.id, akun.peran, String(eventId).slice(0, 80), JSON.stringify({ ringkas: "jawab survei acara" })),
      ]);
      return { ok: true };
    } catch (e) { throw terjemah(e); }
  });
}

// Laporan satu acara untuk admin: pendaftaran, hadir, agregat survei, dan kunjungan. Tidak ada baris per orang.
// Survei dengan n < N_MIN_KEYAKINAN hanya mengembalikan n. Kunjungan: statistik hanya mencatat SEMUA halaman /event/* bersama
// (lalin.jalurBersih membuang slug), jadi angkanya untuk seluruh acara, bukan acara ini; klik ke sponsor tidak pernah dicatat.
export async function eventLaporan(env, akun, eventId, sekarang = Date.now()) {
  gEventAdm(akun);
  return tanpaTabel(async () => {
    const id = String(eventId);
    const [d, h, t, s] = await env.DB.batch([
      env.DB.prepare("SELECT count(*) AS pendaftaran, coalesce(sum(jumlah), 0) AS orang FROM event_daftar WHERE event_id = ? AND status = 'terdaftar'").bind(id),
      env.DB.prepare("SELECT count(*) AS n FROM event_hadir WHERE event_id = ?").bind(id),
      env.DB.prepare("SELECT ditutup FROM event_tutup WHERE event_id = ?").bind(id),
      env.DB.prepare(`SELECT count(*) AS n, ${KOL_SURVEI_EVENT.map((c) => `AVG(${c}) AS ${c}`).join(", ")} FROM event_survei WHERE event_id = ?`).bind(id),
    ]);
    const sv = s.results[0], n = sv?.n ?? 0;
    const dari = tglLalin(sekarang - 29 * HARI_MS);
    const k = await tanpaTabel(async () => (await env.DB.prepare("SELECT coalesce(sum(n), 0) AS n FROM lalin WHERE dim = 'halaman' AND kunci = '/event/*' AND tgl >= ?").bind(dari).first()).n);
    return {
      pendaftaran: d.results[0].pendaftaran, orang: d.results[0].orang, hadir: h.results[0].n, ditutup: t.results[0]?.ditutup ?? null,
      survei: n < N_MIN_KEYAKINAN ? { n, tersembunyi: true } : { n, tersembunyi: false, rata: Object.fromEntries(BUTIR_SURVEI_EVENT.map((b) => [b, Math.round(sv["k_" + b] * 10) / 10])) },
      kunjungan_semua_acara: k == null ? null : { n: k, dari },
    };
  });
}

/* ========================= METI Wilayah 0015 ========================= */
// Semua akun masuk membaca status/profil (hanya kontak RESMI kantor; tidak ada kolom nomor pribadi). Tulis: akun masuk mengajukan, admin menyunting dan menyetujui tahap.
// Hasil null = migrasi 0015 belum diterapkan (rute membalas 503).
export const STATUS_MW = ["berdiri", "segera", "rencana", "belum"];
export const TAHAP_MW = ["diajukan", "ditinjau", "sk_terbit", "pelantikan", "berdiri"];
const KOLOM_MW = ["status", "ketua", "sekretaris", "bendahara", "sekretariat", "kontak_surel", "kontak_telp", "sk_nomor", "sk_tanggal", "masa_bakti", "tgl_pelantikan", "bidang", "sumber", "status_per"];
const MW_PUBLIK = "kode_prov, status, ketua, sekretaris, bendahara, sekretariat, kontak_surel, kontak_telp, sk_nomor, sk_tanggal, masa_bakti, tgl_pelantikan, bidang, sumber, status_per, diubah";
const BUKA_MW = "('diajukan','ditinjau','sk_terbit','pelantikan')";
const urai = (s, bawaan) => { try { const v = JSON.parse(s); return v ?? bawaan; } catch { return bawaan; } };
const bidangMw = (r) => { const b = urai(r.bidang, []); return { ...r, bidang: Array.isArray(b) ? b : [] }; };
const jejakMw = (aksi, tabel, idSql, kondisi = "changes() > 0") =>
  `INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, '${aksi}', '${tabel}', ${idSql}, ? WHERE ${kondisi}`;
const ringkasJ = (s) => JSON.stringify({ ringkas: String(s).slice(0, 300) });

export async function metiWilayahDaftar(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT ${MW_PUBLIK} FROM meti_wilayah ORDER BY kode_prov`).all()).results.map(bidangMw));
}
export async function metiWilayahBaca(env, akun, kode) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const [r, a] = await env.DB.batch([
      env.DB.prepare(`SELECT ${MW_PUBLIK} FROM meti_wilayah WHERE kode_prov = ?`).bind(kode),
      env.DB.prepare("SELECT id, status, catatan, waktu, diubah, json_array_length(berkas) AS n_berkas FROM meti_wilayah_ajuan WHERE kode_prov = ? AND akun_id = ? ORDER BY id DESC LIMIT 5").bind(kode, akun.id),
    ]);
    return { wilayah: r.results[0] ? bidangMw(r.results[0]) : null, ajuan_saya: a.results };
  });
}
// Satu ajuan terbuka per akun per provinsi, maks 3 terbuka per akun, tidak untuk provinsi yang sudah berdiri. null = tabel belum ada; false = ditolak aturan.
export async function metiWilayahAjuanBaru(env, akun, { kode, isi }) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    try {
      const [ins] = await env.DB.batch([
        env.DB.prepare(`INSERT INTO meti_wilayah_ajuan (kode_prov, akun_id, isi) SELECT ?1, ?2, ?3
          WHERE NOT EXISTS (SELECT 1 FROM meti_wilayah WHERE kode_prov = ?1 AND status = 'berdiri')
          AND NOT EXISTS (SELECT 1 FROM meti_wilayah_ajuan WHERE kode_prov = ?1 AND akun_id = ?2 AND status IN ${BUKA_MW})
          AND (SELECT COUNT(*) FROM meti_wilayah_ajuan WHERE akun_id = ?2 AND status IN ${BUKA_MW}) < 3`).bind(kode, akun.id, JSON.stringify(isi)),
        env.DB.prepare(jejakMw("tambah", "meti_wilayah_ajuan", "CAST(last_insert_rowid() AS TEXT)")).bind(akun.id, akun.peran, ringkasJ("ajuan METI Wilayah " + kode)),
      ]);
      return ins.meta.changes > 0 ? { id: ins.meta.last_row_id } : false;
    } catch (e) { throw terjemah(e); }
  });
}
export async function metiWilayahBerkasTambah(env, akun, id, meta) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    try {
      const [u] = await env.DB.batch([
        env.DB.prepare(`UPDATE meti_wilayah_ajuan SET berkas = json_insert(berkas, '$[#]', json(?)), diubah = unixepoch()
          WHERE id = ? AND akun_id = ? AND status IN ('diajukan','ditinjau') AND json_array_length(berkas) < 5`).bind(JSON.stringify(meta), id, akun.id),
        env.DB.prepare(jejakMw("tambah", "meti_wilayah_ajuan", "?"))
          .bind(akun.id, akun.peran, String(id), ringkasJ("berkas ajuan " + id)),
      ]);
      return u.meta.changes > 0;
    } catch (e) { throw terjemah(e); }
  });
}
// Pemilik atau admin. Admin dan pemilik melihat isi (memuat kontak pengaju); respons publik tidak pernah lewat sini.
export async function metiWilayahAjuanBaca(env, akun, id) {
  gerbangMasuk(akun);
  const adm = ADM_HAK.includes(akun.peran);
  return tanpaTabel(async () => {
    const r = await env.DB.prepare("SELECT id, kode_prov, akun_id, isi, berkas, status, catatan, waktu, diubah FROM meti_wilayah_ajuan WHERE id = ?" + (adm ? "" : " AND akun_id = ?"))
      .bind(...(adm ? [id] : [id, akun.id])).first();
    return r ? { ...r, isi: urai(r.isi, {}), berkas: urai(r.berkas, []) } : false;
  });
}
export async function metiWilayahAjuanSaya(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => (await env.DB.prepare("SELECT id, kode_prov, status, catatan, waktu, diubah, json_array_length(berkas) AS n_berkas FROM meti_wilayah_ajuan WHERE akun_id = ? ORDER BY id DESC LIMIT 20").bind(akun.id).all()).results);
}
export async function metiWilayahAdmin(env, akun) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const [w, a] = await env.DB.batch([
      env.DB.prepare(`SELECT ${MW_PUBLIK} FROM meti_wilayah ORDER BY kode_prov`),
      env.DB.prepare("SELECT a.id, a.kode_prov, a.status, a.catatan, a.waktu, a.diubah, a.isi, a.berkas, a.akun_id, k.nama AS akun_nama, k.surel AS akun_surel FROM meti_wilayah_ajuan a LEFT JOIN akun k ON k.id = a.akun_id ORDER BY a.id DESC LIMIT 100"),
    ]);
    return { wilayah: w.results.map(bidangMw), ajuan: a.results.map((x) => ({ ...x, isi: urai(x.isi, {}), berkas: urai(x.berkas, []) })) };
  });
}
// Sunting langsung oleh admin: hanya kolom daftar putih; nilai null mengosongkan. Jejak mencatat nama kolom, bukan isi.
export async function metiWilayahUbah(env, akun, kode, data) {
  gerbangAdm(akun);
  const kol = Object.keys(data).filter((k) => KOLOM_MW.includes(k));
  if (!kol.length) throw salah("tidak ada kolom sah");
  if (data.status !== undefined && !STATUS_MW.includes(data.status)) throw salah("status tidak sah");
  const nilai = kol.map((k) => (k === "bidang" ? JSON.stringify(data[k] ?? []) : data[k] ?? null));
  return tanpaTabel(async () => {
    try {
      await env.DB.batch([
        env.DB.prepare(`INSERT INTO meti_wilayah (kode_prov, ${kol.join(", ")}, diubah_oleh) VALUES (?, ${kol.map(() => "?").join(", ")}, ?)
          ON CONFLICT (kode_prov) DO UPDATE SET ${kol.map((k) => `${k} = excluded.${k}`).join(", ")}, diubah = unixepoch(), diubah_oleh = excluded.diubah_oleh`).bind(kode, ...nilai, akun.id),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, 'ubah', 'meti_wilayah', ?, ?)").bind(akun.id, akun.peran, kode, JSON.stringify({ kolom: kol })),
      ]);
      return true;
    } catch (e) { throw terjemah(e); }
  });
}
const PERINGKAT = "(CASE %s WHEN 'berdiri' THEN 3 WHEN 'segera' THEN 2 WHEN 'rencana' THEN 1 ELSE 0 END)";
const STATUS_TAHAP = { ditinjau: "rencana", sk_terbit: "segera", pelantikan: "segera", berdiri: "berdiri" };
// Admin menyetujui tahap berikutnya (atau menolak). Atomik: semua pernyataan bersyarat pada status ajuan sebelumnya. true = pindah; false = status tak cocok.
export async function metiWilayahTahap(env, akun, id, ke, d = {}) {
  gerbangAdm(akun);
  const ditolak = ke === "ditolak", urut = TAHAP_MW.indexOf(ke);
  if (!ditolak && urut < 1) throw salah("tahap tidak sah");
  const prev = ditolak ? null : TAHAP_MW[urut - 1], tgl = new Date().toISOString().slice(0, 10);
  const syarat = ditolak ? `status IN ${BUKA_MW}` : "status = ?";
  const ringkas = ringkasJ(`ajuan ${id}: ${ke}`);
  const s = [];
  if (!ditolak) {
    const timpa = ke === "berdiri" ? 1 : 0, pilih = (k) => `CASE WHEN ?11 = 1 THEN COALESCE(excluded.${k}, meti_wilayah.${k}) ELSE COALESCE(meti_wilayah.${k}, excluded.${k}) END`;
    s.push(env.DB.prepare(`INSERT INTO meti_wilayah (kode_prov, status, ketua, sekretaris, bendahara, sekretariat, bidang, sk_nomor, sk_tanggal, masa_bakti, tgl_pelantikan, sumber, status_per, diubah, diubah_oleh)
      SELECT a.kode_prov, ?1, json_extract(a.isi, '$.ketua'), json_extract(a.isi, '$.sekretaris'), json_extract(a.isi, '$.bendahara'), json_extract(a.isi, '$.sekretariat'), COALESCE(json_extract(a.isi, '$.bidang'), '[]'),
        ?2, ?3, ?4, ?5, ?6, ?7, unixepoch(), ?8 FROM meti_wilayah_ajuan a WHERE a.id = ?9 AND a.status = ?10
      ON CONFLICT (kode_prov) DO UPDATE SET
        status = CASE WHEN ${PERINGKAT.replace("%s", "excluded.status")} > ${PERINGKAT.replace("%s", "meti_wilayah.status")} THEN excluded.status ELSE meti_wilayah.status END,
        ketua = ${pilih("ketua")}, sekretaris = ${pilih("sekretaris")}, bendahara = ${pilih("bendahara")}, sekretariat = ${pilih("sekretariat")},
        bidang = CASE WHEN (?11 = 1 AND excluded.bidang <> '[]') OR meti_wilayah.bidang = '[]' THEN excluded.bidang ELSE meti_wilayah.bidang END,
        sk_nomor = COALESCE(excluded.sk_nomor, meti_wilayah.sk_nomor), sk_tanggal = COALESCE(excluded.sk_tanggal, meti_wilayah.sk_tanggal),
        masa_bakti = COALESCE(excluded.masa_bakti, meti_wilayah.masa_bakti), tgl_pelantikan = COALESCE(excluded.tgl_pelantikan, meti_wilayah.tgl_pelantikan),
        sumber = excluded.sumber, status_per = excluded.status_per, diubah = unixepoch(), diubah_oleh = excluded.diubah_oleh`)
      .bind(STATUS_TAHAP[ke], d.sk_nomor ?? null, d.sk_tanggal ?? null, d.masa_bakti ?? null, d.tgl_pelantikan ?? null, `Pengajuan ${id} disetujui admin (${ke})`, tgl, akun.id, id, prev, timpa));
    s.push(env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'ubah', 'meti_wilayah', a.kode_prov, ? FROM meti_wilayah_ajuan a WHERE a.id = ? AND a.status = ? AND changes() > 0")
      .bind(akun.id, akun.peran, ringkas, id, prev));
  }
  s.push(env.DB.prepare(`UPDATE meti_wilayah_ajuan SET status = ?, catatan = COALESCE(?, catatan), diubah = unixepoch() WHERE id = ? AND ${syarat}`).bind(ke, d.catatan ?? null, id, ...(ditolak ? [] : [prev])));
  s.push(env.DB.prepare(jejakMw("tinjau", "meti_wilayah_ajuan", "?")).bind(akun.id, akun.peran, String(id), ringkas));
  return tanpaTabel(async () => {
    try { const r = await env.DB.batch(s); return r[r.length - 2].meta.changes > 0; } catch (e) { throw terjemah(e); }
  });
}

/* ========================= KTA virtual 0017 ========================= */
// Hasil null = migrasi 0017 belum diterapkan (rute membalas 503). Satu baris per anggota; jejak ikut satu batch dengan tulisnya.
export const JENIS_KTA = ["individu", "utama", "biasa", "luar biasa", "kehormatan"];
const KODE_KTA = { individu: "IND", utama: "UTM", biasa: "BSA", "luar biasa": "LBS", kehormatan: "KHR" };
const KOLOM_KTA = "id, akun_id, anggota_id, nomor_kta, tahun_masuk, jenis, nama_cetak, instansi, berlaku_sampai, status, foto_kunci, bukti_kunci, nonce, dibuat, diubah, " +
  "CASE WHEN status = 'aktif' AND berlaku_sampai IS NOT NULL AND berlaku_sampai < date('now') THEN 'kedaluwarsa' ELSE status END AS status_ef";
const RE_TGL_KTA = /^\d{4}-\d{2}-\d{2}$/;
const tglSah = (s) => RE_TGL_KTA.test(String(s)) && new Date(s + "T00:00:00Z").toISOString().slice(0, 10) === s;
const jejakKta = (env, akun, aksi, barisId, ringkas, ip) =>
  env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke, ip_hash) VALUES (?, ?, ?, 'kta', ?, ?, ?)")
    .bind(akun.id, akun.peran, aksi, barisId, JSON.stringify({ ringkas: String(ringkas).slice(0, 300) }), ip16(ip));
// Nomor METI-<tahun masuk>-<jenis>-<urut 5 digit>: urut = maksimum tahun itu + 1, dihitung di dalam UPDATE (UNIQUE menjaga balapan).
const SQL_NOMOR = "UPDATE kta SET nomor_kta = 'METI-' || tahun_masuk || '-' || ? || '-' || printf('%05d', (SELECT COALESCE(MAX(CAST(substr(k2.nomor_kta, -5) AS INTEGER)), 0) + 1 FROM kta k2 WHERE substr(k2.nomor_kta, 6, 4) = CAST(kta.tahun_masuk AS TEXT))) " +
  "WHERE id = ? AND nomor_kta IS NULL AND tahun_masuk IS NOT NULL";

// KTA milik akun sendiri (termasuk klaim tertunda); false bila belum ada, null bila migrasi 0017 belum diterapkan (juga untuk ktaBaca dan ktaPublik).
export async function ktaSaya(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT ${KOLOM_KTA} FROM kta WHERE akun_id = ?`).bind(akun.id).first()) ?? false);
}
// Satu KTA menurut id: admin bebas, akun lain hanya miliknya.
export async function ktaBaca(env, akun, id) {
  gerbangMasuk(akun);
  const adm = ADM_HAK.includes(akun.peran);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT ${KOLOM_KTA} FROM kta WHERE id = ?${adm ? "" : " AND akun_id = ?"}`).bind(...(adm ? [id] : [id, akun.id])).first()) ?? false);
}
// Log penyuntingan anggota untuk pencarian klaim (nama saja yang keluar ke klien; penyaringan di rute).
export async function ktaAnggotaLog(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => (await env.DB.prepare("SELECT id, anggota_id, aksi, data FROM anggota_ubah ORDER BY id LIMIT 5000").all()).results, true);
}
// Klaim keanggotaan: baris 'tertunda' milik akun. UNIQUE (akun, anggota) -> 409.
export async function ktaAjukan(env, akun, { anggotaId, nama, instansi = null, jenis, nonce, ipHash = null }) {
  gerbangMasuk(akun);
  if (!JENIS_KTA.includes(jenis)) throw salah("jenis tidak sah");
  return tanpaTabel(async () => {
    try {
      const [u] = await env.DB.batch([
        env.DB.prepare("INSERT INTO kta (akun_id, anggota_id, jenis, nama_cetak, instansi, status, nonce) VALUES (?, ?, ?, ?, ?, 'tertunda', ?)").bind(akun.id, anggotaId, jenis, nama, instansi, nonce),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke, ip_hash) VALUES (?, ?, 'tambah', 'kta', CAST(last_insert_rowid() AS TEXT), ?, ?)")
          .bind(akun.id, akun.peran, JSON.stringify({ ringkas: "klaim keanggotaan " + anggotaId }), ip16(ipHash)),
      ]);
      return { id: u.meta.last_row_id };
    } catch (e) { throw terjemah(e); }
  });
}
// Foto atau bukti milik akun sendiri (kolom dari daftar tetap). null bila tak ada KTA yang boleh diubah.
export async function ktaSetBerkas(env, akun, kolom, kunci) {
  gerbangMasuk(akun);
  if (!["foto_kunci", "bukti_kunci"].includes(kolom)) throw salah("kolom tidak sah");
  return tanpaTabel(async () => {
    const r = await env.DB.prepare(`UPDATE kta SET ${kolom} = ?, diubah = unixepoch() WHERE akun_id = ? AND status <> 'dicabut' RETURNING id`).bind(kunci, akun.id).first();
    if (r) await jejakKta(env, akun, "ubah", String(r.id), kolom === "foto_kunci" ? "foto KTA" : "bukti klaim KTA").run();
    return r?.id ?? null;
  });
}
// Verifikasi publik: hanya kolom yang boleh tampil + nonce (untuk pencocokan token; rute tidak meneruskannya). Klaim tertunda = tak ada.
export async function ktaPublik(env, id) {
  return tanpaTabel(async () => (await env.DB.prepare(
    "SELECT id, nama_cetak, jenis, berlaku_sampai, nonce, CASE WHEN status = 'aktif' AND berlaku_sampai IS NOT NULL AND berlaku_sampai < date('now') THEN 'kedaluwarsa' ELSE status END AS status_ef FROM kta WHERE id = ? AND status <> 'tertunda'")
    .bind(id).first()) ?? false);
}

/* --- admin --- */
const BATAS_KTA = 20000;
// Semua baris KTA + nama/surel akun terkait. csv=true mencatat jejak 'kirim' (ekspor berisi data pribadi).
export async function ktaDaftar(env, akun, { csv = false } = {}) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const r = await env.DB.prepare(`SELECT k.id, k.akun_id, k.anggota_id, k.nomor_kta, k.tahun_masuk, k.jenis, k.nama_cetak, k.instansi, k.berlaku_sampai, k.status, k.foto_kunci IS NOT NULL AS ada_foto, k.bukti_kunci IS NOT NULL AS ada_bukti, k.dibuat, k.diubah,
      CASE WHEN k.status = 'aktif' AND k.berlaku_sampai IS NOT NULL AND k.berlaku_sampai < date('now') THEN 'kedaluwarsa' ELSE k.status END AS status_ef, a.nama AS akun_nama, a.surel AS akun_surel
      FROM kta k LEFT JOIN akun a ON a.id = k.akun_id ORDER BY k.id LIMIT ?`).bind(BATAS_KTA).all();
    if (csv) await jejakKta(env, akun, "kirim", "csv", "unduh csv kta, " + r.results.length + " baris").run();
    return r.results;
  });
}
// Terbitkan (baru, atau terbitkan ulang yang dicabut/tertunda) untuk satu anggota. akunSurel opsional: kaitkan ke akun aktif itu.
export async function ktaTerbit(env, akun, d) {
  gerbangAdm(akun);
  if (!JENIS_KTA.includes(d.jenis)) throw salah("jenis tidak sah");
  if (!tglSah(d.berlaku_sampai)) throw salah("tanggal tidak sah");
  return tanpaTabel(async () => {
    let akunId = null;
    if (d.akunSurel) {
      akunId = (await env.DB.prepare("SELECT id FROM akun WHERE surel = ? AND status = 'aktif'").bind(String(d.akunSurel).trim().toLowerCase()).first())?.id;
      if (!akunId) throw salah("akun tidak ditemukan");
    }
    const tahun = d.tahun_masuk ?? new Date().getUTCFullYear();
    try {
      const [, , , baca] = await env.DB.batch([
        env.DB.prepare("INSERT INTO kta (akun_id, anggota_id, jenis, nama_cetak, instansi, berlaku_sampai, status, tahun_masuk, nonce) VALUES (?1, ?2, ?3, ?4, ?5, ?6, 'aktif', ?7, ?8) " +
          "ON CONFLICT (anggota_id) DO UPDATE SET akun_id = COALESCE(excluded.akun_id, kta.akun_id), jenis = excluded.jenis, nama_cetak = excluded.nama_cetak, instansi = excluded.instansi, " +
          "berlaku_sampai = excluded.berlaku_sampai, status = 'aktif', tahun_masuk = COALESCE(kta.tahun_masuk, excluded.tahun_masuk), diubah = unixepoch()")
          .bind(akunId, d.anggotaId, d.jenis, d.nama, d.instansi ?? null, d.berlaku_sampai, tahun, d.nonce),
        env.DB.prepare(SQL_NOMOR.replace("WHERE id = ?", "WHERE anggota_id = ?")).bind(KODE_KTA[d.jenis], d.anggotaId),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke, ip_hash) SELECT ?, ?, 'tambah', 'kta', CAST(id AS TEXT), ?, ? FROM kta WHERE anggota_id = ?")
          .bind(akun.id, akun.peran, JSON.stringify({ ringkas: "terbit " + d.jenis + " sampai " + d.berlaku_sampai }), ip16(d.ipHash), d.anggotaId),
        env.DB.prepare("SELECT id, nomor_kta, akun_id FROM kta WHERE anggota_id = ?").bind(d.anggotaId),
      ]);
      return baca.results[0];
    } catch (e) { throw terjemah(e); }
  });
}
// aksi: setujui (klaim tertunda -> aktif, d: jenis, berlaku_sampai, nama?, instansi?), tolak (hapus klaim tertunda),
// perpanjang (d: berlaku_sampai), cabut. { ok } false bila baris tak ada atau keadaannya tak cocok.
export async function ktaAksi(env, akun, id, aksi, d = {}, ipHash = null) {
  gerbangAdm(akun);
  if (!["setujui", "tolak", "perpanjang", "cabut"].includes(aksi)) throw salah("aksi tidak dikenal");
  if (["setujui", "perpanjang"].includes(aksi) && !tglSah(d.berlaku_sampai)) throw salah("tanggal tidak sah");
  if (aksi === "setujui" && !JENIS_KTA.includes(d.jenis)) throw salah("jenis tidak sah");
  const bid = String(id);
  return tanpaTabel(async () => {
    try {
      if (aksi === "tolak") {
        const [h] = await env.DB.batch([
          env.DB.prepare("DELETE FROM kta WHERE id = ? AND status = 'tertunda' AND nomor_kta IS NULL").bind(id),
          env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke, ip_hash) SELECT ?, ?, 'hapus', 'kta', ?, ?, ? WHERE changes() > 0")
            .bind(akun.id, akun.peran, bid, JSON.stringify({ ringkas: "klaim ditolak" }), ip16(ipHash)),
        ]);
        return { ok: h.meta.changes > 0 };
      }
      const p = {
        setujui: ["UPDATE kta SET status = 'aktif', jenis = ?, berlaku_sampai = ?, nama_cetak = COALESCE(?, nama_cetak), instansi = COALESCE(?, instansi), tahun_masuk = COALESCE(tahun_masuk, ?), diubah = unixepoch() WHERE id = ? AND status = 'tertunda'",
          [d.jenis, d.berlaku_sampai, d.nama ?? null, d.instansi ?? null, new Date().getUTCFullYear(), id], "tambah", "klaim disetujui sebagai " + d.jenis],
        perpanjang: ["UPDATE kta SET berlaku_sampai = ?, diubah = unixepoch() WHERE id = ? AND status IN ('aktif','kedaluwarsa')", [d.berlaku_sampai, id], "ubah", "perpanjang sampai " + d.berlaku_sampai],
        cabut: ["UPDATE kta SET status = 'dicabut', diubah = unixepoch() WHERE id = ? AND status <> 'dicabut'", [id], "cabut", "kta dicabut"],
      }[aksi];
      const s = [
        env.DB.prepare(p[0]).bind(...p[1]),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke, ip_hash) SELECT ?, ?, ?, 'kta', ?, ?, ? WHERE changes() > 0")
          .bind(akun.id, akun.peran, p[2], bid, JSON.stringify({ ringkas: p[3] }), ip16(ipHash)),
      ];
      if (aksi === "setujui") s.push(env.DB.prepare(SQL_NOMOR).bind(KODE_KTA[d.jenis], id));
      const [h] = await env.DB.batch(s);
      return { ok: h.meta.changes > 0 };
    } catch (e) { throw terjemah(e); }
  });
}
// Atur masa berlaku massal: semua KTA aktif/kedaluwarsa (opsional satu jenis). Satu jejak berisi jumlah kartu.
export async function ktaMasa(env, akun, { berlaku_sampai, jenis = null, ipHash = null }) {
  gerbangAdm(akun);
  if (!tglSah(berlaku_sampai)) throw salah("tanggal tidak sah");
  if (jenis !== null && !JENIS_KTA.includes(jenis)) throw salah("jenis tidak sah");
  return tanpaTabel(async () => {
    const [h] = await env.DB.batch([
      env.DB.prepare(`UPDATE kta SET berlaku_sampai = ?1, diubah = unixepoch() WHERE status IN ('aktif','kedaluwarsa')${jenis ? " AND jenis = ?2" : ""}`).bind(...(jenis ? [berlaku_sampai, jenis] : [berlaku_sampai])),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke, ip_hash) VALUES (?, ?, 'ubah', 'kta', 'massal', json_object('ringkas', 'masa berlaku massal sampai ' || ? || ', ' || changes() || ' kartu'), ?)")
        .bind(akun.id, akun.peran, berlaku_sampai, ip16(ipHash)),
    ]);
    return { diubah: h.meta.changes };
  });
}

/* ========================================= sistem (tanpa peran) =================================== */
const BATCH = (env, s) => env.DB.batch(s);
const ip16 = (v) => (v && String(v).length === 16 ? String(v) : null);
const LEBAR = { "masuk-ip": 900, "masuk-surel": 900, "masuk-log": 60, aktivasi: 3600, "ganti-sandi": 3600, koreksi: 3600, "keluar-data": 3600,
  cari: 60, "riset-ai": 3600, "ringkasan-ai": 3600, kurasi: 3600, impor: 3600 };

export async function cariAkunUntukMasuk(env, surel) {
  if (typeof surel !== "string") return null;
  return (await env.DB.prepare(
    "SELECT id, surel, nama, peran, cakupan_prov, bahasa, status, garam, sandi, iterasi, wajib_ganti FROM akun WHERE surel = ?")
    .bind(surel.trim()).first()) ?? null;
}

// Masuk Google: sub tertaut menang; tanpa tautan, cocokkan surel ke akun aktif yang belum tertaut sub lain, lalu tautkan.
export async function cariAkunGoogle(env, sub, surel) {
  const kol = "a.id, a.surel, a.nama, a.peran, a.bahasa, a.status, a.wajib_ganti";
  const t = await env.DB.prepare(`SELECT ${kol} FROM akun_google g JOIN akun a ON a.id = g.akun_id WHERE g.sub = ?`).bind(String(sub)).first();
  if (t) return t;
  const a = await env.DB.prepare(`SELECT ${kol}, (SELECT 1 FROM akun_google WHERE akun_id = a.id) AS tertaut FROM akun a WHERE a.surel = ?`).bind(String(surel).trim()).first();
  if (!a || a.tertaut) return null;
  if (a.status === "aktif") await env.DB.prepare("INSERT OR IGNORE INTO akun_google (akun_id, sub) VALUES (?, ?)").bind(a.id, String(sub)).run();
  return a;
}

export async function catatSesi(env, { idHash, akunId, sampai, ipHash, info = null, lewat = null } = {}) {
  const k = kini();
  await BATCH(env, [
    env.DB.prepare("INSERT INTO sesi (id_hash, akun_id, dibuat, sampai, ip_hash) VALUES (?, ?, ?, ?, ?)").bind(idHash, akunId, k, sampai ?? k + 14 * 86400, ip16(ipHash)),
    env.DB.prepare("UPDATE akun SET masuk_terakhir = ? WHERE id = ?").bind(k, akunId),
    env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ip_hash) SELECT id, peran, 'masuk', ?, CAST(id AS TEXT), ? FROM akun WHERE id = ?").bind(lewat === "google" ? "sesi_google" : "sesi", ip16(ipHash), akunId),
  ]);
  // Info perangkat terpisah: migrasi 0019 belum diterapkan atau gagal simpan tidak boleh menggagalkan masuk.
  if (info) {
    try {
      await env.DB.prepare("INSERT INTO sesi_info (id_hash, perangkat, jenis, kota, wilayah, negara) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(idHash, info.perangkat ?? null, ["desktop", "ponsel", "tablet"].includes(info.jenis) ? info.jenis : "desktop", info.kota ?? null, info.wilayah ?? null, info.negara ?? null).run();
    } catch { /* abaikan */ }
  }
  return { ok: true };
}

// Penanda "terakhir aktif" sesi: tulis paling cepat tiap 10 menit per sesi per isolat (tanpa baca tambahan); gagal diam (0025 belum diterapkan).
const SENTUH = new Map();
async function sentuhSesi(env, idHash) {
  const k = Date.now();
  if (k - (SENTUH.get(idHash) ?? 0) < 600000) return;
  if (SENTUH.size > 500) SENTUH.clear();
  SENTUH.set(idHash, k);
  try { await env.DB.prepare("INSERT INTO sesi_aktif (id_hash, terakhir) VALUES (?, ?) ON CONFLICT (id_hash) DO UPDATE SET terakhir = excluded.terakhir").bind(idHash, kini()).run(); } catch { /* abaikan */ }
}
export async function bacaSesi(env, idHash) {
  if (typeof idHash !== "string" || idHash.length !== 64) return null;
  const r = (await env.DB.prepare(
    "SELECT a.id, a.surel, a.nama, a.peran, a.cakupan_prov, a.bahasa, a.status, a.wajib_ganti, s.sampai " +
    "FROM sesi s JOIN akun a ON a.id = s.akun_id WHERE s.id_hash = ? AND s.sampai > ? AND a.status = 'aktif'")
    .bind(idHash, kini()).first()) ?? null;
  if (r) await sentuhSesi(env, idHash);
  return r;
}

export async function akunAktif(env, id) {
  return !!(await env.DB.prepare("SELECT 1 AS x FROM akun WHERE id = ? AND status = 'aktif'").bind(id).first());
}

// Versi tautan ICS akun aktif: null = akun tak aktif; 0 bila belum pernah dicabut. Tabel belum ada (0044) = 0.
export async function icsVersi(env, id) {
  const a = await env.DB.prepare("SELECT 1 AS x FROM akun WHERE id = ? AND status = 'aktif'").bind(id).first();
  if (!a) return null;
  try { return (await env.DB.prepare("SELECT versi FROM akun_ics WHERE akun_id = ?").bind(id).first())?.versi ?? 0; }
  catch (e) { if (/no such table/i.test(String(e?.message) + String(e?.cause?.message))) return 0; throw e; }
}
// Cabut semua tautan ICS lama akun sendiri: naikkan versi + jejak dalam satu batch. Hasil versi baru.
export async function icsCabut(env, akun) {
  gerbangMasuk(akun);
  try {
    await env.DB.batch([
      env.DB.prepare("INSERT INTO akun_ics (akun_id, versi) VALUES (?, 1) ON CONFLICT(akun_id) DO UPDATE SET versi = versi + 1").bind(akun.id),
      jejakAdm(env, akun, "cabut", "akun_ics", akun.id, "cabut tautan kalender"),
    ]);
  } catch (e) {
    if (/no such table/i.test(String(e?.message) + String(e?.cause?.message))) { console.error("skema: tabel akun_ics belum ada, migrasi belum diterapkan"); throw new Galat("layanan", 503); }
    throw terjemah(e);
  }
  return icsVersi(env, akun.id);
}

export async function hapusSesi(env, idHash) {
  const [, hapus] = await BATCH(env, [
    env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id) SELECT a.id, a.peran, 'keluar', 'sesi', CAST(a.id AS TEXT) FROM sesi s JOIN akun a ON a.id = s.akun_id WHERE s.id_hash = ?").bind(idHash),
    env.DB.prepare("DELETE FROM sesi WHERE id_hash = ?").bind(idHash),
  ]);
  return { dihapus: hapus.meta.changes };
}

// kunci: "aksi:nilai" (mis. "masuk-ip:<ipHash>") atau { aksi, kunci }. jendela: lebar detik (bawaan tabel LEBAR per aksi).
export async function catatLaju(env, kunci, jendela, sekarang = kini()) {
  let aksi, nilai;
  if (kunci && typeof kunci === "object") ({ aksi, kunci: nilai } = kunci);
  else { const i = String(kunci).indexOf(":"); aksi = String(kunci).slice(0, i); nilai = String(kunci).slice(i + 1); }
  const lebar = Number.isInteger(jendela) && jendela > 0 ? jendela : LEBAR[aksi];
  if (!lebar || !nilai || !(aksi in LEBAR)) throw salah("kunci laju tidak sah");
  const r = await env.DB.prepare(
    "INSERT INTO laju (kunci, aksi, jendela) VALUES (?, ?, ?) ON CONFLICT (kunci, aksi, jendela) DO UPDATE SET jumlah = jumlah + 1 RETURNING jumlah")
    .bind(String(nilai).slice(0, 100), aksi, Math.floor(sekarang / lebar)).first();
  return r.jumlah;
}

// Baca-saja pasangan catatLaju: jumlah hit jendela berjalan tanpa menaikkan (0 bila belum ada baris). Tanpa tulis, tanpa jejak.
export async function bacaLaju(env, kunci, jendela, sekarang = kini()) {
  let aksi, nilai;
  if (kunci && typeof kunci === "object") ({ aksi, kunci: nilai } = kunci);
  else { const i = String(kunci).indexOf(":"); aksi = String(kunci).slice(0, i); nilai = String(kunci).slice(i + 1); }
  const lebar = Number.isInteger(jendela) && jendela > 0 ? jendela : LEBAR[aksi];
  if (!lebar || !nilai || !(aksi in LEBAR)) throw salah("kunci laju tidak sah");
  const r = await env.DB.prepare("SELECT jumlah FROM laju WHERE kunci = ? AND aksi = ? AND jendela = ?")
    .bind(String(nilai).slice(0, 100), aksi, Math.floor(sekarang / lebar)).first();
  return r?.jumlah ?? 0;
}

// Pasangan catatLaju: turunkan satu hit jendela berjalan (login benar mengembalikan jatah surel). Tanpa jejak, tidak pernah di bawah 0.
export async function kurangiLaju(env, kunci, jendela, sekarang = kini()) {
  const i = String(kunci).indexOf(":"), aksi = String(kunci).slice(0, i), nilai = String(kunci).slice(i + 1);
  const lebar = Number.isInteger(jendela) && jendela > 0 ? jendela : LEBAR[aksi];
  if (!lebar || !nilai || !(aksi in LEBAR)) throw salah("kunci laju tidak sah");
  // CHECK jumlah >= 1 (0006): baris berjumlah 1 dihapus, bukan diturunkan ke 0.
  const b = [String(nilai).slice(0, 100), aksi, Math.floor(sekarang / lebar)];
  await env.DB.batch([
    env.DB.prepare("UPDATE laju SET jumlah = jumlah - 1 WHERE kunci = ? AND aksi = ? AND jendela = ? AND jumlah > 1").bind(...b),
    env.DB.prepare("DELETE FROM laju WHERE kunci = ? AND aksi = ? AND jendela = ? AND jumlah <= 1").bind(...b),
  ]);
}

// Dua langkah: periksa (tanpa menghanguskan) lalu pakai (hangus + set sandi, satu batch atomik).
export async function periksaTautanAktivasi(env, tokenHash) {
  if (typeof tokenHash !== "string" || tokenHash.length !== 64) return null;
  return (await env.DB.prepare(
    "SELECT id, surel, nama, peran, status FROM akun WHERE aktivasi_hash = ? AND aktivasi_sampai > ? AND status <> 'nonaktif'")
    .bind(tokenHash, kini()).first()) ?? null;
}
// Dengan (hash, garam, iterasi): hangus + sandi + aktif + cabut sesi + jejak, atomik; dua pemakaian bersamaan, satu menang.
// Tanpa sandi (alias lama): hanya klaim atomik (UPDATE ... RETURNING); pemanggil lalu memanggil ubahSandi.
export async function pakaiTautanAktivasi(env, tokenHash, hash, garam, iterasi) {
  if (typeof tokenHash !== "string" || tokenHash.length !== 64) return null;
  const k = kini();
  if (hash === undefined) {
    return (await env.DB.prepare(
      "UPDATE akun SET aktivasi_hash = NULL, aktivasi_sampai = NULL WHERE aktivasi_hash = ? AND aktivasi_sampai > ? AND status <> 'nonaktif' RETURNING id, surel, nama, peran, status")
      .bind(tokenHash, k).first()) ?? null;
  }
  const [, , , upd] = await BATCH(env, [
    env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id) SELECT id, peran, CASE status WHEN 'menunggu' THEN 'aktivasi' ELSE 'ganti-sandi' END, 'akun', CAST(id AS TEXT) FROM akun WHERE aktivasi_hash = ? AND aktivasi_sampai > ? AND status <> 'nonaktif'").bind(tokenHash, k),
    env.DB.prepare("DELETE FROM sesi WHERE akun_id IN (SELECT id FROM akun WHERE aktivasi_hash = ? AND aktivasi_sampai > ? AND status <> 'nonaktif')").bind(tokenHash, k),
    env.DB.prepare("SELECT 1").bind(),
    env.DB.prepare("UPDATE akun SET sandi = ?, garam = ?, iterasi = ?, wajib_ganti = 0, aktivasi_hash = NULL, aktivasi_sampai = NULL, status = CASE status WHEN 'menunggu' THEN 'aktif' ELSE status END " +
      "WHERE aktivasi_hash = ? AND aktivasi_sampai > ? AND status <> 'nonaktif' RETURNING id, surel, nama, peran, status").bind(hash, garam, iterasi, tokenHash, k),
  ]);
  return upd.results[0] ?? null;
}

export async function ubahSandi(env, akunId, hash, garam, iterasi, kecualiIdHash = null) {
  const [, , r] = await BATCH(env, [
    env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id) SELECT id, peran, CASE status WHEN 'menunggu' THEN 'aktivasi' ELSE 'ganti-sandi' END, 'akun', CAST(id AS TEXT) FROM akun WHERE id = ? AND status <> 'nonaktif'").bind(akunId),
    env.DB.prepare("DELETE FROM sesi WHERE akun_id = ? AND id_hash <> ?").bind(akunId, kecualiIdHash ?? ""),
    env.DB.prepare("UPDATE akun SET sandi = ?, garam = ?, iterasi = ?, wajib_ganti = 0, aktivasi_hash = NULL, aktivasi_sampai = NULL, " +
      "status = CASE status WHEN 'menunggu' THEN 'aktif' ELSE status END WHERE id = ? AND status <> 'nonaktif'").bind(hash, garam, iterasi, akunId),
  ]);
  return { ok: r.meta.changes === 1 };
}

// Jejak untuk peristiwa tanpa tulis data (mis. masuk-gagal), pernyataan tetap.
// ringkas (opsional, maks 120): catatan pendek untuk layar Jejak, mis. surel yang sudah disamarkan pada masuk-gagal.
export async function jejakTulis(env, { siapa = null, peran = "publik", aksi, tabel, barisId = null, ipHash = null, ringkas = null } = {}) {
  await env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke, ip_hash) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .bind(siapa, peran, aksi, tabel, barisId, ringkas ? JSON.stringify({ ringkas: String(ringkas).slice(0, 120) }) : null, ip16(ipHash)).run();
}

export async function sapu(env, sekarang = kini()) {
  const [a, b, c] = await BATCH(env, [
    env.DB.prepare("DELETE FROM sesi WHERE sampai < ?").bind(sekarang),
    // jendela berskala per aksi; CASE dibangun dari konstanta LEBAR (bukan masukan). Hapus yang berakhir > 1 hari lalu.
    // jendela < 1e5 = indeks jendela HARIAN (catatLaju(.., 86400)); LEBAR[aksi] tak berlaku bagi baris itu.
    env.DB.prepare(`DELETE FROM laju WHERE (jendela + 1) * CASE WHEN jendela < 100000 THEN 86400 ELSE CASE aksi ${Object.entries(LEBAR).map(([a, w]) => `WHEN '${a}' THEN ${w}`).join(" ")} ELSE 3600 END END < ?`).bind(sekarang - 86400),
    env.DB.prepare("UPDATE akun SET aktivasi_hash = NULL, aktivasi_sampai = NULL WHERE aktivasi_sampai < ?").bind(sekarang),
  ]);
  // penanda "terakhir aktif" yatim (sesinya sudah hilang); tabel 0025 belum ada = lewati
  await env.DB.prepare("DELETE FROM sesi_aktif WHERE id_hash NOT IN (SELECT id_hash FROM sesi)").run().catch(() => {});
  // gelombang 4: undangan organisasi kedaluwarsa (0045) dan perkenalan 30 hari tanpa gerak (0046); tabel belum ada = lewati
  const g4 = { undangan: await orgUndanganSapu(env, sekarang).catch(() => null), perkenalan: await perkenalanSapu(env, sekarang).catch(() => null) };
  return { sesi: a.meta.changes, laju: b.meta.changes, tautan: c.meta.changes, ...g4 };
}
// Rehash diam-diam ke iterasi lebih tinggi saat masuk: sandi sama, TANPA mencabut sesi atau menyentuh status (dipakai sesi.js).
export async function rehashSandi(env, akunId, hash, garam, iterasi) {
  await env.DB.prepare("UPDATE akun SET sandi = ?, garam = ?, iterasi = ? WHERE id = ? AND status = 'aktif'").bind(hash, garam, iterasi, akunId).run();
}
/* ========================= Profil saya 0018: profil sendiri + lihat profil anggota lain sesuai privasi ========================= */
// Akun hanya menulis profil/riwayat/foto miliknya (akun_id selalu dari sesi, tak pernah dari badan). Anggota lain hanya melihat bagian yang diizinkan
// pemiliknya ("semua"); admin dan super melihat semuanya. Hasil null = migrasi 0018 belum diterapkan (rute membalas 503). Jejak hanya memuat NAMA bidang yang berubah (K20).
export const BAGIAN_PRIVASI = ["foto", "pekerjaan", "lokasi", "bio", "keahlian", "tautan", "riwayat", "kontak"];
const PRIVASI_BAWAAN = { foto: "semua", pekerjaan: "semua", lokasi: "semua", bio: "semua", keahlian: "semua", tautan: "semua", riwayat: "semua", kontak: "admin" };
export const JENIS_RIWAYAT = ["pendidikan", "pengalaman", "sertifikasi", "publikasi"];
export const MAKS_RIWAYAT = 15; // per jenis
const KOLOM_PROFIL = ["gelar", "jabatan", "instansi", "organisasi_id", "kota", "kode_prov", "bio", "telepon"];
const uraiP = (s, bawaan) => { try { const v = JSON.parse(s); return v && typeof v === "object" ? v : bawaan; } catch { return bawaan; } };
const privasiPenuh = (s) => ({ ...PRIVASI_BAWAAN, ...Object.fromEntries(Object.entries(uraiP(s, {})).filter(([k, v]) => k in PRIVASI_BAWAAN && (v === "semua" || v === "admin"))) });

// Satu profil: { ada:false } bila akun tak ada/nonaktif. Bidang yang tak boleh dilihat peminta TIDAK ikut dikirim (bukan disamarkan).
export async function profilBaca(env, akun, id) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const a = await env.DB.prepare("SELECT id, nama, surel, peran FROM akun WHERE id = ? AND status = 'aktif'").bind(id).first();
    if (!a) return { ada: false };
    const [p, r] = await env.DB.batch([
      env.DB.prepare("SELECT * FROM profil WHERE akun_id = ?").bind(id),
      env.DB.prepare("SELECT id, jenis, isi FROM profil_riwayat WHERE akun_id = ? ORDER BY jenis, urut, id").bind(id),
    ]);
    const row = p.results[0] ?? null;
    const kta = await tanpaTabel(() => env.DB.prepare("SELECT jenis, tahun_masuk, nomor_kta FROM kta WHERE akun_id = ? AND status = 'aktif'").bind(id).first());
    const asal = row ?? (await tanpaTabel(() => env.DB.prepare("SELECT instansi, telepon FROM akun_profil WHERE akun_id = ?").bind(id).first())) ?? {};
    const diri = a.id === akun.id, penuh = diri || ADM_HAK.includes(akun.peran);
    const pv = privasiPenuh(row?.privasi);
    const lihat = (b) => penuh || pv[b] === "semua";
    const o = { ada: true, id: a.id, nama: a.nama, diri, lengkap: penuh, kta: kta ? { jenis: kta.jenis, tahun_masuk: kta.tahun_masuk, ...(penuh ? { nomor: kta.nomor_kta } : {}) } : null };
    if (lihat("foto")) o.foto = row?.foto_kunci ? row.diubah : null;
    if (lihat("pekerjaan")) Object.assign(o, { gelar: row?.gelar ?? null, jabatan: row?.jabatan ?? null, instansi: asal.instansi ?? null, organisasi_id: row?.organisasi_id ?? null });
    if (lihat("lokasi")) Object.assign(o, { kota: row?.kota ?? null, kode_prov: row?.kode_prov ?? null });
    if (lihat("bio")) o.bio = row?.bio ?? null;
    if (lihat("keahlian")) o.keahlian = uraiP(row?.keahlian, []);
    if (lihat("tautan")) o.tautan = uraiP(row?.tautan, {});
    if (lihat("kontak")) o.kontak = { surel: a.surel, telepon: asal.telepon ?? null };
    const tam = await tanpaTabel(() => env.DB.prepare("SELECT bahasa, sampul FROM profil_tambah WHERE akun_id = ?").bind(id).first());
    if (lihat("foto")) o.sampul = tam?.sampul ?? null;
    if (lihat("riwayat")) {
      o.bahasa = uraiP(tam?.bahasa, []);
      o.riwayat = Object.fromEntries(JENIS_RIWAYAT.map((j) => [j, []]));
      for (const x of r.results) o.riwayat[x.jenis]?.push({ id: x.id, ...uraiP(x.isi, {}) });
    }
    if (penuh) { o.privasi = pv; o.peran = a.peran; }
    return o;
  });
}

// d = kunci sah saja (rute memvalidasi). Gabung ke baris lama lalu tulis utuh; instansi dan telepon disalin ke akun_profil (Pustaka) bila ikut berubah.
export async function profilSimpan(env, akun, d) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const lama = await env.DB.prepare("SELECT * FROM profil WHERE akun_id = ?").bind(akun.id).first();
    const dasar = lama ?? (await tanpaTabel(() => env.DB.prepare("SELECT instansi, telepon FROM akun_profil WHERE akun_id = ?").bind(akun.id).first())) ?? {};
    const b = { ...dasar, ...d };
    const kunci = Object.keys(d);
    // Nama akun: anti-peniruan, nama baru wajib berbagi minimal satu kata (>= 3 huruf, tanpa beda besar-kecil) dengan nama lama.
    let ubahNama = null;
    if ("nama" in d) {
      const kata = (t) => new Set(String(t).toLowerCase().match(/\p{L}{3,}/gu) ?? []);
      const lamaNama = (await env.DB.prepare("SELECT nama FROM akun WHERE id = ?").bind(akun.id).first())?.nama ?? "";
      const baru = kata(d.nama);
      if (![...kata(lamaNama)].some((w) => baru.has(w))) throw salah("nama baru harus memuat satu kata dari nama lama");
      ubahNama = [env.DB.prepare("UPDATE akun SET nama = ? WHERE id = ?").bind(d.nama, akun.id), jejakAdm(env, akun, "ubah", "akun", akun.id, "ubah nama")];
    }
    const privasi = JSON.stringify(privasiPenuh(JSON.stringify({ ...uraiP(lama?.privasi, {}), ...(d.privasi ?? {}) })));
    const js = (v, bawaan) => JSON.stringify(typeof v === "string" ? uraiP(v, bawaan) : v ?? bawaan); // baris lama = teks JSON, masukan baru = objek
    const nilai = [...KOLOM_PROFIL.map((k) => b[k] ?? null), js(b.keahlian, []), js(b.tautan, {}), privasi];
    const upsert = env.DB.prepare(
      "INSERT INTO profil (akun_id, " + KOLOM_PROFIL.join(", ") + ", keahlian, tautan, privasi, diubah) VALUES (?, " + "?, ".repeat(KOLOM_PROFIL.length + 3) + "unixepoch()) " +
      "ON CONFLICT (akun_id) DO UPDATE SET " + [...KOLOM_PROFIL, "keahlian", "tautan", "privasi"].map((k) => `${k} = excluded.${k}`).join(", ") + ", diubah = unixepoch()").bind(akun.id, ...nilai);
    const jej = jejakAdm(env, akun, "ubah", "profil", akun.id, "ubah profil: " + kunci.join(","));
    const salin = ("instansi" in d || "telepon" in d)
      ? env.DB.prepare("INSERT INTO akun_profil (akun_id, instansi, telepon, diubah) VALUES (?, ?, ?, unixepoch()) ON CONFLICT (akun_id) DO UPDATE SET instansi = excluded.instansi, telepon = excluded.telepon, diubah = unixepoch()")
        .bind(akun.id, b.instansi ? String(b.instansi).slice(0, 120) : null, b.telepon ?? null)
      : null;
    // bahasa dan sampul ada di profil_tambah (0019); baris lama dibaca dulu supaya kunci yang tak dikirim tidak terhapus.
    let tambah = null;
    if ("bahasa" in d || "sampul" in d) {
      const t0 = await tanpaTabel(() => env.DB.prepare("SELECT bahasa, sampul FROM profil_tambah WHERE akun_id = ?").bind(akun.id).first());
      tambah = env.DB.prepare("INSERT INTO profil_tambah (akun_id, bahasa, sampul, diubah) VALUES (?, ?, ?, unixepoch()) ON CONFLICT (akun_id) DO UPDATE SET bahasa = excluded.bahasa, sampul = excluded.sampul, diubah = unixepoch()")
        .bind(akun.id, JSON.stringify("bahasa" in d ? d.bahasa : uraiP(t0?.bahasa, [])), "sampul" in d ? d.sampul : t0?.sampul ?? null);
    }
    const aksiBatch = [upsert, ...(salin ? [salin] : []), ...(tambah ? [tambah] : []), ...(ubahNama ?? []), jej];
    try { await env.DB.batch(aksiBatch); }
    catch (e) {
      const m = String(e?.message) + String(e?.cause?.message);
      if (salin && /akun_profil/.test(m)) await env.DB.batch(aksiBatch.filter((x) => x !== salin)); // migrasi 0012 belum ada: lewati salinan
      else if (tambah && /profil_tambah/.test(m)) await env.DB.batch(aksiBatch.filter((x) => x !== tambah)); // migrasi 0019 belum ada: lewati bahasa/sampul
      else throw terjemah(e);
    }
    return { ok: true };
  });
}

// Siapa boleh melihat foto id: dirinya, admin, atau bila bagian "foto" bernilai "semua". { ada:false } bila tak boleh/tak ada (404 tak membedakan).
export async function profilFotoKunci(env, akun, id) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const r = await env.DB.prepare("SELECT p.foto_kunci, p.privasi, p.diubah FROM profil p JOIN akun a ON a.id = p.akun_id WHERE p.akun_id = ? AND a.status = 'aktif'").bind(id).first();
    if (!r?.foto_kunci) return { ada: false };
    if (!(id === akun.id || ADM_HAK.includes(akun.peran) || privasiPenuh(r.privasi).foto === "semua")) return { ada: false };
    return { ada: true, kunci: r.foto_kunci, v: r.diubah };
  });
}

export async function profilFotoSet(env, akun, kunci) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    try {
      await env.DB.batch([
        env.DB.prepare("INSERT INTO profil (akun_id, foto_kunci) VALUES (?, ?) ON CONFLICT (akun_id) DO UPDATE SET foto_kunci = excluded.foto_kunci, diubah = unixepoch()").bind(akun.id, kunci),
        jejakAdm(env, akun, "ubah", "profil", akun.id, kunci ? "ganti foto profil" : "hapus foto profil"),
      ]);
    } catch (e) { throw terjemah(e); }
    return { ok: true };
  });
}

export async function profilRiwayatTambah(env, akun, jenis, isi) {
  gerbangMasuk(akun);
  if (!JENIS_RIWAYAT.includes(jenis)) throw salah("jenis riwayat tidak sah");
  return tanpaTabel(async () => {
    try {
      // Batas dan sisip dalam SATU pernyataan (tinjauan keamanan 15 Nov 2026): dua permintaan bersamaan tidak bisa melewati MAKS_RIWAYAT.
      const [r] = await env.DB.batch([
        env.DB.prepare(`INSERT INTO profil_riwayat (akun_id, jenis, isi, urut) SELECT ?, ?, ?, (SELECT COALESCE(MAX(urut), 0) + 1 FROM profil_riwayat WHERE akun_id = ? AND jenis = ?)
          WHERE (SELECT COUNT(*) FROM profil_riwayat WHERE akun_id = ? AND jenis = ?) < ${MAKS_RIWAYAT}`).bind(akun.id, jenis, JSON.stringify(isi), akun.id, jenis, akun.id, jenis),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'tambah', 'profil_riwayat', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, String(akun.id), JSON.stringify({ ringkas: "tambah riwayat " + jenis })),
      ]);
      if (!r.meta.changes) throw mk("konflik", 409, "riwayat penuh");
      return { ada: true, id: r.meta.last_row_id };
    } catch (e) { throw terjemah(e); }
  });
}

export async function profilRiwayatUbah(env, akun, rid, jenis, isi) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("UPDATE profil_riwayat SET isi = ?, diubah = unixepoch() WHERE id = ? AND akun_id = ? AND jenis = ?").bind(JSON.stringify(isi), rid, akun.id, jenis),
        jejakAdm(env, akun, "ubah", "profil_riwayat", akun.id, "ubah riwayat"),
      ]);
      return { ada: r.meta.changes === 1 };
    } catch (e) { throw terjemah(e); }
  });
}

export async function profilRiwayatHapus(env, akun, rid) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare("DELETE FROM profil_riwayat WHERE id = ? AND akun_id = ?").bind(rid, akun.id),
      jejakAdm(env, akun, "hapus", "profil_riwayat", akun.id, "hapus riwayat"),
    ]);
    return { ada: r.meta.changes === 1 };
  });
}

// Sesi aktif milik sendiri (tanpa hash; hanya penanda "perangkat ini") dan cabut semua sesi lain.
export async function sesiSayaDaftar(env, akun, idHashIni) {
  gerbangMasuk(akun);
  // sid = 16 hex pertama hash token (pegangan cabut per sesi; tak cukup untuk memalsukan sesi). Tabel sesi_info (0019) belum ada = tanpa info.
  const dasar = "SELECT s.id_hash, s.dibuat, s.sampai";
  const sql = (info) => dasar + (info ? ", i.perangkat, i.jenis, i.kota, i.wilayah, i.negara FROM sesi s LEFT JOIN sesi_info i ON i.id_hash = s.id_hash" : " FROM sesi s") + " WHERE s.akun_id = ? AND s.sampai > ? ORDER BY s.dibuat DESC LIMIT 20";
  let r;
  try { r = await env.DB.prepare(sql(true)).bind(akun.id, kini()).all(); }
  catch (e) { if (!/no such table/i.test(String(e?.message) + String(e?.cause?.message))) throw e; r = await env.DB.prepare(sql(false)).bind(akun.id, kini()).all(); }
  return r.results.map((s) => ({ ini: s.id_hash === idHashIni, sid: s.id_hash.slice(0, 16), dibuat: s.dibuat, sampai: s.sampai, perangkat: s.perangkat ?? null, jenis: s.jenis ?? null, kota: s.kota ?? null, wilayah: s.wilayah ?? null, negara: s.negara ?? null }));
}
// Cabut satu sesi LAIN milik akun sendiri menurut sid; sesi ini tidak bisa dicabut lewat jalur ini (pakai keluar).
export async function sesiSayaCabut(env, akun, idHashIni, sid) {
  gerbangMasuk(akun);
  if (!/^[0-9a-f]{16}$/.test(String(sid))) throw salah("sid tidak sah");
  const [r] = await env.DB.batch([
    env.DB.prepare("DELETE FROM sesi WHERE akun_id = ? AND substr(id_hash, 1, 16) = ? AND id_hash <> ?").bind(akun.id, sid, idHashIni),
    env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'cabut', 'sesi', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, String(akun.id), JSON.stringify({ ringkas: "keluarkan satu perangkat" })),
  ]);
  return { dicabut: r.meta.changes };
}
export async function sesiSayaCabutLain(env, akun, idHashIni) {
  gerbangMasuk(akun);
  const [r] = await env.DB.batch([
    env.DB.prepare("DELETE FROM sesi WHERE akun_id = ? AND id_hash <> ?").bind(akun.id, idHashIni),
    jejakAdm(env, akun, "cabut", "sesi", akun.id, "keluar dari perangkat lain"),
  ]);
  return { dicabut: r.meta.changes };
}

/* ========================= Beranda admin + keamanan akun (0025) ========================= */
// Semua hanya admin dan super. Hitungan beranda = COUNT terindeks, satu panggilan; tabel yang belum ada dihitung 0.
const hitungSatu = (env, sql, ...b) => env.DB.prepare(sql).bind(...b).first().then((r) => r?.n ?? 0)
  .catch((e) => { if (/no such table/i.test(String(e?.message) + String(e?.cause?.message))) return 0; throw e; });

// Periode dasbor (WIB). Salah = 400. Tanpa parameter = hari ini. Banding = jendela sama panjang tepat sebelumnya.
const RE_TGL = /^\d{4}-\d{2}-\d{2}$/;
const tglPeriodeSah = (t) => typeof t === "string" && RE_TGL.test(t) && !Number.isNaN(Date.parse(t + "T00:00:00Z")) && new Date(t + "T00:00:00Z").toISOString().slice(0, 10) === t;
const tglGeser = (t, hari) => new Date(Date.parse(t + "T00:00:00Z") + hari * 86400000).toISOString().slice(0, 10);
const detikWib = (t) => Date.parse(t + "T00:00:00Z") / 1000 - 7 * 3600; // awal hari WIB dalam epoch detik
const periodeAdm = (q, sekarang) => {
  const kini = tglLalin(sekarang);
  const dari = q?.dari ?? q?.sampai ?? kini, sampai = q?.sampai ?? dari;
  if (!tglPeriodeSah(dari) || !tglPeriodeSah(sampai) || sampai < dari) throw mk("masukan_salah", 400, "periode tidak sah");
  const len = (Date.parse(sampai) - Date.parse(dari)) / 86400000 + 1;
  if (len > 400) throw mk("masukan_salah", 400, "periode > 400 hari");
  return { dari, sampai, len, banding_dari: tglGeser(dari, -len), banding_sampai: tglGeser(dari, -1) };
};
// {n, banding} untuk satu tabel/kolom waktu (detik); satu pindai atas dua jendela. Tabel belum ada = null.
const hitungDua = (env, tabel, kolom, P) => tanpaTabel(async () => {
  const s = detikWib(P.dari), e = detikWib(tglGeser(P.sampai, 1)), bs = detikWib(P.banding_dari);
  const r = await env.DB.prepare(`SELECT COALESCE(SUM(${kolom} >= ?), 0) AS n, COALESCE(SUM(${kolom} < ?), 0) AS b FROM ${tabel} WHERE ${kolom} >= ? AND ${kolom} < ?`).bind(s, s, bs, e).first();
  return { n: r.n, banding: r.b };
});
const jumlahDua = (xs) => xs.every((x) => x == null) ? null : { n: xs.reduce((a, x) => a + (x?.n ?? 0), 0), banding: xs.reduce((a, x) => a + (x?.banding ?? 0), 0) };
const harianSql = (env, tabel, kolom, P) => tanpaTabel(async () => (await env.DB.prepare(`SELECT date(${kolom} + 25200, 'unixepoch') AS t, COUNT(*) AS n FROM ${tabel} WHERE ${kolom} >= ? AND ${kolom} < ? GROUP BY t`).bind(detikWib(P.dari), detikWib(tglGeser(P.sampai, 1))).all()).results);
const PULAU = (k) => { const a = +String(k)[0]; return a === 1 || +k === 21 ? "Sumatera" : a === 3 ? "Jawa" : a === 5 ? "Bali-Nusa Tenggara" : a === 6 ? "Kalimantan" : a === 7 ? "Sulawesi" : a === 8 ? "Maluku" : "Papua"; };

export async function ringkasAdmin(env, akun, sekarang = Date.now(), q = {}) {
  gerbangAdm(akun);
  const P = periodeAdm(q, sekarang);
  const n = Math.floor(sekarang / 1000);
  const usulan = USULAN_UTAS.map(() => "?").join(",");
  const [pendaftar, bukti, koreksi, klaim, ajuan, wilayah, orang, pesan, konsultasi, langganan, jam, perkenalan] = await Promise.all([
    hitungSatu(env, "SELECT COUNT(*) AS n FROM pendaftaran WHERE status = 'menunggu'"),
    hitungSatu(env, "SELECT COUNT(*) AS n FROM pendaftaran_bukti WHERE status = 'menunggu'"),
    hitungSatu(env, "SELECT COUNT(*) AS n FROM koreksi_usul WHERE status = 'baru'"),
    hitungSatu(env, "SELECT COUNT(*) AS n FROM org_klaim WHERE status = 'baru'"),
    hitungSatu(env, "SELECT COUNT(*) AS n FROM org_ajuan WHERE status = 'baru'"),
    hitungSatu(env, "SELECT COUNT(*) AS n FROM wilayah_ajuan WHERE status = 'baru'"),
    hitungSatu(env, "SELECT COUNT(*) AS n FROM orang_klaim WHERE status = 'baru'"),
    hitungSatu(env, "SELECT COUNT(*) AS n FROM pesan_utas WHERE status = 'baru'"),
    hitungSatu(env, `SELECT COUNT(*) AS n FROM kons_utas WHERE status = 'terbuka' AND tersembunyi = 0 AND jenis IN (${usulan})`, ...USULAN_UTAS),
    hitungSatu(env, "SELECT COUNT(*) AS n FROM langganan WHERE status = 'aktif' AND dibuat >= ?", n - 7 * 86400),
    tanpaTabel(async () => (await env.DB.prepare("SELECT tgl, kunci, n FROM lalin WHERE dim = 'jam' AND tgl >= ?").bind(tglLalin(sekarang - HARI_MS)).all()).results),
    // G45-207: perkenalan yang menunggu tindakan sekretariat (menunggu_target menunggu sasaran, bukan sekretariat); tabel 0046 belum ada = 0
    tanpaTabel(() => hitungSatu(env, "SELECT COUNT(*) AS n FROM perkenalan WHERE status IN ('baru','ditinjau','disetujui_target','diteruskan')"), true).then((n) => n ?? 0),
  ]);
  const { total24 } = lalin24(jam ?? [], sekarang);
  const s30 = n - 30 * 86400;
  const [pend, kor, pes, kon, lang, k1, k2, k3, k4, aktif, lalinHari, hPend, hKor, hPes, wPend, wAjuan, wKeg, wAdm] = await Promise.all([
    hitungDua(env, "pendaftaran", "dibuat", P), hitungDua(env, "koreksi_usul", "dibuat_pada", P), hitungDua(env, "pesan_utas", "dibuat", P),
    hitungDua(env, "kons_utas", "dibuat", P), hitungDua(env, "langganan", "dibuat", P),
    hitungDua(env, "org_klaim", "dibuat", P), hitungDua(env, "org_ajuan", "dibuat", P), hitungDua(env, "wilayah_ajuan", "dibuat", P), hitungDua(env, "orang_klaim", "dibuat", P),
    tanpaTabel(() => env.DB.prepare("SELECT COUNT(*) AS n FROM akun WHERE status = 'aktif'").first().then((r) => r.n)),
    tanpaTabel(async () => (await env.DB.prepare("SELECT tgl, n FROM lalin WHERE dim = 'jenis' AND kunci = 'orang' AND tgl >= ? AND tgl <= ?").bind(P.banding_dari, P.sampai).all()).results),
    harianSql(env, "pendaftaran", "dibuat", P), harianSql(env, "koreksi_usul", "dibuat_pada", P), harianSql(env, "pesan_utas", "dibuat", P),
    tanpaTabel(async () => (await env.DB.prepare("SELECT prov, SUM(status = 'disetujui') AS anggota, SUM(status = 'menunggu') AS menunggu FROM pendaftaran WHERE prov IS NOT NULL GROUP BY prov").all()).results),
    tanpaTabel(async () => (await env.DB.prepare("SELECT kode_prov AS prov, COUNT(*) AS menunggu FROM wilayah_ajuan WHERE status = 'baru' GROUP BY kode_prov").all()).results),
    tanpaTabel(async () => (await env.DB.prepare("SELECT kode_prov AS prov, COUNT(*) AS n FROM wilayah_ajuan WHERE jenis = 'kegiatan' AND status = 'setuju' AND dibuat >= ? GROUP BY kode_prov").bind(s30).all()).results),
    tanpaTabel(async () => (await env.DB.prepare("SELECT kode_prov AS prov FROM wilayah_akun UNION SELECT cakupan_prov FROM akun WHERE peran = 'wilayah' AND status = 'aktif' AND cakupan_prov IS NOT NULL").all()).results),
  ]);
  // pengunjung: jumlah 'orang' per hari (dim 'jenis', disimpan permanen) dalam jendela periode dan banding.
  const jml = (a, b) => (lalinHari ?? []).filter((x) => x.tgl >= a && x.tgl <= b).reduce((t, x) => t + x.n, 0);
  const pengunjung = lalinHari == null ? null : { n: jml(P.dari, P.sampai), banding: jml(P.banding_dari, P.banding_sampai) };
  const mp = (xs) => Object.fromEntries((xs ?? []).map((x) => [x.t ?? x.tgl, x.n]));
  const mPend = mp(hPend), mKor = mp(hKor), mPes = mp(hPes), mLal = mp(lalinHari);
  const harian = [];
  for (let tgl = P.dari; tgl <= P.sampai; tgl = tglGeser(tgl, 1)) harian.push({ tgl, pendaftar_baru: hPend == null ? null : mPend[tgl] ?? 0, koreksi_masuk: hKor == null ? null : mKor[tgl] ?? 0, pesan_masuk: hPes == null ? null : mPes[tgl] ?? 0, pengunjung: lalinHari == null ? null : mLal[tgl] ?? 0 });
  const byProv = (xs) => Object.fromEntries((xs ?? []).map((x) => [x.prov, x]));
  const dP = byProv(wPend), dA = byProv(wAjuan), dK = byProv(wKeg), adm = new Set((wAdm ?? []).map((x) => x.prov));
  const papan_wilayah = Object.entries(PROV).map(([kode, [nama]]) => ({
    kode_prov: kode, nama, pulau: PULAU(kode),
    anggota: wPend == null ? null : dP[kode]?.anggota ?? 0,
    menunggu: wPend == null && wAjuan == null ? null : (dP[kode]?.menunggu ?? 0) + (dA[kode]?.menunggu ?? 0),
    kegiatan_30h: wKeg == null ? null : dK[kode]?.n ?? 0,
    admin_ada: adm.has(kode),
  }));
  return {
    antrean: { pendaftar, bukti, koreksi, portal: klaim + ajuan + wilayah + orang, portal_rinci: { klaim, ajuan, wilayah, orang }, pesan, konsultasi, langganan, perkenalan },
    pengunjung24: { orang: total24.orang, ai: total24.ai_jawab + total24.ai_crawl },
    waktu: n,
    periode: {
      dari: P.dari, sampai: P.sampai, banding_dari: P.banding_dari, banding_sampai: P.banding_sampai,
      angka: {
        pendaftar_baru: pend, anggota_aktif: aktif == null ? null : { n: aktif, banding: null }, koreksi_masuk: kor, pesan_masuk: pes,
        konsultasi_baru: kon, langganan_baru: lang, pengunjung, portal_masuk: jumlahDua([k1, k2, k3, k4]),
      },
    },
    harian, papan_wilayah,
    segar: null, // ponytail: kesegaran dataset dihitung layar (admin_kesegaran.js); server belum punya logikanya
  };
}

/* ========================= Kotak masuk kurasi terpadu (0034) ========================= */
// Satu antrean untuk butir D1 yang menunggu putusan admin. Hanya BACA tabel yang sudah ada + penugasan (kotak_tugas). Putusan tetap di alat masing-masing.
// Kolom seragam: id (teks), judul, ref ("tipe:id" entitas tertaut atau null), sub, dibuat (detik), status. Tabel belum ada = jenis itu kosong.
const KOTAK = {
  koreksi: "SELECT 'k' || id AS id, kolom AS judul, entitas || ':' || entitas_id AS ref, entitas AS sub, dibuat_pada AS dibuat, status FROM koreksi_usul WHERE status = 'baru'",
  portal: "SELECT 'k' || id AS id, organisasi_id AS judul, 'organisasi:' || organisasi_id AS ref, 'klaim' AS sub, dibuat, status FROM org_klaim WHERE status = 'baru' " +
    "UNION ALL SELECT 'a' || id, jenis, 'organisasi:' || organisasi_id, 'ajuan', dibuat, status FROM org_ajuan WHERE status = 'baru' " +
    "UNION ALL SELECT 'w' || id, jenis, 'wilayah:' || kode_prov, 'wilayah', dibuat, status FROM wilayah_ajuan WHERE status = 'baru'",
  surel: "SELECT CAST(id AS TEXT) AS id, nama_lokal AS judul, NULL AS ref, organisasi AS sub, dibuat, status FROM surel_minta WHERE status IN ('diajukan','disetujui')",
  pendaftaran: "SELECT CAST(id AS TEXT) AS id, nama AS judul, NULL AS ref, jenis AS sub, dibuat, status FROM pendaftaran WHERE status = 'menunggu'",
  lowongan: "SELECT CAST(id AS TEXT) AS id, judul, 'organisasi:' || organisasi_id AS ref, organisasi_nama AS sub, dibuat, status FROM lowongan WHERE status = 'menunggu'",
};
export const KOTAK_JENIS = [...Object.keys(KOTAK), "statis"];
const KOTAK_BATAS = 300;
const RE_BUTIR = /^[A-Za-z0-9_.:\/-]{1,120}$/;

export async function kotakAdmin(env, akun) {
  gerbangAdm(akun);
  const per = await Promise.all(Object.entries(KOTAK).map(async ([jenis, sql]) => {
    const [b, c] = (await tanpaTabel(() => env.DB.batch([
      env.DB.prepare(`SELECT * FROM (${sql}) ORDER BY dibuat ASC LIMIT ${KOTAK_BATAS}`),
      env.DB.prepare(`SELECT COUNT(*) AS n FROM (${sql})`),
    ]))) ?? [{ results: [] }, { results: [{ n: 0 }] }];
    return { jenis, baris: b.results.map((r) => ({ ...r, jenis })), n: c.results[0].n };
  }));
  const tugas = (await tanpaTabel(async () => (await env.DB.prepare("SELECT t.jenis, t.butir, t.akun_id, a.nama FROM kotak_tugas t JOIN akun a ON a.id = t.akun_id").all()).results)) ?? [];
  return {
    saya: akun.id,
    hitung: Object.fromEntries(per.map((x) => [x.jenis, x.n])),
    butir: per.flatMap((x) => x.baris),
    tugas: tugas.map((x) => ({ jenis: x.jenis, butir: x.butir, akun_id: x.akun_id, nama: x.nama })),
  };
}

// Ambil butir (penangan = pemanggil). Butir yang sudah diambil orang lain tidak diambil alih (ubah=0); ambil ulang milik sendiri aman.
export async function kotakAmbil(env, akun, jenis, butir) {
  gerbangAdm(akun);
  if (!KOTAK_JENIS.includes(jenis) || !RE_BUTIR.test(String(butir))) throw salah("butir tidak sah");
  return tanpaTabel(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare("INSERT INTO kotak_tugas (jenis, butir, akun_id) VALUES (?, ?, ?) ON CONFLICT (jenis, butir) DO UPDATE SET dibuat = unixepoch() WHERE kotak_tugas.akun_id = excluded.akun_id").bind(jenis, butir, akun.id),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'ubah', 'kotak_tugas', ?, ? WHERE changes() > 0")
        .bind(akun.id, akun.peran, String(`${jenis}:${butir}`).slice(0, 80), JSON.stringify({ ringkas: "ambil butir kotak masuk" })),
    ]);
    return { ubah: r.meta.changes };
  });
}
// Lepas butir: pemilik tugas atau super.
export async function kotakLepas(env, akun, jenis, butir) {
  gerbangAdm(akun);
  if (!KOTAK_JENIS.includes(jenis) || !RE_BUTIR.test(String(butir))) throw salah("butir tidak sah");
  return tanpaTabel(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare("DELETE FROM kotak_tugas WHERE jenis = ? AND butir = ? AND (akun_id = ? OR ? = 'super')").bind(jenis, butir, akun.id, akun.peran),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'ubah', 'kotak_tugas', ?, ? WHERE changes() > 0")
        .bind(akun.id, akun.peran, String(`${jenis}:${butir}`).slice(0, 80), JSON.stringify({ ringkas: "lepas butir kotak masuk" })),
    ]);
    return { ubah: r.meta.changes };
  });
}

const gerbangSesiAdm = (akun, aksi) => { const i = boleh(akun?.peran, aksi, "sesi_admin", undefined, akun); if (!i.ok) throw tolak(i.alasan); };

// Semua sesi aktif (maks 300, terbaru dulu). sid = 16 hex pertama hash token (pegangan cabut; tak cukup memalsukan sesi). Hash penuh tak keluar.
export async function sesiAdminDaftar(env, akun, idHashIni) {
  gerbangSesiAdm(akun, "baca");
  const penuh = "SELECT s.id_hash, s.akun_id, a.nama, a.surel, a.peran, s.dibuat, s.sampai, i.perangkat, i.jenis, i.kota, i.wilayah, i.negara, v.terakhir " +
    "FROM sesi s JOIN akun a ON a.id = s.akun_id LEFT JOIN sesi_info i ON i.id_hash = s.id_hash LEFT JOIN sesi_aktif v ON v.id_hash = s.id_hash " +
    "WHERE s.sampai > ? ORDER BY s.dibuat DESC LIMIT 300";
  const dasar = "SELECT s.id_hash, s.akun_id, a.nama, a.surel, a.peran, s.dibuat, s.sampai FROM sesi s JOIN akun a ON a.id = s.akun_id WHERE s.sampai > ? ORDER BY s.dibuat DESC LIMIT 300";
  let r;
  try { r = await env.DB.prepare(penuh).bind(kini()).all(); }
  catch (e) { if (!/no such table/i.test(String(e?.message) + String(e?.cause?.message))) throw e; r = await env.DB.prepare(dasar).bind(kini()).all(); }
  return r.results.map((s) => ({
    sid: s.id_hash.slice(0, 16), ini: s.id_hash === idHashIni, akun_id: s.akun_id, nama: s.nama, surel: s.surel, peran: s.peran,
    dibuat: s.dibuat, aktif: s.terakhir ?? s.dibuat, sampai: s.sampai,
    perangkat: s.perangkat ?? null, jenis: s.jenis ?? null, kota: s.kota ?? null, wilayah: s.wilayah ?? null, negara: s.negara ?? null,
  }));
}
// Cabut satu sesi menurut sid. Sesi yang sedang dipakai pemanggil tidak lewat sini (pakai keluar); Admin tak menyentuh sesi akun super.
export async function sesiAdminCabut(env, akun, idHashIni, sid) {
  gerbangSesiAdm(akun, "cabut");
  if (!/^[0-9a-f]{16}$/.test(String(sid))) throw salah("sid tidak sah");
  const t = await env.DB.prepare("SELECT s.id_hash, s.akun_id, a.peran FROM sesi s JOIN akun a ON a.id = s.akun_id WHERE substr(s.id_hash, 1, 16) = ?").bind(sid).first();
  if (!t) return { dicabut: 0 };
  if (t.id_hash === idHashIni) throw salah("sesi ini dicabut lewat keluar");
  const izin = boleh(akun.peran, "cabut", "sesi_admin", { peran: t.peran }, akun);
  if (!izin.ok) throw tolak(izin.alasan);
  const [r] = await env.DB.batch([
    env.DB.prepare("DELETE FROM sesi WHERE id_hash = ?").bind(t.id_hash),
    env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'cabut', 'sesi', ?, ? WHERE changes() > 0")
      .bind(akun.id, akun.peran, String(t.akun_id), JSON.stringify({ ringkas: "cabut satu sesi" })),
  ]);
  return { dicabut: r.meta.changes };
}
// Riwayat gagal masuk 30 hari: surel sudah disamarkan saat ditulis (sesi.js), IP hanya 8 hex pertama dari hash; tanpa id akun.
export async function gagalMasukDaftar(env, akun, sekarang = Date.now()) {
  gerbangSesiAdm(akun, "baca");
  const dari = Math.floor(sekarang / 1000) - 30 * 86400;
  const [daftar, tot] = await env.DB.batch([
    env.DB.prepare("SELECT kapan, ke, ip_hash FROM jejak WHERE aksi = 'masuk-gagal' AND kapan >= ? ORDER BY kapan DESC LIMIT 500").bind(dari),
    env.DB.prepare("SELECT COUNT(*) AS n, COUNT(DISTINCT ip_hash) AS ip FROM jejak WHERE aksi = 'masuk-gagal' AND kapan >= ?").bind(dari),
  ]);
  const surel = (ke) => { try { return String(JSON.parse(ke)?.ringkas ?? "") || null; } catch { return null; } };
  return {
    total: tot.results[0].n, ip_unik: tot.results[0].ip,
    baris: daftar.results.map((x) => ({ waktu: x.kapan, surel: surel(x.ke), ip: x.ip_hash ? x.ip_hash.slice(0, 8) : null })),
  };
}
// Matriks hak apa adanya dari MATRIKS: aksi diturunkan dari boleh() (penegak yang sama), bukan salinan.
export function matriksHak(akun) {
  gerbangSesiAdm(akun, "baca");
  return {
    peran: PERAN,
    jenis: Object.keys(MATRIKS).map((j) => ({ jenis: j, sel: PERAN.map((p, i) => ({ kode: MATRIKS[j][i], aksi: AKSI.filter((a) => boleh(p, a, j).ok) })) })),
  };
}

/* ========================= Ikuti + Portal pembaruan 0019 ========================= */
// ikuti: preferensi pribadi akun (akun_id selalu dari sesi), tanpa jejak (log audit hanya tulisan kurasi, R11 2.16). Portal: klaim organisasi dan ajuan
// dikurasi admin; tiap tulis = batch([tulis, jejak]); jejak memuat jenis/id saja, bukan isi. Hasil null = migrasi 0019 belum diterapkan (rute membalas 503).
export const JENIS_IKUTI = ["proyek", "organisasi", "provinsi", "regulasi", "tender", "topik"];
export const JENIS_AJUAN = ["profil", "proyek_baru", "proyek_status"];
const RE_REF_IKUTI = /^[A-Za-z0-9_.:-]{1,80}$/, RE_ID_ORG = /^[A-Za-z0-9_-]{2,60}$/;
const TABEL_ORG = { klaim: "org_klaim", ajuan: "org_ajuan", wilayah: "wilayah_ajuan", orang: "orang_klaim" };
const sahIkuti = (jenis, ref) => {
  if (!JENIS_IKUTI.includes(jenis) || typeof ref !== "string" || !RE_REF_IKUTI.test(ref) || (jenis === "provinsi" && !/^\d{2}$/.test(ref))) throw salah("ikuti tidak sah");
};

export async function ikutiDaftar(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const [b, l] = await env.DB.batch([
      env.DB.prepare("SELECT jenis, ref, dibuat FROM ikuti WHERE akun_id = ? ORDER BY dibuat DESC, ref LIMIT 200").bind(akun.id),
      env.DB.prepare("SELECT waktu FROM ikuti_lihat WHERE akun_id = ?").bind(akun.id),
    ]);
    // pilihan pengingat surel per hal (0041); tabel belum ada = semua mati
    const pilih = await tanpaTabel(async () => (await env.DB.prepare("SELECT jenis, ref FROM ikuti_surel WHERE akun_id = ?").bind(akun.id).all()).results);
    const hidup = new Set((pilih ?? []).map((x) => x.jenis + "|" + x.ref));
    return { baris: b.results.map((x) => ({ ...x, surel: hidup.has(x.jenis + "|" + x.ref) })), lihat: l.results[0]?.waktu ?? 0 };
  });
}

export async function ikutiSet(env, akun, jenis, ref, ikut) {
  gerbangMasuk(akun);
  sahIkuti(jenis, ref);
  return tanpaTabel(async () => {
    try {
      // Mengikuti dokumen konsultasi: hanya yang terbit (staf konsultasi_putus boleh semua).
      if (ikut && jenis === "regulasi" && ref.startsWith("kons:") && !kBoleh(akun, "ubah", "konsultasi_putus")) {
        const d = await env.DB.prepare("SELECT 1 AS x FROM kons_dokumen WHERE id = ? AND status = 'terbit'").bind(ref.slice(5)).first();
        if (!d) return { ubah: 0 };
      }
      const r = await (ikut
        ? env.DB.prepare("INSERT INTO ikuti (akun_id, jenis, ref) VALUES (?, ?, ?) ON CONFLICT DO NOTHING")
        : env.DB.prepare("DELETE FROM ikuti WHERE akun_id = ? AND jenis = ? AND ref = ?")).bind(akun.id, jenis, ref).run();
      if (!ikut) await tanpaTabel(() => env.DB.prepare("DELETE FROM ikuti_surel WHERE akun_id = ? AND jenis = ? AND ref = ?").bind(akun.id, jenis, ref).run()); // berhenti mengikuti = pengingatnya ikut mati
      return { ubah: r.meta.changes };
    } catch (e) { throw terjemah(e); }
  });
}

// Pilihan "kirimi saya surel" untuk SATU hal yang sedang diikuti (F65-215). Bawaan mati; hanya bisa dinyalakan untuk hal yang benar-benar diikuti akun ini.
export async function ikutiSurelSet(env, akun, jenis, ref, aktif) {
  gerbangMasuk(akun);
  sahIkuti(jenis, ref);
  if (typeof aktif !== "boolean") throw salah("pilihan tidak sah");
  return tanpaTabel(async () => {
    const r = await (aktif
      ? env.DB.prepare("INSERT OR IGNORE INTO ikuti_surel (akun_id, jenis, ref) SELECT akun_id, jenis, ref FROM ikuti WHERE akun_id = ? AND jenis = ? AND ref = ?")
      : env.DB.prepare("DELETE FROM ikuti_surel WHERE akun_id = ? AND jenis = ? AND ref = ?")).bind(akun.id, jenis, ref).run();
    const ada = aktif ? !!(await env.DB.prepare("SELECT 1 AS x FROM ikuti_surel WHERE akun_id = ? AND jenis = ? AND ref = ?").bind(akun.id, jenis, ref).first()) : true;
    return { ubah: r.meta.changes, ada };
  });
}

export async function ikutiLihat(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    await env.DB.prepare("INSERT INTO ikuti_lihat (akun_id, waktu) VALUES (?, unixepoch()) ON CONFLICT (akun_id) DO UPDATE SET waktu = excluded.waktu").bind(akun.id).run();
    return { ok: true };
  });
}

// Perubahan sejak `sejak` (detik) pada entitas yang diikuti, dari D1: ajuan portal yang disetujui dan koreksi publik yang disetujui. Urut terbaru; maks `batas`.
export async function ikutiPerubahan(env, akun, sejak, batas = 60) {
  gerbangMasuk(akun);
  const dari = Math.max(0, Math.floor(Number(sejak) || 0)), n = Math.min(Math.max(Number(batas) || 60, 1), 100);
  return tanpaTabel(async () => {
    const portal = await env.DB.prepare(
      "SELECT 'portal' AS tipe, a.id, a.organisasi_id, a.jenis, a.proyek_id, a.diputus_pada AS waktu FROM org_ajuan a WHERE a.status = 'setuju' AND a.diputus_pada >= ? AND " +
      "(EXISTS (SELECT 1 FROM ikuti i WHERE i.akun_id = ? AND i.jenis = 'organisasi' AND i.ref = a.organisasi_id) OR " +
      "(a.proyek_id IS NOT NULL AND EXISTS (SELECT 1 FROM ikuti i WHERE i.akun_id = ? AND i.jenis = 'proyek' AND i.ref = a.proyek_id))) ORDER BY a.diputus_pada DESC, a.id DESC LIMIT ?")
      .bind(dari, akun.id, akun.id, n).all();
    const koreksi = await tanpaTabel(() => env.DB.prepare(
      "SELECT 'koreksi' AS tipe, k.id, k.entitas, k.entitas_id, k.kolom, k.diputus_pada AS waktu FROM koreksi_usul k WHERE k.status = 'setuju' AND k.diputus_pada >= ? AND " +
      "EXISTS (SELECT 1 FROM ikuti i WHERE i.akun_id = ? AND i.jenis = k.entitas AND i.ref = k.entitas_id) ORDER BY k.diputus_pada DESC, k.id DESC LIMIT ?")
      .bind(dari, akun.id, n).all(), true);
    const kons = (await konsKabar(env, akun, dari, n)) ?? [];
    return [...portal.results, ...(koreksi?.results ?? []), ...kons].sort((a, b) => b.waktu - a.waktu).slice(0, n);
  }, true);
}

// Portal ---------------------------------------------------------------------------------------------------------------------------
export async function orgTerhubung(env, akun, organisasiId) {
  gerbangMasuk(akun);
  return tanpaTabel(() => orgBerhak(env, akun.id, organisasiId)); // klaim setuju ATAU anggota aktif pemilik/pengelola (0045)
}

export async function orgSaya(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const [k, a] = await env.DB.batch([
      env.DB.prepare("SELECT id, organisasi_id, jabatan, status, catatan_admin, dibuat, diputus_pada FROM org_klaim WHERE akun_id = ? ORDER BY id DESC LIMIT 50").bind(akun.id),
      env.DB.prepare("SELECT id, organisasi_id, jenis, proyek_id, isi, bukti_url, status, catatan_admin, dibuat, diputus_pada FROM org_ajuan WHERE akun_id = ? ORDER BY id DESC LIMIT 50").bind(akun.id),
    ]);
    return { klaim: k.results, ajuan: a.results.map((x) => ({ ...x, isi: uraiP(x.isi, {}) })) };
  });
}

const jejakOrg = (env, akun, tabel, ringkas) =>
  env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, 'kirim', ?, CAST(last_insert_rowid() AS TEXT), ?)")
    .bind(akun.id, akun.peran, tabel, JSON.stringify({ ringkas: String(ringkas).slice(0, 300) }));

export async function orgKlaimBaru(env, akun, { organisasiId, jabatan = null, bukti = null }) {
  gerbangMasuk(akun);
  if (!RE_ID_ORG.test(String(organisasiId))) throw salah("organisasi tidak sah");
  return tanpaTabel(async () => {
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("INSERT INTO org_klaim (akun_id, organisasi_id, jabatan, bukti_url) VALUES (?, ?, ?, ?)").bind(akun.id, organisasiId, jabatan, bukti),
        jejakOrg(env, akun, "org_klaim", "klaim organisasi " + organisasiId),
      ]);
      return { id: r.meta.last_row_id };
    } catch (e) { throw terjemah(e); }
  });
}

// Hanya akun dengan klaim 'setuju' pada organisasi itu. isi = objek hasil validasi rute (tanpa data pribadi).
export async function orgAjuanBaru(env, akun, { organisasiId, jenis, proyekId = null, isi, bukti }) {
  gerbangMasuk(akun);
  if (!RE_ID_ORG.test(String(organisasiId)) || !JENIS_AJUAN.includes(jenis) || (proyekId !== null && !RE_ID_ORG.test(String(proyekId)))) throw salah("ajuan tidak sah");
  return tanpaTabel(async () => {
    if (!(await orgTerhubung(env, akun, organisasiId))) throw tolak("portal: akun belum terhubung ke organisasi ini");
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("INSERT INTO org_ajuan (akun_id, organisasi_id, jenis, proyek_id, isi, bukti_url) VALUES (?, ?, ?, ?, ?, ?)").bind(akun.id, organisasiId, jenis, proyekId, JSON.stringify(isi), bukti),
        jejakOrg(env, akun, "org_ajuan", `ajuan ${jenis} ${organisasiId}`),
      ]);
      return { id: r.meta.last_row_id };
    } catch (e) { throw terjemah(e); }
  });
}

export async function orgAntrean(env, akun, tipe, status, hal = 1) {
  gerbangAdm(akun);
  const tabel = TABEL_ORG[tipe];
  if (!tabel || !["baru", "setuju", "tolak"].includes(status)) throw salah("antrean tidak sah");
  const h = Math.min(Math.max(Number(hal) || 1, 1), 10000);
  const kolom = tipe === "orang" ? "t.orang_id, t.bukti_url, a.surel AS pengaju_surel" : tipe === "klaim" ? "t.organisasi_id, t.jabatan, t.bukti_url" : tipe === "wilayah" ? "t.kode_prov AS organisasi_id, t.kode_prov, t.jenis, t.isi, t.bukti_url, t.berkas, t.persetujuan_foto" : "t.organisasi_id, t.jenis, t.proyek_id, t.isi, t.bukti_url";
  return tanpaTabel(async () => {
    const [b, c] = await env.DB.batch([
      env.DB.prepare(`SELECT t.id, ${kolom}, t.status, t.catatan_admin, t.dibuat, t.diputus_pada, a.nama AS pengaju FROM ${tabel} t LEFT JOIN akun a ON a.id = t.akun_id WHERE t.status = ? ORDER BY t.id DESC LIMIT ? OFFSET ?`)
        .bind(status, HALAMAN_ADM, (h - 1) * HALAMAN_ADM),
      env.DB.prepare(`SELECT COUNT(*) AS n FROM ${tabel} WHERE status = ?`).bind(status),
    ]);
    return { baris: b.results.map((x) => (x.isi ? { ...x, isi: uraiP(x.isi, {}), ...(x.berkas ? { berkas: uraiP(x.berkas, null) } : {}) } : x)), total: c.results[0].n };
  });
}

// Putus sekali (UPDATE hanya bila masih 'baru'); jejak hanya bila UPDATE mengubah baris.
export async function orgPutus(env, akun, tipe, id, aksi, catatan) {
  gerbangAdm(akun);
  const tabel = TABEL_ORG[tipe];
  if (!tabel || !["setuju", "tolak"].includes(aksi) || !RE_ID.test(String(id))) throw salah("putusan tidak sah");
  return tanpaTabel(async () => {
    // Semua tipe (termasuk super): penyetuju tidak boleh pemilik baris itu (KPV 1 butir 10). Baris tak ada = lanjut, UPDATE tak mengubah apa pun. Tolak oleh pemilik tetap boleh.
    if (aksi === "setuju") {
      const k = await env.DB.prepare(`SELECT akun_id FROM ${tabel} WHERE id = ?`).bind(Number(id)).first();
      if (k && k.akun_id === akun.id) throw tolak(`${tipe}: tidak boleh menyetujui milik sendiri`);
    }
    try {
      const [u] = await env.DB.batch([
        env.DB.prepare(`UPDATE ${tabel} SET status = ?, catatan_admin = ?, diputus_pada = ?, diputus_oleh = ? WHERE id = ? AND status = 'baru'`).bind(aksi, catatan ?? null, kini(), akun.id, Number(id)),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'tinjau', ?, ?, ? WHERE changes() > 0")
          .bind(akun.id, akun.peran, tabel, String(id), JSON.stringify({ ringkas: `${tipe} ${aksi}` })),
        // 0045: klaim organisasi yang BARU disetujui menjadi pemilik aktif; changes() > 0 = UPDATE di atas benar mengubah baris (putus ulang atas klaim lama tidak menghidupkan pemilik yang dicabut)
        ...(tipe === "klaim" && aksi === "setuju" ? [env.DB.prepare("INSERT OR IGNORE INTO org_anggota (organisasi_id, akun_id, peran_org, status) SELECT organisasi_id, akun_id, 'pemilik', 'aktif' FROM org_klaim WHERE id = ? AND status = 'setuju' AND changes() > 0").bind(Number(id))] : []),
      ]);
      return { ubah: u.meta.changes };
    } catch (e) { throw terjemah(e); }
  });
}

/* ========================= Klaim orang (0037, K19b): profil akun jadi lapisan di atas data panen ========================= */
export async function orangSaya(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => ({
    klaim: (await env.DB.prepare("SELECT id, orang_id, bukti_url, status, catatan_admin, dibuat, diputus_pada FROM orang_klaim WHERE akun_id = ? ORDER BY id DESC LIMIT 1").bind(akun.id).first()) ?? null,
  }));
}

export async function orangKlaimBaru(env, akun, { orangId, bukti = null }) {
  gerbangMasuk(akun);
  if (!RE_ID_ORG.test(String(orangId))) throw salah("orang tidak sah");
  return tanpaTabel(async () => {
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("INSERT INTO orang_klaim (akun_id, orang_id, bukti_url) VALUES (?, ?, ?)").bind(akun.id, orangId, bukti),
        jejakOrg(env, akun, "orang_klaim", "klaim orang " + orangId),
      ]);
      return { id: r.meta.last_row_id };
    } catch (e) { throw terjemah(e); }
  });
}

// Admin/super membatalkan klaim yang sudah disetujui (jadi 'tolak', catatan wajib dari rute). { ubah: 0 } bila bukan 'setuju'.
export async function orangCabut(env, akun, id, catatan) {
  gerbangAdm(akun);
  if (!RE_ID.test(String(id))) throw salah("putusan tidak sah");
  return tanpaTabel(async () => {
    const [u] = await env.DB.batch([
      env.DB.prepare("UPDATE orang_klaim SET status = 'tolak', catatan_admin = ?, diputus_pada = ?, diputus_oleh = ? WHERE id = ? AND status = 'setuju'").bind(catatan ?? null, kini(), akun.id, Number(id)),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'cabut', 'orang_klaim', ?, ? WHERE changes() > 0")
        .bind(akun.id, akun.peran, String(id), JSON.stringify({ ringkas: "cabut klaim orang" })),
    ]);
    return { ubah: u.meta.changes };
  });
}

// Lapisan profil klaim setuju untuk direktori. Tiap bagian ikut hanya bila privasi pemiliknya 'semua' (admin pun tidak diistimewakan: direktori seragam).
// Telepon dan surel tidak pernah ikut. Nilai kosong dibuang. Dua query tetap (klaim+profil, riwayat), bukan per akun.
export async function orangRevisi(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const [k, r] = await env.DB.batch([
      env.DB.prepare(
        "SELECT c.orang_id, c.akun_id, a.nama, p.diubah, p.gelar, p.jabatan, p.instansi, p.organisasi_id, p.kota, p.kode_prov, p.bio, p.keahlian, p.tautan, p.foto_kunci, p.privasi " +
        "FROM orang_klaim c JOIN akun a ON a.id = c.akun_id AND a.status = 'aktif' LEFT JOIN profil p ON p.akun_id = c.akun_id WHERE c.status = 'setuju' ORDER BY c.id"),
      env.DB.prepare(
        "SELECT r.akun_id, r.jenis, r.isi FROM profil_riwayat r WHERE r.akun_id IN (SELECT c.akun_id FROM orang_klaim c JOIN akun a ON a.id = c.akun_id AND a.status = 'aktif' WHERE c.status = 'setuju') ORDER BY r.akun_id, r.jenis, r.urut, r.id"),
    ]);
    const riw = new Map();
    for (const x of r.results) {
      const m = riw.get(x.akun_id) ?? riw.set(x.akun_id, {}).get(x.akun_id);
      (m[x.jenis] ??= []).push(uraiP(x.isi, {}));
    }
    const baris = k.results.map((x) => {
      const pv = privasiPenuh(x.privasi), o = { orang_id: x.orang_id, akun_id: x.akun_id, nama: x.nama };
      const taruh = (kunci, v) => { if (v != null && v !== "" && !(Array.isArray(v) && !v.length) && !(typeof v === "object" && !Array.isArray(v) && !Object.keys(v).length)) o[kunci] = v; };
      if (x.diubah != null) taruh("diubah", x.diubah);
      if (pv.pekerjaan === "semua") for (const c of ["gelar", "jabatan", "instansi", "organisasi_id"]) taruh(c, x[c]);
      if (pv.lokasi === "semua") for (const c of ["kota", "kode_prov"]) taruh(c, x[c]);
      if (pv.bio === "semua") taruh("bio", x.bio);
      if (pv.keahlian === "semua") taruh("keahlian", uraiP(x.keahlian, []));
      if (pv.tautan === "semua") taruh("tautan", uraiP(x.tautan, {}));
      if (pv.foto === "semua" && x.foto_kunci) taruh("foto", x.diubah);
      if (pv.riwayat === "semua") taruh("riwayat", riw.get(x.akun_id));
      return o;
    });
    return { baris };
  });
}

// Lapisan "diperbarui oleh lembaga": ajuan yang disetujui untuk satu organisasi (jenis='organisasi') atau satu proyek (jenis='proyek', hanya status proyek).
export async function orgTerbit(env, akun, jenis, id) {
  gerbangMasuk(akun);
  if (!["organisasi", "proyek"].includes(jenis) || !RE_ID_ORG.test(String(id))) throw salah("terbit tidak sah");
  return tanpaTabel(async () => {
    const r = await env.DB.prepare(
      "SELECT id, organisasi_id, jenis, proyek_id, isi, bukti_url, diputus_pada AS tanggal FROM org_ajuan WHERE status = 'setuju' AND " +
      (jenis === "organisasi" ? "organisasi_id = ?" : "jenis = 'proyek_status' AND proyek_id = ?") + " ORDER BY diputus_pada DESC, id DESC LIMIT 100").bind(id).all();
    return r.results.map((x) => ({ ...x, isi: uraiP(x.isi, {}) }));
  });
}

// Lowongan (0028) -------------------------------------------------------------------------------------------------------------------
// Dipasang akun yang terhubung ke organisasi (org_klaim 'setuju'); tampil hanya setelah admin menerbitkan. Tautan lamaran = situs organisasi (https).
export const TEK_KERJA = ["surya", "bayu", "hidro", "panas-bumi", "bioenergi", "biomassa-sampah", "penyimpanan", "hidrogen", "nuklir"];
export const JENJANG_KERJA = ["magang", "pemula", "menengah", "senior", "pimpinan"];
const KOL_KERJA = "id, organisasi_id, organisasi_nama, judul, kode_prov, lokasi, teknologi, jenjang, deskripsi, tautan, batas, dibuat";

export async function kerjaTerbit(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT ${KOL_KERJA} FROM lowongan WHERE status = 'terbit' AND (batas IS NULL OR batas >= date('now')) ORDER BY id DESC LIMIT 200`).all()).results);
}

export async function kerjaSaya(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT ${KOL_KERJA}, status, catatan_admin FROM lowongan WHERE akun_id = ? ORDER BY id DESC LIMIT 50`).bind(akun.id).all()).results);
}

export async function kerjaPasang(env, akun, d) {
  gerbangMasuk(akun);
  if (!RE_ID_ORG.test(String(d.organisasiId)) || !TEK_KERJA.includes(d.teknologi) || !JENJANG_KERJA.includes(d.jenjang)) throw salah("lowongan tidak sah");
  return tanpaTabel(async () => {
    if (!(await orgTerhubung(env, akun, d.organisasiId))) throw tolak("lowongan: akun belum terhubung ke organisasi ini");
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("INSERT INTO lowongan (akun_id, organisasi_id, organisasi_nama, judul, kode_prov, lokasi, teknologi, jenjang, deskripsi, tautan, batas) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
          .bind(akun.id, d.organisasiId, d.organisasiNama, d.judul, d.kodeProv ?? null, d.lokasi ?? null, d.teknologi, d.jenjang, d.deskripsi ?? null, d.tautan, d.batas ?? null),
        jejakOrg(env, akun, "lowongan", "lowongan " + d.organisasiId),
      ]);
      return { id: r.meta.last_row_id };
    } catch (e) { throw terjemah(e); }
  });
}

export async function kerjaAntrean(env, akun, status, hal = 1) {
  gerbangAdm(akun);
  if (!["menunggu", "terbit", "tolak"].includes(status)) throw salah("antrean tidak sah");
  const h = Math.min(Math.max(Number(hal) || 1, 1), 10000);
  return tanpaTabel(async () => {
    const [b, c] = await env.DB.batch([
      env.DB.prepare(`SELECT t.${KOL_KERJA.split(", ").join(", t.")}, t.status, t.catatan_admin, a.nama AS pengaju FROM lowongan t LEFT JOIN akun a ON a.id = t.akun_id WHERE t.status = ? ORDER BY t.id DESC LIMIT ? OFFSET ?`).bind(status, HALAMAN_ADM, (h - 1) * HALAMAN_ADM),
      env.DB.prepare("SELECT COUNT(*) AS n FROM lowongan WHERE status = ?").bind(status),
    ]);
    return { baris: b.results, total: c.results[0].n };
  });
}

// Putus sekali (UPDATE hanya bila masih 'menunggu'); jejak hanya bila UPDATE mengubah baris.
export async function kerjaPutus(env, akun, id, aksi, catatan) {
  gerbangAdm(akun);
  if (!["terbit", "tolak"].includes(aksi) || !RE_ID.test(String(id))) throw salah("putusan tidak sah");
  return tanpaTabel(async () => {
    const [u] = await env.DB.batch([
      env.DB.prepare("UPDATE lowongan SET status = ?, catatan_admin = ?, diputus_pada = ?, diputus_oleh = ? WHERE id = ? AND status = 'menunggu'").bind(aksi, catatan ?? null, kini(), akun.id, Number(id)),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'tinjau', 'lowongan', ?, ? WHERE changes() > 0")
        .bind(akun.id, akun.peran, String(id), JSON.stringify({ ringkas: "lowongan " + aksi })),
    ]);
    return { ubah: u.meta.changes };
  });
}

// METI Wilayah ----------------------------------------------------------------------------------------------------------------------
// Pengurus wilayah = akun yang ditautkan admin ke satu provinsi (tabel wilayah_akun). Hanya provinsinya sendiri yang bisa diajukan.
export const JENIS_WILAYAH = ["sk", "sekretariat", "pengurus", "bidang", "keanggotaan", "kegiatan", "proyek_potensi"];
export async function wilayahKode(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => (await env.DB.prepare("SELECT kode_prov FROM wilayah_akun WHERE akun_id = ?").bind(akun.id).first())?.kode_prov ?? false); // false = bukan pengurus wilayah; null = tabel belum ada
}
export async function wilayahAkunDaftar(env, akun) {
  gerbangAdm(akun);
  return tanpaTabel(async () => (await env.DB.prepare("SELECT w.akun_id, w.kode_prov, w.dibuat, a.nama, a.surel FROM wilayah_akun w JOIN akun a ON a.id = w.akun_id ORDER BY w.kode_prov, a.nama LIMIT 500").all()).results);
}
// Tautkan (atau pindahkan) akun aktif ke satu provinsi. akunId atau surel.
export async function wilayahAkunTaut(env, akun, { akunId = null, surel = null, kode }) {
  gerbangAdm(akun);
  if (!/^\d{2}$/.test(String(kode)) || (akunId === null) === (surel === null)) throw salah("tautan tidak sah");
  return tanpaTabel(async () => {
    const a = await (akunId !== null ? env.DB.prepare("SELECT id FROM akun WHERE id = ? AND status = 'aktif'").bind(akunId) : env.DB.prepare("SELECT id FROM akun WHERE surel = ? AND status = 'aktif'").bind(String(surel).trim().toLowerCase())).first();
    if (!a) return { ada: false };
    await env.DB.batch([
      env.DB.prepare("INSERT INTO wilayah_akun (akun_id, kode_prov, oleh) VALUES (?, ?, ?) ON CONFLICT (akun_id) DO UPDATE SET kode_prov = excluded.kode_prov, oleh = excluded.oleh").bind(a.id, kode, akun.id),
      jejakAdm(env, akun, "ubah", "wilayah_akun", a.id, "tautkan pengurus ke provinsi " + kode),
    ]);
    return { ada: true, akun_id: a.id };
  });
}
export async function wilayahAkunLepas(env, akun, akunId) {
  gerbangAdm(akun);
  if (!RE_ID.test(String(akunId))) throw salah("akun tidak sah");
  return tanpaTabel(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare("DELETE FROM wilayah_akun WHERE akun_id = ?").bind(Number(akunId)),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'hapus', 'wilayah_akun', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, String(akunId), JSON.stringify({ ringkas: "lepas pengurus wilayah" })),
    ]);
    return { dicabut: r.meta.changes };
  });
}
// isi sudah divalidasi rute. Kode HARUS provinsi tautan akun (bukan dari badan).
export async function wilayahAjuanBaru(env, akun, { kode, jenis, isi, bukti = null, berkas = null, berkasKunci = null, persetujuanFoto = 0 }) {
  gerbangMasuk(akun);
  if (!JENIS_WILAYAH.includes(jenis)) throw salah("jenis tidak sah");
  return tanpaTabel(async () => {
    const milik = (await env.DB.prepare("SELECT kode_prov FROM wilayah_akun WHERE akun_id = ?").bind(akun.id).first())?.kode_prov;
    if (!milik || milik !== kode) throw tolak("wilayah: akun bukan pengurus provinsi ini");
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("INSERT INTO wilayah_ajuan (akun_id, kode_prov, jenis, isi, bukti_url, berkas, berkas_kunci, persetujuan_foto) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
          .bind(akun.id, kode, jenis, JSON.stringify(isi), bukti, berkas ? JSON.stringify(berkas) : null, berkasKunci, persetujuanFoto ? 1 : 0),
        jejakOrg(env, akun, "wilayah_ajuan", `ajuan ${jenis} wilayah ${kode}`),
      ]);
      return { id: r.meta.last_row_id, ada: true };
    } catch (e) { throw terjemah(e); }
  });
}
// Ajuan provinsi akun sendiri (semua status) untuk layar kelola.
export async function wilayahSaya(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const kode = (await env.DB.prepare("SELECT kode_prov FROM wilayah_akun WHERE akun_id = ?").bind(akun.id).first())?.kode_prov ?? null;
    if (!kode) return { kode: null, ajuan: [] };
    const r = await env.DB.prepare("SELECT id, jenis, isi, bukti_url, berkas, status, catatan_admin, dibuat, diputus_pada FROM wilayah_ajuan WHERE kode_prov = ? ORDER BY id DESC LIMIT 100").bind(kode).all();
    return { kode, ajuan: r.results.map((x) => ({ ...x, isi: uraiP(x.isi, {}), berkas: x.berkas ? uraiP(x.berkas, null) : null })) };
  });
}
// Lapisan publik wilayah (semua akun masuk): hanya yang disetujui.
export async function wilayahTerbit(env, akun, kode) {
  gerbangMasuk(akun);
  if (!/^\d{2}$/.test(String(kode))) throw salah("kode tidak sah");
  return tanpaTabel(async () => (await env.DB.prepare("SELECT id, jenis, isi, bukti_url, berkas, persetujuan_foto, diputus_pada AS tanggal FROM wilayah_ajuan WHERE kode_prov = ? AND status = 'setuju' ORDER BY diputus_pada DESC, id DESC LIMIT 200").bind(kode).all())
    .results.map((x) => ({ ...x, isi: uraiP(x.isi, {}), berkas: x.berkas ? uraiP(x.berkas, null) : null })), true);
}
// Kunci R2 sebuah berkas: yang disetujui boleh dilihat akun masuk; yang belum hanya pengurus provinsinya dan admin.
export async function wilayahBerkas(env, akun, id) {
  gerbangMasuk(akun);
  if (!RE_ID.test(String(id))) return { ada: false };
  return tanpaTabel(async () => {
    const x = await env.DB.prepare("SELECT kode_prov, status, berkas, berkas_kunci FROM wilayah_ajuan WHERE id = ? AND berkas_kunci IS NOT NULL").bind(Number(id)).first();
    if (!x) return { ada: false };
    if (x.status !== "setuju" && !ADM_HAK.includes(akun.peran) && (await env.DB.prepare("SELECT 1 AS y FROM wilayah_akun WHERE akun_id = ? AND kode_prov = ?").bind(akun.id, x.kode_prov).first()) == null) return { ada: false };
    return { ada: true, kunci: x.berkas_kunci, berkas: uraiP(x.berkas, null) };
  });
}

/* ========================= Lalu lintas orang vs AI (0020) ========================= */
const HARI_MS = 86400000, WIB_MS = 7 * 3600e3;
const tglLalin = (ms) => new Date(ms + WIB_MS).toISOString().slice(0, 10);
const GUARD = "INSERT INTO lalin (tgl, dim, kunci, n) SELECT ?1, ?2, ?3, 1 WHERE EXISTS (SELECT 1 FROM lalin WHERE tgl = ?1 AND dim = ?2 AND kunci = ?3) OR (SELECT COUNT(*) FROM lalin WHERE tgl = ?1 AND dim = ?2) < 80 ON CONFLICT (tgl, dim, kunci) DO UPDATE SET n = n + 1";
const PASTI = "INSERT INTO lalin (tgl, dim, kunci, n) VALUES (?1, ?2, ?3, 1) ON CONFLICT (tgl, dim, kunci) DO UPDATE SET n = n + 1";
const JIKA_BARU = "INSERT INTO lalin (tgl, dim, kunci, n) SELECT ?1, ?2, ?3, 1 WHERE changes() = 1 ON CONFLICT (tgl, dim, kunci) DO UPDATE SET n = n + 1";
let GARAM_LALIN = null, RENTANG_LALIN = null;

// Garam harian: dibuat saat pertama dipakai; hari baru = garam lama dan hash tamu lama dimusnahkan (retensi dirawat di sini).
export async function lalinGaram(env, tgl) {
  if (GARAM_LALIN?.tgl === tgl) return GARAM_LALIN.garam;
  const baru = [...crypto.getRandomValues(new Uint8Array(32))].map((x) => x.toString(16).padStart(2, "0")).join("");
  const ins = await env.DB.prepare("INSERT OR IGNORE INTO lalin_garam (tgl, garam) VALUES (?, ?)").bind(tgl, baru).run();
  const g = (await env.DB.prepare("SELECT garam FROM lalin_garam WHERE tgl = ?").bind(tgl).first()).garam;
  if (ins.meta.changes === 1) {
    const sekarang = Date.parse(tgl + "T00:00:00Z");
    await env.DB.batch([
      env.DB.prepare("DELETE FROM lalin_garam WHERE tgl < ?").bind(tgl),
      env.DB.prepare("DELETE FROM lalin_tamu WHERE tgl < ?").bind(tgl),
      env.DB.prepare("DELETE FROM lalin WHERE dim = 'jam' AND tgl < ?").bind(tglLalin(sekarang - 3 * HARI_MS)),
      env.DB.prepare("DELETE FROM lalin WHERE dim <> 'jenis' AND tgl < ?").bind(tglLalin(sekarang - 120 * HARI_MS))]);
  }
  GARAM_LALIN = { tgl, garam: g };
  return g;
}
// -> { operator: [[net, n, bits]] }, cache isolat 6 jam; tabel belum ada = kosong (semua tak terverifikasi).
export async function lalinRentang(env, kini, cidrKe) {
  if (RENTANG_LALIN && kini - RENTANG_LALIN.dimuat < 6 * 3600e3) return RENTANG_LALIN.op;
  const op = {};
  try {
    for (const x of (await env.DB.prepare("SELECT operator, cidr FROM lalin_ip").all()).results) op[x.operator] = JSON.parse(x.cidr).map(cidrKe).filter(Boolean);
  } catch { /* tabel belum ada */ }
  RENTANG_LALIN = { dimuat: kini, op };
  return op;
}
export async function lalinSimpanRentang(env, operator, cidr, kini) {
  await env.DB.prepare("INSERT INTO lalin_ip (operator, cidr, diambil) VALUES (?, ?, ?) ON CONFLICT (operator) DO UPDATE SET cidr = excluded.cidr, diambil = excluded.diambil")
    .bind(operator, JSON.stringify(cidr), Math.floor(kini / 1000)).run();
  RENTANG_LALIN = null;
}
export const lalinRentangUsang = async (env, kini) => {
  const r = await tanpaTabel(() => env.DB.prepare("SELECT COUNT(*) AS n, MIN(diambil) AS tertua FROM lalin_ip").first());
  return !r || r.n === 0 || r.tertua < kini / 1000 - 26 * 3600;
};
// rencana = keluaran lalin.rencanaHit; tamu = { h, hjam } (hash bergaram), jalur untuk "sedang membaca".
export async function lalinTulis(env, rencana, tamu = null) {
  const { tgl, jam, jenis, dim } = rencana, s = [];
  const d = (kunci) => s.push(env.DB.prepare(PASTI).bind(tgl, "jenis", kunci));
  const j = (kunci) => s.push(env.DB.prepare(PASTI).bind(tgl, "jam", `${kunci}|${jam}`));
  if (jenis === "manusia") {
    s.push(env.DB.prepare("INSERT OR IGNORE INTO lalin_tamu (tgl, h) VALUES (?, ?)").bind(tgl, tamu.h));
    s.push(env.DB.prepare(JIKA_BARU).bind(tgl, "jenis", "orang"));
    d("tampilan");
    s.push(env.DB.prepare("INSERT OR IGNORE INTO lalin_tamu (tgl, h) VALUES (?, ?)").bind(tgl, tamu.hjam));
    s.push(env.DB.prepare(JIKA_BARU).bind(tgl, "jam", `orang|${jam}`));
    if (rencana.klik_ai) { d("klik_ai"); j("klik_ai"); }
    s.push(env.DB.prepare("INSERT INTO lalin_kini (h, waktu, jalur) VALUES (?, ?, ?) ON CONFLICT (h) DO UPDATE SET waktu = excluded.waktu, jalur = excluded.jalur")
      .bind(tamu.h.slice(0, 8), tamu.kini, String(rencana.jalur).slice(0, 80)));
    s.push(env.DB.prepare("DELETE FROM lalin_kini WHERE waktu < ?").bind(tamu.kini - 10 * 60000));
  } else { d(jenis); j(jenis); }
  for (const [dm, kunci] of dim) s.push(env.DB.prepare(GUARD).bind(tgl, dm, String(kunci).replace(/[\u0000-\u001F<>"\\]/g, "").slice(0, 120) || "-"));
  await env.DB.batch(s);
}

const RENTANG_ADM = { "24j": 1, "7h": 7, "30h": 30, semua: 0 };
const JENIS_LALIN = ["orang", "tampilan", "ai_jawab", "ai_crawl", "mesin_cari", "tak", "klik_ai"];
// 24 jam terakhir dari penghitung per jam (tgl + HH WIB); baris = [{ tgl, kunci: "jenis|HH", n }].
function lalin24(baris, sekarang) {
  const hari = tglLalin(sekarang), kemarin = tglLalin(sekarang - HARI_MS);
  const jamKini = Number(new Date(sekarang + WIB_MS).toISOString().slice(11, 13));
  const nilai = Object.fromEntries(baris.map((x) => [`${x.tgl}|${x.kunci}`, x.n]));
  const per_jam = [], total24 = Object.fromEntries(JENIS_LALIN.map((k) => [k, 0]));
  for (let i = 23; i >= 0; i--) {
    const h = (jamKini - i + 24) % 24, tgl = jamKini - i < 0 ? kemarin : hari, HH = String(h).padStart(2, "0");
    const v = (k) => nilai[`${tgl}|${k}|${HH}`] || 0, b = { jam: HH, tgl };
    for (const k of JENIS_LALIN) if (k !== "tampilan") { b[k] = v(k); total24[k] += b[k]; }
    per_jam.push(b);
  }
  return { per_jam, total24 };
}
export async function lalinAdmin(env, akun, r = "7h", sekarang = Date.now()) {
  gerbangAdm(akun);
  if (!(r in RENTANG_ADM)) throw salah("rentang tidak sah");
  const hari = tglLalin(sekarang), kemarin = tglLalin(sekarang - HARI_MS);
  const dari = r === "semua" ? "0000-00-00" : r === "24j" ? kemarin : tglLalin(sekarang - (RENTANG_ADM[r] - 1) * HARI_MS);
  return tanpaTabel(async () => {
    const [kini, jam, semua, seri, dim, ip] = await env.DB.batch([
      env.DB.prepare("SELECT h, jalur FROM lalin_kini WHERE waktu > ? ORDER BY waktu DESC").bind(sekarang - 5 * 60000),
      env.DB.prepare("SELECT tgl, kunci, n FROM lalin WHERE dim = 'jam' AND tgl >= ?").bind(kemarin),
      env.DB.prepare("SELECT kunci, SUM(n) AS n, MIN(tgl) AS mulai FROM lalin WHERE dim = 'jenis' GROUP BY kunci"),
      env.DB.prepare("SELECT tgl, kunci, n FROM lalin WHERE dim = 'jenis' AND tgl >= ? ORDER BY tgl").bind(dari),
      env.DB.prepare(`WITH d AS (SELECT dim, kunci, SUM(n) AS n FROM lalin WHERE dim NOT IN ('jenis','jam') AND tgl >= ? GROUP BY dim, kunci)
        SELECT dim, kunci, n FROM (SELECT *, row_number() OVER (PARTITION BY dim ORDER BY n DESC, kunci) AS r FROM d) WHERE r <= 100 ORDER BY dim, n DESC, kunci`).bind(dari),
      env.DB.prepare("SELECT MAX(diambil) AS diambil, COUNT(*) AS operator FROM lalin_ip")]);
    const { per_jam, total24 } = lalin24(jam.results, sekarang);
    const sejak = Object.fromEntries(JENIS_LALIN.map((k) => [k, 0])); let mulai = hari;
    for (const x of semua.results) { sejak[x.kunci] = x.n; if (x.mulai < mulai) mulai = x.mulai; }
    const peta = {};
    for (const x of seri.results) (peta[x.tgl] ||= { tgl: x.tgl, ...Object.fromEntries(JENIS_LALIN.map((k) => [k, 0])) })[x.kunci] = x.n;
    const D = {};
    for (const x of dim.results) (D[x.dim] ||= []).push([x.kunci, x.n]);
    const olehTamu = new Set(), buka = {};
    for (const x of kini.results) if (!olehTamu.has(x.h)) { olehTamu.add(x.h); buka[x.jalur] = (buka[x.jalur] || 0) + 1; }
    return { rentang: r, hari, online: olehTamu.size, buka: Object.entries(buka).sort((a, b) => b[1] - a[1]).slice(0, 10),
      total24, sejak, mulai, seri: Object.values(peta), per_jam: r === "24j" ? per_jam : null, dim: D,
      rentang_ip: { operator: ip.results[0]?.operator || 0, diambil: ip.results[0]?.diambil || null } };
  });
}

/* ========================= Pendaftaran anggota mandiri (0021) ========================= */
export const JENIS_DAFTAR = ["pelajar", "individu", "ngo", "usaha_kecil", "usaha_besar", "utama"];
export const KUNCI_ATUR_DAFTAR = ["iuran_pelajar", "iuran_individu", "iuran_ngo", "iuran_usaha_kecil", "iuran_usaha_besar", "iuran_utama", "rekening_bank", "rekening_nomor", "rekening_nama", "rekening_catatan"];
const gerbangPend = (akun) => { const i = boleh(akun?.peran, "ubah", "pendaftaran", undefined, akun); if (!i.ok) throw tolak(i.alasan); };
const KOLOM_LIST_DAFTAR = "id, jenis, status, nama, organisasi, kota, prov, bayar, tanpa_lunas, iuran, dibuat, diputus_pada";
const jejakPend = (env, siapa, peran, aksi, id, ke, kondisi = "") =>
  env.DB.prepare(`INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, ?, 'pendaftaran', ?, ? ${kondisi}`).bind(siapa, peran, aksi, String(id), JSON.stringify(ke));

export async function pengaturanDaftarBaca(env) {
  const o = Object.fromEntries(KUNCI_ATUR_DAFTAR.map((k) => [k, ""]));
  try { for (const r of (await env.DB.prepare("SELECT kunci, nilai FROM pengaturan_daftar").all()).results) o[r.kunci] = r.nilai; } catch { /* tabel belum ada = kosong */ }
  return o;
}
export async function pengaturanDaftarAdmin(env, akun) { gerbangAdm(akun); return pengaturanDaftarBaca(env); }
export async function pengaturanDaftarSimpan(env, akun, nilai) {
  gerbangAdm(akun);
  const s = [];
  for (const [k, v] of Object.entries(nilai)) {
    if (!KUNCI_ATUR_DAFTAR.includes(k) || typeof v !== "string" || v.length > 300) throw salah("pengaturan tidak sah");
    if (k.startsWith("iuran_") && v !== "" && !/^\d{1,9}$/.test(v)) throw salah("iuran harus angka rupiah");
    s.push(v === "" ? env.DB.prepare("DELETE FROM pengaturan_daftar WHERE kunci = ?").bind(k)
      : env.DB.prepare("INSERT INTO pengaturan_daftar (kunci, nilai, diubah, diubah_oleh) VALUES (?, ?, unixepoch(), ?) ON CONFLICT (kunci) DO UPDATE SET nilai = excluded.nilai, diubah = excluded.diubah, diubah_oleh = excluded.diubah_oleh").bind(k, v, akun.id));
  }
  if (!s.length) throw salah("tidak ada pengaturan");
  s.push(jejakPend(env, akun.id, akun.peran, "ubah", "pengaturan", { kunci: Object.keys(nilai) }));
  try { await env.DB.batch(s); } catch (e) { throw terjemah(e); }
  return true;
}

// Publik; nilai sudah divalidasi rute. Surel yang sudah jadi akun atau sudah menunggu = konflik.
export async function pendaftaranBaru(env, d, tokenHash, ipHash = null, iuranBawaan = null) {
  const ada = await env.DB.prepare("SELECT 1 AS x FROM akun WHERE surel = ?").bind(d.surel).first();
  if (ada) throw mk("konflik", 409, "surel sudah terdaftar");
  const at = await pengaturanDaftarBaca(env), iuran = /^\d+$/.test(at["iuran_" + d.jenis]) ? Number(at["iuran_" + d.jenis]) : Number.isInteger(iuranBawaan) ? iuranBawaan : null;
  try {
    const r = await env.DB.batch([
      env.DB.prepare("INSERT INTO pendaftaran (token_hash, jenis, nama, surel, hp, organisasi, kota, prov, rinci, setuju_pdp, iuran) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)")
        .bind(tokenHash, d.jenis, d.nama, d.surel, d.hp, d.organisasi ?? null, d.kota ?? null, d.prov ?? null, JSON.stringify(d.rinci ?? {}), iuran),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke, ip_hash) VALUES (NULL, 'publik', 'tambah', 'pendaftaran', CAST(last_insert_rowid() AS TEXT), ?, ?)")
        .bind(JSON.stringify({ jenis: d.jenis }), ip16(ipHash))]);
    return { id: r[0].meta.last_row_id };
  } catch (e) { throw terjemah(e); }
}
export async function pendaftaranFotoSet(env, tokenHash, kunci) {
  const r = await env.DB.prepare("UPDATE pendaftaran SET foto_kunci = ? WHERE token_hash = ? AND foto_kunci IS NULL AND status = 'menunggu'").bind(kunci, tokenHash).run();
  return r.meta.changes === 1;
}
// Pendaftar melihat statusnya sendiri lewat token: tanpa HP/surel/rinci, hanya yang perlu untuk membayar.
export async function pendaftaranLacak(env, tokenHash) {
  const p = await env.DB.prepare("SELECT id, jenis, status, nama, bayar, iuran, catatan_admin, dibuat FROM pendaftaran WHERE token_hash = ?").bind(tokenHash).first();
  if (!p) return null;
  const [b, at] = [(await env.DB.prepare("SELECT id, status, catatan, tipe, dibuat FROM pendaftaran_bukti WHERE pendaftaran_id = ? ORDER BY id DESC").bind(p.id).all()).results, await pengaturanDaftarBaca(env)];
  const { id, catatan_admin, ...pub } = p;
  return { pendaftaran: { ...pub, catatan: p.status === "ditolak" ? catatan_admin : null }, bukti: b,
    rekening: { bank: at.rekening_bank, nomor: at.rekening_nomor, nama: at.rekening_nama, catatan: at.rekening_catatan }, _id: id };
}
export async function pendaftaranBuktiTambah(env, tokenHash, { kunci, tipe, ukuran }) {
  const [a] = await env.DB.batch([
    env.DB.prepare("INSERT INTO pendaftaran_bukti (pendaftaran_id, kunci_r2, tipe, ukuran) SELECT p.id, ?, ?, ? FROM pendaftaran p WHERE p.token_hash = ? AND p.status <> 'ditolak' AND p.bayar <> 'lunas' AND (SELECT COUNT(*) FROM pendaftaran_bukti WHERE pendaftaran_id = p.id AND status = 'menunggu') < 3")
      .bind(kunci, tipe, ukuran, tokenHash),
    env.DB.prepare("UPDATE pendaftaran SET bayar = 'menunggu' WHERE token_hash = ? AND bayar = 'belum' AND changes() = 1").bind(tokenHash)]);
  return a.meta.changes === 1;
}

export async function pendaftaranDaftar(env, akun, { status = "menunggu", jenis = "", prov = "", hal = 1 } = {}) {
  gerbangPend(akun);
  const w = ["status = ?"], b = [status];
  if (jenis) { w.push("jenis = ?"); b.push(jenis); }
  if (prov) { w.push("prov = ?"); b.push(prov); }
  const h = Math.min(Math.max(Number(hal) || 1, 1), 10000);
  return tanpaTabel(async () => {
    const [r, t, hit] = await env.DB.batch([
      env.DB.prepare(`SELECT ${KOLOM_LIST_DAFTAR} FROM pendaftaran WHERE ${w.join(" AND ")} ORDER BY id DESC LIMIT ? OFFSET ?`).bind(...b, HALAMAN_ADM, (h - 1) * HALAMAN_ADM),
      env.DB.prepare(`SELECT COUNT(*) AS n FROM pendaftaran WHERE ${w.join(" AND ")}`).bind(...b),
      env.DB.prepare("SELECT status, COUNT(*) AS n FROM pendaftaran GROUP BY status")]);
    return { baris: r.results, total: t.results[0].n, hitung: Object.fromEntries(hit.results.map((x) => [x.status, x.n])) };
  });
}
export async function pendaftaranRincian(env, akun, id) {
  gerbangPend(akun);
  if (!RE_ID.test(String(id))) throw salah("id tidak sah");
  const p = await env.DB.prepare("SELECT id, jenis, status, nama, surel, hp, organisasi, kota, prov, rinci, foto_kunci IS NOT NULL AS ada_foto, bayar, iuran, tanpa_lunas, catatan_admin, akun_id, dibuat, diputus_pada FROM pendaftaran WHERE id = ?").bind(Number(id)).first();
  if (!p) return null;
  let rinci = {}; try { rinci = JSON.parse(p.rinci); } catch { /* rusak = kosong */ }
  const bukti = (await env.DB.prepare("SELECT id, tipe, ukuran, status, catatan, dibuat FROM pendaftaran_bukti WHERE pendaftaran_id = ? ORDER BY id DESC").bind(p.id).all()).results;
  return { ...p, rinci, bukti };
}
export async function pendaftaranFotoKunci(env, akun, id) {
  gerbangPend(akun);
  return (await env.DB.prepare("SELECT foto_kunci FROM pendaftaran WHERE id = ?").bind(Number(id)).first())?.foto_kunci ?? null;
}
export async function pendaftaranBuktiKunci(env, akun, bid) {
  gerbangPend(akun);
  return env.DB.prepare("SELECT kunci_r2, tipe FROM pendaftaran_bukti WHERE id = ?").bind(Number(bid)).first();
}
// Setujui: akun anggota 'menunggu' + tautan aktivasi (hash dari rute) dalam SATU batch; tanpa lunas = bertanda. Tolak: alasan wajib.
export async function pendaftaranPutus(env, akun, id, aksi, { catatan = null, aktivasiHash = null, aktivasiSampai = null } = {}) {
  gerbangPend(akun);
  if (!["setuju", "tolak"].includes(aksi)) throw salah("aksi tidak dikenal");
  if (!RE_ID.test(String(id))) throw salah("id tidak sah");
  const n = kini();
  try {
    if (aksi === "tolak") {
      const [u] = await env.DB.batch([
        env.DB.prepare("UPDATE pendaftaran SET status = 'ditolak', catatan_admin = ?, diputus_pada = ?, diputus_oleh = ? WHERE id = ? AND status = 'menunggu'").bind(catatan, n, akun.id, Number(id)),
        jejakPend(env, akun.id, akun.peran, "tinjau", id, { ringkas: "pendaftaran tolak" }, "WHERE changes() > 0")]);
      return { ubah: u.meta.changes };
    }
    if (!aktivasiHash) throw salah("tautan aktivasi wajib");
    const [, u] = await env.DB.batch([
      env.DB.prepare("INSERT INTO akun (surel, nama, peran, status, aktivasi_hash, aktivasi_sampai, dibuat_oleh) SELECT surel, nama, 'anggota', 'menunggu', ?, ?, ? FROM pendaftaran WHERE id = ? AND status = 'menunggu'")
        .bind(aktivasiHash, aktivasiSampai, akun.id, Number(id)),
      env.DB.prepare("UPDATE pendaftaran SET status = 'disetujui', akun_id = last_insert_rowid(), diputus_pada = ?, diputus_oleh = ?, catatan_admin = ?, tanpa_lunas = CASE WHEN bayar = 'lunas' THEN 0 ELSE 1 END WHERE id = ? AND status = 'menunggu' AND changes() = 1")
        .bind(n, akun.id, catatan, Number(id)),
      jejakPend(env, akun.id, akun.peran, "tinjau", id, { ringkas: "pendaftaran setuju" }, "WHERE changes() > 0"),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'tambah', 'akun', CAST(akun_id AS TEXT), ? FROM pendaftaran WHERE id = ? AND akun_id IS NOT NULL AND changes() > 0")
        .bind(akun.id, akun.peran, JSON.stringify({ peran: "anggota", dari: "pendaftaran" }), Number(id))]);
    return { ubah: u.meta.changes };
  } catch (e) { throw terjemah(e); }
}
export async function pendaftaranBuktiPutus(env, akun, bid, aksi, catatan = null) {
  gerbangPend(akun);
  if (!["terima", "tolak"].includes(aksi)) throw salah("aksi tidak dikenal");
  if (!RE_ID.test(String(bid))) throw salah("id tidak sah");
  const [u] = await env.DB.batch([
    env.DB.prepare("UPDATE pendaftaran_bukti SET status = ?, catatan = ?, diputus_pada = ?, diputus_oleh = ? WHERE id = ? AND status = 'menunggu'").bind(aksi === "terima" ? "diterima" : "ditolak", catatan, kini(), akun.id, Number(bid)),
    env.DB.prepare(`UPDATE pendaftaran SET bayar = CASE WHEN EXISTS (SELECT 1 FROM pendaftaran_bukti WHERE pendaftaran_id = pendaftaran.id AND status = 'diterima') THEN 'lunas'
        WHEN EXISTS (SELECT 1 FROM pendaftaran_bukti WHERE pendaftaran_id = pendaftaran.id AND status = 'menunggu') THEN 'menunggu' ELSE 'belum' END,
      tanpa_lunas = CASE WHEN EXISTS (SELECT 1 FROM pendaftaran_bukti WHERE pendaftaran_id = pendaftaran.id AND status = 'diterima') THEN 0 ELSE tanpa_lunas END
      WHERE changes() = 1 AND id = (SELECT pendaftaran_id FROM pendaftaran_bukti WHERE id = ?)`).bind(Number(bid)),
    jejakPend(env, akun.id, akun.peran, "tinjau", bid, { ringkas: "bukti iuran " + aksi }, "WHERE changes() > 0")]);
  return { ubah: u.meta.changes };
}

// Midtrans (opsional): gross SELALU dari DB.
export async function onlineBuat(env, tokenHash, orderId) {
  const p = await env.DB.prepare("SELECT id, nama, surel, iuran, bayar, status FROM pendaftaran WHERE token_hash = ?").bind(tokenHash).first();
  if (!p || p.status === "ditolak" || p.bayar === "lunas" || !(p.iuran > 0)) return null;
  await env.DB.prepare("INSERT INTO pembayaran_online (order_id, pendaftaran_id, gross) VALUES (?, ?, ?)").bind(orderId, p.id, p.iuran).run();
  return { nama: p.nama, surel: p.surel, gross: p.iuran };
}
export const onlineBaca = (env, orderId) => env.DB.prepare("SELECT order_id, gross, status, pendaftaran_id FROM pembayaran_online WHERE order_id = ?").bind(orderId).first();
export async function onlineSelesai(env, orderId, lunas) {
  const [u] = await env.DB.batch([
    env.DB.prepare("UPDATE pembayaran_online SET status = ?, diubah = unixepoch() WHERE order_id = ? AND status = 'tertunda'").bind(lunas ? "lunas" : "gagal", orderId),
    env.DB.prepare("UPDATE pendaftaran SET bayar = 'lunas', tanpa_lunas = 0 WHERE ? = 1 AND changes() = 1 AND id = (SELECT pendaftaran_id FROM pembayaran_online WHERE order_id = ?)").bind(lunas ? 1 : 0, orderId),
    env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT NULL, 'publik', 'ubah', 'pendaftaran', CAST(pendaftaran_id AS TEXT), ? FROM pembayaran_online WHERE order_id = ? AND ? = 1 AND changes() > 0")
      .bind(JSON.stringify({ ringkas: "iuran lunas via Midtrans" }), orderId, lunas ? 1 : 0)]);
  return u.meta.changes === 1;
}

export const ping = async (env) => (await env.DB.prepare("SELECT 1 AS ok").first()).ok === 1;

export const sistem = { cariAkunUntukMasuk, cariAkunGoogle, catatSesi, bacaSesi, akunAktif, icsVersi, hapusSesi, catatLaju, bacaLaju, kurangiLaju, periksaTautanAktivasi, pakaiTautanAktivasi, ubahSandi, rehashSandi, jejakTulis, sapu, ping };

// Feed media sosial (sosmed_feed): cron menulis tanpa akun (jalur sistem seperti lalin); admin hanya mengurasi baris linkedin.
export const sosmedDaftar = async (env) => (await tanpaTabel(() => env.DB.prepare("SELECT platform, uid, judul, tanggal, url, gambar FROM sosmed_feed ORDER BY tanggal DESC LIMIT 200").all()))?.results ?? [];
// Upsert satu platform; baris yang tak lagi ada di sumber dipangkas. Mengembalikan kunci R2 baris terpangkas agar berkasnya ikut dihapus.
export async function sosmedSimpan(env, platform, baris) {
  if (!baris.length) return [];
  const up = baris.map((b) => env.DB.prepare("INSERT INTO sosmed_feed (platform, uid, judul, tanggal, url, gambar) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (platform, uid) DO UPDATE SET judul = excluded.judul, tanggal = excluded.tanggal, url = excluded.url, gambar = COALESCE(excluded.gambar, gambar)")
    .bind(platform, b.uid, b.judul, b.tanggal, b.url, b.gambar ?? null));
  const ada = baris.map((b) => b.uid), ph = ada.map(() => "?").join(",");
  const buang = (await env.DB.prepare(`SELECT gambar FROM sosmed_feed WHERE platform = ? AND uid NOT IN (${ph}) AND gambar IS NOT NULL`).bind(platform, ...ada).all()).results.map((r) => r.gambar);
  await env.DB.batch([...up, env.DB.prepare(`DELETE FROM sosmed_feed WHERE platform = ? AND uid NOT IN (${ph})`).bind(platform, ...ada)]);
  return buang;
}
export async function sosmedLinkedin(env, akun, aksi, b) {
  gerbangAdm(akun);
  if (aksi === "hapus") return void (await env.DB.prepare("DELETE FROM sosmed_feed WHERE platform = 'linkedin' AND uid = ?").bind(b.uid).run());
  await env.DB.prepare("INSERT INTO sosmed_feed (platform, uid, judul, tanggal, url) VALUES ('linkedin', ?, ?, ?, ?) ON CONFLICT (platform, uid) DO UPDATE SET judul = excluded.judul, tanggal = excluded.tanggal, url = excluded.url")
    .bind(b.uid, b.judul, b.tanggal, b.url).run();
}

/* ========================= Konsultasi 0024: forum diskusi atas naskah RUU/RPP dan "Masukan METI" ========================= */
// Hak: jenis data `konsultasi` (anggota aktif ke atas) dan `konsultasi_putus` (pengurus, kurator, admin, super); tamu tidak menyentuh apa pun.
// Anggota hanya menyunting/menarik miliknya dalam 15 menit; moderasi hanya menyembunyikan (hapus lunak), tidak menghapus. Tiap tulis = batch([tulis, jejak]).
// Hasil null = migrasi 0024 belum diterapkan (rute membalas 503).
export const JENIS_UTAS = ["umum", "sorot", "komentar", "ubah", "coret", "tambah", "butir_baru"];
export const USULAN_UTAS = ["ubah", "coret", "tambah", "butir_baru"];
export const MENIT_SUNTING = 15;
const BATAS_TULIS_JAM = 40, BATAS_DUKUNG_JAM = 200, MAKS_BAGIAN = 1500;
const RE_DOK = /^[a-z0-9-]{2,60}$/;
const kBoleh = (akun, aksi, jenis) => boleh(akun?.peran, aksi, jenis, undefined, akun).ok;
const gKons = (akun) => { const r = boleh(akun?.peran, "tambah", "konsultasi", undefined, akun); if (!r.ok) throw tolak(r.alasan); };
const gPutus = (akun) => { const r = boleh(akun?.peran, "ubah", "konsultasi_putus", undefined, akun); if (!r.ok) throw tolak(r.alasan); };
const sahId = (v) => { const n = Number(v); if (!Number.isInteger(n) || n < 1 || n > 1e12) throw salah("id tidak sah"); return n; };
const lajuKons = async (env, akun, batas = BATAS_TULIS_JAM) => { if ((await catatLaju(env, "koreksi:ks" + akun.id, 3600)) > batas) throw mk("laju_terlampaui", 429, "batas laju konsultasi"); };
const jejKons = (env, akun, aksi, tabel, barisId, ringkas) =>
  env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, ?, ?, COALESCE(?, CAST(last_insert_rowid() AS TEXT)), ?)")
    .bind(akun.id, akun.peran, aksi, tabel, barisId == null ? null : String(barisId).slice(0, 80), JSON.stringify({ ringkas: String(ringkas).slice(0, 300) }));
const ts = (v, maks, wajib = true) => {
  const x = bersihTeks(v, maks + 1);
  if (x.length > maks) throw salah("teks terlalu panjang");
  if (wajib && !x) throw salah("teks wajib");
  return x;
};

// Daftar dokumen untuk kartu. Staf (putus) juga melihat draf.
export async function konsDaftar(env, akun) {
  gKons(akun);
  const staf = kBoleh(akun, "ubah", "konsultasi_putus");
  return tanpaTabel(async () => {
    const d = (await env.DB.prepare(
      "SELECT d.id, d.judul, d.jenis, d.instansi, d.tahap, d.tenggat, d.sumber_url, d.catatan, d.bentuk, d.status, d.berkas_nama, d.dibuat, d.diubah, " +
      "(SELECT count(*) FROM kons_bagian b WHERE b.dokumen_id = d.id) AS n_bagian, " +
      "(SELECT count(*) FROM kons_utas u WHERE u.dokumen_id = d.id AND u.tersembunyi = 0 AND u.status <> 'ditarik' AND u.jenis NOT IN ('ubah','coret','tambah','butir_baru')) AS n_komentar, " +
      "(SELECT count(*) FROM kons_utas u WHERE u.dokumen_id = d.id AND u.tersembunyi = 0 AND u.status <> 'ditarik' AND u.jenis IN ('ubah','coret','tambah','butir_baru')) AS n_usulan, " +
      "(SELECT count(*) FROM (SELECT akun_id FROM kons_utas u WHERE u.dokumen_id = d.id AND u.tersembunyi = 0 AND u.status <> 'ditarik' UNION SELECT r.akun_id FROM kons_balasan r JOIN kons_utas u ON u.id = r.utas_id WHERE u.dokumen_id = d.id AND r.tersembunyi = 0 AND r.ditarik = 0)) AS n_peserta, " +
      "EXISTS (SELECT 1 FROM ikuti i WHERE i.akun_id = ? AND i.jenis = 'regulasi' AND i.ref = 'kons:' || d.id) AS diikuti " +
      `FROM kons_dokumen d ${staf ? "WHERE d.status <> 'arsip'" : "WHERE d.status = 'terbit'"} ORDER BY (d.tenggat IS NULL), d.tenggat, d.dibuat DESC LIMIT 100`).bind(akun.id).all()).results;
    const pes = (await env.DB.prepare(
      "SELECT x.dokumen_id, x.akun_id, a.nama FROM (SELECT u.dokumen_id, u.akun_id, max(u.dibuat) AS t FROM kons_utas u WHERE u.tersembunyi = 0 AND u.status <> 'ditarik' GROUP BY u.dokumen_id, u.akun_id) x " +
      "JOIN akun a ON a.id = x.akun_id AND a.status = 'aktif' ORDER BY x.t DESC LIMIT 600").all()).results;
    const per = new Map();
    for (const p of pes) { const l = per.get(p.dokumen_id) ?? []; if (l.length < 5) l.push({ id: p.akun_id, nama: p.nama }); per.set(p.dokumen_id, l); }
    return { baris: d.map((x) => ({ ...x, diikuti: !!x.diikuti, peserta: per.get(x.id) ?? [] })), kelola: staf };
  });
}

// Satu dokumen lengkap: bagian + utas + balasan + dukungan. Teks komentar yang disembunyikan hanya terbaca staf.
export async function konsBaca(env, akun, id) {
  gKons(akun);
  if (!RE_DOK.test(String(id))) return { ada: false };
  const staf = kBoleh(akun, "ubah", "konsultasi_putus");
  return tanpaTabel(async () => {
    const dok = await env.DB.prepare("SELECT id, judul, jenis, instansi, tahap, tenggat, sumber_url, catatan, bentuk, status, berkas_nama, berkas_tipe, berkas_ukuran, dibuat, diubah FROM kons_dokumen WHERE id = ?").bind(id).first();
    if (!dok || (dok.status !== "terbit" && !staf)) return { ada: false };
    const [b, u, r, k, s] = await env.DB.batch([
      env.DB.prepare("SELECT id, urutan, tingkat, nomor, judul, teks, rujukan, alasan, status_asal, sumber_asal FROM kons_bagian WHERE dokumen_id = ? ORDER BY urutan LIMIT ?").bind(id, MAKS_BAGIAN),
      env.DB.prepare("SELECT u.id, u.bagian_id, u.jenis, u.kutipan, u.mulai, u.akhir, u.teks_ganti, u.sisip, u.isi, u.akun_id, a.nama, u.status, u.selesai, u.tersembunyi, u.putusan, u.gabung_ke, u.diputus_pada, u.dibuat, u.diubah, " +
        "(SELECT a2.nama FROM akun a2 WHERE a2.id = u.diputus_oleh) AS diputus_nama FROM kons_utas u LEFT JOIN akun a ON a.id = u.akun_id WHERE u.dokumen_id = ? AND u.status <> 'ditarik' ORDER BY u.id LIMIT 3000").bind(id),
      env.DB.prepare("SELECT r.id, r.utas_id, r.akun_id, a.nama, r.isi, r.tersembunyi, r.dibuat, r.diubah FROM kons_balasan r JOIN kons_utas u ON u.id = r.utas_id LEFT JOIN akun a ON a.id = r.akun_id WHERE u.dokumen_id = ? AND r.ditarik = 0 ORDER BY r.id LIMIT 8000").bind(id),
      env.DB.prepare("SELECT k.utas_id, count(*) AS n, max(k.akun_id = ?) AS saya FROM kons_dukung k JOIN kons_utas u ON u.id = k.utas_id WHERE u.dokumen_id = ? GROUP BY k.utas_id").bind(akun.id, id),
      env.DB.prepare("SELECT EXISTS (SELECT 1 FROM ikuti WHERE akun_id = ? AND jenis = 'regulasi' AND ref = ?) AS diikuti").bind(akun.id, "kons:" + id),
    ]);
    const dk = new Map(k.results.map((x) => [x.utas_id, x]));
    const sembunyi = (x) => (x.tersembunyi && !staf ? { ...x, isi: null, teks_ganti: null, kutipan: null, nama: null } : x);
    const bal = new Map();
    for (const x of r.results) { const l = bal.get(x.utas_id) ?? []; l.push(sembunyi({ ...x, tersembunyi: !!x.tersembunyi, milik: x.akun_id === akun.id })); bal.set(x.utas_id, l); }
    const utas = u.results.map((x) => sembunyi({ ...x, tersembunyi: !!x.tersembunyi, selesai: !!x.selesai, milik: x.akun_id === akun.id, dukung: dk.get(x.id)?.n ?? 0, saya_dukung: !!dk.get(x.id)?.saya, balasan: bal.get(x.id) ?? [] }));
    return { ada: true, dokumen: dok, bagian: b.results, utas, diikuti: !!s.results[0]?.diikuti, saya: { id: akun.id, putus: staf }, menit_sunting: MENIT_SUNTING };
  });
}

// Autocomplete @nama: hanya akun aktif. Minimal 2 huruf; hanya id dan nama.
export async function konsAnggotaCari(env, akun, q) {
  gKons(akun);
  const kata = bersihTeks(q, 40, false).replace(/[\\%_]/g, "\\$&");
  if (kata.length < 2) return [];
  return (await tanpaTabel(async () => (await env.DB.prepare("SELECT id, nama FROM akun WHERE status = 'aktif' AND peran <> 'publik' AND nama LIKE ? ESCAPE '\\' ORDER BY nama LIMIT 8").bind(`%${kata}%`).all()).results)) ?? [];
}
const sebutSah = async (env, akun, daftar) => {
  const ids = [...new Set((Array.isArray(daftar) ? daftar : []).map(Number).filter((n) => Number.isInteger(n) && n > 0 && n !== akun.id))].slice(0, 10);
  if (!ids.length) return [];
  return (await env.DB.prepare(`SELECT id FROM akun WHERE status = 'aktif' AND id IN (${ids.map(() => "?").join(",")})`).bind(...ids).all()).results.map((x) => x.id);
};

// Utas baru: diskusi umum (bagian null), per pasal, sorotan/komentar, atau usulan ubah/coret/tambah/butir baru. Kutipan wajib benar-benar ada di teks bagian.
export async function konsUtasBaru(env, akun, d) {
  gKons(akun);
  if (!JENIS_UTAS.includes(d?.jenis)) throw salah("jenis utas tidak sah");
  const jenis = d.jenis, usul = USULAN_UTAS.includes(jenis);
  const isi = ts(d.isi, 4000);
  if (usul && isi.length < 5) throw salah("alasan wajib");
  return tanpaTabel(async () => {
    const dok = await env.DB.prepare("SELECT id, status FROM kons_dokumen WHERE id = ?").bind(String(d.dokumen_id)).first();
    if (!dok || dok.status !== "terbit") return { ada: false };
    let bagian = null, kutipan = null, mulai = null, akhir = null, ganti = null, sisip = null;
    if (d.bagian_id != null) {
      bagian = await env.DB.prepare("SELECT id, teks FROM kons_bagian WHERE id = ? AND dokumen_id = ?").bind(sahId(d.bagian_id), dok.id).first();
      if (!bagian) throw salah("bagian tidak ada di dokumen ini");
    }
    if (["sorot", "komentar", "ubah", "coret", "tambah"].includes(jenis)) {
      if (!bagian) throw salah("bagian wajib");
      kutipan = ts(d.kutipan, 1200);
      mulai = Number.isInteger(d.mulai) ? d.mulai : null; akhir = Number.isInteger(d.akhir) ? d.akhir : null;
      if (mulai == null || akhir == null || bagian.teks.slice(mulai, akhir) !== kutipan) { // teks bergeser: cari kutipan
        const i = bagian.teks.indexOf(kutipan);
        if (i < 0) throw salah("kutipan tidak ada di bagian ini");
        mulai = i; akhir = i + kutipan.length;
      }
    }
    if (["ubah", "tambah", "butir_baru"].includes(jenis)) ganti = ts(d.teks_ganti, 6000);
    if (jenis === "tambah") { sisip = d.sisip; if (!["sebelum", "sesudah"].includes(sisip)) throw salah("sisip tidak sah"); }
    if (jenis === "butir_baru") kutipan = d.kutipan ? ts(d.kutipan, 300, false) || null : null;
    if (jenis === "umum" && bagian) { kutipan = null; }
    await lajuKons(env, akun);
    const sebut = await sebutSah(env, akun, d.sebut);
    try {
      const hasil = await env.DB.batch([
        env.DB.prepare("INSERT INTO kons_utas (dokumen_id, bagian_id, jenis, kutipan, mulai, akhir, teks_ganti, sisip, isi, akun_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
          .bind(dok.id, bagian?.id ?? null, jenis, kutipan, mulai, akhir, ganti, sisip, isi, akun.id),
        jejKons(env, akun, "tambah", "kons_utas", null, `${jenis} pada ${dok.id}, ${isi.length} karakter`),
        ...sebut.map((a) => env.DB.prepare("INSERT OR IGNORE INTO kons_sebut (utas_id, balasan_id, akun_id) VALUES ((SELECT max(id) FROM kons_utas WHERE akun_id = ?), 0, ?)").bind(akun.id, a)),
      ]);
      return { ada: true, id: hasil[0].meta.last_row_id };
    } catch (e) { throw terjemah(e); }
  });
}

// Sunting/tarik milik sendiri: pemilik, status terbuka, dalam 15 menit. Staf tidak menyunting isi orang lain (hanya menyembunyikan).
const SYARAT_MILIK = "akun_id = ? AND status = 'terbuka' AND dibuat >= unixepoch() - " + MENIT_SUNTING * 60;
export async function konsUtasUbah(env, akun, uid, d) {
  gKons(akun);
  const id = sahId(uid), isi = ts(d?.isi, 4000);
  return tanpaTabel(async () => {
    const u = await env.DB.prepare("SELECT jenis FROM kons_utas WHERE id = ?").bind(id).first();
    if (!u) return { ada: false };
    const ganti = d.teks_ganti != null && ["ubah", "tambah", "butir_baru"].includes(u.jenis) ? ts(d.teks_ganti, 6000) : null;
    const [r] = await env.DB.batch([
      env.DB.prepare(`UPDATE kons_utas SET isi = ?, teks_ganti = COALESCE(?, teks_ganti), diubah = unixepoch() WHERE id = ? AND ${SYARAT_MILIK}`).bind(isi, ganti, id, akun.id),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'ubah', 'kons_utas', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, String(id), JSON.stringify({ ringkas: `sunting ${isi.length} karakter` })),
    ]);
    return r.meta.changes ? { ada: true, ubah: true } : { ada: true, ubah: false };
  });
}
export async function konsUtasTarik(env, akun, uid) {
  gKons(akun);
  const id = sahId(uid);
  return tanpaTabel(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare(`UPDATE kons_utas SET status = 'ditarik', diubah = unixepoch() WHERE id = ? AND ${SYARAT_MILIK}`).bind(id, akun.id),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'hapus', 'kons_utas', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, String(id), JSON.stringify({ ringkas: "tarik utas sendiri" })),
    ]);
    return { ubah: r.meta.changes > 0 };
  });
}

export async function konsBalasBaru(env, akun, uid, d) {
  gKons(akun);
  const id = sahId(uid), isi = ts(d?.isi, 2000);
  return tanpaTabel(async () => {
    const u = await env.DB.prepare("SELECT u.id, u.status, u.tersembunyi, u.dokumen_id, k.status AS dok FROM kons_utas u JOIN kons_dokumen k ON k.id = u.dokumen_id WHERE u.id = ?").bind(id).first();
    if (!u || u.dok !== "terbit" || u.status === "ditarik" || (u.tersembunyi && !kBoleh(akun, "ubah", "konsultasi_putus"))) return { ada: false };
    await lajuKons(env, akun);
    const sebut = await sebutSah(env, akun, d.sebut);
    try {
      const hasil = await env.DB.batch([
        env.DB.prepare("INSERT INTO kons_balasan (utas_id, akun_id, isi) VALUES (?, ?, ?)").bind(id, akun.id, isi),
        jejKons(env, akun, "tambah", "kons_balasan", null, `balasan pada utas ${id}, ${isi.length} karakter`),
        ...sebut.map((a) => env.DB.prepare("INSERT OR IGNORE INTO kons_sebut (utas_id, balasan_id, akun_id) VALUES (?, (SELECT max(id) FROM kons_balasan WHERE akun_id = ?), ?)").bind(id, akun.id, a)),
      ]);
      return { ada: true, id: hasil[0].meta.last_row_id };
    } catch (e) { throw terjemah(e); }
  });
}
export async function konsBalasUbah(env, akun, bid, d) {
  gKons(akun);
  const id = sahId(bid), isi = ts(d?.isi, 2000);
  return tanpaTabel(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare(`UPDATE kons_balasan SET isi = ?, diubah = unixepoch() WHERE id = ? AND akun_id = ? AND ditarik = 0 AND dibuat >= unixepoch() - ${MENIT_SUNTING * 60}`).bind(isi, id, akun.id),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'ubah', 'kons_balasan', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, String(id), JSON.stringify({ ringkas: `sunting ${isi.length} karakter` })),
    ]);
    return { ubah: r.meta.changes > 0 };
  });
}
export async function konsBalasTarik(env, akun, bid) {
  gKons(akun);
  const id = sahId(bid);
  return tanpaTabel(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare(`UPDATE kons_balasan SET ditarik = 1, diubah = unixepoch() WHERE id = ? AND akun_id = ? AND ditarik = 0 AND dibuat >= unixepoch() - ${MENIT_SUNTING * 60}`).bind(id, akun.id),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'hapus', 'kons_balasan', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, String(id), JSON.stringify({ ringkas: "tarik balasan sendiri" })),
    ]);
    return { ubah: r.meta.changes > 0 };
  });
}

// Dukung (+1) hanya pada usulan terbuka; satu suara per akun.
export async function konsDukung(env, akun, uid, ya) {
  gKons(akun);
  const id = sahId(uid);
  return tanpaTabel(async () => {
    const u = await env.DB.prepare("SELECT u.jenis, u.status, u.tersembunyi, k.status AS dok FROM kons_utas u JOIN kons_dokumen k ON k.id = u.dokumen_id WHERE u.id = ?").bind(id).first();
    if (!u || u.tersembunyi || u.status === "ditarik" || !USULAN_UTAS.includes(u.jenis)) return { ada: false };
    if (u.dok !== "terbit" && !kBoleh(akun, "ubah", "konsultasi_putus")) return { ada: false };   // dokumen draf/arsip hanya untuk staf
    await lajuKons(env, akun, BATAS_DUKUNG_JAM);
    await env.DB.batch([
      ya ? env.DB.prepare("INSERT INTO kons_dukung (utas_id, akun_id) VALUES (?, ?) ON CONFLICT DO NOTHING").bind(id, akun.id)
        : env.DB.prepare("DELETE FROM kons_dukung WHERE utas_id = ? AND akun_id = ?").bind(id, akun.id),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, ?, 'kons_utas', ?, ?)").bind(akun.id, akun.peran, ya ? "tambah" : "hapus", String(id), JSON.stringify({ ringkas: ya ? "dukung" : "cabut dukungan" })),
    ]);
    const n = (await env.DB.prepare("SELECT count(*) AS n FROM kons_dukung WHERE utas_id = ?").bind(id).first()).n;
    return { ada: true, dukung: n, saya_dukung: !!ya };
  });
}

// Tandai selesai: pembuka utas atau staf.
export async function konsSelesai(env, akun, uid, selesai) {
  gKons(akun);
  const id = sahId(uid), staf = kBoleh(akun, "ubah", "konsultasi_putus");
  return tanpaTabel(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare(`UPDATE kons_utas SET selesai = ? WHERE id = ? AND status <> 'ditarik'${staf ? "" : " AND akun_id = ?"}`).bind(...(staf ? [selesai ? 1 : 0, id] : [selesai ? 1 : 0, id, akun.id])),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'ubah', 'kons_utas', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, String(id), JSON.stringify({ ringkas: selesai ? "tandai selesai" : "buka kembali" })),
    ]);
    return { ubah: r.meta.changes > 0 };
  });
}

// Keputusan atas usulan (staf): diterima, ditolak, atau digabung ke usulan lain, dengan catatan. Hanya usulan terbuka; keputusan lama dapat dibuka kembali (aksi "buka").
export async function konsPutus(env, akun, uid, { aksi, catatan = null, gabungKe = null }) {
  gPutus(akun);
  const id = sahId(uid);
  if (!["diterima", "ditolak", "digabung", "buka"].includes(aksi)) throw salah("aksi tidak sah");
  const cat = catatan ? ts(catatan, 1000, false) : null;
  if (aksi !== "buka" && aksi !== "diterima" && !cat) throw salah("catatan wajib untuk menolak atau menggabung");
  return tanpaTabel(async () => {
    const u = await env.DB.prepare("SELECT id, jenis, status, dokumen_id, tersembunyi FROM kons_utas WHERE id = ?").bind(id).first();
    if (!u || !USULAN_UTAS.includes(u.jenis) || u.status === "ditarik") return { ada: false };
    let gabung = null;
    if (aksi === "digabung") {
      gabung = sahId(gabungKe);
      const t = await env.DB.prepare("SELECT id FROM kons_utas WHERE id = ? AND dokumen_id = ? AND id <> ? AND status = 'diterima'").bind(gabung, u.dokumen_id, id).first();
      if (!t) throw salah("usulan tujuan gabung harus diterima dan satu dokumen");
    }
    const [r] = await env.DB.batch([
      aksi === "buka"
        ? env.DB.prepare("UPDATE kons_utas SET status = 'terbuka', putusan = NULL, gabung_ke = NULL, diputus_oleh = NULL, diputus_pada = NULL WHERE id = ? AND status IN ('diterima','ditolak','digabung')").bind(id)
        : env.DB.prepare("UPDATE kons_utas SET status = ?, putusan = ?, gabung_ke = ?, diputus_oleh = ?, diputus_pada = unixepoch() WHERE id = ? AND status IN ('terbuka','diterima','ditolak','digabung')").bind(aksi, cat, gabung, akun.id, id),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'tinjau', 'kons_utas', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, String(id), JSON.stringify({ ringkas: `${aksi}${gabung ? " ke " + gabung : ""}` })),
    ]);
    return { ada: true, ubah: r.meta.changes > 0, dokumen_id: u.dokumen_id };
  });
}

// Hapus lunak oleh staf: isi tak tampil bagi anggota, jejak tetap. jenis: utas | balasan.
export async function konsSembunyi(env, akun, jenis, id, sembunyi) {
  gPutus(akun);
  const n = sahId(id), tabel = jenis === "balasan" ? "kons_balasan" : "kons_utas";
  if (!["utas", "balasan"].includes(jenis)) throw salah("jenis tidak sah");
  return tanpaTabel(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare(`UPDATE ${tabel} SET tersembunyi = ? WHERE id = ?`).bind(sembunyi ? 1 : 0, n),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'ubah', ?, ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, tabel, String(n), JSON.stringify({ ringkas: sembunyi ? "sembunyikan (melanggar)" : "tampilkan kembali" })),
    ]);
    return { ubah: r.meta.changes > 0 };
  });
}

// Data rekap: semua bagian + usulan DITERIMA (tak tersembunyi), untuk "Rekap posisi METI". Anggota boleh membaca; ekspor dijaga rute (putus).
export async function konsRekapData(env, akun, id) {
  gKons(akun);
  if (!RE_DOK.test(String(id))) return { ada: false };
  return tanpaTabel(async () => {
    const dok = await env.DB.prepare("SELECT id, judul, jenis, instansi, tahap, bentuk, status FROM kons_dokumen WHERE id = ?").bind(id).first();
    if (!dok || (dok.status !== "terbit" && !kBoleh(akun, "ubah", "konsultasi_putus"))) return { ada: false };
    const [b, u] = await env.DB.batch([
      env.DB.prepare("SELECT id, urutan, tingkat, nomor, judul, teks, rujukan, alasan, status_asal, sumber_asal FROM kons_bagian WHERE dokumen_id = ? ORDER BY urutan LIMIT ?").bind(id, MAKS_BAGIAN),
      env.DB.prepare("SELECT u.id, u.bagian_id, u.jenis, u.kutipan, u.mulai, u.akhir, u.teks_ganti, u.sisip, u.isi, a.nama, u.putusan, u.gabung_ke, u.diputus_pada, " +
        "(SELECT count(*) FROM kons_dukung k WHERE k.utas_id = u.id) AS dukung FROM kons_utas u LEFT JOIN akun a ON a.id = u.akun_id WHERE u.dokumen_id = ? AND u.status = 'diterima' AND u.tersembunyi = 0 ORDER BY u.id LIMIT 3000").bind(id),
    ]);
    return { ada: true, dokumen: dok, bagian: b.results, diterima: u.results };
  });
}

// Kelola dokumen (staf): buat/ubah metadata, ganti bagian (hanya bila belum ada utas yang bertaut), terbitkan/arsipkan.
const slug = (s) => bersihTeks(s, 80, false).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50) || "dokumen";
const TAHAP_KONS = ["usul", "pembahasan", "konsultasi", "disahkan"], JENIS_DOK = ["ruu", "rpp", "rperpres", "rpermen", "masukan"];
export async function konsDokumenSimpan(env, akun, id, d, bagian = null) {
  gPutus(akun);
  const judul = ts(d?.judul, 300);
  if (judul.length < 3) throw salah("judul terlalu pendek");
  if (!JENIS_DOK.includes(d.jenis)) throw salah("jenis tidak sah");
  const tahap = d.tahap ?? "konsultasi";
  if (!TAHAP_KONS.includes(tahap)) throw salah("tahap tidak sah");
  const tenggat = d.tenggat ? String(d.tenggat) : null;
  if (tenggat && !/^\d{4}-\d{2}-\d{2}$/.test(tenggat)) throw salah("tenggat tidak sah");
  const url = d.sumber_url ? String(d.sumber_url).trim() : null;
  if (url && !/^https:\/\/[^\s<>"]{3,590}$/.test(url)) throw salah("tautan sumber harus https");
  const bentuk = d.bentuk === "butir" ? "butir" : "naskah";
  const instansi = d.instansi ? ts(d.instansi, 200, false) || null : null, catatan = d.catatan ? ts(d.catatan, 600, false) || null : null;
  let baris = null;
  if (bagian) {
    if (!Array.isArray(bagian) || bagian.length > MAKS_BAGIAN) throw salah(`maksimal ${MAKS_BAGIAN} bagian`);
    baris = bagian.map((x, i) => {
      if (!["bab", "pasal", "ayat", "butir"].includes(x?.tingkat)) throw salah("tingkat bagian tidak sah");
      return [i, x.tingkat, x.nomor ? ts(x.nomor, 40, false) || null : null, x.judul ? ts(x.judul, 300, false) || null : null, ts(x.teks ?? "", 20000, false),
        x.rujukan ? ts(x.rujukan, 200, false) || null : null, x.alasan ? ts(x.alasan, 4000, false) || null : null, x.status_asal ? ts(x.status_asal, 120, false) || null : null, x.sumber_asal ? ts(x.sumber_asal, 200, false) || null : null];
    });
  }
  return tanpaTabel(async () => {
    let dokId = id;
    try {
      if (id == null) {
        const dasar = slug(judul);
        dokId = dasar;
        for (let i = 2; await env.DB.prepare("SELECT 1 AS x FROM kons_dokumen WHERE id = ?").bind(dokId).first(); i++) dokId = `${dasar.slice(0, 54)}-${i}`;
        await env.DB.batch([
          env.DB.prepare("INSERT INTO kons_dokumen (id, judul, jenis, instansi, tahap, tenggat, sumber_url, catatan, bentuk, oleh) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").bind(dokId, judul, d.jenis, instansi, tahap, tenggat, url, catatan, bentuk, akun.id),
          jejKons(env, akun, "tambah", "kons_dokumen", dokId, `dokumen baru ${d.jenis}`),
        ]);
      } else {
        if (!RE_DOK.test(String(id))) throw salah("id tidak sah");
        const ada = await env.DB.prepare("SELECT 1 AS x FROM kons_dokumen WHERE id = ?").bind(id).first();
        if (!ada) return { ada: false };
        await env.DB.batch([
          env.DB.prepare("UPDATE kons_dokumen SET judul = ?, jenis = ?, instansi = ?, tahap = ?, tenggat = ?, sumber_url = ?, catatan = ?, bentuk = ?, diubah = unixepoch() WHERE id = ?").bind(judul, d.jenis, instansi, tahap, tenggat, url, catatan, bentuk, id),
          jejKons(env, akun, "ubah", "kons_dokumen", id, "ubah metadata"),
        ]);
      }
      if (baris) {
        const terpakai = await env.DB.prepare("SELECT count(*) AS n FROM kons_utas WHERE dokumen_id = ? AND bagian_id IS NOT NULL").bind(dokId).first();
        if (terpakai.n) throw mk("konflik", 409, "bagian sudah punya diskusi, tidak boleh diganti");
        await env.DB.batch([
          env.DB.prepare("DELETE FROM kons_bagian WHERE dokumen_id = ?").bind(dokId),
          ...baris.map((x) => env.DB.prepare("INSERT INTO kons_bagian (dokumen_id, urutan, tingkat, nomor, judul, teks, rujukan, alasan, status_asal, sumber_asal) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").bind(dokId, ...x)),
          jejKons(env, akun, "ubah", "kons_bagian", dokId, `ganti ${baris.length} bagian`),
        ]);
      }
      return { ada: true, id: dokId };
    } catch (e) { throw terjemah(e); }
  });
}
export async function konsDokumenStatus(env, akun, id, status) {
  gPutus(akun);
  if (!["draf", "terbit", "arsip"].includes(status) || !RE_DOK.test(String(id))) throw salah("status tidak sah");
  return tanpaTabel(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare("UPDATE kons_dokumen SET status = ?, diubah = unixepoch() WHERE id = ?").bind(status, id),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'ubah', 'kons_dokumen', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, id, JSON.stringify({ ringkas: "status " + status })),
    ]);
    return { ubah: r.meta.changes > 0 };
  });
}
// Berkas asli di R2: metadata disimpan; mengembalikan kunci lama agar rute menghapus objeknya.
export async function konsBerkasSet(env, akun, id, meta) {
  gPutus(akun);
  if (!RE_DOK.test(String(id))) throw salah("id tidak sah");
  return tanpaTabel(async () => {
    const lama = await env.DB.prepare("SELECT berkas_kunci FROM kons_dokumen WHERE id = ?").bind(id).first();
    if (!lama) return { ada: false };
    try {
      await env.DB.batch([
        env.DB.prepare("UPDATE kons_dokumen SET berkas_kunci = ?, berkas_nama = ?, berkas_tipe = ?, berkas_ukuran = ?, diubah = unixepoch() WHERE id = ?").bind(meta.kunci, meta.nama, meta.tipe, meta.ukuran, id),
        jejKons(env, akun, "ubah", "kons_dokumen", id, "unggah berkas asli " + meta.tipe),
      ]);
    } catch (e) { throw terjemah(e); }
    return { ada: true, lama: lama.berkas_kunci };
  });
}
export async function konsBerkasBaca(env, akun, id) {
  gPutus(akun);
  if (!RE_DOK.test(String(id))) return null;
  return tanpaTabel(async () => (await env.DB.prepare("SELECT berkas_kunci AS kunci, berkas_nama AS nama, berkas_tipe AS tipe FROM kons_dokumen WHERE id = ?").bind(id).first()) ?? null);
}

// Kabar untuk lonceng (dipanggil ikutiPerubahan): usulan/komentar/balasan baru di dokumen yang diikuti, keputusan, dan sebutan @saya. Waktu dalam detik.
export async function konsKabar(env, akun, dari, n) {
  return tanpaTabel(async () => {
    const ikut = "EXISTS (SELECT 1 FROM ikuti i WHERE i.akun_id = ? AND i.jenis = 'regulasi' AND i.ref = 'kons:' || u.dokumen_id)";
    const baru = (await env.DB.prepare(
      `SELECT 'konsultasi' AS tipe, CASE WHEN u.jenis IN ('ubah','coret','tambah','butir_baru') THEN 'usulan' ELSE 'komentar' END AS sub, u.id, u.dokumen_id, u.dibuat AS waktu FROM kons_utas u
       WHERE u.dibuat >= ? AND u.akun_id <> ? AND u.tersembunyi = 0 AND u.status <> 'ditarik' AND ${ikut} ORDER BY u.dibuat DESC LIMIT ?`).bind(dari, akun.id, akun.id, n).all()).results;
    const bal = (await env.DB.prepare(
      `SELECT 'konsultasi' AS tipe, 'balasan' AS sub, r.id, u.dokumen_id, r.dibuat AS waktu FROM kons_balasan r JOIN kons_utas u ON u.id = r.utas_id
       WHERE r.dibuat >= ? AND r.akun_id <> ? AND r.tersembunyi = 0 AND r.ditarik = 0 AND (u.akun_id = ? OR ${ikut}) ORDER BY r.dibuat DESC LIMIT ?`).bind(dari, akun.id, akun.id, akun.id, n).all()).results;
    const put = (await env.DB.prepare(
      `SELECT 'konsultasi' AS tipe, u.status AS sub, u.id, u.dokumen_id, u.diputus_pada AS waktu FROM kons_utas u
       WHERE u.diputus_pada >= ? AND u.status IN ('diterima','ditolak','digabung') AND u.tersembunyi = 0 AND (u.akun_id = ? OR ${ikut}) ORDER BY u.diputus_pada DESC LIMIT ?`).bind(dari, akun.id, akun.id, n).all()).results;
    const seb = (await env.DB.prepare(
      `SELECT 'konsultasi' AS tipe, 'sebut' AS sub, s.utas_id AS id, u.dokumen_id, s.dibuat AS waktu FROM kons_sebut s JOIN kons_utas u ON u.id = s.utas_id
       WHERE s.akun_id = ? AND s.dibuat >= ? AND u.tersembunyi = 0 ORDER BY s.dibuat DESC LIMIT ?`).bind(akun.id, dari, n).all()).results;
    return [...baru, ...bal, ...put, ...seb];
  }, true);
}

/* ========================= Pustaka hukum EBT (0029_hukum.sql) ========================= */
// Pembaca D1 saja (rute di src/hukum.js). Hasil null = tabel belum dimigrasi; rute membalas 503. Wajib masuk (situs di balik login).
const RE_HUKUM_ID = /^[a-z0-9-]{3,60}$/;
export async function hukumCari(env, akun, { match, jenis, tahun, status, hal, per }) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const w = ["hukum_fts MATCH ?"], b = [match];
    if (jenis) { w.push("upper(d.singkatan) = ?"); b.push(String(jenis).toUpperCase()); }
    if (tahun) { w.push("d.tahun = ?"); b.push(tahun); }
    if (status) { w.push("lower(d.status) = ?"); b.push(String(status).toLowerCase()); }
    const dari = `FROM hukum_fts JOIN hukum_segmen s ON s.id = hukum_fts.rowid JOIN hukum_dok d ON d.id = s.dok WHERE ${w.join(" AND ")}`;
    const wj = w.filter((x) => !x.startsWith("upper(d.singkatan)")), bj = jenis ? b.filter((_, i) => i !== 1) : b;
    const [t, h, pj] = await env.DB.batch([
      env.DB.prepare(`SELECT count(*) AS n ${dari}`).bind(...b),
      env.DB.prepare(`SELECT s.id AS segmen, d.id AS dok, d.judul, d.singkatan, d.jenis, d.nomor, d.tahun, d.status, d.resmi, d.sumber, d.ocr, s.label, s.bab,
        snippet(hukum_fts, 0, '[[', ']]', '...', 24) AS cuplikan ${dari} ORDER BY bm25(hukum_fts, 1.0, 3.0, 1.0) LIMIT ? OFFSET ?`).bind(...b, per, (hal - 1) * per),
      env.DB.prepare(`SELECT d.singkatan AS j, count(*) AS n FROM hukum_fts JOIN hukum_segmen s ON s.id = hukum_fts.rowid JOIN hukum_dok d ON d.id = s.dok WHERE ${wj.join(" AND ")} GROUP BY 1 ORDER BY 2 DESC`).bind(...bj)]);
    return { total: t.results[0].n, hasil: h.results, per_jenis: Object.fromEntries(pj.results.filter((r) => r.j).map((r) => [r.j, r.n])) };
  });
}
export async function hukumDok(env, akun, id) {
  gerbangMasuk(akun);
  if (!RE_HUKUM_ID.test(String(id))) return { tidak_sah: true };
  return tanpaTabel(async () => {
    const dok = await env.DB.prepare("SELECT * FROM hukum_dok WHERE id = ?").bind(id).first();
    if (!dok) return { ada: false };
    const [s, k, m] = await env.DB.batch([
      env.DB.prepare("SELECT id, urut, jenis, label, bab, halaman, teks FROM hukum_segmen WHERE dok = ? ORDER BY urut").bind(id),
      env.DB.prepare("SELECT r.ke AS id, r.jenis, r.terdaftar, coalesce(d.judul, r.ke_judul) AS judul, d.status, d.singkatan FROM hukum_relasi r LEFT JOIN hukum_dok d ON d.id = r.ke WHERE r.dari = ? ORDER BY r.jenis, r.ke").bind(id),
      env.DB.prepare("SELECT r.dari AS id, r.jenis, d.judul, d.status, d.singkatan FROM hukum_relasi r LEFT JOIN hukum_dok d ON d.id = r.dari WHERE r.ke = ? ORDER BY r.jenis, r.dari").bind(id)]);
    let pdf = []; try { pdf = JSON.parse(dok.pdf || "[]"); } catch { pdf = []; }
    return { ada: true, dok: { ...dok, pdf }, segmen: s.results, keluar: k.results, masuk: m.results };
  });
}
// Ringkasan angka + peringkat relasi untuk tab Relasi dan kepala halaman.
export async function hukumRingkas(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const [a, rujuk, ganti] = await env.DB.batch([
      env.DB.prepare("SELECT (SELECT count(*) FROM hukum_dok) AS dok, (SELECT count(*) FROM hukum_segmen) AS segmen, (SELECT count(*) FROM hukum_relasi) AS relasi"),
      env.DB.prepare("SELECT r.ke AS id, coalesce(d.judul, max(r.ke_judul)) AS judul, d.singkatan, d.status, d.tahun, d.nomor, r.terdaftar, count(*) AS n FROM hukum_relasi r LEFT JOIN hukum_dok d ON d.id = r.ke GROUP BY r.ke ORDER BY n DESC, r.ke LIMIT 15"),
      env.DB.prepare("SELECT r.dari, r.ke, r.jenis, coalesce(d.judul, r.ke_judul) AS judul_ke, x.judul AS judul_dari, d.singkatan AS singkatan_ke, x.singkatan AS singkatan_dari, r.terdaftar FROM hukum_relasi r LEFT JOIN hukum_dok d ON d.id = r.ke LEFT JOIN hukum_dok x ON x.id = r.dari WHERE r.jenis IN ('mencabut','mengganti') ORDER BY x.tahun DESC LIMIT 40")]);
    return { ...a.results[0], dirujuk: rujuk.results, dicabut: ganti.results };
  });
}
export async function hukumSegmenTanya(env, akun, match, n) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT s.id, s.label, s.teks, d.id AS dok, d.judul FROM hukum_fts JOIN hukum_segmen s ON s.id = hukum_fts.rowid JOIN hukum_dok d ON d.id = s.dok
    WHERE hukum_fts MATCH ? ORDER BY bm25(hukum_fts, 1.0, 3.0, 1.0) LIMIT ?`).bind(match, n).all()).results);
}

/* ===================== Permintaan surel @metiires.or.id (0030_surel_minta.sql) ===================== */
// Kotak surel dibuat MANUAL oleh admin di penyedia; di sini hanya antrean + status. Tanpa sandi, tanpa API penyedia.
export const DOMAIN_SUREL = "metiires.or.id";
export const KATA_CADANGAN = ["admin", "administrator", "info", "sekretariat", "sekretaris", "sekjen", "ketua", "wakil", "bendahara", "noreply", "no-reply", "postmaster", "webmaster", "hostmaster",
  "root", "abuse", "security", "support", "contact", "kontak", "humas", "press", "redaksi", "pengurus", "dewan", "keuangan", "iuran", "bantuan", "help", "hello", "halo", "office",
  "mail", "www", "ftp", "smtp", "meti", "metiires", "pusat", "dpp", "dpd", "dpw", "layanan", "pendaftaran", "anggota", "billing", "sales", "marketing", "test", "tes"];
/** Murni: "ok" atau alasan penolakan ("format" | "cadangan"). Huruf kecil, angka, titik, tanda hubung; 3-32; awal dan akhir huruf/angka; tanpa pemisah ganda; bukan angka semua. */
export function periksaNamaSurel(n) {
  if (typeof n !== "string" || n.length < 3 || n.length > 32 || !/^[a-z0-9][a-z0-9.-]*[a-z0-9]$/.test(n) || /[.-]{2}/.test(n) || /^\d+$/.test(n)) return "format";
  if (KATA_CADANGAN.includes(n) || KATA_CADANGAN.includes(n.replace(/[.-]/g, ""))) return "cadangan";
  return "ok";
}
const STATUS_SUREL = ["diajukan", "disetujui", "ditolak", "dibuat"];
const gSurel = (akun) => { const r = boleh(akun?.peran, "tambah", "surel_minta", undefined, akun); if (!r.ok) throw tolak(r.alasan); };
const KOL_SUREL = "id, nama_lokal, alternatif_1, alternatif_2, alasan, organisasi, status, alamat_final, catatan_admin, dibuat, diputus_pada, dibuat_pada";

// Ketersediaan terhadap pengajuan yang sudah disetujui/dibuat. Hasil: "ok" | "format" | "cadangan" | "terpakai"; null = tabel belum dimigrasi.
export async function surelCek(env, akun, nama) {
  gSurel(akun);
  const p = periksaNamaSurel(nama);
  if (p !== "ok") return p;
  return tanpaTabel(async () => ((await env.DB.prepare("SELECT 1 AS x FROM surel_minta WHERE alamat_final = ? AND status IN ('disetujui','dibuat')").bind(nama).first()) ? "terpakai" : "ok"));
}

export async function surelSaya(env, akun) {
  gSurel(akun);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT ${KOL_SUREL} FROM surel_minta WHERE akun_id = ? ORDER BY id DESC LIMIT 20`).bind(akun.id).all()).results);
}

// d: { nama, alt1, alt2, alasan, organisasi } sudah divalidasi rute. Hasil: { id } | { aktif: true } | { terpakai: true }; null = tabel belum ada.
export async function surelMinta(env, akun, d) {
  gSurel(akun);
  for (const n of [d.nama, d.alt1, d.alt2]) if (n != null && periksaNamaSurel(n) !== "ok") throw salah("nama surel tidak sah");
  return tanpaTabel(async () => {
    if (await env.DB.prepare("SELECT 1 AS x FROM surel_minta WHERE akun_id = ? AND status <> 'ditolak'").bind(akun.id).first()) return { aktif: true };
    if (await env.DB.prepare("SELECT 1 AS x FROM surel_minta WHERE alamat_final = ? AND status IN ('disetujui','dibuat')").bind(d.nama).first()) return { terpakai: true };
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("INSERT INTO surel_minta (akun_id, nama_lokal, alternatif_1, alternatif_2, alasan, organisasi) VALUES (?, ?, ?, ?, ?, ?)")
          .bind(akun.id, d.nama, d.alt1 ?? null, d.alt2 ?? null, d.alasan, d.organisasi),
        jejakOrg(env, akun, "surel_minta", "minta surel " + d.nama),
      ]);
      return { id: r.meta.last_row_id };
    } catch (e) { throw terjemah(e); }
  });
}

export async function surelAntrean(env, akun, status, hal = 1) {
  gerbangAdm(akun);
  if (!STATUS_SUREL.includes(status)) throw salah("antrean tidak sah");
  const h = Math.min(Math.max(Number(hal) || 1, 1), 10000);
  return tanpaTabel(async () => {
    const [b, c] = await env.DB.batch([
      env.DB.prepare(`SELECT t.${KOL_SUREL.split(", ").join(", t.")}, a.nama AS pengaju, a.surel AS pengaju_surel, p.nama AS pemutus, m.nama AS pembuat
        FROM surel_minta t LEFT JOIN akun a ON a.id = t.akun_id LEFT JOIN akun p ON p.id = t.diputus_oleh LEFT JOIN akun m ON m.id = t.dibuat_oleh
        WHERE t.status = ? ORDER BY t.id DESC LIMIT ? OFFSET ?`).bind(status, HALAMAN_ADM, (h - 1) * HALAMAN_ADM),
      env.DB.prepare("SELECT COUNT(*) AS n FROM surel_minta WHERE status = ?").bind(status),
    ]);
    return { baris: b.results, total: c.results[0].n };
  });
}

// aksi: setuju (alamat wajib, bebas dari yang terpakai) | tolak (catatan wajib dari rute) | dibuat. UPDATE hanya dari status asal yang sah; jejak hanya bila baris berubah.
// Hasil: { ubah: 0|1 } | { terpakai: true } | null.
const ASAL_SUREL = { setuju: ["diajukan"], tolak: ["diajukan", "disetujui"], dibuat: ["disetujui"] };
export async function surelPutus(env, akun, id, aksi, { alamat = null, catatan = null } = {}) {
  gerbangAdm(akun);
  if (!ASAL_SUREL[aksi] || !RE_ID.test(String(id))) throw salah("putusan tidak sah");
  if (aksi === "setuju" && periksaNamaSurel(alamat) !== "ok") throw salah("alamat surel tidak sah");
  const asal = ASAL_SUREL[aksi].map(() => "?").join(",");
  const sql = {
    setuju: `UPDATE surel_minta SET status = 'disetujui', alamat_final = ?, catatan_admin = ?, diputus_pada = ?, diputus_oleh = ? WHERE id = ? AND status IN (${asal})`,
    tolak: `UPDATE surel_minta SET status = 'ditolak', alamat_final = NULL, catatan_admin = ?, diputus_pada = ?, diputus_oleh = ? WHERE id = ? AND status IN (${asal})`,
    dibuat: `UPDATE surel_minta SET status = 'dibuat', catatan_admin = COALESCE(?, catatan_admin), dibuat_pada = ?, dibuat_oleh = ? WHERE id = ? AND status IN (${asal})`,
  }[aksi];
  const arg = aksi === "setuju" ? [alamat, catatan, kini(), akun.id] : [catatan, kini(), akun.id];
  return tanpaTabel(async () => {
    try {
      const [u] = await env.DB.batch([
        env.DB.prepare(sql).bind(...arg, Number(id), ...ASAL_SUREL[aksi]),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'tinjau', 'surel_minta', ?, ? WHERE changes() > 0")
          .bind(akun.id, akun.peran, String(id), JSON.stringify({ ringkas: ("surel " + aksi + (alamat ? " " + alamat : "")).slice(0, 300) })),
      ]);
      return { ubah: u.meta.changes };
    } catch (e) {
      if (/UNIQUE/i.test(String(e?.message) + String(e?.cause?.message))) return { terpakai: true };
      throw terjemah(e);
    }
  });
}

/* ===================== Indeks keyakinan bisnis EBT (0031_keyakinan.sql) ===================== */
export const BUTIR_KEYAKINAN = ["kondisi", "pipeline", "pembiayaan", "perizinan", "harga", "regulasi", "investasi", "tenaga"];
export const N_MIN_KEYAKINAN = 5; // privasi: agregat sebuah periode tidak keluar bila penjawabnya kurang dari ini
const gKeyakinan = (akun, aksi) => { const r = boleh(akun?.peran, aksi, "keyakinan", undefined, akun); if (!r.ok) throw tolak(r.alasan); };
/** Murni: periode 'YYYY-Qn' menurut WIB (UTC+7). */
export function periodeKeyakinan(waktuMs = Date.now()) {
  const d = new Date(waktuMs + 7 * 3600 * 1000);
  return `${d.getUTCFullYear()}-Q${Math.floor(d.getUTCMonth() / 3) + 1}`;
}
/** Murni: baris { periode, n, rata: {butir: rata 1-5} } -> { periode, n, tersembunyi } atau + { butir: {butir: indeks 0-100}, indeks }. n < N_MIN: nilai TIDAK ikut. Indeks butir = (rata - 1) * 25 (50 = netral). */
export function indeksKeyakinan(baris) {
  return baris.map((b) => {
    if (b.n < N_MIN_KEYAKINAN) return { periode: b.periode, n: b.n, tersembunyi: true };
    const butir = Object.fromEntries(BUTIR_KEYAKINAN.map((k) => [k, Math.round((b.rata[k] - 1) * 250) / 10]));
    return { periode: b.periode, n: b.n, tersembunyi: false, butir, indeks: Math.round((Object.values(butir).reduce((a, x) => a + x, 0) / BUTIR_KEYAKINAN.length) * 10) / 10 };
  });
}
/** Murni: { kondisi: 1..5, ... } semua delapan butir bulat 1-5, tanpa kunci lain; selain itu galat 422. */
export function periksaJawabanKeyakinan(d) {
  if (!d || typeof d !== "object" || Array.isArray(d)) throw salah("jawaban tidak sah");
  const kunci = Object.keys(d);
  if (kunci.length !== BUTIR_KEYAKINAN.length || kunci.some((k) => !BUTIR_KEYAKINAN.includes(k))) throw salah("butir tidak sah");
  for (const k of BUTIR_KEYAKINAN) if (!Number.isInteger(d[k]) || d[k] < 1 || d[k] > 5) throw salah("nilai butir tidak sah");
  return d;
}
const KOL_KEYAKINAN = BUTIR_KEYAKINAN.map((k) => "k_" + k);

// Jawaban akun ini pada periode berjalan (atau null) + periode. null (bukan objek) = tabel belum dimigrasi.
export async function keyakinanSaya(env, akun, periode = periodeKeyakinan()) {
  gKeyakinan(akun, "baca");
  return tanpaTabel(async () => {
    const r = await env.DB.prepare(`SELECT ${KOL_KEYAKINAN.join(", ")}, diubah FROM keyakinan_jawab WHERE akun_id = ? AND periode = ?`).bind(akun.id, periode).first();
    return { periode, jawaban: r ? { ...Object.fromEntries(BUTIR_KEYAKINAN.map((k) => [k, r["k_" + k]])), diubah: r.diubah } : null };
  });
}

// Simpan/ubah jawaban periode BERJALAN (periode dari server, bukan klien): satu baris per (akun, periode), upsert + jejak (hanya periode, bukan nilai).
export async function keyakinanJawab(env, akun, d, periode = periodeKeyakinan()) {
  gKeyakinan(akun, "tambah");
  periksaJawabanKeyakinan(d);
  return tanpaTabel(async () => {
    try {
      const nilai = BUTIR_KEYAKINAN.map((k) => d[k]);
      await env.DB.batch([
        env.DB.prepare(`INSERT INTO keyakinan_jawab (akun_id, periode, ${KOL_KEYAKINAN.join(", ")}) VALUES (?, ?, ${KOL_KEYAKINAN.map(() => "?").join(", ")})
          ON CONFLICT (akun_id, periode) DO UPDATE SET ${KOL_KEYAKINAN.map((c) => `${c} = excluded.${c}`).join(", ")}, diubah = unixepoch()`).bind(akun.id, periode, ...nilai),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, 'kirim', 'keyakinan_jawab', ?, ?)")
          .bind(akun.id, akun.peran, periode, JSON.stringify({ ringkas: "jawab keyakinan " + periode })),
      ]);
      return { periode };
    } catch (e) { throw terjemah(e); }
  });
}

// Agregat per periode (8 terakhir). Periode dengan n < N_MIN_KEYAKINAN hanya mengembalikan n (tanpa nilai); penyaringan di SINI, bukan di klien.
export async function keyakinanAgregat(env, akun) {
  gKeyakinan(akun, "baca");
  return tanpaTabel(async () => {
    const rs = (await env.DB.prepare(`SELECT periode, COUNT(*) AS n, ${KOL_KEYAKINAN.map((c) => `AVG(${c}) AS ${c}`).join(", ")} FROM keyakinan_jawab GROUP BY periode ORDER BY periode DESC LIMIT 8`).all()).results;
    return indeksKeyakinan(rs.map((r) => ({ periode: r.periode, n: r.n, rata: Object.fromEntries(BUTIR_KEYAKINAN.map((k) => [k, r["k_" + k]])) })));
  });
}

/* ========================= Roadmap: suka + komentar per program (migrasi 0035) ========================= */
// Sel matriks yang ada: tulis = `konsultasi`, moderasi = `konsultasi_putus`. Hasil null = migrasi belum diterapkan.
const sahProgram = (v) => { const s = String(v ?? ""); if (!/^(UMUM|[PBA]\d{1,2})$/.test(s)) throw salah("program tidak sah"); return s; };

export async function roadmapRingkas(env, akun) {
  gKons(akun);
  return tanpaTabel(async () => {
    const [s, k, m] = await env.DB.batch([
      env.DB.prepare("SELECT program, count(*) AS n FROM roadmap_suka GROUP BY program"),
      env.DB.prepare("SELECT program, count(*) AS n FROM roadmap_komentar WHERE status = 'tayang' GROUP BY program"),
      env.DB.prepare("SELECT program FROM roadmap_suka WHERE akun_id = ?").bind(akun.id),
    ]);
    const peta = (r) => Object.fromEntries(r.results.map((x) => [x.program, x.n]));
    return { suka: peta(s), komentar: peta(k), saya: m.results.map((x) => x.program) };
  });
}

export async function roadmapKomentarDaftar(env, akun, program) {
  gKons(akun);
  const p = sahProgram(program), staf = kBoleh(akun, "ubah", "konsultasi_putus");
  return tanpaTabel(async () => {
    const r = await env.DB.prepare("SELECT c.id, c.akun_id, a.nama, c.isi, c.dibuat_pada FROM roadmap_komentar c LEFT JOIN akun a ON a.id = c.akun_id WHERE c.program = ? AND c.status = 'tayang' ORDER BY c.id DESC LIMIT 200").bind(p).all();
    return { staf, baris: r.results.map((x) => ({ id: x.id, nama: x.nama || "Anggota", isi: x.isi, dibuat_pada: x.dibuat_pada, milik: x.akun_id === akun.id })) };
  });
}

export async function roadmapSuka(env, akun, program) {
  gKons(akun);
  const p = sahProgram(program);
  return tanpaTabel(async () => {
    await lajuKons(env, akun, BATAS_DUKUNG_JAM);
    const ada = await env.DB.prepare("SELECT 1 AS x FROM roadmap_suka WHERE program = ? AND akun_id = ?").bind(p, akun.id).first();
    await env.DB.batch([
      ada ? env.DB.prepare("DELETE FROM roadmap_suka WHERE program = ? AND akun_id = ?").bind(p, akun.id)
          : env.DB.prepare("INSERT INTO roadmap_suka (program, akun_id) VALUES (?, ?) ON CONFLICT DO NOTHING").bind(p, akun.id),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, ?, 'roadmap_suka', ?, ?)").bind(akun.id, akun.peran, ada ? "hapus" : "tambah", p, JSON.stringify({ ringkas: ada ? "cabut suka" : "suka" })),
    ]);
    const n = (await env.DB.prepare("SELECT count(*) AS n FROM roadmap_suka WHERE program = ?").bind(p).first()).n;
    return { suka: !ada, jumlah: n };
  });
}

export async function roadmapKomentarBaru(env, akun, program, isi) {
  gKons(akun);
  const p = sahProgram(program), t = ts(isi, 1000);
  return tanpaTabel(async () => {
    await lajuKons(env, akun);
    const [r] = await env.DB.batch([
      env.DB.prepare("INSERT INTO roadmap_komentar (program, akun_id, isi, status) VALUES (?, ?, ?, 'tayang')").bind(p, akun.id, t),
      jejKons(env, akun, "tambah", "roadmap_komentar", null, "komentar roadmap " + p),
    ]);
    return { id: r.meta.last_row_id };
  });
}

// Pemilik atau staf; hapus lunak (status -> disembunyikan).
export async function roadmapKomentarSembunyi(env, akun, id) {
  gKons(akun);
  const n = sahId(id), staf = kBoleh(akun, "ubah", "konsultasi_putus");
  return tanpaTabel(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare("UPDATE roadmap_komentar SET status = 'disembunyikan' WHERE id = ? AND status = 'tayang' AND (akun_id = ? OR ? = 1)").bind(n, akun.id, staf ? 1 : 0),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'ubah', 'roadmap_komentar', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, String(n), JSON.stringify({ ringkas: "sembunyikan komentar roadmap" })),
    ]);
    return { ubah: r.meta.changes > 0 };
  });
}

/* ===================== Akademi di akun dan kiriman yang ditinjau (0039_kiriman.sql, F65-205..208) ===================== */
const gDaftar = (akun, jenis, aksi = "tambah") => { const r = boleh(akun?.peran, aksi, jenis, undefined, akun); if (!r.ok) throw tolak(r.alasan); };
const RE_MODUL = /^[A-Za-z0-9:_-]{1,80}$/, RE_REKAMAN = /^[A-Za-z0-9_-]{1,40}$/, RE_REF_KIRIM = /^[A-Za-z0-9_-]{2,60}$/;

// ---- nilai kuis (F65-205). persen dan lulus dihitung RUTE dari jawaban terhadap bank soal; di sini hanya disimpan yang terbaik.
export async function akademiNilaiSaya(env, akun) {
  gDaftar(akun, "akademi_nilai", "baca");
  return tanpaTabel(async () => (await env.DB.prepare("SELECT modul, persen, lulus, diubah FROM akademi_nilai WHERE akun_id = ? ORDER BY modul").bind(akun.id).all()).results);
}
export async function akademiNilaiCatat(env, akun, modul, persen, lulus) {
  gDaftar(akun, "akademi_nilai");
  if (!RE_MODUL.test(String(modul)) || !Number.isInteger(persen) || persen < 0 || persen > 100) throw salah("nilai tidak sah");
  return tanpaTabel(async () => {
    try {
      await env.DB.batch([
        env.DB.prepare(`INSERT INTO akademi_nilai (akun_id, modul, persen, lulus) VALUES (?, ?, ?, ?)
          ON CONFLICT (akun_id, modul) DO UPDATE SET persen = excluded.persen, lulus = excluded.lulus, diubah = unixepoch() WHERE excluded.persen > akademi_nilai.persen`).bind(akun.id, modul, persen, lulus ? 1 : 0),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, 'kirim', 'akademi_nilai', ?, ?)").bind(akun.id, akun.peran, modul, JSON.stringify({ ringkas: "kuis " + modul })),
      ]);
      return { ok: true };
    } catch (e) { throw terjemah(e); }
  });
}
// Untuk verifikasi sertifikat publik (tanpa sesi; rute sudah memeriksa token): nama akun aktif dan nilai modul yang diminta. null = tabel belum ada; undefined = akun tak ada.
export async function akademiUntukSertifikat(env, akunId, modulWajib) {
  if (!RE_ID.test(String(akunId)) || !modulWajib.length || !modulWajib.every((m) => RE_MODUL.test(m))) return undefined;
  return tanpaTabel(async () => {
    const a = await env.DB.prepare("SELECT id, nama, dibuat FROM akun WHERE id = ? AND status = 'aktif'").bind(Number(akunId)).first();
    if (!a) return undefined;
    const r = (await env.DB.prepare(`SELECT modul, diubah FROM akademi_nilai WHERE akun_id = ? AND lulus = 1 AND modul IN (${modulWajib.map(() => "?").join(",")})`).bind(a.id, ...modulWajib).all()).results;
    return { id: a.id, nama: a.nama, dibuat: a.dibuat, lulus: r.length, selesai: r.length ? Math.max(...r.map((x) => x.diubah)) : null };
  });
}

// ---- bank soal per rekaman. soal: [{ q, o: [2..5 teks], a: indeks }], 1..10 butir; null atau [] = hapus kuis rekaman itu.
export function periksaSoalKuis(soal) {
  if (!Array.isArray(soal) || soal.length > 10) throw salah("soal tidak sah");
  return soal.map((x) => {
    if (!x || typeof x !== "object" || Object.keys(x).some((k) => !["q", "o", "a"].includes(k))) throw salah("soal tidak sah");
    const tk = (v, maks) => { if (typeof v !== "string") throw salah("soal tidak sah"); const z = v.replace(/\s+/g, " ").trim(); if (z.length < 1 || z.length > maks || /[\u0000-\u001f\u007f]/.test(z)) throw salah("soal tidak sah"); return z; };
    if (!Array.isArray(x.o) || x.o.length < 2 || x.o.length > 5 || !Number.isInteger(x.a) || x.a < 0 || x.a >= x.o.length) throw salah("soal tidak sah");
    return { q: tk(x.q, 300), o: x.o.map((o) => tk(o, 200)), a: x.a };
  });
}
// kunci = true menyertakan jawaban benar (hanya untuk admin dan untuk penilaian di rute); tanpa itu hanya q dan o.
export async function kuisRekamanBaca(env, akun, rekamanId, { kunci = false } = {}) {
  if (kunci) gerbangAdm(akun); else gDaftar(akun, "akademi_nilai", "baca");
  if (!RE_REKAMAN.test(String(rekamanId))) throw salah("rekaman tidak sah");
  return tanpaTabel(async () => {
    const r = await env.DB.prepare("SELECT soal, diubah FROM kuis_rekaman WHERE rekaman_id = ?").bind(rekamanId).first();
    if (!r) return { soal: [] };
    const soal = JSON.parse(r.soal);
    return { soal: kunci ? soal : soal.map(({ q, o }) => ({ q, o })), diubah: r.diubah };
  });
}
// Penilaian: satu-satunya jalan non-admin menyentuh kunci jawaban; mengembalikan { benar, total, hasil, kunci } atau { total: 0 } (rute hanya meneruskan kunci bila lulus) bila rekaman tanpa kuis.
export async function kuisRekamanNilai(env, akun, rekamanId, jawaban) {
  gDaftar(akun, "akademi_nilai");
  if (!RE_REKAMAN.test(String(rekamanId)) || !Array.isArray(jawaban) || jawaban.length > 10 || jawaban.some((j) => !Number.isInteger(j) || j < 0 || j > 4)) throw salah("jawaban tidak sah");
  return tanpaTabel(async () => {
    const r = await env.DB.prepare("SELECT soal FROM kuis_rekaman WHERE rekaman_id = ?").bind(rekamanId).first();
    if (!r) return { total: 0 };
    const soal = JSON.parse(r.soal);
    if (jawaban.length !== soal.length) throw salah("jumlah jawaban tidak sama dengan jumlah soal");
    const hasil = soal.map((x, i) => x.a === jawaban[i]);
    return { benar: hasil.filter(Boolean).length, total: soal.length, hasil, kunci: soal.map((x) => x.a) };
  });
}
export async function kuisRekamanSimpan(env, akun, rekamanId, soal) {
  gerbangAdm(akun);
  if (!RE_REKAMAN.test(String(rekamanId))) throw salah("rekaman tidak sah");
  const bersih = periksaSoalKuis(soal ?? []);
  return tanpaTabel(async () => {
    const jej = env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, 'ubah', 'kuis_rekaman', ?, ?)").bind(akun.id, akun.peran, rekamanId, JSON.stringify({ ringkas: `kuis rekaman ${rekamanId}: ${bersih.length} soal` }));
    try {
      await env.DB.batch([bersih.length
        ? env.DB.prepare("INSERT INTO kuis_rekaman (rekaman_id, soal, oleh) VALUES (?, ?, ?) ON CONFLICT (rekaman_id) DO UPDATE SET soal = excluded.soal, oleh = excluded.oleh, diubah = unixepoch()").bind(rekamanId, JSON.stringify(bersih), akun.id)
        : env.DB.prepare("DELETE FROM kuis_rekaman WHERE rekaman_id = ?").bind(rekamanId), jej]);
      return { soal: bersih.length };
    } catch (e) { throw terjemah(e); }
  });
}

// ---- tiga kiriman yang ditinjau admin: satu alur (menunggu -> disetujui | ditolak; pengirim boleh menarik). Nama tabel dan kolom HANYA dari peta tetap ini.
const KIRIMAN = {
  foto:  { tabel: "proyek_foto", kolom: ["organisasi_id", "proyek_id", "kunci", "tipe", "ukuran", "keterangan"], lihat: "id, organisasi_id, proyek_id, keterangan, status, alasan, dibuat, diputus_pada", klaim: true, batas: true },
  hijau: { tabel: "permintaan_hijau", kolom: ["perusahaan", "prov", "mwh_tahun", "tahun_mulai", "catatan"], lihat: "id, perusahaan, prov, mwh_tahun, tahun_mulai, catatan, status, alasan, dibuat, diputus_pada", klaim: false },
  dana:  { tabel: "proyek_dana", kolom: ["organisasi_id", "proyek_id", "jumlah", "mata_uang", "jenis", "uraian"], lihat: "id, organisasi_id, proyek_id, jumlah, mata_uang, jenis, uraian, status, alasan, dibuat, diputus_pada", klaim: true },
  // F65-211 (0040): pendaftaran mentor dan permintaan mentor memakai alur yang sama. Trigger mentor_minta_sah menolak mentor yang belum disetujui dan diri sendiri.
  mentor: { tabel: "mentor", kolom: ["bidang", "uraian"], lihat: "id, bidang, uraian, status, alasan, dibuat, diputus_pada", klaim: false },
  minta:  { tabel: "mentor_minta", kolom: ["mentor_id", "pesan"], lihat: "id, mentor_id, pesan, status, alasan, dibuat, diputus_pada", klaim: false },
  // F65-213, 214 (0041): lencana verifikasi organisasi (hanya akun berklaim) dan laporan warga atas proyek.
  lencana: { tabel: "lencana", kolom: ["organisasi_id", "jenis", "bukti_url", "uraian"], lihat: "id, organisasi_id, jenis, bukti_url, uraian, status, alasan, dibuat, diputus_pada", klaim: true },
  laporan: { tabel: "laporan_warga", kolom: ["proyek_id", "isi"], lihat: "id, proyek_id, isi, status, alasan, dibuat, diputus_pada", klaim: false, batas: true },
  // F65-303, 302, 306 (0042): papan minat REC dan karbon, minat stan pameran, klaim untuk cek fakta. Ketiganya dibatasi MAKS_MENUNGGU per akun.
  // unit: organisasi_id opsional (hanya bila pengirim memilih menampilkan nama organisasinya) dan, bila diisi, wajib klaim yang disetujui.
  unit:  { tabel: "minat_unit", kolom: ["jenis", "arah", "volume", "rujukan", "prov", "uraian", "organisasi_id"], lihat: "id, jenis, arah, volume, rujukan, prov, uraian, organisasi_id, status, alasan, dibuat, diputus_pada", klaim: "opsional", batas: true },
  stan:  { tabel: "event_stan", kolom: ["event_id", "organisasi", "kebutuhan"], lihat: "id, event_id, organisasi, kebutuhan, status, alasan, dibuat, diputus_pada", klaim: false, batas: true },
  // fakta: 'disetujui' = sudah diputus redaksi (faktaPutus), bukan sekadar disetujui; pengirim hanya boleh menarik selama masih menunggu.
  fakta: { tabel: "cek_fakta", kolom: ["kutipan", "penutur", "sumber_url", "tanggal"], lihat: "id, kutipan, penutur, sumber_url, tanggal, status, alasan, putusan, penjelasan, sumber, dibuat, diputus_pada", klaim: false, batas: true, tarik: "('menunggu')" },
};
export const JENIS_KIRIMAN = Object.keys(KIRIMAN);
export const STATUS_KIRIMAN = ["menunggu", "disetujui", "ditolak", "ditarik"];
export const MAKS_FOTO_MENUNGGU = 5; // foto tonggak berstatus menunggu per akun (tinjauan keamanan): membatasi isi R2 yang belum ditinjau
export const N_MIN_HIJAU = 3; // privasi: agregat sebuah provinsi tidak keluar bila pengirim yang disetujui kurang dari ini
const kir = (jenis) => { const k = KIRIMAN[jenis]; if (!k) throw salah("jenis kiriman tidak sah"); return k; };

// Organisasi yang klaimnya atas nama akun ini disetujui admin (portal, 0019). [] = belum punya; null = tabel belum ada.
export async function orgKlaimSetuju(env, akun) {
  if (!akun) throw tolak("belum masuk");
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT organisasi_id FROM (${ORG_HAK_SQL}) ORDER BY organisasi_id`).bind(akun.id, akun.id).all()).results.map((r) => r.organisasi_id)); // klaim setuju UNION org_anggota aktif pemilik/pengelola (0045, G-8)
}

// d = nilai kolom yang SUDAH divalidasi rute. Untuk foto dan dana, organisasi_id wajib salah satu klaim akun yang disetujui (diperiksa di sini, bukan dipercaya dari rute).
// Hasil: { id } | { tanpaKlaim: true } | { aktif: true } (sudah ada kiriman aktif) | { penuh: true } (foto menunggu sudah MAKS_FOTO_MENUNGGU); null = tabel belum ada.
export async function kirimanBuat(env, akun, jenis, d) {
  const k = kir(jenis); gDaftar(akun, k.tabel);
  if (k.kolom.some((c) => d[c] === undefined)) throw salah("kiriman tidak lengkap");
  return tanpaTabel(async () => {
    if (k.klaim && (k.klaim !== "opsional" || d.organisasi_id != null) && !(await orgBerhak(env, akun.id, d.organisasi_id))) return { tanpaKlaim: true };
    try {
      // foto: sisip hanya bila yang menunggu milik akun ini masih di bawah batas (satu pernyataan, jadi dua kiriman bersamaan tidak bisa melewatinya)
      // laporan warga ikut dibatasi (tinjauan keamanan 15 Nov 2026): satu akun tidak bisa membanjiri antrean admin dengan laporan ke banyak proyek
      const batas = k.batas ? ` WHERE (SELECT COUNT(*) FROM ${k.tabel} WHERE akun_id = ? AND status = 'menunggu') < ${MAKS_FOTO_MENUNGGU}` : "";
      const ins = env.DB.prepare(`INSERT INTO ${k.tabel} (akun_id, ${k.kolom.join(", ")}) SELECT ?, ${k.kolom.map(() => "?").join(", ")}${batas}`).bind(akun.id, ...k.kolom.map((c) => d[c] ?? null), ...(batas ? [akun.id] : []));
      const [r] = await env.DB.batch([ins,
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'kirim', ?, CAST(last_insert_rowid() AS TEXT), ? WHERE changes() > 0").bind(akun.id, akun.peran, k.tabel, JSON.stringify({ ringkas: "kiriman " + jenis })),
      ]);
      if (!r.meta.changes) return { penuh: true };
      return { id: r.meta.last_row_id };
    } catch (e) {
      if (/UNIQUE/i.test(String(e?.message) + String(e?.cause?.message))) return { aktif: true };
      throw terjemah(e);
    }
  });
}
export async function kirimanSaya(env, akun) {
  if (!akun) throw tolak("belum masuk");
  return tanpaTabel(async () => {
    const h = await env.DB.batch(JENIS_KIRIMAN.map((j) => env.DB.prepare(`SELECT ${KIRIMAN[j].lihat} FROM ${KIRIMAN[j].tabel} WHERE akun_id = ? ORDER BY id DESC LIMIT 50`).bind(akun.id)));
    return Object.fromEntries(JENIS_KIRIMAN.map((j, i) => [j, h[i].results]));
  });
}
// Pengirim menarik miliknya (menunggu atau disetujui). Hasil { ubah, kunci? }: kunci R2 foto dikembalikan supaya rute menghapus berkasnya.
export async function kirimanTarik(env, akun, jenis, id) {
  const k = kir(jenis); gDaftar(akun, k.tabel, "ubah");
  if (!RE_ID.test(String(id))) throw salah("id tidak sah");
  return tanpaTabel(async () => {
    const lama = jenis === "foto" ? await env.DB.prepare("SELECT kunci FROM proyek_foto WHERE id = ? AND akun_id = ? AND status IN ('menunggu','disetujui')").bind(Number(id), akun.id).first() : null;
    const [u] = await env.DB.batch([
      env.DB.prepare(`UPDATE ${k.tabel} SET status = 'ditarik' WHERE id = ? AND akun_id = ? AND status IN ${k.tarik || "('menunggu','disetujui')"}`).bind(Number(id), akun.id),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'ubah', ?, ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, k.tabel, String(id), JSON.stringify({ ringkas: "tarik kiriman " + jenis })),
    ]);
    return { ubah: u.meta.changes, kunci: u.meta.changes ? lama?.kunci ?? null : null };
  });
}
export async function kirimanAntrean(env, akun, jenis, status, hal = 1) {
  gerbangAdm(akun);
  const k = kir(jenis);
  if (!STATUS_KIRIMAN.includes(status)) throw salah("antrean tidak sah");
  const h = Math.min(Math.max(Number(hal) || 1, 1), 10000);
  return tanpaTabel(async () => {
    const [b, c] = await env.DB.batch([
      env.DB.prepare(`SELECT t.${k.lihat.split(", ").join(", t.")}, a.nama AS pengirim FROM ${k.tabel} t LEFT JOIN akun a ON a.id = t.akun_id WHERE t.status = ? ORDER BY t.id DESC LIMIT ? OFFSET ?`).bind(status, HALAMAN_ADM, (h - 1) * HALAMAN_ADM),
      env.DB.prepare(`SELECT COUNT(*) AS n FROM ${k.tabel} WHERE status = ?`).bind(status),
    ]);
    return { baris: b.results, total: c.results[0].n, per: HALAMAN_ADM };
  });
}
// aksi: setuju | tolak (alasan wajib). Hanya dari 'menunggu'; jejak hanya bila baris berubah.
export async function kirimanPutus(env, akun, jenis, id, aksi, alasan = null) {
  gerbangAdm(akun);
  const k = kir(jenis);
  if (!["setuju", "tolak"].includes(aksi) || !RE_ID.test(String(id))) throw salah("putusan tidak sah");
  if (jenis === "fakta" && aksi === "setuju") throw salah("cek fakta diputus lewat faktaPutus"); // putusan wajib membawa penjelasan dan sumber
  if (aksi === "tolak" && (typeof alasan !== "string" || alasan.trim().length < 3 || alasan.length > 500)) throw salah("alasan wajib");
  return tanpaTabel(async () => {
    try {
      const [u] = await env.DB.batch([
        env.DB.prepare(`UPDATE ${k.tabel} SET status = ?, alasan = ?, diputus_pada = ?, diputus_oleh = ? WHERE id = ? AND status = 'menunggu'`).bind(aksi === "setuju" ? "disetujui" : "ditolak", aksi === "tolak" ? alasan.trim() : null, kini(), akun.id, Number(id)),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'tinjau', ?, ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, k.tabel, String(id), JSON.stringify({ ringkas: `kiriman ${jenis} ${aksi}` })),
      ]);
      // foto yang ditolak: kunci R2 dikembalikan supaya rute menghapus berkasnya (baris tetap ada sebagai catatan putusan)
      const kunci = u.meta.changes && jenis === "foto" && aksi === "tolak" ? (await env.DB.prepare("SELECT kunci FROM proyek_foto WHERE id = ?").bind(Number(id)).first())?.kunci ?? null : null;
      return { ubah: u.meta.changes, kunci };
    } catch (e) { throw terjemah(e); }
  });
}

// Acara sudah ditutup admin? (tinjauan keamanan: minat stan ditolak untuk acara yang sudah ditutup). null = tabel belum ada.
export async function eventSudahTutup(env, akun, eventId) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => !!(await env.DB.prepare("SELECT 1 AS x FROM event_tutup WHERE event_id = ?").bind(String(eventId)).first()));
}
// ---- F65-303: papan minat REC dan karbon. Hanya yang disetujui; tanpa akun pengirim; organisasi_id hanya ada bila pengirim memilih menampilkannya.
export async function unitDaftar(env, akun) {
  gDaftar(akun, "minat_unit", "baca");
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT m.id, m.jenis, m.arah, m.volume, m.rujukan, m.prov, m.uraian, m.dibuat,
    CASE WHEN EXISTS (SELECT 1 FROM org_klaim c WHERE c.akun_id = m.akun_id AND c.organisasi_id = m.organisasi_id AND c.status = 'setuju') THEN m.organisasi_id END AS organisasi_id
    FROM minat_unit m WHERE m.status = 'disetujui' ORDER BY m.id DESC LIMIT 200`).all()).results);
}
// ---- F65-306: cek fakta. Daftar hanya klaim yang SUDAH DIPUTUS redaksi; tanpa akun pengaju. Berpaginasi.
export const PUTUSAN_FAKTA = ["benar", "sebagian", "keliru", "tidak_pasti"];
export const HALAMAN_FAKTA = 10;
export async function faktaDaftar(env, akun, hal = 1) {
  gDaftar(akun, "cek_fakta", "baca");
  const h = Math.min(Math.max(Number(hal) || 1, 1), 10000);
  return tanpaTabel(async () => {
    const [b, c] = await env.DB.batch([
      env.DB.prepare("SELECT id, kutipan, penutur, sumber_url, tanggal, putusan, penjelasan, sumber, diputus_pada FROM cek_fakta WHERE status = 'disetujui' ORDER BY diputus_pada DESC, id DESC LIMIT ? OFFSET ?").bind(HALAMAN_FAKTA, (h - 1) * HALAMAN_FAKTA),
      env.DB.prepare("SELECT COUNT(*) AS n FROM cek_fakta WHERE status = 'disetujui'"),
    ]);
    return { baris: b.results.map((r) => ({ ...r, sumber: JSON.parse(r.sumber) })), total: c.results[0].n, per: HALAMAN_FAKTA };
  });
}
// Putusan redaksi (admin, super). d = { putusan, penjelasan, sumber[] } yang SUDAH divalidasi rute; diperiksa lagi di sini. Hanya dari 'menunggu'.
export async function faktaPutus(env, akun, id, d) {
  gerbangAdm(akun);
  if (!RE_ID.test(String(id)) || !PUTUSAN_FAKTA.includes(d?.putusan) || typeof d.penjelasan !== "string" || d.penjelasan.length < 20 || d.penjelasan.length > 1500
    || !Array.isArray(d.sumber) || d.sumber.length < 1 || d.sumber.length > 5 || d.sumber.some((u) => typeof u !== "string" || !/^https:\/\//.test(u) || u.length > 600)) throw salah("putusan cek fakta tidak sah");
  return tanpaTabel(async () => {
    try {
      const [u] = await env.DB.batch([
        env.DB.prepare("UPDATE cek_fakta SET status = 'disetujui', putusan = ?, penjelasan = ?, sumber = ?, diputus_pada = ?, diputus_oleh = ? WHERE id = ? AND status = 'menunggu'").bind(d.putusan, d.penjelasan, JSON.stringify(d.sumber), kini(), akun.id, Number(id)),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'tinjau', 'cek_fakta', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, String(id), JSON.stringify({ ringkas: "putusan cek fakta " + d.putusan })),
      ]);
      return { ubah: u.meta.changes };
    } catch (e) { throw terjemah(e); }
  });
}

// ---- yang tampil ke pengguna lain: hanya 'disetujui'.
export async function proyekFotoDaftar(env, akun, proyekId) {
  gDaftar(akun, "proyek_foto", "baca");
  if (!RE_REF_KIRIM.test(String(proyekId))) throw salah("proyek tidak sah");
  return tanpaTabel(async () => (await env.DB.prepare("SELECT id, organisasi_id, keterangan, dibuat FROM proyek_foto WHERE proyek_id = ? AND status = 'disetujui' ORDER BY id DESC LIMIT 40").bind(proyekId).all()).results);
}
// Berkas foto: disetujui = semua akun masuk; menunggu = hanya pengirim dan admin; ditarik dan ditolak = tidak ada (berkasnya dihapus). undefined = tak terlihat (rute membalas 404 seragam).
export async function proyekFotoBerkas(env, akun, id) {
  gDaftar(akun, "proyek_foto", "baca");
  if (!RE_ID.test(String(id))) return undefined;
  return tanpaTabel(async () => {
    const r = await env.DB.prepare("SELECT akun_id, kunci, tipe, status FROM proyek_foto WHERE id = ?").bind(Number(id)).first();
    if (!r || r.status === "ditarik" || r.status === "ditolak") return undefined; // berkas yang ditarik atau ditolak sudah dihapus dari R2
    if (r.status !== "disetujui" && r.akun_id !== akun.id && !ADM_HAK.includes(akun.peran)) return undefined;
    return { kunci: r.kunci, tipe: r.tipe };
  });
}
export async function proyekDanaDaftar(env, akun) {
  gDaftar(akun, "proyek_dana", "baca");
  return tanpaTabel(async () => (await env.DB.prepare("SELECT id, organisasi_id, proyek_id, jumlah, mata_uang, jenis, uraian, dibuat FROM proyek_dana WHERE status = 'disetujui' ORDER BY id DESC LIMIT 200").all()).results);
}
/** Murni (diekspor untuk uji): jumlah MWh -> rentang kasar { mwh_min, mwh_maks } per orde besaran; mwh_maks null = tanpa batas atas. */
export function rentangMwh(n) {
  const tepi = [0, 1000, 10000, 100000, 1000000, 10000000];
  const i = tepi.findLastIndex((x) => n >= x);
  return { mwh_min: tepi[i], mwh_maks: tepi[i + 1] ?? null };
}
// Agregat minat listrik hijau per provinsi. Provinsi dengan pengirim disetujui < N_MIN_HIJAU tidak keluar sama sekali (bukan dinolkan); nama perusahaan tidak pernah keluar.
export async function hijauAgregat(env, akun) {
  gDaftar(akun, "permintaan_hijau", "baca");
  return tanpaTabel(async () => {
    const r = (await env.DB.prepare("SELECT prov, COUNT(*) AS n, SUM(mwh_tahun) AS mwh FROM permintaan_hijau WHERE status = 'disetujui' GROUP BY prov HAVING COUNT(*) >= ? ORDER BY mwh DESC").bind(N_MIN_HIJAU).all()).results;
    // Jumlah tepat tidak pernah keluar: selisih antar-laporan saat pengirim bertambah akan membuka angka satu perusahaan. Yang keluar hanya rentang per orde besaran.
    return { baris: r.map((x) => ({ prov: x.prov, n: x.n, ...rentangMwh(x.mwh) })), ambang: N_MIN_HIJAU };
  });
}

/* ===================== Jejaring (0040_jejaring.sql, F65-210..212): minat lowongan, mentor, forum per bidang ===================== */
export const BIDANG_METI = ["organisasi", "advokasi", "sdm", "pendanaan", "umkm", "esg", "komunikasi", "internasional", "data"];
const HALAMAN_FORUM = 20;

// ---- minat lowongan (F65-212, C-03): tanpa CV. Trigger kerja_minat_sah menolak lowongan tutup dan lowongan milik sendiri.
// Hasil: { id } | { ganda: true } | { tutup: true }; null = tabel belum ada.
export async function kerjaMinatKirim(env, akun, lowonganId, pesan = null) {
  gDaftar(akun, "kerja_minat");
  if (!RE_ID.test(String(lowonganId))) throw salah("lowongan tidak sah");
  return tanpaTabel(async () => {
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("INSERT INTO kerja_minat (lowongan_id, akun_id, pesan) VALUES (?, ?, ?)").bind(Number(lowonganId), akun.id, pesan ?? null),
        jejakOrg(env, akun, "kerja_minat", "minat lowongan " + lowonganId),
      ]);
      return { id: r.meta.last_row_id };
    } catch (e) {
      const m = String(e?.message) + String(e?.cause?.message);
      if (/UNIQUE/i.test(m)) return { ganda: true };
      if (/tidak boleh|FOREIGN/i.test(m)) return { tutup: true };
      throw terjemah(e);
    }
  });
}
// Menarik minat = baris dihapus. Hanya milik sendiri (akun dari sesi).
export async function kerjaMinatTarik(env, akun, lowonganId) {
  gDaftar(akun, "kerja_minat", "ubah");
  if (!RE_ID.test(String(lowonganId))) throw salah("lowongan tidak sah");
  return tanpaTabel(async () => {
    const [u] = await env.DB.batch([
      env.DB.prepare("DELETE FROM kerja_minat WHERE lowongan_id = ? AND akun_id = ?").bind(Number(lowonganId), akun.id),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'hapus', 'kerja_minat', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, String(lowonganId), JSON.stringify({ ringkas: "tarik minat lowongan" })),
    ]);
    return { ubah: u.meta.changes };
  });
}
// Lowongan yang saya minati (id saja) dan jumlah peminat pada lowongan yang saya pasang. Minat pada lowongan tutup tidak keluar.
export async function kerjaMinatSaya(env, akun) {
  gDaftar(akun, "kerja_minat", "baca");
  return tanpaTabel(async () => {
    const buka = "l.status = 'terbit' AND (l.batas IS NULL OR l.batas >= date('now'))";
    const [m, p] = await env.DB.batch([
      env.DB.prepare(`SELECT m.lowongan_id FROM kerja_minat m JOIN lowongan l ON l.id = m.lowongan_id WHERE m.akun_id = ? AND ${buka}`).bind(akun.id),
      env.DB.prepare(`SELECT m.lowongan_id, COUNT(*) AS n FROM kerja_minat m JOIN lowongan l ON l.id = m.lowongan_id WHERE l.akun_id = ? AND ${buka} GROUP BY m.lowongan_id`).bind(akun.id),
    ]);
    return { minat: m.results.map((r) => r.lowongan_id), peminat: Object.fromEntries(p.results.map((r) => [r.lowongan_id, r.n])) };
  });
}
// Peminat satu lowongan: hanya pemasang lowongan itu, admin, dan super. Hanya nama dan pesan. undefined = bukan miliknya atau lowongan tutup (rute membalas 404 seragam).
export async function kerjaPeminat(env, akun, lowonganId) {
  gDaftar(akun, "kerja_minat", "baca");
  if (!RE_ID.test(String(lowonganId))) return undefined;
  return tanpaTabel(async () => {
    const l = await env.DB.prepare("SELECT akun_id FROM lowongan WHERE id = ? AND status = 'terbit' AND (batas IS NULL OR batas >= date('now'))").bind(Number(lowonganId)).first();
    if (!l || (l.akun_id !== akun.id && !ADM_HAK.includes(akun.peran))) return undefined;
    return (await env.DB.prepare("SELECT a.nama, m.pesan, m.dibuat FROM kerja_minat m JOIN akun a ON a.id = m.akun_id WHERE m.lowongan_id = ? ORDER BY m.id DESC LIMIT 200").bind(Number(lowonganId)).all()).results;
  });
}

// ---- mentor (F65-211, C-04): daftar dan permintaan lewat kirimanBuat('mentor' | 'minta'). Di sini hanya yang tampil ke orang lain.
export async function mentorDaftar(env, akun) {
  gDaftar(akun, "mentor", "baca");
  return tanpaTabel(async () => (await env.DB.prepare("SELECT m.id, m.bidang, m.uraian, a.nama, (m.akun_id = ?) AS saya FROM mentor m JOIN akun a ON a.id = m.akun_id WHERE m.status = 'disetujui' AND a.status = 'aktif' ORDER BY m.bidang, a.nama LIMIT 300").bind(akun.id).all()).results);
}
// Permintaan yang ditujukan kepada saya sebagai mentor: hanya yang SUDAH disetujui admin; nama peminta dan pesan saja.
export async function mentorPermintaan(env, akun) {
  gDaftar(akun, "mentor_minta", "baca");
  return tanpaTabel(async () => (await env.DB.prepare("SELECT q.id, a.nama, q.pesan, q.diputus_pada FROM mentor_minta q JOIN mentor m ON m.id = q.mentor_id JOIN akun a ON a.id = q.akun_id WHERE m.akun_id = ? AND m.status = 'disetujui' AND q.status = 'disetujui' ORDER BY q.id DESC LIMIT 100").bind(akun.id).all()).results);
}

// ---- forum per bidang (F65-210, C-04). Teks polos; yang disembunyikan tidak keluar ke non-admin sama sekali.
const gForum = (akun, aksi = "tambah") => gDaftar(akun, "forum", aksi);
const bidangSah = (b) => { if (!BIDANG_METI.includes(b)) throw salah("bidang tidak sah"); return b; };
export async function forumDaftar(env, akun, bidang, hal = 1) {
  gForum(akun, "baca"); bidangSah(bidang);
  const h = Math.min(Math.max(Number(hal) || 1, 1), 10000), adm = ADM_HAK.includes(akun.peran) ? 1 : 0;
  return tanpaTabel(async () => {
    const [b, c] = await env.DB.batch([
      env.DB.prepare(`SELECT u.id, u.judul, u.dibuat, u.tersembunyi, a.nama, (SELECT COUNT(*) FROM forum_balasan r WHERE r.utas_id = u.id AND (r.tersembunyi = 0 OR ? = 1)) AS balasan
        FROM forum_utas u JOIN akun a ON a.id = u.akun_id WHERE u.bidang = ? AND (u.tersembunyi = 0 OR ? = 1) ORDER BY u.id DESC LIMIT ? OFFSET ?`).bind(adm, bidang, adm, HALAMAN_FORUM, (h - 1) * HALAMAN_FORUM),
      env.DB.prepare("SELECT COUNT(*) AS n FROM forum_utas WHERE bidang = ? AND (tersembunyi = 0 OR ? = 1)").bind(bidang, adm),
    ]);
    return { baris: b.results, total: c.results[0].n, per: HALAMAN_FORUM };
  });
}
// Satu utas dan balasannya. undefined = tidak ada atau disembunyikan bagi non-admin.
export async function forumUtas(env, akun, id) {
  gForum(akun, "baca");
  if (!RE_ID.test(String(id))) return undefined;
  const adm = ADM_HAK.includes(akun.peran) ? 1 : 0;
  return tanpaTabel(async () => {
    const [u, r] = await env.DB.batch([
      env.DB.prepare("SELECT u.id, u.bidang, u.judul, u.isi, u.dibuat, u.tersembunyi, u.alasan, a.nama FROM forum_utas u JOIN akun a ON a.id = u.akun_id WHERE u.id = ? AND (u.tersembunyi = 0 OR ? = 1)").bind(Number(id), adm),
      env.DB.prepare("SELECT r.id, r.isi, r.dibuat, r.tersembunyi, r.alasan, a.nama FROM forum_balasan r JOIN akun a ON a.id = r.akun_id WHERE r.utas_id = ? AND (r.tersembunyi = 0 OR ? = 1) ORDER BY r.id LIMIT 500").bind(Number(id), adm),
    ]);
    return u.results[0] ? { ...u.results[0], balasan: r.results } : undefined;
  });
}
export async function forumUtasBaru(env, akun, bidang, judul, isi) {
  gForum(akun); bidangSah(bidang);
  return tanpaTabel(async () => {
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("INSERT INTO forum_utas (bidang, akun_id, judul, isi) VALUES (?, ?, ?, ?)").bind(bidang, akun.id, judul, isi),
        jejakOrg(env, akun, "forum_utas", "utas forum " + bidang),
      ]);
      return { id: r.meta.last_row_id };
    } catch (e) { throw terjemah(e); }
  });
}
// Hasil { id } | { tutup: true } (utas tidak ada atau disembunyikan).
export async function forumBalas(env, akun, utasId, isi) {
  gForum(akun);
  if (!RE_ID.test(String(utasId))) throw salah("utas tidak sah");
  return tanpaTabel(async () => {
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("INSERT INTO forum_balasan (utas_id, akun_id, isi) VALUES (?, ?, ?)").bind(Number(utasId), akun.id, isi),
        jejakOrg(env, akun, "forum_balasan", "balasan forum " + utasId),
      ]);
      return { id: r.meta.last_row_id };
    } catch (e) {
      if (/tidak boleh|FOREIGN/i.test(String(e?.message) + String(e?.cause?.message))) return { tutup: true };
      throw terjemah(e);
    }
  });
}
// Satu laporan per akun per sasaran; laporan ulang diabaikan. Sasaran yang tidak ada atau sudah disembunyikan = { ada: false }.
export async function forumLapor(env, akun, jenis, id, alasan) {
  gForum(akun);
  if (!["utas", "balasan"].includes(jenis) || !RE_ID.test(String(id))) throw salah("laporan tidak sah");
  const tabel = jenis === "utas" ? "forum_utas" : "forum_balasan";
  return tanpaTabel(async () => {
    if (!(await env.DB.prepare(`SELECT 1 AS x FROM ${tabel} WHERE id = ? AND tersembunyi = 0`).bind(Number(id)).first())) return { ada: false };
    try {
      await env.DB.batch([
        env.DB.prepare("INSERT OR IGNORE INTO forum_lapor (jenis, sasaran_id, akun_id, alasan) VALUES (?, ?, ?, ?)").bind(jenis, Number(id), akun.id, alasan),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'kirim', 'forum_lapor', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, `${jenis}:${id}`, JSON.stringify({ ringkas: "lapor forum " + jenis })),
      ]);
      return { ada: true };
    } catch (e) { throw terjemah(e); }
  });
}
// Antrean laporan untuk admin: sasaran yang masih tampil, jumlah pelapor, alasan terbaru, cuplikan isi.
export async function forumLaporan(env, akun, hal = 1) {
  gerbangAdm(akun);
  const h = Math.min(Math.max(Number(hal) || 1, 1), 10000);
  // Urut jumlah laporan dulu lalu yang terbaru, berpaginasi: banjir laporan atas sasaran lain tidak bisa mendorong sasaran yang banyak dilaporkan keluar dari daftar.
  const masihTampil = "CASE l.jenis WHEN 'utas' THEN (SELECT tersembunyi FROM forum_utas WHERE id = l.sasaran_id) ELSE (SELECT tersembunyi FROM forum_balasan WHERE id = l.sasaran_id) END = 0";
  return tanpaTabel(async () => {
    const [b, c] = await env.DB.batch([
      env.DB.prepare(`SELECT l.jenis, l.sasaran_id AS id, COUNT(*) AS n, MAX(l.dibuat) AS terakhir,
      (SELECT x.alasan FROM forum_lapor x WHERE x.jenis = l.jenis AND x.sasaran_id = l.sasaran_id ORDER BY x.dibuat DESC, x.akun_id DESC LIMIT 1) AS alasan,
      CASE l.jenis WHEN 'utas' THEN (SELECT substr(judul || ': ' || isi, 1, 300) FROM forum_utas WHERE id = l.sasaran_id) ELSE (SELECT substr(isi, 1, 300) FROM forum_balasan WHERE id = l.sasaran_id) END AS cuplikan,
      CASE l.jenis WHEN 'utas' THEN l.sasaran_id ELSE (SELECT utas_id FROM forum_balasan WHERE id = l.sasaran_id) END AS utas_id
    FROM forum_lapor l WHERE ${masihTampil}
    GROUP BY l.jenis, l.sasaran_id ORDER BY n DESC, terakhir DESC LIMIT ? OFFSET ?`).bind(HALAMAN_FORUM, (h - 1) * HALAMAN_FORUM),
      env.DB.prepare(`SELECT COUNT(*) AS n FROM (SELECT 1 FROM forum_lapor l WHERE ${masihTampil} GROUP BY l.jenis, l.sasaran_id)`),
    ]);
    return { baris: b.results, total: c.results[0].n, per: HALAMAN_FORUM };
  });
}
// Admin menyembunyikan (alasan wajib) atau menampilkan lagi. Jejak hanya bila baris berubah.
export async function forumSembunyi(env, akun, jenis, id, sembunyi, alasan = null) {
  gerbangAdm(akun);
  if (!["utas", "balasan"].includes(jenis) || !RE_ID.test(String(id)) || typeof sembunyi !== "boolean") throw salah("sasaran tidak sah");
  if (sembunyi && (typeof alasan !== "string" || alasan.trim().length < 3 || alasan.length > 500)) throw salah("alasan wajib");
  const tabel = jenis === "utas" ? "forum_utas" : "forum_balasan";
  return tanpaTabel(async () => {
    const [u] = await env.DB.batch([
      env.DB.prepare(`UPDATE ${tabel} SET tersembunyi = ?, alasan = ? WHERE id = ? AND tersembunyi = ?`).bind(sembunyi ? 1 : 0, sembunyi ? alasan.trim() : null, Number(id), sembunyi ? 0 : 1),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'tinjau', ?, ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, tabel, String(id), JSON.stringify({ ringkas: (sembunyi ? "sembunyikan " : "tampilkan lagi ") + jenis + (sembunyi ? ": " + alasan.trim().slice(0, 200) : "") })),
    ]);
    return { ubah: u.meta.changes };
  });
}

/* ===================== Lencana, laporan warga, surel keluar (0041_lencana_laporan_surel.sql, F65-213..216) ===================== */
// Lencana yang disetujui untuk satu organisasi: jenis, uraian, tautan bukti, tanggal putusan, nama peninjau (admin). Tanpa data pengirim.
export async function lencanaOrganisasi(env, akun, organisasiId) {
  gDaftar(akun, "lencana", "baca");
  if (!RE_REF_KIRIM.test(String(organisasiId))) throw salah("organisasi tidak sah");
  return tanpaTabel(async () => (await env.DB.prepare("SELECT l.id, l.jenis, l.uraian, l.bukti_url, l.diputus_pada, a.nama AS peninjau FROM lencana l LEFT JOIN akun a ON a.id = l.diputus_oleh WHERE l.organisasi_id = ? AND l.status = 'disetujui' ORDER BY l.jenis").bind(organisasiId).all()).results);
}
// Laporan warga yang disetujui untuk satu proyek: isi dan tanggal saja. Nama pelapor tidak pernah keluar.
export async function laporanProyek(env, akun, proyekId) {
  gDaftar(akun, "laporan_warga", "baca");
  if (!RE_REF_KIRIM.test(String(proyekId))) throw salah("proyek tidak sah");
  return tanpaTabel(async () => (await env.DB.prepare("SELECT id, isi, dibuat, diputus_pada FROM laporan_warga WHERE proyek_id = ? AND status = 'disetujui' ORDER BY id DESC LIMIT 50").bind(proyekId).all()).results);
}

// ---- surel keluar. Platform ini TIDAK mengirim surel (K19). Yang ada hanya antrean (daftar yang akan dikirim) dan draf buletin.
export const PLAFON_PENGINGAT = 200; // paling banyak sekian akun diproses per jalan cron; sisanya giliran hari berikutnya (urut yang paling lama tidak diantrekan)
const gSurelKeluar = (akun) => { const r = boleh(akun?.peran, "baca", "surel_keluar", undefined, akun); if (!r.ok) throw tolak(r.alasan); };

// Jalur sistem (cron, tanpa akun): akun aktif yang memilih pengingat untuk minimal satu hal yang MASIH diikuti, dan surelnya tidak berhenti langganan.
async function pengingatCalon(env, batas = PLAFON_PENGINGAT) {
  const n = Math.min(Math.max(Number(batas) || 0, 1), PLAFON_PENGINGAT);
  return tanpaTabel(async () => {
    const a = (await env.DB.prepare(`SELECT a.id, a.peran, a.nama, a.bahasa, coalesce(p.terakhir, 0) AS terakhir FROM akun a LEFT JOIN surel_penanda p ON p.akun_id = a.id
      WHERE a.status = 'aktif'
        AND EXISTS (SELECT 1 FROM ikuti_surel s JOIN ikuti i ON i.akun_id = s.akun_id AND i.jenis = s.jenis AND i.ref = s.ref WHERE s.akun_id = a.id)
        AND NOT EXISTS (SELECT 1 FROM langganan l WHERE l.surel = lower(a.surel) AND l.status = 'berhenti')
      ORDER BY terakhir, a.id LIMIT ?`).bind(n).all()).results;
    if (!a.length) return [];
    const pilih = (await env.DB.prepare(`SELECT s.akun_id, s.jenis, s.ref FROM ikuti_surel s JOIN ikuti i ON i.akun_id = s.akun_id AND i.jenis = s.jenis AND i.ref = s.ref WHERE s.akun_id IN (${a.map(() => "?").join(",")})`).bind(...a.map((x) => x.id)).all()).results;
    return a.map((x) => ({ ...x, pilihan: pilih.filter((q) => q.akun_id === x.id).map((q) => q.jenis + "|" + q.ref) }));
  });
}
// Akun yang diperiksa tetapi tidak punya butir baru: penanda dimajukan (tidak pernah mundur) supaya gilirannya berputar. Tanpa ini, PLAFON akun terdepan
// yang sepi butir baru menahan akun berikutnya selamanya (tinjauan keamanan 15 Nov 2026). Disisakan sehari ke belakang agar butir bertanggal hari ini tidak terlewat.
async function pengingatLewati(env, akunId, sampai) {
  if (!RE_ID.test(String(akunId)) || !Number.isFinite(sampai)) return { ubah: 0 };
  return tanpaTabel(async () => ({ ubah: (await env.DB.prepare("INSERT INTO surel_penanda (akun_id, terakhir) VALUES (?, ?) ON CONFLICT (akun_id) DO UPDATE SET terakhir = max(terakhir, excluded.terakhir)").bind(Number(akunId), Math.floor(sampai)).run()).meta.changes }));
}
// Antrekan satu pengingat dan majukan penanda, atomik. kunci 'p:<akun>:<tanggal>' unik: paling banyak satu per akun per hari. Hasil { antre: 0 | 1 }.
async function pengingatAntre(env, akunId, tanggal, subjek, isi, sekarang = kini()) {
  if (!RE_ID.test(String(akunId)) || !/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) throw salah("pengingat tidak sah");
  return tanpaTabel(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare("INSERT OR IGNORE INTO surel_antre (jenis, akun_id, kunci, subjek, isi) VALUES ('pengingat', ?, ?, ?, ?)").bind(Number(akunId), `p:${akunId}:${tanggal}`, subjek, isi),
      env.DB.prepare("INSERT INTO surel_penanda (akun_id, terakhir) VALUES (?, ?) ON CONFLICT (akun_id) DO UPDATE SET terakhir = excluded.terakhir").bind(Number(akunId), sekarang),
    ]);
    return { antre: r.meta.changes };
  });
}
// Tautan berhenti satu klik (token diverifikasi rute): semua pilihan pengingat akun dimatikan dan yang masih antre dibatalkan.
async function pengingatMatikan(env, akunId) {
  if (!RE_ID.test(String(akunId))) return { ubah: 0 };
  return tanpaTabel(async () => {
    const [h] = await env.DB.batch([
      env.DB.prepare("DELETE FROM ikuti_surel WHERE akun_id = ?").bind(Number(akunId)),
      env.DB.prepare("UPDATE surel_antre SET status = 'batal' WHERE jenis = 'pengingat' AND akun_id = ? AND status = 'antre'").bind(Number(akunId)),
    ]);
    return { ubah: h.meta.changes };
  });
}
// Draf buletin satu minggu ISO: dibuat sekali (cron atau admin); minggu yang sudah punya draf tidak ditimpa. Hasil { baru: 0 | 1 }.
async function buletinDrafBuat(env, minggu, subjek, isi) {
  if (!/^\d{4}-W\d{2}$/.test(String(minggu))) throw salah("minggu tidak sah");
  return tanpaTabel(async () => ({ baru: (await env.DB.prepare("INSERT OR IGNORE INTO surel_draf (minggu, subjek, isi) VALUES (?, ?, ?)").bind(minggu, subjek, isi).run()).meta.changes }));
}
Object.assign(sistem, { pengingatCalon, pengingatAntre, pengingatLewati, pengingatMatikan, buletinDrafBuat });

// Admin: ringkasan antrean dan daftar draf buletin (terbaru dulu), plus jumlah pelanggan aktif yang AKAN menerima bila disetujui sekarang.
export async function surelKeluarRingkas(env, akun) {
  gSurelKeluar(akun);
  return tanpaTabel(async () => {
    const [a, d, l] = await env.DB.batch([
      env.DB.prepare("SELECT jenis, status, COUNT(*) AS n FROM surel_antre GROUP BY jenis, status"),
      env.DB.prepare("SELECT id, minggu, subjek, isi, status, penerima, dibuat, diputus_pada FROM surel_draf ORDER BY id DESC LIMIT 12"),
      env.DB.prepare("SELECT COUNT(*) AS n FROM langganan WHERE status = 'aktif'"),
    ]);
    return { antre: a.results, draf: d.results, pelanggan_aktif: l.results[0].n };
  });
}
// Putusan admin atas draf: setuju = draf disetujui DAN satu baris antrean per pelanggan aktif (satu batch); batal = draf dibatalkan. Hanya dari status 'draf'.
// Tidak ada jalur lain yang mengantrekan buletin; trigger surel_antre_buletin_sah menolak draf yang belum disetujui.
export async function buletinPutus(env, akun, id, aksi) {
  gSurelKeluar(akun); gerbangAdm(akun);
  if (!["setuju", "batal"].includes(aksi) || !RE_ID.test(String(id))) throw salah("putusan tidak sah");
  return tanpaTabel(async () => {
    try {
      const n = Number(id), t = kini();
      if (aksi === "batal") {
        const [u] = await env.DB.batch([
          env.DB.prepare("UPDATE surel_draf SET status = 'batal', diputus_pada = ?, diputus_oleh = ? WHERE id = ? AND status = 'draf'").bind(t, akun.id, n),
          env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'tinjau', 'surel_draf', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, String(n), JSON.stringify({ ringkas: "buletin batal" })),
        ]);
        return { ubah: u.meta.changes, antre: 0 };
      }
      const [u, , q] = await env.DB.batch([
        env.DB.prepare("UPDATE surel_draf SET status = 'disetujui', diputus_pada = ?, diputus_oleh = ?, penerima = (SELECT COUNT(*) FROM langganan WHERE status = 'aktif') WHERE id = ? AND status = 'draf'").bind(t, akun.id, n),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'tinjau', 'surel_draf', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, String(n), JSON.stringify({ ringkas: "buletin disetujui dan diantrekan" })),
        env.DB.prepare("INSERT OR IGNORE INTO surel_antre (jenis, langganan_id, draf_id, kunci, subjek, isi) SELECT 'buletin', l.id, d.id, 'b:' || d.id || ':' || l.id, d.subjek, d.isi FROM surel_draf d JOIN langganan l ON l.status = 'aktif' WHERE d.id = ? AND d.status = 'disetujui' AND d.diputus_pada = ? AND d.diputus_oleh = ?").bind(n, t, akun.id),
      ]);
      return { ubah: u.meta.changes, antre: u.meta.changes ? q.meta.changes : 0 };
    } catch (e) { throw terjemah(e); }
  });
}

/* ===================== F65-304: ringkasan mesin per peraturan (0043_ringkas_iuran.sql) ===================== */
// Pembaca dan penulis tembolok saja; pemanggilan AI dan pemeriksa kutipan ada di src/hukum.js dan src/ringkas_pasal.js.
// Pasal sebuah dokumen untuk dirangkum. { tidak_sah } | { ada: false } | { ada: true, judul, segmen }; null = tabel belum ada.
export async function hukumPasal(env, akun, id) {
  gDaftar(akun, "hukum_ringkas", "baca");
  if (typeof id !== "string" || !RE_HUKUM_ID.test(id)) return { tidak_sah: true };
  return tanpaTabel(async () => {
    const dok = await env.DB.prepare("SELECT id, judul FROM hukum_dok WHERE id = ?").bind(id).first();
    if (!dok) return { ada: false };
    return { ada: true, judul: dok.judul, segmen: (await env.DB.prepare("SELECT jenis, label, teks FROM hukum_segmen WHERE dok = ? AND jenis = 'pasal' ORDER BY urut").bind(id).all()).results };
  });
}
// Ringkasan tersimpan untuk versi teks itu, atau false (belum ada, atau teks pasal sudah berubah sejak dirangkum).
export async function hukumRingkasBaca(env, akun, id, versi) {
  gDaftar(akun, "hukum_ringkas", "baca");
  return tanpaTabel(async () => {
    const r = await env.DB.prepare("SELECT butir, model, dikirim, total, dibuat FROM hukum_ringkas WHERE dok = ? AND versi = ?").bind(String(id), String(versi)).first();
    if (!r) return false;
    let butir = []; try { butir = JSON.parse(r.butir); } catch { return false; }
    return { butir, model: r.model, dikirim: r.dikirim, total: r.total, dibuat: r.dibuat };
  });
}
// Simpan (atau ganti) ringkasan yang SUDAH lolos pemeriksa kutipan. Hanya admin, super.
export async function hukumRingkasSimpan(env, akun, id, d) {
  gerbangAdm(akun); gDaftar(akun, "hukum_ringkas", "tambah");
  if (!RE_HUKUM_ID.test(String(id)) || !Array.isArray(d?.butir) || !d.butir.length) throw salah("ringkasan tidak sah");
  return tanpaTabel(async () => {
    try {
      await env.DB.batch([
        env.DB.prepare(`INSERT INTO hukum_ringkas (dok, versi, model, butir, dikirim, total, dibuang, oleh) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT (dok) DO UPDATE SET versi = excluded.versi, model = excluded.model, butir = excluded.butir, dikirim = excluded.dikirim, total = excluded.total, dibuang = excluded.dibuang, oleh = excluded.oleh, dibuat = unixepoch()`)
          .bind(String(id), String(d.versi), String(d.model), JSON.stringify(d.butir), d.dikirim, d.total, d.dibuang ?? 0, akun.id),
        jejakAdm(env, akun, "tambah", "hukum_ringkas", id, "ringkasan mesin dibuat"),
      ]);
      return { ok: true };
    } catch (e) { throw terjemah(e); }
  });
}

/* ===================== F65-301: perpanjangan iuran mandiri (0043_ringkas_iuran.sql) ===================== */
// gross SELALU dihitung rute dari tarif tahunan kategori (public/data/keanggotaan.json) untuk jenis KTA yang dibaca DI SINI dari D1; tidak pernah dari badan permintaan.
// Jenis KTA -> kode kategori tarif. Hanya dua yang punya padanan tunggal; 'biasa' (perusahaan, organisasi, koperasi) terbagi tiga kategori tarif,
// 'luar biasa' dan 'kehormatan' tidak punya tarif, jadi ketiganya tidak bisa memperpanjang sendiri.
export const JENIS_IURAN = { individu: "individu", utama: "utama" };
const KOLOM_IURAN = "id, jalur, jenis, gross, status, berlaku_sampai, alasan, dibuat, diputus_pada";
const ktaIuran = (env, akunId) => env.DB.prepare("SELECT id, jenis, nama_cetak, nomor_kta, berlaku_sampai, status FROM kta WHERE akun_id = ? AND status IN ('aktif','kedaluwarsa') AND nomor_kta IS NOT NULL").bind(akunId).first();
// KTA milik akun (yang bisa diperpanjang) dan riwayat pembayarannya. { kta: baris | null, riwayat: [] }; null = tabel belum ada.
export async function iuranSaya(env, akun) {
  gDaftar(akun, "iuran_bayar", "baca");
  return tanpaTabel(async () => ({ kta: (await ktaIuran(env, akun.id)) ?? null,
    riwayat: (await env.DB.prepare(`SELECT ${KOLOM_IURAN} FROM iuran_bayar WHERE akun_id = ? ORDER BY id DESC LIMIT 30`).bind(akun.id).all()).results }));
}
// Buat pembayaran. tarif = fungsi (jenisKta) -> rupiah bulat > 0 atau null, dipanggil dengan jenis yang DIBACA DARI D1.
// d = { jalur: 'midtrans', orderId } atau { jalur: 'bukti', kunci, tipe }. Hasil { id, gross, nama, surel } | { tanpaKta } | { tanpaTarif } | { aktif } (sudah ada bukti menunggu).
export async function iuranBuat(env, akun, d, tarif) {
  gDaftar(akun, "iuran_bayar");
  if (!["midtrans", "bukti"].includes(d?.jalur) || typeof tarif !== "function") throw salah("iuran tidak sah");
  return tanpaTabel(async () => {
    const k = await ktaIuran(env, akun.id);
    if (!k) return { tanpaKta: true };
    const gross = JENIS_IURAN[k.jenis] ? tarif(JENIS_IURAN[k.jenis]) : null;
    if (!Number.isInteger(gross) || gross <= 0) return { tanpaTarif: true };
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("INSERT INTO iuran_bayar (akun_id, kta_id, jalur, order_id, bukti_kunci, bukti_tipe, jenis, gross) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
          .bind(akun.id, k.id, d.jalur, d.jalur === "midtrans" ? String(d.orderId) : null, d.jalur === "bukti" ? String(d.kunci) : null, d.jalur === "bukti" ? String(d.tipe) : null, k.jenis, gross),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'kirim', 'iuran_bayar', CAST(last_insert_rowid() AS TEXT), ? WHERE changes() > 0").bind(akun.id, akun.peran, JSON.stringify({ ringkas: "iuran " + d.jalur })),
      ]);
      const a = await env.DB.prepare("SELECT surel FROM akun WHERE id = ?").bind(akun.id).first();
      return { id: r.meta.last_row_id, gross, nama: k.nama_cetak, surel: a?.surel ?? null };
    } catch (e) {
      if (/UNIQUE/i.test(String(e?.message) + String(e?.cause?.message))) return { aktif: true };
      throw terjemah(e);
    }
  });
}
// Lunas: SATU batch. (1) tandai lunas hanya dari 'menunggu' (notifikasi berulang tidak berpengaruh); (2) KTA diperpanjang setahun dari masa berlaku lama,
// atau dari hari ini bila sudah lewat; (3) masa berlaku baru dicatat di pembayaran; (4) jejak. Tiap langkah hanya jalan bila langkah sebelumnya mengubah baris.
function batchLunas(env, where, bind, oleh, siapa, peran) {
  return [
    env.DB.prepare(`UPDATE iuran_bayar SET status = 'lunas', diputus_pada = unixepoch(), diputus_oleh = ? WHERE ${where} AND status = 'menunggu'`).bind(oleh, ...bind),
    env.DB.prepare(`UPDATE kta SET berlaku_sampai = date(max(coalesce(berlaku_sampai, date('now')), date('now')), '+1 year'), status = 'aktif', diubah = unixepoch()
      WHERE changes() > 0 AND id = (SELECT kta_id FROM iuran_bayar WHERE ${where}) AND status IN ('aktif','kedaluwarsa')`).bind(...bind),
    env.DB.prepare(`UPDATE iuran_bayar SET berlaku_sampai = (SELECT berlaku_sampai FROM kta WHERE id = iuran_bayar.kta_id) WHERE changes() > 0 AND ${where}`).bind(...bind),
    env.DB.prepare(`INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'tinjau', 'iuran_bayar', CAST(id AS TEXT), ? FROM iuran_bayar WHERE changes() > 0 AND ${where}`).bind(siapa, peran, JSON.stringify({ ringkas: "iuran lunas, KTA diperpanjang" }), ...bind),
    // Lunas tetapi KTA tidak diperpanjang (mis. KTA dicabut sesudah pesanan dibuat): uang sudah masuk, jadi dicatat sekali supaya admin menindaklanjuti (tinjauan keamanan 15 Nov 2026).
    env.DB.prepare(`INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'tinjau', 'iuran_bayar', CAST(id AS TEXT), ? FROM iuran_bayar
      WHERE ${where} AND status = 'lunas' AND berlaku_sampai IS NULL
        AND NOT EXISTS (SELECT 1 FROM jejak j WHERE j.tabel = 'iuran_bayar' AND j.baris_id = CAST(iuran_bayar.id AS TEXT) AND j.ke LIKE '%KTA TIDAK diperpanjang%')`).bind(siapa, peran, JSON.stringify({ ringkas: "iuran lunas tetapi KTA TIDAK diperpanjang: perlu ditinjau admin" }), ...bind),
  ];
}
// Jalur sistem (webhook Midtrans yang tanda tangannya SUDAH diverifikasi rute): baca pesanan, lalu selesaikan.
async function iuranOnlineBaca(env, orderId) {
  return tanpaTabel(async () => (await env.DB.prepare("SELECT id, order_id, gross, status FROM iuran_bayar WHERE order_id = ? AND jalur = 'midtrans'").bind(String(orderId)).first()) ?? false);
}
async function iuranOnlineSelesai(env, orderId, lunas) {
  return tanpaTabel(async () => {
    if (!lunas) return { ubah: (await env.DB.prepare("UPDATE iuran_bayar SET status = 'gagal', diputus_pada = unixepoch() WHERE order_id = ? AND jalur = 'midtrans' AND status = 'menunggu'").bind(String(orderId)).run()).meta.changes };
    const [r] = await env.DB.batch(batchLunas(env, "order_id = ?", [String(orderId)], null, null, "sistem"));
    return { ubah: r.meta.changes };
  });
}
Object.assign(sistem, { iuranOnlineBaca, iuranOnlineSelesai });
// Admin: antrean bukti transfer (menunggu dulu, lalu yang terbaru).
export async function iuranAntrean(env, akun) {
  gerbangAdm(akun);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT i.id, i.jalur, i.jenis, i.gross, i.status, i.berlaku_sampai, i.alasan, i.dibuat, i.diputus_pada, i.bukti_kunci IS NOT NULL AS ada_bukti, k.nama_cetak AS nama, k.nomor_kta, k.berlaku_sampai AS kta_sampai
    FROM iuran_bayar i JOIN kta k ON k.id = i.kta_id ORDER BY (i.status = 'menunggu' AND i.jalur = 'bukti') DESC, i.id DESC LIMIT 100`).all()).results);
}
// Berkas bukti: pemiliknya atau admin. false = tidak ada atau bukan haknya.
export async function iuranBuktiBerkas(env, akun, id) {
  gDaftar(akun, "iuran_bayar", "baca");
  return tanpaTabel(async () => {
    const r = await env.DB.prepare("SELECT akun_id, bukti_kunci AS kunci, bukti_tipe AS tipe FROM iuran_bayar WHERE id = ? AND jalur = 'bukti'").bind(Number(id)).first();
    return r && (r.akun_id === akun.id || ADM_HAK.includes(akun.peran)) ? { kunci: r.kunci, tipe: r.tipe } : false;
  });
}
// Admin memutus bukti transfer: setuju = lunas + perpanjang (batch yang sama dengan Midtrans); tolak wajib beralasan. Hanya dari 'menunggu'. { ok }.
export async function iuranPutus(env, akun, id, aksi, alasan = null) {
  gerbangAdm(akun);
  if (!["setuju", "tolak"].includes(aksi)) throw salah("aksi tidak dikenal");
  if (aksi === "tolak" && !(typeof alasan === "string" && alasan.trim().length >= 3 && alasan.length <= 500)) throw salah("alasan wajib");
  return tanpaTabel(async () => {
    try {
      const [r] = await env.DB.batch(aksi === "setuju" ? batchLunas(env, "id = ? AND jalur = 'bukti' AND akun_id <> ?", [Number(id), akun.id], akun.id, akun.id, akun.peran) /* bukan bukti milik peninjau sendiri */ : [
        env.DB.prepare("UPDATE iuran_bayar SET status = 'ditolak', alasan = ?, diputus_pada = unixepoch(), diputus_oleh = ? WHERE id = ? AND jalur = 'bukti' AND status = 'menunggu'").bind(alasan.trim(), akun.id, Number(id)),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'tinjau', 'iuran_bayar', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, String(id), JSON.stringify({ ringkas: "bukti iuran ditolak" })),
      ]);
      return { ok: r.meta.changes > 0 };
    } catch (e) { throw terjemah(e); }
  });
}
// Bukti pembayaran (untuk dicetak): hanya pembayaran LUNAS milik akun itu. false = tidak ada atau bukan miliknya.
export async function iuranBuktiBayar(env, akun, id) {
  gDaftar(akun, "iuran_bayar", "baca");
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT i.id, i.jalur, i.jenis, i.gross, i.status, i.berlaku_sampai, i.diputus_pada, k.nama_cetak AS nama, k.nomor_kta
    FROM iuran_bayar i JOIN kta k ON k.id = i.kta_id WHERE i.id = ? AND i.akun_id = ? AND i.status = 'lunas'`).bind(Number(id), akun.id).first()) ?? false);
}


/* ========================= Gelombang 4, fitur 65 (migrasi 0045): akun perusahaan multi-pengguna ========================= */
// Hak organisasi = org_klaim 'setuju' UNION org_anggota aktif berperan pemilik atau pengelola (G-8: SATU titik; foto, dana, lencana, ajuan, lowongan, klub mengikuti).
// Tidak ada pewarisan tier (Q-01 bawaan): yang didapat pengguna tambahan hanya hak organisasi. Identitas anggota ke klien = id keanggotaan (org_anggota.id), BUKAN akun_id,
// dan surel tidak pernah dikembalikan (undangan hanya menyimpan hash). Tiap tulis = batch([tulis, jejak]).
export const PERWAKILAN = { pelajar: 1, individu: 1, ngo: 2, usaha_kecil: 5, usaha_besar: 5, utama: 20 }; // diselaraskan dengan public/data/keanggotaan.json oleh tests/skema-0045.test.mjs
export const PERAN_ORG = ["pemilik", "pengelola", "anggota"];
export const MASA_UNDANGAN = 72 * 3600;
// Klaim setuju yang SUDAH punya baris keanggotaan (dari migrasi atau persetujuan) tidak lagi menjadi sumber hak sendiri: dicabut atau keluar harus benar-benar kehilangan hak.
// Klaim tanpa baris sama sekali = jaring pengaman data lama.
const ORG_HAK_SQL = "SELECT k.organisasi_id FROM org_klaim k WHERE k.akun_id = ? AND k.status = 'setuju' AND NOT EXISTS (SELECT 1 FROM org_anggota x WHERE x.organisasi_id = k.organisasi_id AND x.akun_id = k.akun_id) UNION SELECT organisasi_id FROM org_anggota WHERE akun_id = ? AND status = 'aktif' AND peran_org IN ('pemilik','pengelola')";
const orgBerhak = async (env, akunId, oid) => !!(await env.DB.prepare(`SELECT 1 AS x FROM (${ORG_HAK_SQL}) WHERE organisasi_id = ?`).bind(akunId, akunId, oid).first());
const sahOid = (oid) => { if (!RE_ID_ORG.test(String(oid))) throw salah("organisasi tidak sah"); };
const jejakOrgA = (env, akun, aksi, tabel, barisId, ringkas) =>
  env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, ?, ?, ?, ? WHERE changes() > 0")
    .bind(akun.id, akun.peran, aksi, tabel, String(barisId).slice(0, 80), JSON.stringify({ ringkas: String(ringkas).slice(0, 300) }));

// Peran organisasi akun ini: pemilik | pengelola | anggota | null. Klaim setuju tanpa baris org_anggota dihitung pemilik (jaring pengaman; trigger 0045 biasanya sudah membuatnya).
export async function orgPeran(env, akun, oid) {
  if (!akun) throw tolak("belum masuk");
  sahOid(oid);
  return tanpaTabel(async () => {
    const m = await env.DB.prepare("SELECT peran_org FROM org_anggota WHERE organisasi_id = ? AND akun_id = ? AND status = 'aktif'").bind(oid, akun.id).first();
    if (m) return m.peran_org;
    if (await env.DB.prepare("SELECT 1 AS x FROM org_anggota WHERE organisasi_id = ? AND akun_id = ?").bind(oid, akun.id).first()) return null; // punya riwayat keanggotaan tetapi tidak aktif (dicabut, keluar, tertahan)
    return (await env.DB.prepare("SELECT 1 AS x FROM org_klaim WHERE akun_id = ? AND organisasi_id = ? AND status = 'setuju'").bind(akun.id, oid).first()) ? "pemilik" : null;
  });
}

// Kursi efektif (ALGORITMA 7): perwakilan(kategori) hanya bila admin mengisi kategori DAN salah satu pemilik punya KTA aktif; selain itu 1.
async function orgKursi(env, oid) {
  const [atur, terpakai, buka, kta] = await env.DB.batch([
    env.DB.prepare("SELECT kategori, kursi FROM org_atur WHERE organisasi_id = ?").bind(oid),
    env.DB.prepare("SELECT COUNT(*) AS n FROM org_anggota WHERE organisasi_id = ? AND status = 'aktif'").bind(oid),
    env.DB.prepare("SELECT COUNT(*) AS n FROM org_undangan WHERE organisasi_id = ? AND status = 'terbuka' AND kedaluwarsa > unixepoch()").bind(oid),
    env.DB.prepare("SELECT 1 AS x FROM kta k JOIN org_anggota m ON m.akun_id = k.akun_id WHERE m.organisasi_id = ? AND m.status = 'aktif' AND m.peran_org = 'pemilik' AND k.status = 'aktif' AND (k.berlaku_sampai IS NULL OR k.berlaku_sampai >= date('now')) LIMIT 1").bind(oid),
  ]);
  const kategori = atur.results[0]?.kategori ?? null;
  const batas = atur.results[0]?.kursi ?? 1;
  return { kategori, efektif: kategori && kta.results.length ? Math.min(batas, PERWAKILAN[kategori] ?? 1) : 1, terpakai: terpakai.results[0].n, undangan_terbuka: buka.results[0].n };
}

// Daftar organisasi milik akun ini (aktif atau tertahan), dengan peran dan kursi.
export async function orgSayaDaftar(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const baris = (await env.DB.prepare("SELECT organisasi_id, peran_org, status FROM org_anggota WHERE akun_id = ? AND status IN ('aktif','tertahan') ORDER BY organisasi_id LIMIT 50").bind(akun.id).all()).results;
    const hasil = [];
    for (const b of baris) {
      const k = await orgKursi(env, b.organisasi_id);
      hasil.push({ organisasi_id: b.organisasi_id, peran_org: b.peran_org, status: b.status, kursi: { efektif: k.efektif, terpakai: k.terpakai } });
    }
    return hasil;
  });
}

// Tim satu organisasi. pemilik/pengelola/admin/super: lengkap (peran, status, undangan terbuka); anggota: hanya nama. Selain itu 403 (seragam, bukan 404).
export async function orgDaftar(env, akun, oid) {
  gDaftar(akun, "org_anggota", "baca");
  sahOid(oid);
  return tanpaTabel(async () => {
    const staf = ADM_HAK.includes(akun.peran);
    const peran = staf ? "admin" : await orgPeran(env, akun, oid);
    if (!peran) throw tolak("organisasi: bukan anggota organisasi ini");
    const lengkap = peran !== "anggota";
    const [m, u] = await env.DB.batch([
      env.DB.prepare("SELECT o.id, a.nama, o.peran_org, o.status, o.dibuat, (o.akun_id = ?) AS saya FROM org_anggota o JOIN akun a ON a.id = o.akun_id WHERE o.organisasi_id = ? AND o.status IN ('aktif','tertahan') ORDER BY CASE o.peran_org WHEN 'pemilik' THEN 0 WHEN 'pengelola' THEN 1 ELSE 2 END, o.id LIMIT 200").bind(akun.id, oid),
      env.DB.prepare("SELECT id, peran_org, dibuat, kedaluwarsa FROM org_undangan WHERE organisasi_id = ? AND status = 'terbuka' AND kedaluwarsa > unixepoch() ORDER BY id DESC LIMIT 100").bind(oid),
    ]);
    const kursi = await orgKursi(env, oid);
    return {
      organisasi_id: oid, peran_saya: peran === "admin" ? null : peran, lengkap,
      kursi: { efektif: kursi.efektif, terpakai: kursi.terpakai, kategori: kursi.kategori },
      pengguna: m.results.map((x) => (lengkap ? { id: x.id, nama: x.nama, peran_org: x.peran_org, status: x.status, dibuat: x.dibuat, saya: !!x.saya } : { nama: x.nama, saya: !!x.saya })),
      undangan: lengkap ? u.results : [],
    };
  });
}

// Undangan: d = { surelHash, tokenHash, peran } dihitung rute (surel mentah tidak sampai ke sini). Pemilik mengundang pengelola atau anggota; pengelola hanya anggota.
// Hasil { id } | { penuh: true }. Kursi menghitung anggota aktif + undangan terbuka (tempat dipesan).
export async function orgUndang(env, akun, oid, d, kini_ = kini()) {
  gDaftar(akun, "org_undangan", "tambah");
  sahOid(oid);
  if (!["pengelola", "anggota"].includes(d?.peran) || !/^[0-9a-f]{64}$/.test(d?.surelHash ?? "") || !/^[0-9a-f]{64}$/.test(d?.tokenHash ?? "")) throw salah("undangan tidak sah");
  return tanpaTabel(async () => {
    const peran = await orgPeran(env, akun, oid);
    if (!peran || peran === "anggota") throw tolak("organisasi: hanya pemilik atau pengelola yang mengundang");
    if (peran === "pengelola" && d.peran !== "anggota") throw tolak("organisasi: pengelola hanya mengundang anggota");
    const k = await orgKursi(env, oid);
    if (k.terpakai + k.undangan_terbuka >= k.efektif) return { penuh: true, batas: k.efektif };
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("INSERT INTO org_undangan (organisasi_id, surel_hash, peran_org, token_hash, dibuat_oleh, dibuat, kedaluwarsa) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(oid, d.surelHash, d.peran, d.tokenHash, akun.id, kini_, kini_ + MASA_UNDANGAN),
        jejakOrgA(env, akun, "tambah", "org_undangan", oid, `undang ${d.peran}`),
      ]);
      return { id: r.meta.last_row_id };
    } catch (e) { throw terjemah(e); }
  });
}

// Batalkan undangan terbuka milik organisasi ini (pemilik atau pengelola). { ubah }.
export async function orgBatalUndangan(env, akun, oid, id) {
  gDaftar(akun, "org_undangan", "ubah");
  sahOid(oid);
  if (!RE_ID.test(String(id))) throw salah("id tidak sah");
  return tanpaTabel(async () => {
    const peran = await orgPeran(env, akun, oid);
    if (!peran || peran === "anggota") throw tolak("organisasi: hanya pemilik atau pengelola");
    const [r] = await env.DB.batch([
      env.DB.prepare("UPDATE org_undangan SET status = 'dibatalkan' WHERE id = ? AND organisasi_id = ? AND status = 'terbuka'").bind(Number(id), oid),
      jejakOrgA(env, akun, "cabut", "org_undangan", id, "batalkan undangan"),
    ]);
    return { ubah: r.meta.changes };
  });
}

// Terima undangan: token dan surel akun sudah di-hash rute. Semua kegagalan (token salah, kedaluwarsa, surel beda, sudah dipakai) = { ok: false } seragam (tidak membocorkan akun).
// Hasil { ok: true, organisasi_id, peran_org } | { ok: false } | { penuh: true }.
export async function orgTerima(env, akun, { tokenHash, surelHash }, kini_ = kini()) {
  gDaftar(akun, "org_anggota", "tambah");
  if (!/^[0-9a-f]{64}$/.test(tokenHash ?? "") || !/^[0-9a-f]{64}$/.test(surelHash ?? "")) return { ok: false };
  return tanpaTabel(async () => {
    const u = await env.DB.prepare("SELECT id, organisasi_id, peran_org, dibuat_oleh FROM org_undangan WHERE token_hash = ? AND surel_hash = ? AND status = 'terbuka' AND kedaluwarsa > ?").bind(tokenHash, surelHash, kini_).first();
    if (!u) return { ok: false };
    // pengundang harus MASIH pemilik atau pengelola aktif (dicabut atau diturunkan = undangannya mati, galat seragam 404)
    if (u.dibuat_oleh == null || !(await orgBerhak(env, u.dibuat_oleh, u.organisasi_id))) return { ok: false };
    try {
      const [p] = await env.DB.batch([
        env.DB.prepare("UPDATE org_undangan SET status = 'diterima', diterima_oleh = ? WHERE id = ? AND status = 'terbuka'").bind(akun.id, u.id),
        env.DB.prepare("INSERT INTO org_anggota (organisasi_id, akun_id, peran_org, status, diundang_oleh, dibuat, diubah) SELECT ?, ?, ?, 'aktif', ?, ?, ? WHERE changes() > 0").bind(u.organisasi_id, akun.id, u.peran_org, u.dibuat_oleh, kini_, kini_),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'gabung', 'org_anggota', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, u.organisasi_id, JSON.stringify({ ringkas: `terima undangan sebagai ${u.peran_org}` })),
      ]);
      if (!p.meta.changes) return { ok: false };
      return { ok: true, organisasi_id: u.organisasi_id, peran_org: u.peran_org };
    } catch (e) {
      const m = String(e?.message) + String(e?.cause?.message);
      if (/kursi/i.test(m)) return { penuh: true };
      if (/UNIQUE/i.test(m)) return { ok: false }; // sudah anggota hidup
      throw terjemah(e);
    }
  });
}

// Satu pintu untuk perubahan keanggotaan. Hasil { ubah }; bukan pemilik/pengelola/diri = 403; baris tak ada = 404.
async function orgBarisTarget(env, oid, memId) {
  if (!RE_ID.test(String(memId))) throw salah("id tidak sah");
  const t = await env.DB.prepare("SELECT id, akun_id, peran_org, status FROM org_anggota WHERE id = ? AND organisasi_id = ?").bind(Number(memId), oid).first();
  if (!t || !["aktif", "tertahan"].includes(t.status)) throw mk("tidak_ditemukan", 404, "anggota organisasi tidak ada");
  return t;
}

// Ubah peran (hanya pemilik): pengelola <-> anggota. 'pemilik' hanya lewat orgPindahPemilik. Trigger menjaga pemilik terakhir.
export async function orgUbahPeran(env, akun, oid, memId, peranBaru) {
  gDaftar(akun, "org_anggota", "ubah");
  sahOid(oid);
  if (!["pengelola", "anggota"].includes(peranBaru)) throw salah("peran tidak sah");
  return tanpaTabel(async () => {
    if ((await orgPeran(env, akun, oid)) !== "pemilik") throw tolak("organisasi: hanya pemilik yang mengubah peran");
    const t = await orgBarisTarget(env, oid, memId);
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("UPDATE org_anggota SET peran_org = ?, diubah = unixepoch() WHERE id = ? AND organisasi_id = ? AND status IN ('aktif','tertahan')").bind(peranBaru, t.id, oid),
        jejakOrgA(env, akun, "ubah", "org_anggota", t.id, `peran ${t.peran_org} menjadi ${peranBaru}`),
        // turun menjadi anggota = tidak berhak mengundang lagi: undangan terbukanya dibatalkan
        env.DB.prepare("UPDATE org_undangan SET status = 'dibatalkan' WHERE organisasi_id = ? AND dibuat_oleh = ? AND status = 'terbuka' AND EXISTS (SELECT 1 FROM org_anggota WHERE id = ? AND peran_org = 'anggota')").bind(oid, t.akun_id, t.id),
      ]);
      return { ubah: r.meta.changes };
    } catch (e) { throw terjemah(e); }
  });
}

// Cabut anggota lain, atau keluar sendiri (memId = keanggotaan sendiri). pemilik mencabut siapa pun; pengelola hanya anggota; admin dan super siapa pun (tercatat).
export async function orgCabut(env, akun, oid, memId) {
  gDaftar(akun, "org_anggota", "ubah");
  sahOid(oid);
  return tanpaTabel(async () => {
    const t = await orgBarisTarget(env, oid, memId);
    const sendiri = t.akun_id === akun.id;
    if (!sendiri && !ADM_HAK.includes(akun.peran)) {
      const peran = await orgPeran(env, akun, oid);
      if (peran !== "pemilik" && !(peran === "pengelola" && t.peran_org === "anggota")) throw tolak("organisasi: tidak berhak mencabut anggota ini");
    }
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("UPDATE org_anggota SET status = ?, selesai_pada = unixepoch(), diubah = unixepoch() WHERE id = ? AND organisasi_id = ? AND status IN ('aktif','tertahan')").bind(sendiri ? "keluar" : "dicabut", t.id, oid),
        jejakOrgA(env, akun, "cabut", "org_anggota", t.id, sendiri ? "keluar sendiri" : `cabut ${t.peran_org}`),
        // yang dicabut atau keluar tidak berhak mengundang lagi: undangan terbukanya dibatalkan
        env.DB.prepare("UPDATE org_undangan SET status = 'dibatalkan' WHERE organisasi_id = ? AND dibuat_oleh = ? AND status = 'terbuka' AND EXISTS (SELECT 1 FROM org_anggota WHERE id = ? AND status IN ('dicabut','keluar'))").bind(oid, t.akun_id, t.id),
      ]);
      return { ubah: r.meta.changes, keluar: sendiri };
    } catch (e) { throw terjemah(e); }
  });
}
export const orgKeluar = (env, akun, oid, memId) => orgCabut(env, akun, oid, memId);

// Pindah kepemilikan: target jadi pemilik, pemilik lama jadi pengelola, satu batch (target dulu supaya trigger pemilik terakhir tidak menolak).
export async function orgPindahPemilik(env, akun, oid, memId) {
  gDaftar(akun, "org_anggota", "ubah");
  sahOid(oid);
  return tanpaTabel(async () => {
    if ((await orgPeran(env, akun, oid)) !== "pemilik") throw tolak("organisasi: hanya pemilik yang memindahkan kepemilikan");
    const t = await orgBarisTarget(env, oid, memId);
    if (t.akun_id === akun.id || t.peran_org === "pemilik" || t.status !== "aktif") throw salah("target tidak sah");
    try {
      const [a] = await env.DB.batch([
        env.DB.prepare("UPDATE org_anggota SET peran_org = 'pemilik', diubah = unixepoch() WHERE id = ? AND organisasi_id = ? AND status = 'aktif'").bind(t.id, oid),
        env.DB.prepare("UPDATE org_anggota SET peran_org = 'pengelola', diubah = unixepoch() WHERE organisasi_id = ? AND akun_id = ? AND status = 'aktif' AND peran_org = 'pemilik'").bind(oid, akun.id),
        jejakOrgA(env, akun, "ubah", "org_anggota", t.id, "pindah kepemilikan"),
      ]);
      return { ubah: a.meta.changes };
    } catch (e) { throw terjemah(e); }
  });
}

// Admin: organisasi yang dikenal (klaim setuju atau punya anggota), kategori dan kursi. maks 200.
export async function orgAdminDaftar(env, akun) {
  gDaftar(akun, "org_atur", "ubah");
  return tanpaTabel(async () => (await env.DB.prepare(
    `SELECT o.organisasi_id, t.kategori, COALESCE(t.kursi, 1) AS kursi,
       (SELECT COUNT(*) FROM org_anggota m WHERE m.organisasi_id = o.organisasi_id AND m.status = 'aktif') AS aktif
     FROM (SELECT organisasi_id FROM org_klaim WHERE status = 'setuju' UNION SELECT organisasi_id FROM org_anggota) o
     LEFT JOIN org_atur t ON t.organisasi_id = o.organisasi_id ORDER BY o.organisasi_id LIMIT 200`).all()).results);
}

// Admin mengisi kategori (atau null). Kursi turunan disimpan untuk trigger; bila kursi turun, anggota terbaru melewati batas jadi 'tertahan'; bila naik, yang tertahan terlama aktif lagi.
export async function orgAturKategori(env, akun, oid, kategori) {
  gDaftar(akun, "org_atur", "ubah");
  sahOid(oid);
  if (kategori !== null && !Object.hasOwn(PERWAKILAN, kategori)) throw salah("kategori tidak sah");
  const kursi = kategori ? PERWAKILAN[kategori] : 1;
  return tanpaTabel(async () => {
    const [a, t] = await env.DB.batch([
      env.DB.prepare("SELECT COUNT(*) AS n FROM org_anggota WHERE organisasi_id = ? AND status = 'aktif'").bind(oid),
      env.DB.prepare("SELECT COUNT(*) AS n FROM org_anggota WHERE organisasi_id = ? AND status = 'tertahan'").bind(oid),
    ]);
    const lebih = Math.max(0, a.results[0].n - kursi), longgar = Math.max(0, kursi - a.results[0].n);
    try {
      await env.DB.batch([
        env.DB.prepare("INSERT INTO org_atur (organisasi_id, kategori, kursi, diatur_oleh, diubah) VALUES (?, ?, ?, ?, unixepoch()) ON CONFLICT (organisasi_id) DO UPDATE SET kategori = excluded.kategori, kursi = excluded.kursi, diatur_oleh = excluded.diatur_oleh, diubah = unixepoch()").bind(oid, kategori, kursi, akun.id),
        env.DB.prepare("UPDATE org_anggota SET status = 'tertahan', diubah = unixepoch() WHERE id IN (SELECT id FROM org_anggota WHERE organisasi_id = ? AND status = 'aktif' AND peran_org <> 'pemilik' ORDER BY dibuat DESC, id DESC LIMIT ?)").bind(oid, lebih),
        env.DB.prepare("UPDATE org_anggota SET status = 'aktif', diubah = unixepoch() WHERE id IN (SELECT id FROM org_anggota WHERE organisasi_id = ? AND status = 'tertahan' ORDER BY dibuat ASC, id ASC LIMIT ?)").bind(oid, Math.min(longgar, t.results[0].n)),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, 'ubah', 'org_atur', ?, ?)").bind(akun.id, akun.peran, oid, JSON.stringify({ ringkas: `kategori ${kategori ?? "kosong"}, kursi ${kursi}` })),
      ]);
      return { kategori, kursi };
    } catch (e) { throw terjemah(e); }
  });
}

/* ========================= Gelombang 4, fitur 68 (migrasi 0046): permintaan perkenalan lewat sekretariat ========================= */
// Platform tidak pernah membagikan kontak: tabel hanya mencatat status. Tidak ada kolom, respons, atau jejak yang memuat surel, telepon, atau isi `pesan` (jejak hanya status dan id).
// Pemohon dan target saling tahu NAMA saja (dari akun atau potret publik). Alasan penolakan target tidak ada (tidak dikumpulkan); pemohon hanya melihat status.
export const TUJUAN_PERKENALAN = ["kerja_sama", "pendanaan", "pasokan", "riset", "lain"];
export const JAWAB_VIA = ["telepon", "surel", "tatap_muka", "platform"];
export const KUOTA_PERKENALAN_AKTIF = 3, KUOTA_PERKENALAN_BULAN = 5, MASA_PERKENALAN = 30 * 86400, SIMPAN_PERKENALAN = 365 * 86400;
// Penanda baris yang ditolak otomatis karena sasaran opt-out: pemohon melihatnya sebagai "baru" dan menghitungnya aktif 30 hari (sama dengan yang lain).
const ALASAN_OTOMATIS_PK = "otomatis: sasaran tidak tersedia";
const PK_HIDUP = "('baru','ditinjau','menunggu_target','disetujui_target','diteruskan')";
const SEKRETARIAT = ["pengurus", "admin", "super"];
const KONTAK_PK = (s) => /[^\s@]+@[^\s@]+\.[^\s@]+/.test(s) || /\d{8,}/.test(s.replace(/(?<=\d)[\s.\-()+](?=\d)/g, ""));

// d = { jenis: orang|organisasi, ref, nama (dari potret publik, dihitung rute), tujuan, rujukan?, pesan }.
// Hasil { id } | { tolak: 'tidak_tersedia' | 'kuota_aktif' | 'kuota_bulan' }. 'tidak_tersedia' seragam untuk diri sendiri dan opt-out (tidak membocorkan pilihan target).
export async function perkenalanBuat(env, akun, d, kini_ = kini()) {
  gDaftar(akun, "perkenalan", "tambah");
  if (!["orang", "organisasi"].includes(d?.jenis) || !RE_ID_ORG.test(String(d.ref)) || !TUJUAN_PERKENALAN.includes(d.tujuan)) throw salah("perkenalan tidak sah");
  if (typeof d.nama !== "string" || d.nama.length < 1 || d.nama.length > 120) throw salah("nama sasaran tidak sah");
  if (d.rujukan != null && !RE_ID_ORG.test(String(d.rujukan))) throw salah("rujukan tidak sah");
  if (typeof d.pesan !== "string" || d.pesan.length < 20 || d.pesan.length > 500 || KONTAK_PK(d.pesan)) throw salah("pesan tidak sah");
  return tanpaTabel(async () => {
    // sasaran punya akun? orang: klaim profil yang disetujui; organisasi: pemilik aktif pertama
    const t = d.jenis === "orang"
      ? await env.DB.prepare("SELECT akun_id FROM orang_klaim WHERE orang_id = ? AND status = 'setuju'").bind(d.ref).first()
      : await env.DB.prepare("SELECT akun_id FROM org_anggota WHERE organisasi_id = ? AND peran_org = 'pemilik' AND status = 'aktif' ORDER BY id LIMIT 1").bind(d.ref).first();
    const targetAkun = t?.akun_id ?? null;
    if (targetAkun === akun.id || (d.jenis === "organisasi" && (await orgBerhak(env, akun.id, d.ref)))) return { tolak: "tidak_tersedia" };
    // Kuota dihitung LEBIH DULU dan sama untuk semua sasaran; permintaan ke sasaran yang opt-out dicatat lalu ditolak otomatis (respons sama), jadi pilihan sasaran tidak dapat ditebak.
    const [a, b] = await env.DB.batch([
      env.DB.prepare(`SELECT COUNT(*) AS n FROM perkenalan WHERE dari_akun = ? AND (status IN ${PK_HIDUP} OR (status = 'ditolak' AND alasan = '${ALASAN_OTOMATIS_PK}' AND dibuat > ${kini_ - MASA_PERKENALAN}))`).bind(akun.id),
      env.DB.prepare("SELECT COUNT(*) AS n FROM perkenalan WHERE dari_akun = ? AND dibuat > ?").bind(akun.id, kini_ - 30 * 86400),
    ]);
    if (a.results[0].n >= KUOTA_PERKENALAN_AKTIF) return { tolak: "kuota_aktif" };
    if (b.results[0].n >= KUOTA_PERKENALAN_BULAN) return { tolak: "kuota_bulan" };
    // satu permintaan hidup per pasangan: yang ditolak otomatis ikut menahan pasangan itu 30 hari (kembaran indeks unik; galat sama dengan permintaan ganda biasa)
    if (await env.DB.prepare(`SELECT 1 AS x FROM perkenalan WHERE dari_akun = ? AND ke_jenis = ? AND ke_ref = ? AND status = 'ditolak' AND alasan = '${ALASAN_OTOMATIS_PK}' AND dibuat > ?`).bind(akun.id, d.jenis, d.ref, kini_ - MASA_PERKENALAN).first()) return { tolak: "tidak_tersedia" };
    const optOut = targetAkun != null && (await env.DB.prepare("SELECT terima FROM perkenalan_pilihan WHERE akun_id = ?").bind(targetAkun).first())?.terima === 0;
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("INSERT INTO perkenalan (dari_akun, ke_jenis, ke_ref, ke_nama, tujuan, rujukan, pesan, target_akun, dibuat, diubah) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
          .bind(akun.id, d.jenis, d.ref, d.nama, d.tujuan, d.rujukan ?? null, d.pesan, targetAkun, kini_, kini_),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, 'kirim', 'perkenalan', CAST(last_insert_rowid() AS TEXT), ?)")
          .bind(akun.id, akun.peran, JSON.stringify({ ringkas: `minta perkenalan ke ${d.jenis}, tujuan ${d.tujuan}` })),
        ...(optOut ? [env.DB.prepare("UPDATE perkenalan SET status = 'ditolak', alasan = ?, diputus_oleh = ?, diputus_pada = ?, diubah = ? WHERE id = (SELECT MAX(id) FROM perkenalan WHERE dari_akun = ?) AND status = 'baru'").bind(ALASAN_OTOMATIS_PK, akun.id, kini_, kini_, akun.id)] : []),
      ]);
      return { id: r.meta.last_row_id };
    } catch (e) {
      const m = String(e?.message) + String(e?.cause?.message);
      if (/UNIQUE|kuota/i.test(m)) return { tolak: /kuota/i.test(m) ? "kuota_aktif" : "tidak_tersedia" };
      throw terjemah(e);
    }
  });
}

// Yang dilihat pemohon: tanpa kontak; alasan hanya bila sekretariat menolak. ditolak_target tampil apa adanya (alasan target tidak ada).
export async function perkenalanSaya(env, akun, kini_ = kini()) {
  gDaftar(akun, "perkenalan", "baca");
  return tanpaTabel(async () => {
    const [l, a, b] = await env.DB.batch([
      env.DB.prepare(`SELECT id, ke_jenis, ke_ref, ke_nama, tujuan, rujukan, pesan, CASE WHEN alasan = '${ALASAN_OTOMATIS_PK}' THEN 'baru' ELSE status END AS status,
        CASE WHEN status = 'ditolak' AND alasan <> '${ALASAN_OTOMATIS_PK}' THEN alasan END AS alasan, dibuat, diubah FROM perkenalan WHERE dari_akun = ? ORDER BY id DESC LIMIT 50`).bind(akun.id),
      env.DB.prepare(`SELECT COUNT(*) AS n FROM perkenalan WHERE dari_akun = ? AND (status IN ${PK_HIDUP} OR (status = 'ditolak' AND alasan = '${ALASAN_OTOMATIS_PK}' AND dibuat > ${kini_ - MASA_PERKENALAN}))`).bind(akun.id),
      env.DB.prepare("SELECT COUNT(*) AS n FROM perkenalan WHERE dari_akun = ? AND dibuat > ?").bind(akun.id, kini_ - 30 * 86400),
    ]);
    return { baris: l.results, kuota: { aktif: a.results[0].n, maks_aktif: KUOTA_PERKENALAN_AKTIF, bulan: b.results[0].n, maks_bulan: KUOTA_PERKENALAN_BULAN } };
  });
}

// Yang dilihat target (akun sasaran): hanya sesudah sekretariat menanyakan. Memuat NAMA pemohon (dari akun), tujuan, pesan; tanpa surel atau akun_id.
export async function perkenalanMasuk(env, akun) {
  gDaftar(akun, "perkenalan", "baca");
  return tanpaTabel(async () => (await env.DB.prepare(
    `SELECT p.id, a.nama AS dari_nama, p.ke_nama, p.tujuan, p.rujukan, p.pesan, p.status, p.dibuat, p.diubah FROM perkenalan p JOIN akun a ON a.id = p.dari_akun
     WHERE p.target_akun = ? AND p.status IN ('menunggu_target','disetujui_target','ditolak_target','diteruskan','selesai') ORDER BY p.id DESC LIMIT 50`).bind(akun.id).all()).results);
}

// Target menjawab ya atau tidak. { ubah } (0 = bukan sasaran atau bukan lagi menunggu).
export async function perkenalanJawab(env, akun, id, ya) {
  gDaftar(akun, "perkenalan", "ubah");
  if (!RE_ID.test(String(id)) || typeof ya !== "boolean") throw salah("jawaban tidak sah");
  return tanpaTabel(async () => {
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("UPDATE perkenalan SET status = ?, jawab_via = 'platform', diputus_oleh = ?, diputus_pada = unixepoch(), diubah = unixepoch() WHERE id = ? AND target_akun = ? AND status = 'menunggu_target'")
          .bind(ya ? "disetujui_target" : "ditolak_target", akun.id, Number(id), akun.id),
        jejakOrgA(env, akun, "ubah", "perkenalan", id, ya ? "target setuju" : "target menolak"),
      ]);
      return { ubah: r.meta.changes };
    } catch (e) { throw terjemah(e); }
  });
}

// Pemohon menarik (status belum akhir). { ubah }.
export async function perkenalanTarik(env, akun, id) {
  gDaftar(akun, "perkenalan", "ubah");
  if (!RE_ID.test(String(id))) throw salah("id tidak sah");
  return tanpaTabel(async () => {
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare(`UPDATE perkenalan SET status = 'ditarik', diubah = unixepoch() WHERE id = ? AND dari_akun = ? AND status IN ${PK_HIDUP}`).bind(Number(id), akun.id),
        jejakOrgA(env, akun, "cabut", "perkenalan", id, "tarik perkenalan"),
      ]);
      return { ubah: r.meta.changes };
    } catch (e) { throw terjemah(e); }
  });
}

// Opt-out: terima = false menolak semua perkenalan baru ke akun ini, berlaku seketika. Tanpa baris = bawaan menerima.
export async function perkenalanPilihan(env, akun, terima) {
  if (terima === undefined) gDaftar(akun, "perkenalan_pilihan", "baca"); else gerbangMasuk(akun); // sel semua peran = T daftar (milik sendiri)
  return tanpaTabel(async () => {
    if (terima === undefined) return { terima: ((await env.DB.prepare("SELECT terima FROM perkenalan_pilihan WHERE akun_id = ?").bind(akun.id).first())?.terima ?? 1) === 1 };
    if (typeof terima !== "boolean") throw salah("pilihan tidak sah");
    await env.DB.batch([
      env.DB.prepare("INSERT INTO perkenalan_pilihan (akun_id, terima, diubah) VALUES (?, ?, unixepoch()) ON CONFLICT (akun_id) DO UPDATE SET terima = excluded.terima, diubah = unixepoch()").bind(akun.id, terima ? 1 : 0),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, 'ubah', 'perkenalan_pilihan', ?, ?)").bind(akun.id, akun.peran, String(akun.id), JSON.stringify({ ringkas: terima ? "terima perkenalan" : "tolak perkenalan" })),
    ]);
    return { terima };
  });
}

// Sekretariat (pengurus, admin, super): antrean belum selesai, paling lama dulu. Hanya nama pemohon dan nama sasaran; tanpa akun lain, tanpa surel.
export async function perkenalanAntrean(env, akun) {
  gDaftar(akun, "perkenalan", "baca");
  gerbangAdm(akun, SEKRETARIAT);
  return tanpaTabel(async () => (await env.DB.prepare(
    `SELECT p.id, a.nama AS dari_nama, p.ke_jenis, p.ke_ref, p.ke_nama, p.tujuan, p.rujukan, p.pesan, p.status, (p.target_akun IS NOT NULL) AS target_ada_akun, p.jawab_via, p.dibuat, p.diubah
     FROM perkenalan p JOIN akun a ON a.id = p.dari_akun WHERE p.status IN ${PK_HIDUP} ORDER BY p.diubah ASC, p.id ASC LIMIT 200`).all()).results.map((x) => ({ ...x, target_ada_akun: !!x.target_ada_akun })));
}

const ALUR_PK = { tinjau: ["baru", "ditinjau"], teruskan: ["disetujui_target", "diteruskan"], selesai: ["diteruskan", "selesai"] };
// aksi: tinjau | tanya | tolak | teruskan | selesai. d: { alasan } untuk tolak; { ya, jawab_via } untuk tanya pada sasaran tanpa akun. { ubah } 0 = status tidak cocok (rute 409).
export async function perkenalanPutus(env, akun, id, aksi, d = {}) {
  gDaftar(akun, "perkenalan", "ubah");
  gerbangAdm(akun, SEKRETARIAT);
  if (!RE_ID.test(String(id)) || !["tinjau", "tanya", "tolak", "teruskan", "selesai"].includes(aksi)) throw salah("aksi tidak sah");
  return tanpaTabel(async () => {
    const p = await env.DB.prepare("SELECT id, status, target_akun, dari_akun FROM perkenalan WHERE id = ?").bind(Number(id)).first();
    if (!p) throw mk("tidak_ditemukan", 404, "perkenalan tidak ada");
    if (p.dari_akun === akun.id || p.target_akun === akun.id) throw tolak("perkenalan: pemohon atau sasaran tidak memutus perkenalannya sendiri");
    let sql, bind;
    const dasar = "diputus_oleh = ?, diputus_pada = unixepoch(), diubah = unixepoch()";
    if (ALUR_PK[aksi]) { sql = `UPDATE perkenalan SET status = ?, ${dasar} WHERE id = ? AND status = ?`; bind = [ALUR_PK[aksi][1], akun.id, p.id, ALUR_PK[aksi][0]]; }
    else if (aksi === "tolak") {
      const alasan = typeof d.alasan === "string" ? d.alasan.trim() : "";
      if (alasan.length < 3 || alasan.length > 500 || KONTAK_PK(alasan)) throw salah("alasan wajib");
      sql = `UPDATE perkenalan SET status = 'ditolak', alasan = ?, ${dasar} WHERE id = ? AND status IN ('baru','ditinjau','menunggu_target')`; bind = [alasan, akun.id, p.id];
    } else if (p.target_akun != null) { // tanya: sasaran punya akun -> tunggu jawabannya di platform
      if (d.ya !== undefined) throw salah("sasaran punya akun: ia menjawab sendiri");
      sql = `UPDATE perkenalan SET status = 'menunggu_target', ${dasar} WHERE id = ? AND status = 'ditinjau'`; bind = [akun.id, p.id];
    } else { // tanya: sasaran tanpa akun -> sekretariat mencatat jawaban yang diperoleh di luar platform (kanal saja, tanpa isi percakapan)
      if (typeof d.ya !== "boolean" || !["telepon", "surel", "tatap_muka"].includes(d.jawab_via)) throw salah("catat jawaban: ya dan jawab_via wajib");
      sql = `UPDATE perkenalan SET status = ?, jawab_via = ?, ${dasar} WHERE id = ? AND status = 'ditinjau'`; bind = [d.ya ? "disetujui_target" : "ditolak_target", d.jawab_via, akun.id, p.id];
    }
    try {
      const [r] = await env.DB.batch([env.DB.prepare(sql).bind(...bind), jejakOrgA(env, akun, "tinjau", "perkenalan", id, `perkenalan ${aksi}`)]);
      return { ubah: r.meta.changes };
    } catch (e) { throw terjemah(e); }
  });
}

// Sapuan cron: kedaluwarsa 30 hari tanpa gerak; hapus keras 12 bulan sesudah status akhir (Q-08 bawaan). Hasil { kedaluwarsa, hapus }.
export async function perkenalanSapu(env, kini_ = kini()) {
  const [a, b] = await env.DB.batch([
    env.DB.prepare(`UPDATE perkenalan SET status = 'kedaluwarsa', diubah = ? WHERE status IN ${PK_HIDUP} AND diubah < ?`).bind(kini_, kini_ - MASA_PERKENALAN),
    env.DB.prepare("DELETE FROM perkenalan WHERE status IN ('selesai','ditolak','ditolak_target','ditarik','kedaluwarsa') AND diubah < ?").bind(kini_ - SIMPAN_PERKENALAN),
  ]);
  return { kedaluwarsa: a.meta.changes, hapus: b.meta.changes };
}

// Sapuan cron undangan organisasi: terbuka yang lewat masa jadi 'kedaluwarsa'; yang sudah tak terbuka dihapus 7 hari sesudah masanya (Q-08 bawaan).
export async function orgUndanganSapu(env, kini_ = kini()) {
  const [a, b] = await env.DB.batch([
    env.DB.prepare("UPDATE org_undangan SET status = 'kedaluwarsa' WHERE status = 'terbuka' AND kedaluwarsa < ?").bind(kini_),
    env.DB.prepare("DELETE FROM org_undangan WHERE status <> 'terbuka' AND kedaluwarsa < ?").bind(kini_ - 7 * 86400),
  ]);
  return { kedaluwarsa: a.meta.changes, hapus: b.meta.changes };
}

/* ========================= Gelombang 4, fitur 70: statistik keanggotaan (tanpa tabel baru) ========================= */
// Hanya agregat SQL (COUNT, GROUP BY) pada kta, profil, pendaftaran; satu batch. Tidak ada kolom nama, surel, telepon, atau id akun di hasil. Sel kecil ditekan di sini (src/anon.js), bukan di klien.
// Wilayah (WL) selalu dikunci ke cakupan_prov akunnya; parameter prov dari klien diabaikan untuk peran itu. WL tanpa cakupan = nol baris (R11 2.6).
export const MAKS_BULAN_STAT = 60;
const RE_BULAN = /^\d{4}-(0[1-9]|1[0-2])$/;
const wibTgl = (ms) => new Date(ms + 7 * 3600e3).toISOString().slice(0, 10);
const bulanKe = (b, d) => { const [y, m] = b.split("-").map(Number); const t = y * 12 + (m - 1) + d; return `${String(Math.floor(t / 12)).padStart(4, "0")}-${String((t % 12) + 1).padStart(2, "0")}`; };
const selisihBulan = (a, b) => { const [y1, m1] = a.split("-").map(Number), [y2, m2] = b.split("-").map(Number); return (y2 - y1) * 12 + (m2 - m1); };
const epochWib = (tgl) => Math.floor(Date.parse(tgl + "T00:00:00Z") / 1000) - 7 * 3600; // 00:00 WIB tanggal itu
const median = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), i = s.length >> 1; return s.length % 2 ? s[i] : (s[i - 1] + s[i]) / 2; };

/** { dari, sampai } bulan "YYYY-MM"; bawaan 12 bulan terakhir; maks 60 bulan (422 bila lebih). */
export function rentangStat(dari, sampai, kini_ = Date.now()) {
  const ini = wibTgl(kini_).slice(0, 7);
  const s = sampai ?? ini, d = dari ?? bulanKe(s, -11);
  if (!RE_BULAN.test(s) || !RE_BULAN.test(d) || d > s) throw salah("rentang tidak sah");
  if (selisihBulan(d, s) + 1 > MAKS_BULAN_STAT) throw salah("rentang maksimal 60 bulan");
  return { dari: d, sampai: s };
}

// prov: kode provinsi (dua digit) atau null. Hasil: bentuk di KONTRAK LAPORAN-BACKEND (statistik).
export async function statistikKeanggotaan(env, akun, { dari, sampai, prov = null } = {}, kini_ = Date.now()) {
  gDaftar(akun, "statistik_anggota", "baca");
  const wilayah = akun.peran === "wilayah";
  const lingkup = wilayah ? (akun.cakupan_prov ?? null) : (prov ?? null); // WL: dari akun, parameter klien diabaikan
  if (lingkup !== null && !/^\d{2}$/.test(String(lingkup))) throw salah("provinsi tidak sah");
  const R = rentangStat(dari, sampai, kini_);
  const hari = wibTgl(kini_), h30 = wibTgl(kini_ + 30 * 86400e3), h60 = wibTgl(kini_ + 60 * 86400e3), h90 = wibTgl(kini_ + 90 * 86400e3);
  const awal = R.dari + "-01", akhir = bulanKe(R.sampai, 1) + "-01"; // [awal, akhir)
  const dEpoch = epochWib(awal), aEpoch = epochWib(akhir), nowSec = Math.floor(kini_ / 1000);
  const P = lingkup === null ? [null, null] : [lingkup, lingkup]; // (? IS NULL OR kode = ?)
  const FP = "(? IS NULL OR p.kode_prov = ?)";
  const AKTIF = "(k.status = 'aktif' AND (k.berlaku_sampai IS NULL OR k.berlaku_sampai >= ?))";
  const dasar = "FROM kta k LEFT JOIN profil p ON p.akun_id = k.akun_id";
  return tanpaTabel(async () => {
    if (wilayah && !lingkup) return { prov: null, terkunci: true, kosong: true, k: K_ANON_STAT, rentang: R, bulan: [], kartu: null, bulanan: [], kohort: [], provinsi: [], dibuat: nowSec }; // WL tanpa cakupan: nol baris
    const [kartu, baru, lepas, lalu, kohort, sebaran, konv, lama] = await env.DB.batch([
      env.DB.prepare(`SELECT SUM(CASE WHEN ${AKTIF} THEN 1 ELSE 0 END) AS aktif,
          SUM(CASE WHEN (k.status = 'aktif' AND k.berlaku_sampai < ?) OR k.status = 'kedaluwarsa' THEN 1 ELSE 0 END) AS kedaluwarsa,
          SUM(CASE WHEN ${AKTIF} AND k.berlaku_sampai <= ? THEN 1 ELSE 0 END) AS jt30,
          SUM(CASE WHEN ${AKTIF} AND k.berlaku_sampai <= ? THEN 1 ELSE 0 END) AS jt60,
          SUM(CASE WHEN ${AKTIF} AND k.berlaku_sampai <= ? THEN 1 ELSE 0 END) AS jt90
        ${dasar} WHERE ${FP}`).bind(hari, hari, hari, h30, hari, h60, hari, h90, ...P),
      env.DB.prepare(`SELECT strftime('%Y-%m', k.dibuat + 25200, 'unixepoch') AS b, COUNT(*) AS n ${dasar} WHERE k.status <> 'tertunda' AND k.dibuat >= ? AND k.dibuat < ? AND ${FP} GROUP BY b`).bind(dEpoch, aEpoch, ...P),
      env.DB.prepare(`SELECT substr(k.berlaku_sampai, 1, 7) AS b, COUNT(*) AS n ${dasar} WHERE k.status IN ('aktif','kedaluwarsa') AND k.berlaku_sampai >= ? AND k.berlaku_sampai < ? AND k.berlaku_sampai < ? AND ${FP}
          AND NOT EXISTS (SELECT 1 FROM iuran_bayar i WHERE i.kta_id = k.id AND i.status = 'lunas' AND i.diputus_pada > CAST(strftime('%s', k.berlaku_sampai) AS INTEGER)) GROUP BY b`).bind(awal, akhir, hari, ...P),
      // aktif awal bulan (pendekatan): yang dibuat sebelum awal rentang dikurangi yang masa berlakunya berakhir sebelum awal rentang; sisanya dihitung per bulan di JS
      env.DB.prepare(`SELECT (SELECT COUNT(*) ${dasar} WHERE k.status <> 'tertunda' AND k.dibuat < ? AND ${FP}) AS dibuat_lalu,
          (SELECT COUNT(*) ${dasar} WHERE k.status IN ('aktif','kedaluwarsa','dicabut') AND k.berlaku_sampai < ? AND k.dibuat < ? AND ${FP}) AS habis_lalu`).bind(dEpoch, ...P, awal, dEpoch, ...P),
      env.DB.prepare(`SELECT k.tahun_masuk AS tahun, COUNT(*) AS n, SUM(CASE WHEN ${AKTIF} THEN 1 ELSE 0 END) AS aktif ${dasar} WHERE k.status <> 'tertunda' AND k.tahun_masuk IS NOT NULL AND ${FP} GROUP BY k.tahun_masuk ORDER BY k.tahun_masuk LIMIT 80`).bind(hari, ...P),
      env.DB.prepare(`SELECT p.kode_prov AS prov, COUNT(*) AS n ${dasar} WHERE ${AKTIF} AND p.kode_prov IS NOT NULL AND ${FP} GROUP BY p.kode_prov ORDER BY n DESC, p.kode_prov LIMIT 40`).bind(hari, ...P),
      env.DB.prepare("SELECT SUM(CASE WHEN bayar = 'lunas' THEN 1 ELSE 0 END) AS lunas, COUNT(*) AS n FROM pendaftaran WHERE status = 'disetujui' AND diputus_pada >= ? AND (? IS NULL OR prov = ?)").bind(nowSec - 30 * 86400, ...P),
      env.DB.prepare("SELECT (diputus_pada - dibuat) AS d FROM pendaftaran WHERE status IN ('disetujui','ditolak') AND diputus_pada >= ? AND diputus_pada < ? AND (? IS NULL OR prov = ?) ORDER BY d LIMIT 5000").bind(dEpoch, aEpoch, ...P),
    ]);
    const K = K_ANON_STAT, k0 = kartu.results[0];
    const peta = (r) => Object.fromEntries(r.results.map((x) => [x.b, x.n]));
    const mB = peta(baru), mL = peta(lepas);
    const bulan = Array.from({ length: selisihBulan(R.dari, R.sampai) + 1 }, (_, i) => bulanKe(R.dari, i));
    // aktif awal tiap bulan = (dibuat sebelum rentang + dibuat dalam rentang sebelum bulan itu) - (habis sebelum rentang + habis dalam rentang sebelum bulan itu)
    let cum = lalu.results[0].dibuat_lalu - lalu.results[0].habis_lalu;
    const aktifAwal = bulan.map((b, i) => { if (i > 0) cum += (mB[bulan[i - 1]] ?? 0) - ((mL[bulan[i - 1]] ?? 0)); return Math.max(0, cum); });
    const sBaru = tekanBaris(bulan.map((b) => ({ bulan: b, n: mB[b] ?? 0 })), K), sLepas = tekanBaris(bulan.map((b) => ({ bulan: b, n: mL[b] ?? 0 })), K);
    const bulanan = bulan.map((b, i) => {
      // aktif_awal[i] - aktif_awal[i-1] = baru[i-1] - lepas[i-1]: dua nilai berurutan akan membuka sel tertekan bulan sebelumnya. Tampil hanya bila baru dan lepas bulan sebelumnya sama-sama tampil.
      const bb = sBaru.sel[i], ll = sLepas.sel[i], aw = i > 0 && (sBaru.sel[i - 1].tekan || sLepas.sel[i - 1].tekan) ? null : tekanAngka(aktifAwal[i], K);
      const lepasOk = !ll.tekan && aw !== null && aw > 0;
      return { bulan: b, baru: bb.n, tidak_diperpanjang: ll.n, aktif_awal: aw, tingkat_lepas: lepasOk ? Math.round((ll.n / aw) * 10000) / 10000 : null, tekan: !!(bb.tekan || ll.tekan) };
    });
    const sKoh = tekanBaris(kohort.results.map((x) => ({ tahun: x.tahun, n: x.n, aktif: x.aktif })), K);
    const sProv = tekanBaris(sebaran.results.map((x) => ({ prov: x.prov, n: x.n })), K);
    const kv = konv.results[0], selKonv = kv.n >= K ? { lunas: tekanAngka(kv.lunas, K), dari: kv.n, persen: kv.lunas > 0 && kv.lunas < K ? null : Math.round((kv.lunas / kv.n) * 1000) / 10 } : null;
    const ld = lama.results.map((x) => x.d);
    // Total hanya tampil bila TIDAK ada sel tertekan di dimensinya: total dikurangi sel tampil tidak boleh membuka (atau membatasi) sel tertekan.
    const totalAman = (sb) => (sb.sel.some((x) => x.tekan) ? null : sb.total);
    // jatuh tempo kumulatif (30, 60, 90): selisih dua nilai membuka jendela di antaranya; tampil hanya bila semua jendela sampai batas itu tidak kecil.
    const jw = [k0.jt30 ?? 0, (k0.jt60 ?? 0) - (k0.jt30 ?? 0), (k0.jt90 ?? 0) - (k0.jt60 ?? 0)], jt = [];
    jw.forEach((n, i) => { jt.push(jw.slice(0, i + 1).every((x) => x === 0 || x >= K) ? [k0.jt30, k0.jt60, k0.jt90][i] ?? 0 : null); });
    return {
      prov: lingkup, terkunci: wilayah, k: K, dibuat: nowSec, rentang: R, bulan,
      kartu: {
        aktif: tekanAngka(k0.aktif ?? 0, K), kedaluwarsa: tekanAngka(k0.kedaluwarsa ?? 0, K),
        jatuh_tempo: { "30": jt[0], "60": jt[1], "90": jt[2] },
        konversi_30h: selKonv, lama_keputusan_hari: ld.length >= K ? Math.round((median(ld) / 86400) * 10) / 10 : null,
      },
      bulanan, totals: { baru: totalAman(sBaru), tidak_diperpanjang: totalAman(sLepas) },
      kohort: sKoh.sel.map(({ tahun, n, aktif, tekan }) => ({ tahun, n, aktif: tekan ? null : tekanAngka(aktif, K), tekan })), kohort_total: totalAman(sKoh),
      provinsi: sProv.sel.map(({ prov: p, n, tekan }) => ({ prov: p, n, tekan })), provinsi_total: totalAman(sProv),
    };
  });
}

/* ========================= Gelombang 4, fitur 71 (migrasi 0050): tinjauan peringatan proyek macet ========================= */
// Skor macet dihitung pipa ke potret public/data/proyek_macet.json (Hipotesis, "diduga"); D1 hanya memegang PUTUSAN kurator atas satu proyek: abaikan (sampai tanggal, alasan wajib), pantau, selesai.
// Semua yang masuk boleh membaca putusan aktif (tanpa alasan); kurator, pengurus, admin, super menulis. Satu baris per proyek; riwayat ada di jejak.
export const PUTUSAN_MACET = ["abaikan", "pantau", "selesai"];
const hariWib = (ms = Date.now()) => wibTgl(ms);

// Putusan yang masih berlaku: abaikan sampai tanggalnya (termasuk hari itu), pantau, selesai. Tanpa alasan dan tanpa akun pemutus (respons bagi semua yang masuk).
export async function macetTinjauDaftar(env, akun, hari = hariWib()) {
  gDaftar(akun, "macet_tinjau", "baca");
  return tanpaTabel(async () => (await env.DB.prepare("SELECT proyek_id, putusan, sampai FROM macet_tinjau WHERE putusan <> 'abaikan' OR sampai >= ? ORDER BY proyek_id LIMIT 1000").bind(hari).all()).results);
}

// Untuk kurator ke atas: semua baris, termasuk abaikan yang sudah lewat tanggal, dengan alasan dan nama pemutus.
export async function macetTinjauAdmin(env, akun, hari = hariWib()) {
  gDaftar(akun, "macet_tinjau", "ubah");
  return tanpaTabel(async () => (await env.DB.prepare(
    "SELECT t.proyek_id, t.putusan, t.alasan, t.sampai, t.diubah, a.nama AS oleh_nama, (t.putusan = 'abaikan' AND t.sampai < ?) AS lewat FROM macet_tinjau t LEFT JOIN akun a ON a.id = t.oleh ORDER BY t.diubah DESC LIMIT 1000").bind(hari).all()).results.map((x) => ({ ...x, lewat: !!x.lewat })));
}

// d = { putusan, alasan?, sampai? }. abaikan wajib alasan (5..300) dan sampai (tanggal nyata, tidak di masa lalu); pantau dan selesai tanpa sampai. Hasil { ok: true }. Upsert + jejak satu batch.
export async function macetTinjauSet(env, akun, proyekId, d, hari = hariWib()) {
  gDaftar(akun, "macet_tinjau", "ubah");
  if (!RE_ID_ORG.test(String(proyekId))) throw salah("proyek tidak sah");
  if (!PUTUSAN_MACET.includes(d?.putusan)) throw salah("putusan tidak sah");
  const alasan = d.alasan == null || d.alasan === "" ? null : String(d.alasan).trim();
  if (alasan !== null && (alasan.length < 5 || alasan.length > 300)) throw salah("alasan 5 sampai 300 karakter");
  let sampai = null;
  if (d.putusan === "abaikan") {
    if (alasan === null) throw salah("abaikan wajib beralasan");
    if (typeof d.sampai !== "string" || !tglSah(d.sampai) || d.sampai < hari) throw salah("abaikan wajib bertanggal sampai (tidak di masa lalu)");
    sampai = d.sampai;
  } else if (d.sampai != null) throw salah("sampai hanya untuk abaikan");
  return tanpaTabel(async () => {
    try {
      await env.DB.batch([
        env.DB.prepare("INSERT INTO macet_tinjau (proyek_id, putusan, alasan, sampai, oleh, diubah) VALUES (?, ?, ?, ?, ?, unixepoch()) ON CONFLICT (proyek_id) DO UPDATE SET putusan = excluded.putusan, alasan = excluded.alasan, sampai = excluded.sampai, oleh = excluded.oleh, diubah = unixepoch()")
          .bind(proyekId, d.putusan, alasan, sampai, akun.id),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, 'tinjau', 'macet_tinjau', ?, ?)").bind(akun.id, akun.peran, proyekId, JSON.stringify({ ringkas: `macet ${d.putusan}${sampai ? " sampai " + sampai : ""}` })),
      ]);
      return { ok: true };
    } catch (e) { throw terjemah(e); }
  });
}

/* ========================= Gelombang 4, fitur 84: kalender konsultasi (tanpa tabel baru; kons_dokumen.tenggat sudah ada sejak 0024) ========================= */
// Tenggat dibaca dari dokumen konsultasi berstatus 'terbit' saja (draf dan arsip tidak pernah keluar lewat filter tenggat, juga bagi staf).
const kelasTenggat = (sisa) => (sisa < 0 ? "lewat" : sisa <= 3 ? "kritis" : sisa <= 14 ? "dekat" : "ada"); // ALGORITMA 6
export const TITIK_TENGGAT = [14, 7, 3, 1];
/** Sisa hari (pembulatan ke atas) sampai tenggat 23:59 WIB; kini dalam ms. Murni. */
export const sisaTenggat = (tenggat, kini_ = Date.now()) => Math.ceil((Date.parse(tenggat + "T23:59:00+07:00") - kini_) / 86400e3) + 0; // + 0: -0 menjadi 0

// Rute GET /api/konsultasi?tenggat=1: dokumen terbit bertenggat dengan rentang [dari, sampai] (tanggal). Mengembalikan baris ringkas dengan sisa dan kelas.
export async function konsTenggatDaftar(env, akun, { dari = null, sampai = null } = {}, kini_ = Date.now()) {
  gKons(akun);
  if ((dari !== null && !tglSah(dari)) || (sampai !== null && !tglSah(sampai)) || (dari && sampai && dari > sampai)) throw salah("rentang tidak sah");
  return tanpaTabel(async () => (await env.DB.prepare(
    "SELECT d.id, d.judul, d.jenis, d.instansi, d.tahap, d.tenggat, d.sumber_url, " +
    "EXISTS (SELECT 1 FROM ikuti i WHERE i.akun_id = ? AND i.jenis = 'regulasi' AND i.ref = 'kons:' || d.id) AS diikuti " +
    "FROM kons_dokumen d WHERE d.status = 'terbit' AND d.tenggat IS NOT NULL AND (? IS NULL OR d.tenggat >= ?) AND (? IS NULL OR d.tenggat <= ?) ORDER BY d.tenggat, d.id LIMIT 200")
    .bind(akun.id, dari, dari, sampai, sampai).all()).results.map((x) => { const sisa = sisaTenggat(x.tenggat, kini_); return { ...x, diikuti: !!x.diikuti, sisa, kelas: kelasTenggat(sisa) }; }));
}

// Dokumen terbit bertenggat yang diikuti akun ini (untuk butir lonceng pada sisa 14, 7, 3, 1; ringkasanMingguan menghitung sisanya).
export async function konsTenggatIkut(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => (await env.DB.prepare(
    "SELECT d.id, d.judul, d.tenggat FROM kons_dokumen d JOIN ikuti i ON i.akun_id = ? AND i.jenis = 'regulasi' AND i.ref = 'kons:' || d.id WHERE d.status = 'terbit' AND d.tenggat IS NOT NULL ORDER BY d.tenggat LIMIT 100").bind(akun.id).all()).results, true);
}

// Untuk kalender.ics: SEMUA dokumen terbit bertenggat. Dipanggil worker.js hanya sesudah sesi atau token ics sah (akun aktif); bukan rute publik.
export async function konsTenggatIcs(env) {
  return tanpaTabel(async () => (await env.DB.prepare(
    "SELECT id, judul, instansi, tenggat, sumber_url, COALESCE(diubah, dibuat) AS waktu FROM kons_dokumen WHERE status = 'terbit' AND tenggat IS NOT NULL ORDER BY tenggat, id LIMIT 300").all()).results, true);
}

/* ========================= Gelombang 4, fitur 85 (migrasi 0047): sikap resmi METI ========================= */
// Dua kunci ditegakkan trigger (0047): admin atau super memasukkan, pengurus atau super BUKAN pembuat menyetujui dan mencabut. Hanya ringkasan; berkas naskah tetap lewat rute naskah.
// Baca ("B sah"): semua yang masuk melihat sikap berstatus berlaku dan diganti (dicabut bila riwayat) YANG naskahnya masih 'disahkan'; naskah ditarik = sikap hilang dari tampilan.
// Staf (pengurus, admin, super) melihat juga draf dan sikap dengan naskah yang tidak lagi sah (ditandai naskah_sah: false).
export const STATUS_SIKAP = ["draf", "berlaku", "diganti", "dicabut"];
const STAF_SIKAP = ["pengurus", "admin", "super"];
const RE_ISU = /^[a-z0-9_-]{1,60}$/, RE_REF_SIKAP = /^sk-\d{1,20}$/, RE_REF_NASKAH = /^nk-\d{1,20}$/;
const SIKAP_PILIH = `s.ref, s.isu, s.judul, s.pernyataan, s.berlaku_dari, s.tinjau_ulang, s.status, s.regulasi_ref, s.konsultasi_id, s.disetujui_pada, s.dibuat, s.diubah,
  CASE WHEN s.status = 'dicabut' THEN s.alasan_cabut END AS alasan_cabut, n.ref AS naskah_ref, n.judul AS naskah_judul, n.jenis AS naskah_jenis, (n.status = 'disahkan') AS naskah_sah, g.ref AS menggantikan_ref`;
const SIKAP_DARI = "FROM sikap_meti s JOIN naskah n ON n.id = s.naskah_id LEFT JOIN sikap_meti g ON g.id = s.menggantikan";
const bentukSikap = (x) => ({ ...x, naskah_sah: !!x.naskah_sah });

// opsi: { isu, status ('draf'|'berlaku'|'diganti'|'dicabut'|'semua'; hanya staf), riwayat (memuat dicabut) }
export async function sikapDaftar(env, akun, { isu = null, status = null, riwayat = false } = {}) {
  gDaftar(akun, "sikap_meti", "baca");
  if (isu !== null && !RE_ISU.test(isu)) throw salah("isu tidak sah");
  if (status !== null && status !== "semua" && !STATUS_SIKAP.includes(status)) throw salah("status tidak sah");
  const staf = STAF_SIKAP.includes(akun.peran);
  const boleh_ = staf ? (status === "semua" ? STATUS_SIKAP : status ? [status] : ["berlaku", "diganti"]) : riwayat ? ["berlaku", "diganti", "dicabut"] : ["berlaku", "diganti"];
  return tanpaTabel(async () => (await env.DB.prepare(
    `SELECT ${SIKAP_PILIH} ${SIKAP_DARI} WHERE s.status IN (${boleh_.map(() => "?").join(",")}) AND (? IS NULL OR s.isu = ?)${staf ? "" : " AND n.status = 'disahkan'"} ORDER BY s.isu, s.berlaku_dari DESC, s.id DESC LIMIT 300`)
    .bind(...boleh_, isu, isu).all()).results.map(bentukSikap));
}

// Satu sikap + rantai versinya (yang digantikan dan penggantinya, urut berlaku_dari). null = tidak ada atau tidak boleh dilihat peminta (404 seragam).
export async function sikapBaca(env, akun, ref, { riwayat = false } = {}) {
  gDaftar(akun, "sikap_meti", "baca");
  if (!RE_REF_SIKAP.test(String(ref))) throw salah("ref tidak sah");
  const staf = STAF_SIKAP.includes(akun.peran);
  return tanpaTabel(async () => {
    const s = await env.DB.prepare(`SELECT ${SIKAP_PILIH}, s.id ${SIKAP_DARI} WHERE s.ref = ?`).bind(ref).first();
    if (!s || (!staf && (s.status === "draf" || !s.naskah_sah || (s.status === "dicabut" && !riwayat)))) return null;
    const [mundur, maju] = await env.DB.batch([
      env.DB.prepare("WITH RECURSIVE r(id, d) AS (SELECT menggantikan, 1 FROM sikap_meti WHERE id = ? AND menggantikan IS NOT NULL UNION ALL SELECT s.menggantikan, r.d + 1 FROM sikap_meti s JOIN r ON s.id = r.id WHERE s.menggantikan IS NOT NULL AND r.d < 20) SELECT s.ref, s.judul, s.status, s.berlaku_dari FROM sikap_meti s JOIN r ON s.id = r.id JOIN naskah n ON n.id = s.naskah_id WHERE ? = 1 OR (s.status <> 'draf' AND n.status = 'disahkan' AND (s.status <> 'dicabut' OR ? = 1))").bind(s.id, staf ? 1 : 0, riwayat ? 1 : 0),
      env.DB.prepare("WITH RECURSIVE r(id, d) AS (SELECT id, 1 FROM sikap_meti WHERE menggantikan = ? UNION ALL SELECT s.id, r.d + 1 FROM sikap_meti s JOIN r ON s.menggantikan = r.id WHERE r.d < 20) SELECT s.ref, s.judul, s.status, s.berlaku_dari FROM sikap_meti s JOIN r ON s.id = r.id JOIN naskah n ON n.id = s.naskah_id WHERE ? = 1 OR (s.status <> 'draf' AND n.status = 'disahkan' AND (s.status <> 'dicabut' OR ? = 1))").bind(s.id, staf ? 1 : 0, riwayat ? 1 : 0),
    ]);
    const lihat = () => true; // penyaringan non-staf ada di kueri rekursif (draf, naskah tak sah, dicabut tanpa riwayat tidak pernah keluar)
    const versi = [...mundur.results, { ref: s.ref, judul: s.judul, status: s.status, berlaku_dari: s.berlaku_dari, ini: true }, ...maju.results].filter(lihat).sort((a, b) => (a.berlaku_dari < b.berlaku_dari ? -1 : a.berlaku_dari > b.berlaku_dari ? 1 : 0));
    const { id, ...tanpaId } = s; void id;
    return { ...bentukSikap(tanpaId), versi };
  });
}

// d (sudah divalidasi rute): { isu, judul, pernyataan, naskah_ref, regulasi_ref?, konsultasi_id?, berlaku_dari, tinjau_ulang?, menggantikan_ref? }. Admin atau super. Hasil { ref }.
// ref baru dihitung di sini (server). Trigger menolak naskah tak sah, penggantian atas sikap yang tidak berlaku, dan penerus ganda.
export async function sikapSimpan(env, akun, d, ref = null) {
  gDaftar(akun, "sikap_meti", ref ? "ubah" : "tambah");
  if (!RE_ISU.test(String(d?.isu)) || !RE_REF_NASKAH.test(String(d?.naskah_ref)) || !tglSah(d?.berlaku_dari)) throw salah("sikap tidak sah");
  if (typeof d.judul !== "string" || d.judul.length < 5 || d.judul.length > 200 || typeof d.pernyataan !== "string" || d.pernyataan.length < 20 || d.pernyataan.length > 600) throw salah("sikap tidak sah");
  if (d.tinjau_ulang != null && (!tglSah(d.tinjau_ulang) || d.tinjau_ulang < d.berlaku_dari)) throw salah("tinjau ulang tidak sah");
  if (d.regulasi_ref != null && !/^[A-Za-z0-9_.:-]{1,80}$/.test(String(d.regulasi_ref))) throw salah("regulasi tidak sah");
  if (d.konsultasi_id != null && !/^[a-z0-9-]{2,60}$/.test(String(d.konsultasi_id))) throw salah("konsultasi tidak sah");
  if (d.menggantikan_ref != null && !RE_REF_SIKAP.test(String(d.menggantikan_ref))) throw salah("penggantian tidak sah");
  if (ref !== null && !RE_REF_SIKAP.test(String(ref))) throw salah("ref tidak sah");
  return tanpaTabel(async () => {
    const nk = await env.DB.prepare("SELECT id FROM naskah WHERE ref = ?").bind(d.naskah_ref).first();
    if (!nk) throw salah("naskah tidak ada");
    const gt = d.menggantikan_ref ? await env.DB.prepare("SELECT id FROM sikap_meti WHERE ref = ?").bind(d.menggantikan_ref).first() : null;
    if (d.menggantikan_ref && !gt) throw salah("sikap yang digantikan tidak ada");
    try {
      if (ref === null) {
        const baru = "sk-" + Date.now() + String(Math.floor(Math.random() * 1000)).padStart(3, "0");
        await env.DB.batch([
          env.DB.prepare("INSERT INTO sikap_meti (ref, isu, judul, pernyataan, naskah_id, regulasi_ref, konsultasi_id, berlaku_dari, tinjau_ulang, menggantikan, oleh) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
            .bind(baru, d.isu, d.judul, d.pernyataan, nk.id, d.regulasi_ref ?? null, d.konsultasi_id ?? null, d.berlaku_dari, d.tinjau_ulang ?? null, gt?.id ?? null, akun.id),
          env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, 'tambah', 'sikap_meti', ?, ?)").bind(akun.id, akun.peran, baru, JSON.stringify({ ringkas: `sikap draf isu ${d.isu}` })),
        ]);
        return { ref: baru };
      }
      const [u] = await env.DB.batch([
        env.DB.prepare("UPDATE sikap_meti SET isu = ?, judul = ?, pernyataan = ?, naskah_id = ?, regulasi_ref = ?, konsultasi_id = ?, berlaku_dari = ?, tinjau_ulang = ?, menggantikan = ?, diubah = MAX(unixepoch(), COALESCE(diubah, 0) + 1) WHERE ref = ? AND status = 'draf'")
          .bind(d.isu, d.judul, d.pernyataan, nk.id, d.regulasi_ref ?? null, d.konsultasi_id ?? null, d.berlaku_dari, d.tinjau_ulang ?? null, gt?.id ?? null, ref),
        jejakOrgA(env, akun, "ubah", "sikap_meti", ref, "ubah draf sikap"),
        // penyunting tercatat (0051): ia tidak boleh mengesahkan draf ini; changes() > 0 = jejak di atas terisi = UPDATE benar mengubah baris
        env.DB.prepare("INSERT OR IGNORE INTO sikap_penyunting (sikap_id, oleh) SELECT id, ? FROM sikap_meti WHERE ref = ? AND changes() > 0").bind(akun.id, ref),
      ]);
      return u.meta.changes ? { ref } : null; // null = bukan draf atau tidak ada
    } catch (e) { throw terjemah(e); }
  });
}

// pengurus atau super yang BUKAN pembuat dan BUKAN penyunting draf itu (trigger 0051 penjaga akhir). `diubah` = stempel draf yang dilihat pengesah (null bila belum pernah disunting);
// bila draf disunting sesudahnya, stempel berbeda = { ubah: 0, basi: true } (rute 409) dan pengesah harus membaca ulang. { ubah } 0 = bukan draf.
export async function sikapSetujui(env, akun, ref, diubah) {
  gDaftar(akun, "sikap_meti", "baca");
  gerbangAdm(akun, ["pengurus", "super"]);
  if (!RE_REF_SIKAP.test(String(ref))) throw salah("ref tidak sah");
  if (diubah !== null && !Number.isInteger(diubah)) throw salah("stempel diubah wajib (angka atau null)");
  return tanpaTabel(async () => {
    const s = await env.DB.prepare("SELECT s.id, s.oleh, s.status, s.diubah, EXISTS (SELECT 1 FROM sikap_penyunting x WHERE x.sikap_id = s.id AND x.oleh = ?) AS penyunting FROM sikap_meti s WHERE s.ref = ?").bind(akun.id, ref).first();
    if (!s) throw mk("tidak_ditemukan", 404, "sikap tidak ada");
    if (s.oleh === akun.id || s.penyunting) throw tolak("sikap: pengesah tidak boleh pembuat atau penyunting sikap itu");
    if ((s.diubah ?? null) !== diubah) return { ubah: 0, basi: true };
    try {
      const [u] = await env.DB.batch([
        env.DB.prepare("UPDATE sikap_meti SET status = 'berlaku', disetujui_oleh = ?, disetujui_pada = unixepoch(), diubah = unixepoch() WHERE ref = ? AND status = 'draf' AND diubah IS ?").bind(akun.id, ref, diubah),
        jejakOrgA(env, akun, "tinjau", "sikap_meti", ref, "setujui sikap"),
      ]);
      return { ubah: u.meta.changes ? 1 : 0 };
    } catch (e) { throw terjemah(e); }
  });
}

// Cabut sikap yang berlaku, alasan 5..500 wajib. pengurus atau super. { ubah } 0 = bukan berlaku.
export async function sikapCabut(env, akun, ref, alasan) {
  gDaftar(akun, "sikap_meti", "baca");
  gerbangAdm(akun, ["pengurus", "super"]);
  if (!RE_REF_SIKAP.test(String(ref))) throw salah("ref tidak sah");
  const a = typeof alasan === "string" ? alasan.trim() : "";
  if (a.length < 5 || a.length > 500) throw salah("alasan wajib 5 sampai 500 karakter");
  return tanpaTabel(async () => {
    try {
      const [u] = await env.DB.batch([
        env.DB.prepare("UPDATE sikap_meti SET status = 'dicabut', alasan_cabut = ?, diubah = unixepoch() WHERE ref = ? AND status = 'berlaku'").bind(a, ref),
        jejakOrgA(env, akun, "cabut", "sikap_meti", ref, "cabut sikap"),
      ]);
      return { ubah: u.meta.changes ? 1 : 0 };
    } catch (e) { throw terjemah(e); }
  });
}

/* ========================= Gelombang 5, fitur 80 (migrasi 0048): Klub Pembeli Hijau ========================= */
// Keanggotaan per ORGANISASI; yang mendaftar harus punya hak organisasi (orgBerhak: pemilik atau pengelola). Tanpa transaksi, harga, atau kontrak.
// Agregat dihitung di SINI dengan supresi (public/inti/anon.js, K_ANON_KLUB = 3): sel (provinsi, tahun mulai) dengan 0 < pembeli < 3 tidak diberi angka, komplementer, total disembunyikan bila tak aman.
// Nama organisasi hanya keluar bila baris klub aktifnya tampil_nama = 1. Versi syarat 0 = draf (Q-04).
export const SYARAT_KLUB_VERSI = 0;
const KLUB_ADM = ["admin", "super"];
const KLUB_PEMBELI_SQL = `SELECT p.id, p.prov, p.tahun_mulai, p.mwh_tahun, MIN(k.organisasi_id) AS org
  FROM permintaan_hijau p
  JOIN (SELECT akun_id, organisasi_id FROM org_anggota WHERE status = 'aktif' UNION SELECT akun_id, organisasi_id FROM klub_anggota WHERE status = 'aktif') m ON m.akun_id = p.akun_id
  JOIN klub_anggota k ON k.organisasi_id = m.organisasi_id AND k.status = 'aktif'
  WHERE p.status = 'disetujui' GROUP BY p.id`;

// Daftar gabung: d = { tampilNama: boolean, setuju: true }. Hasil { id } | { tanpaHak: true } | { sudah: true } (sudah menunggu atau aktif).
export async function klubGabung(env, akun, oid, d) {
  gDaftar(akun, "klub_anggota", "tambah");
  sahOid(oid);
  if (d?.setuju !== true || typeof d.tampilNama !== "boolean") throw salah("persetujuan syarat wajib");
  return tanpaTabel(async () => {
    if (!(await orgBerhak(env, akun.id, oid))) return { tanpaHak: true };
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("INSERT INTO klub_anggota (organisasi_id, akun_id, tampil_nama, syarat_versi) VALUES (?, ?, ?, ?)").bind(oid, akun.id, d.tampilNama ? 1 : 0, SYARAT_KLUB_VERSI),
        jejakOrgA(env, akun, "gabung", "klub_anggota", oid, "gabung klub (menunggu)"),
      ]);
      return { id: r.meta.last_row_id };
    } catch (e) {
      if (/UNIQUE/i.test(String(e?.message ?? e) + String(e?.cause?.message ?? ""))) return { sudah: true };
      throw terjemah(e);
    }
  });
}

// Keluar kapan saja (menunggu atau aktif). Hanya pemilik atau pengelola organisasi itu. { ubah } 0 = tidak ada baris hidup.
export async function klubKeluar(env, akun, oid) {
  gDaftar(akun, "klub_anggota", "tambah");
  sahOid(oid);
  return tanpaTabel(async () => {
    if (!(await orgBerhak(env, akun.id, oid))) return { tanpaHak: true };
    const [r] = await env.DB.batch([
      env.DB.prepare("UPDATE klub_anggota SET status = 'keluar' WHERE organisasi_id = ? AND status IN ('menunggu','aktif')").bind(oid),
      jejakOrgA(env, akun, "cabut", "klub_anggota", oid, "keluar klub"),
    ]);
    return { ubah: r.meta.changes };
  });
}

// Status klub untuk organisasi yang bisa diurus akun ini: baris terakhir tiap organisasi. Tanpa akun_id.
export async function klubSaya(env, akun) {
  gDaftar(akun, "klub_anggota", "baca");
  return tanpaTabel(async () => {
    const baris = (await env.DB.prepare(`SELECT k.organisasi_id, k.status, k.tampil_nama, k.syarat_versi, k.alasan, k.dibuat FROM klub_anggota k
      WHERE k.organisasi_id IN (SELECT organisasi_id FROM (${ORG_HAK_SQL})) AND k.id = (SELECT MAX(id) FROM klub_anggota x WHERE x.organisasi_id = k.organisasi_id) ORDER BY k.organisasi_id LIMIT 50`).bind(akun.id, akun.id).all()).results;
    const orgs = (await env.DB.prepare(`SELECT organisasi_id FROM (${ORG_HAK_SQL}) ORDER BY organisasi_id LIMIT 50`).bind(akun.id, akun.id).all()).results.map((x) => x.organisasi_id);
    return { syarat_versi: SYARAT_KLUB_VERSI, organisasi: orgs, baris: baris.map((b) => ({ ...b, tampil_nama: !!b.tampil_nama, alasan: b.status === "ditolak" ? b.alasan : null })) };
  });
}

// Agregat bagi anggota klub aktif (organisasi yang bisa diurus akun ini punya baris aktif) dan admin, super. Selain itu 403.
// Sel = (prov, tahun_mulai) dari permintaan_hijau disetujui milik anggota organisasi klub aktif; pembeli = organisasi unik (satu permintaan dihitung ke satu organisasi).
export async function klubAgregat(env, akun) {
  gDaftar(akun, "klub_agregat", "baca");
  return tanpaTabel(async () => {
    if (!KLUB_ADM.includes(akun.peran)) {
      const ok = await env.DB.prepare(`SELECT 1 AS x FROM klub_anggota WHERE status = 'aktif' AND organisasi_id IN (SELECT organisasi_id FROM (${ORG_HAK_SQL})) LIMIT 1`).bind(akun.id, akun.id).first();
      if (!ok) throw tolak("klub: bukan anggota klub aktif");
    }
    const [sel, nama, cacah, tot] = await env.DB.batch([
      env.DB.prepare(`SELECT prov, tahun_mulai, COUNT(DISTINCT org) AS n, SUM(mwh_tahun) AS mwh FROM (${KLUB_PEMBELI_SQL}) GROUP BY prov, tahun_mulai ORDER BY prov, tahun_mulai LIMIT 500`),
      env.DB.prepare("SELECT organisasi_id FROM klub_anggota WHERE status = 'aktif' AND tampil_nama = 1 ORDER BY organisasi_id LIMIT 500"),
      env.DB.prepare("SELECT COUNT(*) AS n FROM klub_anggota WHERE status = 'aktif'"),
      env.DB.prepare(`SELECT COUNT(DISTINCT org) AS n FROM (${KLUB_PEMBELI_SQL})`),
    ]);
    const n = sel.results.map((x) => x.n), mwh = sel.results.map((x) => x.mwh);
    const h = tekan(n, mwh, K_ANON_KLUB);
    return {
      k: K_ANON_KLUB, anggota_klub: tekanAngka(cacah.results[0].n, K_ANON_KLUB),
      sel: sel.results.map((x, i) => (h.sel[i].tampil ? { prov: x.prov, tahun_mulai: x.tahun_mulai, pembeli: x.n, mwh_tahun: x.mwh, tekan: false } : { prov: x.prov, tahun_mulai: x.tahun_mulai, pembeli: null, mwh_tahun: null, tekan: true })),
      // total (pembeli unik lintas sel dan MWh) hanya bila supresi sel aman; selain itu disembunyikan supaya selisih tidak membuka sel.
      total: h.totalTampil ? { pembeli: tot.results[0].n, mwh_tahun: h.total } : null,
      anggota: nama.results.map((x) => x.organisasi_id),
    };
  });
}

export async function klubAntrean(env, akun, status = "menunggu") {
  gDaftar(akun, "klub_anggota", "ubah");
  if (!["menunggu", "aktif", "ditolak", "keluar"].includes(status)) throw salah("status tidak sah");
  return tanpaTabel(async () => (await env.DB.prepare(
    `SELECT k.id, k.organisasi_id, a.nama AS pendaftar, k.status, k.tampil_nama, k.syarat_versi, k.alasan, k.dibuat, k.diputus_pada
     FROM klub_anggota k JOIN akun a ON a.id = k.akun_id WHERE k.status = ? ORDER BY k.id DESC LIMIT 200`).bind(status).all()).results.map((x) => ({ ...x, tampil_nama: !!x.tampil_nama })));
}

// aksi: setujui (menunggu -> aktif) | tolak (menunggu -> ditolak, alasan wajib) | cabut (aktif -> keluar, alasan opsional). { ubah } 0 = status tidak cocok (rute 409).
export async function klubPutus(env, akun, id, aksi, d = {}) {
  gDaftar(akun, "klub_anggota", "ubah");
  if (!RE_ID.test(String(id)) || !["setujui", "tolak", "cabut"].includes(aksi)) throw salah("aksi tidak sah");
  const alasan = typeof d.alasan === "string" && d.alasan.trim() ? d.alasan.trim() : null;
  if (alasan !== null && (alasan.length < 3 || alasan.length > 500)) throw salah("alasan 3 sampai 500 karakter");
  if (aksi === "tolak" && alasan === null) throw salah("alasan wajib");
  const dasar = "diputus_oleh = ?, diputus_pada = unixepoch()";
  const [sql, bind] = aksi === "setujui" ? [`UPDATE klub_anggota SET status = 'aktif', ${dasar} WHERE id = ? AND status = 'menunggu'`, [akun.id, Number(id)]]
    : aksi === "tolak" ? [`UPDATE klub_anggota SET status = 'ditolak', alasan = ?, ${dasar} WHERE id = ? AND status = 'menunggu'`, [alasan, akun.id, Number(id)]]
    : [`UPDATE klub_anggota SET status = 'keluar', alasan = ?, ${dasar} WHERE id = ? AND status = 'aktif'`, [alasan, akun.id, Number(id)]];
  return tanpaTabel(async () => {
    try {
      const [r] = await env.DB.batch([env.DB.prepare(sql).bind(...bind), jejakOrgA(env, akun, aksi === "cabut" ? "cabut" : "tinjau", "klub_anggota", id, `klub ${aksi}`)]);
      return { ubah: r.meta.changes };
    } catch (e) { throw terjemah(e); }
  });
}

/* ========================= Gelombang 5, fitur 91: beranda per peran (tanpa tabel baru) ========================= */
// Satu respons ringkas per peran. SERVER memutuskan kunci mana yang ada: peran lain tidak pernah menerima hitungan yang bukan haknya (anggota tidak melihat antrean admin).
// Hanya COUNT dan baris kecil yang sudah ada penghitungnya; tanpa pemindaian tabel besar. Modul tanpa data tidak disertakan oleh layar (kunci tetap ada = peran berhak).
// Kunci per peran (BERANDA_KUNCI) dijaga uji tests/e2e/beranda-saya.test.mjs.
export const BERANDA_KUNCI = {
  anggota: ["peran", "kta", "tenggat", "perkenalan_masuk", "org"],
  kurator: ["peran", "kta", "tenggat", "perkenalan_masuk", "org", "antrean"],
  pengurus: ["peran", "kta", "tenggat", "perkenalan_masuk", "org", "antrean", "statistik"],
  wilayah: ["peran", "kta", "tenggat", "perkenalan_masuk", "org", "antrean", "statistik"],
  admin: ["peran", "kta", "tenggat", "perkenalan_masuk", "org", "antrean", "statistik"],
  super: ["peran", "kta", "tenggat", "perkenalan_masuk", "org", "antrean", "statistik"],
};
const hn = (env, sql, ...b) => hitungSatu(env, sql, ...b);

export async function berandaSaya(env, akun, kini_ = Date.now()) {
  gerbangMasuk(akun);
  const peran = akun.peran, o = { peran };
  const hari = wibTgl(kini_), h14 = wibTgl(kini_ + 14 * 86400e3);
  const prov = peran === "wilayah" ? akun.cakupan_prov ?? null : null;
  const [kta, tenggat, masuk, org, antrean, aktif] = await Promise.all([
    tanpaTabel(async () => (await env.DB.prepare("SELECT jenis, status, berlaku_sampai FROM kta WHERE akun_id = ? ORDER BY id DESC LIMIT 1").bind(akun.id).first()) ?? null, true),
    konsTenggatDaftar(env, akun, { dari: hari, sampai: h14 }, kini_).then((r) => r ?? []),
    tanpaTabel(() => hn(env, "SELECT COUNT(*) AS n FROM perkenalan WHERE target_akun = ? AND status = 'menunggu_target'", akun.id), true).then((n) => n ?? 0),
    tanpaTabel(async () => (await env.DB.prepare("SELECT organisasi_id, peran_org, status FROM org_anggota WHERE akun_id = ? AND status IN ('aktif','tertahan') ORDER BY organisasi_id LIMIT 10").bind(akun.id).all()).results, true).then((r) => r ?? []),
    antreanBeranda(env, akun, prov),
    ["pengurus", "wilayah", "admin", "super"].includes(peran)
      ? tanpaTabel(() => hn(env, "SELECT COUNT(*) AS n FROM kta k LEFT JOIN profil p ON p.akun_id = k.akun_id WHERE k.status = 'aktif' AND (k.berlaku_sampai IS NULL OR k.berlaku_sampai >= ?) AND (? IS NULL OR p.kode_prov = ?)", hari, prov, prov), true)
      : null,
  ]);
  o.kta = kta;
  o.tenggat = tenggat.slice(0, 3).map(({ id, judul, tenggat: t, sisa, kelas }) => ({ id, judul, tenggat: t, sisa, kelas }));
  o.perkenalan_masuk = masuk;
  o.org = org;
  if (antrean) o.antrean = antrean;
  // statistik ringkas = satu angka (aktif) dengan supresi sel kecil; rinciannya hanya lewat /api/admin/keanggotaan/statistik
  if (peran !== "anggota" && peran !== "kurator") o.statistik = { aktif: aktif === null || (peran === "wilayah" && !prov) ? null : tekanAngka(aktif, K_ANON_STAT) };
  return o;
}

// Antrean menurut peran: kurator hanya koreksi; pengurus pendaftaran, perkenalan, naskah menunggu; wilayah ajuan provinsinya; admin dan super semuanya.
async function antreanBeranda(env, akun, prov) {
  const peran = akun.peran;
  if (peran === "anggota") return null;
  const q = {
    koreksi: () => hn(env, "SELECT COUNT(*) AS n FROM koreksi_usul WHERE status = 'baru'"),
    pendaftar: () => hn(env, "SELECT COUNT(*) AS n FROM pendaftaran WHERE status = 'menunggu'"),
    perkenalan: () => hn(env, "SELECT COUNT(*) AS n FROM perkenalan WHERE status IN ('baru','ditinjau','disetujui_target','diteruskan')"),
    naskah: () => hn(env, "SELECT COUNT(*) AS n FROM naskah WHERE status = 'menunggu'"),
    ajuan_wilayah: () => (prov ? hn(env, "SELECT COUNT(*) AS n FROM wilayah_ajuan WHERE status = 'baru' AND kode_prov = ?", prov) : 0),
    klub: () => hn(env, "SELECT COUNT(*) AS n FROM klub_anggota WHERE status = 'menunggu'"),
    portal: () => hn(env, "SELECT (SELECT COUNT(*) FROM org_klaim WHERE status = 'baru') + (SELECT COUNT(*) FROM org_ajuan WHERE status = 'baru') AS n"),
  };
  const pilih = { kurator: ["koreksi"], pengurus: ["pendaftar", "perkenalan", "naskah"], wilayah: ["ajuan_wilayah"], admin: ["koreksi", "pendaftar", "perkenalan", "naskah", "klub", "portal"], super: ["koreksi", "pendaftar", "perkenalan", "naskah", "klub", "portal"] }[peran] ?? [];
  const hasil = await Promise.all(pilih.map((k) => tanpaTabel(q[k], true).then((n) => [k, n ?? 0])));
  return Object.fromEntries(hasil);
}

/* ========================= Gelombang 5, fitur 94 (tur) dan 100 (apa yang baru), migrasi 0049 ========================= */
// Tur dan penanda "sudah dilihat" adalah preferensi pribadi (pola ikuti): milik sendiri, tanpa jejak. Catatan rilis ditulis admin atau super; draf tidak terlihat selain mereka.
// tautan hanya jalur dalam situs (SQL 0049 menjaga; fungsi ini menolak lebih dulu supaya galatnya 422, bukan 500).
export const JENIS_RILIS = ["fitur", "data", "dokumen"];
const RE_TAUTAN = /^\/[a-z0-9/_#?=&.-]{1,198}$/, RE_TUR = /^[a-z0-9_-]{1,30}$/;
const RILIS_ADM = ["admin", "super"];

// Jalur tur yang boleh diikuti akun ini: dasar (semua), organisasi (pemilik atau pengelola organisasi), pengurus, admin (admin dan super).
export async function turJalur(env, akun) {
  gerbangMasuk(akun);
  const j = ["dasar"];
  if ((await orgKlaimSetuju(env, akun))?.length) j.push("organisasi");
  if (akun.peran === "pengurus") j.push("pengurus");
  if (RILIS_ADM.includes(akun.peran)) j.push("admin");
  return j;
}

// Hasil tur akun ini: { tur: { versi, hasil } }. Versi terbaru dari berkas teks ditentukan rute; selesai bila versi tersimpan >= versi terbaru.
export async function turAmbil(env, akun) {
  gDaftar(akun, "tur_selesai", "baca");
  return tanpaTabel(async () => Object.fromEntries((await env.DB.prepare("SELECT tur, versi, hasil FROM tur_selesai WHERE akun_id = ?").bind(akun.id).all()).results.map((x) => [x.tur, { versi: x.versi, hasil: x.hasil }])), true).then((r) => r ?? {});
}

// UPSERT satu baris milik sendiri; versi lebih rendah tidak menimpa yang lebih tinggi. Hasil { ok } | { tolak: "bukan_jalur" }.
export async function turSelesai(env, akun, tur, versi, hasil) {
  gDaftar(akun, "tur_selesai", "tambah");
  if (!RE_TUR.test(String(tur)) || !Number.isInteger(versi) || versi < 1 || versi > 1000 || !["selesai", "lewati"].includes(hasil)) throw salah("tur tidak sah");
  if (!(await turJalur(env, akun)).includes(tur)) return { tolak: "bukan_jalur" };
  return tanpaTabel(async () => {
    await env.DB.prepare("INSERT INTO tur_selesai (akun_id, tur, versi, hasil) VALUES (?, ?, ?, ?) ON CONFLICT (akun_id, tur) DO UPDATE SET versi = excluded.versi, hasil = excluded.hasil, waktu = unixepoch() WHERE excluded.versi >= tur_selesai.versi")
      .bind(akun.id, tur, versi, hasil).run();
    return { ok: true };
  });
}

// Catatan rilis. Non-admin: hanya terbit; admin dan super: juga draf bila status diminta ('draf' | 'semua'). { baris, jumlah_baru } (jumlah_baru = terbit sesudah baru_lihat, maks 99).
export async function rilisDaftar(env, akun, { status = null, sejak = null } = {}) {
  gDaftar(akun, "rilis_catatan", "baca");
  if (status !== null && !["terbit", "draf", "semua"].includes(status)) throw salah("status tidak sah");
  if (sejak !== null && !(Number.isInteger(sejak) && sejak >= 0)) throw salah("sejak tidak sah");
  const adm = RILIS_ADM.includes(akun.peran);
  const st = adm && status === "draf" ? ["draf"] : adm && status === "semua" ? ["draf", "terbit"] : ["terbit"];
  return tanpaTabel(async () => {
    const lihat = (await env.DB.prepare("SELECT waktu FROM baru_lihat WHERE akun_id = ?").bind(akun.id).first())?.waktu ?? 0;
    const baris = (await env.DB.prepare(`SELECT id, jenis, judul, isi, tautan, judul_en, isi_en, status, terbit_pada, dibuat FROM rilis_catatan WHERE status IN (${st.map(() => "?").join(",")}) AND COALESCE(terbit_pada, dibuat) > ? ORDER BY COALESCE(terbit_pada, dibuat) DESC, id DESC LIMIT 100`).bind(...st, sejak ?? 0).all()).results;
    const baru = (await env.DB.prepare("SELECT COUNT(*) AS n FROM rilis_catatan WHERE status = 'terbit' AND terbit_pada > ?").bind(lihat).first()).n;
    return { baris: baris.map((b) => ({ ...b, baru: b.status === "terbit" && b.terbit_pada > lihat })), jumlah_baru: Math.min(baru, 99) };
  });
}

// Menandai /baru sudah dilihat (milik sendiri).
export async function baruLihat(env, akun, kini_ = kini()) {
  gDaftar(akun, "baru_lihat", "tambah");
  return tanpaTabel(async () => { await env.DB.prepare("INSERT INTO baru_lihat (akun_id, waktu) VALUES (?, ?) ON CONFLICT (akun_id) DO UPDATE SET waktu = excluded.waktu").bind(akun.id, kini_).run(); return { ok: true }; });
}

// d (sudah divalidasi rute): { jenis, judul, isi, tautan?, judul_en?, isi_en?, terbit: boolean }. id null = baru. admin atau super. Terbit pertama kali mengisi terbit_pada.
export async function rilisSimpan(env, akun, d, id = null) {
  gDaftar(akun, "rilis_catatan", id === null ? "tambah" : "ubah");
  if (!JENIS_RILIS.includes(d?.jenis) || typeof d.judul !== "string" || d.judul.length < 3 || d.judul.length > 120 || typeof d.isi !== "string" || d.isi.length < 1 || d.isi.length > 600) throw salah("catatan tidak sah");
  if (d.tautan != null && (typeof d.tautan !== "string" || !RE_TAUTAN.test(d.tautan) || d.tautan.startsWith("//"))) throw salah("tautan hanya jalur dalam situs");
  if ((d.judul_en == null) !== (d.isi_en == null) || (d.judul_en != null && (d.judul_en.length < 3 || d.judul_en.length > 120 || d.isi_en.length < 1 || d.isi_en.length > 600))) throw salah("judul_en dan isi_en berpasangan");
  if (id !== null && !RE_ID.test(String(id))) throw salah("id tidak sah");
  const st = d.terbit === true ? "terbit" : "draf";
  return tanpaTabel(async () => {
    try {
      if (id === null) {
        const [r] = await env.DB.batch([
          env.DB.prepare("INSERT INTO rilis_catatan (jenis, judul, isi, tautan, judul_en, isi_en, status, oleh, terbit_pada) VALUES (?, ?, ?, ?, ?, ?, ?, ?, CASE WHEN ? = 'terbit' THEN unixepoch() END)")
            .bind(d.jenis, d.judul, d.isi, d.tautan ?? null, d.judul_en ?? null, d.isi_en ?? null, st, akun.id, st),
          env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, 'tambah', 'rilis_catatan', CAST(last_insert_rowid() AS TEXT), ?)").bind(akun.id, akun.peran, JSON.stringify({ ringkas: `catatan rilis ${st}` })),
        ]);
        return { id: r.meta.last_row_id };
      }
      const [u] = await env.DB.batch([
        env.DB.prepare("UPDATE rilis_catatan SET jenis = ?, judul = ?, isi = ?, tautan = ?, judul_en = ?, isi_en = ?, status = ?, terbit_pada = CASE WHEN ? = 'terbit' THEN COALESCE(terbit_pada, unixepoch()) ELSE terbit_pada END WHERE id = ?")
          .bind(d.jenis, d.judul, d.isi, d.tautan ?? null, d.judul_en ?? null, d.isi_en ?? null, st, st, Number(id)),
        jejakOrgA(env, akun, "ubah", "rilis_catatan", id, `catatan rilis ${st}`),
      ]);
      return u.meta.changes ? { id: Number(id) } : null;
    } catch (e) { throw terjemah(e); }
  });
}

export async function rilisHapus(env, akun, id) {
  gDaftar(akun, "rilis_catatan", "hapus");
  if (!RE_ID.test(String(id))) throw salah("id tidak sah");
  return tanpaTabel(async () => {
    const [u] = await env.DB.batch([
      env.DB.prepare("DELETE FROM rilis_catatan WHERE id = ?").bind(Number(id)),
      jejakOrgA(env, akun, "hapus", "rilis_catatan", id, "hapus catatan rilis"),
    ]);
    return { ubah: u.meta.changes };
  });
}
