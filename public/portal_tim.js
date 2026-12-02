/* /portal kartu Tim (G45-106, G45-108; ALUR gelombang 4 §1): undang lewat tautan sekali pakai, daftar tim, ubah peran, cabut, keluar, pindah pemilik, terima undangan (#undangan=<token>).
   Server (hak.js) hakimnya; layar hanya menyembunyikan tombol yang bukan haknya. Surel undangan tidak pernah tampil lagi sesudah dikirim.
   INP: tombol dan pilihan berubah seketika; daftar digambar ulang lewat nanti(). Dialog asli <dialog> (showModal): Escape, fokus terkurung, fokus kembali ke pemicu. */
import { t, angka, tanggal, tanggalDariUnix } from "/i18n.js";
import { api, esc, ikon, nanti, galatTeks, galatHtml, hantuHtml, pesanHtml } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { pasangTabel } from "/admin_tabel.js";
import { bisaUndang, bisaCabut, bisaAtur, tokenUndangan } from "/inti/org_peran.js";

const pilPeranHtml = (p) => `<span class="jm-pil ${p === "pemilik" ? "jm-pil-ok" : "jm-pil-mati"}">${esc(t("tim.peran." + p))}</span>`;
const tglHtml = (u) => (u ? esc(tanggal(tanggalDariUnix(u))) : "-");

