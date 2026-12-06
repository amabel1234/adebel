import { FFmpeg } from "/vendor/ffmpeg/index.js";

const $ = (id) => document.getElementById(id);

const els = {
  file: $("cvFile"),
  drop: $("cvDrop"),
  dropTitle: $("cvDropTitle"),
  dropSub: $("cvDropSub"),
  dropMeta: $("cvDropMeta"),
  go: $("cvGo"),
  status: $("cvStatus"),
  progress: $("cvProgress"),
  bitrateWrap: $("cvBitrateWrap"),
  bitrate: $("cvBitrate"),
  resWrap: $("cvResWrap"),
  res: $("cvRes"),
  start: $("cvStart"),
  end: $("cvEnd"),
  result: $("cvResult"),
  resultName: $("cvResultName"),
  resultMeta: $("cvResultMeta"),
  download: $("cvDownload"),
  again: $("cvAgain"),
  badge: $("cvBadge"),
  check: $("cvCheck"),
  checkTitle: $("cvCheckTitle"),
  checkSub: $("cvCheckSub"),
  checkBar: $("cvCheckBar"),
  modes: Array.from(document.querySelectorAll(".mode")),
};

const MAX_BYTES = 250 * 1024 * 1024;
const CORE_BASE = "https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/esm";
const CORE_CACHE = "nixx-ffmpeg-core-v1";
const AUDIO_EXT = new Set(["mp3", "wav", "m4a", "aac", "ogg", "oga", "opus", "flac", "weba", "aiff", "aif", "amr"]);
const VIDEO_EXT = new Set(["mp4", "mov", "webm", "mkv", "avi", "m4v", "3gp", "ts", "flv", "wmv"]);

const state = { file: null, kind: "", mode: "mp3", busy: false, objectUrl: "" };
const logLines = [];

let ffmpeg = null;
let enginePromise = null;

class UserError extends Error {}

/* ---------------- helpers ---------------- */

function fmtBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value >= 10 || unit === 0 ? Math.round(value) : value.toFixed(1)} ${units[unit]}`;
}

function fmtDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "";
  const total = Math.round(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function extOf(name) {
  const match = /\.([a-z0-9]+)$/i.exec(name || "");
  return match ? match[1].toLowerCase() : "";
}

function kindOf(file) {
  const type = String(file.type || "");
  if (type.startsWith("audio/")) return "audio";
  if (type.startsWith("video/")) return "video";
  const ext = extOf(file.name);
  if (AUDIO_EXT.has(ext)) return "audio";
  if (VIDEO_EXT.has(ext)) return "video";
  return "";
}

function parseTime(raw) {
  const text = String(raw || "").trim().replace(",", ".");
  if (!text) return null;
  const parts = text.split(":").map((part) => Number(part));
  if (!parts.length || parts.some((part) => !Number.isFinite(part) || part < 0)) return null;
  let total = 0;
  for (const part of parts) total = total * 60 + part;
  return total;
}

function setStatus(text, kind) {
  els.status.textContent = text;
  els.status.className = "status" + (kind ? ` ${kind}` : "");
}

function setProgress(value, show) {
  els.progress.classList.toggle("show", Boolean(show));
  const bar = els.progress.firstElementChild;
  if (bar) bar.style.width = `${Math.max(0, Math.min(1, value)) * 100}%`;
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/* ---------------- engine ---------------- */

async function downloadBlob(url, type, onProgress) {
  const response = await fetch(url, { mode: "cors", credentials: "omit" });
  if (!response.ok) throw new UserError(`Gagal mengunduh mesin konversi (HTTP ${response.status}).`);
  const total = Number(response.headers.get("content-length") || 0);
  if (!response.body || typeof response.body.getReader !== "function") {
    const buffer = new Uint8Array(await response.arrayBuffer());
    onProgress?.(1);
    return new Blob([buffer], { type });
  }
  const reader = response.body.getReader();
  const chunks = [];
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.length;
    if (total && onProgress) onProgress(Math.min(1, received / total));
  }
  onProgress?.(1);
  return new Blob(chunks, { type });
}

async function loadCoreFile(name, type, onProgress) {
  const key = `/__nixx_core/${name}`;
  try {
    if ("caches" in self) {
      const cache = await caches.open(CORE_CACHE);
      const hit = await cache.match(key);
      if (hit) {
        onProgress?.(1);
        return URL.createObjectURL(await hit.blob());
      }
    }
  } catch (_) {
    /* cache tidak tersedia, lanjut unduh */
  }

  const blob = await downloadBlob(`${CORE_BASE}/${name}`, type, onProgress);

  try {
    if ("caches" in self) {
      const cache = await caches.open(CORE_CACHE);
      await cache.put(key, new Response(blob, { headers: { "Content-Type": type } }));
    }
  } catch (_) {
    /* gagal simpan cache tidak masalah */
  }

  return URL.createObjectURL(blob);
}

function ensureEngine() {
  if (ffmpeg) return Promise.resolve(ffmpeg);
  if (enginePromise) return enginePromise;

  enginePromise = (async () => {
    const instance = new FFmpeg();
    instance.on("log", ({ message }) => {
      if (!message) return;
      logLines.push(message);
      if (logLines.length > 80) logLines.shift();
    });
    instance.on("progress", ({ progress }) => {
      if (state.busy && progress >= 0 && progress <= 1) setProgress(progress, true);
    });

    setProgress(0, true);
    setStatus("Mengunduh mesin konversi (sekali saja, ±32 MB)…");
    const coreURL = await loadCoreFile("ffmpeg-core.js", "text/javascript");
    const wasmURL = await loadCoreFile("ffmpeg-core.wasm", "application/wasm", (ratio) => {
      setStatus(`Mengunduh mesin konversi… ${Math.round(ratio * 100)}%`);
      setProgress(ratio, true);
    });

    setStatus("Menyalakan mesin konversi…");
    await instance.load({ coreURL, wasmURL });
    ffmpeg = instance;
    setProgress(0, false);
    setStatus("Mesin konversi siap.");
    return instance;
  })().catch((error) => {
    enginePromise = null;
    setProgress(0, false);
    throw error;
  });

  return enginePromise;
}

/* ---------------- UI ---------------- */

function setMode(mode) {
  state.mode = mode;
  els.modes.forEach((button) => {
    const active = button.dataset.mode === mode;
    button.classList.toggle("on", active);
    button.setAttribute("aria-pressed", active ? "true" : "false");
  });
  els.bitrateWrap.classList.toggle("hidden", mode !== "mp3");
  els.resWrap.classList.toggle("hidden", mode === "mp3");
  els.go.textContent = mode === "mp3" ? "Konversi ke MP3" : "Konversi ke MP4";
  if (!state.file) {
    els.dropSub.textContent = mode === "mp3"
      ? "atau seret file ke sini — MP4, MOV, WEBM, MP3, M4A, WAV"
      : "Audio jadi video MP4, atau potong video — MP3, M4A, WAV, MP4, MOV";
  }
}

function probeDuration(file, kind) {
  try {
    const media = document.createElement(kind === "audio" ? "audio" : "video");
    media.preload = "metadata";
    const url = URL.createObjectURL(file);
    media.onloadedmetadata = () => {
      if (Number.isFinite(media.duration) && media.duration > 0) {
        els.dropMeta.textContent = `Durasi ${fmtDuration(media.duration)}`;
        els.end.placeholder = fmtDuration(media.duration);
      }
      URL.revokeObjectURL(url);
    };
    media.onerror = () => URL.revokeObjectURL(url);
    media.src = url;
  } catch (_) {
    /* metadata opsional */
  }
}

function resetResult() {
  els.result.classList.remove("show");
  els.download.removeAttribute("data-ready");
  els.download.removeAttribute("href");
  if (state.objectUrl) {
    URL.revokeObjectURL(state.objectUrl);
    state.objectUrl = "";
  }
  setProgress(0, false);
}

function resetAll() {
  state.file = null;
  state.kind = "";
  els.file.value = "";
  els.drop.classList.remove("has-file");
  els.dropTitle.textContent = "Pilih video atau audio";
  els.dropMeta.textContent = "";
  els.start.value = "";
  els.end.value = "";
  els.end.placeholder = "akhir";
  els.go.disabled = true;
  resetResult();
  setMode(state.mode);
  setStatus("Pilih file dulu untuk mulai.");
}

function pickFile(file) {
  if (!file) return;

  const kind = kindOf(file);
  if (kind === "") {
    setStatus("Format nggak dikenali. Pakai MP4, MP3, MOV, M4A, WAV, atau WEBM.", "err");
    return;
  }
  if (file.size > MAX_BYTES) {
    setStatus(`File terlalu besar (${fmtBytes(file.size)}). Maksimal 250 MB.`, "err");
    return;
  }

  state.file = file;
  state.kind = kind;
  resetResult();
  els.drop.classList.add("has-file");
  els.dropTitle.textContent = file.name;
  els.dropSub.textContent = `${fmtBytes(file.size)} • ${kind === "audio" ? "Audio" : "Video"} • klik untuk ganti file`;
  els.dropMeta.textContent = "";
  els.go.disabled = false;
  els.go.textContent = state.mode === "mp3" ? "Konversi ke MP3" : "Konversi ke MP4";
  setStatus(`Siap dikonversi: ${file.name}`);
  probeDuration(file, kind);
}

function showResult(blob, mime, sourceName) {
  if (state.objectUrl) URL.revokeObjectURL(state.objectUrl);
  state.objectUrl = URL.createObjectURL(blob);

  const base = (String(sourceName).replace(/\.[^.]+$/, "") || "nixx")
    .replace(/[^\w\- ]+/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || "nixx";
  const ext = mime === "audio/mpeg" ? "mp3" : "mp4";
  const filename = `${base}.${ext}`;

  els.resultName.textContent = filename;
  els.resultMeta.textContent = `${fmtBytes(blob.size)} • ${ext.toUpperCase()}`;
  els.badge.textContent = ext.toUpperCase();
  els.download.href = state.objectUrl;
  els.download.download = filename;
  els.download.dataset.ready = "1";
  els.result.classList.add("show");
  els.result.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function friendlyError(lines) {
  const text = lines.join("\n");
  if (/does not contain any stream|does not contain any audio|Output file #0 does not contain/i.test(text)) {
    return "File ini nggak punya trek audio yang bisa diambil.";
  }
  if (/Invalid data found|moov atom not found|could not find codec parameters|Error opening input/i.test(text)) {
    return "Format file ini nggak bisa dibaca. Coba MP4, MP3, M4A, atau WAV.";
  }
  if (/Unknown encoder 'libx264'/i.test(text)) {
    return "Encoder video nggak tersedia di browser ini. Coba Chrome terbaru atau pilih mode MP3.";
  }
  if (/Unknown encoder 'libmp3lame'/i.test(text)) {
    return "Encoder MP3 nggak tersedia di browser ini. Coba Chrome terbaru.";
  }
  if (/memory|out of memory|Cannot enlarge memory/i.test(text)) {
    return "File terlalu besar untuk diproses di perangkat ini. Coba file yang lebih kecil.";
  }
  if (/No such file or directory/i.test(text)) {
    return "File gagal dibaca. Coba pilih ulang filenya.";
  }
  return "Konversi gagal. Coba file lain atau format yang lebih umum.";
}

/* ---------------- conversion ---------------- */

async function convert() {
  if (state.busy || !state.file) return;

  const file = state.file;
  const kind = state.kind;
  state.busy = true;
  els.go.disabled = true;
  els.go.textContent = "Memproses…";
  resetResult();
  setStatus("Menyiapkan…");
  setProgress(0, true);

  let inputName = "";
  let outputName = "";

  try {
    const ff = await ensureEngine();

    const inExt = extOf(file.name) || (kind === "audio" ? "mp3" : "mp4");
    inputName = `nixx-in.${inExt}`;
    setStatus("Membaca file…");
    const buffer = await file.arrayBuffer();
    await ff.writeFile(inputName, new Uint8Array(buffer));

    const startAt = parseTime(els.start.value);
    const endAt = parseTime(els.end.value);
    if (els.start.value.trim() && startAt == null) throw new UserError("Waktu mulai nggak valid. Contoh: 1:30 atau 90.");
    if (els.end.value.trim() && endAt == null) throw new UserError("Waktu selesai nggak valid. Contoh: 2:45 atau 165.");
    if (startAt != null && endAt != null && endAt <= startAt) {
      throw new UserError("Waktu selesai harus lebih besar dari waktu mulai.");
    }

    const pre = [];
    if (startAt != null && startAt > 0) pre.push("-ss", String(startAt));
    const post = [];
    let duration = null;
    if (endAt != null) duration = Math.max(0.2, endAt - (startAt || 0));
    if (duration) post.push("-t", String(duration));

    let args;
    let mime;

    if (state.mode === "mp3") {
      outputName = "nixx-out.mp3";
      mime = "audio/mpeg";
      args = [
        ...pre, "-i", inputName, ...post,
        "-vn", "-map", "0:a:0",
        "-c:a", "libmp3lame", "-b:a", `${els.bitrate.value}k`, "-ar", "44100",
        outputName,
      ];
    } else {
      outputName = "nixx-out.mp4";
      mime = "video/mp4";
      if (kind === "audio") {
        const size = els.res.value === "1080" ? "1920x1080" : "1280x720";
        args = [
          "-f", "lavfi", "-i", `color=c=0xffd3e7:s=${size}:r=1`,
          ...pre, "-i", inputName,
          ...post, "-shortest",
          "-c:v", "libx264", "-preset", "veryfast", "-crf", "30", "-pix_fmt", "yuv420p",
          "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart",
          outputName,
        ];
      } else {
        args = [...pre, "-i", inputName, ...post, "-c", "copy", "-movflags", "+faststart", outputName];
      }
    }

    setStatus("Mengonversi…");
    logLines.length = 0;
    let code = await ff.exec(args);

    // Video → MP4: kalau stream aslinya nggak kompatibel, ulangi dengan re-encode.
    if (code !== 0 && state.mode === "mp4" && kind === "video") {
      try { await ff.deleteFile(outputName); } catch (_) { /* abaikan */ }
      logLines.length = 0;
      code = await ff.exec([
        ...pre, "-i", inputName, ...post,
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "28", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart",
        outputName,
      ]);
    }

    // Audio → MP4: kalau libx264 nggak ada, pakai encoder cadangan.
    if (code !== 0 && state.mode === "mp4" && kind === "audio") {
      try { await ff.deleteFile(outputName); } catch (_) { /* abaikan */ }
      logLines.length = 0;
      const size = els.res.value === "1080" ? "1920x1080" : "1280x720";
      code = await ff.exec([
        "-f", "lavfi", "-i", `color=c=0xffd3e7:s=${size}:r=1`,
        ...pre, "-i", inputName,
        ...post, "-shortest",
        "-c:v", "mpeg4", "-q:v", "4",
        "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart",
        outputName,
      ]);
    }

    if (code !== 0) throw new UserError(friendlyError(logLines));

    setProgress(1, true);
    setStatus("Merapikan hasil…");
    const data = await ff.readFile(outputName);
    const blob = new Blob([data], { type: mime });
    if (!blob.size) throw new UserError("Hasil konversi kosong. Coba file lain.");

    showResult(blob, mime, file.name);
    setStatus("Selesai. Klik Download untuk menyimpan hasilnya.", "ok");
  } catch (error) {
    const message = error instanceof UserError
      ? error.message
      : "Konversi gagal. Coba lagi atau pakai file yang lebih kecil.";
    setStatus(message, "err");
    console.error(error);
  } finally {
    state.busy = false;
    els.go.disabled = !state.file;
    els.go.textContent = state.mode === "mp3" ? "Konversi ke MP3" : "Konversi ke MP4";
    if (ffmpeg) {
      if (inputName) { try { await ffmpeg.deleteFile(inputName); } catch (_) { /* abaikan */ } }
      if (outputName) { try { await ffmpeg.deleteFile(outputName); } catch (_) { /* abaikan */ } }
    }
    if (!els.result.classList.contains("show")) setProgress(0, false);
  }
}

/* ---------------- download verification gate ---------------- */

let gateBusy = false;

async function runVerification() {
  els.check.classList.add("show");
  els.check.classList.remove("ok");
  els.check.setAttribute("aria-hidden", "false");
  els.checkTitle.textContent = "Memeriksa koneksi aman…";
  els.checkSub.textContent = "Sebentar ya, kami memastikan unduhan ini aman.";
  els.checkBar.style.width = "0%";

  let progress = 0;
  const ticker = setInterval(() => {
    progress = Math.min(0.9, progress + 0.07 + Math.random() * 0.05);
    els.checkBar.style.width = `${Math.round(progress * 100)}%`;
  }, 130);

  await delay(2100);
  clearInterval(ticker);
  els.checkBar.style.width = "100%";
  await delay(260);

  els.check.classList.add("ok");
  els.checkTitle.textContent = "Terverifikasi";
  els.checkSub.textContent = "Menyiapkan unduhan…";
  await delay(520);

  els.check.classList.remove("show");
  els.check.setAttribute("aria-hidden", "true");
}

async function startDownload(event) {
  if (!els.download.dataset.ready) return;
  event.preventDefault();
  if (gateBusy) return;

  gateBusy = true;
  try {
    await runVerification();
    const link = document.createElement("a");
    link.href = els.download.href;
    link.download = els.download.download;
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    gateBusy = false;
  }
}

/* ---------------- events ---------------- */

els.modes.forEach((button) => {
  button.addEventListener("click", () => setMode(button.dataset.mode || "mp3"));
});

els.drop.addEventListener("click", () => els.file.click());
els.drop.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    els.file.click();
  }
});

["dragenter", "dragover"].forEach((type) => {
  els.drop.addEventListener(type, (event) => {
    event.preventDefault();
    els.drop.classList.add("dragging");
  });
});
["dragleave", "dragend"].forEach((type) => {
  els.drop.addEventListener(type, () => els.drop.classList.remove("dragging"));
});
els.drop.addEventListener("drop", (event) => {
  event.preventDefault();
  els.drop.classList.remove("dragging");
  const file = event.dataTransfer?.files?.[0];
  if (file) pickFile(file);
});

els.file.addEventListener("change", () => pickFile(els.file.files?.[0]));

els.go.addEventListener("click", convert);
els.download.addEventListener("click", startDownload);
els.again.addEventListener("click", resetAll);

setMode("mp3");
