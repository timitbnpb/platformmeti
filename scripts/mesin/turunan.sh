#!/bin/sh
# npm run turunan: bangun ulang data turunan memakai urutan yang benar, tanpa internet.
# Pakai sesudah mengubah berkas sumber di data/ atau public/data (pendanaan, proyek, regulasi, organisasi).
# Turunan yang basi adalah sebab CI merah terbanyak: docs/perencanaan/RANJAU-DEPLOY.md R-01.
# Urutan mengikuti siapa membaca keluaran siapa. Menambah pembangun: taruh sesudah semua yang ia baca.
# Tanggal bangun bisa dikunci: TANGGAL_BANGUN=2026-12-29 npm run turunan
cd "$(git rev-parse --show-toplevel)" || exit 1
TANGGAL_BANGUN=${TANGGAL_BANGUN:-$(date +%F)}; export TANGGAL_BANGUN
b() { s=$1; shift; node "scripts/pipa/$s.mjs" "$@" >/dev/null || { echo "Berhenti di scripts/pipa/$s.mjs. Perbaiki, lalu ulangi dari awal." >&2; exit 1; }; }
topik="bayu bioenergi hidro hidrogen penyimpanan sampah_energi surya panas_bumi nuklir jaringan kendaraan_listrik efisiensi energi_laut pembiayaan_hijau transisi_berkeadilan"
b proyek_terpadu; b data_energi plts_atap; b risiko_proyek; b proyek_besar; b proyek_rekon; b pelengkap
b lokasi_hijau --tanggal="$TANGGAL_BANGUN"; b pasar --tanggal="$TANGGAL_BANGUN"; b proyek_macet; b isu_bangun; b rekonsiliasi
# topik saling membaca lewat keuangan_hijau: satu putaran menyisakan angka lama
for putaran in 1 2; do b keuangan_hijau; for t in $topik; do b "topik_$t"; done; done
b topik_bangun; b terpadu; b potong_data; b angka_bicara --tanggal="$TANGGAL_BANGUN"; b indeks_cari; b katalog_sumber; b basis_angka
b riwayat --kesegaran; b potret_pengguna; b katalog_data
n=$(git status --porcelain --untracked-files=no -- data public/data | wc -l | tr -d ' ')
echo "Turunan selesai. $n berkas data berbeda dari commit terakhir."
[ "$n" = 0 ] || git status --porcelain --untracked-files=no -- data public/data | head -n 40
