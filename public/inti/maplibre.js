/* Pemuat MapLibre bersama (berkas lokal /vendor/maplibre), satu-satunya jalur muat peta.
   muatMapLibre(wadah) menunggu wadah mendekati layar dulu; tanpa wadah langsung memuat (halaman yang petanya di layar pertama).
   Di ponsel ambangnya tepi layar: peta tepat di bawah layar pertama (mis. /berita) tidak ikut terunduh oleh yang tidak menggulir (sekitar 345 KB).
   Sekali muat per halaman; gagal = janji dibuang supaya bisa dicoba lagi. Teks bawaan pustaka diganti kamus (peta.gl.*). */
import { t } from "/i18n.js";
import { saatDekat } from "/inti/umum.js";

const TEKS = {
  "CooperativeGesturesHandler.MacHelpText": "gulir_mac", "CooperativeGesturesHandler.WindowsHelpText": "gulir_win", "CooperativeGesturesHandler.MobileHelpText": "dua_jari",
  "NavigationControl.ZoomIn": "besar", "NavigationControl.ZoomOut": "kecil", "NavigationControl.ResetBearing": "utara", "AttributionControl.ToggleAttribution": "sumber",
  "Popup.Close": "tutup", "Map.Title": "peta", "Marker.Title": "penanda", "FullscreenControl.Enter": "penuh", "FullscreenControl.Exit": "penuh_keluar",
  "GeolocateControl.FindMyLocation": "lokasi", "GeolocateControl.LocationNotAvailable": "lokasi_tidak",
};
function pasangTeks() {
  const Asli = globalThis.maplibregl.Map;
  const locale = Object.fromEntries(Object.entries(TEKS).map(([k, v]) => [k, t("peta.gl." + v)]));
  globalThis.maplibregl.Map = class extends Asli { constructor(o) { super({ ...o, locale: { ...locale, ...o.locale } }); } };
}

let pustaka = null;
export function muatMapLibre(wadah) {
  if (globalThis.maplibregl) return Promise.resolve();
  if (wadah) return new Promise((ok) => saatDekat(wadah, ok, { jarak: innerWidth < 768 ? 0 : 150 })).then(() => muatMapLibre());
  return pustaka ??= new Promise((ok, gagal) => {
    const c = document.createElement("link"); c.rel = "stylesheet"; c.href = "/vendor/maplibre/maplibre-gl.css"; document.head.append(c);
    const s = document.createElement("script"); s.src = "/vendor/maplibre/maplibre-gl.js"; s.onload = () => { pasangTeks(); ok(); }; s.onerror = () => gagal(new Error("Pustaka peta tidak bisa dimuat.")); document.head.append(s);
  }).catch(e => { pustaka = null; throw e; });
}
