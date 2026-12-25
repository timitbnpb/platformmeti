// surat_templat_isi.js: templat surat bawaan METI (isi dokumen, bukan teks layar). Pengisinya di public/inti/surat_templat.js; layar menerima templat lewat GET /api/persuratan.
// Templat hanya badan surat. Kop, nomor, tanggal, lampiran, perihal, kepada, tanda tangan, dan tembusan adalah kolom surat, disusun saat cetak.

const m = (id, label, jenis = "teks", wajib = false, lain) => ({ id, label, jenis, wajib, ...lain });
const RINCIAN = [m("hari_tanggal", "Hari dan tanggal", "tanggal", true), m("waktu", "Waktu dan zona", "teks", true), m("tempat", "Tempat atau tautan", "teks", true)];
const KONFIRMASI = [m("batas_konfirmasi", "Batas konfirmasi", "tanggal"), m("narahubung", "Narahubung")];
const T = (kode, jenis, deret, judul, medan, isi) => ({ kode, jenis, deret, judul, medan, isi: isi.join("\n"), versi: 0 });
const salam = "Dengan hormat,", tutup = "Atas perhatian Bapak/Ibu, kami ucapkan terima kasih.";
const konfirmasi = "Mohon konfirmasi kehadiran paling lambat {{batas_konfirmasi}}.", hubung = "Narahubung: {{narahubung}}";
const sk = (kode, judul, tambahan, menetapkan) => T(kode, "sk", "SK", judul, [
  m("tentang", "Tentang", "teks", true), ...tambahan,
  m("menimbang", "Menimbang", "daftar", true), m("mengingat", "Mengingat", "daftar", true),
  m("susunan", "Susunan", "baris", true, { kolom: [["jabatan", "Jabatan"], ["nama", "Nama"]] }),
  m("masa_mulai", "Berlaku mulai", "tanggal", true), m("masa_selesai", "Berlaku sampai", "tanggal"),
], ["Tentang: {{tentang}}", "", "Menimbang:", "{{menimbang}}", "", "Mengingat:", "{{mengingat}}", "", "MEMUTUSKAN", "", menetapkan, "{{susunan}}", "",
  "Keputusan ini berlaku mulai {{masa_mulai}}.", "Masa berlaku sampai {{masa_selesai}}.", "Apabila terdapat kekeliruan, keputusan ini akan diperbaiki sebagaimana mestinya."]);

