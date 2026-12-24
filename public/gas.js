/* /gas: gas jembatan transisi. Kerangka: kepala + ubin angka, sembilan tab (?tab=...), tiap tab dimuat malas (gsj_<nama>.js).
   Data baru: gas.json (rujukan id + butir bersumber); data lama dirujuk saat runtime (gsj_umum.js). INP: tab berganti seketika (aria-selected + panel), isi berat lewat nanti(). */
import { halamanModul } from "/inti/modul.js";
import { B, muat, t, num, bukti, src } from "/gsj_umum.js";

const TAB = [
  { k: "neraca", ikon: "grafik", g: "neraca" }, { k: "transisi", ikon: "linimasa", g: "neraca" },
  { k: "pembangkit", ikon: "petir", g: "proyek" },
  { k: "lng", ikon: "kapal", g: "rantai" }, { k: "pipa", ikon: "sambung", g: "rantai" },
  { k: "harga", ikon: "tag", g: "aturan" }, { k: "kebijakan", ikon: "palu", g: "aturan" },
  { k: "pemain", ikon: "gedung", g: "pelaku" }, { k: "isu", ikon: "peringatan", g: "pelaku" },
].map((d) => ({ ...d, mod: "/gsj_" + d.k + ".js" }));
const sb = (id) => { const s = src(id); return { sumber: s?.penerbit || "", tanggal: s?.tanggal_periksa || "" }; };

function kepala() {
  const G = B.gs, A = G?.pembangkit.angka[0], fk = G?.pembangkit.fk_2024, N = G?.neraca.pemanfaatan, hg = G?.harga.hitung.skenario[0];
  const lead = G ? t("gsj.lead", { gw: num(A.nilai, 1), fk: num(fk.nilai, 0), uses: num(N.total, 0), harga: num(hg.harga, 0) }) : t("gsj.lead_kosong");
  const ubin = [
    { ikon: "petir", nilai: A ? num(A.nilai, 1) : "-", satuan: "GW", label: t("gsj.u.ruptl") },
    { ikon: "grafik", nilai: fk ? num(fk.nilai, 0) : "-", satuan: "%", label: t("gsj.u.fk") },
    { ikon: "gas", nilai: N ? num(N.total, 0) : "-", satuan: "BBTUD", label: t("gsj.u.guna") },
    { ikon: "tag", nilai: hg ? num(hg.harga, 0) : "-", satuan: "US$/MMBTU", label: t("gsj.u.hgbt") },
  ];
  const lencana = G ? [bukti(A.tingkat_bukti, sb(A.sumber_id)), bukti(fk.tingkat_bukti, sb(fk.sumber_id)), bukti(N.tingkat_bukti, sb(N.sumber_id)), bukti(hg.tingkat_bukti, sb(hg.sumber_id))] : [];
  return { lead, ubin: ubin.map((u, i) => ({ ...u, bukti: lencana[i] })) };
}
halamanModul({ kode: "gsj", tab: TAB, kosong: "gsj.kosong", kepala, muat: async () => { await muat(); return !!B.gs; } });
