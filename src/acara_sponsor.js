// acara_sponsor.js: dasbor sponsor, booth, dan kewajiban per ruang acara (0084, R-7). Hanya admin dan panitia ber-hak keuangan (dijaga hak.js). D1 hanya lewat hak.js.
import * as hak from "./hak.js";
import { bacaBody, gagal, json, perlu, PRIVAT } from "./util.js";
import { ADM, angka, lajuLewat, pilih, RE_ID, salahMedan, tanggal, teks } from "./unit.js";
import { BOOTH_MUAT, hapusAnak, RE_KODE, SPONSOR_MUAT, tulisAnak } from "./ruang_acara.js";

const id = angka(1, 999999999999);
const ANAK = {
  sponsor: SPONSOR_MUAT,
  booth: BOOTH_MUAT,
  kewajiban: [{ sponsor_id: id, uraian: teks(2, 300), tenggat: tanggal, status: pilih(["belum", "dikerjakan", "terpenuhi", "batal"]), bukti: teks(1, 600) }, ["sponsor_id", "uraian"], ["sponsor_id", "uraian", "status"]],
};
const sah = (p) => Object.hasOwn(ANAK, p.params.bagian);
const nomor = (s) => (RE_ID.test(s) ? Number(s) : null);
const tidakAda = () => gagal("tidak_ditemukan");

export const rute = {
  "GET /api/acara-sponsor/:kode": async (req, env, ctx, p) => {
    const akun = perlu(p);
    const r = RE_KODE.test(p.params.kode) && (await hak.acaraSponsorDasbor(env, akun, p.params.kode));
    return r ? json(r, 200, PRIVAT) : tidakAda();
  },
  "POST /api/acara-sponsor/:kode/isi/:bagian": (req, env, ctx, p) => { const akun = perlu(p); return sah(p) ? tulisAnak(req, env, akun, p.params.kode, p.params.bagian, null, ANAK[p.params.bagian]) : tidakAda(); },
  "PUT /api/acara-sponsor/:kode/isi/:bagian/:id": (req, env, ctx, p) => { const akun = perlu(p), i = nomor(p.params.id); return sah(p) && i ? tulisAnak(req, env, akun, p.params.kode, p.params.bagian, i, ANAK[p.params.bagian]) : tidakAda(); },
  "DELETE /api/acara-sponsor/:kode/isi/:bagian/:id": (req, env, ctx, p) => { const akun = perlu(p); return sah(p) ? hapusAnak(env, akun, p.params.kode, p.params.bagian, nomor(p.params.id)) : tidakAda(); },
  // { minat_id }: minat dari /sponsor dijadikan prospek (admin)
  "POST /api/acara-sponsor/:kode/dari-minat": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    if (!RE_KODE.test(p.params.kode)) return tidakAda();
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const b = await bacaBody(req, 256);
    if (!Number.isInteger(b.minat_id) || b.minat_id < 1) return salahMedan(["minat_id"]);
    const r = await hak.acaraSponsorDariMinat(env, akun, p.params.kode, b.minat_id);
    return r ? json(r, 201, PRIVAT) : tidakAda();
  },
  "GET /api/admin/acara-sponsor": async (req, env, ctx, p) => json({ baris: await hak.acaraSponsorLintas(env, perlu(p, ADM)) }, 200, PRIVAT),
};
