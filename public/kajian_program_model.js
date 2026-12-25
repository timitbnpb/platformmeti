/* Tab Model dan skenario di /kajian-program: pilih skenario, geser asumsi, hasil langsung dari model() (inti/kajian_rumus.js),
   kipas skenario lawan target, dan tornado kepekaan. Asumsi yang diubah tersimpan di alamat (?sk=...&a=kunci:nilai,...), tidak di server.
   INP: angka di samping penggeser berubah seketika; hitung ulang dan grafik menyusul lewat nanti(). */
import { t, angka } from "/i18n.js";
import { esc, ikon, nanti, kosongHtml } from "/inti/umum.js";
import { exHtml, pilihHtml } from "/inti/komponen.js";
import { hipPil } from "/inti/bukti.js";
import { model, nilaiParam, kepekaan, ANGGAPAN } from "/inti/kajian_rumus.js";
import { L, ada, nf, persen, rujukHtml, buktiPilHtml, lukis } from "/kajian_program_alat.js";
import { HASIL, SERI, hasilTeks, hasilGrafik } from "/kajian_program_label.js";

const pecahan = (p) => /^pecahan/.test(p.satuan?.id || "");
const tahun = (p) => /^tahun/.test(p.satuan?.id || "") && p.nilai > 1900;
const nilaiTeks = (p, v) => (tahun(p) ? String(Math.round(v)) : pecahan(p) ? persen(v, Math.abs(v) < 0.1 ? 2 : 1) : `${nf(v)} ${L(p.satuan)}`);
const langkah = (p) => { const s = (p.maks - p.min) / 100; return Number.isInteger(p.min) && Number.isInteger(p.maks) && Number.isInteger(p.nilai) && p.maks - p.min <= 100 ? 1 : s > 0 ? +s.toPrecision(2) : 1; };

