/* /o/<id>: profil publik organisasi dari /data/organisasi.json (lapis publik) + proyek, program, regulasi, berita, orang. */
import { mulaiHalaman } from "/inti/kepala.js";
import { tombolKoreksi, catatanDikoreksi } from "/inti/koreksi.js";
import { tombolIkuti, pasangIkuti } from "/inti/ikuti.js";
import { muatPembaruan } from "/inti/pembaruan.js";
import { hantuHtml } from "/inti/umum.js";
import { pasangHalaman } from "/inti/halaman_lembaga.js";
import { pasangTombolSurat } from "/inti/surat.js";
import { terkaitHtml, judulIkon } from "/inti/komponen.js";
import { muatSensus } from "/inti/org_sensus.js";
import { terapkanRevisi } from "/inti/revisi_orang.js";
import { ringkasHtml, pasangRingkas } from "/o_ringkas.js";
import { bagKeberlanjutan } from "/o_keberlanjutan.js";
import { bagianOrg } from "/tertaut.js";
import { garisWaktu, pasangWaktu, pasangRapor, tanamAnalisis } from "/inti/terpadu.js";
import { gabungProyek, saringTerkait, bagProyek, bagBerita, bagPengurus, bagLinimasa, bagRelasi, bagRiset, navLoncat } from "/o_bagian.js";
import { t, angka, esc, muat, norm, hlHtml, idJalur, barisProyek, seksi, tabelRegulasi, kartuProgram, petaTitik, galatHtml, pasangLogoCadangan, ringkasTgl } from "/profil.js";

const akar = document.getElementById("profil");


function relasi(o, semua) {
  const urutId = new Map(semua.map((x) => [x.id, x])), namaKe = new Map(semua.map((x) => [norm(x.nama), x]));
  const baris = [], lihat = new Set();
  const tambah = (peran, x, teks) => { const k = peran + (x?.id || teks); if (lihat.has(k)) return; lihat.add(k); baris.push({ peran, x, teks: x ? x.nama : teks }); };
  if (o.induk) tambah("induk", namaKe.get(norm(o.induk)), o.induk);
  for (const k of o.keanggotaan || []) { const x = urutId.get(k.organisasi_id); if (x) tambah("induk", x); }
  const nm = norm(o.nama);
  for (const x of semua) {
    if (x.id === o.id) continue;
    if ((x.keanggotaan || []).some((k) => k.organisasi_id === o.id) || (x.induk && norm(x.induk) === nm)) tambah("anak", x);
  }
  for (const a of o.anggota || []) { const x = urutId.get(a.organisasi_id); if (x) tambah("anggota", x); }
  return baris;
}

function tabelProgram(prog, rows) {
  const ag = new Map();
  for (const r of rows) for (const g of r.program) { const a = ag.get(g) || { n: 0, kap: 0 }; a.n++; a.kap += r.kap ?? 0; ag.set(g, a); }
  const daftar = prog.filter((g) => ag.has(g.id));
  return { n: daftar.length, html: kartuProgram(daftar.map((g) => ({ g, stat: [t("pf.prog.proyek", { n: angka(ag.get(g.id).n) }), ag.get(g.id).kap ? angka(ag.get(g.id).kap) + " MW" : ""].filter(Boolean).join(", ") }))) };
}

