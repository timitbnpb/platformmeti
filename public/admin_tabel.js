/* Tabel admin bersama (pemilik 7 Nov 2026): urut pada data PENUH lalu paginasi; dengan cari:true ada kotak cari berpil, chip saringan,
   pilih banyak, CSV, keadaan di alamat, dan pintasan "/". Rumusnya di admin_tabel_rumus.js (murni).
   pasangTabel(el, { kolom (array atau fungsi (st)): [{ k, judul, num, nilai(r), tampil(r) -> HTML, urut, saring, faset(r), label(v), teks(r), cari, kls, sembunyi }],
     baris | muat({ q, pil, urut, hal, signal }) -> { baris, total, hitungan }, per, kosong, satuan, awal: { k, arah },
     cari, url, pilAwal, galatHtml(kode), idBaris(r), atributHtml(r), aksi: [{ k, label, ikon, jalankan(baris) }], csv: true | { nama, kepala, baris(r) }, kelas, onUbah(st) })
   INP: pil, chip, aria-sort, dan nomor halaman berubah seketika; chip berhitung dan tabel menyusul lewat nanti(). */
import { t, angka } from "/i18n.js";
import { esc, ikon, nanti, debounce, kosongHtml, galatHtml, hantuHtml } from "/inti/umum.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";
import { mentah, labelNilai, teksSel, saringBaris, faset, saranNilai, urutkan, putarUrut, bacaUrl, tulisUrl, csvIsi } from "/admin_tabel_rumus.js";

const CHIP_MAKS = 7;
let nomor = 0;

