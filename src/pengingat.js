// pengingat.js: pengingat acara (R-9) dan "Ingatkan saya" (R-10): tautan Google Calendar, ICS beralarm, langganan kalender rahasia. D1 hanya lewat hak.js.
import * as hak from "./hak.js";
import { lipat } from "./kalender_ics.js";
import { pintuBot } from "./wa.js";
import { acak, bacaBody, bacaPotret, gagal, json, perlu, PRIVAT, sha } from "./util.js";
import { lajuLewat, periksa, salahMedan } from "./unit.js";

const RE_KODE = /^[a-z0-9-]{2,60}$/;
const GESER = { WIB: 7, WITA: 8, WIT: 9 };
/** Saluran yang penyedianya aktif. Surel: belum ada pengirim (K19); baris 'antre' menunggu pengirim bila SUREL_PENYEDIA dipasang. */
export const saluranAktif = (env) => ["situs", env.SUREL_PENYEDIA && "surel", env.WA_RAHASIA?.trim() && "wa"].filter(Boolean);
// acara kalender (potret statis); regulasi dan tenggat bukan acara yang bisa didaftari
const acaraKalender = async (env) => ((await bacaPotret(env, "https://aset.internal", "kalender"))?.baris ?? []).filter((b) => b?.slug && !["regulasi", "tenggat"].includes(b.jenis));
export const jalankanPengingatAcara = async (env, kini = Date.now()) => hak.sistem.pengingatAcara(env, saluranAktif(env), kini, await acaraKalender(env));

