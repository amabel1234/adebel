import { allowCors, body, json } from "../_lib/http.js";
import { requireRole } from "../_lib/auth.js";

const KEY = "site:app_info";
const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;
const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const GITHUB_REPO = process.env.GITHUB_REPO || "amabel1234/nixxabl";
const GITHUB_BRANCH = process.env.GITHUB_BRANCH || "main";

const MAX_IMAGE_DATA = 2_200_000;
const IMAGE_DATA_URL = /^data:image\/(?:jpeg|jpg|png|webp);base64,/i;
const MAX_SCREENSHOTS = 8;

export const DEFAULT_APP_INFO = {
  name: "Nixx Music",
  version: "5.3.3",
  sizeMb: 36.3,
  minAndroid: "10",
  downloadUrl: "/api/download",
  iconUrl: "/assets/app/icon.png",
  changelog: [
    "Teks pencarian kini bertuliskan Nixx Music.",
    "Kartu Akun: masuk dengan Gmail, YouTube Music, atau mode tamu.",
    "Edit Profil ala Spotify: foto, nama tampilan, username, dan bio.",
    "Notifikasi Telegram premium di Panel Owner: test koneksi, toggle event, dan log.",
    "Build slim: APK jauh lebih kecil dan lebih cepat dibuka.",
    "Identitas baru Nixx Music di seluruh tampilan.",
    "Masuk dengan Gmail atau mode tamu.",
    "Panel owner: pengumuman, statistik, notifikasi Telegram.",
    "Perbaikan lirik sinkron dan tampilan baris aktif.",
  ],
  screenshots: [
    { id: "default-1", caption: "Beranda", note: "Musik siap diputar", url: "/assets/app/screens/screen-1.jpg?v=20261205c" },
    { id: "default-2", caption: "Lirik", note: "Ikut jalan bareng lagu", url: "/assets/app/screens/screen-2.jpg?v=20261205c" },
    { id: "default-3", caption: "Antrean", note: "Atur lagu berikutnya", url: "/assets/app/screens/screen-3.jpg?v=20261205c" },
    { id: "default-4", caption: "Menu lagu", note: "Unduh, mix, dan lainnya", url: "/assets/app/screens/screen-4.jpg?v=20261205c" },
  ],
  updatedAt: null,
};

const redis = async (command) => {
  if (!REDIS_URL || !REDIS_TOKEN) throw new Error("Database belum dikonfigurasi.");
  const response = await fetch(`${REDIS_URL}/${command.map(encodeURIComponent).join("/")}`, {
    headers: { Authorization: `Bearer ${REDIS_TOKEN}` },
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data || data.error) throw new Error(data?.error || `Redis HTTP ${response.status}`);
  return data.result;
};

async function github(path, options = {}) {
  if (!GITHUB_TOKEN) throw new Error("GITHUB_TOKEN belum diset di Vercel.");
  const response = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/contents/${path}`, {
    ...options,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${GITHUB_TOKEN}`,
      "X-GitHub-Api-Version": "2022-11-28",
      ...(options.headers || {}),
    },
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.message || `GitHub HTTP ${response.status}`);
  return data;
}

async function uploadToGithub(path, base64, message) {
  let sha;
  try {
    sha = (await github(path)).sha;
  } catch (_) {
    /* file baru */
  }
  const payload = { message, content: base64, branch: GITHUB_BRANCH };
  if (sha) payload.sha = sha;
  return github(path, { method: "PUT", body: JSON.stringify(payload) });
}

function safeName(name, fallback) {
  const clean = String(name || fallback)
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return clean || fallback;
}

function parseDataUrl(value) {
  const match = String(value || "").match(/^data:[^;]+;base64,(.+)$/i);
  return match ? match[1] : "";
}

function todayKey() {
  const now = new Date();
  const pad = (value) => String(value).padStart(2, "0");
  return `app:downloads:${now.getUTCFullYear()}-${pad(now.getUTCMonth() + 1)}-${pad(now.getUTCDate())}`;
}

function cleanString(value, max = 300) {
  return String(value ?? "").trim().slice(0, max);
}

function publicScreenshot(shot) {
  return {
    id: shot.id,
    caption: shot.caption || "",
    note: shot.note || "",
    url: shot.url || (shot.path ? `/api/app-asset?id=${encodeURIComponent(shot.id)}` : ""),
  };
}

function publicInfo(stored) {
  const merged = { ...DEFAULT_APP_INFO, ...(stored || {}) };
  /* ukuran lama (29,9 / 59,8 / 63 MB) ikut diperbarui ke ukuran APK sekarang */
  if ([29.9, 59.8, 63, 36.2, 36.3].includes(Number(merged.sizeMb))) merged.sizeMb = DEFAULT_APP_INFO.sizeMb;
  /* versi lama tetap tampil kalau data CMS belum diperbarui */
  if (["5.3.0", "5.3.1", "5.3.2"].includes(String(merged.version))) {
    merged.version = DEFAULT_APP_INFO.version;
    merged.changelog = DEFAULT_APP_INFO.changelog;
  }
  const shots = Array.isArray(merged.screenshots) ? merged.screenshots : [];
  return {
    ...merged,
    iconUrl: merged.iconPath ? "/api/app-asset?id=icon" : (merged.iconUrl || DEFAULT_APP_INFO.iconUrl),
    screenshots: shots.filter((shot) => shot && (shot.path || shot.url)).map(publicScreenshot),
  };
}

