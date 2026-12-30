// hak.js: SATU-SATUNYA pintu D1 (KP D7, KPV 2, DT 5). RLS tiruan: matriks sebagai data, klausa cakupan,
// daftar putih tabel/kolom, nilai selalu .bind(), tiap tulis = batch([tulis, jejak]).
// K15: tidak ada jenis data / klausa / kolom `dummy`.
//
// Butir 41: isi dipecah ke src/hak/inti.js (inti RLS) dan src/hak/<domain>.js. Berkas ini tetap SATU-SATUNYA pintu yang diimpor
// modul lain (`import * as hak from "./hak.js"`): ia hanya mengekspor ulang nama publik yang sama persis. Domain mengimpor
// inti, inti tak mengimpor domain (tanpa siklus). Urutan impor = urutan bagian asli, jadi Object.assign(sistem, ...) tetap berurutan.

export { Galat } from "./hak/inti.js";
export {
  susunJejak, PERAN, MATRIKS, AKSI, selMatriks, lapisBoleh, KLAUSA, peranEfektif, boleh, jenisData, baca, tulis,
  namaAkun, cariAkunUntukMasuk, cariAkunGoogle, catatSesi, bacaSesi, bacaSesiTahan, akunAktif, icsVersi, icsCabut, hapusSesi,
  catatLaju, bacaLaju, kurangiLaju, periksaTautanAktivasi, pakaiTautanAktivasi, ubahSandi, jejakTulis, sapu,
  rehashSandi, ping, sistem, KUOTA_PERKENALAN_AKTIF, KUOTA_PERKENALAN_BULAN, MASA_PERKENALAN, SIMPAN_PERKENALAN,
  perkenalanSapu, orgUndanganSapu
} from "./hak/inti.js";
export {
  AKSI_NASKAH, naskahStatus, kontenStatus
} from "./hak/naskah.js";
export {
  anggotaLog, anggotaCatat
} from "./hak/anggota.js";
export {
  URUT_AKUN, akunDaftarAdmin, akunSasaran, akunSasaranKelola, akunSandiSementara, sandiSementaraLewat, akunGantiSurel, gantiSurelSaya, gantiSurelAjukan,
  gantiSurelAntrean, gantiSurelPutus, akunMatikanTotp, gagalMasukCatat, sapuGagalMasuk, riwayatMasuk, saranNamaSurel, surelUsul
} from "./hak/akun.js";
// lonceng (src/hak/kabar.js) + pengingat acara
import { pemberitahuan as kabarAkun } from "./hak/kabar.js";
import { pengingatKabar } from "./hak/pengingat.js";
export async function pemberitahuan(env, akun, sejak, sekarang) {
  const r = await kabarAkun(env, akun, sejak, sekarang);
  const lain = await pengingatKabar(env, akun, r.sejak);
  return { ...r, butir: [...r.butir, ...lain], jumlah: r.jumlah + lain.reduce((a, x) => a + x.jumlah, 0) };
}
export {
  koreksiBaru, koreksiDaftar, koreksiPutus, BATAS_KATA_BARU, MIN_UNIK_CARI, statistikHit, statistikAdmin, kontenBaca,
  kontenSimpan, jejakDaftar, ringkasAdmin
} from "./hak/admin.js";
export {
  TUJUAN_PUSTAKA, pustakaProfil, pustakaJumlah, pustakaCatat, pustakaRekap
} from "./hak/pustaka.js";
export {
  MINAT_LANGGANAN, langgananDaftar, langgananBerhenti, langgananSaya, langgananAdmin
} from "./hak/langganan.js";
export {
  TOPIK_PESAN, STATUS_PESAN, pesanDaftarSaya, pesanBuka, pesanKirim, pesanLampiran, pesanBelumAdmin, pesanAdminDaftar,
  pesanAdminBalas, pesanAdminStatus
} from "./hak/pesan.js";
export {
  eventHitung, eventPeserta, BUTIR_SURVEI_EVENT, eventTiketSaya, eventHadirSaya, eventDaftarUntukToken, eventHadirCatat, eventPembuat, eventKelolaSaya, eventHadirPembuat, eventTutupPembuat,
  eventTutupAtur, periksaSurveiEvent, eventSurveiJawab, eventLaporan
} from "./hak/event.js";
export {
  STATUS_MW, TAHAP_MW, metiWilayahDaftar, metiWilayahBaca, metiWilayahAjuanBaru, metiWilayahBerkasTambah,
  metiWilayahAjuanBaca, metiWilayahAjuanSaya, metiWilayahAdmin, metiWilayahUbah, metiWilayahTahap,
  SYARAT_MW, metiWilayahSyarat, metiWilayahSyaratSimpan, metiWilayahSyaratKurang, metiWilayahProses
} from "./hak/meti_wilayah.js";
export {
  WILAYAH_DOKUMEN, LAPORAN_BERKAS_MAKS, wilayahPeran, wilayahLengkap, wilayahLaporanTayang, wilayahJabatanBerakhir, wilayahJabatanSimpan,
  wilayahLaporanBaru, wilayahLaporanPutus, wilayahLaporanBolehUnggah, wilayahLaporanBerkasTambah, wilayahLaporanBerkas,
  wilayahAngkaSimpan, wilayahAngkaTarik, wilayahDokumenBoleh, wilayahDokumenBaru, wilayahDokumenTarik, wilayahDokumenBerkas,
  ISU_TAHAP, wilayahIsuSimpan, wilayahIsuTarik, wilayahMuatKunci, wilayahMuatAda, wilayahMuat, wilayahMuatBatal, wilayahWajibHak
} from "./hak/wilayah_lengkap.js";
export {
  JENIS_KTA, ktaSaya, ktaBaca, ktaAnggotaLog, ktaAjukan, ktaSetBerkas, ktaPublik, ktaDaftar, ktaTerbit, ktaAksi,
  ktaMasa
} from "./hak/kta.js";
export {
  BAGIAN_PRIVASI, JENIS_RIWAYAT, MAKS_RIWAYAT, profilBaca, profilSimpan, profilFotoKunci, profilFotoSet,
  profilRiwayatTambah, profilRiwayatUbah, profilRiwayatHapus, sesiSayaDaftar, sesiSayaCabut, sesiSayaCabutLain
} from "./hak/profil.js";
export { dataSaya } from "./hak/profil.js";
export {
  KOTAK_JENIS, kotakAdmin, kotakHitung, kotakAmbil, kotakLepas
} from "./hak/kotak.js";
export {
  sesiAdminDaftar, sesiAdminCabut, gagalMasukDaftar, matriksHak
} from "./hak/keamanan.js";
export {
  JENIS_IKUTI, JENIS_AJUAN, ikutiDaftar, ikutiSet, ikutiSurelSet, ikutiLihat, ikutiPerubahan, regulasiStatusCatat
} from "./hak/ikuti.js";
export {
  orgTerhubung, orgSaya, orgKlaimBaru, orgAjuanBaru, orgAntrean, orgPutus, orangSaya, orangKlaimBaru, orangCabut,
  orangRevisi, orgTerbit
} from "./hak/klaim.js";
export {
  TEK_KERJA, JENJANG_KERJA, kerjaTerbit, kerjaSaya, kerjaPasang, kerjaAntrean, kerjaPutus, kerjaTurunkan, kerjaTutup
} from "./hak/kerja.js";
export {
  JENIS_WILAYAH, wilayahKode, wilayahAkunDaftar, wilayahAkunTaut, wilayahAkunLepas, wilayahAjuanBaru, wilayahSaya,
  wilayahTerbit, wilayahBerkas
} from "./hak/wilayah.js";
export { lingkupWilayah } from "./hak/inti.js";
export {
  WILAYAH_TIM_MAKS, wilayahRingkas, wilayahAnggota, wilayahTim, wilayahTimTambah, wilayahTimLepas, wilayahAjuanTarik, wilayahHalamanTerbit,
  wilayahPengumuman, wilayahPengumumanBuat, wilayahPengumumanCabut, wilayahJejak
} from "./hak/wilayah_admin.js";
export {
  lalinGaram, lalinRentang, lalinSimpanRentang, lalinRentangUsang, lalinTulis, lalinAdmin, lalinKini, lalinTakTerpakai
} from "./hak/lalin.js";
export {
  JENIS_DAFTAR, KUNCI_ATUR_DAFTAR, pengaturanDaftarBaca, pengaturanDaftarAdmin, pengaturanDaftarSimpan,
  pendaftaranBaru, pendaftaranFotoSet, pendaftaranLacak, pendaftaranBuktiTambah, pendaftaranDaftar, pendaftaranRincian,
  pendaftaranFotoKunci, pendaftaranBuktiKunci, pendaftaranPutus, pendaftaranBuktiPutus, onlineBuat, onlineBaca,
  onlineSelesai, buktiBayanganAntre,
} from "./hak/pendaftaran.js";
export {
  sosmedDaftar, sosmedSimpan, sosmedLinkedin
} from "./hak/sosmed.js";
export {
  JENIS_UTAS, USULAN_UTAS, MENIT_SUNTING, konsDaftar, konsBaca, konsAnggotaCari, konsUtasBaru, konsUtasUbah,
  konsUtasTarik, konsBalasBaru, konsBalasUbah, konsBalasTarik, konsDukung, konsSelesai, konsPutus, konsSembunyi,
  konsRekapData, konsDokumenSimpan, konsDokumenStatus, konsBerkasSet, konsBerkasBaca, konsKabar, TITIK_TENGGAT,
  sisaTenggat, konsTenggatDaftar, konsTenggatIkut, konsTenggatIcs
} from "./hak/konsultasi.js";
export {
  hukumCari, hukumDok, hukumRingkas, hukumSegmenTanya, hukumPasal, hukumRingkasBaca, hukumRingkasSimpan
} from "./hak/hukum.js";
export {
  DOMAIN_SUREL, KATA_CADANGAN, periksaNamaSurel, surelCek, surelSaya, surelMinta, surelAntrean, surelPutus
} from "./hak/surel.js";
export {
  BUTIR_KEYAKINAN, N_MIN_KEYAKINAN, periodeKeyakinan, indeksKeyakinan, periksaJawabanKeyakinan, keyakinanSaya,
  keyakinanJawab, keyakinanAgregat
} from "./hak/keyakinan.js";
export {
  roadmapRingkas, roadmapKomentarDaftar, roadmapSuka, roadmapKomentarBaru, roadmapKomentarSembunyi
} from "./hak/roadmap.js";
export {
  akademiNilaiSaya, akademiNilaiCatat, akademiUntukSertifikat, periksaSoalKuis, kuisRekamanBaca, kuisRekamanNilai,
  kuisRekamanSimpan
} from "./hak/akademi.js";
export {
  JENIS_KIRIMAN, STATUS_KIRIMAN, MAKS_FOTO_MENUNGGU, N_MIN_HIJAU, orgKlaimSetuju, kirimanBuat, kirimanSaya,
  kirimanTarik, kirimanAntrean, kirimanPutus, eventSudahTutup, unitDaftar, PUTUSAN_FAKTA, HALAMAN_FAKTA, faktaDaftar,
  faktaPutus, proyekFotoDaftar, proyekFotoBerkas, proyekDanaDaftar, rentangMwh, hijauAgregat
} from "./hak/kiriman.js";
export {
  BIDANG_METI, kerjaMinatKirim, kerjaMinatTarik, kerjaMinatSaya, kerjaPeminat, mentorDaftar, mentorPermintaan,
  forumDaftar, forumUtas, forumUtasBaru, forumBalas, forumLapor, forumLaporan, forumSembunyi
} from "./hak/jejaring.js";
export {
  lencanaOrganisasi, laporanProyek, PLAFON_PENGINGAT, surelKeluarRingkas, buletinPutus
} from "./hak/surel_keluar.js";
export {
  JENIS_IURAN, kategoriKta, iuranSaya, iuranBuat, iuranAntrean, iuranBuktiBerkas, iuranPutus, iuranBuktiBayar
} from "./hak/iuran.js";
export {
  PERWAKILAN, PERAN_ORG, MASA_UNDANGAN, orgPeran, orgSayaDaftar, orgDaftar, orgUndang, orgBatalUndangan, orgTerima,
  orgUbahPeran, orgCabut, orgKeluar, orgPindahPemilik, orgAdminDaftar, orgAturKategori
} from "./hak/org.js";
export {
  TUJUAN_PERKENALAN, JAWAB_VIA, perkenalanBuat, perkenalanSaya, perkenalanMasuk, perkenalanJawab, perkenalanTarik,
  perkenalanPilihan, perkenalanAntrean, perkenalanPutus
} from "./hak/perkenalan.js";
export {
  MAKS_BULAN_STAT, rentangStat, statistikKeanggotaan
} from "./hak/statistik.js";
export {
  PUTUSAN_MACET, macetTinjauDaftar, macetTinjauAdmin, macetTinjauSet
} from "./hak/macet.js";
export {
  STATUS_SIKAP, sikapDaftar, sikapBaca, sikapSimpan, sikapSetujui, sikapCabut
} from "./hak/sikap.js";
export {
  SYARAT_KLUB_VERSI, klubGabung, klubKeluar, klubSaya, klubAgregat, klubAntrean, klubPutus
} from "./hak/klub.js";
export {
  BERANDA_KUNCI, berandaSaya
} from "./hak/beranda.js";
export {
  JENIS_RILIS, turJalur, turAmbil, turSelesai, rilisDaftar, baruLihat, rilisSimpan, rilisHapus
} from "./hak/rilis.js";
export {
  totpStatus, totpAktif, totpRahasia, totpSiapkan, totpAktifkan, totpPakaiLangkah, totpPakaiPulih, totpMatikan, tiketBuat, tiketLihat, tiketPakai
} from "./hak/totp.js";
export {
  SURVEI_TAHUNAN, tahunSurvei, periksaSurveiTahunan, surveiSaya, surveiJawab, surveiAgregat
} from "./hak/survei.js";
export { aiCatat, aiNilaiCatat, aiRingkas } from "./hak/ai.js";
export { pantauGalat, pantauCepat, tugasCatat, tugasHarianSukses, pantauAdmin } from "./hak/kesehatan.js";
export * from "./hak/setoran.js";
export * from "./hak/halaman_lembaga.js";
export * from "./hak/surat.js";
export * from "./hak/diskusi.js";
export * from "./hak/pengumuman.js";
export * from "./hak/suara.js";
export * from "./hak/ruang_kerja.js";
export * from "./hak/saran.js";
export * from "./hak/trafik.js";
export * from "./hak/pokja.js";
export * from "./hak/kas.js";
export * from "./hak/acara_materi.js";
export * from "./hak/direktori_anggota.js";
export * from "./hak/iuran_ingat.js";
export * from "./hak/event_usul.js";
export * from "./hak/isian.js";
export * from "./hak/sponsor.js";
export * from "./hak/iklan.js";
export * from "./hak/baca_artikel.js";
export * from "./hak/persuratan.js";
export * from "./hak/sekretariat.js";
export * from "./hak/pengurus.js";
export * from "./hak/unit.js";
export * from "./hak/proker.js";
export * from "./hak/tindak_lanjut.js";
export * from "./hak/adart.js";
export * from "./hak/kalender_gabungan.js";
export * from "./hak/anggota_basis.js";
export * from "./hak/anggota_layanan.js";
export * from "./hak/arsip.js";
export * from "./hak/kotak_aman.js";
export * from "./hak/galeri_album.js";
export * from "./hak/ruang_acara.js";
export * from "./hak/acara_sponsor.js";
export * from "./hak/pengingat.js";
export * from "./hak/naskah_kebijakan.js";
export * from "./hak/mitra.js";
export {
  TULISAN_STAF, TULISAN_TERBIT, tulisanTerbit, tulisanBacaTerbit, tulisanSaya, tulisanAntrean, tulisanBuka, tulisanBuat, tulisanSimpan, tulisanKirim, tulisanPutus, tulisanKoreksi
} from "./hak/tulisan.js";