async function mulai() {
  akar.innerHTML = hantuHtml(6);
  let id = idJalur();
  if (id.startsWith("dn_")) return (await import("/dunia.js")).profilDunia(akar, id); // pemain dunia tanpa profil direktori
  let org, proyek, prog, reg, berT, orang, mitra, foto, kbl;
  try {
    [org, proyek, prog, reg, berT, orang, mitra, foto, kbl] = await Promise.all(["organisasi", "proyek", "program", "regulasi", "berita", "orang", "mitra-meti"].map(muat).concat(muat("berita_foto").catch(() => ({})), muat("keberlanjutan").catch(() => ({}))));
  } catch { akar.innerHTML = galatHtml("pf.galat"); return; }
  await terapkanRevisi(orang.baris);
  id = org.alias?.[id] || id; // id lama organisasi yang digabung
  const o = org.baris.find((x) => x.id === id);
  if (!o) { akar.innerHTML = galatHtml("pf.o.tak"); return; }
  document.title = `${o.nama} | ${t("pf.situs")}`;

  const idProyek = new Set(o.proyek_ids || []);
  for (const p of proyek.baris) if (Object.values(p.pihak || {}).flat().some((x) => (org.alias?.[x.organisasi_id] || x.organisasi_id) === id)) idProyek.add(p.id);
  const rows = proyek.baris.filter((p) => idProyek.has(p.id)).map(barisProyek).sort((a, b) => (b.kap ?? -1) - (a.kap ?? -1) || a.nama.localeCompare(b.nama));
  const nProv = new Set(rows.map((r) => r.prov).filter(Boolean)).size;
  const kapMw = rows.filter((r) => r.kap !== null && /^MWp?$/i.test(r.sat)).reduce((s, r) => s + r.kap, 0);

  const ids = new Set(rows.flatMap((r) => r.p.regulasi_ids || []));
  const regs = reg.baris.filter((x) => ids.has(x.id) || (x.instansi_penerbit && norm(x.instansi_penerbit) === norm(o.nama)));
  const beritas = berT.baris.filter((x) => (x.organisasi_ids || []).includes(id) || (o.berita_ids || []).includes(x.id));
  const p0 = new Map();
  const orangId = new Map(orang.baris.map((p) => [p.id, p]));
  for (const p of o.pengurus || []) { const q = orangId.get(p.orang_id) || {}; const rv = !!q._revisi; p0.set(p.orang_id || p.nama, { nama: rv ? q.nama : p.nama, gelar: q.gelar, jabatan: (rv && q.jabatan_terkini) || p.jabatan, jenis: q.jenis, foto: (rv && /^\/api\//.test(q.foto || "") && q.foto) || p.foto || q.foto || "", sumber_url: p.sumber_url }); }
  for (const p of orang.baris) if (p.organisasi_id === id && !p0.has(p.id)) p0.set(p.id, { nama: p.nama, gelar: p.gelar, jabatan: p.jabatan_terkini, jenis: p.jenis, foto: p.foto || "", sumber_url: "" });
  const pengurus = [...p0.values()];
  const rel = relasi(o, org.baris), progT = tabelProgram(prog.baris, rows);
  const anggotaMeti = o.meti || new Set((org.baris.find((x) => x.id === "l_41bf1f0b41")?.anggota || []).map((a) => a.organisasi_id)).has(id) || (mitra.anggota || []).some((a) => norm(o.nama).includes(norm(a.nama)));

  const S = await muatSensus();
  const sumberRingkas = esc(t("pf.sumber_data", { tanggal: ringkasTgl(o.diperiksa || org.dibangun_pada) }));
  const tampilProyek = gabungProyek(rows);
  const pro = bagProyek({ rows: tampilProyek, semua: rows.length, nProv, sumber: sumberRingkas });
  const ber = bagBerita({ daftar: beritas, foto: foto || {}, sumber: esc(t("pf.sumber_data", { tanggal: ringkasTgl(berT.dibangun_pada) })) });
  const pen = bagPengurus({ daftar: pengurus, sumber: esc(t("pf.sumber_data", { tanggal: ringkasTgl(orang.dibangun_pada) })) });
  const kb = bagKeberlanjutan({ data: kbl?.org?.[id], sumber: esc(t("pf.sumber_data", { tanggal: ringkasTgl(kbl?.dibangun_pada) })) });
  const rl = bagRelasi({ o, rel, sumber: sumberRingkas, S });

  const [rk, pat] = await Promise.all([muat("riset_kampus").catch(() => null), muat("paten").catch(() => null)]);
  const kamp = rk?.baris?.find((b) => (b.organisasi_id || []).includes(id));
  const ris = bagRiset({ k: kamp, paten: (pat?.baris || []).filter((p) => (p.organisasi_id || []).includes(id)), sumber: esc(t("rp.sumber", { nama: kamp?.nama || o.nama })) });
  const dataBaru = await bagianOrg(id, { proyekAda: new Set(proyek.baris.map((p) => p.id)) }).catch(() => "");
  const terkait = await terkaitHtml("org", id, { kecuali: ["proyek", "berita", "regulasi", "orang", "program"] });
  akar.innerHTML = `<div class="oj">${ringkasHtml({ ...o, meti: anggotaMeti }, S, { tombolIkuti, tombolKoreksi })}</div>`
    + `<div class="pf-bagian oj-bag"><div class="hl-wadah" id="hlHalaman"></div>${pro.html}<div class="tp-wadah" id="tpAnalisis"></div>`
    + seksi({ id: "program", ik: "analisis", topik: t("pf.ey.program"), judulHtml: hlHtml("pf.j.program", angka(progT.n)), isiHtml: progT.html, csv: false, sumber: sumberRingkas })
    + seksi({ id: "regulasi", ik: "regulasi", topik: t("pf.ey.regulasi"), judulHtml: hlHtml("pf.j.regulasi", angka(regs.length)), isiHtml: tabelRegulasi(regs), csv: true, sumber: esc(t("pf.sumber_data", { tanggal: ringkasTgl(reg.dibangun_pada) })) })
    + ris.html + kb.html + dataBaru + ber.html + '<div class="tp-wadah" id="tpWaktu"></div>' + pen.html + bagLinimasa({ orang: orang.baris, id, dibangun: orang.dibangun_pada }) + rl.html + terkait + '<div class="tp-wadah" id="tpRapor"></div>'
    + `</div>`;
  pasangRingkas(akar, o);
  judulIkon(akar.querySelector(".oj-aksi"));
  pasangTombolSurat(akar.querySelector(".oj-aksi"), "org:" + id, "oj-tb"); // hubungi pengelola lembaga
  catatanDikoreksi("organisasi", id, akar.querySelector(".oj-kepala-kiri"));
  pasangHalaman(akar.querySelector("#hlHalaman"), { jenis: "organisasi", ref: id }); // halaman susunan lembaga sendiri
  pro.pasang(akar); ber.pasang(akar); pen.pasang(akar); kb.pasang(akar); rl.pasang(akar);
  // lencana verifikasi yang sudah ditinjau admin (F65-213)
  akar.querySelector(".pf-bagian")?.insertAdjacentHTML("beforeend", '<div id="pfLencana" class="pf-kiriman"></div>');
  import("/kiriman.js").then((m) => m.pasangLencana(document.getElementById("pfLencana"), { id, nama: o.nama })).catch(() => {});
  import("/dunia.js").then((m) => m.profilDunia(akar.querySelector(".pf-bagian"), id, true)).catch(() => {});
  pasangIkuti(akar); muatPembaruan("organisasi", id, akar.querySelector(".pf-bagian"));
  pasangLogoCadangan(akar);
  /* sambungan antarprofil (B44, B47, B54). Analisis pengembang hanya menerima teknologi: dipakai teknologi utama milik organisasi ini. */
  const el = (x) => document.getElementById("tp" + x);
  const milik = new Map();
  for (const x of rows) if ((x.p.pihak?.pemilik || []).some((y) => y.organisasi_id === id)) milik.set(x.tek, (milik.get(x.tek) || 0) + (x.kap ?? 0));
  const tek = [...milik].sort((a, b) => b[1] - a[1])[0]?.[0];
  if (tek) tanamAnalisis(el("Analisis"), [["konsentrasi-pengembang", { tek }]]);
  Promise.all([muat("kalender").catch(() => null), muat("proyek_peristiwa").catch(() => null)]).then(([kal, per]) => {
    const nama = new Set([o.nama, o.singkatan].filter(Boolean).map(norm));
    pasangWaktu(el("Waktu"), () => garisWaktu({ berita: beritas, regulasi: regs, agenda: (kal?.baris || []).filter((x) => x.mitra && nama.has(norm(x.mitra))),
      tahap: (per?.baris || []).filter((x) => idProyek.has(x.proyek_id)).map((x) => ({ tgl: x.tanggal, judul: x.judul, url: x.sumber_url })) }));
  });
  pasangRapor(el("Rapor"), [
    ["kategori", o.kategori?.label], ["situs", o.situs], ["logo", o.logo], ["provinsi", o.lokasi?.provinsi], ["kota", o.lokasi?.kota], ["ringkasan", o.profil?.ringkasan], ["pengurus", pengurus.length],
  ].map(([k, v]) => ({ k, ada: !!v })), (k) => tombolKoreksi({ entitas: "organisasi", id, nama: o.nama, kolom: k }));
  petaTitik(document.getElementById("pfPeta"), tampilProyek, {});
  saringTerkait(akar, new Set(rel.map((r) => r.x?.id).filter(Boolean)));
  navLoncat(akar);
}
mulaiHalaman().then(mulai);
