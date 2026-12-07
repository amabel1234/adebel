import { allowCors, json } from "../_lib/http.js";

const UA_DESKTOP =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";
const UA_MOBILE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";

const FETCH_TIMEOUT = 15000;

async function fetchWithTimeout(url, options = {}, ms = FETCH_TIMEOUT) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...options, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

function hostOf(u) {
  try {
    return new URL(u).hostname.toLowerCase();
  } catch {
    return "";
  }
}

function detectPlatform(raw) {
  const host = hostOf(raw);
  if (!host) return "";
  if (/(^|\.)tiktok\.com$/.test(host)) return "tiktok";
  if (/(^|\.)youtube\.com$/.test(host) || host === "youtu.be") return "youtube";
  if (/(^|\.)instagram\.com$/.test(host)) return "instagram";
  if (/(^|\.)facebook\.com$/.test(host) || host === "fb.watch") return "facebook";
  if (/(^|\.)twitter\.com$/.test(host) || host === "x.com") return "twitter";
  return "";
}

function pick(obj, path) {
  return path.split(".").reduce((acc, key) => (acc && acc[key] != null ? acc[key] : undefined), obj);
}

function asArray(value) {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

function num(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

/** Resolve dengan hasil non-null pertama; sisanya diabaikan. */
function firstNonNull(promises) {
  return new Promise((resolve, reject) => {
    let pending = promises.length;
    let settled = false;
    if (!pending) return reject(new Error("Tidak ada sumber."));
    promises.forEach((p) => {
      Promise.resolve(p).then(
        (value) => {
          if (settled) return;
          if (value) {
            settled = true;
            resolve(value);
            return;
          }
          pending -= 1;
          if (pending === 0) {
            settled = true;
            reject(new Error("Semua sumber gagal."));
          }
        },
        () => {
          if (settled) return;
          pending -= 1;
          if (pending === 0) {
            settled = true;
            reject(new Error("Semua sumber gagal."));
          }
        }
      );
    });
  });
}

/* ---------------- TikTok ---------------- */

function parseJsonScript(html, id) {
  const re = new RegExp(`<script[^>]*id="${id}"[^>]*>([\\s\\S]*?)<\\/script>`);
  const m = html.match(re);
  if (!m) return null;
  try {
    return JSON.parse(m[1]);
  } catch {
    return null;
  }
}

async function resolveTikTokViaTikwm(url) {
  const res = await fetchWithTimeout(
    "https://tikwm.com/api/?url=" + encodeURIComponent(url) + "&hd=1",
    { headers: { Accept: "application/json" } },
    7500
  );
  if (!res.ok) throw new Error("tikwm " + res.status);
  const body = await res.json();
  const d = body && body.data;
  if (!body || body.code !== 0 || !d) throw new Error("tikwm: data kosong");

  const formats = [];
  const play = d.play || d.hdplay;
  if (play) formats.push({ label: "Video (tanpa watermark)", url: play, ext: "mp4", quality: "HD", kind: "video" });
  if (d.hdplay && d.hdplay !== play) {
    formats.push({ label: "Video HD", url: d.hdplay, ext: "mp4", quality: "HD", kind: "video" });
  }
  if (d.wmplay) formats.push({ label: "Video (dengan watermark)", url: d.wmplay, ext: "mp4", quality: "", kind: "video" });
  if (d.music) formats.push({ label: "Audio saja (MP3)", url: d.music, ext: "mp3", quality: "", kind: "audio" });
  if (!formats.length) throw new Error("tikwm: link tidak ada");

  const author = d.author && d.author.unique_id ? "@" + d.author.unique_id : "";
  return {
    platform: "tiktok",
    title: String(d.title || "").trim() || "TikTok video",
    author,
    thumbnail: d.cover || d.origin_cover || "",
    duration: num(d.duration),
    formats,
  };
}

async function resolveTikTokViaPage(url) {
  const res = await fetchWithTimeout(url, {
    headers: { "User-Agent": UA_DESKTOP, "Accept-Language": "en-US,en;q=0.9", Accept: "text/html,*/*" },
    redirect: "follow",
  }, 7500);
  if (!res.ok) throw new Error("TikTok menolak permintaan (" + res.status + ").");
  const html = await res.text();

  const uni = parseJsonScript(html, "__UNIVERSAL_DATA_FOR_REHYDRATION__");
  const scope = uni && uni.__DEFAULT_SCOPE__ ? uni.__DEFAULT_SCOPE__ : null;
  let item = scope ? pick(scope, "webapp.video-detail.itemInfo.itemStruct") : null;
  item = asArray(item)[0];

  if (!item) {
    const sigi = parseJsonScript(html, "SIGI_STATE");
    if (sigi && sigi.ItemModule) {
      const keys = Object.keys(sigi.ItemModule);
      if (keys.length) item = sigi.ItemModule[keys[0]];
    }
  }

  if (!item) throw new Error("Video TikTok tidak ditemukan. Pastikan link publik, bukan akun private.");

  const video = item.video || {};
  const play = video.playAddr || video.downloadAddr || "";
  const cover = video.cover || video.originCover || video.dynamicCover || "";
  const title = String(item.desc || "").trim() || "TikTok video";
  const author = item.author && item.author.uniqueId ? "@" + item.author.uniqueId : "";

  const formats = [];
  if (play) formats.push({ label: "Video (MP4)", url: play, ext: "mp4", quality: "HD", kind: "video" });
  if (video.downloadAddr && video.downloadAddr !== play) {
    formats.push({ label: "Video (tanpa watermark)", url: video.downloadAddr, ext: "mp4", quality: "HD", kind: "video" });
  }
  if (!formats.length) throw new Error("Link video tidak tersedia untuk video ini.");

  return {
    platform: "tiktok",
    title,
    author,
    thumbnail: cover,
    duration: num(video.duration),
    formats,
  };
}

async function resolveTikTok(url) {
  // Jalankan dua cara sekaligus; pakai yang berhasil lebih dulu.
  const [viaTikwm, viaPage] = await Promise.allSettled([
    resolveTikTokViaTikwm(url),
    resolveTikTokViaPage(url),
  ]);
  if (viaTikwm.status === "fulfilled") return viaTikwm.value;
  if (viaPage.status === "fulfilled") return viaPage.value;
  throw viaPage.reason || viaTikwm.reason || new Error("Gagal mengambil video TikTok.");
}

/* ---------------- YouTube ---------------- */

function youtubeId(raw) {
  try {
    const u = new URL(raw);
    if (u.hostname === "youtu.be") return u.pathname.slice(1).split("/")[0];
    if (u.searchParams.get("v")) return u.searchParams.get("v");
    const m = u.pathname.match(/\/(?:shorts|embed|live)\/([A-Za-z0-9_-]{6,})/);
    if (m) return m[1];
    return "";
  } catch {
    return "";
  }
}

const PIPED_INSTANCES = [
  "https://api.piped.private.coffee",
  "https://pipedapi.ducks.party",
  "https://pipedapi.kavin.rocks",
  "https://pipedapi.adminforge.de",
];

async function resolveYouTubeViaPiped(base, id) {
  try {
    const r = await fetchWithTimeout(base + "/streams/" + id, { headers: { Accept: "application/json" } }, 7500);
    if (!r.ok) return null;
    const d = await r.json();
    if (!d || d.error || !Array.isArray(d.videoStreams)) return null;

    const formats = [];
    const muxed = d.videoStreams
      .filter(
        (v) =>
          v &&
          v.url &&
          !v.videoOnly &&
          /video\/(mp4|webm)/i.test(v.mimeType || "") &&
          /^\d{3,4}p?$/i.test(String(v.quality || ""))
      )
      .sort((a, b) => (parseInt(b.quality, 10) || 0) - (parseInt(a.quality, 10) || 0));
    if (muxed.length) {
      const best = muxed[0];
      formats.push({
        label: "Video " + (best.quality || "") + " (MP4)",
        url: best.url,
        ext: "mp4",
        quality: best.quality || "",
        kind: "video",
      });
      const mid = muxed[Math.min(muxed.length - 1, 1)];
      if (mid && mid.url !== best.url) {
        formats.push({
          label: "Video " + (mid.quality || "") + " (MP4)",
          url: mid.url,
          ext: "mp4",
          quality: mid.quality || "",
          kind: "video",
        });
      }
    }
    const audio = (d.audioStreams || [])
      .filter((a) => a && a.url)
      .sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));
    if (audio.length) {
      formats.push({ label: "Audio saja (M4A)", url: audio[0].url, ext: "m4a", quality: "", kind: "audio" });
    }
    if (!formats.length) return null;

    return {
      platform: "youtube",
      title: d.title || "YouTube video",
      author: d.uploader || "",
      thumbnail: d.thumbnailUrl || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      duration: num(d.duration),
      formats,
    };
  } catch {
    return null;
  }
}

