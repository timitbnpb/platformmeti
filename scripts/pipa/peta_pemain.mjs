// public/data/peta_pemain.json: matriks teknologi x peran (P16). Dihitung dari proyek_terpadu.json (E-37), pemangku/<proyek>.json
// (hanya tautan yang bukan hipotesis), dan organisasi.json (pembuat alat). Offline: node scripts/pipa/peta_pemain.mjs
// Pihak disatukan menurut nama baku (tanpa PT, Persero, Tbk, Ltd, tanda baca).
// ponytail: singkatan dan salah ejaan tidak terdeteksi (hanya ALIAS); tambahkan bila pemangku memunculkannya.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { kanonik, aktif, agregat } from "../../public/inti/agregat_proyek.js";
import { namaBaku } from "./lanskap_dunia.mjs";

const DATA = new URL("../../public/data/", import.meta.url);
const baca = (f) => JSON.parse(readFileSync(new URL(f, DATA), "utf8"));
export const PERAN = ["pengembang", "pembuat", "pemodal", "pembeli", "regulator"];
export const TEK = ["surya", "bayu", "hidro", "panas-bumi", "bioenergi", "biomassa-sampah", "penyimpanan", "nuklir"];
const DARI = { pemilik: "pengembang", pengembang: "pengembang", operator: "pengembang", pendana: "pemodal", pembeli: "pembeli", regulator: "regulator" };
const BUAT = ["manufaktur", "modul", "sel", "wafer", "polisilikon", "inverter-string", "inverter-sentral", "mikroinverter", "tracker-mounting"];
const PAKAR = { plts: "surya", biomassa: "bioenergi", sampah: "biomassa-sampah" };

const ALIAS = { plnip: "plnindonesiapower" };
export const kunciPihak = (nama) => { const k = namaBaku(nama); return ALIAS[k] || k; };

export function bangun({ terpadu, organisasi, pemangku }) {
  const sel = new Map(); /* "tek|peran" -> Map(kunci pihak -> {nama, id, proyek:Set}) */
  const catat = (tek, peran, nama, id, proyek) => {
    const kunci = kunciPihak(nama);
    if (!kunci) return; /* "Ltd" sisa salah urai bukan pihak */
    const s = sel.get(`${tek}|${peran}`) || sel.set(`${tek}|${peran}`, new Map()).get(`${tek}|${peran}`);
    const x = s.get(kunci) || s.set(kunci, { nama, id, proyek: new Set() }).get(kunci);
    if (!x.id && id) Object.assign(x, { nama, id }); /* ejaan yang punya profil menang */
    if (proyek) x.proyek.add(proyek);
  };
  const proyek = new Map(kanonik(terpadu).filter(aktif).map((p) => [p.id, p]));
  for (const p of proyek.values()) {
    for (const pid of [p.id, ...(p.id_kembar || [])]) {
      const g = pemangku(pid);
      if (!g) continue;
      const simpul = new Map(g.simpul.map((n) => [n.k, n]));
      for (const e of g.sisi) {
        const peran = DARI[e.p], n = simpul.get(e.b);
        /* regulasi bukan pihak; hipotesis (kandidat) tidak dihitung */
        if (!peran || e.t === "hipotesis" || !e.a.startsWith("proyek:") || !n || (n.j !== "org" && n.j !== "pemda")) continue;
        catat(p.tek, peran, n.nama, n.j === "org" ? n.id ?? null : null, p.id);
      }
    }
  }
  /* pembuat alat tidak tertaut ke proyek: dihitung dari direktori menurut bidang */
  for (const o of organisasi.baris) {
    if (!(o.peran_rantai || []).some((r) => BUAT.includes(r))) continue;
    for (const k of new Set((o.kepakaran || []).map((x) => PAKAR[x] || x))) if (TEK.includes(k)) catat(k, "pembuat", o.nama, o.id, null);
  }
  const baris = TEK.map((tek) => {
    const ps = [...proyek.values()].filter((p) => p.tek === tek);
    const total = agregat(ps);
    const peran = Object.fromEntries(PERAN.map((r) => {
      const pihak = [...(sel.get(`${tek}|${r}`)?.values() || [])];
      const terkait = [...new Set(pihak.flatMap((x) => [...x.proyek]))].map((id) => proyek.get(id));
      const a = terkait.length ? agregat(terkait) : null;
      return [r, {
        jumlah: pihak.length, proyek: a ? a.jumlah : null, mw: a ? a.mw : null,
        pihak: pihak.map((x) => ({ nama: x.nama, ...(x.id && { id: x.id }), n: x.proyek.size || null }))
          .sort((x, y) => (y.n || 0) - (x.n || 0) || x.nama.localeCompare(y.nama)),
      }];
    }));
    return { tek, proyek: total.jumlah, mw: total.mw, peran };
  });
  return { lapis: "publik", dibangun_pada: terpadu.dibangun_pada, baris };
}

export const bangunDariBerkas = () => bangun({
  terpadu: baca("proyek_terpadu.json"), organisasi: baca("organisasi.json"),
  pemangku: (id) => { const f = `pemangku/${id}.json`; return existsSync(new URL(f, DATA)) ? baca(f) : null; },
});

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  writeFileSync(new URL("peta_pemain.json", DATA), JSON.stringify(bangunDariBerkas()));
  console.log("peta_pemain.json ditulis");
}
