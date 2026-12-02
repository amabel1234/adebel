import { allowCors } from "../_lib/http.js";

const KEY = "site:app_info";
const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const GITHUB_REPO = process.env.GITHUB_REPO || "amabel1234/nixxabl";
const GITHUB_BRANCH = process.env.GITHUB_BRANCH || "main";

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

function send(res, status, payload, contentType = "text/plain; charset=utf-8") {
  res.status(status).setHeader("Content-Type", contentType);
  res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=3600");
  return res.end(payload);
}

function contentType(path) {
  const ext = String(path).split(".").pop().toLowerCase();
  return ({ jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" })[ext] || "application/octet-stream";
}

export default async function handler(req, res) {
  allowCors(res);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "GET") return send(res, 405, "Method not allowed.");

  try {
    const id = String(req.query?.id || new URL(req.url || "", "http://localhost").searchParams.get("id") || "");
    if (!id) return send(res, 400, "ID gambar wajib diisi.");

    const raw = await redis(["get", KEY]);
    const stored = raw ? (typeof raw === "string" ? JSON.parse(raw) : raw) : {};
    let path = "";

    if (id === "icon") {
      path = stored.iconPath || "";
    } else {
      const shots = Array.isArray(stored.screenshots) ? stored.screenshots : [];
      const shot = shots.find((item) => item && item.id === id);
      path = shot?.path || "";
    }
    if (!path) return send(res, 404, "Gambar tidak ditemukan.");

    const url = `https://raw.githubusercontent.com/${GITHUB_REPO}/${GITHUB_BRANCH}/${path}`;
    const upstream = await fetch(url, {
      headers: GITHUB_TOKEN ? { Authorization: `Bearer ${GITHUB_TOKEN}` } : {},
    });
    if (!upstream.ok) return send(res, upstream.status, "Gambar tidak dapat dimuat.");

    const buffer = Buffer.from(await upstream.arrayBuffer());
    res.status(200).setHeader("Content-Type", contentType(path));
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=3600");
    return res.end(buffer);
  } catch (error) {
    console.error("app-asset:", error);
    return send(res, 500, "Gagal memuat gambar.");
  }
}
