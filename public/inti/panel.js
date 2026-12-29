/* Ukuran panel untuk satu kebutuhan harian, tanpa impor (dipakai juga radar_rumus.js di muatan awal /radar dan /investasi).
   PVOUT sudah memuat rugi inverter, kabel, dan debu, jadi eff hanya rugi di luar itu (baterai dan pengendali), pecahan. Dipakai B03, B09, C11, dan dedieselisasi. */
export const kwpPanel = (kwhHari, pvout, eff) => kwhHari / ((pvout / 365) * eff);