const INVIDIOUS_INSTANCES = [
  "https://inv.nadeko.net",
  "https://invidious.nerdvpn.de",
  "https://yewtu.be",
  "https://invidious.jing.rocks",
];

async function resolveYouTubeViaInvidious(base, id) {
  try {
    const r = await fetchWithTimeout(base + "/api/v1/videos/" + id, { headers: { Accept: "application/json" } }, 7500);
    if (!r.ok) return null;
    const d = await r.json();
    if (!d || !Array.isArray(d.formatStreams) || !d.formatStreams.length) return null;

    const formats = [];
    const best = d.formatStreams
      .slice()
      .sort((a, b) => (parseInt(b.resolution, 10) || 0) - (parseInt(a.resolution, 10) || 0))[0];
    if (best && best.url) {
      formats.push({ label: "Video " + (best.resolution || "") + " (MP4)", url: best.url, ext: "mp4", quality: best.resolution || "", kind: "video" });
    }
    if (!formats.length) return null;

    const thumb = Array.isArray(d.videoThumbnails) && d.videoThumbnails[0] ? d.videoThumbnails[0].url : "";
    return {
      platform: "youtube",
      title: d.title || "YouTube video",
      author: d.author || "",
      thumbnail: thumb,
      duration: num(d.lengthSeconds),
      formats,
    };
  } catch {
    return null;
  }
}

