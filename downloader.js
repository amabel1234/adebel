(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };

  var input = $("dlUrl");
  var pasteBtn = $("dlPaste");
  var goBtn = $("dlGo");
  var status = $("dlStatus");
  var result = $("dlResult");
  var badge = $("dlBadge");
  var thumb = $("dlThumb");
  var title = $("dlTitle");
  var author = $("dlAuthor");
  var duration = $("dlDuration");
  var list = $("dlList");
  var again = $("dlAgain");
  var progWrap = $("dlProgWrap");
  var progBar = $("dlProg");

  var busy = false;
  var lastUrl = "";

  function setStatus(text, kind) {
    status.textContent = text;
    status.className = "status" + (kind ? " " + kind : "");
  }

  function updateGo() {
    goBtn.disabled = busy || !input.value.trim();
  }

  function showProg(pct) {
    progWrap.hidden = false;
    progBar.style.width = Math.max(0, Math.min(100, pct)) + "%";
  }

  function hideProg() {
    progWrap.hidden = true;
    progBar.style.width = "0%";
  }

  function fmtSize(n) {
    if (!n) return "0 B";
    var units = ["B", "KB", "MB", "GB"];
    var i = 0;
    var v = n;
    while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
    return (i === 0 ? Math.round(v) : v.toFixed(v >= 100 ? 0 : 1)) + " " + units[i];
  }

  function fmtDuration(sec) {
    var s = Number(sec) || 0;
    if (!s) return "";
    var m = Math.floor(s / 60);
    var r = Math.floor(s % 60);
    return m + ":" + (r < 10 ? "0" + r : r);
  }

  function slug(text, max) {
    var s = String(text || "")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9\s-]/g, " ")
      .trim()
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .toLowerCase();
    if (!s) s = "video";
    return s.slice(0, max || 60).replace(/^-|-$/g, "");
  }

  function buildFilename(data, f) {
    var base = slug(data.title || "video", 50);
    var kind = slug(f.kind === "audio" ? "audio" : "video", 12);
    var ext = (f.ext || (f.kind === "audio" ? "mp3" : "mp4")).replace(/[^a-z0-9]/gi, "") || "mp4";
    return base + "-" + kind + "." + ext;
  }

  function platformLabel(p) {
    switch (p) {
      case "tiktok": return "TikTok";
      case "youtube": return "YouTube";
      case "instagram": return "Instagram";
      case "facebook": return "Facebook";
      case "twitter": return "Twitter / X";
      default: return p || "video";
    }
  }

  function saveBlob(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(url);
      if (a.parentNode) a.parentNode.removeChild(a);
    }, 5000);
  }

  function openInNewTab(url) {
    var a = document.createElement("a");
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      if (a.parentNode) a.parentNode.removeChild(a);
    }, 1000);
  }

  function render(data) {
    result.classList.add("show");
    badge.textContent = platformLabel(data.platform);
    title.textContent = data.title || "Video";
    author.textContent = data.author || "";
    author.style.display = data.author ? "" : "none";
    var dur = fmtDuration(data.duration);
    duration.textContent = dur ? "Durasi " + dur : "";
    duration.style.display = dur ? "" : "none";

    if (data.thumbnail) {
      thumb.src = data.thumbnail;
      thumb.style.display = "";
    } else {
      thumb.removeAttribute("src");
      thumb.style.display = "none";
    }

    list.innerHTML = "";
    (data.formats || []).forEach(function (f) {
      var a = document.createElement("a");
      a.className = "dl";
      a.href = f.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.setAttribute("download", buildFilename(data, f));

      var label = document.createElement("div");
      var strong = document.createElement("strong");
      strong.textContent = f.label || "Download";
      var q = document.createElement("span");
      q.textContent = f.ext ? String(f.ext).toUpperCase() : "";
      label.appendChild(strong);
      if (f.ext) {
        label.appendChild(document.createTextNode(" "));
        label.appendChild(q);
      }

      var icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      icon.setAttribute("viewBox", "0 0 24 24");
      icon.setAttribute("fill", "none");
      icon.setAttribute("stroke", "currentColor");
      icon.setAttribute("stroke-width", "2");
      icon.setAttribute("stroke-linecap", "round");
      icon.setAttribute("stroke-linejoin", "round");
      icon.innerHTML = '<path d="M12 4v10"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/>';

      a.appendChild(label);
      a.appendChild(icon);
      a.addEventListener("click", function (ev) {
        downloadFile(ev, f, data);
      });
      list.appendChild(a);
    });

    if (!list.children.length) {
      var p = document.createElement("p");
      p.className = "status err";
      p.textContent = "Tidak ada file yang bisa diunduh.";
      list.appendChild(p);
    }
  }

  async function downloadFile(ev, f, data) {
    if (busy) { ev.preventDefault(); return; }
    var url = f.url;
    if (!url) return;

    // Biarkan browser menangani skema aneh / blob.
    if (/^(blob|data):/i.test(url)) return;

    ev.preventDefault();
    var name = buildFilename(data, f);

    busy = true;
    updateGo();
    list.classList.add("busy");
    showProg(0);
    setStatus("Menyiapkan unduhan…", "");

    try {
      var res = await fetch(url, { mode: "cors", credentials: "omit", referrerPolicy: "no-referrer" });
      if (!res.ok) throw new Error("HTTP " + res.status);

      var total = Number(res.headers.get("content-length")) || 0;
      var type = res.headers.get("content-type") || (f.kind === "audio" ? "audio/mpeg" : "video/mp4");
      var chunks = [];
      var received = 0;

      if (total > 250 * 1024 * 1024) {
        setStatus("File besar (" + fmtSize(total) + "). Membuka di tab baru — tekan lama lalu Simpan.", "");
        openInNewTab(url);
        return;
      }

      if (res.body && res.body.getReader) {
        var reader = res.body.getReader();
        while (true) {
          var step = await reader.read();
          if (step.done) break;
          chunks.push(step.value);
          received += step.value.length;
          var pct = total ? Math.min(100, Math.round((received / total) * 100)) : 0;
          showProg(pct);
          setStatus(
            total
              ? "Mengunduh " + name + " — " + pct + "% (" + fmtSize(received) + " / " + fmtSize(total) + ")"
              : "Mengunduh " + name + " — " + fmtSize(received),
            ""
          );
        }
      } else {
        var buf = await res.arrayBuffer();
        chunks.push(new Uint8Array(buf));
        received = buf.byteLength;
        showProg(100);
      }

      if (!received) throw new Error("File kosong.");

      var blob = new Blob(chunks, { type: type });
      saveBlob(blob, name);
      showProg(100);
      setStatus("Selesai — " + name + " tersimpan (" + fmtSize(blob.size) + ").", "ok");
    } catch (e) {
      console.warn("download langsung gagal:", e);
      setStatus("Tidak bisa unduh langsung. Membuka file di tab baru — tekan lama lalu Simpan.", "");
      openInNewTab(url);
    } finally {
      busy = false;
      updateGo();
      list.classList.remove("busy");
      setTimeout(hideProg, 1500);
    }
  }

  async function run() {
    var url = input.value.trim();
    if (!url) { setStatus("Tempel link dulu.", "err"); return; }
    if (busy) return;

    busy = true;
    updateGo();
    lastUrl = url;
    result.classList.remove("show");
    hideProg();
    setStatus("Mengambil video… sebentar.", "");

    try {
      var res = await fetch("/api/downloader?url=" + encodeURIComponent(url), {
        headers: { Accept: "application/json" },
      });
      var data = await res.json().catch(function () { return null; });

      if (!res.ok || !data || !data.ok) {
        var err = new Error((data && data.message) || "Gagal mengambil video.");
        err.code = data && data.code;
        throw err;
      }

      render(data);
      setStatus("Siap. Klik salah satu tombol untuk mengunduh.", "ok");
      if (window.innerWidth < 900) result.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (e) {
      console.error("downloader error:", e);
      if (e.code === "NEEDS_MANUAL") {
        setStatus(e.message, "err");
        result.classList.add("show");
        badge.textContent = "Instagram";
        title.textContent = "Tidak bisa diambil otomatis";
        author.style.display = "none";
        duration.style.display = "none";
        thumb.removeAttribute("src");
        thumb.style.display = "none";
        list.innerHTML = "";
        var openBtn = document.createElement("a");
        openBtn.className = "dl";
        openBtn.href = lastUrl;
        openBtn.target = "_blank";
        openBtn.rel = "noopener noreferrer";
        openBtn.innerHTML =
          '<div><strong>Buka postingan Instagram</strong> <span>MANUAL</span></div>' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3h7v7"/><path d="M10 14 21 3"/><path d="M21 14v7H3V3h7"/></svg>';
        list.appendChild(openBtn);
      } else {
        setStatus(e.message || "Gagal mengambil video. Coba link lain.", "err");
      }
    } finally {
      busy = false;
      updateGo();
    }
  }

  input.addEventListener("input", updateGo);
  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter") { e.preventDefault(); run(); }
  });
  goBtn.addEventListener("click", run);

  pasteBtn.addEventListener("click", async function () {
    try {
      var text = await navigator.clipboard.readText();
      if (text) {
        input.value = text.trim();
        updateGo();
        setStatus("Link ditempel. Klik Ambil Video.", "");
        input.focus();
      }
    } catch (e) {
      setStatus("Tidak bisa baca clipboard. Tempel manual (Ctrl+V).", "err");
      input.focus();
    }
  });

  again.addEventListener("click", function () {
    input.value = "";
    updateGo();
    result.classList.remove("show");
    hideProg();
    setStatus("Tempel link dulu untuk mulai.", "");
    input.focus();
  });

  updateGo();
})();
