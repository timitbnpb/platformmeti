/* Gambar poster 1080x1350 di kanvas lalu unduh PNG. Hanya gambar asal sama (kanvas tidak tercemar), warna dari token tema. */
import { t, ada, angka, tanggal, bahasaData } from "/i18n.js";
import { butirLembar } from "/inti/lembar_teks.js";
import { unduhBlob } from "/inti/aksi_ex.js";
import { susunPoster, bungkus, LEBAR, TINGGI } from "/inti/poster_hitung.js";

const gambarDari = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

export async function unduhPoster(ref) {
  const r = await fetch("/data/lembar_fakta.json");
  if (!r.ok) throw new Error("lembar");
  const l = (await r.json()).lembar.find((x) => x.ref === ref);
  if (!l) throw new Error("lembar " + ref);
  const b = bahasaData(), nama = l.nama?.[b] ?? l.nama?.id ?? ref;
  const f = { angka, tanggal, satuan: (s, bh) => (ada(`lb.sat.${bh}.${s}`) ? t(`lb.sat.${bh}.${s}`) : s) };
  const butir = butirLembar(l, b, f);
  await Promise.all([400, 600, 800].map((w) => document.fonts?.load(`${w} 20px Inter`).catch(() => null)));
  const [logo, lambang] = await Promise.all([gambarDari("/img/logo-meti-tanda.png"), l.jenis === "provinsi" ? gambarDari(`/img/provinsi/${encodeURIComponent(ref)}.png`) : null]);

  const cv = Object.assign(document.createElement("canvas"), { width: LEBAR, height: TINGGI }), c = cv.getContext("2d");
  const tok = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const font = (px, tebal) => `${tebal} ${px}px Inter, Arial, sans-serif`;
  const ukur = (s, px, tebal) => { c.font = font(px, tebal); return c.measureText(s).width; };
  const tulis = (s, x, y, px, tebal, warna) => { c.font = font(px, tebal); c.fillStyle = warna; c.fillText(s, x, y); };
  const pasang = (img, x, y, sisi) => { if (!img) return; const k = sisi / Math.max(img.width, img.height); c.drawImage(img, x, y, img.width * k, img.height * k); };

  c.fillStyle = tok("--surface"); c.fillRect(0, 0, LEBAR, TINGGI);
  c.fillStyle = tok("--brand"); c.fillRect(0, 0, LEBAR, 230);
  c.fillStyle = tok("--sorot"); c.fillRect(0, 230, LEBAR, 8);
  const tempel = lambang || logo;
  if (tempel) { c.fillStyle = "white"; c.beginPath(); c.roundRect(LEBAR - 180, 50, 130, 130, 18); c.fill(); pasang(tempel, LEBAR - 170, 60, 110); }
  tulis(t("jm.merek"), 40, 52, 22, 600, tok("--on-brand"));
  /* nama panjang membungkus; huruf mengecil bila lebih dari dua baris */
  let px = 60, judul;
  do { judul = bungkus(nama, LEBAR - 260, (s) => ukur(s, px, 800)); px -= 4; } while (judul.length > 2 && px > 28);
  px += 4;
  judul.forEach((s, i) => tulis(s, 40, 62 + px + i * px * 1.1, px, 800, tok("--on-brand")));
  tulis(`${t("lb.jenis." + l.jenis)}, ${t("lb.per", { tgl: tanggal(l.tanggal_beku) })}`, 40, 212, 22, 400, tok("--on-brand"));

  const { kartu } = susunPoster(butir.map((x) => ({
    label: x.label, nilai: x.nilai + (x.est ? " (EST)" : ""),
    catatan: [`${t("lb.sumber")} ${x.sumber}, ${t("lb.diperiksa", { tgl: x.tanggal })}`, x.est ? x.cara : ""],
  })), ukur);
  for (const k of kartu) {
    c.fillStyle = tok("--card"); c.strokeStyle = tok("--line"); c.lineWidth = 2;
    c.beginPath(); c.roundRect(k.x, k.y, k.w, k.h, 16); c.fill(); c.stroke();
    for (const z of k.baris) tulis(z.teks, z.x, z.y, z.px, z.tebal, tok(z.peran === "nilai" ? "--accent" : z.peran === "label" ? "--head" : "--ink2"));
  }
  const kaki = bungkus(butir.some((x) => x.est) ? t("lb.est_d") : "", LEBAR - 80, (s) => ukur(s, 15, 400));
  kaki.forEach((s, i) => tulis(s, 40, TINGGI - 66 + i * 20, 15, 400, tok("--ink2")));
  tulis(`${location.host}/lembar?j=${ref}`, 40, TINGGI - 20, 16, 600, tok("--head"));

  const blob = await new Promise((ok) => cv.toBlob(ok, "image/png"));
  if (!blob) throw new Error("png");
  unduhBlob(blob, `meti-poster-${ref}.png`);
}
