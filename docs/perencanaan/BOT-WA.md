# Bot WhatsApp METI (E-18)

Belum dipasang dan belum pernah mengirim pesan.

## Susunan

| Bagian | Berkas | Tugas |
| --- | --- | --- |
| Gateway | `scripts/wa/gateway.mjs` | Baileys di Mac mini; hanya chat pribadi |
| Sisi lokal | `scripts/wa/perintah.mjs` | nomor terdaftar, langganan, panggilan ke Worker |
| Mesin | `src/wa.js` | `POST /api/wa/tanya`, perintah, Tanya data |
| Simulator | `scripts/wa/coba.mjs` | uji tanpa WhatsApp, tanpa jaringan, tanpa AI |

Perintah: `bantu`, `angka [kata]`, `proyek <kata>`, `provinsi <nama>`, `regulasi <kata>`, `agenda`, `pengingat`, `berita`, `ringkasan pekan`, `langganan ringkasan`, `berhenti langganan`, dan kalimat bebas. Jawaban paling banyak 900 huruf. Agenda dan berita diambil dari `kalender.json` dan `berita.json`, tenggat dari `konsultasi.json`. Bila `proyek` atau `regulasi` tidak paham pertanyaannya, pesan diteruskan ke Tanya data.

WhatsApp lewat Baileys tidak resmi dan nomor bisa diblokir. Pakai nomor khusus.

## Keamanan

- Nomor tak terdaftar diabaikan tanpa balasan. Grup diabaikan.
- Worker menerima sidik nomor, bukan nomornya.
- `Authorization: Bearer WA_RAHASIA`, dibanding waktu tetap. Secret belum ada: 503.
- Batas: 30 pesan per jam per nomor, 300 per jam semua nomor.
- Rute ada di `API_PUBLIK` (tanpa sesi). Secret salah dibatasi 20 percobaan per jam per koneksi; sesudahnya koneksi itu ditolak (429) tanpa memeriksa secret.
- Saat batas tercapai, ringkasan Senin tidak dikirim dan dicoba lagi 15 menit kemudian.
- Nomor, langganan, dan sesi WhatsApp ada di `~/.meti-wa/`, di luar repo.

## Pasang (dikerjakan pemilik)

1. Buat secret: `openssl rand -hex 32`, lalu `npx wrangler secret put WA_RAHASIA`. Terbitkan.
2. Di Mac mini:

```bash
cd scripts/wa && npm install
mkdir -p ~/.meti-wa/log && chmod 700 ~/.meti-wa
echo '["08xxxxxxxxxx"]' > ~/.meti-wa/nomor.json
node coba.mjs bantu "provinsi Riau"
WORKER_URL=https://direktori.metiires.or.id WA_RAHASIA=... node gateway.mjs   # pindai QR dengan nomor bot, lalu Ctrl+C
```

3. Jalankan otomatis. Simpan sebagai `~/Library/LaunchAgents/id.meti.wa.plist` (ganti NODE, REPO, RUMAH, RAHASIA), lalu `chmod 600`:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>id.meti.wa</string>
  <key>ProgramArguments</key><array><string>NODE</string><string>REPO/scripts/wa/gateway.mjs</string></array>
  <key>EnvironmentVariables</key><dict>
    <key>WORKER_URL</key><string>https://direktori.metiires.or.id</string>
    <key>WA_RAHASIA</key><string>RAHASIA</string>
  </dict>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>ThrottleInterval</key><integer>30</integer>
  <key>StandardOutPath</key><string>RUMAH/.meti-wa/log/gateway.log</string>
  <key>StandardErrorPath</key><string>RUMAH/.meti-wa/log/gateway.log</string>
</dict></plist>
```

```bash
launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/id.meti.wa.plist
launchctl bootout gui/$(id -u)/id.meti.wa     # berhenti
```

Ringkasan pekan dikirim ke pelanggan tiap Senin mulai 08.00 WIB. Pengingat agenda dan tenggat (H-14, H-7, H-3, H-1) lewat jalur dan daftar pelanggan yang sama, tiap hari mulai 08.00 WIB, hanya bila ada.
