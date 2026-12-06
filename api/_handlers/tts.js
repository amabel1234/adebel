import { allowCors } from "../_lib/http.js";

const MAX_CHARS = 280;
const ALLOWED = new Set([
  "id","en","en-us","en-gb","en-au","ja","ko","zh-cn","zh-tw",
  "ar","fr","de","es","pt","ru","it","nl","tr","hi","th","vi",
  "ms","fil","jv","su","sv","pl","uk"
]);

function chunkText(text, maxLen) {
  const parts = [];
  let rest = String(text || "").trim().replace(/\s+/g, " ");
  while (rest.length > maxLen) {
    let cut = rest.lastIndexOf(" ", maxLen);
    if (cut < 40) cut = maxLen;
    parts.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) parts.push(rest);
  return parts;
}

export default async function handler(req, res) {
  allowCors(res);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "GET" && req.method !== "POST") {
    res.statusCode = 405;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    return res.end(JSON.stringify({ ok: false, message: "Method not allowed" }));
  }

  try {
    const url = new URL(req.url, "http://localhost");
    let text = url.searchParams.get("text") || "";
    let lang = (url.searchParams.get("lang") || "id").toLowerCase().trim();

    if (req.method === "POST") {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const raw = Buffer.concat(chunks).toString("utf8");
      if (raw) {
        try {
          const body = JSON.parse(raw);
          if (body.text) text = body.text;
          if (body.lang) lang = String(body.lang).toLowerCase().trim();
        } catch {}
      }
    }

    text = String(text || "").trim();
    if (!text) {
      res.statusCode = 400;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      return res.end(JSON.stringify({ ok: false, message: "Teks kosong." }));
    }
    if (text.length > 1500) text = text.slice(0, 1500);
    if (!ALLOWED.has(lang)) lang = "id";

    const parts = chunkText(text, MAX_CHARS);
    const buffers = [];

    for (const part of parts) {
      const q = encodeURIComponent(part);
      const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${encodeURIComponent(lang)}&client=tw-ob&q=${q}`;
      const r = await fetch(ttsUrl, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
          "Accept": "*/*",
        },
      });
      if (!r.ok) {
        throw new Error(`TTS gagal (${r.status}). Coba bahasa lain atau teks lebih pendek.`);
      }
      const ab = await r.arrayBuffer();
      buffers.push(Buffer.from(ab));
    }

    const audio = Buffer.concat(buffers);
    res.statusCode = 200;
    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Content-Length", String(audio.length));
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Disposition", `inline; filename="nixx-speech-${lang}.mp3"`);
    return res.end(audio);
  } catch (e) {
    console.error("tts:", e);
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    return res.end(JSON.stringify({ ok: false, message: e.message || "Gagal membuat suara." }));
  }
}
