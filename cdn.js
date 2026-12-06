(function () {
  "use strict";

  var DROP = document.getElementById("cdDrop");
  var FILE_INPUT = document.getElementById("cdFile");
  var PREVIEW = document.getElementById("cdPreview");
  var PREVIEW_IMG = document.getElementById("cdPreviewImg");
  var FILE_NAME = document.getElementById("cdFileName");
  var FILE_META = document.getElementById("cdFileMeta");
  var CHANGE = document.getElementById("cdChange");
  var NAME_INPUT = document.getElementById("cdName");
  var EXT_LABEL = document.getElementById("cdExt");
  var UPLOAD = document.getElementById("cdUpload");
  var STATUS = document.getElementById("cdStatus");

  var RESULT = document.getElementById("cdResult");
  var RESULT_IMG = document.getElementById("cdResultImg");
  var RESULT_LINK = document.getElementById("cdResultLink");
  var COPY = document.getElementById("cdCopy");
  var OPEN = document.getElementById("cdOpen");
  var AGAIN = document.getElementById("cdAgain");

  var HISTORY = document.getElementById("cdHistory");
  var HISTORY_LIST = document.getElementById("cdHistoryList");

  var HISTORY_KEY = "nixx-cdn-history";
  var MAX_RAW = 25 * 1024 * 1024;
  var MAX_STORED = 2_600_000;

  var state = { prepared: null, previewUrl: "", busy: false };

  var ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif"];

  function setStatus(text, kind) {
    STATUS.textContent = text;
    STATUS.className = "cd-status" + (kind ? " " + kind : "");
  }

  function formatBytes(bytes) {
    if (!bytes) return "0 KB";
    if (bytes < 1024 * 1024) return Math.max(1, Math.round(bytes / 1024)) + " KB";
    return (bytes / (1024 * 1024)).toFixed(2).replace(".", ",") + " MB";
  }

  function loadImage(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error("Gambar tidak bisa dibaca. Coba file lain."));
      };
      img.src = url;
    });
  }

  function renderCanvas(img, maxDim, white) {
    var scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
    var canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    var ctx = canvas.getContext("2d");
    if (white) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas;
  }

  function toBlob(canvas, type, quality) {
    return new Promise(function (resolve) {
      canvas.toBlob(function (blob) { resolve(blob || null); }, type, quality);
    });
  }

  function detectType(file) {
    if (file.type && ALLOWED.indexOf(file.type) >= 0) return file.type;
    var name = String(file.name || "").toLowerCase();
    if (/\.jpe?g$/.test(name)) return "image/jpeg";
    if (/\.png$/.test(name)) return "image/png";
    if (/\.webp$/.test(name)) return "image/webp";
    if (/\.gif$/.test(name)) return "image/gif";
    return file.type || "";
  }

  async function prepare(file) {
    var type = detectType(file);
    if (!type || ALLOWED.indexOf(type) < 0) {
      throw new Error("Format tidak didukung. Gunakan JPG, PNG, WEBP, atau GIF.");
    }
    if (file.size > MAX_RAW) {
      throw new Error("File terlalu besar. Maksimal 25 MB sebelum dikompres.");
    }

    if (type === "image/gif" && file.size > MAX_STORED) {
      throw new Error("GIF maksimal 2,8 MB. Kompres dulu GIF-nya.");
    }

    if (file.size <= MAX_STORED) {
      return { blob: file, ext: type === "image/jpeg" ? "jpg" : type.split("/")[1] };
    }

    var img = await loadImage(file);
    var dims = [1800, 1500, 1200, 1000, 820];
    var last = null;

    for (var i = 0; i < dims.length; i += 1) {
      var dim = dims[i];

      if (type === "image/png") {
        var png = await toBlob(renderCanvas(img, dim, false), "image/png");
        if (png && png.size <= MAX_STORED) return { blob: png, ext: "png" };
        last = png || last;
      }

      if (type === "image/webp" || type === "image/png") {
        var webp = await toBlob(renderCanvas(img, dim, false), "image/webp", 0.92);
        if (webp && webp.size <= MAX_STORED) return { blob: webp, ext: "webp" };
        last = webp || last;
      }

      var quality = dim >= 1500 ? 0.9 : 0.84;
      var jpg = await toBlob(renderCanvas(img, dim, true), "image/jpeg", quality);
      if (jpg && jpg.size <= MAX_STORED) return { blob: jpg, ext: "jpg" };
      last = jpg || last;
    }

    if (last && last.size <= MAX_STORED) {
      return { blob: last, ext: last.type === "image/png" ? "png" : last.type === "image/webp" ? "webp" : "jpg" };
    }
    throw new Error("Gambar masih terlalu besar setelah dikompres. Coba gambar yang lebih kecil.");
  }

  function resetResult() {
    RESULT.hidden = true;
    RESULT_IMG.removeAttribute("src");
    RESULT_LINK.value = "";
    OPEN.href = "#";
  }

  function clearSelection() {
    if (state.previewUrl) URL.revokeObjectURL(state.previewUrl);
    state.previewUrl = "";
    state.prepared = null;
    PREVIEW.hidden = true;
    PREVIEW_IMG.removeAttribute("src");
    FILE_NAME.textContent = "-";
    FILE_META.textContent = "-";
    NAME_INPUT.value = "";
    EXT_LABEL.textContent = ".jpg";
    UPLOAD.disabled = true;
    resetResult();
  }

  async function handleFile(file) {
    if (!file) return;
    resetResult();
    setStatus("Menyiapkan gambar...", "");

    try {
      var prepared = await prepare(file);

      if (state.previewUrl) URL.revokeObjectURL(state.previewUrl);
      state.previewUrl = URL.createObjectURL(prepared.blob);
      state.prepared = prepared;

      PREVIEW_IMG.src = state.previewUrl;
      PREVIEW.hidden = false;
      FILE_NAME.textContent = file.name || "gambar";
      FILE_META.textContent = prepared.blob.size < file.size
        ? formatBytes(file.size) + " → " + formatBytes(prepared.blob.size)
        : formatBytes(prepared.blob.size);

      EXT_LABEL.textContent = "." + prepared.ext;
      UPLOAD.disabled = false;
      setStatus("Siap diupload. Tambahkan nama file kalau mau, lalu tekan tombol.", "ok");
    } catch (error) {
      clearSelection();
      setStatus(error.message || "Gagal membaca gambar.", "err");
    }
  }

  function fileToDataUrl(blob) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(String(reader.result || "")); };
      reader.onerror = function () { reject(new Error("Gagal membaca file.")); };
      reader.readAsDataURL(blob);
    });
  }

  async function upload() {
    if (state.busy || !state.prepared) return;
    state.busy = true;
    UPLOAD.disabled = true;
    var oldLabel = UPLOAD.textContent;
    UPLOAD.textContent = "Mengupload...";
    setStatus("Mengunggah gambar...", "");

    try {
      var dataUrl = await fileToDataUrl(state.prepared.blob);
      var response = await fetch("/api/image-upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: dataUrl,
          name: NAME_INPUT.value.trim(),
        }),
      });

      var data = await response.json().catch(function () { return null; });
      if (!response.ok || !data || !data.ok) {
        throw new Error((data && data.message) || "Upload gagal. Coba lagi.");
      }

      RESULT.hidden = false;
      RESULT_IMG.src = data.url;
      RESULT_LINK.value = data.url;
      OPEN.href = data.url;
      setStatus("Link berhasil dibuat. Salin dan pakai di mana saja.", "ok");

      saveHistory(data.url);
      if (window.innerWidth < 900) {
        RESULT.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      RESULT_LINK.focus();
      RESULT_LINK.select();
    } catch (error) {
      setStatus(error.message || "Upload gagal. Coba lagi.", "err");
    } finally {
      state.busy = false;
      UPLOAD.disabled = !state.prepared;
      UPLOAD.textContent = oldLabel;
    }
  }

  function copyText(text, button) {
    function fallback() {
      try {
        RESULT_LINK.removeAttribute("readonly");
        RESULT_LINK.select();
        document.execCommand("copy");
        RESULT_LINK.setAttribute("readonly", "readonly");
      } catch (_) {}
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { flashCopied(button); }, fallback);
    } else {
      fallback();
      flashCopied(button);
    }
  }

  function flashCopied(button) {
    if (!button) return;
    var old = button.textContent;
    button.textContent = "Tersalin";
    setTimeout(function () { button.textContent = old; }, 1400);
  }

  function readHistory() {
    try {
      var list = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
      return Array.isArray(list) ? list : [];
    } catch (_) {
      return [];
    }
  }

  function saveHistory(url) {
    var list = readHistory().filter(function (item) { return item && item.url !== url; });
    list.unshift({ url: url, at: Date.now() });
    list = list.slice(0, 8);
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(list)); } catch (_) {}
    renderHistory();
  }

  function renderHistory() {
    var list = readHistory();
    HISTORY.hidden = !list.length;
    HISTORY_LIST.innerHTML = "";

    list.forEach(function (item) {
      if (!item || !item.url) return;
      var row = document.createElement("div");
      row.className = "cd-history-item";

      var img = document.createElement("img");
      img.src = item.url;
      img.alt = "";
      img.loading = "lazy";

      var info = document.createElement("div");
      var name = document.createElement("b");
      name.textContent = item.url.replace(/^https?:\/\/[^/]+\//, "");
      var date = document.createElement("span");
      try {
        date.textContent = new Date(item.at || Date.now()).toLocaleString("id-ID", {
          day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit",
        });
      } catch (_) {
        date.textContent = "";
      }
      info.appendChild(name);
      info.appendChild(date);

      var button = document.createElement("button");
      button.type = "button";
      button.textContent = "Salin";
      button.addEventListener("click", function () { copyText(item.url, button); });

      row.appendChild(img);
      row.appendChild(info);
      row.appendChild(button);
      HISTORY_LIST.appendChild(row);
    });
  }

  /* events */
  DROP.addEventListener("click", function () { FILE_INPUT.click(); });
  DROP.addEventListener("keydown", function (event) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      FILE_INPUT.click();
    }
  });

  FILE_INPUT.addEventListener("change", function () {
    var file = FILE_INPUT.files && FILE_INPUT.files[0];
    if (file) handleFile(file);
    FILE_INPUT.value = "";
  });

  CHANGE.addEventListener("click", function (event) {
    event.stopPropagation();
    FILE_INPUT.click();
  });

  ["dragenter", "dragover"].forEach(function (name) {
    DROP.addEventListener(name, function (event) {
      event.preventDefault();
      DROP.classList.add("dragging");
    });
  });
  ["dragleave", "drop"].forEach(function (name) {
    DROP.addEventListener(name, function (event) {
      event.preventDefault();
      DROP.classList.remove("dragging");
    });
  });
  DROP.addEventListener("drop", function (event) {
    var file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
    if (file) handleFile(file);
  });

  document.addEventListener("paste", function (event) {
    if (!event.clipboardData || !event.clipboardData.items) return;
    for (var i = 0; i < event.clipboardData.items.length; i += 1) {
      var item = event.clipboardData.items[i];
      if (item.type && item.type.indexOf("image/") === 0) {
        var file = item.getAsFile();
        if (file) {
          event.preventDefault();
          handleFile(file);
        }
        break;
      }
    }
  });

  UPLOAD.addEventListener("click", upload);

  COPY.addEventListener("click", function () {
    if (RESULT_LINK.value) copyText(RESULT_LINK.value, COPY);
  });

  AGAIN.addEventListener("click", function () {
    clearSelection();
    setStatus("Pilih gambar dulu untuk mulai.", "");
    FILE_INPUT.click();
  });

  NAME_INPUT.addEventListener("input", function () {
    NAME_INPUT.value = NAME_INPUT.value.replace(/[^a-zA-Z0-9-_ ]+/g, "").slice(0, 40);
  });

  renderHistory();
})();
