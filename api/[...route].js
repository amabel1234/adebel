const routes = {
  "/api/announcement": () => import("./_handlers/announcement.js"),
  "/api/apk-upload": () => import("./_handlers/apk-upload.js"),
  "/api/app-asset": () => import("./_handlers/app-asset.js"),
  "/api/app-info": () => import("./_handlers/app-info.js"),
  "/api/download": () => import("./_handlers/download.js"),
  "/api/downloader": () => import("./_handlers/downloader.js"),
  "/api/features": () => import("./_handlers/features.js"),
  "/api/health": () => import("./_handlers/health.js"),
  "/api/image": () => import("./_handlers/image.js"),
  "/api/image-upload": () => import("./_handlers/image-upload.js"),
  "/api/license/validate": () => import("./_handlers/license/validate.js"),
  "/api/licenses/delete": () => import("./_handlers/licenses/delete.js"),
  "/api/licenses/issue": () => import("./_handlers/licenses/issue.js"),
  "/api/licenses/list": () => import("./_handlers/licenses/list.js"),
  "/api/obfuscate": () => import("./_handlers/obfuscate.js"),
  "/api/raw": () => import("./_handlers/raw.js"),
  "/api/roblox/access": () => import("./_handlers/roblox/access.js"),
  "/api/role": () => import("./_handlers/role.js"),
  "/api/scripts": () => import("./_handlers/scripts.js"),
  "/api/scripts-file": () => import("./_handlers/scripts-file.js"),
  "/api/testimonials": () => import("./_handlers/testimonials.js"),
  "/api/tts": () => import("./_handlers/tts.js"),
};

export default async function handler(req, res) {
  const url = (req.url || "/").split("?")[0].replace(/\/+$/, "") || "/";

  // Streaming addon protocol (manifest / search / stream) lives under /api/addon.
  if (url === "/api/addon" || url.startsWith("/api/addon/")) {
    try {
      const mod = await import("./_handlers/addon.js");
      return await (mod.default || mod)(req, res);
    } catch (err) {
      console.error("Addon route error", url, err);
      res.statusCode = 500;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(JSON.stringify({ error: err?.message || "Addon error" }));
      return;
    }
  }

  const loader = routes[url];
  if (!loader) {
    res.statusCode = 404;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ ok: false, message: "Not found", path: url }));
    return;
  }
  try {
    const mod = await loader();
    const fn = mod.default || mod;
    return await fn(req, res);
  } catch (err) {
    console.error("API route error", url, err);
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ ok: false, message: err?.message || "Internal server error", path: url }));
  }
}
