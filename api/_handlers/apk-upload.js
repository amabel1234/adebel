import { handleUpload } from "@vercel/blob/client";
import { allowCors, json } from "../_lib/http.js";
import { requireRole } from "../_lib/auth.js";

export default async function handler(req, res) {
  allowCors(res);
  if (req.method === "OPTIONS") return res.status(204).end();

  if (req.method === "GET") {
    return json(res, 200, {
      ok: true,
      configured: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
      message: process.env.BLOB_READ_WRITE_TOKEN
        ? "Upload APK siap dipakai."
        : "Vercel Blob belum aktif. Buka dashboard Vercel → Storage → Create Database → Blob, lalu deploy ulang.",
    });
  }

  if (req.method !== "POST") {
    return json(res, 405, { ok: false, message: "Method not allowed." });
  }

  if (!requireRole(req, ["admin"])) {
    return json(res, 403, { ok: false, message: "Hanya admin yang bisa mengunggah APK." });
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return json(res, 501, {
      ok: false,
      configured: false,
      message: "Upload APK butuh Vercel Blob. Aktifkan di dashboard Vercel (Storage → Blob), lalu deploy ulang. Sementara itu kamu masih bisa mengisi Link unduhan manual.",
    });
  }

  try {
    const result = await handleUpload({
      body: typeof req.body === "string" ? req.body : JSON.stringify(req.body || {}),
      request: req,
      onBeforeGenerateToken: async () => ({
        allowedContentTypes: ["application/vnd.android.package-archive", "application/octet-stream"],
        maximumSizeInBytes: 200 * 1024 * 1024,
        addRandomSuffix: false,
      }),
      onUploadCompleted: async () => {
        /* Info unduhan diperbarui oleh panel setelah upload selesai. */
      },
    });
    return json(res, 200, result);
  } catch (error) {
    console.error("apk-upload:", error);
    return json(res, 500, { ok: false, message: error.message || "Gagal menyiapkan upload APK." });
  }
}
