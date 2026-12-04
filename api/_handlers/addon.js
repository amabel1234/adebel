import { getStream, normalizeQuality, searchTracks } from "../_lib/jiosaavn.js";

const MANIFEST = {
  id: "nixx-320kbps",
  name: "Nixx 320kbps",
  version: "1.0.0",
  resources: ["search", "stream"],
  settings: [
    {
      key: "quality",
      type: "select",
      default: "high",
      options: [
        { label: "High (320 kbps AAC)", value: "high" },
        { label: "Low (96 kbps Data Saver)", value: "low" },
      ],
    },
  ],
};

function sendJson(res, status, payload, cache = "public, s-maxage=86400, stale-while-revalidate=604800") {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", cache);
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.end(JSON.stringify(payload));
}

/**
 * Addon HTTP protocol used by Nixx Music:
 *   GET /api/addon/manifest.json
 *   GET /api/addon/search?q=...&quality=...
 *   GET /api/addon/stream/{id}?quality=...
 *   GET /api/addon/prewarm/{id}?quality=...
 */
export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "*");
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return;
  }
  if (req.method !== "GET" && req.method !== "HEAD") {
    return sendJson(res, 405, { error: "Method not allowed" }, "no-store");
  }

  let url;
  try {
    url = new URL(req.url || "/", "https://www.nixx.lol");
  } catch {
    return sendJson(res, 400, { error: "Bad request" }, "no-store");
  }

  const rewritten = url.searchParams.get("addonPath");
  const rawPath = rewritten != null && rewritten !== ""
    ? "/" + rewritten
    : url.pathname.replace(/^\/api\/addon/, "");
  const path = rawPath.replace(/\/+$/, "") || "/";
  const quality = normalizeQuality(url.searchParams.get("quality"));

  try {
    if (path === "/" || path === "/manifest.json" || path === "/manifest") {
      return sendJson(res, 200, MANIFEST);
    }

    if (path === "/health") {
      return sendJson(res, 200, {
        status: "ok",
        service: "nixx-320kbps",
        qualities: ["high", "low"],
        timestamp: new Date().toISOString(),
      }, "no-store");
    }

    if (path === "/search") {
      const q = url.searchParams.get("q") || url.searchParams.get("s") || "";
      if (!q.trim()) return sendJson(res, 200, { tracks: [], data: { items: [] } });
      const tracks = await searchTracks(q, quality);
      return sendJson(res, 200, { tracks, data: { items: tracks } });
    }

    const streamMatch = path.match(/^\/stream\/([^/]+)$/);
    if (streamMatch) {
      const stream = await getStream(decodeURIComponent(streamMatch[1]), quality);
      if (!stream) return sendJson(res, 404, { error: "Track not found or stream unavailable" }, "no-store");
      return sendJson(res, 200, stream);
    }

    const prewarmMatch = path.match(/^\/prewarm\/([^/]+)$/);
    if (prewarmMatch) {
      return sendJson(res, 202, {
        state: "started",
        id: decodeURIComponent(prewarmMatch[1]),
        quality,
      }, "no-store");
    }

    return sendJson(res, 404, { error: "Not found", path }, "no-store");
  } catch (error) {
    console.error("addon error", path, error);
    return sendJson(res, 500, { error: error?.message || "Addon error" }, "no-store");
  }
}
