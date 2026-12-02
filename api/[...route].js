import announcement from "./_handlers/announcement.js";
import apkUpload from "./_handlers/apk-upload.js";
import appAsset from "./_handlers/app-asset.js";
import appInfo from "./_handlers/app-info.js";
import download from "./_handlers/download.js";
import health from "./_handlers/health.js";
import licenseValidate from "./_handlers/license/validate.js";
import licensesDelete from "./_handlers/licenses/delete.js";
import licensesIssue from "./_handlers/licenses/issue.js";
import licensesList from "./_handlers/licenses/list.js";
import obfuscate from "./_handlers/obfuscate.js";
import raw from "./_handlers/raw.js";
import robloxAccess from "./_handlers/roblox/access.js";
import role from "./_handlers/role.js";
import scripts from "./_handlers/scripts.js";
import scriptsFile from "./_handlers/scripts-file.js";

const routes = {
  "/api/announcement": announcement,
  "/api/apk-upload": apkUpload,
  "/api/app-asset": appAsset,
  "/api/app-info": appInfo,
  "/api/download": download,
  "/api/health": health,
  "/api/license/validate": licenseValidate,
  "/api/licenses/delete": licensesDelete,
  "/api/licenses/issue": licensesIssue,
  "/api/licenses/list": licensesList,
  "/api/obfuscate": obfuscate,
  "/api/raw": raw,
  "/api/roblox/access": robloxAccess,
  "/api/role": role,
  "/api/scripts": scripts,
  "/api/scripts-file": scriptsFile,
};

export default async function handler(req, res) {
  const url = (req.url || "/").split("?")[0].replace(//+$/, "") || "/";
  const fn = routes[url];
  if (fn) return fn(req, res);
  res.statusCode = 404;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify({ ok: false, message: "Not found", path: url }));
}
