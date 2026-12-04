import handler from "../_handlers/addon.js";

// Vercel needs a concrete catch-all under /api/addon so requests such as
// /api/addon/search and /api/addon/stream/{id} reach the addon handler.
export default handler;
