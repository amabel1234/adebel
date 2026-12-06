(function () {
  "use strict";

  var DROP = document.getElementById("cdDrop");
  var FILE_INPUT = document.getElementById("cdFile");
  var PREVIEW_IMG = document.getElementById("cdPreviewImg");
  var DROP_TITLE = document.getElementById("cdDropTitle");
  var DROP_SUB = document.getElementById("cdDropSub");
  var DROP_META = document.getElementById("cdDropMeta");
  var NAME_FIELD = document.getElementById("cdNameField");
  var NAME_INPUT = document.getElementById("cdName");
  var EXT_LABEL = document.getElementById("cdExt");
  var UPLOAD = document.getElementById("cdUpload");
  var STATUS = document.getElementById("cdStatus");
  var EXPIRY = document.getElementById("cdExpiry");
  var BADGE = document.getElementById("cdBadge");
  var SERVERS = Array.prototype.slice.call(document.querySelectorAll(".srv"));

  var RESULT = document.getElementById("cdResult");
  var RESULT_LINK = document.getElementById("cdResultLink");
  var COPY = document.getElementById("cdCopy");
  var OPEN = document.getElementById("cdOpen");
  var AGAIN = document.getElementById("cdAgain");

  var DROP_TITLE_DEFAULT = DROP_TITLE.textContent;
  var DROP_SUB_DEFAULT = DROP_SUB.textContent;

  var MAX_RAW = 15 * 1024 * 1024;
  var MAX_STORED = 2_600_000;

  var ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/bmp"];

  var state = { prepared: null, previewUrl: "", busy: false, server: 1, turnstileToken: "" };
  state.turnstileError = "";
  window.onNixxTurnstile = function(token){ state.turnstileToken = String(token || ""); window.__nixxTurnstileToken = state.turnstileToken; state.turnstileError = ""; console.log('Turnstile token OK'); };
  window.onNixxTurnstileExpired = function(){ state.turnstileToken = ""; window.__nixxTurnstileToken = ""; state.turnstileError = "expired"; };
  window.onNixxTurnstileError = function(code){ state.turnstileToken = ""; window.__nixxTurnstileToken = ""; state.turnstileError = String(code||'error'); console.error('Turnstile error:', code); var s=document.getElementById('cdStatus'); if(s){ s.textContent='Verifikasi keamanan gagal ('+state.turnstileError+'). Coba refresh.'; s.className='status err'; } };
  // pick up token if callback fired before this script loaded
  if (window.__nixxTurnstileToken) state.turnstileToken = String(window.__nixxTurnstileToken);
  function resetTurnstile(){ state.turnstileToken = ""; try { if (window.turnstile) window.turnstile.reset(); } catch(e) {} }

  function setStatus(text, kind) {
    STATUS.textContent = text;
    STATUS.className = "status" + (kind ? " " + kind : "");
  }

  function formatBytes(bytes) {
    if (!bytes) return "0 KB";
    if (bytes < 1024 * 1024) return Math.max(1, Math.round(bytes / 1024)) + " KB";
    return (bytes / (1024 * 1024)).toFixed(2).replace(".", ",") + " MB";
  }

  function detectType(file) {
    var type = String(file.type || "").toLowerCase();
    if (type === "image/jpg" || type === "image/pjpeg") type = "image/jpeg";
    if (ALLOWED.indexOf(type) >= 0) return type;

    var name = String(file.name || "").toLowerCase();
    if (/\.jpe?g$/.test(name)) return "image/jpeg";
    if (/\.png$/.test(name)) return "image/png";
    if (/\.webp$/.test(name)) return "image/webp";
    if (/\.gif$/.test(name)) return "image/gif";
    if (/\.bmp$/.test(name)) return "image/bmp";
    return "";
  }

  function extOf(type) {
    if (type === "image/jpeg") return "jpg";
    return type.split("/")[1];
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

  async function prepare(file) {
    var type = detectType(file);
    if (!type) throw new Error("Format tidak didukung. Gunakan JPG, PNG, GIF, WEBP, atau BMP.");
    if (file.size > MAX_RAW) throw new Error("File terlalu besar. Maksimal 15 MB.");

    if (type === "image/gif" && file.size > MAX_STORED) {
      throw new Error("GIF maksimal 2,8 MB. Kompres dulu GIF-nya.");
    }

    if (type !== "image/bmp" && file.size <= MAX_STORED) {
      return { blob: new Blob([file], { type: type }), ext: extOf(type) };
    }

    var img = await loadImage(file);
    var dims = [1800, 1500, 1200, 1000, 820];
    var last = null;

    for (var i = 0; i < dims.length; i += 1) {
      var dim = dims[i];

      if (type !== "image/bmp" && (type === "image/webp" || type === "image/png")) {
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
      return { blob: last, ext: last.type === "image/webp" ? "webp" : "jpg" };
    }
    throw new Error("Gambar masih terlalu besar setelah dikompres. Coba gambar yang lebih kecil.");
  }

  function resetResult() {
    RESULT.classList.remove("show");
    PREVIEW_IMG.removeAttribute("src");
    RESULT_LINK.value = "";
    OPEN.href = "#";
    if (state.previewUrl) URL.revokeObjectURL(state.previewUrl);
    state.previewUrl = "";
  }

  function clearSelection() {
    resetResult();
    state.prepared = null;
    DROP.classList.remove("has-preview");
    PREVIEW_IMG.removeAttribute("src");
    DROP_TITLE.textContent = DROP_TITLE_DEFAULT;
    DROP_SUB.textContent = DROP_SUB_DEFAULT;
    DROP_META.textContent = "";
    NAME_FIELD.classList.remove("show");
    NAME_INPUT.value = "";
    EXT_LABEL.textContent = ".jpg";
    UPLOAD.classList.remove("show");
    UPLOAD.disabled = true;
    FILE_INPUT.value = "";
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
      DROP.classList.add("has-preview");
      DROP_TITLE.textContent = file.name || "Gambar siap";
      DROP_SUB.textContent = "Klik untuk ganti gambar.";
      DROP_META.textContent = prepared.blob.size < file.size
        ? formatBytes(file.size) + " → " + formatBytes(prepared.blob.size) + " · " + prepared.ext.toUpperCase()
        : formatBytes(prepared.blob.size) + " · " + prepared.ext.toUpperCase();

      EXT_LABEL.textContent = "." + prepared.ext;
      NAME_FIELD.classList.add("show");
      UPLOAD.classList.add("show");
      UPLOAD.disabled = false;

      setStatus(
        state.server === 1
          ? "Siap diupload. Nama file bisa diatur, atau biarkan kosong untuk link otomatis."
          : "Siap diupload. Nama file bisa diatur; kosongkan untuk URL pendek otomatis.",
        "ok"
      );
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

  function shortSlug(len) {
    var alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
    var out = "";
    var bytes = new Uint8Array(len);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(bytes);
    else for (var k = 0; k < len; k += 1) bytes[k] = Math.floor(Math.random() * 256);
    for (var i = 0; i < len; i += 1) out += alphabet[bytes[i] % alphabet.length];
    return out;
  }


  var checkEl = document.getElementById('cdCheck');
  var checkTitle = document.getElementById('cdCheckTitle');
  var checkSub = document.getElementById('cdCheckSub');
  var checkBar = document.getElementById('cdCheckBar');
  var gateBusy = false;
  function delay(ms){ return new Promise(function(r){ setTimeout(r, ms); }); }
  async function runVerification() {
    if (!checkEl) return;
    checkEl.classList.add('show');
    checkEl.classList.remove('ok');
    checkEl.setAttribute('aria-hidden','false');
    checkTitle.textContent = 'Memeriksa koneksi aman…';
    checkSub.textContent = 'Sebentar ya, kami memastikan upload ini aman.';
    checkBar.style.width = '0%';
    var progress = 0;
    var ticker = setInterval(function(){ progress = Math.min(0.9, progress + 0.07 + Math.random()*0.05); checkBar.style.width = Math.round(progress*100) + '%'; }, 130);
    await delay(1800);
    clearInterval(ticker);
    checkBar.style.width = '100%';
    await delay(220);
    checkEl.classList.add('ok');
    checkTitle.textContent = 'Terverifikasi';
    checkSub.textContent = 'Melanjutkan upload…';
    await delay(450);
    checkEl.classList.remove('show');
    checkEl.setAttribute('aria-hidden','true');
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
      var typed = NAME_INPUT.value.trim();
      var name = typed || shortSlug(state.server === 2 ? 5 : 7);
      var days = Number(EXPIRY.value) || 0;

      var response = await fetch("/api/image-upload", {
        method: "POST",
        headers: { "Content-Type": "application/json", "cf-turnstile-response": state.turnstileToken || "" },
        body: JSON.stringify({ imageBase64: dataUrl, name: name, expiresInDays: days, turnstileToken: state.turnstileToken }),
      });

      var data = await response.json().catch(function () { return null; });
      if (!response.ok || !data || !data.ok) {
        throw new Error((data && data.message) || "Upload gagal. Coba lagi.");
      }

      RESULT.classList.add("show");
      RESULT_LINK.value = data.url;
      OPEN.href = data.url;
      BADGE.textContent = days ? days + " hari" : "Permanen";

      var until = "";
      if (data.expiresAt) {
        try {
          until = new Date(data.expiresAt).toLocaleDateString("id-ID", {
            day: "2-digit", month: "short", year: "numeric",
          });
        } catch (_) {}
      }
      setStatus(
        until
          ? "Link berhasil dibuat. Aktif sampai " + until + "."
          : "Link berhasil dibuat. Salin dan pakai di mana saja.",
        "ok"
      );

      if (window.innerWidth < 900) {
        RESULT.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      RESULT_LINK.focus();
      RESULT_LINK.select();
      resetTurnstile();
    } catch (error) {
      setStatus(error.message || "Upload gagal. Coba lagi.", "err");
      resetTurnstile();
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
    function flash() {
      if (!button) return;
      var old = button.textContent;
      button.textContent = "Tersalin";
      setTimeout(function () { button.textContent = old; }, 1400);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(flash, function () { fallback(); flash(); });
    } else {
      fallback();
      flash();
    }
  }

  function selectServer(id) {
    state.server = id;
    SERVERS.forEach(function (btn) {
      var on = Number(btn.dataset.server) === id;
      btn.classList.toggle("on", on);
      btn.setAttribute("aria-pressed", String(on));
    });
    NAME_FIELD.classList.toggle("show", Boolean(state.prepared));
    if (state.prepared) {
      setStatus(
        id === 1
          ? "Server 1: nama file bisa diatur, atau biarkan kosong untuk link otomatis."
          : "Server 2: nama file bisa diatur; kosongkan untuk URL pendek otomatis.",
        "ok"
      );
    }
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

  SERVERS.forEach(function (btn) {
    btn.addEventListener("click", function () { selectServer(Number(btn.dataset.server)); });
  });

  UPLOAD.addEventListener("click", async function(){
    if (state.busy || gateBusy) return;
    gateBusy = true;
    try { await runVerification(); } finally { gateBusy = false; }
    if (!state.turnstileToken) {
      var code = state.turnstileError ? ' ('+state.turnstileError+')' : '';
      setStatus('Selesaikan verifikasi keamanan dulu'+code+'. Kalau widget error, refresh halaman.', 'err');
      try { if (window.turnstile) window.turnstile.reset(); } catch(e) {}
      return;
    }
    await upload();
    resetTurnstile();
  });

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

  selectServer(1);
  setStatus("Pilih gambar dulu untuk mulai.", "");
})();
