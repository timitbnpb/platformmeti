---
name: beresin-gagal-deploy
description: Prosedur tiap kali jalur dari komputer sampai situs tayang gagal di repo METI. Pakai saat ada push ditolak, "Push dibatalkan", CI atau Actions merah, uji gagal di GitHub, Workers Builds gagal, deploy gagal, belum tayang, data turunan basi, atau situs salah padahal semua hijau.
---

# Beresin gagal deploy, lalu tutup kelasnya

Rujukan tunggal: `docs/perencanaan/RANJAU-DEPLOY.md`. Memperbaiki galatnya saja baru sepertiga pekerjaan.

1. **Cocokkan.** Jalankan §5, cari gejalanya di §3. Baca galat pertama, bukan yang terakhir.
2. **Perbaiki kodenya** sampai uji yang tadi merah jadi hijau. Ambang, batas, dan daftar SISA tidak dinaikkan. Tanpa `--no-verify`.
3. **Catat.** Gejala baru jadi satu baris di §3 dengan kode `R-` berikutnya: gejala persis seperti di layar, sebab asli, tindakan, dan penjaganya. Tambah satu baris di §7.
4. **Pasang penjaga** di titik paling hulu yang bisa memeriksanya: uji statis di `tests/`, lalu `.githooks/pre-push`, lalu `scripts/agents/dorong.sh`. Buat merah sekali dengan sengaja. Bila memang tidak bisa, tulis `belum ada penjaga (L-n)` dan alasannya di §6.

Migrasi produksi, unggah R2, serta pengaturan GitHub dan Cloudflare tetap dikerjakan pemilik (`AGENTS.md`).

Tutup laporan dengan tiga baris:

```
Sebabnya   : <sebab asli>
Perbaikan  : <yang diubah>
Penjaganya : <berkas gerbang, atau L-n dan alasannya>
```
