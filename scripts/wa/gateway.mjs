// Gateway WhatsApp (Baileys). Hanya chat pribadi dari nomor terdaftar; lainnya diabaikan tanpa balasan.
// Env: WORKER_URL, WA_RAHASIA, opsional METI_WA_RUMAH. Langkah pasang: docs/perencanaan/BOT-WA.md.
import { join } from "node:path";
import makeWASocket, { useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } from "@whiskeysockets/baileys";
import pino from "pino";
import qrcode from "qrcode-terminal";
import { buatBot, klienWorker, normalWa, RUMAH } from "./perintah.mjs";

const { WORKER_URL, WA_RAHASIA } = process.env;
if (!WORKER_URL || !WA_RAHASIA) { console.error("WORKER_URL dan WA_RAHASIA wajib diisi"); process.exit(1); }
const log = (...a) => console.log(new Date().toISOString(), ...a);
const bot = buatBot({ tanya: klienWorker({ url: WORKER_URL, rahasia: WA_RAHASIA }), garam: WA_RAHASIA, log });
const jeda = () => new Promise((r) => setTimeout(r, 2000 + Math.random() * 3000));   // jeda kirim, mengurangi risiko blokir
let sock = null, tersambung = false;

async function sambung() {
  const { state, saveCreds } = await useMultiFileAuthState(join(RUMAH, "auth"));
  const { version } = await fetchLatestBaileysVersion();
  sock = makeWASocket({ auth: state, version, logger: pino({ level: "silent" }), markOnlineOnConnect: false });
  sock.ev.on("creds.update", saveCreds);
  sock.ev.on("connection.update", ({ connection, lastDisconnect, qr }) => {
    if (qr) qrcode.generate(qr, { small: true });
    if (connection === "open") { tersambung = true; log("tersambung"); }
    if (connection === "close") {
      tersambung = false;
      if (lastDisconnect?.error?.output?.statusCode === DisconnectReason.loggedOut) { log("sesi keluar; hapus folder auth lalu pindai ulang"); process.exit(1); }
      setTimeout(() => sambung().catch((e) => { log("sambung gagal", e.message); process.exit(1); }), 5000);
    }
  });
  sock.ev.on("messages.upsert", async ({ messages, type }) => {
    if (type !== "notify") return;   // riwayat lama tidak dijawab
    for (const m of messages) {
      const jid = [m.key.remoteJidAlt, m.key.senderPn, m.key.remoteJid].find((j) => j?.endsWith("@s.whatsapp.net"));
      if (m.key.fromMe || !jid || m.key.remoteJid?.endsWith("@g.us")) continue;
      try {
        const balasan = await bot.jawab(normalWa(jid), m.message?.conversation || m.message?.extendedTextMessage?.text);
        if (balasan) { await jeda(); await sock.sendMessage(m.key.remoteJid, { text: balasan }); }
      } catch (e) { log("pesan gagal", e.message); }
    }
  });
}

await sambung();
setInterval(() => {
  if (!tersambung) return;
  const kirim = async (n, teks) => { await jeda(); await sock.sendMessage(n + "@s.whatsapp.net", { text: teks }); };
  bot.kirimRingkasan(kirim).catch((e) => log("ringkasan gagal", e.message));
  bot.kirimPengumuman(kirim).catch((e) => log("pengumuman gagal", e.message));
  bot.kirimPengingat(kirim).catch((e) => log("pengingat gagal", e.message));
  bot.kirimPengingatAcara(kirim).catch((e) => log("pengingat acara gagal", e.message));
}, 15 * 60 * 1000);
