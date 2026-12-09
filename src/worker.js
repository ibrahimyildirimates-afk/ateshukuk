// Ateş Hukuk — iletişim formu alıcısı.
// Statik dosyaları Cloudflare doğrudan sunar; bu betik yalnızca /api/iletisim isteklerinde çalışır.
import { EmailMessage } from "cloudflare:email";

const TO = "ibrahimyildirimates@gmail.com";
const FROM = "form@ateshukukburosu.com";
const IZINLI_KAYNAKLAR = ["https://www.ateshukukburosu.com", "https://ateshukukburosu.com"];

const temiz = (v, max) => String(v ?? "").replace(/[\r\n]+/g, " ").trim().slice(0, max);
const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });

function b64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
const satirla = (s) => s.match(/.{1,76}/g)?.join("\r\n") ?? "";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/api/iletisim") return env.ASSETS.fetch(request);
    if (request.method !== "POST") return json({ ok: false }, 405);

    const kaynak = request.headers.get("Origin");
    if (kaynak && !IZINLI_KAYNAKLAR.includes(kaynak)) return json({ ok: false }, 403);

    let d;
    try { d = await request.json(); } catch { return json({ ok: false, hata: "gecersiz" }, 400); }
    if (d.botfield) return json({ ok: true }); // bot tuzağı: sessizce kabul et

    const ad = temiz(d.name, 100);
    const tel = temiz(d.phone, 40);
    const eposta = temiz(d.email, 120);
    const mesaj = String(d.message ?? "").trim().slice(0, 5000);
    if (!ad || !tel || !mesaj || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(eposta)) return json({ ok: false, hata: "eksik" }, 400);

    const konu = `Web Sitesi Mesajı: ${ad}`;
    const govde = `Ad Soyad: ${ad}\r\nTelefon: ${tel}\r\nE-posta: ${eposta}\r\n\r\nMesaj:\r\n${mesaj}\r\n`;
    const ham = [
      `From: Web Sitesi Formu <${FROM}>`,
      `To: ${TO}`,
      `Reply-To: ${eposta}`,
      `Subject: =?UTF-8?B?${b64(konu)}?=`,
      `Date: ${new Date().toUTCString()}`,
      `Message-ID: <${crypto.randomUUID()}@ateshukukburosu.com>`,
      "MIME-Version: 1.0",
      "Content-Type: text/plain; charset=UTF-8",
      "Content-Transfer-Encoding: base64",
      "",
      satirla(b64(govde)),
      "",
    ].join("\r\n");

    try {
      await env.EMAIL.send(new EmailMessage(FROM, TO, ham));
    } catch (e) {
      return json({ ok: false, hata: "gonderilemedi" }, 502);
    }
    return json({ ok: true });
  },
};
