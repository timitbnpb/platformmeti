/* /investasi, tab Proyek: baris CSV proyek tersaring (dimuat saat tombol ditekan). Murni: t diberikan pemanggil. */

export function barisProyek(list, D, t, KOMP) {
  const kepala = [t("iv.csv.nama"), t("iv.f.tek"), t("iv.f.prov"), t("iv.c.kap") + " (MW)", t("iv.csv.tahap"), t("iv.c.pemilik"), t("iv.c.skor"), ...KOMP.map((k) => `${t("iv.col.komp")}: ${t("iv.kp." + k)} (0-100)`),
    t("iv.c.irr") + " (%)", t("iv.c.lcoe") + " (Rp/kWh)", t("iv.c.dana") + " (USD juta)", t("iv.csv.lat"), t("iv.csv.lng"), t("iv.csv.presisi"), t("iv.csv.label"), t("iv.csv.per"), "URL"];
  const bulat = (v, d = 0) => (v == null ? "" : Math.round(v * 10 ** d) / 10 ** d);
  return [kepala, ...list.map((b) => [b.nama, t("pj.tek." + b.tek), b.prov ?? "", b.mw, t("pj.st." + b.status), b.pemilik?.nama ?? "", b.skor ?? "", ...KOMP.map((k) => (b.k?.[k] == null ? "" : bulat(b.k[k] * 100, 1))),
    b.model?.irr == null ? "" : bulat(b.model.irr * 100, 2), bulat(b.model?.lcoe), bulat(b.model?.capex_usd_juta, 1), b.lat ?? "", b.lng ?? "", t("iv.csv.presisi." + (b.presisi || "tanpa")), t("iv.csv.hipotesis"), D.dibangun_pada, b.url ?? ""])];
}
