/* Mesin /hitung: tujuh tahap, isian, ringkasan samping, hasil, langkah berikutnya. Modul alat dimuat saat alatnya dibuka.
   Kontrak alat: docs/perencanaan/ALAT-HITUNG.md. Tambahan opsional yang dibaca mesin:
     alat.teknologi "surya"|"hidro"|"bayu"|"panas-bumi"|"bioenergi" (izin, pemasok, pendana di tahap langkah)
     alat.batas [id isian]  (batas layak lewat bagi dua)
   Kunci teks per alat (public/data/hitung/<id>.json): isian.<id>, bantu.<id>, pilihan.<isian>.<nilai>, hasil.<id>, rancang.<id>,
   biaya.<id>, grafik.<id>, seri.<id>, asumsi.<kunci> (nama di uji kepekaan), dokumen (dipisah "|"), serta kunci yang disebut hasil (tolak.*, ingat.*, ket.*) dan lanjut.*.
   Kunci yang sama di _umum.json dipakai bila alat tidak menulisnya. Teks tampil tidak ditulis di JS. */
import { bahasaData, angka, tanggal, t } from "/i18n.js";
import { bacaProyek, isiDariProyek, catatanProyekHtml } from "/inti/proyek_saya.js";
import { esc, ikon, nanti, debounce, hantuHtml } from "/inti/umum.js";
import { sumberHtml, exHtml } from "/inti/komponen.js";
import { hipPil } from "/inti/bukti.js";
import { unduhBlob, unduhPng, kabar } from "/inti/aksi_ex.js";
import { batang, garis, kolom } from "/grafik.js";
import { arus, tumpuk, donat, airTerjun } from "/hitung/grafik.js";
import { TAHAP, ANGKA, buatD, nilaiAwal, jalankan, kepekaan, batasLayak, keAlamat, dariAlamat, gabungProyek, pakaiBpp } from "/hitung/nalar.js";

export const ambilJson = async (u) => { const r = await fetch(u, { credentials: "same-origin" }); if (!r.ok) throw new Error(u); return r.json(); };
const cadang = (p, kosong) => p.catch(() => kosong);

