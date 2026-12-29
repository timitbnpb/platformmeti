/* /offline.html: disajikan service worker saat navigasi gagal. Hanya memakai berkas di DAFTAR_AWAL sw.js.
   Kamus bahasa dipakai bila sudah ada di cache; kalau belum, teks Indonesia di HTML tetap tampil. */
import { mulaiBahasa, tanggal } from "/i18n.js";
import { bacaKta, bacaTiket } from "/kta_dompet.js";

const $ = (id) => document.getElementById(id);
$("ofCoba").addEventListener("click", () => location.reload());
addEventListener("online", () => location.reload());
// peristiwa online bisa terlewat bila jaringan kembali saat halaman ini masih dimuat: tanya server tiap 3 detik
setInterval(() => { if (navigator.onLine) fetch("/manifest.webmanifest", { method: "HEAD", cache: "no-store" }).then(() => location.reload(), () => {}); }, 3000);

try { await mulaiBahasa(); } catch (e) { /* kamus belum tersimpan: teks bawaan HTML */ }

const tiket = (await bacaTiket()).sort((a, b) => a.tanggal.localeCompare(b.tanggal));
if (tiket.length) {
  $("ofTiketDaftar").replaceChildren(...tiket.map((x) => {
    const li = document.createElement("li"), isi = (tag, teks) => { const e = document.createElement(tag); e.textContent = teks; li.append(e); return e; };
    isi("h3", x.judul);
    isi("p", [tanggal(x.tanggal, { gaya: "panjang" }), x.lokasi].filter(Boolean).join(", "));
    isi("p", x.nama + (x.jumlah > 1 ? " (" + x.jumlah + ")" : ""));
    const qr = isi("img", ""); qr.alt = x.judul; qr.width = qr.height = 220; qr.src = "data:image/svg+xml," + encodeURIComponent(x.svg.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" '));
    isi("code", x.kode);
    return li;
  }));
  $("ofTiket").hidden = false;
}

const k = await bacaKta();
if (k?.depan) {
  $("ofDepan").src = URL.createObjectURL(k.depan);
  $("ofDepan").alt = [k.nama_cetak, k.nomor_kta].filter(Boolean).join(", ");
  if (k.belakang) $("ofBelakang").src = URL.createObjectURL(k.belakang); else $("ofBelakang").remove();
  $("ofTgl").dateTime = k.disimpan;
  $("ofTgl").textContent = tanggal(k.disimpan.slice(0, 10), { gaya: "panjang" });
  $("ofKta").hidden = false;
}
