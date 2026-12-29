/* Surat tagihan dan kuitansi iuran untuk dicetak (REKOMENDASI-150 nomor 49). Hanya tampilan: angka dan status dari server.
   Alamat sekretariat, nama dan jabatan penanda tangan dikosongkan untuk diisi tangan. */
import { t, tanggal, bahasa } from "/i18n.js";
import { terbilang } from "/inti/terbilang.js";
import { esc, rupiah } from "/inti/umum.js";
import { cetakDokumen, tandaTanganHtml } from "/inti/cetak.js";

const GARIS = "............................................................";
const tgl = (v) => (v ? tanggal(v, { gaya: "panjang" }) : "-");
/** r = baris iuran_tagihan (nomor, nama, tahun, kategori, nominal, jatuh_tempo, status, dibayar_pada). rek = rekening tujuan atau null. */
export function dokumenTagihanHtml(r, rek = null) {
  const lunas = r.status === "lunas";
  const nomor = lunas ? r.nomor.replace(/^TG-/, "KW-") : r.nomor;
  const sebut = bahasa() === "id" ? terbilang(r.nominal) : "";
  const baris = [["tc.nomor", nomor], lunas ? ["tc.untuk_tagihan", r.nomor] : null, [lunas ? "tc.dari" : "tc.kepada", r.nama || GARIS], ["tc.uraian", t("tc.iuran", { tahun: r.tahun, kategori: t("itg.kat." + r.kategori) })],
    ["itg.k.nominal", rupiah(r.nominal)], sebut ? ["tc.terbilang", sebut] : null, lunas ? ["itg.f.dibayar", tgl(r.dibayar_pada)] : ["itg.k.jatuh_tempo", tgl(r.jatuh_tempo)],
    lunas ? null : ["tc.rekening", rek ? [rek.bank, rek.nomor, rek.nama].filter(Boolean).join(", ") : GARIS]].filter(Boolean);
  return `<p class="cd-kop">${esc(t("iu.bb.org"))}<br>${esc(t("tc.alamat"))} ${GARIS}</p>
    <h1>${esc(t(lunas ? "tc.kuitansi" : "tc.surat"))}</h1>
    <table><tbody>${baris.map(([k, v]) => `<tr><th scope="row">${esc(t(k))}</th><td>${esc(v)}</td></tr>`).join("")}</tbody></table>
    <p>${esc(t(lunas ? "tc.lunas" : "tc.mohon"))}</p>
    <p>${esc(t("tc.tempat_tanggal"))} ..............................., ...............................</p>
    ${tandaTanganHtml(t(lunas ? "tc.penerima" : "tc.bendahara"))}
    <p>${esc(t("iu.bb.catatan"))} ${esc(t("tc.sumber", { tanggal: tgl(new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10)) }))}</p>`;
}
export const cetakTagihan = (r, rek) => cetakDokumen(dokumenTagihanHtml(r, rek));
