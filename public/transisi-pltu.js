/* /transisi-pltu: transisi PLTU ujung ke ujung. Kerangka: kepala + ubin angka, sepuluh tab ujung ke ujung (?tab=...), tiap tab dimuat malas (tpl_<nama>.js).
   Data baru: transisi_pltu.json; data lama dirujuk saat runtime (tpl_umum.js). INP: tab berganti seketika (aria-selected + panel), isi berat lewat nanti(). */
import { halamanModul } from "/inti/modul.js";
import { B, muat, t, num, bukti, juta } from "/tpl_umum.js";

const TAB = [
  { k: "tambang", ikon: "beliung" }, { k: "armada", ikon: "industri" }, { k: "emisi", ikon: "karbon" }, { k: "pensiun", ikon: "linimasa" }, { k: "ganti", ikon: "tek-surya" },
  { k: "cofiring", ikon: "tek-bio" }, { k: "pekerja", ikon: "orang" }, { k: "dana", ikon: "kartu" }, { k: "kebijakan", ikon: "regulasi" }, { k: "isu", ikon: "peringatan" }, { k: "enb", ikon: "tek-panas" },
  { k: "dasar", ikon: "buku" },
].map((d) => ({ ...d, mod: d.k === "ringkasan" || d.k === "dasar" ? "/tek_" + d.k + ".js?k=" + ({ ringkasan: "", dasar: "transisi-berkeadilan" })[d.k] : "/tpl_" + d.k + ".js" }));
function kepala() {
  const m = B.pltu?.meta, p = B.tp?.tambang?.produksi?.at(-1), n = B.tp?.pengganti?.baris?.length || 0;
  const mati = B.pltu?.dampak?.nasional?.find((x) => x.id === "n1");
  const lead = B.tp && m ? t("tpl.lead", { mw: num(Math.round(m.mw_operasi / 1000), 0), n: num(m.unit_operasi, 0), mati: num(mati?.nilai || 0, 0) }) : t("tpl.lead_kosong");
  const ubin = [
    { ikon: "industri", nilai: m ? num(m.mw_operasi / 1000, 1) : "-", satuan: "GW", label: t("tpl.u.armada") },
    { ikon: "beliung", nilai: p ? num(p.produksi, 0) : "-", satuan: t("tpl.u.juta_t"), label: t("tpl.u.produksi", { th: p?.tahun || "" }) },
    { ikon: "peringatan", nilai: mati ? num(mati.nilai, 0) : "-", satuan: t("tpl.u.jiwa"), label: t("tpl.u.mati") },
    { ikon: "tek-surya", nilai: n ? String(n) : "-", satuan: t("tpl.u.pltu"), label: t("tpl.u.ganti") },
  ];
  const lencana = [bukti("via-pihak-ketiga", { sumber: "Global Energy Monitor", tanggal: "2026-11" }), bukti(p?.tingkat_bukti || "media", { sumber: "ESDM / MODI", tanggal: String(p?.tahun || "") }), bukti("kajian", { sumber: "CREA, IESR", tanggal: "2023" }), bukti("hipotesis", { sumber: "METI" })];
  return { lead, ubin: ubin.map((u, i) => ({ ...u, bukti: lencana[i] })) };
}
halamanModul({ kode: "tpl", tab: TAB, kosong: "tpl.kosong", kepala, muat: async () => { await muat(); return !!B.tp; } });