async function resolveYouTube(raw) {
  const id = youtubeId(raw);
  if (!id) throw new Error("Link YouTube tidak valid.");

  // Semua instance dicek paralel supaya tidak kena timeout Vercel.
  try {
    return await firstNonNull([
      ...PIPED_INSTANCES.map((b) => resolveYouTubeViaPiped(b, id)),
      ...INVIDIOUS_INSTANCES.map((b) => resolveYouTubeViaInvidious(b, id)),
    ]);
  } catch {
    throw new Error("YouTube sedang sulit diakses dari server. Coba lagi nanti, atau pakai link TikTok.");
  }
}

/* ---------------- Instagram / Facebook / Twitter (best effort) ---------------- */

function metaContent(html, prop) {
  const esc = prop.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re1 = new RegExp(`<meta[^>]+(?:property|name)=["']${esc}["'][^>]+content=["']([^"']+)["']`, "i");
  const re2 = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${esc}["']`, "i");
  const m = html.match(re1) || html.match(re2);
  return m ? m[1].replace(/&amp;/g, "&") : "";
}

async function resolveOpenGraph(url, platform) {
  const res = await fetchWithTimeout(url, {
    headers: { "User-Agent": UA_DESKTOP, "Accept-Language": "en-US,en;q=0.9", Accept: "text/html,*/*" },
    redirect: "follow",
  });
  if (!res.ok) throw new Error("Halaman tidak bisa dibuka (" + res.status + ").");
  const html = await res.text();

  const title = metaContent(html, "og:title") || metaContent(html, "twitter:title") || "Video";
  const thumbnail = metaContent(html, "og:image") || metaContent(html, "twitter:image");
  const videoUrl =
    metaContent(html, "og:video:secure_url") ||
    metaContent(html, "og:video:url") ||
    metaContent(html, "og:video") ||
    metaContent(html, "twitter:player:stream");

  if (!videoUrl) throw new Error("Link video tidak ditemukan. Pastikan postingan publik (bukan private).");

  return {
    platform,
    title,
    author: "",
    thumbnail,
    duration: 0,
    formats: [{ label: "Video (MP4)", url: videoUrl, ext: "mp4", quality: "", kind: "video" }],
  };
}

/* ---------------- Instagram ---------------- */

function instagramFromHtml(html) {
  const videoUrl =
    metaContent(html, "og:video:secure_url") ||
    metaContent(html, "og:video:url") ||
    metaContent(html, "og:video") ||
    metaContent(html, "twitter:player:stream");
  if (!videoUrl) return null;
  return {
    platform: "instagram",
    title: metaContent(html, "og:title") || "Instagram video",
    author: "",
    thumbnail: metaContent(html, "og:image"),
    duration: 0,
    formats: [{ label: "Video (MP4)", url: videoUrl, ext: "mp4", quality: "", kind: "video" }],
  };
}

function instagramFromJson(text) {
  const trimmed = text.trim();
  if (!trimmed.startsWith("{")) return null;
  let d;
  try {
    d = JSON.parse(trimmed);
  } catch {
    return null;
  }
  const item =
    pick(d, "items.0") ||
    pick(d, "graphql.shortcode_media") ||
    pick(d, "data.xdt_shortcode_media");
  if (!item) return null;

  const versions = Array.isArray(item.video_versions) ? item.video_versions : [];
  const candidates = versions.length ? versions : item.video_url ? [{ url: item.video_url }] : [];
  if (!candidates.length) return null;

  const best = candidates
    .slice()
    .sort((a, b) => (b.width || 0) * (b.height || 0) - (a.width || 0) * (a.height || 0))[0];
  if (!best || !best.url) return null;

  return {
    platform: "instagram",
    title: (item.caption && item.caption.text) || "Instagram video",
    author: item.user && item.user.username ? "@" + item.user.username : "",
    thumbnail:
      (item.image_versions2 &&
        item.image_versions2.candidates &&
        item.image_versions2.candidates[0] &&
        item.image_versions2.candidates[0].url) ||
      "",
    duration: num(item.video_duration),
    formats: [{ label: "Video (MP4)", url: best.url, ext: "mp4", quality: "", kind: "video" }],
  };
}

async function resolveInstagram(raw) {
  const headers = {
    "User-Agent": UA_DESKTOP,
    "Accept-Language": "en-US,en;q=0.9",
    "X-IG-App-ID": "936619743392459",
    Accept: "text/html,application/json;q=0.9,*/*;q=0.8",
    Referer: "https://www.instagram.com/",
  };

  let jsonUrl = "";
  try {
    const u = new URL(raw);
    jsonUrl = u.origin + u.pathname.replace(/\/+$/, "") + "/?__a=1&__d=dis";
  } catch {
    jsonUrl = "";
  }

  // Dua percobaan jalan paralel biar tidak kena limit waktu server.
  const [page, json] = await Promise.allSettled([
    fetchWithTimeout(raw, { headers, redirect: "follow" }, 5000).then((r) => (r.ok ? r.text() : "")),
    jsonUrl
      ? fetchWithTimeout(jsonUrl, { headers: { ...headers, Accept: "application/json" }, redirect: "follow" }, 5000).then((r) =>
          r.ok ? r.text() : ""
        )
      : Promise.resolve(""),
  ]);

  if (page.status === "fulfilled" && page.value) {
    const found = instagramFromHtml(page.value);
    if (found) return found;
  }
  if (json.status === "fulfilled" && json.value) {
    const found = instagramFromJson(json.value);
    if (found) return found;
  }

  const err = new Error(
    "Instagram membatasi akses dari server. Buka postingannya lewat tombol di bawah, lalu tekan ⋯ → Simpan (atau unduh lewat aplikasi Instagram)."
  );
  err.code = "NEEDS_MANUAL";
  throw err;
}

/* ---------------- handler ---------------- */

export default async function handler(req, res) {
  allowCors(res);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "GET" && req.method !== "POST") {
    return json(res, 405, { ok: false, message: "Method not allowed." });
  }

  let raw = "";
  if (req.method === "GET") {
    const u = new URL(req.url, "http://localhost");
    raw = String(u.searchParams.get("url") || "").trim();
  } else {
    let parsed = null;
    if (req.body && typeof req.body === "object") {
      parsed = req.body;
    } else if (typeof req.body === "string") {
      try {
        parsed = JSON.parse(req.body || "{}");
      } catch {
        parsed = null;
      }
    }
    if (!parsed) {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const bodyText = Buffer.concat(chunks).toString("utf8");
      try {
        parsed = JSON.parse(bodyText || "{}");
      } catch {
        parsed = null;
      }
    }
    raw = String((parsed && parsed.url) || "").trim();
  }

  if (!raw) return json(res, 400, { ok: false, message: "Masukkan link video dulu." });
  if (!/^https?:\/\//i.test(raw)) raw = "https://" + raw;

  const platform = detectPlatform(raw);
  if (!platform) {
    return json(res, 400, {
      ok: false,
      message: "Platform belum didukung. Coba link TikTok, YouTube, Instagram, Facebook, atau Twitter/X.",
    });
  }

  try {
    let result;
    if (platform === "tiktok") result = await resolveTikTok(raw);
    else if (platform === "youtube") result = await resolveYouTube(raw);
    else if (platform === "instagram") result = await resolveInstagram(raw);
    else result = await resolveOpenGraph(raw, platform);

    return json(res, 200, { ok: true, url: raw, ...result });
  } catch (e) {
    console.error("downloader:", platform, e && e.message);
    // Balas 200 + ok:false supaya pesan tidak diganti halaman error gateway.
    return json(res, 200, {
      ok: false,
      platform,
      code: (e && e.code) || "",
      message: (e && e.message) || "Gagal mengambil video.",
    });
  }
}