export async function bukaAlat(wadah, id, query, { umum, ada, hidup }) {
  wadah.innerHTML = hantuHtml(6);
  const [{ alat }, teksAlat, berkas] = await Promise.all([
    import(`/hitung/alat/${id}.js`), ambilJson(`/data/hitung/${id}.json`), ambilJson("/data/hitung_asumsi.json"),
  ]);
  const data = {};
  await Promise.all([...new Set([...(alat.data || []), "potensi_atlas"])].map(async (n) => { data[n] = await ambilJson(`/data/${n}.json`); }));
  if (!hidup()) return;

  const tt = (k, p) => {
    const b = bahasaData(), s = teksAlat[b]?.[k] ?? umum[b]?.[k] ?? teksAlat.id?.[k] ?? umum.id?.[k] ?? k;
    return p ? s.replace(/\{(\w+)\}/g, (m, n) => (p[n] === undefined ? m : typeof p[n] === "number" ? angka(p[n], { desimal: Number.isInteger(p[n]) ? 0 : 2 }) : p[n]?.[b] ?? p[n])) : s;
  };
  const ada_ = (k) => tt(k) !== k;
  const des = (v) => (Math.abs(v) >= 100 || Number.isInteger(v) ? 0 : Math.abs(v) >= 10 ? 1 : 2);
  const rupiah = (v) => {
    const a = Math.abs(v), [bagi, k] = a >= 1e12 ? [1e12, "rp.t"] : a >= 1e9 ? [1e9, "rp.m"] : a >= 1e6 ? [1e6, "rp.jt"] : [1, ""];
    return `${v < 0 ? "-" : ""}Rp ${angka(a / bagi, { desimal: bagi === 1 ? 0 : des(a / bagi) })}${k ? " " + tt(k) : ""}`;
  };
  const sat = (s) => (ada_("satuan." + s) ? tt("satuan." + s) : s ?? "");
  const nilaiTeks = (v, s, d0) => {
    if (v == null || (typeof v === "number" && !Number.isFinite(v))) return "-";
    if (typeof v !== "number") return tt(String(v));
    if (s === "Rp") return rupiah(v);
    if (s === "%") return angka(v, { desimal: des(v) }) + "%";
    return `${angka(v, { desimal: d0 ?? (s === "tahun" ? 1 : des(v)) })} ${sat(s)}`.trim();
  };

  /* ---------- keadaan ---------- */
  const D = buatD(data, berkas);
  const kunciSimpan = "jm-hitung-" + id;
  let simpanan = {};
  try { simpanan = JSON.parse(localStorage.getItem(kunciSimpan)) || {}; } catch {}
  const dariUrl = dariAlamat(alat, query);
  if (dariUrl.prov && !data.potensi_atlas.baris.some((p) => p.kode === dariUrl.prov)) delete dariUrl.prov;
  /* urutan menang: alamat, simpanan alat, lalu proyek aktif */
  const proyek = bacaProyek(), isiProyek = isiDariProyek(proyek, alat.isian.map((i) => ({ k: i.id, sat: i.satuan ?? i.jenis, angka: ANGKA.has(i.jenis) })));
  const awal = Object.keys(dariUrl).length ? { ubahan: dariUrl, dariProyek: false } : gabungProyek(alat.isian, isiProyek, simpanan.m);
  const dariProyek = awal.dariProyek;
  let ubahan = awal.ubahan;
  let rinci = !!simpanan.rinci, tahap = TAHAP[0], m, info, h, peka = null, batas = [];
  const hitungUlang = () => {
    ({ m, info } = nilaiAwal(alat, D, ubahan));
    h = jalankan(alat, m, D);
    peka = null;
  };

  /* ---------- isian ---------- */
  const daftarProv = data.potensi_atlas.baris;
  const catat = (a) => (bahasaData() === "en" ? a?.catatan_en : a?.catatan);
  const sumberInfo = (i) => {
    const a = info[i.id], s = a.sumber ? D.sumber(a.sumber) : null, d = a.sumber ? data[a.sumber] : null;
    const est = a.bukti === "hipotesis" ? " " + hipPil() : "";
    let isiHtml;
    if (s) isiHtml = `${esc(s.judul)}. ${esc(s.penerbit ?? "")}${s.tahun ? ", " + esc(s.tahun) : ""}. ${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(tt("sumber.buka"))}</a>` : ""}`;
    else if (d) isiHtml = esc(d.meta?.atribusi ?? d.sumber?.[0]?.judul ?? tt("sumber.data." + a.sumber)) + (a.url ? ` <a href="${esc(a.url)}" target="_blank" rel="noopener noreferrer">${esc(tt("sumber.buka"))}</a>` : "");
    else isiHtml = esc(tt(a.bukti === "hipotesis" ? "sumber.hipotesis" : "sumber.contoh"));
    const tg = a.tanggal ?? d?.dibangun_pada ?? d?.meta?.diperbarui;
    return sumberHtml(isiHtml + `${tg ? " " + esc(tanggal(String(tg).slice(0, 10))) : ""}${catat(a) ? " " + esc(catat(a)) : ""}`) + est;
  };
  const opsi = (i) => (i.jenis === "provinsi" ? daftarProv.map((p) => [p.kode, p.provinsi]) : i.pilihan.map((v) => [v, tt(`pilihan.${i.id}.${v}`)]));
  const bulananHtml = (i, v, fid) => Array.from({ length: 12 }, (_, b) => `<label>${esc(tt("bulan." + (b + 1)))}<input type="number" class="jm-isian" step="any" data-id="${esc(i.id)}" data-bulan="${esc(b)}" value="${esc(v?.[b] ?? "")}"></label>`).join("");
  const kontrolHtml = (i) => {
    const fid = `h-${i.id}`, v = m[i.id];
    if (i.jenis === "pilihan" || i.jenis === "provinsi") return `<select class="jm-pilih" data-asli id="${esc(fid)}" data-id="${esc(i.id)}">${opsi(i).map(([k, l]) => `<option value="${esc(k)}"${k === v ? " selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
    if (i.jenis === "saklar") return `<input type="checkbox" class="hit-cek" id="${esc(fid)}" data-id="${esc(i.id)}"${v ? " checked" : ""}>`;
    if (i.jenis === "bulanan") return `<span class="hit-bulan" id="${esc(fid)}">${bulananHtml(i, v, fid)}</span>`;
    return `<input type="number" inputmode="decimal" class="jm-isian" id="${esc(fid)}" data-id="${esc(i.id)}" step="any" min="${esc(i.min)}" max="${esc(i.maks)}" value="${esc(v)}" aria-describedby="${esc(fid)}-bantu ${esc(fid)}-err">`;
  };
  const isianHtml = (i) => `<div class="hit-isian${i.ringkas ? "" : " hit-rinci"}" data-isian="${esc(i.id)}">
<p class="hit-label"><label for="h-${esc(i.id)}">${esc(tt("isian." + i.id))}${i.satuan ? ` <small>${esc(sat(i.satuan))}</small>` : i.jenis === "persen" ? " <small>%</small>" : i.jenis === "rupiah" ? " <small>Rp</small>" : ""}</label><span data-sumber></span></p>
${kontrolHtml(i)}<p class="jm-bantu" id="h-${esc(i.id)}-bantu"><span data-baca></span> ${esc(tt("bantu." + i.id))}</p><p class="hit-err" id="h-${esc(i.id)}-err" role="alert" hidden></p></div>`;

  /* CSV pemakaian, dibaca di peramban saja; hanya alat yang punya alat.profil */
  let profilPesan = "";
  const profilHtml = () => `<fieldset class="hit-profil"><legend>${esc(t("csvb.judul"))}</legend><p class="jm-bantu" id="pbBantu">${esc(t("csvb.bantu"))}</p>
<label for="pbBerkas">${esc(t("csvb.berkas"))}</label><input type="file" id="pbBerkas" accept=".csv,.txt,text/csv,text/plain">
<label for="pbTeks">${esc(t("csvb.tempel"))}</label><textarea class="jm-isian" id="pbTeks" rows="4" aria-describedby="pbBantu"></textarea>
<button type="button" class="jm-tbl" data-profil>${esc(t("csvb.pakai"))}</button><p class="jm-bantu" role="status">${esc(profilPesan)}</p></fieldset>`;
  async function pakaiProfil() {
    const berkas_ = wadah.querySelector("#pbBerkas").files[0], lib = await import("/inti/profil_beban.js");
    const r = berkas_ && berkas_.size > lib.BATAS_BYTE ? { galat: "besar" } : lib.uraiProfil(berkas_ ? await berkas_.text() : wadah.querySelector("#pbTeks").value);
    if (!hidup()) return;
    if (r.galat) profilPesan = t("csvb.galat." + r.galat);
    else {
      const { isi } = alat.profil(r, m, D, lib);
      Object.assign(ubahan, isi);
      profilPesan = t("csvb.hasil." + r.jenis, { kwh: angka(r.tahunan, { desimal: 0 }) });
      hitungUlang();
    }
    rangka();
  }
  const formHtml = (x) => alat.isian.filter((i) => i.tahap === x).map(isianHtml).join("") + (x === "kebutuhan" && alat.profil ? profilHtml() : "");

  /* ---------- keluaran ---------- */
  const tabel = (kepala, baris, label) => `<div class="jm-gulir"><table class="jm-tabel" aria-label="${esc(label)}"><thead><tr>${kepala.map((k) => `<th>${esc(k)}</th>`).join("")}</tr></thead><tbody>${baris.map((r) => `<tr>${r.map((c, i) => `<td data-label="${esc(kepala[i])}"${i ? ' class="jm-num"' : ""}>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  const kotakHtml = (judulKunci, isiHtml, idx) => (isiHtml ? exHtml({ id: idx, judulHtml: esc(tt(judulKunci)), isiHtml, tingkat: "h3" }) : "");
  const tolakHtml = () => (h.tolak.length ? `<div class="jm-galat" role="alert">${ikon("peringatan", 24)}<ul>${h.tolak.map((t) => `<li>${esc(tt("isian." + t.isian))}: ${esc(tt(t.kunci, t.param))}</li>`).join("")}</ul></div>` : "");
  const utamaHtml = (besar) => `<dl class="hit-utama">${(h.utama || []).slice(0, besar).map((u) => `<div><dt>${esc(tt("hasil." + u.id))}</dt><dd>${esc(nilaiTeks(u.nilai, u.satuan, u.desimal))}</dd></div>`).join("")}</dl>`;
  const ingatHtml = () => {
    const teks = [...pakaiBpp(alat, m, info, ubahan).map((b) => tt("ingat.bpp", { isian: tt("isian." + b.isian), tahun: String(b.tahun), nilai: angka(b.nilai, { desimal: 1 }) })), ...(h.peringatan ?? []).map((p) => tt(p.kunci, p.nilai))];
    return teks.length ? `<ul class="hit-ingat">${teks.map((x) => `<li>${ikon("peringatan", 16)}<span>${esc(x)}</span></li>`).join("")}</ul>` : "";
  };

  const grafikHtml = (g) => {
    // kolom dan garis menulis angkanya sendiri: rupiah diringkas ke juta/miliar/triliun supaya terbaca
    const puncak = g.satuan === "Rp" && (g.bentuk === "garis" || g.bentuk === "kolom") ? Math.max(0, ...g.seri.flatMap((s) => s.y.map(Math.abs))) : 0;
    const [bagi, skala] = puncak >= 1e12 ? [1e12, "rp.t"] : puncak >= 1e9 ? [1e9, "rp.m"] : puncak >= 1e6 ? [1e6, "rp.jt"] : [1, ""];
    const label = tt("grafik." + g.id), f = (v) => nilaiTeks(v, g.satuan), d = g.satuan === "Rp" && bagi === 1 ? 0 : 1;
    // seri garis yang seluruhnya nol tidak digambar (labelnya menumpuk di sumbu)
    const isiSeri = g.seri.filter((s) => g.bentuk !== "garis" || s.y.some((v) => v));
    const seri = (isiSeri.length ? isiSeri : g.seri).map((s) => ({ ...s, y: s.y.map((v) => v / bagi), nama: tt("seri." + s.id) })), x = g.x.map((v) => tt(String(v)));
    const items = x.map((l, i) => ({ label: l, v: seri[0].y[i] }));
    const isi = g.bentuk === "garis" ? garis(x, seri.map((s) => ({ nama: s.nama, v: s.y })), { d, label })
      : g.bentuk === "kolom" ? kolom(items, { d, label })
      : g.bentuk === "batang" ? batang(items.map((i) => ({ ...i, teks: f(i.v) })), { label })
      : g.bentuk === "donat" ? donat(items, f, label)
      : g.bentuk === "air-terjun" ? airTerjun(items, f, label)
      : tumpuk(x, seri, f, label);
    return `<figure class="hit-grafik"><figcaption>${esc(label)}${g.satuan ? ` <small>(${esc(sat(g.satuan) + (skala ? " " + tt(skala) : ""))})</small>` : ""}</figcaption>` + isi + "</figure>";
  };

  const rancanganHtml = () => {
    const baris = (h.rancangan || []).map((r) => [tt("rancang." + r.id), r.jumlah == null ? "-" : `${angka(r.jumlah, { desimal: r.desimal ?? des(r.jumlah) })} ${sat(r.satuan)}`, r.nilai == null ? "-" : typeof r.nilai === "number" ? angka(r.nilai, { desimal: des(r.nilai) }) : tt(r.nilai), r.ket ? tt(r.ket) : ""]);
    const p = h.produksi;
    return kotakHtml("kotak.alat", baris.length ? tabel([tt("kol.nama"), tt("kol.jumlah"), tt("kol.spek"), tt("kol.ket")], baris, tt("kotak.alat")) : "", "hit-alat") +
      (p?.tahunan_kwh ? `<p class="hit-produksi">${esc(tt("produksi", { n: nilaiTeks(p.tahunan_kwh, "kWh") }))}</p>` : "") +
      (p?.bulanan_kwh?.length === 12 ? grafikHtml({ id: "bulanan", bentuk: "kolom", x: p.bulanan_kwh.map((_, i) => "bulan." + (i + 1)), seri: [{ id: "bulanan", y: p.bulanan_kwh }], satuan: "kWh" }) : "") +
      `<div id="hit-gambar"></div>`;
  };
  const biayaHtml = () => ["capex", "opex"].map((j) => (h[j] ? kotakHtml("kotak." + j, tabel([tt("kol.komponen"), tt("kol." + j)],
    [...h[j].baris.map((b) => [tt("biaya." + b.id), rupiah(b.nilai)]), [tt("kol.total"), rupiah(h[j].total)]], tt("kotak." + j)), "hit-" + j) : "")).join("");

  const ukuranHtml = () => {
    const u = h.ukuran;
    if (!u) return "";
    const baris = [["roi", u.roi == null ? null : u.roi * 100, "%"], ["irr", u.irr == null ? null : u.irr * 100, "%"], ["npv", u.npv, "Rp"], ["balik", u.balik, "tahun"], ["lcoe", u.lcoe, "Rp/kWh"], ["dscr", u.dscr, "x"]]
      .filter(([, v]) => v != null).map(([k, v, s]) => `<div><dt>${esc(tt("ukuran." + k))}</dt><dd>${esc(nilaiTeks(v, s))}</dd><dd class="jm-bantu">${esc(tt("cara." + k))}</dd></div>`);
    if (h.emisi) baris.push(`<div><dt>${esc(tt("ukuran.emisi"))}</dt><dd>${esc(nilaiTeks(h.emisi.ton_per_tahun, "tCO2"))}</dd><dd class="jm-bantu">${esc(tt("cara.emisi"))}</dd></div>`);
    return `<dl class="hit-ukuran">${baris.join("")}</dl>`;
  };
  const arusHtml = () => {
    const a = h.arus;
    if (!a?.kumulatif?.length) return "";
    return kotakHtml("kotak.kumulatif", arus(a.kumulatif.map((v, t) => ({ label: String(t), v, tip: `${tt("kol.tahun")} ${t}: ${rupiah(v)}` })), tt("kotak.kumulatif")), "hit-kumulatif") +
      kotakHtml("kotak.arus", tabel([tt("kol.tahun"), tt("kol.proyek"), tt("kol.ekuitas"), tt("kol.kumulatif")], a.kumulatif.map((v, t) => [String(t), rupiah(a.proyek[t]), rupiah(a.ekuitas[t]), rupiah(v)]), tt("kotak.arus")), "hit-arus");
  };
  const namaPeubah = (p) => (p.jenis === "isian" ? tt("isian." + p.id) : ada_("asumsi." + p.id) ? tt("asumsi." + p.id) : catat(berkas.asumsi[p.id]) || p.id);
  const pekaHtml = () => {
    if (!peka) return hantuHtml(3);
    const s = h.ukuran?.npv != null ? "Rp" : h.utama?.[0]?.satuan;
    const tornado = peka.baris.length ? batang(peka.baris.slice(0, 6).map((b) => ({ label: namaPeubah(b), v: Math.abs(b.hasilTinggi - b.hasilRendah), teks: nilaiTeks(Math.abs(b.hasilTinggi - b.hasilRendah), s) })), { label: tt("kotak.peka") }) + `<p class="jm-bantu">${esc(tt("peka.cara"))}</p>` : "";
    const sk = peka.skenario;
    const skTabel = sk ? tabel([tt("kol.ukuran"), tt("sk.buruk"), tt("sk.tengah"), tt("sk.baik")],
      [["npv", "Rp", 1], ["irr", "%", 100], ["balik", "tahun", 1], ["roi", "%", 100]].map(([k, st, kali]) => [tt("ukuran." + k), ...[sk.buruk, sk.tengah, sk.baik].map((x) => (x.ukuran?.[k] == null ? "-" : nilaiTeks(x.ukuran[k] * kali, st)))]), tt("kotak.skenario")) : "";
    const bt = batas.filter(Boolean).map((b) => {
      const i = alat.isian.find((x) => x.id === b.isian), st = i.jenis === "rupiah" ? "Rp" : i.jenis === "persen" ? "%" : i.satuan;
      return `<p class="hit-batas">${esc(tt(b.nilai == null ? (b.selalu ? "batas.selalu" : "batas.tidak") : "batas." + b.arah, { isian: tt("isian." + b.isian), nilai: b.nilai == null ? "" : nilaiTeks(b.nilai, st) }))}</p>`;
    }).join("");
    return kotakHtml("kotak.batas", bt, "hit-batas") + kotakHtml("kotak.peka", tornado, "hit-peka") + kotakHtml("kotak.skenario", skTabel, "hit-skenario");
  };
  const hasilHtml = () => `${tolakHtml()}${h.tolak.length ? "" : `<div id="hit-cetak">${exHtml({ id: "hit-ringkas", judulHtml: esc(tt("kotak.hasil")), tingkat: "h3", isiHtml: utamaHtml(5) + ukuranHtml() + ingatHtml() })}
${arusHtml()}${(h.grafik || []).map((g, i) => exHtml({ id: "hit-g" + i, judulHtml: esc(tt("grafik." + g.id)), tingkat: "h3", isiHtml: grafikHtml(g) })).join("")}<div id="hit-peka-wadah">${pekaHtml()}</div></div>
<div id="hit-skn"></div>
<div class="hit-aksi">${["bagi", "cetak", "csv", "png", "simpan", "skenario", "ulang"].map((a) => `<button type="button" class="jm-tbl" data-hit="${esc(a)}">${esc(tt("aksi." + a))}</button>`).join("")}</div>`}<p class="jm-bantu">${esc(tt("perkiraan"))}</p>`;

  /* ---------- tahap 7: izin, pemasok, pendana dari data repo ---------- */
  let dataLangkah = null;
  const muatLangkah = async () => {
    const [izin, org, dana, prov, alur] = await Promise.all([
      cadang(ambilJson("/data/izin_kontrak.json"), {}), cadang(ambilJson("/data/organisasi.json?ringkas"), {}), cadang(ambilJson("/data/pendana_profil.json"), {}),
      cadang(ambilJson("/data/perizinan_provinsi.json"), {}), import("/inti/izin_alur.js"),
    ]);
    dataLangkah = { izin, org, dana, prov, alur };
    if (hidup() && tahap === "langkah") gambarTahap();
  };
  const PEMASOK = ["EPC", "pemasok", "pengembang"];
  const tautanDaftar = (judul, butir) => kotakHtml(judul, butir.length ? `<ul class="hit-daftar">${butir.join("")}</ul>` : `<p class="jm-bantu">${esc(tt("langkah.kosong"))}</p>`);
  const langkahHtml = () => {
    const lanjut = (h.tolak.length ? [] : alat.lanjut?.(m, h) || []).filter((l) => ada.has(l.alat));
    const tombol = lanjut.map((l) => `<li><a class="jm-tbl jm-tbl-utama" href="#${esc(l.alat)}?${esc(keAlamat({ ...(m.prov ? { prov: m.prov } : {}), ...l.bawa }))}">${esc(tt(`alat.${l.alat}.nama`))}</a> <span>${esc(tt(l.alasan))}</span></li>`);
    if (!dataLangkah) return hantuHtml(5);
    const { izin, org, dana, prov, alur } = dataLangkah, tek = alat.teknologi, b = bahasaData();
    const nmProv = daftarProv.find((p) => p.kode === m.prov)?.provinsi;
    const jenis = tek === "bayu" ? "umum" : tek || "umum";
    const langkahIzin = alur.langkahIzin(izin.tanya, jenis).map((x) => `<li><details><summary>${esc(x.q[b])}</summary><p>${esc(x.a[b])}</p><p class="jm-bantu">${esc((x.pasal || []).map((p) => `${izin.dok?.[p.dok]?.nama ?? p.dok} ${p.pasal}`).join("; "))}</p></details></li>`);
    const rued = prov.baris?.find((p) => p.kode === m.prov)?.komponen?.rued?.nilai;
    const cocok = (o) => o.kategori?.kode !== "global" && (tek === "surya" ? ["surya", "plts"] : [tek]).some((t) => o.kepakaran?.includes(t)) && o.peran_rantai?.some((p) => PEMASOK.includes(p));
    const pemasok = tek ? (org.baris || []).filter(cocok).sort((a, z) => (z.lokasi?.provinsi === nmProv) - (a.lokasi?.provinsi === nmProv)).slice(0, 8)
      .map((o) => `<li><a href="/o/${esc(o.id)}">${esc(o.nama)}</a>${o.lokasi?.provinsi ? ` <small>${esc(o.lokasi.provinsi)}</small>` : ""}</li>`) : [];
    const pendana = (dana.baris || []).filter((p) => !tek || p.teknologi?.includes(tek)).slice(0, 8)
      .map((p) => `<li><a href="${esc(p.sumber_url)}" target="_blank" rel="noopener noreferrer">${esc(p.nama)}</a> <small>${esc(p.jenis_pendana)}</small></li>`);
    const dok = ada_("dokumen") ? tt("dokumen").split("|").map((d) => `<li>${esc(d)}</li>`) : [];
    return (tombol.length ? tautanDaftar("kotak.lanjut", tombol) : "") + tautanDaftar("kotak.izin", langkahIzin) +
      (rued ? `<p>${esc(tt("rued", { prov: nmProv, perda: rued.perda }))} <a href="${esc(rued.url)}" target="_blank" rel="noopener noreferrer">${esc(tt("sumber.buka"))}</a></p>` : "") +
      (dok.length ? tautanDaftar("kotak.dokumen", dok) : "") + (tek ? tautanDaftar("kotak.pemasok", pemasok) : "") + tautanDaftar("kotak.pendana", pendana) +
      tautanDaftar("kotak.aturan", ["/regulasi", "/izin-kontrak", "/investasi#pembiayaan", "/direktori", "/cek-lokasi"].map((u) => `<li><a href="${esc(u)}">${esc(tt("taut." + u))}</a></li>`));
  };

  /* ---------- rangka ---------- */
  const panel = (t, i) => `<section class="hit-panel" id="hit-p-${esc(t)}" data-panel="${esc(t)}"${t === tahap ? "" : " hidden"} aria-labelledby="hit-j-${esc(t)}">
<h2 id="hit-j-${esc(t)}" tabindex="-1">${esc(i + 1)}. ${esc(tt("tahap." + t))}</h2><p class="jm-bantu">${esc(tt("tahap.ket." + t))}</p>
<div class="hit-form">${formHtml(t)}</div><div data-keluar></div>
<p class="hit-nav">${i ? `<button type="button" class="jm-tbl" data-tahap="${TAHAP[i - 1]}">${esc(tt("nav.mundur"))}: ${esc(tt("tahap." + TAHAP[i - 1]))}</button>` : ""}${i < 6 ? `<button type="button" class="jm-tbl jm-tbl-utama" data-tahap="${TAHAP[i + 1]}">${esc(tt("nav.lanjut"))}: ${esc(tt("tahap." + TAHAP[i + 1]))}</button>` : ""}</p></section>`;
  const panelHtml = () => TAHAP.map(panel).join("");
  const rangka = () => {
    wadah.innerHTML = `<div class="hit-alat${rinci ? " hit-mode-rinci" : ""}">
<header class="hit-kepala"><a class="jm-tbl" href="#">${esc(tt("nav.galeri"))}</a><h2>${ikon(alat.ikon, 24)} ${esc(tt(`alat.${id}.nama`))}</h2>
<div class="jm-seg" role="group" aria-label="${esc(tt("mode.label"))}">${[["ringkas", !rinci], ["rinci", rinci]].map(([k, on]) => `<button type="button" data-mode="${esc(k)}" aria-pressed="${esc(on)}">${esc(tt("mode." + k))}</button>`).join("")}</div></header>
${dariProyek ? catatanProyekHtml(proyek, t, esc) : ""}
<nav aria-label="${esc(tt("tahap.label"))}"><ol class="hit-tahap">${TAHAP.map((t, i) => `<li><button type="button" data-tahap="${esc(t)}"${t === tahap ? ' aria-current="step"' : ""}><b>${esc(i + 1)}</b> ${esc(tt("tahap." + t))}</button></li>`).join("")}</ol></nav>
<div class="hit-isi"><div class="hit-utamaan">${panelHtml()}</div><aside class="hit-samping" aria-live="polite" aria-label="${esc(tt("kotak.ringkas"))}"></aside></div></div>`;
    segarkan();
    gambarTahap();
  };

  /* isian diperbarui di tempat supaya fokus dan ketikan tidak hilang */
  const segarkan = () => {
    for (const i of alat.isian) {
      const el = wadah.querySelector(`[data-isian="${i.id}"]`);
      el.hidden = !!i.tampil && !i.tampil(m);
      const k = el.querySelector("[data-id]");
      if (ubahan[i.id] === undefined && k !== document.activeElement) {
        if (i.jenis === "saklar") k.checked = !!m[i.id];
        else if (i.jenis === "bulanan") el.querySelectorAll("[data-bulan]").forEach((x, b) => { x.value = m[i.id]?.[b] ?? ""; });
        else k.value = m[i.id];
      }
      if (el.dataset.info !== JSON.stringify(info[i.id])) {
        el.dataset.info = JSON.stringify(info[i.id]);
        el.querySelector("[data-sumber]").innerHTML = sumberInfo(i);
      }
      el.querySelector("[data-baca]").textContent = i.jenis === "rupiah" && Number.isFinite(m[i.id]) ? rupiah(m[i.id]) + "." : "";
      const salah = h.tolak.find((t) => t.isian === i.id), p = el.querySelector(".hit-err");
      p.hidden = !salah;
      p.textContent = salah ? tt(salah.kunci, salah.param) : "";
      k.setAttribute("aria-invalid", !!salah);
    }
    wadah.querySelector(".hit-samping").innerHTML = h.tolak.length ? tolakHtml() : `<p class="hit-samping-j">${esc(tt("kotak.ringkas"))}</p>${utamaHtml(4)}<button type="button" class="jm-tbl" data-tahap="hasil">${esc(tt("nav.hasil"))}</button>`;
  };
  const gambarTahap = () => {
    const el = wadah.querySelector(`#hit-p-${tahap} [data-keluar]`);
    el.innerHTML = tahap === "rancangan" ? tolakHtml() + (h.tolak.length ? "" : rancanganHtml()) : tahap === "biaya" ? tolakHtml() + (h.tolak.length ? "" : biayaHtml()) : tahap === "hasil" ? hasilHtml() : tahap === "langkah" ? langkahHtml() : "";
    if (tahap === "rancangan" && !h.tolak.length) alat.gambar?.(el.querySelector("#hit-gambar"), h, m, tt);
    if (tahap === "langkah" && !dataLangkah) muatLangkah();
    if (tahap === "hasil" && !h.tolak.length && skenarioAda()) gambarSkenario();
    if (tahap === "hasil" && !h.tolak.length && !peka) nanti(() => {
      if (!hidup() || peka) return;
      peka = kepekaan(alat, m, data, berkas);
      batas = (alat.batas || []).filter((b) => { const i = alat.isian.find((x) => x.id === b); return !i.tampil || i.tampil(m); }).map((b) => batasLayak(alat, m, data, berkas, b));
      const w = wadah.querySelector("#hit-peka-wadah");
      if (w) w.innerHTML = pekaHtml();
    });
  };
  /* ---------- skenario tersimpan (maks 3, di perangkat): modul dimuat saat dipakai ---------- */
  const kunciSkenario = "jm-skenario-" + id;
  const skenarioAda = () => { try { return !!localStorage.getItem(kunciSkenario); } catch { return false; } };
  const bacaSkenario = () => { try { const a = JSON.parse(localStorage.getItem(kunciSkenario)); return Array.isArray(a) ? a : []; } catch { return []; } };
  async function gambarSkenario() {
    const lib = await import("/hitung/skenario.js"), el = hidup() && wadah.querySelector("#hit-skn");
    if (!el) return;
    const daftar = bacaSkenario(), tab = lib.tabelSkenario(daftar, (nilai) => { const n = nilaiAwal(alat, D, nilai); return jalankan(alat, n.m, D); });
    el.innerHTML = daftar.length ? lib.skenarioHtml(tab, { tt, esc, nilaiTeks, exHtml }) : "";
  }
  const simpanDaftar = (daftar) => { try { daftar.length ? localStorage.setItem(kunciSkenario, JSON.stringify(daftar)) : localStorage.removeItem(kunciSkenario); return true; } catch { return false; } };
  async function aksiSkenario(hapus) {
    const lib = await import("/hitung/skenario.js");
    if (!hidup()) return;
    if (hapus === "csv") {
      const tab = lib.tabelSkenario(bacaSkenario(), (nilai) => jalankan(alat, nilaiAwal(alat, D, nilai).m, D));
      return unduhCsv(lib.barisCsv(tab, tt), `meti-hitung-${id}-skenario.csv`);
    }
    if (hapus !== undefined) simpanDaftar(bacaSkenario().filter((_, i) => i !== Number(hapus)));
    else {
      const r = lib.tambahSkenario(bacaSkenario(), m);
      if (r.galat) return kabar(tt("skn." + r.galat));
      kabar(tt(simpanDaftar(r.daftar) ? "skn.disimpan" : "kabar.gagal", { n: r.daftar.length }));
    }
    // daftar digambar ulang: tombol hapus yang ditekan hilang, jadi fokus papan ketik dikembalikan ke tombol simpan skenario
    if (hapus !== undefined) wadah.querySelector('[data-hit="skenario"]')?.focus();
    nanti(gambarSkenario);
  }

  const keTahap = (t, fokus) => {
    tahap = t;
    for (const b of wadah.querySelectorAll(".hit-tahap [data-tahap]")) b.toggleAttribute("aria-current", false), b.dataset.tahap === t && b.setAttribute("aria-current", "step");
    for (const p of wadah.querySelectorAll(".hit-panel")) { p.hidden = p.dataset.panel !== t; if (p.hidden) p.querySelector("[data-keluar]").textContent = ""; }
    nanti(() => { if (!hidup()) return; gambarTahap(); if (fokus) wadah.querySelector(`#hit-j-${t}`)?.focus({ preventScroll: false }); });
  };

  const simpan = () => { try { localStorage.setItem(kunciSimpan, JSON.stringify({ m: Object.fromEntries(Object.entries(ubahan).filter(([k, v]) => isiProyek[k] !== v)), rinci })); return true; } catch { return false; } };
  const alamat = () => `${location.origin}${location.pathname}#${id}?${keAlamat(ubahan)}`;
  const csv = () => {
    const baris = [[tt("csv.isian"), tt("kol.nilai")], ...alat.isian.filter((i) => !i.tampil || i.tampil(m)).map((i) => [tt("isian." + i.id), Array.isArray(m[i.id]) ? m[i.id].join(" ") : m[i.id]])];
    for (const j of ["capex", "opex"]) if (h[j]) baris.push([], [tt("kotak." + j), "Rp"], ...h[j].baris.map((b) => [tt("biaya." + b.id), Math.round(b.nilai)]), [tt("kol.total"), Math.round(h[j].total)]);
    if (h.arus) baris.push([], [tt("kol.tahun"), tt("kol.proyek"), tt("kol.ekuitas"), tt("kol.kumulatif")], ...h.arus.kumulatif.map((v, t) => [t, Math.round(h.arus.proyek[t]), Math.round(h.arus.ekuitas[t]), Math.round(v)]));
    baris.push([], [tt("perkiraan")]);
    unduhCsv(baris, `meti-hitung-${id}.csv`);
  };
  const unduhCsv = (baris, nama) => {
    // desimal mengikuti bahasa (Excel Indonesia memakai koma), pemisah ";"
    const sel = (c) => `"${String(typeof c === "number" && bahasaData() === "id" ? String(c).replace(".", ",") : c ?? "").replace(/"/g, '""')}"`;
    unduhBlob(new Blob(["\uFEFF" + baris.map((r) => r.map(sel).join(";")).join("\r\n") + "\r\n"], { type: "text/csv;charset=utf-8" }), nama);
  };
  const aksi = {
    async bagi() { try { await navigator.clipboard.writeText(alamat()); kabar(tt("kabar.disalin")); } catch { kabar(alamat()); } },
    cetak() { nanti(() => window.print()); },
    csv,
    async png() { kabar(tt("kabar.menyiapkan")); try { await unduhPng(wadah.querySelector("#hit-cetak")); kabar(tt("kabar.selesai")); } catch { kabar(tt("kabar.gagal")); } },
    simpan() { kabar(tt(simpan() ? "kabar.disimpan" : "kabar.gagal")); },
    skenario() { aksiSkenario().catch((x) => { console.error(x); kabar(tt("kabar.gagal")); }); },
    ulang() { ubahan = {}; try { localStorage.removeItem(kunciSimpan); } catch {} hitungUlang(); nanti(rangka); },
  };

  const olahUlang = debounce(() => nanti(() => { if (!hidup()) return; hitungUlang(); segarkan(); gambarTahap(); }), 200);
  wadah.oninput = (e) => {
    const k = e.target.closest("[data-id]");
    if (!k) return;
    const i = alat.isian.find((x) => x.id === k.dataset.id);
    if (i.jenis === "saklar") ubahan[i.id] = k.checked;
    else if (i.jenis === "bulanan") { const a = [...m[i.id]]; a[+k.dataset.bulan] = k.value === "" ? NaN : +k.value; ubahan[i.id] = a; }
    else if (ANGKA.has(i.jenis)) ubahan[i.id] = k.value === "" ? NaN : +k.value;
    else ubahan[i.id] = k.value;
    olahUlang();
  };
  wadah.onclick = (e) => {
    const t = e.target.closest("[data-tahap]"), md = e.target.closest("[data-mode]"), a = e.target.closest("button[data-hit]"), sk = e.target.closest("button[data-skn]");
    if (sk) aksiSkenario(sk.dataset.skn).catch((x) => { console.error(x); kabar(tt("kabar.gagal")); });
    else if (e.target.closest("[data-profil]")) pakaiProfil().catch((x) => { console.error(x); kabar(tt("kabar.gagal")); });
    else if (t) keTahap(t.dataset.tahap, !t.closest(".hit-tahap"));
    else if (md) {
      rinci = md.dataset.mode === "rinci";
      for (const b of md.parentElement.children) b.setAttribute("aria-pressed", b === md);
      nanti(() => { wadah.querySelector(".hit-alat")?.classList.toggle("hit-mode-rinci", rinci); simpan(); });
    } else if (a) aksi[a.dataset.hit]();
  };

  hitungUlang();
  rangka();
  return { bahasaBaru: () => { dataLangkah && (peka = null); rangka(); } };
}
