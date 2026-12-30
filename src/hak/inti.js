// src/hak/inti.js: inti RLS tiruan: jejak, MATRIKS, KLAUSA, boleh, daftar putih tabel/kolom, baca, tulis, gerbang peran, tanpaTabel, sistem (sesi, laju, aktivasi, sapu). Tak mengimpor modul domain. Dipecah dari hak.js (butir 41) tanpa mengubah perilaku; modul lain hanya mengimpor ../hak.js.
import { Galat } from "../util.js";
import { lewatPutus } from "../tahan.js";
export { Galat };
export const mk = (kode, status, alasan) => Object.assign(new Galat(kode, status), { alasan }); // alasan = untuk uji/log, bukan klien
export const tolak = (pesan) => mk("dilarang", 403, pesan);
export const salah = (pesan) => mk("masukan_salah", 422, pesan);
// Siapa boleh mengubah kredensial atau status akun lain: tak pernah diri sendiri; admin hanya akun di bawah admin; admin/super lain hanya oleh super.
export function jagaSasaran(akun, s) {
  if (s.id === akun?.id) throw tolak("tidak pada akun sendiri");
  if (akun?.peran !== "super" && (akun?.peran !== "admin" || s.peran === "admin" || s.peran === "super")) throw tolak("akun admin dan super hanya oleh super");
}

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
//   catatSesi(env, { idHash, akunId, sampai?, ipHash?, sandi?, surel? }) -> sesi + masuk_terakhir + jejak 'masuk' (satu batch); { ok: false } bila akun nonaktif atau sandi/surel berubah
//   bacaSesi(env, idHash)                               -> akun aktif + sampai, atau null (kedaluwarsa/nonaktif)
//   hapusSesi(env, idHash)                              -> jejak 'keluar' + hapus (satu batch)
//   catatLaju(env, kunci, jendela?, kini?)              -> jumlah hit dalam jendela (UPSERT satu tulis)
//   bacaLaju(env, kunci, jendela?, kini?)               -> jumlah hit jendela berjalan, hanya SELECT
//   kurangiLaju(env, kunci, jendela?, kini?)            -> turunkan satu hit (min 0), tanpa jejak
//   periksaTautanAktivasi(env, tokenHash)               -> akun atau null, TANPA menghanguskan (rute memvalidasi sandi dulu)
//   pakaiTautanAktivasi(env, tokenHash, hash, garam, iterasi) -> hangus + sandi + aktif + cabut sesi + jejak, atomik; akun atau null
//   ubahSandi(env, akunId, hash, garam, iterasi, kecualiIdHash?, sandiLama?) -> set sandi, aktifkan, cabut sesi lain, jejak; dengan sandiLama: hanya bila sandi masih itu dan sesi kecualiIdHash masih hidup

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
  akun_totp:       ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T daftar", "T daftar"], // 2 Des 2026 (sisa audit 29): masuk dua langkah TOTP opt-in; milik sendiri semua peran (rahasia terenkripsi, kode pemulihan hash); admin tidak membaca rahasia; mematikan TOTP akun lain hanya lewat rute admin beralasan (jagaSasaran)
  survei_tahunan:  ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T daftar", "T daftar"], // 2 Des 2026 (sisa audit 69): survei anggota tahunan; satu jawaban per akun per tahun, hanya miliknya; tidak ada peran yang membaca jawaban orang lain
  survei_agregat:  ["-", "-", "B", "-", "-", "B", "B"], // 2 Des 2026 (sisa audit 69): agregat survei tahunan (hasil fungsi), sel di bawah 5 ditekan (src/anon.js); pengurus, admin, super
  ganti_surel:     ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T", "T"], // 0075: pengajuan ganti surel; akun hanya miliknya; antrean dan putusan admin, super (dijaga gerbangAdm; admin tak melihat milik super)
  riwayat_masuk:   ["-", "-", "-", "-", "-", "B", "B"], // 0075: riwayat masuk per akun 90 hari; admin, super; akun super hanya super (dijaga fungsi)
  pemberitahuan:   ["-", "B", "B", "B", "B", "B", "B"], // lonceng: hasil fungsi, isi menurut peran dan baris milik sendiri
  suara:             ["-", "T kirim", "T kirim", "T kirim", "T kirim", "T", "T"], // 25 Des 2026 (audit hak): dijaga fungsi di src/hak/; uraian di KPV 1
  pokja:             ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T", "T"], // 25 Des 2026 (audit hak): dijaga fungsi di src/hak/; uraian di KPV 1
  ruang_kerja:       ["-", "T daftar", "T", "T daftar", "T daftar", "T", "T"], // 25 Des 2026 (audit hak): dijaga fungsi di src/hak/; uraian di KPV 1
  setoran:           ["-", "T kirim", "T kirim", "T kirim", "T kirim", "T", "T"], // 25 Des 2026 (audit hak): dijaga fungsi di src/hak/; uraian di KPV 1
  isian:             ["-", "T kirim", "T kirim", "T kirim", "T kirim", "T", "T"], // 0092: isian data berskema; akun hanya usulannya sendiri, isian terbit sampai lewat data yang digabung; admin memutus dan boleh menerbitkan isiannya sendiri (SISTEM-ISIAN I-3)
  sponsor:           ["B", "B", "B", "B", "B", "T", "T"], // 0078: acara, paket, logo sponsor; selain admin hanya yang terbit (disaring fungsi)
  sponsor_minat:     ["-", "-", "-", "-", "-", "T", "T"], // 0078: minat sponsor (data pribadi); tamu mengirim lewat fungsi khusus tanpa hak baca
  iklan:             ["-", "B", "B", "B", "B", "T", "T"], // 0093: iklan; selain admin hanya yang aktif, tanpa tautan tujuan dan tanpa angka tayang atau klik (disaring fungsi di src/hak/iklan.js)
  baca_artikel:      ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T daftar", "T daftar"], // 0093: jumlah dibaca artikel; akun masuk mencatat satu pembacaan miliknya per hari (sidik bergaram, tanpa identitas) dan membaca angka terkumpul
  anggota_basis:     ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T", "T"], // 0081: dijaga fungsi di src/hak/; uraian di KPV 1
  anggota_calon:     ["-", "-", "-", "-", "-", "T", "T"], // 0081: dijaga fungsi di src/hak/; uraian di KPV 1
  anggota_angka:     ["-", "B", "B", "B", "B", "T", "T"], // 0081: dijaga fungsi di src/hak/; uraian di KPV 1
  iuran_tagihan:     ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T", "T"], // 0081: dijaga fungsi di src/hak/; uraian di KPV 1
  manfaat_mitra:     ["-", "B", "B", "B", "B", "T", "T"], // 0081: dijaga fungsi di src/hak/; uraian di KPV 1
  anggota_peran:     ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T", "T"], // 0081: dijaga fungsi di src/hak/; uraian di KPV 1
  calon_pengurus:    ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T", "T"], // 0081: dijaga fungsi di src/hak/; uraian di KPV 1
  arsip:             ["-", "B", "B", "B", "B", "T", "T"], // 0091: arsip dokumen; yang lain hanya melihat sesuai tingkat akses (klausa di src/hak/arsip.js)
  arsip_minta:       ["-", "T kirim", "T kirim", "T kirim", "T kirim", "T", "T"], // 0091: permintaan berkas yang belum tersedia; akun hanya miliknya
  naskah_kebijakan:  ["-", "B", "B", "B", "B", "T", "T"], // 0090: naskah kebijakan; selain admin hanya yang aktif dan izin penulisnya tercatat diberikan (klausa di src/hak/naskah_kebijakan.js)
  kliping:           ["-", "B", "B", "B", "B", "T", "T"], // 0090: kliping media berupa tautan; selain admin hanya yang tayang
  mitra:             ["-", "B", "B", "B", "B", "T", "T"], // 0090: mitra terbit dan hubungan bertampil publik; hubungan internal hanya pengurus dan admin (disaring fungsi di src/hak/mitra.js)
  mitra_masuk:       ["-", "T kirim", "T kirim", "T kirim", "T kirim", "T", "T"], // 0090: permintaan kerja sama masuk (data pribadi); akun hanya mengirim, admin membaca dan menindaklanjuti
  galeri:            ["-", "B", "B", "B", "B", "T", "T"], // 0091: album foto acara; yang lain hanya foto berizin tayang
  unit:              ["-", "B", "B", "B", "B", "T", "T"], // 0082: profil unit (selain admin hanya terbit) dan pimpinan unit; penunjukan hanya admin
  proker:            ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T", "T"], // 0082: program kerja; menulis hanya admin atau pimpinan unit itu, pengesahan hanya admin (dijaga fungsi)
  adart:             ["-", "B", "B", "B", "B", "T", "T"], // 0082: akun biasa hanya versi berlaku; draf, lama, dan catatan pasal pengurus dan admin (dijaga fungsi)
  kewajiban:         ["-", "-", "B", "-", "-", "T", "T"], // 0082: kewajiban organisasi menurut AD/ART
  kalender_gabungan: ["-", "B", "B", "B", "B", "B", "B"], // baca saja; tiap sumber disaring menurut aksesnya
  surat:             ["-", "-", "B", "-", "-", "T", "T"], // 0080: register surat, arsip, templat; pengurus hanya dokumen berakses pengurus yang bukan Rahasia (dijaga fungsi di src/hak/persuratan.js)
  surat_disposisi:   ["-", "-", "T daftar", "-", "-", "T", "T"], // 0080: disposisi; pengurus hanya yang ditujukan kepadanya beserta surat masuknya (termasuk Rahasia)
  halaman_lembaga:   ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T tinjau", "T tinjau"], // 25 Des 2026 (audit hak): dijaga fungsi di src/hak/; uraian di KPV 1
  diskusi:           ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T", "T"], // 25 Des 2026 (audit hak): dijaga fungsi di src/hak/; uraian di KPV 1
  pengumuman:        ["-", "B", "B", "B", "B", "T", "T"], // 25 Des 2026 (audit hak): dijaga fungsi di src/hak/; uraian di KPV 1
  trafik:            ["-", "-", "-", "-", "-", "B", "B"], // 25 Des 2026 (audit hak): dijaga fungsi di src/hak/; uraian di KPV 1
  acara_materi:      ["-", "B", "B", "B", "B", "T", "T"], // 25 Des 2026 (audit hak): dijaga fungsi di src/hak/; uraian di KPV 1
  acara_bayar:       ["-", "T kirim", "T kirim", "T kirim", "T kirim", "T", "T"], // 25 Des 2026 (audit hak): dijaga fungsi di src/hak/; uraian di KPV 1
  direktori_anggota: ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T", "T"], // 25 Des 2026 (audit hak): dijaga fungsi di src/hak/; uraian di KPV 1
  acara_ruang:       ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T", "T"], // 0084: ruang acara; admin membuat, tim menurut haknya (dijaga fungsi di src/hak/ruang_acara.js)
  acara_sponsor:     ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T", "T"], // 0084: sponsor, booth, nilai uang; selain admin hanya tim ber-hak keuangan (dijaga fungsi)
  pengingat:         ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T daftar", "T daftar"], // 0084: pilihan dan tautan kalender milik sendiri, semua peran
  event_usul:        ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T", "T"], // 25 Des 2026 (audit hak): dijaga fungsi di src/hak/; uraian di KPV 1
  kta_anggota:       ["-", "T daftar", "T daftar", "T daftar", "T daftar", "T", "T"], // 25 Des 2026 (audit hak): dijaga fungsi di src/hak/; uraian di KPV 1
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
export const BARIS_SQL = Object.fromEntries(["entitas", "fakta", "ikatan", "akun", "koreksi", "riwayat", "agenda_bukti", "agenda_foto", "agenda_kegiatan", "agenda_dokumen", "berita_meti", "pustaka_unggah", "naskah", "naskah_catatan", "konten_otorisasi", "event_atur", "event_daftar"].map((t) =>
  [t, `SELECT ${KOLOM_BACA[t].join(", ")}${t === "fakta" || t === "koreksi" ? PROV_INDUK : ""} FROM ${t} WHERE id = ?`]));
