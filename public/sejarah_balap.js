/* Balapan kapasitas per teknologi per tahun: putar, jeda, geser. Tanpa putar otomatis; reduced motion = tanpa transisi (sejarah.css). */
import { esc, ikon } from "/inti/umum.js";
import { ikonTek } from "/inti/ikon_tek.js";
import { tt, L, num } from "/info_kerangka.js";
import { urutanTahun } from "/sejarah_hitung.js";

const TINGGI = 56;
let tahun = null, jam = 0; // tahun bertahan saat bahasa diganti

/** Isi seksi (kontrol, batang, peristiwa); panggil pasangBalap() sesudah masuk DOM. */
export function balapHtml(deret) {
  const barisHtml = (s) => `<li class="sj-bl sj-l-${esc(s)}" data-s="${esc(s)}"><span class="sj-rk"></span><span class="sj-lik">` + ikonTek(s) + `</span><span class="sj-bl-isi"><span class="sj-bl-n"><span>${esc(tt("seri." + s))}</span><b></b></span><i></i></span></li>`;
  return `<div class="sj-balap"><div class="sj-bkontrol"><button type="button" class="sj-chip sj-main" aria-pressed="false"></button><output class="sj-thn"></output><input type="range" class="sj-geser" min="${esc(deret.tahun[0])}" max="${esc(deret.tahun.at(-1))}" step="1" aria-label="${esc(tt("balap.tahun"))}"></div><ol class="sj-bls">${Object.keys(deret.seri).map((s) => barisHtml(s)).join("")}</ol><div class="sj-bcap"></div></div>`;
}

export function pasangBalap(akar, deret, peristiwa, tglTeks) {
  clearInterval(jam); jam = 0;
  const box = akar.querySelector(".sj-balap"), q = (s) => box.querySelector(s);
  const main = q(".sj-main"), geser = q(".sj-geser"), thn = q(".sj-thn"), cap = q(".sj-bcap");
  const awal = deret.tahun[0], akhir = deret.tahun.at(-1), maks = Math.max(...Object.values(deret.seri).flat()) || 1; // skala tetap antartahun
  const baris = new Map([...box.querySelectorAll(".sj-bl")].map((li) => [li.dataset.s, li]));
  q(".sj-bls").style.height = baris.size * TINGGI + "px";

  const tampil = (y) => {
    tahun = y; geser.value = String(y); geser.setAttribute("aria-valuetext", String(y)); thn.textContent = String(y);
    urutanTahun(deret, y).forEach((r, i) => {
      const li = baris.get(r.id);
      li.style.transform = `translateY(${i * TINGGI}px)`;
      li.classList.toggle("sj-kosong", r.mw === null);
      li.querySelector(".sj-rk").textContent = r.peringkat ?? "-";
      li.querySelector("b").textContent = r.mw === null ? tt("balap.tanpa_data") : `${num(r.mw, 1)} ${tt("satuan.mw")}`;
      li.querySelector("i").style.width = r.mw === null ? "0" : (r.mw / maks) * 100 + "%";
    });
    const es = peristiwa.filter((e) => e.tahun === y);
    cap.innerHTML = `<h3>${esc(tt("balap.peristiwa", { tahun: y }))}</h3>${es.length ? `<ul>${es.map((e) => `<li><b>${esc(tglTeks(e))}</b> ${esc(L(e.judul))}</li>`).join("")}</ul>` : `<p class="jm-bantu">${esc(tt("balap.sepi"))}</p>`}`;
  };
  const tombol = () => {
    main.setAttribute("aria-pressed", String(!!jam));
    main.innerHTML = `${ikon(jam ? "tutup" : "putar", 16)}<span>${esc(tt(jam ? "balap.jeda" : "balap.putar"))}</span>`;
  };
  const jeda = () => { clearInterval(jam); jam = 0; tombol(); };

  main.addEventListener("click", () => {
    if (jam) return jeda();
    if (tahun >= akhir) tampil(awal);
    jam = setInterval(() => {
      if (!box.isConnected || tahun >= akhir) return jeda();
      tampil(tahun + 1);
      if (tahun >= akhir) jeda();
    }, 900);
    tombol();
  });
  geser.addEventListener("input", () => { jeda(); tampil(+geser.value); });
  tampil(tahun ?? akhir); tombol();
}
