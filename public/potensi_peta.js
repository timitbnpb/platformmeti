/* /potensi, tab Peta potensi: satu koroplet provinsi dengan pemilih sumber daya, analisis provinsi yang dipilih (potensi_prov.js),
   dan matriks 38 provinsi kali sumber daya. Provinsi tanpa angka tampil "belum ada data", tidak pernah nol; angka provinsi induk Papua
   tidak dibagi ke pemekaran. Pilihan ada di ?lap= dan ?prov=. Lima kelas warna = kuintil nilai yang ada. */
import { t, ada, angka } from "/i18n.js";
import { esc, ikon, nanti, kosongHtml } from "/inti/umum.js";
import { exHtml, pilihHtml } from "/inti/komponen.js";
import { navLokal, pasangLokal } from "/inti/paginasi.js";
import { PROV, praPemekaran } from "/inti/prov_singkat.js";
import { petaKoroplet, pasangPeta } from "/peta_koroplet.js";
import { L, nf, rujukHtml } from "/kajian_program_alat.js";
import { namaSd, analisisHtml, petaKab, pilSdHtml } from "/potensi_prov.js";

let LAP, PV, TANPA = [], S = { lap: "", prov: "" };
const KODE = Object.keys(PROV), nama = (k) => PROV[k]?.[0] || k;
const lap = () => LAP.lapisan.find((l) => l.id === S.lap) || LAP.lapisan[0];
const setQ = (k, v) => { const q = new URLSearchParams(location.search); q.set(k, v); history.replaceState(null, "", location.pathname + "?" + q + location.hash); };
const nilaiTeks = (l, k) => (l.nilai[k] == null ? t("ptn.tanpa") : `${nf(l.nilai[k])} ${L(l.satuan)}${praPemekaran(k, l.tahun) ? ` (${t("ptn.pra")})` : ""}`);

/** Batas lima kelas dari nilai yang ada; mengembalikan fungsi kelas(v) dan rentang tiap kelas untuk legenda. */
export function kuintil(nilai) {
  const a = nilai.filter((v) => v != null).sort((x, y) => x - y), m = Math.min(5, new Set(a).size);
  /* banyak nilai sama (mis. 0) membuat batas kembar: digabung, supaya legenda tidak memuat kelas ganda */
  const batas = [...new Set(Array.from({ length: m }, (_, i) => a[Math.min(a.length - 1, Math.floor(((i + 1) * a.length) / m) - 1)]))], n = batas.length;
  const kelas = (v) => (v == null || !n ? null : Math.round((batas.findIndex((b) => v <= b) * 4) / Math.max(1, n - 1)));
  return { kelas, rentang: batas.map((b, i) => [i ? batas[i - 1] : a[0], b, Math.round((i * 4) / Math.max(1, n - 1))]) };
}

async function gambarPeta() {
  const l = lap(), q = kuintil(KODE.map((k) => l.nilai[k])), ada = KODE.filter((k) => l.nilai[k] != null).length;
  const data = new Map(KODE.map((k) => [k, { kelas: q.kelas(l.nilai[k]), tip: `${nama(k)}: ${nilaiTeks(l, k)}` }]));
  const legenda = [...q.rentang.map(([, b, k]) => ({ kelas: "inf-k" + k, teks: t("ptn.peta.sampai", { b: nf(b) }) })), { kelas: "inf-kx", teks: t("ptn.tanpa") }];
  const svg = await petaKoroplet({ data, nama, label: t("ptn.peta.label", { nama: namaSd(l.id, l) }), legenda });
  document.getElementById("ptnPeta").innerHTML = `<p class="ptn-ringkas"><b>${esc(t("ptn.peta.ket", { nama: namaSd(l.id, l), satuan: L(l.satuan), tahun: l.tahun ?? t("ptn.belum") }))}</b> ${rujukHtml(l.sumber, LAP.sumber)}</p>${svg ? petaHtml(svg) : kosongHtml("ptn.peta.galat")}
    <p class="jm-bantu">${L(l.catatan) ? `${esc(L(l.catatan))} ` : ""}${esc(L(l.arti) || t("ptn.peta.arti." + (l.kelompok === "energi" ? "energi" : "lain")))} ${esc(t("ptn.peta.ada", { n: angka(ada), m: angka(KODE.length) }))} ${esc(t("ptn.peta.papua"))}</p>`;
  sorot();
}
const petaHtml = (svg) => svg; /* keluaran petaKoroplet sudah di-escape di sumbernya */
const navHtml = (o) => navLokal(o);
const sorot = () => { for (const p of document.querySelectorAll("#ptnPeta .inf-pv")) p.classList.toggle("on", p.dataset.kode === S.prov); };

