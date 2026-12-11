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
    const iletisim = temiz(d.contact ?? d.phone ?? d.email, 160);
    const alan = temiz(d.area, 100);
    const mesaj = String(d.summary ?? d.message ?? "").trim().slice(0, 5000);
    if (!ad || !iletisim || !mesaj) return json({ ok: false, hata: "eksik" }, 400);
    const eposta = (iletisim.match(/[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+/) || [""])[0];

    const konu = `Ön Değerlendirme Talebi: ${ad}`;
    const govde = `Ad Soyad: ${ad}\r\nTelefon / E-posta: ${iletisim}\r\nUyuşmazlık Alanı: ${alan || "-"}\r\n\r\nSüreç Özeti:\r\n${mesaj}\r\n`;
    const ham = [
      `From: Web Sitesi Formu <${FROM}>`,
      `To: ${TO}`,
      ...(eposta ? [`Reply-To: ${eposta}`] : []),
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