const esc = (s) => String(s ?? "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const cap = (ms) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const hariSesudah = (t) => new Date(Date.parse(t + "T00:00:00Z") + 86400e3).toISOString().slice(0, 10);
const ms = (t, zona) => Date.parse(`${t.slice(0, 10)}T${t.slice(11) || "09:00"}:00Z`) - GESER[zona] * 3600e3;
/** Waktu mulai dan selesai bentuk ICS. Tanpa jam = hari penuh; tanpa jam selesai = dua jam. Murni. */
export function rentang(r) {
  if (r.mulai.length === 10) return { harian: true, mulai: r.mulai.replaceAll("-", ""), selesai: hariSesudah((r.selesai ?? r.mulai).slice(0, 10)).replaceAll("-", "") };
  const a = ms(r.mulai, r.zona), b = r.selesai?.length > 10 ? ms(r.selesai, r.zona) : a + 7200e3;
  return { harian: false, mulai: cap(a), selesai: cap(Math.max(b, a)) };
}
/** Kalender ICS dengan alarm 7 hari, 1 hari, 2 jam. Tautan rapat daring tidak pernah ikut. Murni. */
export function susunIcs(baris, asal, kini = Date.now()) {
  const acara = baris.map((r) => {
    const t = rentang(r), jenis = t.harian ? ";VALUE=DATE" : "";
    return ["BEGIN:VEVENT", `UID:ruang-${r.id}@meti`, `DTSTAMP:${cap(kini)}`, `DTSTART${jenis}:${t.mulai}`, `DTEND${jenis}:${t.selesai}`, `SUMMARY:${esc(r.nama)}`,
      ...(r.tempat ? [`LOCATION:${esc(r.tempat)}`] : []), `URL:${asal}/acara/${r.kode}`,
      // acara batal tetap dikirim dengan STATUS:CANCELLED (tanpa alarm) supaya kalender pelanggan ikut membatalkannya
      ...(r.status === "batal" ? ["STATUS:CANCELLED"] : ["-P7D", "-P1D", "-PT2H"].flatMap((x) => ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(r.nama)}`, `TRIGGER:${x}`, "END:VALARM"])), "END:VEVENT"];
  });
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//METI//Ruang acara//ID", "CALSCALE:GREGORIAN", ...acara.flat(), "END:VCALENDAR", ""].map((x) => lipat(x)).join("\r\n");
}
export function tautanGoogle(r, asal) {
  const t = rentang(r);
  return "https://calendar.google.com/calendar/render?" + new URLSearchParams({ action: "TEMPLATE", text: r.nama, dates: `${t.mulai}/${t.selesai}`, location: r.tempat ?? "", details: `${asal}/acara/${r.kode}` });
}
const balasIcs = (teks, nama) => new Response(teks, { headers: { ...PRIVAT, "content-type": "text/calendar; charset=utf-8", "content-disposition": `attachment; filename="${nama}.ics"`, "x-content-type-options": "nosniff" } });

/** Nomor Indonesia ke bentuk 62...; null = kosongkan, undefined = tidak sah. */
export const nomorWa = (v) => {
  if (v == null || v === "") return null;
  const s = typeof v === "string" ? v.replace(/[\s().+-]/g, "").replace(/^0/, "62") : "";
  return /^62\d{8,14}$/.test(s) ? s : undefined;
};
const saklar = (v) => (typeof v === "boolean" ? (v ? 1 : 0) : undefined);
const TEKS_WA = { h7: "Tujuh hari lagi", h1: "Besok", j2: "Sebentar lagi (kurang dari dua jam)", jawab: "Mohon jawab undangan" };

const ruangBerjadwal = async (env, p) => {
  const akun = perlu(p);
  const h = RE_KODE.test(p.params.kode) && (await hak.ruangHak(env, akun, p.params.kode));
  return h && h.r.mulai ? h.r : null;
};

export const rute = {
  "GET /api/pengingat": async (req, env, ctx, p) => {
    const d = await hak.pengingatSaya(env, perlu(p));
    if (d.kabar?.some((k) => k.slug && !k.nama)) {
      const kal = new Map((await acaraKalender(env)).map((b) => [b.slug, b]));
      d.kabar = d.kabar.map((k) => (k.slug && !k.nama ? { ...k, nama: kal.get(k.slug)?.judul ?? k.slug, mulai: kal.get(k.slug)?.tanggal ?? null } : k));
    }
    return json({ ...d, tersedia: saluranAktif(env) }, 200, PRIVAT);
  },
  // { situs?, surel?, wa? (boolean), nomor_wa? }
  "PUT /api/pengingat": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const { d, medan } = periksa({ situs: saklar, surel: saklar, wa: saklar, nomor_wa: nomorWa }, await bacaBody(req, 512));
    if (!medan.length && d.wa === 1 && !(d.nomor_wa ?? (await hak.pengingatSaya(env, akun)).atur.wa_nomor)) medan.push("nomor_wa");
    if (medan.length || !Object.keys(d).length) return salahMedan(medan);
    const { nomor_wa, ...simpan } = d;
    if (nomor_wa !== undefined) { simpan.wa_nomor = nomor_wa; if (nomor_wa === null) simpan.wa = 0; }
    return json(await hak.pengingatAtur(env, akun, simpan), 200, PRIVAT);
  },
  // Tautan langganan baru (yang lama mati). Token hanya muncul di balasan ini; D1 menyimpan hash-nya.
  "POST /api/pengingat/langganan": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const token = acak(32);
    await hak.pengingatAtur(env, akun, { ics_hash: await sha(token) });
    return json({ url: new URL(`/api/pengingat/ics/${token}.ics`, req.url).href }, 201, PRIVAT);
  },
  "DELETE /api/pengingat/langganan": async (req, env, ctx, p) => {
    const akun = perlu(p);
    await hak.pengingatAtur(env, akun, { ics_hash: null });
    return json({ ok: true }, 200, PRIVAT);
  },
  // Terbuka tanpa sesi (aplikasi kalender tidak membawa cookie): hanya pemegang token. Salah = 404 seragam.
  "GET /api/pengingat/ics/:token": async (req, env, ctx, p) => {
    const m = p.params.token.match(/^([0-9a-f]{64})\.ics$/);
    const baris = m && (await hak.sistem.pengingatIcs(env, await sha(m[1])));
    return baris ? balasIcs(susunIcs(baris, new URL(req.url).origin), "meti-acara") : gagal("tidak_ditemukan");
  },
  // Tombol "Ingatkan saya" untuk satu ruang
  "GET /api/acara-ruang/:kode/kalender": async (req, env, ctx, p) => {
    const r = await ruangBerjadwal(env, p);
    return r ? json({ google: tautanGoogle(r, new URL(req.url).origin), ics: `/api/acara-ruang/${r.kode}/acara.ics` }, 200, PRIVAT) : gagal("tidak_ditemukan");
  },
  "GET /api/acara-ruang/:kode/acara.ics": async (req, env, ctx, p) => {
    const r = await ruangBerjadwal(env, p);
    return r ? balasIcs(susunIcs([r], new URL(req.url).origin), r.kode) : gagal("tidak_ditemukan");
  },
  // Bot WhatsApp: antrean pengingat milik orang yang setuju; yang dikembalikan sudah dianggap terkirim.
  "POST /api/wa/pengingat": async (req, env) => {
    await pintuBot(req, env);
    const asal = new URL(req.url).origin;
    const baris = (await hak.sistem.pengingatWaAmbil(env)) ?? [];
    return json({ baris: baris.map((x) => ({ nomor: x.wa_nomor,
      teks: `${TEKS_WA[x.jenis]}: ${x.nama}\n${x.jenis === "jawab" ? "Batas jawab " + x.batas_jawab : `${x.mulai.replace("T", " ")} ${x.zona}${x.tempat ? ", " + x.tempat : ""}`}\n${asal}/acara/${x.kode}\nMatikan pengingat: ${asal}/kalender` })) }, 200, PRIVAT);
  },
};
