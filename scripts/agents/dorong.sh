#!/bin/sh
# npm run dorong: samakan dengan GitHub, dorong main, tunggu tayang, periksa situs. Pola dari `npm run dorong` Sistem Pabrik (pemilik 25 Des 2026).
# Penerbitnya tetap Workers Builds (tiap push ke main tayang kira-kira satu menit), jadi di sini tidak ada wrangler deploy kedua.
# `npm run dorong -- terbit`: jalur cadangan bila Workers Builds mati; menerbitkan commit origin/main dari Mac ini.
# `npm run dorong -- periksa`: hanya langkah sebelum push, tanpa mendorong apa pun.
akar=$(git rev-parse --show-toplevel) && cd "$akar" || exit 1
umum=$(cd "$(git rev-parse --git-common-dir)" && pwd) || exit 1
situs=${SITUS:-https://direktori.metiires.or.id}; repo=timitbnpb/platformmeti; wr="$akar/node_modules/wrangler/bin/wrangler.js"
# Klon yang belum pernah `npm install` tidak punya gerbang push sama sekali (RANJAU-DEPLOY.md R-02)
[ "$(git config core.hooksPath)" = .githooks ] || { git config core.hooksPath .githooks; echo "Gerbang push belum terpasang di sini, dipasang sekarang."; }
# satu dorongan sekaligus per repo: sesi kedua diberi tahu, bukan saling menimpa
kunci="$umum/dorong.kunci"
if ! mkdir "$kunci" 2>/dev/null; then
  lain=$(cat "$kunci/pid" 2>/dev/null)
  if [ -n "$lain" ] && kill -0 "$lain" 2>/dev/null; then echo "Sesi lain sedang mendorong (pid $lain). Ulangi sesudah selesai."; exit 1; fi
  rm -rf "$kunci"; mkdir "$kunci" || exit 1
fi
echo $$ > "$kunci/pid"
d=
trap 'rm -rf "$kunci" ${d:+"$d"}' EXIT
trap 'exit 130' INT TERM HUP

[ "$(git branch --show-current)" = main ] || { echo "Dorong hanya dari main. Gabungkan dulu cabang ini ke main."; exit 1; }
git fetch -q origin main || { echo "GitHub tidak terjangkau."; exit 1; }

if [ "$1" != terbit ]; then
  # Sumber macet yang lama: main lokal tertinggal, lalu push ditolak. Digabung di sini; bentrok dibatalkan utuh dan berkasnya disebut.
  if ! git merge-base --is-ancestor origin/main HEAD; then
    echo "GitHub punya $(git rev-list --count HEAD..origin/main) commit yang belum ada di sini. Digabung dulu."
    if [ -n "$(git status --porcelain --untracked-files=no)" ]; then echo "Ada suntingan yang belum di-commit. Commit dulu, lalu ulangi."; exit 1; fi
    git merge --no-edit origin/main || { echo "Bentrok di:"; git diff --name-only --diff-filter=U | sed 's/^/  /'; git merge --abort; echo "Penggabungan dibatalkan, folder kerja kembali seperti semula."; exit 1; }
  fi
  if [ "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)" ]; then echo "Tidak ada commit baru untuk didorong."; exit 0; fi
  # Kode tayang satu menit sesudah push, migrasi tidak ikut. Migrasi baru yang belum diterapkan di produksi menahan push (OPERASIONAL.md bagian d).
  baru=$(git diff --name-only --diff-filter=A origin/main HEAD -- migrations)
  if [ -n "$baru" ]; then
    belum=$(node "$wr" d1 migrations list jaringan-meti --remote 2>&1) || { echo "Daftar migrasi produksi tidak terbaca. Masuk dulu: npx wrangler login"; exit 1; }
    tahan=$(for f in $baru; do n=$(basename "$f"); case "$belum" in (*"$n"*) echo "  $n";; esac; done)
    if [ -n "$tahan" ]; then echo "Migrasi ini belum diterapkan di produksi:"; echo "$tahan"; echo "Ikuti docs/perencanaan/OPERASIONAL.md bagian (d): cadangan, terapkan, lalu ulangi."; exit 1; fi
  fi
  if [ "$1" = periksa ]; then echo "Siap didorong: $(git rev-list --count origin/main..HEAD) commit."; exit 0; fi
  # Jaringan kantor kadang memutus push HTTP/2 yang besar: dicoba sekali lagi lewat HTTP/1.1. Uji yang sudah lolos tidak diulang.
  # Ditolak pengaman sendiri bukan urusan jaringan: mengulangnya berarti menjalankan seluruh uji dua kali.
  sejak=$(date -u +%Y-%m-%dT%H:%M:%SZ)
  git -c http.postBuffer=524288000 push origin main || {
    [ ! -x .githooks/pre-push ] || grep -qx "$(git rev-parse 'HEAD^{tree}')" "$umum/uji-lolos" 2>/dev/null || exit 1
    echo "Push gagal, dicoba sekali lagi lewat HTTP/1.1."; git -c http.version=HTTP/1.1 -c http.postBuffer=524288000 push origin main
  } || exit 1
fi
sha=$(git rev-parse origin/main)

if [ "$1" = terbit ]; then
  d=$(mktemp -d "${TMPDIR:-/tmp}/terbit.XXXXXX") || exit 1
  git clone -q --shared --no-checkout "$akar" "$d/r" && git -C "$d/r" checkout -q --detach "$sha" && ln -s "$akar/node_modules" "$d/r/node_modules" || { echo "Gagal menyiapkan salinan commit."; exit 1; }
  (cd "$d/r" && node "$wr" deploy) || { echo "Terbit gagal. Produksi tetap memakai versi sebelumnya."; exit 1; }
else
  echo "Terdorong. Menunggu Workers Builds..."
  hasil=; i=0
  while [ $i -lt 40 ]; do
    # Commit yang lebih dulu didorong ke cabang sudah membawa build cabang yang gagal: hanya build sesudah push ini yang dibaca (RANJAU-DEPLOY.md R-19)
    hasil=$(gh api "repos/$repo/commits/$sha/check-runs" --jq '.check_runs[] | select(.name | startswith("Workers Builds")) | (.started_at // "") + " " + (.conclusion // "jalan")' 2>/dev/null | awk -v s="$sejak" '$1 >= s {print $2; exit}')
    case "$hasil" in ''|jalan) ;; *) break;; esac
    i=$((i + 1)); sleep 6
  done
  case "$hasil" in
    success) ;;
    ''|jalan) echo "Belum ada hasil Workers Builds sesudah 4 menit. Lihat dasbor, atau pakai jalur cadangan: npm run dorong -- terbit"; exit 1;;
    *) echo "Workers Builds: $hasil. Produksi tetap memakai versi sebelumnya."; exit 1;;
  esac
fi

# Periksa sesudah tayang: /api/status menyentuh D1. Tiga kali 5xx berarti rusak dan versi sebelumnya dipasang kembali.
rusak=0; kode=000
for i in 1 2 3 4 5; do
  kode=$(curl -s -o /dev/null -m 15 -w '%{http_code}' "$situs/api/status"); [ "$kode" = 200 ] && break
  case $kode in 5*) rusak=$((rusak + 1));; esac
  sleep 3
done
if [ "$rusak" -ge 3 ]; then
  echo "Situs menjawab $kode sesudah tayang. Versi sebelumnya dipasang kembali."
  node "$wr" rollback -y -m "Situs menjawab $kode sesudah $sha" || echo "Mundur versi gagal. Jalankan: npx wrangler rollback"
  exit 1
fi
if [ "$kode" = 200 ]; then echo "Situs sehat."; else echo "Sudah tayang, tetapi $situs menjawab $kode dari jaringan ini. Buka situsnya untuk memastikan."; fi
echo "Tayang: $(git log -1 --format='%h %s' "$sha")"