export function pasang(el, { kode, D, mata }) {
  el.kjpBatal?.abort(); el.kjpBatal = new AbortController();
  const o = { signal: el.kjpBatal.signal };
  const P = D.model.param, SK = D.model.skenario, seri = SERI[kode], q = new URLSearchParams(location.search);
  let sk = SK.find((s) => s.id === q.get("sk")) ?? SK.find((s) => s.id === "dasar") ?? SK[0], ubah = {}, kunciPeka = "";
  for (const x of (q.get("a") || "").split(",")) { const [k, v] = x.split(":"); if (P[k] && ada(v) && +v >= P[k].min && +v <= P[k].maks) ubah[k] = +v; }
  const nilai = () => ({ ...nilaiParam(P, sk.ubah), ...ubah });
  const hitung = (n = nilai()) => model(kode, n);
  const srcHtml = (ids) => rujukHtml(ids, D.sumber);
  const bisaGeser = (k) => !/^(tahun_awal|kurs_)/.test(k) && P[k].min !== P[k].maks;

  const geserHtml = (k, n) => { const p = P[k]; return `<div class="kjp-geser"><label for="kjm-${esc(k)}">${esc(t("kjp.p." + k))}</label><output id="kjmo-${esc(k)}" for="kjm-${esc(k)}">${esc(nilaiTeks(p, n[k]))}</output>
    <input type="range" id="kjm-${esc(k)}" data-k="${esc(k)}" min="${Number(p.min)}" max="${Number(p.maks)}" step="${Number(langkah(p))}" value="${Number(n[k])}" aria-valuetext="${esc(nilaiTeks(p, n[k]))}">
    <p class="kjp-geser-ket"><span>${esc(nilaiTeks(p, p.min))}</span>${buktiPilHtml(p.bukti)} ${srcHtml(p.sumber)}<span>${esc(nilaiTeks(p, p.maks))}</span></p><p class="jm-bantu">${esc(L(p.dasar))}</p></div>`; };
  const barisHtml = (k, n) => { const p = P[k]; return `<tr><td data-label="${esc(t("kjp.k.asumsi"))}"><label for="kjn-${esc(k)}">${esc(t("kjp.p." + k))}</label> ${srcHtml(p.sumber)}</td><td data-label="${esc(t("kjp.k.nilai"))}"><input class="jm-isian kjp-angka" type="number" id="kjn-${esc(k)}" data-k="${esc(k)}" min="${Number(p.min)}" max="${Number(p.maks)}" step="any" value="${Number(n[k])}"${bisaGeser(k) ? "" : " disabled"}> <small>${esc(L(p.satuan))}</small></td><td class="jm-num" data-label="${esc(t("kjp.k.min"))}">${esc(nf(p.min))}</td><td class="jm-num" data-label="${esc(t("kjp.k.maks"))}">${esc(nf(p.maks))}</td><td data-label="${esc(t("kjp.k.bukti"))}">${buktiPilHtml(p.bukti)}</td><td data-label="${esc(t("kjp.k.dasar"))}">${esc(L(p.dasar))}</td></tr>`; };

  function kerangka() {
    const n = nilai(), m = hitung(n), peka = kepekaan(kode, P, n).map((r) => r.k), utama = [...peka.slice(0, 6), ...Object.keys(P).filter((k) => bisaGeser(k) && !peka.includes(k))].slice(0, 6);
    const pilihan = HASIL[kode].filter(([, j]) => j !== "thn").map(([k]) => [k, t("kjp.h." + k)]);
    kunciPeka = kunciPeka || m.utama;
    const skHtml = () => SK.map((s) => `<button type="button" data-sk="${esc(s.id)}" aria-pressed="${s === sk ? "true" : "false"}">${esc(L(s.nama))}</button>`).join("");
    el.innerHTML = exHtml({ id: "kjp-skenario", ikon: "grafik", topik: t("kjp.ey.model"), judulHtml: `${esc(t("kjp.j.model"))} ${hipPil()}`, subHtml: esc(t("kjp.s.model", { horizon: ANGGAPAN.horizon })),
      aksiHtml: `<button type="button" class="jm-tbl jm-tbl-kecil" data-kjm="reset">${ikon("balik", 16)}<span>${esc(t("kjp.reset"))}</span></button><button type="button" class="jm-tbl jm-tbl-kecil" data-kjm="salin">${ikon("tautan", 16)}<span>${esc(t("kjp.salin"))}</span></button>`,
      isiHtml: `<div class="jm-seg kjp-sk" role="group" aria-label="${esc(t("kjp.skenario"))}">${skHtml()}</div><p class="kjp-cerita" id="kjmCerita"></p>${kode === "b50" ? `<p class="jm-bantu">${esc(t("kjp.catatan.b50"))}</p>` : ""}
        <div class="kjp-model"><div class="kjp-model-kiri"><h3>${esc(t("kjp.geser_j"))}</h3><div class="kjp-geser-deret">${utama.map((k) => geserHtml(k, n)).join("")}</div></div>
        <div class="kjp-model-kanan"><p class="an-angka kjp-utama" id="kjmUtama" aria-live="polite"></p><div id="kjmKipas"></div></div></div>
        <details class="an-cara" id="kjmSemua"><summary>${ikon("tabel", 16)}${esc(t("kjp.semua_asumsi", { n: angka(Object.keys(P).length) }))}</summary><div class="jm-gulir"><table class="jm-tabel kjp-tabel" data-urut="tidak"><thead><tr>${["asumsi", "nilai", "min", "maks", "bukti", "dasar"].map((k) => `<th scope="col">${esc(t("kjp.k." + k))}</th>`).join("")}</tr></thead><tbody>${Object.keys(P).map((k) => barisHtml(k, n)).join("")}</tbody></table></div></details>`,
      kakiHtml: srcHtml([...new Set(Object.values(P).flatMap((x) => x.sumber ?? []))]) })
      + exHtml({ id: "kjp-hasil", ikon: "sasaran", topik: t("kjp.ey.hasil"), judulHtml: `${esc(t("kjp.j.hasil"))} ${hipPil()}`, isiHtml: `<dl class="pnr-angka kjp-hasil" id="kjmHasil" aria-live="polite"></dl>` })
      + exHtml({ id: "kjp-peka", ikon: "banding", topik: t("kjp.ey.peka"), judulHtml: `${esc(t("kjp.j.peka"))} ${hipPil()}`, subHtml: esc(t("kjp.s.peka")), aksiHtml: pilihHtml({ id: "kjmPeka", ikon: "sasaran", label: t("kjp.peka_pilih"), opsi: pilihan, nilai: kunciPeka }), isiHtml: `<div id="kjmTornado"></div>` });
    segarkan();
  }

  function kipas(m, n) {
    const wadah = el.querySelector("#kjmKipas");
    if (!seri || !m.tahun.length || !m.seri[seri.k]) { wadah.innerHTML = kosongHtml("kjp.grafik_belum"); return; }
    const lain = SK.map((s) => hitung({ ...nilaiParam(P, s.ubah) }).seri[seri.k]), th = seri.tahun ? seri.tahun(n) : n.tahun_target, target = seri.target(m, n);
    const baris = m.tahun.map((y, i) => ({ label: String(y), v: i ? null : m.seri[seri.k][0], tengah: m.seri[seri.k][i], bawah: Math.min(m.seri[seri.k][i], ...lain.map((a) => a[i])), atas: Math.max(m.seri[seri.k][i], ...lain.map((a) => a[i])) }));
    return lukis(wadah, "kipas", { baris, kipasNama: t("kjp.kipas_nama"), tengahNama: t("kjp.sk_pilihan"), target: ada(target) && m.tahun.includes(th) ? [{ label: String(th), v: target, nama: t("kjp.target") }] : [] }, { judul: t("kjp.j.kipas"), satuan: t("kjp.sat." + seri.sat), d: 1 });
  }
  function tornado(n) {
    const g = hasilGrafik(kode, kunciPeka), rows = kepekaan(kode, P, n, kunciPeka).slice(0, 8), wadah = el.querySelector("#kjmTornado");
    if (!rows.length) { wadah.innerHTML = kosongHtml("kjp.peka_kosong"); return; }
    return lukis(wadah, "tornado", { baris: rows.map((r) => ({ label: t("kjp.p." + r.k), a: r.rendah * g.kali, b: r.tinggi * g.kali, na: t("kjp.di_min"), nb: t("kjp.di_maks") })), ref: rows[0].dasar * g.kali, refNama: t("kjp.kini") }, { judul: t("kjp.h." + kunciPeka), satuan: g.satuan, d: 2 });
  }
  function segarkan() {
    const n = nilai(), m = hitung(n), pakaiUbah = Object.keys(ubah).length;
    el.querySelector("#kjmCerita").textContent = `${L(sk.cerita)}${pakaiUbah ? " " + t("kjp.diubah", { n: angka(pakaiUbah) }) : ""}`;
    el.querySelector("#kjmUtama").innerHTML = `<b>${esc(hasilTeks(kode, m.utama, m.hasil[m.utama], mata))}</b><span>${esc(t("kjp.h." + m.utama))}, ${esc(L(sk.nama))}</span>`;
    el.querySelector("#kjmHasil").innerHTML = HASIL[kode].map(([k]) => `<div><dd><b>${esc(hasilTeks(kode, k, m.hasil[k], mata))}</b></dd><dt>${esc(t("kjp.h." + k))}</dt></div>`).join("");
    const u = new URLSearchParams(location.search); u.set("sk", sk.id); pakaiUbah ? u.set("a", Object.entries(ubah).map(([k, v]) => `${k}:${v}`).join(",")) : u.delete("a");
    history.replaceState(null, "", `${location.pathname}?${u}${location.hash}`);
    return Promise.all([kipas(m, n), tornado(n)]);
  }
  let tunda = 0;
  const jadwal = () => { clearTimeout(tunda); tunda = setTimeout(() => nanti(segarkan), 60); };

  el.addEventListener("input", (e) => {
    const k = e.target.dataset?.k; if (!k || !P[k] || e.target.value === "") return;
    const v = Math.min(P[k].maks, Math.max(P[k].min, +e.target.value)); if (!Number.isFinite(v)) return;
    ubah[k] = v;
    const o = el.querySelector(`#kjmo-${CSS.escape(k)}`), g = el.querySelector(`#kjm-${CSS.escape(k)}`), a = el.querySelector(`#kjn-${CSS.escape(k)}`); // chrome urgent
    if (o) o.textContent = nilaiTeks(P[k], v);
    if (g && g !== e.target) g.value = v;
    if (g) g.setAttribute("aria-valuetext", nilaiTeks(P[k], v));
    if (a && a !== e.target) a.value = v;
    jadwal();
  }, o);
  el.addEventListener("change", (e) => { if (e.target.id === "kjmPeka") { kunciPeka = e.target.value; nanti(() => tornado(nilai())); } else if (e.target.id === `kjn-${e.target.dataset?.k}`) e.target.value = nilai()[e.target.dataset.k]; }, o); // tulis balik nilai yang dijepit
  el.addEventListener("click", async (e) => {
    const s = e.target.closest("[data-sk]"), a = e.target.closest("[data-kjm]");
    if (s) { sk = SK.find((x) => x.id === s.dataset.sk); ubah = {}; for (const b of s.parentElement.children) b.setAttribute("aria-pressed", String(b === s)); nanti(kerangka); }
    if (a?.dataset.kjm === "reset") { sk = SK.find((x) => x.id === "dasar") ?? SK[0]; ubah = {}; nanti(kerangka); }
    if (a?.dataset.kjm === "salin") { try { await navigator.clipboard.writeText(location.href); a.querySelector("span").textContent = t("kjp.disalin"); } catch { /* papan klip ditolak peramban */ } }
  }, o);
  kerangka();
}