export const TEMPLAT = Object.freeze([
  sk("sk_wilayah", "SK kepengurusan METI Wilayah", [m("provinsi", "Provinsi", "teks", true)], "Menetapkan susunan pengurus METI Wilayah {{provinsi}}:"),
  sk("sk_pengurus", "SK kepengurusan", [], "Menetapkan susunan pengurus:"),
  T("undangan_rapat", "undangan", "KU", "Undangan rapat", [
    m("dasar", "Dasar atau konteks", "panjang"), m("nama_rapat", "Nama rapat", "teks", true), ...RINCIAN, m("agenda", "Agenda", "daftar", true), ...KONFIRMASI,
  ], [salam, "{{dasar}}", "Kami mengundang Bapak/Ibu untuk hadir pada {{nama_rapat}} yang diadakan pada:", "Hari dan tanggal: {{hari_tanggal}}", "Waktu: {{waktu}}", "Tempat: {{tempat}}", "Agenda:", "{{agenda}}", konfirmasi, hubung, tutup]),
  T("undangan_acara", "undangan", "ACARA", "Undangan acara", [
    m("dasar", "Dasar atau konteks", "panjang"), m("nama_acara", "Nama acara", "teks", true), m("peran", "Undangan sebagai"), ...RINCIAN,
    m("pakaian", "Pakaian"), m("agenda", "Susunan acara", "daftar"), ...KONFIRMASI,
  ], [salam, "{{dasar}}", "Kami mengundang Bapak/Ibu untuk hadir pada {{nama_acara}}.", "Peran: {{peran}}", "Hari dan tanggal: {{hari_tanggal}}", "Waktu: {{waktu}}", "Tempat: {{tempat}}", "Pakaian: {{pakaian}}", "{{agenda}}", konfirmasi, hubung, tutup]),
  T("audiensi", "permohonan", "KU", "Permohonan audiensi", [
    m("dasar", "Dasar atau konteks", "panjang", true), m("maksud", "Maksud audiensi", "panjang", true), m("usul_tanggal", "Usulan tanggal", "daftar", true), m("peserta", "Peserta dari METI", "daftar"), m("narahubung", "Narahubung"),
  ], [salam, "{{dasar}}", "Sehubungan dengan hal tersebut, kami memohon waktu untuk beraudiensi guna {{maksud}}.", "Usulan waktu:", "{{usul_tanggal}}", "Peserta yang akan hadir:", "{{peserta}}", hubung, tutup]),
  T("narasumber", "permohonan", "KU", "Permohonan narasumber atau arahan", [
    m("dasar", "Dasar atau konteks", "panjang"), m("nama_acara", "Nama acara", "teks", true), m("topik", "Topik", "teks", true), m("peran", "Diminta sebagai", "teks", true), ...RINCIAN, ...KONFIRMASI,
  ], [salam, "{{dasar}}", "Kami memohon kesediaan Bapak/Ibu menjadi {{peran}} pada {{nama_acara}} dengan topik {{topik}}.", "Hari dan tanggal: {{hari_tanggal}}", "Waktu: {{waktu}}", "Tempat: {{tempat}}", konfirmasi, hubung, tutup]),
  T("surat_tugas", "tugas", "EXE", "Surat tugas", [
    m("dasar", "Dasar penugasan", "panjang", true), m("petugas", "Yang ditugaskan", "baris", true, { kolom: [["nama", "Nama"], ["jabatan", "Jabatan"]] }),
    m("tugas", "Tugas", "panjang", true), ...RINCIAN,
  ], ["Dasar: {{dasar}}", "", "Dengan ini menugaskan:", "{{petugas}}", "", "Untuk: {{tugas}}", "Hari dan tanggal: {{hari_tanggal}}", "Waktu: {{waktu}}", "Tempat: {{tempat}}", "", "Surat tugas ini dilaksanakan dengan penuh tanggung jawab dan hasilnya dilaporkan."]),
  T("disposisi", "disposisi", "DISP", "Lembar disposisi", [
    m("asal_surat", "Surat dari", "teks", true), m("nomor_surat", "Nomor surat"), m("perihal_surat", "Perihal surat", "teks", true), m("kepada", "Diteruskan kepada", "teks", true), m("arahan", "Arahan", "panjang", true), m("batas", "Batas waktu", "tanggal"),
  ], ["Surat dari: {{asal_surat}}", "Nomor surat: {{nomor_surat}}", "Perihal: {{perihal_surat}}", "Diteruskan kepada: {{kepada}}", "Arahan: {{arahan}}", "Batas waktu: {{batas}}"]),
  T("rundown", "rundown", "ACARA", "Rundown acara", [
    m("nama_acara", "Nama acara", "teks", true), ...RINCIAN,
    m("susunan", "Susunan acara", "baris", true, { kolom: [["jam", "Jam"], ["kegiatan", "Kegiatan"], ["pengisi", "Pengisi"]] }),
  ], ["{{nama_acara}}", "Hari dan tanggal: {{hari_tanggal}}", "Waktu: {{waktu}}", "Tempat: {{tempat}}", "", "{{susunan}}"]),
  T("notulen", "notulen", "NTL", "Notulen rapat", [
    m("topik", "Topik", "teks", true), ...RINCIAN, m("pimpinan", "Pimpinan rapat", "teks", true), m("notulis", "Notulis", "teks", true),
    m("peserta", "Peserta", "daftar", true), m("agenda", "Agenda", "daftar", true), m("latar", "Latar", "panjang"), m("pembahasan", "Pembahasan", "panjang", true),
    m("keputusan", "Keputusan", "daftar"), m("pertanyaan", "Pertanyaan terbuka", "daftar"),
    m("tindak", "Tindak lanjut", "baris", false, { kolom: [["tugas", "Tugas"], ["pic", "PIC"], ["tenggat", "Tenggat"], ["status", "Status"]], wajibKolom: ["tugas", "pic", "tenggat"] }),
    m("diputuskan", "Hal yang perlu diputuskan", "daftar"),
  ], ["Topik: {{topik}}", "Hari dan tanggal: {{hari_tanggal}}", "Waktu: {{waktu}}", "Tempat atau media: {{tempat}}", "Pimpinan rapat: {{pimpinan}}", "Notulis: {{notulis}}", "",
    "Peserta:", "{{peserta}}", "Agenda:", "{{agenda}}", "Latar: {{latar}}", "Pembahasan:", "{{pembahasan}}", "Keputusan:", "{{keputusan}}", "Pertanyaan terbuka:", "{{pertanyaan}}", "Tindak lanjut:", "{{tindak}}", "Perlu diputuskan:", "{{diputuskan}}"]),
]);

export const templatBawaan = (kode) => TEMPLAT.find((t) => t.kode === kode) ?? null;