async function gambarProv() {
  const el = document.getElementById("ptnProv"), p = PV?.provinsi.find((x) => x.kode === S.prov);
  const pilih = pilihHtml({ id: "ptnProvPilih", ikon: "wilayah", label: t("ptn.pv.pilih"), nilai: S.prov, opsi: [["", t("ptn.pv.pilih")], ...KODE.map((k) => [k, nama(k), "prov:" + k])] });
  const adaL = LAP ? LAP.lapisan.filter((l) => l.nilai[S.prov] != null) : [], kosongL = LAP ? LAP.lapisan.filter((l) => l.nilai[S.prov] == null) : [];
  const angkaLapHtml = () => (adaL.length ? `<dl class="pnr-angka">${adaL.map((l) => `<div><dd><b>${esc(nf(l.nilai[S.prov]))}</b> <span>${esc(L(l.satuan))}</span></dd><dt>${esc(namaSd(l.id, l))}</dt><small>${esc(l.tahun ?? "")}${praPemekaran(S.prov, l.tahun) ? `, ${esc(t("ptn.pra"))}` : ""}</small></div>`).join("")}</dl>` : "") + (kosongL.length ? `<p class="jm-bantu">${esc(t("ptn.pv.tanpa", { n: angka(kosongL.length), daftar: kosongL.map((l) => namaSd(l.id, l)).join(", ") }))}</p>` : "");
  const taut = S.prov ? `<p class="pnr-taut"><a class="jm-tbl jm-tbl-kecil" href="/wilayah?prov=${esc(S.prov)}">${ikon("wilayah", 16)}<span>${esc(t("ptn.pv.profil"))}</span></a><a class="jm-tbl jm-tbl-kecil" href="/cek-lokasi?prov=${esc(S.prov)}">${ikon("sasaran", 16)}<span>${esc(t("ptn.pv.cek"))}</span></a><a class="jm-tbl jm-tbl-kecil" href="/peta?l=potensi&sd=${esc(encodeURIComponent(S.lap || ""))}">${ikon("globe", 16)}<span>${esc(t("ptn.pv.peta"))}</span></a></p>` : "";
  el.innerHTML = exHtml({ id: "ptn-prov", ikon: "wilayah", topik: t("ptn.ey.prov"), judulHtml: esc(S.prov ? t("ptn.pv.j", { nama: nama(S.prov) }) : t("ptn.pv.j0", { n: angka(PV?.provinsi.length ?? KODE.length) })), aksiHtml: pilih,
    isiHtml: !S.prov ? `<p class="jm-bantu">${esc(t("ptn.pv.petunjuk"))}</p>` : `${angkaLapHtml()}${p ? analisisHtml(p, PV.sumber, await petaKab()) : kosongHtml("ptn.pv.kosong")}${taut}` });
  import("/inti/pilih.js").then((m) => m.pasangPilih()).catch(() => {});
}
function pilihProv(kode, gulir) {
  S.prov = PROV[kode] ? kode : "";
  setQ("prov", S.prov); sorot(); // chrome urgent
  nanti(async () => { await gambarProv(); if (gulir) document.getElementById("ptn-prov").scrollIntoView({ block: "start" }); });
}

function matriksHtml() {
  const kol = LAP ? LAP.lapisan.filter((l) => l.kelompok === lap().kelompok) : [];
  const PER = 10, kepala = [t("ptn.mx.prov"), ...(kol.map((l) => `${namaSd(l.id, l)} (${L(l.satuan)})`) ?? []), ...(PV ? [t("ptn.mx.unggulan")] : [])];
  const barisHtml = () => KODE.map((k, i) => { const p = PV?.provinsi.find((x) => x.kode === k);
    return `<tr${i >= PER ? " hidden" : ""}><th scope="row"><button type="button" class="ptn-pilih" data-prov="${esc(k)}">${esc(nama(k))}</button></th>${kol.map((l, j) => `<td data-label="${esc(kepala[j + 1])}"${l.nilai[k] == null ? "" : ' class="jm-num"'}>${l.nilai[k] == null ? `<small>${esc(t("ptn.tanpa"))}</small>` : `${esc(nf(l.nilai[k]))}${praPemekaran(k, l.tahun) ? ` <small>${esc(t("ptn.pra"))}</small>` : ""}`}</td>`).join("")}${PV ? `<td data-label="${esc(kepala.at(-1))}"><span class="pnr-tanda">${p ? p.unggulan.map((u) => pilSdHtml(u)).join("") : `<small>${esc(t("ptn.tanpa"))}</small>`}</span></td>` : ""}</tr>`; }).join("");
  return `<div class="jm-gulir" tabindex="0" role="region" aria-label="${esc(t("ptn.mx.label"))}"><table class="jm-tabel ptn-papan ptn-matriks" data-urut="tidak"><thead><tr>${kepala.map((x) => `<th scope="col">${esc(x)}</th>`).join("")}</tr></thead><tbody>${barisHtml()}</tbody></table></div>${navHtml({ total: KODE.length, per: PER, satuan: "ptn.u.provinsi" })}`;
}

