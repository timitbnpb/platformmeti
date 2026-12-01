# Platform Jaringan METI

Direktori jaringan energi terbarukan Indonesia untuk METI (Masyarakat Energi Terbarukan Indonesia). Porting dari Direktori Jaringan Kebencanaan, penyajian informasi ala 1001startup.id, gaya visual METI, di Cloudflare (Worker + D1 + R2). Tanpa build step.

## Apa yang ada

Situs berjalan di balik login (Worker `src/worker.js`, aset statis di `public/`, D1 untuk data, R2 untuk berkas). Isinya direktori entitas energi terbarukan, modul teknologi dan kebijakan, kalender, akademi, keanggotaan, dan panel admin. Vanilla JS tanpa build step; pipa data di `scripts/pipa/`, panen terjadwal lewat GitHub Actions. Aturan keputusan: `docs/perencanaan/KEPUTUSAN-METI.md` (menang atas dokumen lain), aturan agent: `AGENTS.md`.

## Menjalankan lokal

```
npm ci
cp .dev.vars.example .dev.vars    # isi nilai lokal; berkas ini tidak dilacak git
npx wrangler dev --port 8833 --local
SEED_SANDI=<sandi lokal> node scripts/mesin/seed_lokal.mjs --lokal   # data contoh fiktif di D1 lokal
npm run uji                       # node --test
npm run agents:build              # hasilkan .claude/agents dari scripts/agents/roster.json
```

Operasional (rilis, cadangan, rollback, migrasi, insiden): `docs/perencanaan/OPERASIONAL.md`.

Butuh Node >= 20. Wrangler dipasang persis 4.158.0. `wrangler.jsonc` tidak memuat `account_id`; login lewat `npx wrangler login`. Deploy dan migrasi produksi dijalankan pemilik, bukan CI atau agent.

Repo ini publik: data pribadi, kontak, rahasia, dan ID akun Cloudflare tidak pernah masuk repo.