function sanitize(input, existing) {
  const has = (key) => Object.prototype.hasOwnProperty.call(input, key);
  const size = Number(has("sizeMb") ? input.sizeMb : existing.sizeMb);
  const url = cleanString(has("downloadUrl") ? input.downloadUrl : existing.downloadUrl, 300);
  const changelog = Array.isArray(input.changelog)
    ? input.changelog.map((line) => cleanString(line, 220)).filter(Boolean).slice(0, 12)
    : existing.changelog;

  return {
    ...existing,
    name: "Nixx Music",
    version: cleanString(has("version") ? input.version : existing.version, 24) || DEFAULT_APP_INFO.version,
    sizeMb: Number.isFinite(size) && size > 0 && size < 500 ? Math.round(size * 10) / 10 : DEFAULT_APP_INFO.sizeMb,
    minAndroid: cleanString(has("minAndroid") ? input.minAndroid : existing.minAndroid, 12) || DEFAULT_APP_INFO.minAndroid,
    downloadUrl: (url.startsWith("/") || /^https?:\/\//i.test(url)) ? url : DEFAULT_APP_INFO.downloadUrl,
    changelog: changelog && changelog.length ? changelog : DEFAULT_APP_INFO.changelog,
    updatedAt: new Date().toISOString(),
  };
}

export default async function handler(req, res) {
  allowCors(res);
  if (req.method === "OPTIONS") return res.status(204).end();

  try {
    if (req.method === "GET") {
      const raw = await redis(["get", KEY]).catch(() => null);
      const stored = raw ? (typeof raw === "string" ? JSON.parse(raw) : raw) : {};
      const total = await redis(["get", "app:downloads"]).catch(() => null);
      const today = await redis(["get", todayKey()]).catch(() => null);
      return json(res, 200, {
        ok: true,
        app: publicInfo(stored),
        downloads: Number(total || 0),
        downloadsToday: Number(today || 0),
      });
    }

    if (!["POST", "PUT"].includes(req.method)) {
      return json(res, 405, { ok: false, message: "Method not allowed." });
    }
    if (!requireRole(req, ["admin"])) {
      return json(res, 403, { ok: false, message: "Hanya admin yang bisa mengubah info aplikasi." });
    }

    const data = await body(req);
    const raw = await redis(["get", KEY]).catch(() => null);
    const existing = raw ? (typeof raw === "string" ? JSON.parse(raw) : raw) : {};
    const app = sanitize(data, existing);
    let shots = Array.isArray(app.screenshots) ? app.screenshots.slice() : [];

    /* ---- hapus screenshot ---- */
    if (data.removeScreenshot) {
      shots = shots.filter((shot) => shot.id !== String(data.removeScreenshot));
    }

    /* ---- tambah / ganti screenshot ---- */
    if (data.screenshot && data.screenshot.imageBase64) {
      const image = String(data.screenshot.imageBase64);
      if (image.length > MAX_IMAGE_DATA) {
        return json(res, 413, { ok: false, message: "Gambar terlalu besar (maks ±1,6 MB)." });
      }
      if (!IMAGE_DATA_URL.test(image)) {
        return json(res, 400, { ok: false, message: "Format gambar harus JPG, PNG, atau WebP." });
      }
      const id = cleanString(data.screenshot.id, 40) || `shot-${Date.now()}`;
      const name = safeName(data.screenshot.imageName, "screen.jpg");
      const path = `assets/app/screenshots/${id}-${name}`;
      await uploadToGithub(path, parseDataUrl(image), `Nixx Music: update screenshot ${id}`);
      const entry = {
        id,
        path,
        caption: cleanString(data.screenshot.caption, 40),
        note: cleanString(data.screenshot.note, 60),
      };
      const index = shots.findIndex((shot) => shot.id === id);
      if (index >= 0) shots[index] = { ...shots[index], ...entry };
      else shots.push(entry);
      if (shots.length > MAX_SCREENSHOTS) shots = shots.slice(0, MAX_SCREENSHOTS);
    }

    /* ---- ikon aplikasi ---- */
    if (data.icon && data.icon.imageBase64) {
      const image = String(data.icon.imageBase64);
      if (image.length > MAX_IMAGE_DATA) {
        return json(res, 413, { ok: false, message: "Ikon terlalu besar (maks ±1,6 MB)." });
      }
      if (!IMAGE_DATA_URL.test(image)) {
        return json(res, 400, { ok: false, message: "Format ikon harus JPG, PNG, atau WebP." });
      }
      const name = safeName(data.icon.imageName, "icon.png");
      const path = `assets/app/icon-${Date.now()}-${name}`;
      await uploadToGithub(path, parseDataUrl(image), "Nixx Music: update icon");
      app.iconPath = path;
    }

    if (data.resetIcon) {
      delete app.iconPath;
    }

    app.screenshots = shots;
    await redis(["set", KEY, JSON.stringify(app)]);

    return json(res, 200, { ok: true, app: publicInfo(app) });
  } catch (error) {
    console.error("app-info:", error);
    return json(res, 500, { ok: false, message: error.message || "Gagal memuat info aplikasi." });
  }
}
