/* /pasar-listrik-hijau: "Mau listrik hijau?" REC, PLTS atap, atau PPA untuk kebutuhan yang diisi, dengan tautan ke alat yang isiannya terbawa. */
import { t, angka } from "/i18n.js";
import { esc, ikon, nanti, rupiah } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { muatData, saatBahasa } from "/analisis.js";
import { jalurHijau } from "/inti/jalur_hijau_rumus.js";

const q = (a, isi) => `/alat?${new URLSearchParams({ a, ...Object.fromEntries(Object.entries(isi).map(([k, v]) => [k, String(v)])) })}`;
const TAUT = {
  rec: (x) => [["B22", q("B22", { mwh: x.mwh, target: 100 })], ["C02", q("C02", { listrik: x.kwh, plts_pakai: 0, rec_punya: x.mwh })]],
  atap: (x) => [["C03", q("C03", { ukuran_kwp: x.kwp, prov: x.prov })], ["C02", q("C02", { listrik: x.kwh, plts_pakai: x.kwh, rec_punya: 0 })]],
  ppa: (x) => [["C03", q("C03", { ukuran_kwp: x.kwp, prov: x.prov, tarif_ppa: Math.round(x.tarifPpa) })]],
};

export async function pasang(wadah) {
  const [atap, alat, hit] = await Promise.all(["plts_atap_hitung.json", "alat_asumsi.json", "hitung_asumsi.json"].map((n) => muatData(n)));
  const A = atap.asumsi, tarif = hit.asumsi.tarif_b2.nilai;
  const isi = { kwh: 1000000, prov: "31", tarif, tarifPpa: Math.round(tarif * (1 - hit.asumsi.diskon_ppa.nilai / 100)) };
  const plts = {
    harga: A.industri.harga_per_kwp_idr.nilai, om: A.industri.om_persen_per_tahun.nilai, susut: A.umum.degradasi_persen_per_tahun.nilai, umur: alat.asumsi.umur_plts.nilai,
    diskonto: alat.asumsi.diskonto_riil.nilai, inverterTahun: A.umum.ganti_inverter_tahun.nilai, inverterPersen: A.umum.ganti_inverter_persen_capex.nilai,
  };
  const rp = (v) => (v == null ? "-" : rupiah(v, { ringkas: true, desimal: 1 }));
  function hasil() {
    const pv = atap.provinsi.find((p) => p.kode === isi.prov).pvout_kwh_per_kwp_tahun;
    const r = jalurHijau({ ...isi, hargaRec: alat.asumsi.harga_rec.nilai, pvout: pv, plts }), el = wadah.querySelector("#jhHasil");
    if (!r) { el.innerHTML = `<p class="jm-bantu">${esc(t("pm.jh.lengkapi"))}</p>`; return; }
    const x = { kwh: Math.round(isi.kwh), mwh: Math.round(isi.kwh / 1000), kwp: Math.round(r.kwp), prov: isi.prov, tarifPpa: isi.tarifPpa };
    el.innerHTML = `<p>${esc(t("pm.jh.pln", { rp: rp(r.pln) }))}</p><ul class="hit-jalur al-asal">${r.jalur.map((j) => `<li><h3>${esc(t("pm.jh." + j.id))}</h3><p><b>${esc(rp(j.biaya))}</b> ${esc(t("pm.jh." + j.id + ".biaya"))}</p><p>${esc(t("pm.jh.total", { rp: rp(j.total) }))}</p><p class="jm-bantu">${esc(t("pm.jh." + j.id + ".ket", { kwp: angka(r.kwp, { desimal: 0 }), m2: angka(r.kwp * A.umum.luas_per_kwp_m2.nilai, { desimal: 0 }) }))}</p><p>${TAUT[j.id](x).map(([a, href]) => `<a class="jm-tbl" href="${esc(href)}">${ikon("kalkulator", 16)}<span>${esc(t("alat." + a + ".judul"))}</span></a>`).join(" ")}</p></li>`).join("")}</ul>`;
  }
  function rangka() {
    const medan = (k, sat) => `<div class="jm-medan"><label for="jh-${esc(k)}">${esc(t("pm.jh.m." + k))} <small>${esc(sat)}</small></label><input class="jm-isian" type="number" inputmode="decimal" step="any" min="0" id="jh-${esc(k)}" name="${esc(k)}" value="${esc(isi[k])}"></div>`;
    wadah.innerHTML = exHtml({ id: "jalur-hijau", ikon: "petir", tingkat: "h2", topik: t("pm.jh.ey"), judulHtml: esc(t("pm.jh.j")), subHtml: esc(t("pm.jh.sub")),
      isiHtml: `<form class="al-form" id="jhForm" novalidate><div class="al-medan">${medan("kwh", "kWh")}<div class="jm-medan"><label for="jh-prov">${esc(t("pm.c.provinsi"))}</label><select class="jm-pilih" data-asli id="jh-prov" name="prov">${atap.provinsi.map((p) => `<option value="${esc(p.kode)}"${p.kode === isi.prov ? " selected" : ""}>${esc(p.provinsi)}</option>`).join("")}</select></div>${medan("tarif", "Rp/kWh")}${medan("tarifPpa", "Rp/kWh")}</div></form>
<div id="jhHasil" aria-live="polite"></div><p class="jm-bantu">${esc(t("pm.jh.catatan"))}</p>` });
    wadah.querySelector("#jhForm").addEventListener("submit", (e) => e.preventDefault());
    wadah.querySelector("#jhForm").addEventListener("input", (e) => {
      const { name, value } = e.target;
      if (!name) return;
      isi[name] = name === "prov" ? value : value === "" ? NaN : Number(value);
      nanti(hasil);
    });
    hasil();
  }
  rangka();
  saatBahasa(rangka);
}
