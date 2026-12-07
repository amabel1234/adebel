import { allowCors, body, json } from "../_lib/http.js";
import { requireRole } from "../_lib/auth.js";

const KEY = "site:features";
const MAX_ITEMS = 12;

const ICONS = ["image", "music", "code", "plus", "star", "download", "chat", "game", "video", "shop", "link"];

const DEFAULTS = [
  { id: "feat-cdn", title: "Nixx CDN", tag: "BARU", desc: "Upload gambar, langsung dapat link pendek nixx.lol.", href: "/cdn", cta: "Buka upload", icon: "image", soon: false },
  { id: "feat-music", title: "Nixx Music", tag: "GRATIS", desc: "Pemutar musik Android dengan lirik sinkron dan mode offline.", href: "/nixmusic", cta: "Lihat aplikasi", icon: "music", soon: false },
  { id: "feat-obfuscator", title: "Lua Obfuscator", tag: "TOOL", desc: "Rapikan dan lindungi source Lua langsung di browser.", href: "#nixx-lua-obfuscator", cta: "Buka tool", icon: "code", soon: false },
  { id: "feat-convert", title: "Konverter MP4 \u2194 MP3", tag: "TOOL", desc: "Ubah video jadi MP3 atau bikin MP4 dari audio, langsung di HP.", href: "/convert", cta: "Buka tool", icon: "video", soon: false },
  { id: "feat-downloader", title: "Downloader Video", tag: "BARU", desc: "Unduh video TikTok, YouTube, Instagram, Facebook, dan Twitter/X dari link.", href: "/downloader", cta: "Buka tool", icon: "download", soon: false },
  { id: "feat-speech", title: "Speech Tool", tag: "TOOL", desc: "Ubah teks jadi suara (TTS) atau suara jadi teks (STT), langsung di browser.", href: "/speech", cta: "Buka tool", icon: "video", soon: false },
];

const redis = async (command) => {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error("Database belum dikonfigurasi.");
  const r = await fetch(`${url}/${command.map(encodeURIComponent).join("/")}`, { headers: { Authorization: `Bearer ${token}` } });
  const d = await r.json().catch(() => null);
  if (!r.ok || !d || d.error) throw new Error(d?.error || `Redis HTTP ${r.status}`);
  return d.result;
};

const clean = (value, max) => String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const cleanSafe = (value, max) => String(value ?? "").trim().slice(0, max);

function cleanHref(value) {
  const href = cleanSafe(value, 400);
  if (!href) return "#";
  if (/^https?:\/\//i.test(href)) return href;
  if (/^mailto:/i.test(href)) return href;
  if (href.startsWith("/") || href.startsWith("#")) return href;
  return "#";
}

function normalizeItem(item, index) {
  const raw = item && typeof item === "object" ? item : {};
  const title = clean(raw.title, 40);
  if (!title) return null;
  const icon = ICONS.includes(raw.icon) ? raw.icon : "star";
  return {
    id: clean(raw.id, 40).replace(/[^a-zA-Z0-9_-]/g, "") || `f_${index}_${Date.now().toString(36)}`,
    title,
    tag: clean(raw.tag, 16),
    desc: clean(raw.desc, 170),
    href: cleanHref(raw.href),
    cta: clean(raw.cta, 32),
    icon,
    soon: Boolean(raw.soon),
  };
}

function normalizeList(items) {
  const source = Array.isArray(items) ? items : [];
  const seen = new Set();
  const out = [];
  source.forEach((item, index) => {
    const next = normalizeItem(item, index);
    if (!next) return;
    let id = next.id;
    while (seen.has(id)) id = `${id}_${Math.random().toString(36).slice(2, 6)}`;
    seen.add(id);
    out.push({ ...next, id });
  });
  return out.slice(0, MAX_ITEMS);
}

async function readFeatures() {
  const raw = await redis(["get", KEY]);
  if (!raw) return { features: DEFAULTS, updatedAt: "" };
  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    const items = normalizeList(parsed?.features ?? parsed).filter((item) => item.id !== "feat-slot");
    return { features: items.length ? items : DEFAULTS, updatedAt: parsed?.updatedAt || "" };
  } catch {
    return { features: DEFAULTS, updatedAt: "" };
  }
}

export default async function handler(req, res) {
  allowCors(res);
  if (req.method === "OPTIONS") return res.status(204).end();
  try {
    if (req.method === "GET") {
      const data = await readFeatures();
      res.setHeader("Cache-Control", "public, s-maxage=30, stale-while-revalidate=120");
      return json(res, 200, { ok: true, ...data });
    }

    if (!requireRole(req, ["admin"])) {
      return json(res, 403, { message: "Pusat Fitur hanya bisa diubah Admin." });
    }

    if (["PUT", "POST"].includes(req.method)) {
      const data = await body(req);
      const features = normalizeList(data.features);
      if (!features.length) return json(res, 400, { message: "Minimal satu fitur dengan judul." });
      const payload = { features, updatedAt: new Date().toISOString() };
      await redis(["set", KEY, JSON.stringify(payload)]);
      return json(res, 200, { ok: true, ...payload });
    }

    return json(res, 405, { message: "Method not allowed." });
  } catch (e) {
    console.error("features:", e);
    return json(res, 500, { message: e.message || "Gagal mengelola pusat fitur." });
  }
}
