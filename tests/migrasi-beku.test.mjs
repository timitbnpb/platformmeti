// Migrasi yang sudah jalan tidak boleh disunting: hash SHA-256 SEMUA berkas kecuali yang bernomor tertinggi dibekukan; awalan nomor unik.
// Perubahan skema = migrasi BARU (nomor berikutnya). Migrasi tertinggi masih boleh disunting selama belum dijalankan di produksi;
// begitu migrasi berikutnya ditulis, tambahkan satu entri hash untuk migrasi sebelumnya ke BEKU (uji ini gagal sampai itu dilakukan).
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "migrations");
const BEKU = {
  "0086_sekretariat.sql": "96990dd0ccc47ecb20723bf73ed4e59caca44144ffd7337ec2edccaa64315586",
  "0087_pengurus_jabatan.sql": "75e1dc29209b7511394476de7338fd37184c58060694dcb3b8834cc0ab55960e",
  "0001_akun.sql": "d1634784787eaea5dbe52f3e8323d9798cc017a56657fb8e57b4179c03539551",
  "0002_jejak.sql": "0e3b2a0113e087def9e687b314617756ef8252fb74f9ca48c10fe1e800899436",
  "0003_entitas.sql": "601dce0397735dfd62341d337f0132b39968615530e2bbead09273dfd74635c4",
  "0004_koreksi.sql": "5dc09c25d3e736d6f2f029efbce9fdcb2208da2992e9e8bc38c08c70d856050d",
  "0005_riwayat.sql": "baf4b437aa935ddb5c2a82fcefa9d3e614acd59869408c1914e6d14cd11962af",
  "0006_laju.sql": "b1e7bff389e687288f670760d987598ec92b23a27f184fa32e00697b4b240ddd",
  "0007_program.sql": "46f6e02ff8780848375d2e0e890b7a17b3b3bf052b352ee1c3a6b27d2b84641e",
  "0008_program_ikatan.sql": "5fce25b605aa3e9dc02a0bd9c89c1fa62754b2e92f70d5b1e085617305db2041",
  "0009_anggota_ubah.sql": "81a04abba13022bab6c5ca38994e68dcfda00bc83d569f3648604a42acf03783",
  "0010_agenda_bukti.sql": "0cf15e68309af56e8e24a5d1574bb139e5a49f6536d2f204f43d301e1589749b",
  "0011_admin.sql": "15540ed6082105b2599ab2793fe112e24379e7cd344326776177789322e56568",
  "0012_pustaka.sql": "5ca5eef8fdf9483fed0468338ecb08779b6d924e837723ad00e8ecca754c7daa",
  "0013_event.sql": "8439445bfdfa1b5adaf23e4bec0160192e6643551d8450634b15a0a77fbb7780",
  "0014_newsletter.sql": "aa413844d625236b744a7d36a90c39a106fb23bd5e4a44185e09320a36a665ed",
  "0015_meti_wilayah.sql": "d9fc939547cf967419c2c8a1e6a67bf9d11534cf371b7290bfa52660b28992cc",
  "0016_pesan.sql": "91cdaff2846d782bf3376f32c25fa3651f18dad887cf0f598e8b5fb14a6194f2",
  "0017_kta.sql": "eda0aa1b1c91b576e2f86c988c1ed2bc14c2bf0e82ec8f19a747078d6e5a70ff",
  "0018_profil.sql": "918e428860fe87966635f91446852e66c918bf32f4b8b03791b9113f3b69193a",
  "0019_ikuti_portal.sql": "bdce90de96c967e5def489ea4e02e893a99de1d2d673b12a79394543ff3317ec",
  "0020_lalu_lintas.sql": "d9d98612bd7f83897f212257b4cbed6710d12a95ce189cd9954cc93f5743ccf4",
  "0021_pendaftaran.sql": "72c294992bef9ca4d7a6437c19a5a622c4c33bc10d1b1ddd9e6a6327b154030e",
  "0022_sosmed_feed.sql": "0c90d6283cf99a8d78d5b1ca8dee011bf624dcaa2e21758873a203dab1de1c6f",
  "0023_pendaftaran_kategori.sql": "ac2902763feaf6d691d2899501054113edb3c127466fe698001f948d2869b2b8",
  "0024_konsultasi.sql": "d95528c12f91ee5988aa270446e77a1a0aac02a905f2887d80c29256836c287b",
  "0025_beranda_keamanan.sql": "0cf6800d487679f464b88c226214b64610e518c2c4e6d9214a1986c24572873e",
  "0026_masuk_google.sql": "bbdba74d0ed6fca4fdb291e24de15edde117eecf1ccc63eb2526fa9bb069f90d",
  "0027_ikuti_topik.sql": "3f0819e9df82cd341206510e6d7fd1e61143bb2cf05d67f8eb65ab5130fcd963",
  "0028_lowongan.sql": "54053e92f4d13de90396460c44b2927dd9c6f00473ea48360545ae34ae9158a4",
  "0029_hukum.sql": "7141a91fdcce20b7ff7b3c23aa1d90e846bd94f2c0c02af0640a5d3212ccdc2c",
  "0030_surel_minta.sql": "d56379db0fd6a44eac6ec3cb8dd42110561ece8731bf7e9203612d4ab0ca44a0",
  "0031_keyakinan.sql": "9e70693259686f3a73920fcc43e383937c5b5db208e517499c81342782bb2f7d",
  "0032_agenda_kegiatan.sql": "0ca2c87628e220845a07927a60f311b3a2e6cbb1c4e84c0d40504ed7abb99f21",
  "0033_konten_meti.sql": "3484ae85dcf769473b69c70b4495785e8689ed360ef9ecdb1c3bf171703f85e8",
  "0034_kotak_tugas.sql": "b1bf6178909ab0e73507a4af349bd15e9cf46824ab1674c48a22b87394603695",
  "0035_roadmap_masukan.sql": "51a5886a1094d35f0a9bbf1384bab1c71173f28b4b76bcde8510ecc8f37db3ea",
  "0036_naskah.sql": "b2eb88deb8b5351bd08ae4576f7079aa3a715f195fe33dcba9f9e9fb66c0eaff",
  "0037_orang_klaim.sql": "7a06f6a173df983f42bea7d912fb09345eeed27c509a11f671fec6935eaa76f9",
  "0038_event_hadir.sql": "3ffd2fd075da680886d747e783ae387819d8dfe6815083678b1aa8f0e3a0a348",
  "0039_kiriman.sql": "6b8ddb5c3a844dd976db9386c51dd3e9307ebd18f26f36907590ab013ce48e8b",
  "0040_jejaring.sql": "f0a8992a04645bb7c2bc0ff7e30ebb85646e874b7bc72d4e2b1f4135c1cd735f",
  "0041_lencana_laporan_surel.sql": "0dcf1886af3e03c57f29cc6032a984f26cd0cb95e9c734b523302a0346654b4c",
  "0042_minat_fakta.sql": "43aed8355f8c9f2e601193165f4f2584bf3d939e04c0329ca9f7bf9bf31ab554",
  "0043_ringkas_iuran.sql": "97ee6e6ff9ec793d209b6cfbebbe16431ede6905b0e5268235f2bd0bf4d49352",
  "0044_ics_versi.sql": "b01608a30a6c43dc9f340ce7ea89662d2be4a084fcd6cb1cea4353b0c0b95cc4",
  "0045_org_pengguna.sql": "174c6cdeda2b62fa117bb651d7f9fd90d107e677d00447791061eca05e64071a",
  "0046_perkenalan.sql": "952384eed60aed649d3e11239c23dcb83adaa2171340d4aa28fb719bb03a6369",
  "0047_sikap_meti.sql": "df7bfd2ca86fcaedaa820d2ad70d21d32985e82ea2c408666e1ad1474601b5f9",
  "0048_klub_pembeli.sql": "0e8c59f2c741ebaa900a277ef668beca0e84402651bb8495048d17b0859afdf9",
  "0049_rilis_tur.sql": "b966925b6776d502a9cee504bb64ede23353e9bc1113a8806b40c483505635a4",
  "0050_macet_tinjau.sql": "2bc8e77e7ce4159cec1ec2f0dd3d7493c83972662c8e336b79fb63b915f8647c",
  "0051_sikap_penyunting.sql": "c901ae80fa728df2e07dea7b1eff01645e88734b6ed1f4acf937e84738ed536d",
  "0052_totp.sql": "fc830c76670b55e8009dc8b180fee31f47a37fcf262991eec1c008ac5e47d8fc",
  "0053_ikuti_teknologi.sql": "ebc516a87051097e7e28fa023a04209808728f6b55220f293ebac64a60ca5be4",
  "0054_regulasi_status.sql": "591a26430cb558d2d7258980281807736144b6be7ceffbbd6e800262a3d2ba21",
  "0055_survei_tahunan.sql": "0b4b066553804cd7606c6ff4d5d21cdf3b926910408fb9badf31f88fbe039142",
  "0056_koreksi_dataset.sql": "37f95ee8281622d7b5a6dcc864a860f59f99a1df27235c5d8bf8d3fcb689c4a7",
  "0057_ai_log.sql": "86064a5ddd3205e09bbc6562e8abe3e20a3b86800582c6341edfc557f6a5150c",
  "0058_kesehatan.sql": "d13e27fb0694cb78237bb3b6afbfe4557dee92767b8b21bfdfc37f67146425ac",
  "0059_ai_nilai.sql": "4ef380d34b61f1b0f3c9d7e0422174f9a7ae2a17ff5e2cf817dd7989f22fb4d8",
  "0060_koreksi_bukti.sql": "afe874ee9a6c3607610114e61c80433ddebb4bb275c0596dd75052945a952dbd",
  "0061_setoran.sql": "291c7928e9c3d06fb254a4b69ac7b49f2b99875799954b6d3639c2bf03f19baa",
  "0062_halaman_lembaga.sql": "3a00d9032abb9293de0a16506829174061401b07fe58253e3d2eb36270af91e7",
  "0063_surat.sql": "4cf77a2b3f068ad7f716d306a86572786f7e54410a09ef93e30c2a46ac783433",
  "0064_diskusi.sql": "a745c88ade97551ed0910a8ec7d77c27750cfb78d2c4f4387ad3cf40251e889e",
  "0065_pengumuman.sql": "ccda676a06425fe051b6933364daf4f6c8fd422f5413f665f7b2ae820eb41f71",
  "0066_suara.sql": "712ee6606829ade31c3ace00c461dd5a7630cf12df2e4ab46b9d3979a6a75559",
  "0067_ruang_kerja.sql": "d52961001cc6e98d647b5737f3d8851ef18e545fc464226c06d4aaad7b14ccc6",
  "0068_saran.sql": "60b3a30e86ef3f8129b3b14d4e7d50f243466b23f976d0e2d51639f3a0cbcb21",
  "0069_trafik.sql": "dbf7855f2a2a3df8b61824d976528ca643d181f83ddda340dfb5da5b50726fc6",
  "0070_pokja.sql": "5c94e946b09e8b351596f777105a61add3c1510285de6067cb11523508c5f9a2",
  "0071_kas.sql": "b4dce0937c704577922556a6be3f5ddc358a8de752b2742bf40cde25ed821300",
  "0072_acara_materi.sql": "337c0e59fb6518aeb5f2947879cb54b1ee2a2edc61c9bafe3deec80ea03b034d",
  "0073_direktori_anggota.sql": "376c982e93af46bf4109816d6b5247a5a1085daecbdfc86742d1189fd1009389",
  "0074_event_usul.sql": "24e29760ccb5b97b85b0bc5774a79cde45838c908213e78b2c899b53b1439bfa",
  "0075_akun_kelola.sql": "1fdc87c19836fc92abd47e00f02a4b15c9b119ac18ae629a632c044023c85d71",
  "0076_media.sql": "5b69f5e765ca4a4219470201077dd7a2a2fd4d7d77f6ccc3dcb924ab337b2411",
  "0092_isian.sql": "def2aefb3a91f6040834816c9658ebccf77b44e4f1506783ee2885ef7286d4ba",
  "0077_pelindung_uang_akses.sql": "0ee863b932ae22b9fdf21af71a7a047897c97bfff1ab0e1235c182999bb59ce4",
  "0078_sponsor.sql": "44e79d5bbc627252e57e431144456959da04499a22ffdf0d1febd141ca6b3dfa",
  "0081_keanggotaan.sql": "3f3eb0fee333cc9630d9994d1976dbf138b1f5c85a66a29793ae35da4325b59e",
  "0088_tindak_lanjut.sql": "cca53018d1ef35b2e8bbb594ac04b08961e1cf7938a19506fde18fd5a2d0422b",
  "0089_kotak_aman.sql": "402bb82e5880f81ca28e5a56d7bd590e7d938299df70e5defecfa36c8d1f7de9",
  "0090_pengetahuan_mitra.sql": "5c83cd95d46424a59b487a1ed1b70ba701c5ca9ddabfda8eea8b5857e6e18666",
  "0091_arsip.sql": "a1f62292449a6a7a2d920e08e229e1d15ebbc0385dd9f82cb339e24ab509a792",
  "0079_wilayah_admin.sql": "61dea0dd469c2b63f451367f1b78a2557e9c7f10f1ce2f81ed121823ddc666aa",
  "0082_unit.sql": "d13f194e29c41bdb22aca061ac19e1f75ba5097b9011eddf290ad16ec1c4de70",
  "0080_persuratan.sql": "f377004a0007aa1d31733922d6de20961a331fef2a0cca032eccfa338cd069e5",
  "0084_ruang_acara.sql": "274cbc836778b0043b49d5b94f8c7ae94c84fa388246717cf119ccaa7bcb43fa",
  "0085_wilayah_lengkap.sql": "37980796019d4e72048b669525e6fd452b0f342d5fa4a5b866d1e095ca867003",
  "0083_forum_unit.sql": "b2e31db989d7e0c91dd6836ae0ced8cf5b3c6ec015a10028004581ef29bb70a4",
  "0093_iklan_baca.sql": "0c5e7649a8a0aeae1879c175d38c5406f7066984d3d813d7f1a3e38b87974c49",
};
const berkas = readdirSync(DIR).filter((f) => f.endsWith(".sql")).sort();

test("awalan nomor migrasi unik", () => {
  const nomor = berkas.map((f) => f.slice(0, 4));
  assert.equal(new Set(nomor).size, nomor.length, "dua migrasi berbagi nomor: " + nomor.filter((n, i) => nomor.indexOf(n) !== i));
});

test("hash migrasi beku: semua berkas kecuali nomor tertinggi wajib terdaftar", () => {
  const tertinggi = berkas[berkas.length - 1];
  assert.ok(berkas.length >= 43, "hanya " + berkas.length + " migrasi terbaca");
  assert.deepEqual(berkas.filter((f) => f !== tertinggi && !(f in BEKU)), [], "migrasi lama tak terdaftar di BEKU: tambahkan hash-nya");
  for (const [f, h] of Object.entries(BEKU)) {
    assert.ok(berkas.includes(f), "hilang: " + f);
    assert.equal(createHash("sha256").update(readFileSync(join(DIR, f))).digest("hex"), h, f + " disunting setelah dijalankan; buat migrasi baru");
  }
});
