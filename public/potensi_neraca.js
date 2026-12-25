/* /potensi tab Neraca: potensi, terpasang, konstruksi, izin, rencana, dan sisa per energi; peta provinsi; 12 pasangan garap dulu.
   Data: /data/potensi/neraca.json dan neraca_provinsi.json (scripts/pipa/neraca.mjs). Sisa selalu rentang; selisih ke potensi teknis
   dipisah dari selisih ke target; potensi RUEN per provinsi tidak dijumlah dengan potensi ESDM. */
import { t, angka } from "/i18n.js";
import { esc, ikon, nanti, kosongHtml } from "/inti/umum.js";
import { exHtml, pilihHtml } from "/inti/komponen.js";
import { PROV } from "/inti/prov_singkat.js";
import { petaKoroplet } from "/peta_koroplet.js";
import { L, nf, rujukHtml, lukis, tabelHtml } from "/kajian_program_alat.js";
import { kuintil } from "/potensi_peta.js";

let N = null, P = null, S = { sd: "surya", u: "sisa" };
const srcHtml = (ids) => rujukHtml(ids, N.sumber);
const estPilHtml = () => `<span class="jm-pil jm-pil-warn">EST</span>`;
const mw = (v) => (v == null ? t("ptn.nr.belum") : nf(v, 0));
const rtg = (a, b) => (a == null ? t("ptn.nr.belum") : t("ptn.nr.sampai", { a: nf(a), b: nf(b) }));
const nama = (e) => L(e.nama);
const pendek = (e) => nama(e).replace(/\s*[(（].*$/, ""); // label grafik: keterangan dalam kurung tetap di tabel
const bertarget = () => N.nasional.filter((e) => e.target_ruptl_2034?.nilai != null);
const proyek = (e) => e.terdaftar_belum_konstruksi || { izin: {}, rencana: {} };

/* ---------- ringkasan nasional ---------- */
function ringkasHtml() {
  const tt = N.total_target, s = N.total.sisa_mw;
  return `<p class="ptn-ringkas"><b>${esc(t("ptn.nr.jawab", { p: nf(tt.terpasang.nilai), tg: nf(tt.target_2034.nilai), g: nf(tt.selisih.nilai), a: nf(s.rendah), b: nf(s.tinggi) }))}</b> ${estPilHtml()} ${srcHtml([tt.terpasang.sumber, tt.target_2034.sumber])}</p>
    ${N.baca_dulu.filter((x) => x.sumber).map((x) => `<p class="jm-bantu">${ikon("peringatan", 16)} ${esc(L(x))} ${srcHtml(x.sumber)}</p>`).join("")}`;
}
const bacaHtml = () => `<details class="an-cara"><summary>${ikon("info", 16)}${esc(t("ptn.nr.baca"))}</summary><ul class="ptn-butir">${N.baca_dulu.filter((x) => !x.sumber).map((x) => `<li>${esc(L(x))}</li>`).join("")}</ul></details>`;
/* energi yang jumlah proyeknya melewati target (Air): alasannya harus terbaca tepat di bawah angka, bukan hanya di kartu terlipat */
const lewatHtml = () => bertarget().filter((e) => e.terpasang.nilai + e.berjalan_konstruksi.nilai + proyek(e).izin.nilai + proyek(e).rencana.nilai > e.target_ruptl_2034.nilai)
  .flatMap((e) => (e.catatan_proyek || []).map((c) => `<p class="jm-bantu">${ikon("peringatan", 16)} <b>${esc(nama(e))}</b>: ${esc(L(c))}</p>`)).join("");
function tabelTargetHtml() {
  const kepala = ["ptn.nr.k.energi", "ptn.nr.k.target", "ptn.nr.k.terpasang", "ptn.nr.k.konstruksi", "ptn.nr.k.izin", "ptn.nr.k.rencana", "ptn.nr.k.selisih", "ptn.nr.k.sisa"].map((k) => t(k));
  const baris = bertarget().map((e) => [nama(e), mw(e.target_ruptl_2034.nilai), mw(e.terpasang.nilai), mw(e.berjalan_konstruksi.nilai), mw(proyek(e).izin.nilai), mw(proyek(e).rencana.nilai), mw(e.selisih_ke_target.nilai), rtg(e.sisa_belum_ada_proyek.nilai, e.sisa_belum_ada_proyek.batas_atas.nilai)]);
  return tabelHtml(kepala, baris, t("ptn.nr.j.status"));
}
function selisihPotensiHtml() {
  const kepala = ["ptn.nr.k.energi", "ptn.nr.k.potensi", "ptn.nr.k.terpasang", "ptn.nr.k.selisih_potensi"].map((k) => t(k));
  return tabelHtml(kepala, N.nasional.map((e) => [nama(e), mw(e.potensi_teknis?.resmi?.nilai), mw(e.terpasang.nilai), mw(e.selisih_ke_potensi.nilai)]), t("ptn.nr.j.potensi"));
}

/* ---------- rincian per energi (dilipat) ---------- */
// isi dan tambah sudah di-escape pemanggil
const brsHtml = (k, isi, x, tambah = "") => "<div><dt>" + esc(t(k)) + "</dt><dd>" + isi + " " + (x?.est ? estPilHtml() : "") + " " + (x?.sumber ? srcHtml(x.sumber) : "") + (x?.rumus ? "<small>" + esc(L(x.rumus)) + "</small>" : "") + tambah + "</dd></div>";
const petaHtml = (svg) => svg || kosongHtml("ptn.peta.galat"); /* keluaran petaKoroplet sudah di-escape di sumbernya */
const catatanHtml = (a) => a.map((k) => esc(L(k.catatan))).filter(Boolean).join(" ");
const rentangHtml = (x, k) => (x?.nilai ? esc(t("ptn.nr.tengah", { a: nf(x.nilai.rendah), c: nf(x.nilai.tengah ?? x.nilai.rendah), b: nf(x.nilai.tinggi), satuan: k })) : esc(t("ptn.nr.belum")));
const dua = (x, satuan) => (x?.nilai ? `${esc(rtg(x.nilai.rendah, x.nilai.tinggi))} ${esc(satuan)}` : `${esc(t("ptn.nr.belum"))}${x?.alasan ? `: ${esc(L(x.alasan))}` : ""}`);
const setaraHtml = (x) => (x?.jumlah ? `${esc(t("ptn.nr.unit", { n: angka(x.jumlah), nama: x.acuan.nama, mw: nf(x.acuan.mw), satuan: x.acuan.satuan }))} ${srcHtml(x.acuan.sumber)}` : esc(t("ptn.nr.belum")));
function kartuHtml(e) {
  const po = e.potensi_teknis?.resmi, sisa = e.sisa_belum_ada_proyek, inv = e.investasi?.ke_target ?? e.investasi_proyek_terdaftar, tk = e.tenaga_kerja?.bangun ? e.tenaga_kerja : e.tenaga_kerja_proyek_terdaftar;
  const set = e.pembangkit_setara?.ke_target ? e.pembangkit_setara : { ke_target: e.pembangkit_setara_potensi };
  const banding = [e.potensi_teknis?.pembanding, e.potensi_teknis?.perkiraan].flat().filter(Boolean);
  return `<details class="kjp-lipat"><summary><b>${esc(nama(e))}</b><span class="pnr-tanda"><span class="pnr-tek">${esc(sisa.nilai == null ? t("ptn.nr.tanpa_target") : t("ptn.nr.sisa_pil", { r: rtg(sisa.nilai, sisa.batas_atas.nilai) }))}</span></span></summary><div class="kjp-lipat-isi"><dl class="pnr-butir">
    ${po ? brsHtml("ptn.nr.k.potensi", `${esc(mw(po.nilai))} MW (${esc(po.tahun)})`, po, `<small>${esc(L(po.metode))}</small>`) : ""}
    ${banding.map((x) => brsHtml("ptn.nr.k.pembanding", `${esc(mw(x.nilai))} ${esc(x.satuan || "MW")} (${esc(x.tahun ?? "")})`, x, x.metode ? `<small>${esc(L(x.metode))}</small>` : "")).join("")}
    ${brsHtml("ptn.nr.k.selisih_potensi", `${esc(mw(e.selisih_ke_potensi.nilai))} MW`, e.selisih_ke_potensi)}
    ${brsHtml("ptn.nr.k.target", e.target_ruptl_2034?.nilai == null ? `${esc(t("ptn.nr.belum"))}: ${esc(L(e.target_ruptl_2034?.alasan))}` : `${esc(mw(e.target_ruptl_2034.nilai))} MW`, e.target_ruptl_2034)}
    ${sisa.nilai == null ? "" : brsHtml("ptn.nr.k.sisa", `${esc(rtg(sisa.nilai, sisa.batas_atas.nilai))} MW`, sisa, `<small>${esc(L(sisa.catatan))}</small>`)}
    ${brsHtml("ptn.nr.k.investasi", rentangHtml(inv, t("ptn.nr.miliar")), inv, L(inv?.catatan_hitung) ? `<small>${esc(L(inv.catatan_hitung))}</small>` : "")}
    ${brsHtml("ptn.nr.k.bangun", dua(tk?.bangun, t("ptn.nr.orang_tahun")), tk?.bangun)}
    ${brsHtml("ptn.nr.k.operasi", dua(tk?.operasi, t("ptn.nr.orang")), tk?.operasi)}
    ${brsHtml("ptn.nr.k.setara", setaraHtml(set.ke_target), set.ke_target)}
    ${set.sisa_belum_ada_proyek ? brsHtml("ptn.nr.k.setara_sisa", setaraHtml(set.sisa_belum_ada_proyek), set.sisa_belum_ada_proyek) : ""}
    </dl>${[...(e.catatan_proyek || []), ...(e.catatan ? [e.catatan] : [])].map((c) => `<p class="jm-bantu">${esc(L(c))}</p>`).join("")}
    ${(e.proyek_terbesar_belum_operasi || []).length ? `<h4>${esc(t("ptn.nr.terbesar"))}</h4><ul class="kjp-daftar">${e.proyek_terbesar_belum_operasi.map((p) => `<li><a href="${esc(/^https:/.test(p.url) ? p.url : "#")}" target="_blank" rel="noopener noreferrer">${esc(p.nama)}</a>: ${esc(mw(p.mw))} MW, ${esc(p.provinsi ?? "")}</li>`).join("")}</ul>` : ""}</div></details>`;
}

/* ---------- peta provinsi ---------- */
const UKUR = ["sisa", "selisih", "proyek", "terpasang"];
const nilaiProv = (b, sd, u) => {
  const [po, pasang, k, i, r, sel] = b.energi[sd] || [];
  if (po == null) return null;
  if (u === "terpasang") return pasang;
  if (u === "proyek") return k + i + r;
  if (u === "selisih") return Math.max(0, sel);
  return Math.max(0, sel - k - i - r);
};
const SUMBER_UKUR = { sisa: ["potensi_mw", "terpasang_mw", "proyek_mw"], selisih: ["potensi_mw", "terpasang_mw"], proyek: ["proyek_mw"], terpasang: ["terpasang_mw"] };
async function gambarPeta() {
  const nl = new Map(P.baris.map((b) => [b.kode, nilaiProv(b, S.sd, S.u)])), q = kuintil([...nl.values()]), label = t("ptn.nr.u." + S.u), nmSd = L(P.energi.find((e) => e.id === S.sd).nama);
  const data = new Map(P.baris.map((b) => [b.kode, { kelas: q.kelas(nl.get(b.kode)), tip: `${b.nama}: ${mw(nl.get(b.kode))}${nl.get(b.kode) == null ? "" : " MW"}` }]));
  const svg = await petaKoroplet({ data, nama: (k) => PROV[k]?.[0] || k, label: `${label}, ${nmSd}`, legenda: [...q.rentang.map(([, b, k]) => ({ kelas: "inf-k" + k, teks: t("ptn.peta.sampai", { b: nf(b) }) })), { kelas: "inf-kx", teks: t("ptn.tanpa") }] });
  const el = document.getElementById("ptnNrPeta");
  if (!el) return;
  const s = SUMBER_UKUR[S.u].map((k) => P.kolom[k]);
  el.innerHTML = `<p class="ptn-ringkas">${esc(t("ptn.nr.peta_ket", { u: label, nama: nmSd }))} ${S.u === "sisa" || S.u === "selisih" ? estPilHtml() : ""} ${rujukHtml(s.map((k) => k.sumber), P.sumber)}</p>${petaHtml(svg)}
    <p class="jm-bantu">${catatanHtml(s)} ${esc(t("ptn.nr.peta_batas"))} <a href="#peta">${esc(t("ptn.nr.peta_potensi"))}</a></p>
    <details class="an-cara"><summary>${ikon("tabel", 16)}${esc(t("kjp.tabel_data"))}</summary>${tabelHtml([t("ptn.mx.prov"), "MW"], P.baris.map((b) => [b.nama, nl.get(b.kode)]).sort((a, b) => (b[1] ?? -1) - (a[1] ?? -1)).map(([n, v]) => [n, mw(v)]), label)}</details>`;
}

/* ---------- prioritas ---------- */
const prioHtml = () => `<ol class="kjp-mengapa">${N.prioritas.garap_dulu.map((x) => `<li><span class="pnr-no">${angka(x.urutan)}</span><h3>${esc(L(N.nasional.find((e) => e.id === x.energi)?.nama) || x.energi)}, <a href="/wilayah?prov=${esc(x.kode)}">${esc(x.provinsi)}</a></h3><p>${esc(L(x.alasan))}</p><p class="jm-bantu">${esc(t("ptn.nr.skor", { s: nf(x.skor, 2), k: x.muncul_di_skenario }))}</p></li>`).join("")}</ol>`;
function metodeHtml() {
  const p = N.prioritas, u = p.uji_kepekaan;
  return `<details class="an-cara"><summary>${ikon("info", 16)}${esc(t("ptn.nr.metode"))}</summary><p>${esc(L(p.metode))} ${esc(L(p.aturan_pilih))} ${rujukHtml(Object.values(p.sumber).flat(), N.sumber)}</p>${tabelHtml([t("ptn.nr.k.kriteria"), t("ptn.nr.k.bobot"), t("ptn.nr.k.cara")], Object.entries(p.bobot).map(([k, v]) => [t("ptn.nr.kr." + k), `${angka(v * 100)}%`, L(p.kriteria[k])]), t("ptn.nr.metode"))}</details>
    <details class="an-cara"><summary>${ikon("tabel", 16)}${esc(t("ptn.nr.kepekaan", { n: angka(u.jumlah_skenario) }))}</summary>${tabelHtml([t("ptn.nr.k.skenario"), t("ptn.nr.k.sama"), t("ptn.nr.k.baru")], u.skenario.map((s) => [L(s.nama), `${s.sama_dengan_dasar}/12`, s.masuk_baru.map((m) => `${L(N.nasional.find((e) => e.id === m.energi).nama)} ${m.provinsi}`).join(", ") || "-"]), t("ptn.nr.k.skenario"))}</details>`;
}

export async function neraca(el, { neraca: data }) {
  N = data;
  el.innerHTML = exHtml({ id: "ptn-nr", ikon: "banding", topik: t("ptn.nr.ey"), judulHtml: esc(t("ptn.nr.j.status")), isiHtml: `${ringkasHtml()}<div id="ptnNrGf"></div><p class="jm-bantu">${esc(t("ptn.nr.garis_target"))}</p>${lewatHtml()}<h3 class="ptn-sub">${ikon("peringatan", 18)}<span>${esc(t("ptn.nr.j.sisa"))}</span></h3><div id="ptnNrSisa"></div>${tabelTargetHtml()}${lewatHtml()}${bacaHtml()}` })
    + exHtml({ id: "ptn-nr-biaya", ikon: "koper", topik: t("ptn.nr.ey_biaya"), judulHtml: esc(t("ptn.nr.j.biaya")), isiHtml: `<p class="ptn-ringkas">${esc(t("ptn.nr.biaya_jawab", { a: nf(N.total.investasi_miliar_usd.rendah), b: nf(N.total.investasi_miliar_usd.tinggi), c: nf(N.total.bangun_orang_tahun.rendah), d: nf(N.total.bangun_orang_tahun.tinggi) }))} ${estPilHtml()}</p><p class="jm-bantu">${esc(t("ptn.nr.total_ket", { n: angka(N.total.energi.length) }))}</p><div class="kjp-lipat-deret">${N.nasional.map((e) => kartuHtml(e)).join("")}</div>` })
    + exHtml({ id: "ptn-nr-potensi", ikon: "berlian", topik: t("ptn.nr.ey_potensi"), judulHtml: esc(t("ptn.nr.j.potensi")), subHtml: esc(t("ptn.nr.s.potensi")), isiHtml: selisihPotensiHtml() })
    + exHtml({ id: "ptn-nr-prov", ikon: "peta", topik: t("ptn.ey.peta"), judulHtml: esc(t("ptn.nr.j.peta")), aksiHtml: `<div class="ptn-nr-pilih" id="ptnNrPilih"></div>`, isiHtml: `<div id="ptnNrPeta"></div>` })
    + exHtml({ id: "ptn-nr-prio", ikon: "sasaran", topik: t("ptn.nr.ey_prio"), judulHtml: esc(t("ptn.nr.j.prio")), subHtml: esc(t("ptn.nr.s.prio")), isiHtml: prioHtml() + metodeHtml() });

  const sat = "MW", seri = [["terpasang", "terpasang"], ["konstruksi", "konstruksi"], ["izin", "izin"], ["rencana", "rencana"]].map(([k]) => ({ k, nama: t("ptn.nr.k." + k) }));
  await lukis(el.querySelector("#ptnNrGf"), "tumpuk", { seri, baris: bertarget().map((e) => ({ label: pendek(e), tanda: e.target_ruptl_2034.nilai, tandaNama: t("ptn.nr.k.target"), terpasang: e.terpasang.nilai, konstruksi: e.berjalan_konstruksi.nilai, izin: proyek(e).izin.nilai, rencana: proyek(e).rencana.nilai })) }, { judul: t("ptn.nr.j.status"), satuan: sat });
  await lukis(el.querySelector("#ptnNrSisa"), "rentang", { baris: bertarget().map((e) => ({ label: pendek(e), a: e.sisa_belum_ada_proyek.nilai, b: e.sisa_belum_ada_proyek.batas_atas.nilai })) }, { judul: t("ptn.nr.j.sisa"), satuan: sat });

  P = await fetch("/data/potensi/neraca_provinsi.json", { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  if (!P) { el.querySelector("#ptnNrPeta").innerHTML = kosongHtml("ptn.belum_terbit"); return; }
  el.querySelector("#ptnNrPilih").innerHTML = pilihHtml({ id: "ptnNrSd", ikon: "jenis", label: t("ptn.peta.pilih"), nilai: S.sd, opsi: P.energi.map((e) => [e.id, L(e.nama)]) })
    + pilihHtml({ id: "ptnNrU", ikon: "tabel", label: t("ptn.nr.ukuran"), nilai: S.u, opsi: UKUR.map((u) => [u, t("ptn.nr.u." + u)]) });
  import("/inti/pilih.js").then((m) => m.pasangPilih()).catch(() => {});
  await gambarPeta();
  el.onchange = (e) => {
    if (e.target.id !== "ptnNrSd" && e.target.id !== "ptnNrU") return;
    S[e.target.id === "ptnNrSd" ? "sd" : "u"] = e.target.value;
    nanti(gambarPeta);
  };
}