export async function pasangTim(el, { namaOrg = (id) => id } = {}) {
  const S = { org: [], oid: "", d: null, galat: null, aksi: null };
  el.innerHTML = `<div id="tmKartu"></div><dialog class="jm-dlg" id="tmDlg" aria-labelledby="tmDlgJ"></dialog>`;
  const kartu = el.querySelector("#tmKartu"), dlg = el.querySelector("#tmDlg");
  const bungkus = (isiHtml) => exHtml({ id: "tim", ikon: "orang", topik: t("tim.topik"), judulHtml: esc(t("tim.j")), subHtml: esc(t("tim.sub")), isiHtml });
  const peranSaya = () => S.d?.peran_saya || null;
  const penuh = () => !!S.d && S.d.kursi.terpakai + S.d.undangan.length >= S.d.kursi.efektif;

  /* ---------- muat dan gambar ---------- */
  async function muatOrg() {
    kartu.innerHTML = bungkus(hantuHtml(3));
    try { S.org = (await api("/api/org/saya")).organisasi || []; S.galat = null; } catch (e) { S.galat = e.kode || "umum"; S.org = []; }
    if (!S.org.some((o) => o.organisasi_id === S.oid)) S.oid = S.org[0]?.organisasi_id || "";
    await muatTim();
  }
  async function muatTim() {
    S.d = null;
    if (S.oid && !S.galat) try { S.d = await api(`/api/org/${encodeURIComponent(S.oid)}/pengguna`); } catch (e) { S.galat = e.kode || "umum"; }
    nanti(gambar);
  }
  function gambar() {
    if (S.galat === "fitur_belum_aktif") { kartu.innerHTML = ""; return; }
    if (S.galat) { kartu.innerHTML = bungkus(galatHtml(S.galat)); return; }
    if (!S.org.length || !S.d) { kartu.innerHTML = bungkus(`<div class="jm-kosong">${ikon("orang", 32)}<p>${esc(t("tim.kosong"))}</p><a class="jm-tbl" href="#klaim">${ikon("gedung", 16)}<span>${esc(t("tim.kosong_aksi"))}</span></a></div>`); return; }
    const d = S.d, saya = peranSaya(), baris = S.org.find((o) => o.organisasi_id === S.oid), boleh = bisaUndang(saya);
    const pilihOrgHtml = () => S.org.length > 1 ? `<div class="jm-medan tm-org"><label for="tmOrg">${esc(t("tim.org"))}</label><select class="jm-pilih" id="tmOrg" data-ikon="gedung">${S.org.map((o) => `<option value="${esc(o.organisasi_id)}"${o.organisasi_id === S.oid ? " selected" : ""}>${esc(namaOrg(o.organisasi_id))}</option>`).join("")}</select></div>` : "";
    const ringkasHtml = () => `<div class="tm-ringkas"><div class="tm-siapa"><a class="tm-nama" href="/o/${encodeURIComponent(S.oid)}">${ikon("gedung", 18)}<span>${esc(namaOrg(S.oid))}</span></a>${saya ? pilPeranHtml(saya) : ""}</div>
      <p class="tm-kursi">${ikon("orang", 16)}<span>${esc(t("tim.kursi", { a: angka(d.kursi.terpakai), b: angka(d.kursi.efektif) }))}</span>${d.kursi.kategori ? `<span class="jm-pil jm-pil-mati">${esc(t("ao.kat." + d.kursi.kategori))}</span>` : ""}</p>
      ${boleh.length ? `<button type="button" class="jm-tbl jm-tbl-utama" data-aksi="undang"${penuh() ? " disabled" : ""}>${ikon("tambah", 16)}<span>${esc(t("tim.undang"))}</span></button>` : ""}</div>
      ${baris?.status === "tertahan" ? pesanHtml("galat", t("tim.tertahan")) : ""}
      ${boleh.length && penuh() ? `<p class="tm-catat">${ikon("info", 16)}<span>${esc(t("tim.penuh", { n: angka(d.kursi.efektif) }))}</span></p>` : ""}
      ${!d.lengkap ? `<p class="tm-catat">${ikon("info", 16)}<span>${esc(t("tim.nama_saja"))}</span></p>` : ""}`;
    const undanganHtml = () => d.undangan.length ? `<h3 class="tm-sub">${esc(t("tim.undangan_j"))}</h3><div class="jm-gulir"><table class="jm-tabel"><thead><tr>${["tim.k.peran", "tim.k.dibuat", "tim.k.kedaluwarsa"].map((k) => `<th scope="col">${esc(t(k))}</th>`).join("")}<th scope="col" data-urut="tidak">${esc(t("tim.k.aksi"))}</th></tr></thead><tbody>${d.undangan.map((u) => `<tr><td data-l="${esc(t("tim.k.peran"))}">${pilPeranHtml(u.peran_org)}</td><td class="jm-nowrap" data-l="${esc(t("tim.k.dibuat"))}">${tglHtml(u.dibuat)}</td><td class="jm-nowrap" data-l="${esc(t("tim.k.kedaluwarsa"))}">${tglHtml(u.kedaluwarsa)}</td><td data-l="${esc(t("tim.k.aksi"))}"><button type="button" class="jm-tbl jm-tbl-kecil jm-tbl-bahaya" data-aksi="batal-undangan" data-id="${esc(u.id)}">${ikon("silang", 16)}<span>${esc(t("tim.batalkan"))}</span></button></td></tr>`).join("")}</tbody></table></div>` : "";
    kartu.innerHTML = bungkus(`${pilihOrgHtml()}${ringkasHtml()}<div id="tmPesan" aria-live="polite"></div><div id="tmDaftar"></div>${undanganHtml()}`);
    const aksiBaris = (r) => {
      if (r.saya) return `<button type="button" class="jm-tbl jm-tbl-kecil jm-tbl-bahaya" data-aksi="keluar" data-id="${esc(r.id)}">${ikon("keluar", 16)}<span>${esc(t("tim.keluar"))}</span></button>`;
      const a = [];
      if (bisaAtur(saya) && r.peran_org !== "pemilik") a.push(`<label class="sr" for="tmP${esc(r.id)}">${esc(t("tim.ubah_peran", { nama: r.nama }))}</label><select class="jm-pilih tm-peran" id="tmP${esc(r.id)}" data-peran="${esc(r.id)}" data-ikon="orang">${["pengelola", "anggota"].map((p) => `<option value="${esc(p)}"${p === r.peran_org ? " selected" : ""}>${esc(t("tim.peran." + p))}</option>`).join("")}</select>`,
        `<button type="button" class="jm-tbl jm-tbl-kecil" data-aksi="pemilik" data-id="${esc(r.id)}" data-nama="${esc(r.nama)}">${ikon("mahkota", 16)}<span>${esc(t("tim.jadikan_pemilik"))}</span></button>`);
      if (bisaCabut(saya, r.peran_org)) a.push(`<button type="button" class="jm-tbl jm-tbl-kecil jm-tbl-bahaya" data-aksi="cabut" data-id="${esc(r.id)}" data-nama="${esc(r.nama)}">${ikon("silang", 16)}<span>${esc(t("tim.cabut"))}</span></button>`);
      return a.length ? `<div class="jm-sel-aksi">${a.join("")}</div>` : "-";
    };
    const nama = { k: "nama", judul: t("tim.k.nama"), tampil: (r) => `<span class="tm-orang">${esc(r.nama)}</span>${r.saya ? ` <span class="jm-pil jm-pil-warn">${esc(t("tim.kamu"))}</span>` : ""}` };
    pasangTabel(kartu.querySelector("#tmDaftar"), {
      baris: d.pengguna, per: 10, kosong: "tim.kosong_tim", satuan: "jm.pag.u.anggota",
      kolom: d.lengkap ? [nama,
        { k: "peran_org", judul: t("tim.k.peran"), tampil: (r) => pilPeranHtml(r.peran_org) },
        { k: "status", judul: t("tim.k.status"), tampil: (r) => `<span class="jm-pil ${r.status === "aktif" ? "jm-pil-ok" : "jm-pil-warn"}">${esc(t("tim.st." + r.status))}</span>` },
        { k: "dibuat", judul: t("tim.k.gabung"), nilai: (r) => r.dibuat, tampil: (r) => tglHtml(r.dibuat) },
        { k: "aksi", judul: t("tim.k.aksi"), urut: false, tampil: aksiBaris }]
        /* peran anggota: server hanya memberi id pada baris diri sendiri (kontrak 6d), cukup untuk tombol Keluar organisasi */
        : [nama, { k: "aksi", judul: t("tim.k.aksi"), urut: false, tampil: (r) => (r.saya && r.id != null ? aksiBaris(r) : "") }],
    });
  }
  const kabari = (jenis, teks) => { const p = kartu.querySelector("#tmPesan"); if (p) p.innerHTML = teks ? pesanHtml(jenis, teks) : ""; };
  const galatAksi = (e) => (e.kode === "kuota_penuh" ? t("tim.penuh", { n: angka(S.d?.kursi.efektif ?? 1) }) : e.status === 409 ? t("tim.g.pemilik_akhir") : e.status === 403 ? t("tim.g.hak") : galatTeks(e.kode || "umum"));

  /* ---------- dialog ---------- */
  const buka = (html) => { dlg.innerHTML = html; dlg.showModal(); };
  const bukaUndang = () => {
    const boleh = bisaUndang(peranSaya());
    buka(`<form class="jm-form" id="tmFUndang"><h2 id="tmDlgJ">${esc(t("tim.undang_j"))}</h2><p class="jm-bantu">${esc(t("tim.undang_d"))}</p>
      <div class="jm-medan"><label for="tmSurel">${esc(t("tim.f.surel"))}</label><input class="jm-isian" id="tmSurel" type="email" maxlength="120" required autocomplete="off" autofocus aria-describedby="tmSurelB"><small class="jm-bantu" id="tmSurelB">${esc(t("tim.f.surel_b"))}</small></div>
      <div class="jm-medan"><label for="tmPeran">${esc(t("tim.f.peran"))}</label><select class="jm-pilih" id="tmPeran" data-ikon="orang" aria-describedby="tmPeranB">${boleh.map((p) => `<option value="${esc(p)}">${esc(t("tim.peran." + p))}</option>`).join("")}</select><small class="jm-bantu" id="tmPeranB">${esc(t("tim.f.peran_b"))}</small></div>
      <div id="tmDlgPesan" aria-live="polite"></div>
      <div class="jm-aksi"><button type="submit" class="jm-tbl jm-tbl-utama">${ikon("tautan", 16)}<span>${esc(t("tim.buat_tautan"))}</span></button><button type="button" class="jm-tbl" data-aksi="tutup">${esc(t("jm.batal"))}</button></div></form>`);
  };
  const hasilUndang = (r) => {
    dlg.innerHTML = `<div class="jm-form"><h2 id="tmDlgJ">${esc(t("tim.tautan_j"))}</h2><p class="jm-bantu">${esc(t("tim.tautan_d", { jam: angka(r.berlaku_jam) }))}</p>
      <div class="jm-medan"><label for="tmTautan">${esc(t("tim.tautan_l"))}</label><input class="jm-isian" id="tmTautan" type="text" readonly></div>
      <div class="jm-aksi"><button type="button" class="jm-tbl jm-tbl-utama" data-aksi="salin" autofocus>${ikon("salin", 16)}<span>${esc(t("aksi.salin"))}</span></button><button type="button" class="jm-tbl" data-aksi="tutup">${esc(t("jm.tutup"))}</button></div>
      <p class="jm-bantu tm-status" id="tmSalin" role="status"></p></div>`;
    dlg.querySelector("#tmTautan").value = r.tautan;
    dlg.querySelector("[data-aksi=salin]").focus();
  };
  /* konfirmasi satu pola: judul, akibatnya, tombol aman difokus dulu */
  const konfirmasi = (kunci, param, jalan, bahaya = true) => {
    S.aksi = jalan;
    buka(`<form class="jm-form" id="tmFYa"><h2 id="tmDlgJ">${esc(t(kunci + "_j", param))}</h2><p class="jm-bantu">${esc(t(kunci + "_d", param))}</p><div id="tmDlgPesan" aria-live="polite"></div>
      <div class="jm-aksi"><button type="button" class="jm-tbl" data-aksi="tutup" autofocus>${esc(t("jm.batal"))}</button><button type="submit" class="jm-tbl ${bahaya ? "jm-tbl-bahaya" : "jm-tbl-utama"}">${esc(t(kunci + "_ya"))}</button></div></form>`);
  };
  const jalur = (ekor) => `/api/org/${encodeURIComponent(S.oid)}/${ekor}`;

  kartu.addEventListener("change", async (e) => {
    if (e.target.id === "tmOrg") { S.oid = e.target.value; kartu.querySelector("#tmDaftar").innerHTML = hantuHtml(3); muatTim(); return; }
    const id = e.target.dataset.peran; if (!id) return;
    e.target.disabled = true;
    try { await api(jalur("pengguna/" + encodeURIComponent(id)), { metode: "PATCH", badan: { peran: e.target.value } }); await muatTim(); nanti(() => kabari("ok", t("tim.ok.peran"))); }
    catch (er) { e.target.disabled = false; await muatTim(); nanti(() => kabari("galat", galatAksi(er))); }
  });
  kartu.addEventListener("click", (e) => {
    const b = e.target.closest("[data-aksi]"); if (!b) return;
    const a = b.dataset.aksi, id = encodeURIComponent(b.dataset.id || ""), nama = b.dataset.nama || "";
    if (a === "ulang") muatOrg();
    else if (a === "undang") bukaUndang();
    else if (a === "batal-undangan") konfirmasi("tim.q.batal", {}, async () => { await api(jalur("undangan/" + id), { metode: "DELETE" }); return "tim.ok.batal"; });
    else if (a === "cabut") konfirmasi("tim.q.cabut", { nama }, async () => { await api(jalur("pengguna/" + id), { metode: "DELETE" }); return "tim.ok.cabut"; });
    else if (a === "keluar") konfirmasi("tim.q.keluar", { org: namaOrg(S.oid) }, async () => { await api(jalur("pengguna/" + id), { metode: "DELETE" }); S.oid = ""; return "tim.ok.keluar"; });
    else if (a === "pemilik") konfirmasi("tim.q.pemilik", { nama }, async () => { await api(jalur("pemilik"), { metode: "POST", badan: { id: Number(b.dataset.id) } }); return "tim.ok.pemilik"; });
  });
  dlg.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-aksi]"); if (!b) return;
    if (b.dataset.aksi === "tutup") dlg.close();
    else if (b.dataset.aksi === "salin") {
      const medan = dlg.querySelector("#tmTautan"), st = dlg.querySelector("#tmSalin");
      try { await navigator.clipboard.writeText(medan.value); st.textContent = t("aksi.disalin"); } catch { medan.select(); st.textContent = t("admin.taut.manual"); }
    }
  });
  dlg.addEventListener("submit", async (e) => {
    e.preventDefault();
    const tbl = e.target.querySelector("button[type=submit]"), pesan = dlg.querySelector("#tmDlgPesan");
    tbl.disabled = true;
    try {
      if (e.target.id === "tmFUndang") {
        const r = await api(jalur("undangan"), { metode: "POST", badan: { surel: dlg.querySelector("#tmSurel").value.trim(), peran: dlg.querySelector("#tmPeran").value } });
        hasilUndang(r); muatTim();
      } else {
        const kunci = await S.aksi();
        dlg.close();
        await (S.oid ? muatTim() : muatOrg());
        nanti(() => kabari("ok", t(kunci)));
      }
    } catch (er) { tbl.disabled = false; pesan.innerHTML = pesanHtml("galat", e.target.id === "tmFUndang" && er.status === 422 ? t("tim.g.surel") : S.terima && er.status === 404 ? t("tim.g.undangan") : galatAksi(er)); }
  });
  dlg.addEventListener("close", () => { S.aksi = null; S.terima = false; dlg.innerHTML = ""; });

  await muatOrg();

  /* ---------- terima undangan: token hanya di fragmen, dikirim di badan, lalu dibuang dari alamat ---------- */
  const terima = () => {
    const token = tokenUndangan(location.hash);
    if (!token) return;
    history.replaceState(null, "", location.pathname + location.search);
    S.terima = true;
    konfirmasi("tim.q.terima", {}, async () => {
      const r = await api("/api/org/undangan/terima", { metode: "POST", badan: { token } });
      S.oid = r.organisasi_id; S.galat = null; await muatOrg();
      el.scrollIntoView({ block: "start" });
      return "tim.ok.terima";
    }, false);
  };
  addEventListener("hashchange", terima); // tautan ditempel saat /portal sudah terbuka
  terima();
}