// Sesi dicabut per akun sasaran: baris hak = { akun_id, peran } (peran akun sasaran menimbang klausa bukan-super).
BARIS_SQL.sesi = "SELECT id AS akun_id, peran FROM akun WHERE id = ?";
const AKSI_JEJAK = { tambah: "tambah", ubah: "ubah", hapus: "hapus", hapus_keras: "hapus-permanen", kirim: "kirim", tinjau: "tinjau", cabut: "cabut" };
export const RE_ID = /^\d{1,12}$/;
export const kini = () => Math.floor(Date.now() / 1000);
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
export function terjemah(e) {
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
    if (data.peran === "admin" && lama?.peran !== "admin") throw tolak("peran admin hanya ditetapkan super");
    if (lama && lama.id === akun.id && data.peran !== undefined && data.peran !== lama.peran) throw tolak("Admin tidak boleh mengubah perannya sendiri");
  }

  if (tabel === "akun" && lama && (p === "admin" || p === "super")) {
    if (server.aktivasi_hash !== undefined || (data.status !== undefined && data.status !== lama.status)) jagaSasaran(pelaku, lama);
    // menurunkan admin lain lalu mengubah kredensialnya = jalan memutar
    if (p === "admin" && lama.id !== akun.id && lama.peran === "admin" && ((data.peran !== undefined && data.peran !== lama.peran) || data.cakupan_prov !== undefined)) throw tolak("akun admin dan super hanya oleh super");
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
  if (tabel === "akun" && aksi === "ubah" && data.status === "nonaktif") stmtAkhir.push(env.DB.prepare("DELETE FROM sesi WHERE akun_id = ?").bind(Number(id)), env.DB.prepare("UPDATE akun SET aktivasi_hash = NULL, aktivasi_sampai = NULL WHERE id = ?").bind(Number(id)), env.DB.prepare("DELETE FROM masuk_tiket WHERE akun_id = ?").bind(Number(id)));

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

  // Tautan reset atau nonaktif menggugurkan pengajuan ganti surel. Di luar batch supaya akun tetap bisa dinonaktifkan sebelum 0075; gugur lebih dulu = gagal ke arah aman.
  if (tabel === "akun" && aksi === "ubah" && (server.aktivasi_hash !== undefined || data.status === "nonaktif")) await batalAjuanSurel(env, Number(id), akun.id);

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

/* ========================= Admin 0010: koreksi_usul, statistik_harian, konten_beranda, daftar jejak ========================= */
// Hasil null = tabel belum ada (migrasi 0010 belum diterapkan); pemanggil membalas 503.
export const ADM_HAK = ["admin", "super"];
export const KURASI_HAK = ["kurator", "admin", "super"]; // koreksi: MATRIKS sel T untuk KR, AD, SA
export const gerbangAdm = (akun, himpunan = ADM_HAK) => { if (!akun || !himpunan.includes(akun.peran)) throw tolak("admin: peran tidak berhak"); };
// lunak=true: pembaca opsional yang boleh turun ke null (tetap dicatat); selebihnya galat keras agar rute membalas 503.
export const tanpaTabel = async (fn, lunak = false) => {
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
export const HALAMAN_ADM = 50;
export const jejakAdm = (env, akun, aksi, tabel, barisId, ringkas) =>
  env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, ?, ?, ?, ?)")
    .bind(akun.id, akun.peran, aksi, tabel, String(barisId).slice(0, 80), JSON.stringify({ ringkas: String(ringkas).slice(0, 300) }));
/* ---------- lingkup admin METI Wilayah (ADMIN-WILAYAH.md) ----------
   Provinsi yang diurus akun: tautan wilayah_akun, atau cakupan_prov untuk peran wilayah. false = bukan admin wilayah. */
export async function kodeWilayah(env, akun) {
  gerbangMasuk(akun);
  const taut = await tanpaTabel(async () => (await env.DB.prepare("SELECT kode_prov FROM wilayah_akun WHERE akun_id = ?").bind(akun.id).first())?.kode_prov);
  return taut ?? ((akun.peran === "wilayah" && akun.cakupan_prov) || false);
}
// Lingkup yang SUDAH dibaca dari D1 untuk objek akun permintaan ini. Fungsi bersama menolak prov yang tidak tercatat di sini.
const LINGKUP = new WeakMap();
export async function lingkupWilayah(env, akun) {
  const kode = await kodeWilayah(env, akun);
  if (!kode) throw tolak("wilayah: akun bukan admin METI Wilayah");
  LINGKUP.set(akun, kode);
  return kode;
}
// prov null = admin pusat (atau himpunan lain); prov terisi = admin wilayah yang lingkupnya sudah terbukti sama.
export const gerbangLingkup = (akun, prov, pusat = gerbangAdm) => {
  if (prov === null) return pusat(akun);
  if (!/^\d{2}$/.test(String(prov)) || !akun || LINGKUP.get(akun) !== prov) throw tolak("wilayah: di luar lingkup provinsi");
};
export const gerbangMasuk = (akun) => { if (!akun || peranEfektif(akun) === "publik") throw tolak("pustaka: wajib masuk"); };

/* ========================================= sistem (tanpa peran) =================================== */
const BATCH = (env, s) => env.DB.batch(s);
export const ip16 = (v) => (v && String(v).length === 16 ? String(v) : null);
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

// Akun tidak nonaktif dan sandi/surelnya belum berubah sejak dibuktikan (null = tidak disyaratkan). Ikat: akunId, sandi, sandi, surel, surel.
export const MASIH_SAMA = "FROM akun WHERE id = ? AND status <> 'nonaktif' AND (? IS NULL OR sandi = ?) AND (? IS NULL OR surel = ?)";

// Pengajuan ganti surel yang masih menunggu gugur saat kredensial akun direset; 0075 belum diterapkan = tak ada yang digugurkan.
const batalAjuanSurel = (env, id, oleh) =>
  env.DB.prepare("UPDATE ganti_surel SET status = 'batal', diputus_pada = ?, diputus_oleh = ? WHERE akun_id = ? AND status = 'baru'").bind(kini(), oleh, id).run()
    .catch((e) => { if (!/no such table/i.test(String(e?.message) + String(e?.cause?.message))) throw e; });

export async function catatSesi(env, { idHash, akunId, sampai, ipHash, info = null, lewat = null, sandi = null, surel = null } = {}) {
  const k = kini();
  const jadi = "EXISTS (SELECT 1 FROM sesi WHERE id_hash = ?)";
  const [s] = await BATCH(env, [
    // sandi/surel = nilai yang dibuktikan pemanggil: reset, ganti surel, atau nonaktif di tengah jalan = tanpa sesi.
    env.DB.prepare(`INSERT INTO sesi (id_hash, akun_id, dibuat, sampai, ip_hash) SELECT ?, id, ?, ?, ? ${MASIH_SAMA}`).bind(idHash, k, sampai ?? k + 14 * 86400, ip16(ipHash), akunId, sandi, sandi, surel, surel),
    env.DB.prepare(`UPDATE akun SET masuk_terakhir = ? WHERE id = ? AND ${jadi}`).bind(k, akunId, idHash),
    env.DB.prepare(`INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ip_hash) SELECT id, peran, 'masuk', ?, CAST(id AS TEXT), ? FROM akun WHERE id = ? AND ${jadi}`).bind(lewat === "google" ? "sesi_google" : "sesi", ip16(ipHash), akunId, idHash),
  ]);
  if (!s.meta.changes) return { ok: false };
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
/** bacaSesi dengan batas waktu dan pemutus arus (src/tahan.js): D1 mati tidak menahan semua permintaan. */
export const bacaSesiTahan = (env, idHash) => lewatPutus(env.DB, () => bacaSesi(env, idHash), { batas: env.D1_BATAS_MS }); // tidak dipasang = 4 detik (tahan.js)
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
  const a = upd.results[0] ?? null;
  if (a) await batalAjuanSurel(env, a.id, a.id); // termasuk yang diajukan sesudah tautan dibuat
  return a;
}

export async function ubahSandi(env, akunId, hash, garam, iterasi, kecualiIdHash = null, sandiLama = null) {
  // Jalur pemilik akun (sandiLama): reset atau cabut sesi yang menyela di antara verifikasi dan tulis membatalkan seluruh batch.
  const syarat = sandiLama ? " AND sandi = ? AND EXISTS (SELECT 1 FROM sesi WHERE id_hash = ? AND akun_id = akun.id)" : "";
  const b = sandiLama ? [sandiLama, kecualiIdHash] : [];
  const boleh_ = `FROM akun WHERE id = ? AND status <> 'nonaktif'${syarat}`;
  const [, , r] = await BATCH(env, [
    env.DB.prepare(`INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id) SELECT id, peran, CASE status WHEN 'menunggu' THEN 'aktivasi' ELSE 'ganti-sandi' END, 'akun', CAST(id AS TEXT) ${boleh_}`).bind(akunId, ...b),
    env.DB.prepare(`DELETE FROM sesi WHERE akun_id = ? AND id_hash <> ? AND EXISTS (SELECT 1 ${boleh_})`).bind(akunId, kecualiIdHash ?? "", akunId, ...b),
    env.DB.prepare("UPDATE akun SET sandi = ?, garam = ?, iterasi = ?, wajib_ganti = 0, aktivasi_hash = NULL, aktivasi_sampai = NULL, " +
      `status = CASE status WHEN 'menunggu' THEN 'aktif' ELSE status END WHERE id = ? AND status <> 'nonaktif'${syarat}`).bind(hash, garam, iterasi, akunId, ...b),
  ]);
  return { ok: r.meta.changes > 0 }; // trigger ikut terhitung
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
  // 0052: tiket langkah kedua kedaluwarsa dan penyiapan TOTP yang tak pernah diaktifkan (lebih dari sehari); tabel belum ada = lewati
  await env.DB.batch([
    env.DB.prepare("DELETE FROM masuk_tiket WHERE sampai < ?").bind(sekarang),
    env.DB.prepare("DELETE FROM akun_totp WHERE aktif = 0 AND dibuat < ?").bind(sekarang - 86400),
  ]).catch(() => {});
  // gelombang 4: undangan organisasi kedaluwarsa (0045) dan perkenalan 30 hari tanpa gerak (0046); tabel belum ada = lewati
  const g4 = { undangan: await orgUndanganSapu(env, sekarang).catch(() => null), perkenalan: await perkenalanSapu(env, sekarang).catch(() => null) };
  const daftar = await pendaftaranSapu(env, sekarang).catch(() => null);
  return { sesi: a.meta.changes, laju: b.meta.changes, tautan: c.meta.changes, daftar, ...g4 };
}

// Retensi: hanya bila pemilik memasang RETENSI_DAFTAR="1" (bawaan mati, belum diputuskan pemilik). Pendaftaran DITOLAK lebih dari 90 hari dihapus permanen bersama objek R2-nya; bukti dan pembayaran ikut lewat ON DELETE CASCADE.
// Catatan bayangan (surel sudah terdaftar, daftar.js) berumur sama, KECUALI yang punya bukti bayar belum ditolak: menyangkut uang, sama dengan
// baris D1 yang tidak pernah disapu. Maksimal 100 baris per sapuan.
export async function pendaftaranSapu(env, sekarang = kini()) {
  const batas = sekarang - 90 * 86400;
  const { results } = env.RETENSI_DAFTAR !== "1" ? { results: [] } : await env.DB.prepare("SELECT id, foto_kunci FROM pendaftaran WHERE status = 'ditolak' AND diputus_pada < ? ORDER BY id LIMIT 100").bind(batas).all();
  let hapus = 0;
  if (results.length) {
    const id = results.map((r) => r.id), tanya = id.map(() => "?").join(",");
    const bukti = (await env.DB.prepare(`SELECT kunci_r2 FROM pendaftaran_bukti WHERE pendaftaran_id IN (${tanya})`).bind(...id).all()).results;
    const kunci = [...results.map((r) => r.foto_kunci), ...bukti.map((r) => r.kunci_r2)].filter(Boolean);
    // R2 dulu: bila gagal, barisnya tetap ada dan dicoba lagi besok (tak ada objek yatim). Tanpa binding R2, baris berberkas dibiarkan.
    if (kunci.length && !env.BERKAS) return { hapus: 0 };
    if (kunci.length) await env.BERKAS.delete(kunci);
    await env.DB.prepare(`DELETE FROM pendaftaran WHERE status = 'ditolak' AND id IN (${tanya})`).bind(...id).run();
    hapus = results.length; // meta.changes D1 ikut menghitung baris cascade
  }
  const lama = (await env.BERKAS?.list?.({ prefix: "daftar/bayangan/", limit: 1000 }))?.objects?.filter((o) => o.uploaded.getTime() / 1000 < batas) ?? [];
  if (lama.length) {
    const tahan = new Set((await env.DB.prepare("SELECT substr(baris_id, 1, 64) AS th FROM jejak WHERE tabel = 'bukti_bayangan' GROUP BY th HAVING SUM(aksi = 'kirim') > SUM(aksi = 'tinjau' AND json_extract(ke, '$.ringkas') LIKE '%tolak%')").all()).results.map((r) => r.th));
    const buang = new Set(lama.map((o) => o.key.slice("daftar/bayangan/".length, -".json".length)).filter((th) => !tahan.has(th)));
    const bukti = (await env.BERKAS.list({ prefix: "daftar/bukti-bayangan/", limit: 1000 })).objects.map((o) => o.key).filter((k) => buang.has(k.split("/")[2]));
    if (bukti.length) await env.BERKAS.delete(bukti);   // berkasnya dulu: bila gagal, catatannya masih ada dan dicoba lagi besok
    if (buang.size) await env.BERKAS.delete([...buang].map((th) => `daftar/bayangan/${th}.json`));
  }
  return { hapus };
}
// Rehash diam-diam ke iterasi lebih tinggi saat masuk: sandi sama, TANPA mencabut sesi atau menyentuh status (dipakai sesi.js).
export async function rehashSandi(env, akunId, hash, garam, iterasi, sandiLama) {
  const r = await env.DB.prepare("UPDATE akun SET sandi = ?, garam = ?, iterasi = ? WHERE id = ? AND status = 'aktif' AND sandi = ?").bind(hash, garam, iterasi, akunId, sandiLama).run();
  return r.meta.changes > 0;
}

/* ========================= Beranda admin + keamanan akun (0025) ========================= */
// Semua hanya admin dan super. Hitungan beranda = COUNT terindeks, satu panggilan; tabel yang belum ada dihitung 0.
export const hitungSatu = (env, sql, ...b) => env.DB.prepare(sql).bind(...b).first().then((r) => r?.n ?? 0)
  .catch((e) => { if (/no such table/i.test(String(e?.message) + String(e?.cause?.message))) return 0; throw e; });

export const ping = async (env) => (await env.DB.prepare("SELECT 1 AS ok").first()).ok === 1;

export const sistem = { cariAkunUntukMasuk, cariAkunGoogle, catatSesi, bacaSesi, akunAktif, icsVersi, hapusSesi, catatLaju, bacaLaju, kurangiLaju, periksaTautanAktivasi, pakaiTautanAktivasi, ubahSandi, rehashSandi, jejakTulis, sapu, ping };

/* ===================== Akademi di akun dan kiriman yang ditinjau (0039_kiriman.sql, F65-205..208) ===================== */
export const gDaftar = (akun, jenis, aksi = "tambah") => { const r = boleh(akun?.peran, aksi, jenis, undefined, akun); if (!r.ok) throw tolak(r.alasan); };
export const KUOTA_PERKENALAN_AKTIF = 3, KUOTA_PERKENALAN_BULAN = 5, MASA_PERKENALAN = 30 * 86400, SIMPAN_PERKENALAN = 365 * 86400;
export const PK_HIDUP = "('baru','ditinjau','menunggu_target','disetujui_target','diteruskan')";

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
