/* /investasi#pembiayaan: kalkulator insentif per proyek. Dimuat saat tombol ditekan. Asumsi bawaan sama dengan model keuangan; rumus /inti/insentif_rumus.js. Bukan nasihat pajak. */
import { t, angka } from "/i18n.js";
import { esc, ikon, nanti, hantuHtml, rupiah } from "/inti/umum.js";
import { muatData } from "/analisis.js";
import { TEK, SKALA, bawaan } from "/model_keuangan_data.js";
import { insentifProyek, hitungInsentif } from "/inti/insentif_rumus.js";
import { tautanModel } from "/inti/model_tautan.js";

const PILIHAN = ["surya-utilitas", "bayu", "panas-bumi", "plta", "pltm", "biomassa", "biogas-pome"];
const MEDAN = [["mw", "MW"], ["modal", "Rp"], ["opex", "USD/kW"], ["fk", "%"], ["tarif", "Rp/kWh"], ["porsiImpor", "%"], ["beaMasuk", "%"]];

export async function pasang(wadah) {
  wadah.innerHTML = hantuHtml(3);
  const [peluang, atap, karbon, bangun, ins] = await Promise.all(["peluang.json", "plts_atap_hitung.json", "karbon_pasar.json", "biaya_bangun.json", "insentif.json"].map((n) => muatData(n)));
  let tek = PILIHAN[0], dasar, isi, pilih = null;
  const awal = () => {
    const x = TEK.find((e) => e.id === tek);
    dasar = bawaan(x, "ipp", { skalaRow: bangun.skala.find((r) => r.id === SKALA[tek]?.[0]) ?? null, peluang, atap, bangun, karbon, faktorLokasi: 1, grid: "jawa-bali", prov: x.surya ? atap.provinsi.find((p) => p.kode === "31")?.pvout_kwh_per_kwp_tahun : null }).nilai;
    const modal = dasar.capexUsdKw == null ? null : Math.round(dasar.mw * 1000 * dasar.capexUsdKw * dasar.kurs);
    isi = { mw: dasar.mw, modal, opex: dasar.opexUsdKwThn, fk: dasar.fk, tarif: dasar.tarif, porsiImpor: null, beaMasuk: null };
    pilih = null;
  };
  const nilai = () => ({ ...dasar, mw: isi.mw, capexUsdKw: isi.modal > 0 && isi.mw > 0 ? isi.modal / (isi.mw * 1000 * dasar.kurs) : null, opexUsdKwThn: isi.opex, fk: isi.fk, tarif: isi.tarif, tarifTahun2: isi.tarif === dasar.tarif ? dasar.tarifTahun2 : null });
  const ins_ = () => insentifProyek(ins.baris, tek);
  const terpilih = () => pilih ?? ins_().filter((r) => r.berNilai).map((r) => r.id);
  const persen = (x) => (x == null ? "-" : `${angka(x * 100, { desimal: 1 })}%`);

  function hasil() {
    const r = hitungInsentif(nilai(), ins.baris, tek, { porsiImpor: isi.porsiImpor, beaMasuk: isi.beaMasuk, pilih: terpilih() });
    const el = wadah.querySelector("#inhHasil");
    if (r.tanpa.kurang || r.dengan.kurang) { el.innerHTML = `<p class="jm-bantu">${esc(t("inh.lengkapi"))}</p>`; return; }
    const baris = [["inh.irr", persen(r.tanpa.irrProyek), persen(r.dengan.irrProyek)], ["inh.npv", rupiah(r.tanpa.npvProyek, { ringkas: true }), rupiah(r.dengan.npvProyek, { ringkas: true })],
      ["inh.capex", rupiah(r.tanpa.capex, { ringkas: true }), rupiah(r.dengan.capex, { ringkas: true })]];
    el.innerHTML = `<div class="jm-gulir"><table class="jm-tabel" data-urut="tidak" aria-label="${esc(t("inh.hasil"))}"><thead><tr><th scope="col">${esc(t("inh.ukuran"))}</th><th scope="col">${esc(t("inh.tanpa"))}</th><th scope="col">${esc(t("inh.dengan"))}</th></tr></thead><tbody>${baris.map(([k, a, b]) => `<tr><td data-label="${esc(t("inh.ukuran"))}">${esc(t(k))}</td><td class="jm-num" data-label="${esc(t("inh.tanpa"))}">${esc(a)}</td><td class="jm-num" data-label="${esc(t("inh.dengan"))}">${esc(b)}</td></tr>`).join("")}</tbody></table></div>
      ${(isi.porsiImpor > 0 && isi.beaMasuk > 0) || r.tanpa.capex !== r.dengan.capex ? "" : `<p class="jm-bantu">${esc(t("inh.isi_bea"))}</p>`}
      <p><a class="jm-tbl" href="${esc(tautanModel(tek, r.tanpa.v))}">${ikon("kalkulator", 16)}<span>${esc(t("inh.model_tanpa"))}</span></a> <a class="jm-tbl jm-tbl-utama" href="${esc(tautanModel(tek, r.dengan.v))}">${ikon("kalkulator", 16)}<span>${esc(t("inh.model_dengan"))}</span></a></p>`;
  }
  function rangka() {
    wadah.innerHTML = `<form class="al-form" id="inhForm" novalidate><div class="al-medan">
        <div class="jm-medan"><label for="inh-tek">${esc(t("mk.tek"))}</label><select class="jm-pilih" data-asli id="inh-tek" name="tek">${PILIHAN.map((k) => `<option value="${esc(k)}"${k === tek ? " selected" : ""}>${esc(t("mk.tek." + k))}</option>`).join("")}</select></div>
        ${MEDAN.map(([k, sat]) => `<div class="jm-medan"><label for="inh-${esc(k)}">${esc(t("inh.m." + k))} <small>${esc(sat)}</small></label><input class="jm-isian" type="number" inputmode="decimal" step="any" min="0" id="inh-${esc(k)}" name="${esc(k)}" value="${esc(isi[k] ?? "")}"></div>`).join("")}
      </div></form>
      <ul class="al-asal">${ins_().map((r) => `<li>${r.berNilai ? `<label class="al-cek"><input type="checkbox" data-ins="${esc(r.id)}"${terpilih().includes(r.id) ? " checked" : ""}><span><b>${esc(t("inh.i." + r.id))}</b></span></label>` : `<b>${esc(r.instrumen)}</b> <span class="jm-pil jm-pil-warn">${esc(t("inh.tanpa_angka"))}</span>`}
        <small class="jm-bantu"><a href="${esc(r.sumber_url)}" target="_blank" rel="noopener noreferrer">${esc(r.nomor_aturan)}</a>${r.nilai?.pasal ? " " + esc(r.nilai.pasal) : ""}. ${esc(r.berNilai ? t("inh.i." + r.id + ".ket") : r.syarat_ringkas)}</small></li>`).join("")}</ul>
      <div id="inhHasil" aria-live="polite"></div>
      <p class="jm-bantu">${esc(t("inh.catatan"))}</p>`;
    hasil();
  }
  wadah.oninput = (e) => {
    const el = e.target;
    if (el.dataset.ins) pilih = [...wadah.querySelectorAll("[data-ins]:checked")].map((x) => x.dataset.ins);
    else if (el.name === "tek") return;
    else if (el.name) isi[el.name] = el.value === "" ? null : Number(el.value);
    nanti(hasil);
  };
  wadah.onchange = (e) => { if (e.target.name === "tek") { tek = e.target.value; awal(); rangka(); wadah.querySelector("#inh-tek").focus(); } };
  wadah.onsubmit = (e) => e.preventDefault();
  awal();
  rangka();
}
