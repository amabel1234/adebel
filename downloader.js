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

  var busy = false;

  function setStatus(text, kind) {
    status.textContent = text;
    status.className = "status" + (kind ? " " + kind : "");
  }

  function updateGo() {
    goBtn.disabled = busy || !input.value.trim();
  }

  function fmtDuration(sec) {
    var s = Number(sec) || 0;
    if (!s) return "";
    var m = Math.floor(s / 60);
    var r = Math.floor(s % 60);
    return m + ":" + (r < 10 ? "0" + r : r);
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
      a.setAttribute("download", "");
      var label = document.createElement("div");
      var strong = document.createElement("strong");
      strong.textContent = f.label || "Download";
      var q = document.createElement("span");
      q.textContent = f.ext ? String(f.ext).toUpperCase() : "";
      label.appendChild(strong);
      if (f.ext) label.appendChild(document.createTextNode(" "));
      if (f.ext) label.appendChild(q);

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
      list.appendChild(a);
    });

    if (!list.children.length) {
      var p = document.createElement("p");
      p.className = "status err";
      p.textContent = "Tidak ada file yang bisa diunduh.";
      list.appendChild(p);
    }
  }

  async function run() {
    var url = input.value.trim();
    if (!url) { setStatus("Tempel link dulu.", "err"); return; }
    if (busy) return;

    busy = true;
    updateGo();
    result.classList.remove("show");
    setStatus("Mengambil video... sebentar.", "");

    try {
      var res = await fetch("/api/downloader?url=" + encodeURIComponent(url), {
        headers: { Accept: "application/json" },
      });
      var data = await res.json().catch(function () { return null; });

      if (!res.ok || !data || !data.ok) {
        throw new Error((data && data.message) || "Gagal mengambil video.");
      }

      render(data);
      setStatus("Siap. Pilih kualitas lalu unduh.", "ok");
      if (window.innerWidth < 900) result.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (e) {
      console.error("downloader error:", e);
      setStatus(e.message || "Gagal mengambil video. Coba link lain.", "err");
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
    setStatus("Tempel link dulu untuk mulai.", "");
    input.focus();
  });

  updateGo();
})();
