(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatDate(iso) {
    if (!iso) return "—";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "—";
    try {
      return d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
    } catch (e) {
      return d.toISOString().slice(0, 10);
    }
  }

  function setText(id, value) {
    var el = $(id);
    if (el) el.textContent = value;
  }

  function render(app) {
    var version = String(app.version || "").trim();
    if (version && version.charAt(0) !== "v") version = "v" + version;
    var size = Number(app.sizeMb || 0);
    var sizeText = size ? (size.toFixed(1).replace(/\.0$/, "") + " MB") : "—";
    var minAndroid = String(app.minAndroid || "").trim();

    setText("clVersion", version || "—");
    setText("clSize", sizeText);
    setText("clAndroid", minAndroid ? ("Android " + minAndroid + "+") : "—");
    setText("clUpdated", formatDate(app.updatedAt));
    setText("clBadge", version ? ("Versi " + version) : "Versi terbaru");

    var dl = $("clDownload");
    if (dl) dl.setAttribute("href", app.downloadUrl || "/api/download");

    var list = $("clList");
    var empty = $("clEmpty");
    if (!list) return;

    var notes = Array.isArray(app.changelog) ? app.changelog.filter(function (x) { return String(x || "").trim(); }) : [];
    if (!notes.length) {
      list.innerHTML = "";
      if (empty) empty.style.display = "block";
      return;
    }

    if (empty) empty.style.display = "none";
    list.innerHTML = notes.map(function (note) {
      return '<li><span class="dot" aria-hidden="true"></span><span>' + esc(note) + '</span></li>';
    }).join("");
  }

  async function load() {
    try {
      var res = await fetch("/api/app-info?ts=" + Date.now(), { cache: "no-store" });
      var data = await res.json();
      if (data && data.app) render(data.app);
      else throw new Error("bad payload");
    } catch (e) {
      setText("clVersion", "v5.3.3");
      setText("clSize", "36.3 MB");
      setText("clAndroid", "Android 10+");
      setText("clUpdated", "—");
      setText("clBadge", "Versi terbaru");
      var list = $("clList");
      if (list) {
        list.innerHTML = '<li><span class="dot" aria-hidden="true"></span><span>Gagal memuat catatan rilis. Coba muat ulang halaman.</span></li>';
      }
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", load);
  else load();
})();
