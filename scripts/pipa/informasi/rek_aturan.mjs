/* Membangun public/data/informasi/rek-<no>-*.json dari salinan bahan ringkas data/rekomendasi/<no>.json. Jalankan: node scripts/pipa/informasi/rek_aturan.mjs */
import fs from "node:fs";

const R = new URL("../../../", import.meta.url);
const n = (id, en, zh) => ({ id, en, zh });
const gabung = (f) => n(f("id"), f("en"), f("zh"));
const tahunDari = (r) => +(r.tanggal_putusan?.slice(0, 4) ?? r.nomor.match(/(19|20)\d\d(?=\/|$)/)[0]);

const BERKAS = {
  3: ["metana", "Ember (2024, 2025, 2026), metana tambang batu bara Indonesia", "CC BY 4.0 (laporan 2024 dan 2026), CC BY-SA 4.0 (laporan 2025)", "2019-2030", "Inventaris resmi dikutip lewat Ember. Estimasi satelit dan tingkat tambang bergantung metode; angka 2030 adalah proyeksi.", (b) => b],
  11: ["jcm", "JCM (data proyek CSV), Permen LH/BPLH 10/2026, KLH/BPLH", "Fakta dan tautan; peraturan bebas hak cipta", "2014-2026", "Penurunan emisi 2025 diambil apa adanya dari CSV dan bisa berupa perkiraan.", (b) => b],
  16: ["putusan", "Salinan putusan, JDIH, serta berita dan siaran pers lembaga", "Putusan bukan objek hak cipta; sumber berita hanya fakta", "2015-2026", "Register awal, bukan daftar lengkap.", (b) => b.map((r) => ({
    tahun: tahunDari(r), kategori: r.kategori, nomor: r.nomor, url: r.url,
    label: gabung((l) => {
      const [tanpa, amar, belum, status] = { id: ["nomor tidak terbaca", "Amar", "belum ada", "Status"], en: ["number not read", "Ruling", "none yet", "Status"], zh: ["案号未能读取", "裁判", "尚无", "状态"] }[l];
      return `${r.nomor ?? tanpa} (${r.pengadilan[l]}). ${r.objek[l]}. ${amar}: ${r.amar?.[l] ?? belum}. ${status}: ${r.status[l]}.`;
    }),
  }))],
  17: ["amanat", "Teks UU 30/2009, UU 21/2014, Perpres 112/2022, PP 40/2025, Perpres 110/2025", "Peraturan bukan objek hak cipta", "2009-2025", "Diambil otomatis dari frasa 'diatur dengan/dalam Peraturan'; belum dicocokkan dengan peraturan pelaksana.", (b) => b.map(({ dasar, pasal, bentuk, topik }) => ({ dasar, pasal, bentuk, topik }))],
  18: ["corong", "Data lelang platform dari berita, IESR, dan laman lembaga", "Hanya fakta", "2017-2026", "Jadwal yang masih target atau tentatif tidak dihitung.", (b) => b.map(({ sumber_id, ...r }) => r)],
  19: ["ekspor", "Ember 2026, Detik, Kompas, Bloomberg Technoz, Supreme Energy", "Hak cipta penerbit; hanya fakta", "2025-2026", "Lisensi bersyarat bukan izin ekspor dan bukan operasi.", (b) => b],
  20: ["audit", "ESDM, serta Katadata dan detikFinance yang mengutip BPK dan KPK", "Hak cipta penerbit; hanya fakta", "2016-2026", "Jenis nilai berbeda dan tidak boleh dijumlahkan. Laporan asli BPK dan KPK belum dibuka.", (b) => b],
  21: ["lama", "Ember 2026; ETP, Solar PV Mapping and Development Plan JAMALI (2025)", "Hak cipta penerbit; hanya fakta", "2025-2026", "Rentang dari laporan lembaga, bukan median survei, tanpa jumlah proyek.", (b) => b],
};

for (const [no, [nama, sumber, lisensi, periode, catatan, bentuk]] of Object.entries(BERKAS)) {
  const x = JSON.parse(fs.readFileSync(new URL(`data/rekomendasi/${no}.json`, R), "utf8"));
  const meta = { sumber, url: x.sumber.find((s) => s.url.startsWith("https://")).url, lisensi, diakses: x.sumber.map((s) => s.tanggal_ambil).toSorted().at(-1), periode, catatan };
  fs.writeFileSync(new URL(`public/data/informasi/rek-${no}-${nama}.json`, R), JSON.stringify({ meta, baris: bentuk(x.baris) }) + "\n");
}
