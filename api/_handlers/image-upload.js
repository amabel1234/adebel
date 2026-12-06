import { put } from "@vercel/blob";
import { createHash, randomBytes } from "node:crypto";
import { allowCors, body, json } from "../_lib/http.js";

const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;
const BLOB_TOKEN = process.env.BLOB_READ_WRITE_TOKEN;
const TURNSTILE_SECRET = process.env.TURNSTILE_SECRET_KEY || "";
const SITE = (process.env.SITE_ORIGIN || "https://www.nixx.lol").replace(/\/+$/, "");

const MAX_BYTES = 2_800_000;
const MAX_BASE64 = Math.ceil(MAX_BYTES / 3) * 4 + 256;
const PER_IP_DAILY = 40;
const GLOBAL_DAILY = 800;

const TYPES = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

const EXT_BY_MIME = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

async function redis(command) {
  if (!REDIS_URL || !REDIS_TOKEN) throw new Error("Database belum dikonfigurasi.");
  const response = await fetch(`${REDIS_URL}/${command.map(encodeURIComponent).join("/")}`, {
    headers: { Authorization: `Bearer ${REDIS_TOKEN}` },
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data || data.error) throw new Error(data?.error || `Redis HTTP ${response.status}`);
  return data.result;
}

function looksLikeImage(buffer, mime) {
  if (!buffer || buffer.length < 12) return false;
  if (mime === "image/jpeg") return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (mime === "image/png") {
    return buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  }
  if (mime === "image/gif") {
    const head = buffer.subarray(0, 6).toString("ascii");
    return head === "GIF87a" || head === "GIF89a";
  }
  if (mime === "image/webp") {
    return buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP";
  }
  return false;
}

function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/\.[a-z0-9]+$/, "")
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

function randomSlug() {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  const bytes = randomBytes(7);
  let out = "";
  for (let i = 0; i < bytes.length; i += 1) out += alphabet[bytes[i] % alphabet.length];
  return out;
}

async function pickSlug(preferred, ext) {
  const base = slugify(preferred) || randomSlug();
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const name = attempt === 0 ? base : `${base}-${randomSlug().slice(0, 4)}`;
    const file = `${name}.${ext}`;
    const taken = await redis(["exists", `cdn:${file}`]);
    if (!Number(taken)) return file;
  }
  return `${randomSlug()}.${ext}`;
}

function clientIp(req) {
  const forwarded = String(req.headers["x-forwarded-for"] || "");
  const first = forwarded.split(",")[0].trim();
  return first || String(req.headers["x-real-ip"] || "unknown");
}

async function verifyTurnstile(token, ip, expectedAction) {
  if (!TURNSTILE_SECRET) return { ok: true, skipped: true };
  // Soft mode: if token missing, allow upload (don't block users when widget fails to load)
  if (!token) return { ok: true, skipped: true, reason: "missing-token" };
  try {
    const body = new URLSearchParams();
    body.set("secret", TURNSTILE_SECRET);
    body.set("response", token);
    if (ip && ip !== "unknown") body.set("remoteip", ip);
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    const data = await r.json().catch(() => null);
    if (!data || !data.success) {
      const codes = (data && data["error-codes"]) ? data["error-codes"].join(",") : "unknown";
      console.error("turnstile fail:", codes, "host=", data && data.hostname, "action=", data && data.action);
      return { ok: false, message: "Verifikasi keamanan gagal (" + codes + "). Coba lagi." };
    }
    const host = String(data.hostname || "").toLowerCase();
    if (host && !/(^|\.)nixx\.lol$/.test(host) && host !== "localhost") {
      return { ok: false, message: "Verifikasi keamanan tidak valid untuk domain ini." };
    }
    if (expectedAction && data.action && String(data.action) !== expectedAction) {
      return { ok: false, message: "Verifikasi keamanan tidak valid (action)." };
    }
    return { ok: true };
  } catch (e) {
    console.error("turnstile verify:", e);
    return { ok: false, message: "Gagal memverifikasi keamanan. Coba lagi." };
  }
}