/* Lapisan yang sumbernya tidak merinci provinsi: angka nasional, arti, catatan, dan daftar cekungan bila berkasnya memuatnya. */
function tanpaPetaHtml(l, sumber) {
  const ck = Array.isArray(l.cekungan) ? l.cekungan : [], kunci = [...new Set(ck.flatMap((c) => Object.keys(c)))].filter((k) => k !== "nama" && k !== "sumber");
  const kepala = [t("ptn.ck.nama"), ...kunci.map((k) => (ada("ptn.ck." + k) ? t("ptn.ck." + k) : k.replace(/_/g, " ")))];
  const tabelHtml = () => `<div class="jm-gulir" tabindex="0" role="region" aria-label="${esc(t("ptn.ck.label"))}"><table class="jm-tabel"><thead><tr>${kepala.map((x) => `<th scope="col">${esc(x)}</th>`).join("")}</tr></thead><tbody>${ck.map((c) => `<tr><td data-label="${esc(kepala[0])}">${esc(c.nama)} ${rujukHtml(c.sumber, sumber)}</td>${kunci.map((k, i) => `<td class="jm-num" data-label="${esc(kepala[i + 1])}">${esc(nf(c[k]))}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  return exHtml({ id: "ptn-tanpa-" + l.id, ikon: "karbon", topik: t("ptn.klp." + l.kelompok), judulHtml: esc(l.nasional != null ? t("ptn.ck.j", { nama: namaSd(l.id, l), v: nf(l.nasional), satuan: L(l.satuan), tahun: l.tahun ?? "" }) : namaSd(l.id, l)), subHtml: esc(L(l.arti)),
    isiHtml: `${L(l.catatan) ? `<p class="ptn-ringkas">${esc(L(l.catatan))} ${rujukHtml(l.sumber, sumber)}</p>` : ""}${ck.length ? tabelHtml() : `<p class="jm-bantu">${esc(t("ptn.ck.belum"))}</p>`}` });
}

export function peta(el, { lapisan, provinsi }) {
  const berisi = (l) => Object.values(l.nilai || {}).some((v) => v != null);
  /* lapisan tanpa satu pun angka provinsi (mis. simpan karbon per cekungan) bukan pilihan koroplet; tampil sebagai kartu tersendiri */
  TANPA = (lapisan?.lapisan ?? []).filter((l) => !berisi(l)).map((l) => ({ ...l, cekungan: l.cekungan ?? lapisan.cekungan }));
  LAP = lapisan?.lapisan?.some(berisi) ? { ...lapisan, lapisan: lapisan.lapisan.filter(berisi) } : null; PV = provinsi;
  const q = new URLSearchParams(location.search);
  S = { lap: LAP?.lapisan.some((l) => l.id === q.get("lap")) ? q.get("lap") : LAP?.lapisan[0].id ?? "", prov: PROV[q.get("prov")] ? q.get("prov") : "" };
  const pilih = LAP ? pilihHtml({ id: "ptnLap", ikon: "jenis", label: t("ptn.peta.pilih"), nilai: S.lap, opsi: LAP.lapisan.map((l) => [l.id, namaSd(l.id, l), "", "", t("ptn.klp." + l.kelompok)]) }) : "";
  el.innerHTML = exHtml({ id: "ptn-peta", ikon: "peta", topik: t("ptn.ey.peta"), judulHtml: esc(t("ptn.peta.j", { n: angka(LAP?.lapisan.length ?? 0) })), subHtml: esc(t("ptn.peta.s")), aksiHtml: pilih, isiHtml: LAP ? `<div id="ptnPeta"></div>` : kosongHtml("ptn.belum_terbit") })
    + `<div id="ptnProv"></div>`
    + exHtml({ id: "ptn-matriks", ikon: "tabel", topik: t("ptn.ey.matriks"), judulHtml: esc(t("ptn.mx.j", { n: angka(KODE.length), m: angka(LAP?.lapisan.length ?? 0) })), subHtml: esc(t("ptn.mx.s")), isiHtml: `<div id="ptnMx">${matriksHtml()}</div>` })
    + TANPA.map((l) => tanpaPetaHtml(l, lapisan.sumber)).join("")
    + (PV?.celah?.length ? exHtml({ id: "ptn-celah-p", ikon: "info", topik: t("ptn.ey.celah"), judulHtml: esc(t("ptn.j.celah", { n: angka(PV.celah.length) })), isiHtml: `<details class="an-cara"><summary>${ikon("info", 16)}${esc(t("ptn.celah_buka"))}</summary><ul class="ptn-butir">${PV.celah.map((c) => `<li>${esc(L(c))}</li>`).join("")}</ul></details>` }) : "");
  import("/inti/pilih.js").then((m) => m.pasangPilih()).catch(() => {});
  if (LAP) { gambarPeta(); pasangPeta(el.querySelector("#ptnPeta"), (k) => pilihProv(k, true)); }
  gambarProv();
  const mx = el.querySelector("#ptn-matriks"); pasangLokal(mx, () => mx.querySelectorAll("tbody tr"));
  el.onclick = (e) => { const b = e.target.closest("[data-prov]"); if (b) pilihProv(b.dataset.prov, true); };
  el.onchange = (e) => {
    if (e.target.id === "ptnLap") { S.lap = e.target.value; setQ("lap", S.lap); nanti(() => { gambarPeta(); document.getElementById("ptnMx").innerHTML = matriksHtml(); }); }
    else if (e.target.id === "ptnProvPilih") pilihProv(e.target.value, false);
  };
}