export function pasangTabel(el, opsi) {
  el._tabel?.abort(); // dipasang ulang pada elemen yang sama: pendengar lama dilepas
  const ac = new AbortController(), o = { signal: ac.signal };
  el._tabel = ac;
  let { baris = [] } = opsi;
  const { per = 10, kosong = "sta.kosong", satuan, awal = null, cari = false, url = false, muat = null, aksi = null, atributHtml = null } = opsi;
  const idBaris = (r) => String(opsi.idBaris ? opsi.idBaris(r) : r.id);
  const bawaan = { q: "", pil: opsi.pilAwal || [], urut: awal?.k ? { k: awal.k, arah: awal.arah ?? -1 } : null, hal: 1 };
  const st = url ? bacaUrl(location.search, bawaan) : { ...bawaan, pil: bawaan.pil.map((x) => [...x]) };
  const kolomKini = () => (typeof opsi.kolom === "function" ? opsi.kolom(st) : opsi.kolom), gagalHtml = opsi.galatHtml || galatHtml;
  let kolom = kolomKini();
  const pilih = new Set(), idDaftar = "tk" + ++nomor;
  let total = 0, hitungan = null, galat = null, memuat = !!muat, ctl = null, saran = [], sorot = -1;

  if (cari) el.innerHTML = `<div class="jm-tk-bar" role="search">
      <div class="jm-tk-kotak">${ikon("cari2", 18)}<span class="jm-tk-pils" data-tb-pils></span>
        <input type="search" data-tb-q role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${esc(idDaftar)}" aria-label="${esc(t("tbl.cari"))}" placeholder="${esc(t("tbl.cari"))}" autocomplete="off" spellcheck="false" value="${esc(st.q)}"></div>
      <button type="button" class="jm-tbl" data-tb="bersih" hidden>${ikon("silang", 16)}${esc(t("tbl.hapus_semua"))}</button>
      ${opsi.csv ? `<button type="button" class="jm-tbl" data-tb="csv">${ikon("csv", 18)}${esc(t("tbl.csv"))}</button>` : ""}
      <ul class="jm-tk-saran" id="${esc(idDaftar)}" role="listbox" hidden></ul></div>
    <div class="jm-tk-chip" data-tb-chip></div><div class="jm-tk-aksi" data-tb-aksi aria-live="polite" hidden></div><div data-tb-isi aria-live="polite"></div>`;
  const q1 = (s) => el.querySelector(s);
  const wadah = cari ? q1("[data-tb-isi]") : el, masukan = cari ? q1("[data-tb-q]") : null;
  const kol = (k) => kolom.find((c) => c.k === k);
  const tersaring = () => urutkan(saringBaris(baris, kolom, st), st.urut && kol(st.urut.k), st.urut?.arah);
  const ada = (k, v) => st.pil.some(([a, b]) => a === k && b === v);

  /* ---------- gambar ---------- */
  const selHtml = (c, r) => (c.tampil ? c.tampil(r) : esc(mentah(c, r)));
  const barisAtributHtml = (r) => (atributHtml ? atributHtml(r) : "") + (opsi.idBaris ? ` data-id="${esc(idBaris(r))}"` : "");
  const kelasHtml = (c) => (c.num || c.kls ? ` class="${esc([c.num ? "jm-num" : "", c.kls || ""].join(" ").trim())}"` : "");
  const thHtml = (c) => (c.urut === false ? `<th scope="col"${kelasHtml(c)} data-urut="tidak">${esc(c.judul)}</th>`
    : `<th scope="col"${kelasHtml(c)} aria-sort="${st.urut?.k === c.k ? (st.urut.arah > 0 ? "ascending" : "descending") : "none"}"><button type="button" class="jm-urut" data-tb="urut" data-k="${esc(c.k)}">${esc(c.judul)}</button></th>`);
  const pilihSelHtml = (r) => (aksi ? `<td class="jm-tk-c" data-l="${esc(t("tbl.pilih"))}"><label class="jm-tk-cek"><input type="checkbox" data-tb-pilih="${esc(idBaris(r))}"${pilih.has(idBaris(r)) ? " checked" : ""}><span class="sr">${esc(t("tbl.pilih"))}</span></label></td>` : "");

  function gambar() {
    if (galat) { wadah.innerHTML = gagalHtml(galat); return; }
    if (memuat) { wadah.innerHTML = hantuHtml(5); return; }
    let tampil, n;
    if (muat) { tampil = baris; n = total; }
    else {
      const isi = tersaring();
      n = isi.length;
      st.hal = Math.min(st.hal, Math.max(1, Math.ceil(n / per)));
      tampil = isi.slice((st.hal - 1) * per, st.hal * per);
    }
    if (!tampil.length) {
      wadah.innerHTML = st.q || st.pil.length ? `${kosongHtml("jm.kosong.cocok")}<p class="jm-tk-reset"><button type="button" class="jm-tbl" data-tb="bersih">${esc(t("jm.kosong.reset"))}</button></p>` : kosongHtml(kosong);
      return;
    }
    const k = kolom.filter((c) => !c.sembunyi);
    wadah.innerHTML = `<div class="jm-gulir"><table class="jm-tabel ${esc(opsi.kelas || "")}" data-urut-terpasang="1"><thead><tr>${aksi ? `<th scope="col" class="jm-tk-c" data-urut="tidak"><label class="jm-tk-cek"><input type="checkbox" data-tb-semua><span class="sr">${esc(t("tbl.pilih_halaman"))}</span></label></th>` : ""}${k.map((c) => thHtml(c)).join("")}</tr></thead>
      <tbody>${tampil.map((r) => `<tr${barisAtributHtml(r)}>${pilihSelHtml(r)}${k.map((c) => `<td${kelasHtml(c)} data-l="${esc(c.judul)}">${selHtml(c, r)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
      ${paginasiHtml({ hal: st.hal, total: n, per, satuan })}`;
  }

  function gambarPils() {
    if (!cari) return;
    q1("[data-tb-pils]").innerHTML = st.pil.map(([k, v], i) => (kol(k) ? `<button type="button" class="jm-tk-pil" data-tb="pil" data-i="${esc(i)}" aria-label="${esc(t("tbl.lepas", { x: `${kol(k).judul}: ${labelNilai(kol(k), v)}` }))}"><span>${esc(kol(k).judul)}: ${esc(labelNilai(kol(k), v))}</span>${ikon("silang", 14)}</button>` : "")).join("");
    q1("[data-tb=bersih]").hidden = !st.pil.length && !st.q;
  }

  /* pilihan satu kolom: [nilai, jumlah|null]; jumlahNilai = banyak nilai berbeda (tidak berubah saat disaring) */
  const pilihan = (c) => (muat ? (c.pilihan || []).map((v) => [String(v), hitungan?.[c.k]?.[v] ?? null]) : faset(baris, c, kolom, st));
  const nHtml = (n) => (n === null ? "" : ` <b>${esc(angka(n))}</b>`);
  function gambarChip() {
    if (!cari) return;
    const wadahChip = q1("[data-tb-chip]"), f = document.activeElement;
    const fokus = f && wadahChip.contains(f) ? { k: f.dataset.k, v: f.dataset.v } : null;
    wadahChip.innerHTML = kolom.filter((c) => c.saring).map((c) => {
      const p = pilihan(c);
      if (!p.length) return "";
      if (p.length <= CHIP_MAKS) return `<div class="jm-tk-grup" role="group" aria-label="${esc(c.judul)}"><span class="jm-tk-jg">${esc(c.judul)}</span>${p.map(([v, n]) => `<button type="button" class="jm-tk-c-b" data-tb="chip" data-k="${esc(c.k)}" data-v="${esc(v)}" aria-pressed="${ada(c.k, v) ? "true" : "false"}">${esc(labelNilai(c, v))}${nHtml(n)}</button>`).join("")}</div>`;
      return `<label class="jm-tk-grup"><span class="jm-tk-jg">${esc(c.judul)}</span><input class="jm-isian jm-tk-pilih" list="${esc(`${idDaftar}-${c.k}`)}" data-tb-k="${esc(c.k)}" data-k="${esc(c.k)}" placeholder="${esc(t("tbl.pilih_nilai"))}" autocomplete="off">
        <datalist id="${esc(`${idDaftar}-${c.k}`)}">${p.map(([v, n]) => `<option value="${esc(labelNilai(c, v))}">${n === null ? "" : esc(angka(n))}</option>`).join("")}</datalist></label>`;
    }).join("");
    if (fokus) [...wadahChip.querySelectorAll("[data-k]")].find((x) => x.dataset.k === fokus.k && x.dataset.v === fokus.v)?.focus();
  }

  function gambarAksi() {
    if (!aksi) return;
    const a = q1("[data-tb-aksi]");
    a.hidden = !pilih.size;
    a.innerHTML = pilih.size ? `<b>${esc(t("tbl.terpilih", { n: angka(pilih.size) }))}</b><button type="button" class="jm-tbl" data-tb="semua">${esc(t("tbl.pilih_semua", { n: angka(tersaring().length) }))}</button>${aksi.map((x) => `<button type="button" class="jm-tbl jm-tbl-utama" data-tb="aksi" data-k="${esc(x.k)}">${ikon(x.ikon, 16)}${esc(x.label)}</button>`).join("")}<button type="button" class="jm-tbl" data-tb="batal-pilih">${esc(t("jm.batal"))}</button>` : "";
  }

  const tulis = () => { if (url && el.isConnected) history.replaceState(history.state, "", location.pathname + tulisUrl(location.search, st, bawaan) + location.hash); };
  async function ambil() {
    ctl?.abort(); ctl = new AbortController();
    memuat = true; galat = null; gambar();
    try {
      const d = await muat({ ...st, signal: ctl.signal });
      baris = d.baris; total = d.total; hitungan = d.hitungan || null;
      const ids = new Set(baris.map(idBaris)); for (const x of pilih) if (!ids.has(x)) pilih.delete(x);
      gambarAksi();
    } catch (e) { if (e.name === "AbortError") return; galat = e.kode || "umum"; }
    memuat = false;
    nanti(() => { if (el.isConnected) { gambarChip(); gambar(); } });
  }
  const segarkan = () => { if (muat) { ambil(); return; } gambarChip(); gambar(); gambarAksi(); };
  /* sesudah cari/saringan berubah: chrome (pil, tombol hapus, alamat) sekarang, isi menyusul */
  function ubah() {
    st.hal = 1; pilih.clear(); kolom = kolomKini();
    gambarPils(); gambarAksi(); tulis(); opsi.onUbah?.(st);
    nanti(segarkan);
  }
  const tambahPil = (k, v) => {
    if (muat) st.pil = st.pil.filter(([a]) => a !== k); // server menerima satu nilai per kolom
    if (!ada(k, v)) st.pil.push([k, v]);
  };

  /* ---------- saran ---------- */
  function tutupSaran() {
    saran = []; sorot = -1;
    const d = q1("#" + idDaftar);
    if (!d) return;
    d.hidden = true; d.replaceChildren(); masukan.setAttribute("aria-expanded", "false"); masukan.removeAttribute("aria-activedescendant");
  }
  function bukaSaran() {
    const ketik = masukan.value;
    if (!muat) saran = saranNilai(baris, kolom, st, ketik);
    else saran = !ketik.trim() ? [] : kolom.filter((c) => c.saring).flatMap((c) => pilihan(c).filter(([v]) => saringBaris([{ [c.k]: v }], [{ k: c.k, saring: true, label: c.label }], { q: ketik }).length).map(([v, n]) => ({ k: c.k, v, judul: c.judul, label: labelNilai(c, v), n }))).slice(0, 8);
    sorot = -1;
    const d = q1("#" + idDaftar);
    if (!saran.length) { tutupSaran(); return; }
    d.innerHTML = saran.map((s, i) => `<li role="option" id="${esc(`${idDaftar}-o${i}`)}" data-tb="saran" data-i="${esc(i)}" aria-selected="false">${esc(s.judul)}: ${esc(s.label)}${s.n === null ? "" : ` (${esc(angka(s.n))})`}</li>`).join("");
    d.hidden = false; masukan.setAttribute("aria-expanded", "true");
  }
  function ambilSaran(i) {
    const s = saran[i];
    if (!s) return;
    masukan.value = ""; st.q = ""; tambahPil(s.k, s.v); tutupSaran(); ubah(); masukan.focus();
  }
  const ketikTunda = debounce(() => {
    if (!el.isConnected || masukan.value.trim() === st.q) return;
    st.q = masukan.value.trim(); ubah(); bukaSaran();
  });

  const ketikServer = debounce(() => { if (el.isConnected && masukan.value.trim() !== st.q) { st.q = masukan.value.trim(); ubah(); } }, 300);

  /* ---------- CSV ---------- */
  async function unduh(isi) {
    const c = typeof opsi.csv === "object" ? opsi.csv : {};
    const k = kolom.filter((x) => x.csv !== false);
    let daftar = isi;
    if (!daftar && muat) { // ponytail: maks 20 halaman server; ekspor di server bila jejak perlu lebih
      daftar = [];
      for (let hal = 1; hal <= 20; hal++) {
        const d = await muat({ ...st, hal });
        daftar.push(...d.baris);
        if (!d.baris.length || daftar.length >= d.total) break;
      }
    }
    daftar ||= tersaring();
    const teks = csvIsi(c.kepala || k.map((x) => x.judul), daftar.map((r) => (c.baris ? c.baris(r) : k.map((x) => teksSel(x, r)))));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + teks], { type: "text/csv;charset=utf-8" }));
    a.download = (c.nama || "data") + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  /* ---------- peristiwa ---------- */
  el.addEventListener("click", async (e) => {
    const h = e.target.closest("[data-hal]");
    if (h && !h.disabled && wadah.contains(h)) { st.hal = +h.dataset.hal; sorotHalaman(h, st.hal); tulis(); nanti(muat ? ambil : gambar); return; }
    if (muat && e.target.closest("[data-aksi=ulang]")) { ambil(); return; }
    const b = e.target.closest("[data-tb]");
    if (!b) return;
    const d = b.dataset;
    switch (d.tb) {
      case "urut": {
        st.urut = putarUrut(st.urut, d.k); st.hal = 1;
        for (const th of wadah.querySelectorAll("th[aria-sort]")) th.setAttribute("aria-sort", th === b.parentNode && st.urut ? (st.urut.arah > 0 ? "ascending" : "descending") : "none");
        tulis(); nanti(muat ? ambil : gambar); break;
      }
      case "chip": {
        const lepas = ada(d.k, d.v);
        b.setAttribute("aria-pressed", String(!lepas));
        if (lepas) st.pil = st.pil.filter(([k, v]) => k !== d.k || v !== d.v); else tambahPil(d.k, d.v);
        ubah(); break;
      }
      case "pil": st.pil.splice(+d.i, 1); ubah(); masukan.focus(); break;
      case "bersih": st.pil = []; st.q = ""; if (masukan) masukan.value = ""; tutupSaran(); ubah(); break;
      case "saran": ambilSaran(+d.i); break;
      case "csv": b.disabled = true; try { await unduh(); } catch (x) { galat = x.kode || "umum"; gambar(); galat = null; } b.disabled = false; break;
      case "semua": for (const r of tersaring()) pilih.add(idBaris(r)); gambarAksi(); gambar(); break;
      case "batal-pilih": pilih.clear(); gambarAksi(); gambar(); break;
      case "aksi": {
        const x = aksi.find((y) => y.k === d.k), isi = baris.filter((r) => pilih.has(idBaris(r)));
        b.disabled = true;
        await x.jalankan(isi, unduh);
        b.disabled = false; break;
      }
    }
  }, o);
  el.addEventListener("change", (e) => {
    const c = e.target;
    if (c.dataset.tbK !== undefined) {
      const k = kol(c.dataset.tbK), ketik = c.value.trim().toLowerCase();
      const p = ketik && pilihan(k).find(([v]) => labelNilai(k, v).toLowerCase() === ketik);
      if (p) { c.value = ""; tambahPil(k.k, p[0]); ubah(); }
    } else if (c.dataset.tbPilih !== undefined) {
      if (c.checked) pilih.add(c.dataset.tbPilih); else pilih.delete(c.dataset.tbPilih);
      gambarAksi();
    } else if (c.dataset.tbSemua !== undefined) {
      for (const x of wadah.querySelectorAll("[data-tb-pilih]")) { x.checked = c.checked; if (c.checked) pilih.add(x.dataset.tbPilih); else pilih.delete(x.dataset.tbPilih); }
      gambarAksi();
    }
  }, o);
  if (cari) {
    masukan.addEventListener("input", () => { if (muat) { bukaSaran(); ketikServer(); } else { ketikTunda(); } }, o);
    masukan.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        if (!saran.length) bukaSaran();
        if (!saran.length) return;
        e.preventDefault();
        sorot = (sorot + (e.key === "ArrowDown" ? 1 : sorot < 0 ? 0 : -1) + saran.length) % saran.length;
        el.querySelectorAll("[role=option]").forEach((x, i) => x.setAttribute("aria-selected", String(i === sorot)));
        masukan.setAttribute("aria-activedescendant", `${idDaftar}-o${sorot}`);
      } else if (e.key === "Enter") { e.preventDefault(); if (sorot >= 0) ambilSaran(sorot); else tutupSaran(); }
      else if (e.key === "Escape" && saran.length) { e.preventDefault(); tutupSaran(); }
      else if (e.key === "Backspace" && !masukan.value && st.pil.length) { st.pil.pop(); ubah(); }
    }, o);
    masukan.addEventListener("blur", () => setTimeout(tutupSaran, 150), o);
    q1("#" + idDaftar).addEventListener("mousedown", (e) => e.preventDefault(), o); // fokus tetap di kotak
    document.addEventListener("keydown", (e) => {
      if (!el.isConnected) { ac.abort(); return; }
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.("input,textarea,select,[contenteditable]") || document.querySelector("dialog[open]")) return;
      e.preventDefault(); masukan.focus();
    }, o);
  }

  gambarPils();
  if (muat) { gambarChip(); ambil(); } else segarkan();

  return {
    st,
    perbarui(baru) { baris = baru; const ids = new Set(baru.map(idBaris)); for (const x of pilih) if (!ids.has(x)) pilih.delete(x); segarkan(); },
    muatUlang: () => (muat ? ambil() : segarkan()),
    /* dipakai ubin ringkasan: satu nilai untuk kolom itu; kosong = lepas */
    setel(k, v) { st.pil = st.pil.filter(([a]) => a !== k); if (v) st.pil.push([k, v]); ubah(); },
  };
}