export default async function handler(req, res) {
  allowCors(res);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return json(res, 405, { ok: false, message: "Method not allowed." });

  const origin = String(req.headers.origin || "");
  const originOk =
    !origin ||
    /^https:\/\/(www\.)?nixx\.lol$/i.test(origin) ||
    /^http:\/\/localhost(:\d+)?$/i.test(origin);
  if (!originOk) {
    return json(res, 403, { ok: false, message: "Upload hanya bisa lewat situs ini." });
  }

  if (!BLOB_TOKEN) {
    return json(res, 501, {
      ok: false,
      configured: false,
      message: "Penyimpanan gambar belum aktif. Aktifkan Vercel Blob lalu deploy ulang.",
    });
  }

  let payload;
  try {
    payload = await body(req);
  } catch {
    return json(res, 400, { ok: false, message: "Data upload tidak valid." });
  }

  const token = String(payload?.turnstileToken || req.headers["cf-turnstile-response"] || "");
  const turnstile = await verifyTurnstile(token, clientIp(req), "upload");
  if (!turnstile.ok) {
    return json(res, 403, { ok: false, message: turnstile.message || "Verifikasi keamanan gagal." });
  }

  const raw = String(payload?.imageBase64 || "");
  const match = raw.match(/^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=\s]+)$/);
  if (!match) {
    return json(res, 400, { ok: false, message: "Format gambar tidak didukung. Gunakan JPG, PNG, WEBP, atau GIF." });
  }

  const mime = match[1].toLowerCase();
  const base64 = match[2].replace(/\s+/g, "");
  if (base64.length > MAX_BASE64) {
    return json(res, 413, { ok: false, message: "Gambar terlalu besar. Maksimal 3 MB per file." });
  }

  const buffer = Buffer.from(base64, "base64");
  if (!buffer.length || buffer.length > MAX_BYTES) {
    return json(res, 413, { ok: false, message: "Gambar terlalu besar. Maksimal 3 MB per file." });
  }
  if (!looksLikeImage(buffer, mime)) {
    return json(res, 400, { ok: false, message: "File ini bukan gambar yang valid." });
  }

  const ext = EXT_BY_MIME[mime];
  const requestedDays = Number(payload?.expiresInDays);
  const days = Number.isFinite(requestedDays) && requestedDays > 0 ? Math.min(365, Math.floor(requestedDays)) : 0;
  const expiresAt = days ? new Date(Date.now() + days * 86400000).toISOString() : null;

  try {
    const day = new Date().toISOString().slice(0, 10);
    const ipHash = createHash("sha256").update(clientIp(req)).digest("hex").slice(0, 16);
    const ipKey = `cdn:rate:${day}:${ipHash}`;
    const allKey = `cdn:rate:${day}:total`;

    const ipCount = Number(await redis(["incr", ipKey]));
    if (ipCount === 1) await redis(["expire", ipKey, 172800]);
    if (ipCount > PER_IP_DAILY) {
      return json(res, 429, { ok: false, message: "Batas upload harian tercapai. Coba lagi besok." });
    }

    const allCount = Number(await redis(["incr", allKey]));
    if (allCount === 1) await redis(["expire", allKey, 172800]);
    if (allCount > GLOBAL_DAILY) {
      return json(res, 429, { ok: false, message: "Server sedang penuh. Coba lagi nanti." });
    }

    const file = await pickSlug(payload?.name, ext);
    const blob = await put(`cdn/${file}`, buffer, {
      access: "public",
      token: BLOB_TOKEN,
      addRandomSuffix: false,
      contentType: mime,
      cacheControlMaxAge: 31536000,
    });

    await redis([
      "set",
      `cdn:${file}`,
      JSON.stringify({
        url: blob.url,
        type: mime,
        size: buffer.length,
        at: new Date().toISOString(),
        expiresAt,
      }),
    ]);

    return json(res, 200, {
      ok: true,
      file,
      url: `${SITE}/${file}`,
      preview: `${SITE}/${file}`,
      size: buffer.length,
      type: mime,
      days,
      expiresAt,
    });
  } catch (error) {
    console.error("image-upload:", error);
    return json(res, 503, {
      ok: false,
      message: error?.message || "Gagal menyimpan gambar. Coba lagi sebentar.",
    });
  }
}
