// kalender_ics.js (G45-603, fitur 84): menyisipkan tenggat konsultasi (kons_dokumen status 'terbit') ke public/kalender.ics. Dilayani worker.js hanya sesudah sesi atau token ics sah
// (token lama tetap sah: icsSah tidak berubah); draf dan arsip tidak pernah masuk (kueri hak.konsTenggatIcs). D1 hanya lewat hak.js.
import * as hak from "./hak.js";

const enc = new TextEncoder();
// RFC 5545: escape \ ; , dan baris baru
const esc = (s) => String(s ?? "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
// Lipat baris > 75 oktet (lanjutan diawali satu spasi), tanpa memotong di tengah karakter.
export function lipat(baris, nl = "\r\n") {
  if (enc.encode(baris).length <= 75) return baris;
  const potong = []; let kini = "", n = 0;
  for (const ch of baris) {
    const b = enc.encode(ch).length;
    if (n + b > (potong.length ? 74 : 75)) { potong.push(kini); kini = ""; n = 0; }
    kini += ch; n += b;
  }
  potong.push(kini);
  return potong.join(nl + " ");
}
const tglIcs = (t) => t.replaceAll("-", "");
const hariBerikut = (t) => new Date(Date.parse(t + "T00:00:00Z") + 86400e3).toISOString().slice(0, 10);
const stempel = (detik) => new Date(detik * 1000).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** Satu VEVENT hari penuh untuk tenggat sebuah dokumen konsultasi. d = { id, judul, instansi, tenggat, sumber_url, waktu }. */
export function eventTenggat(d, asal, nl = "\r\n") {
  const url = typeof d.sumber_url === "string" && d.sumber_url.startsWith("https://") ? d.sumber_url : `${asal}/kebijakan`;
  return ["BEGIN:VEVENT", `UID:kons-${d.id}@meti`, `DTSTAMP:${stempel(d.waktu)}`, `DTSTART;VALUE=DATE:${tglIcs(d.tenggat)}`, `DTEND;VALUE=DATE:${tglIcs(hariBerikut(d.tenggat))}`,
    `SUMMARY:${esc("Tenggat masukan: " + d.judul)}`, `DESCRIPTION:${esc("Konsultasi publik" + (d.instansi ? " - " + d.instansi : ""))}`, `URL:${url}`, "END:VEVENT"].map((x) => lipat(x, nl)).join(nl);
}

/** Murni: sisipkan peristiwa sebelum END:VCALENDAR terakhir; pemisah baris mengikuti berkas statis. Tanpa dokumen, teks tidak berubah. */
export function sisipTenggat(statis, dokumen, asal) {
  if (!dokumen?.length) return statis;
  const nl = statis.includes("\r\n") ? "\r\n" : "\n";
  const i = statis.lastIndexOf("END:VCALENDAR");
  if (i < 0) return statis;
  return statis.slice(0, i) + dokumen.map((d) => eventTenggat(d, asal, nl)).join(nl) + nl + statis.slice(i);
}

/** Respons ICS lengkap: berkas statis + tenggat konsultasi terbit. Pemanggil sudah memastikan sesi atau token sah. */
export async function icsLengkap(env, req, url) {
  const res = await env.ASSETS.fetch(new Request(new URL("/kalender.ics", url), { method: "GET" }));
  if (!res.ok) return res;
  const dokumen = (await hak.konsTenggatIcs(env)) ?? [];
  const teks = sisipTenggat(await res.text(), dokumen, url.origin);
  const h = new Headers(res.headers);
  h.delete("content-length"); h.delete("etag");
  if (!h.has("content-type")) h.set("content-type", "text/calendar; charset=utf-8");
  return new Response(req.method === "HEAD" ? null : teks, { status: 200, headers: h });
}
