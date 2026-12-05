import { allowCors, body, json } from "../_lib/http.js";
import { requireRole } from "../_lib/auth.js";

const KEY = "site:testimonials";
const MAX_ITEMS = 60;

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
const clampRating = (value) => {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return 5;
  return Math.min(5, Math.max(1, n));
};

async function readList() {
  const raw = await redis(["get", KEY]);
  if (!raw) return [];
  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const newId = () => `t_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export default async function handler(req, res) {
  allowCors(res);
  if (req.method === "OPTIONS") return res.status(204).end();
  try {
    if (req.method === "GET") {
      const testimonials = await readList();
      return json(res, 200, { testimonials });
    }

    if (!requireRole(req, ["admin"])) {
      return json(res, 403, { message: "Testimoni hanya bisa diubah Admin." });
    }

    if (req.method === "POST") {
      const data = await body(req);
      const name = clean(data.name, 40);
      const message = clean(data.message, 400);
      if (!name) return json(res, 400, { message: "Nama wajib diisi." });
      if (!message) return json(res, 400, { message: "Isi testimoni wajib diisi." });
      const list = await readList();
      const item = {
        id: newId(),
        name,
        role: clean(data.role, 40) || "Pembeli Nixx",
        message,
        rating: clampRating(data.rating),
        createdAt: new Date().toISOString(),
      };
      const next = [item, ...list].slice(0, MAX_ITEMS);
      await redis(["set", KEY, JSON.stringify(next)]);
      return json(res, 200, { ok: true, testimonial: item, testimonials: next });
    }

    if (req.method === "PUT") {
      const data = await body(req);
      const id = String(data.id || "").trim();
      if (!id) return json(res, 400, { message: "ID testimoni wajib diisi." });
      const list = await readList();
      const index = list.findIndex((item) => item.id === id);
      if (index < 0) return json(res, 404, { message: "Testimoni tidak ditemukan." });
      const name = clean(data.name, 40);
      const message = clean(data.message, 400);
      if (!name) return json(res, 400, { message: "Nama wajib diisi." });
      if (!message) return json(res, 400, { message: "Isi testimoni wajib diisi." });
      list[index] = {
        ...list[index],
        name,
        role: clean(data.role, 40) || "Pembeli Nixx",
        message,
        rating: clampRating(data.rating),
        updatedAt: new Date().toISOString(),
      };
      await redis(["set", KEY, JSON.stringify(list)]);
      return json(res, 200, { ok: true, testimonial: list[index], testimonials: list });
    }

    if (req.method === "DELETE") {
      const data = await body(req);
      const id = String(data.id || req.query?.id || "").trim();
      if (!id) return json(res, 400, { message: "ID testimoni wajib diisi." });
      const list = await readList();
      const next = list.filter((item) => item.id !== id);
      if (next.length === list.length) return json(res, 404, { message: "Testimoni tidak ditemukan." });
      await redis(["set", KEY, JSON.stringify(next)]);
      return json(res, 200, { ok: true, testimonials: next });
    }

    return json(res, 405, { message: "Method not allowed." });
  } catch (e) {
    console.error("testimonials:", e);
    return json(res, 500, { message: e.message || "Gagal mengelola testimoni." });
  }
}
