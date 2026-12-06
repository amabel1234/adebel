import { allowCors } from "../_lib/http.js";

const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;
const FILE_PATTERN = /^[a-z0-9-]{2,60}\.(?:jpg|jpeg|png|webp|gif)$/;

async function redis(command) {
  if (!REDIS_URL || !REDIS_TOKEN) throw new Error("Database belum dikonfigurasi.");
  const response = await fetch(`${REDIS_URL}/${command.map(encodeURIComponent).join("/")}`, {
    headers: { Authorization: `Bearer ${REDIS_TOKEN}` },
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data || data.error) throw new Error(data?.error || `Redis HTTP ${response.status}`);
  return data.result;
}

function done(res, status, message) {
  res.status(status).setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  return res.end(message);
}

export default async function handler(req, res) {
  allowCors(res);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "GET" && req.method !== "HEAD") return done(res, 405, "Method not allowed.");

  const file = String(req.query?.file || "").toLowerCase();
  if (!FILE_PATTERN.test(file)) return done(res, 404, "Gambar tidak ditemukan.");

  try {
    const raw = await redis(["get", `cdn:${file}`]);
    if (!raw) return done(res, 404, "Gambar tidak ditemukan.");

    const meta = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!meta?.url) return done(res, 404, "Gambar tidak ditemukan.");

    const upstream = await fetch(meta.url, { headers: { Accept: "image/*" } });
    if (!upstream.ok) return done(res, 404, "Gambar tidak dapat dimuat.");

    const buffer = Buffer.from(await upstream.arrayBuffer());

    res.status(200);
    res.setHeader("Content-Type", meta.type || "application/octet-stream");
    res.setHeader("Content-Length", String(buffer.length));
    res.setHeader("Content-Disposition", "inline");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "public, max-age=31536000, s-maxage=31536000, immutable");
    if (req.method === "HEAD") return res.end();
    return res.end(buffer);
  } catch (error) {
    console.error("image:", error);
    return done(res, 503, "Gambar sedang tidak tersedia.");
  }
}
