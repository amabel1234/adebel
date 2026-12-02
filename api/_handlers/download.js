import { allowCors } from "../_lib/http.js";

const KEY = "site:app_info";
const FALLBACK = "/download/nixx-music.apk";

const redis = async (command) => {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error("Database belum dikonfigurasi.");
  const response = await fetch(`${url}/${command.map(encodeURIComponent).join("/")}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data || data.error) throw new Error(data?.error || `Redis HTTP ${response.status}`);
  return data.result;
};

function todayKey() {
  const now = new Date();
  const pad = (value) => String(value).padStart(2, "0");
  return `app:downloads:${now.getUTCFullYear()}-${pad(now.getUTCMonth() + 1)}-${pad(now.getUTCDate())}`;
}

export default async function handler(req, res) {
  allowCors(res);
  if (req.method === "OPTIONS") return res.status(204).end();

  let target = FALLBACK;

  try {
    const raw = await redis(["get", KEY]);
    const stored = raw ? (typeof raw === "string" ? JSON.parse(raw) : raw) : {};
    const url = String(stored.downloadUrl || "").trim();
    const isSelf = /^\/api\/download\/?$/i.test(url);
    if (!isSelf && (url.startsWith("/") || /^https?:\/\//i.test(url))) target = url;
  } catch {
    /* Database optional: the download must still work. */
  }

  try {
    const total = Number((await redis(["get", "app:downloads"])) || 0);
    await redis(["set", "app:downloads", String(total + 1)]);
    const day = todayKey();
    const dayCount = Number((await redis(["get", day])) || 0);
    await redis(["set", day, String(dayCount + 1)]);
  } catch {
    /* Counting is best effort and never blocks the redirect. */
  }

  res.statusCode = 302;
  res.setHeader("Location", target);
  res.setHeader("Cache-Control", "no-store");
  res.end();
}
