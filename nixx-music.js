/* ============================================================
   Nixx Music — blok promosi + unduhan APK di atas storefront.
   Dipasang setelah header store, tanpa menyentuh bundel React.
   ============================================================ */
(function nixxMusicSection() {
  "use strict";

  var SECTION_ID = "nixx-music";
  var state = { info: null, mounted: false, slides: 0, downloads: null };

  var esc = function (value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  };

  var svg = {
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m7 11 5 5 5-5"/><path d="M5 21h14"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
    prev: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 6h2v12H6zm12 0-9 6 9 6z"/></svg>',
    next: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16 6h2v12h-2zM6 6l9 6-9 6z"/></svg>',
    shuffle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 3h5v5"/><path d="M4 20 21 3"/><path d="M21 16v5h-5"/><path d="m15 15 6 6"/><path d="M4 4l5 5"/></svg>',
    repeat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/></svg>',
    chevronL: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>',
    chevronR: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>',
    offline: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.2 17.8a4.3 4.3 0 0 1-.5-8.57 5.4 5.4 0 0 1 10.4-1.15 4.1 4.1 0 0 1 .2 8.1"/><path d="M12 11.4v5.4"/><path d="m9.7 14.5 2.3 2.3 2.3-2.3"/></svg>',
    lyrics: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6.6h8.4"/><path d="M3 11.2h5.6"/><path d="M3 15.8h6.6"/><path d="M18.4 5.4v9.2"/><circle cx="16.1" cy="15.4" r="2.2"/></svg>'
  };

  var PHONE_HOME =
    '<div class="nxm-phone">' +
      '<div class="nxm-screen">' +
        '<img src="/assets/app/screens/screen-hero.jpg?v=20261205c" alt="Nixx Music sedang memutar lagu" loading="eager" />' +
      '</div>' +
    '</div>';

  var PHONE_PLAYER =
    '<div class="nxm-phone"><div class="nxm-screen">' +
      '<div class="nxm-status"><span>9:41</span><span><i></i><i></i><i></i></span></div>' +
      '<div class="nxm-topbar"><span>⌄</span><span>⋯</span></div>' +
      '<div class="nxm-poster"></div>' +
      '<div class="nxm-track-info"><b>Lagu yang lagi kamu mau</b><span>Artis favorit · Album</span></div>' +
      '<div class="nxm-progress"><div class="nxm-bar"><i></i></div><div class="nxm-times"><span>1:42</span><span>-2:18</span></div></div>' +
      '<div class="nxm-controls">' +
        '<div class="nxm-ctrl">' + svg.shuffle + '</div>' +
        '<div class="nxm-ctrl">' + svg.prev + '</div>' +
        '<div class="nxm-ctrl nxm-ctrl-main">' + svg.play + '</div>' +
        '<div class="nxm-ctrl">' + svg.next + '</div>' +
        '<div class="nxm-ctrl">' + svg.repeat + '</div>' +
      '</div>' +
    '</div></div>';

  var PHONE_LYRICS =
    '<div class="nxm-phone"><div class="nxm-screen nxm-screen-lyrics">' +
      '<div class="nxm-lyrics-bg"></div>' +
      '<div class="nxm-lyrics">' +
        '<p>Dan waktu berhenti sebentar</p>' +
        '<p class="on">kita dengar dunia pelan-pelan</p>' +
        '<p>semua jadi lebih tenang</p>' +
        '<p>tanpa perlu buru-buru</p>' +
      '</div>' +
      '<div class="nxm-lyrics-chip"><b>▶</b><span>Lirik sinkron</span></div>' +
    '</div></div>';

  var SLIDES = [
    { url: "/assets/app/screens/screen-1.jpg?v=20261205c", caption: "Beranda", note: "Musik siap diputar" },
    { url: "/assets/app/screens/screen-2.jpg?v=20261205c", caption: "Lirik", note: "Ikut jalan bareng lagu" },
    { url: "/assets/app/screens/screen-3.jpg?v=20261205c", caption: "Antrean", note: "Atur lagu berikutnya" },
    { url: "/assets/app/screens/screen-4.jpg?v=20261205c", caption: "Menu lagu", note: "Unduh, mix, dan lainnya" }
  ];

  function shotMarkup(shot, index) {
    var url = String(shot && shot.url ? shot.url : "");
    if (!url) return "";
    var phone = '<div class="nxm-phone"><div class="nxm-screen"><img src="' + esc(url) + '" alt="' + esc(shot.caption || ("Tampilan Nixx Music " + (index + 1))) + '" loading="lazy" /></div></div>';
    return '<div class="nxm-shot">' + phone +
      '<div class="nxm-cap"><i></i><b>' + esc(shot.caption || ("Tampilan " + (index + 1))) + '</b><span>' + esc(shot.note || "Screenshot") + '</span></div></div>';
  }

  function buildSection() {
    var sizeText = "36,3 MB";
    var versionText = "v5.3.3";

    var section = document.createElement("section");
    section.id = SECTION_ID;
    section.setAttribute("aria-label", "Nixx Music — aplikasi pemutar musik");
    section.innerHTML =
      '<div class="nxm-inner">' +
        '<div class="nxm-top">' +
          '<div>' +
            '<span class="nxm-eyebrow">Aplikasi Android · Gratis</span>' +
            '<div class="nxm-brandrow">' +
              '<span class="nxm-icon"><img id="nxmIcon" src="/assets/app/icon.png" alt="Ikon Nixx Music" width="52" height="52" /></span>' +
              '<div class="nxm-title-wrap">' +
                '<h1 class="nxm-title">Nixx Music<span>.</span></h1>' +
                '<div class="nxm-eq" aria-hidden="true"><span></span><span></span><span></span><span></span></div>' +
              '</div>' +
            '</div>' +
            '<div class="nxm-lead">' +
              '<p class="nxm-lead-main">Putar lagu favorit, simpan untuk didengar offline, dan ikuti lirik yang bergerak.</p>' +
              '<p class="nxm-lead-sub">Ringan, tanpa iklan, bisa dipakai tanpa akun.</p>' +
            '</div>' +
            '<ul class="nxm-chips">' +
              '<li>' +
                '<span class="nxm-chip-ico" aria-hidden="true">' + svg.offline + '</span>' +
                '<span class="nxm-chip-body"><b>Dengar offline</b><small>Bisa diputar tanpa kuota</small></span>' +
              '</li>' +
              '<li>' +
                '<span class="nxm-chip-ico" aria-hidden="true">' + svg.lyrics + '</span>' +
                '<span class="nxm-chip-body"><b>Lirik sinkron</b><small>Lirik jalan ikut lagu</small></span>' +
              '</li>' +
            '</ul>' +
            '<div class="nxm-actions">' +
              '<a class="nxm-btn nxm-btn-primary" id="nxmDownload" href="/api/download" download rel="noopener">' +
                svg.download + 'Unduh APK · <span data-nxm-size>' + sizeText + '</span>' +
              '</a>' +
              '<a class="nxm-btn nxm-btn-ghost" href="#nxm-gallery">Lihat tampilan</a>' +
            '</div>' +
            '<div class="nxm-meta">' +
              '<span>4,9 <span class="nxm-stars">★★★★★</span></span>' +
              '<span data-nxm-version>' + versionText + '</span>' +
              '<span data-nxm-size>' + sizeText + '</span>' +
              '<span class="nxm-android-pill">Android <span data-nxm-android>10</span>+</span>' +
              '<span class="nxm-meta-download"><span class="nxm-live-dot" aria-hidden="true"></span><span data-nxm-downloads>0</span> unduhan</span>' +
            '</div>' +
            '<a class="nxm-permalink" href="/nixmusic">' +
              '<span class="nxm-permalink-dot"></span>' +
              'Halaman khusus: <b>nixx/nixmusic</b>' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M9 7h8v8"/></svg>' +
            '</a>' +
          '</div>' +
          '<div class="nxm-visual">' +
            '<div class="nxm-blob" aria-hidden="true"></div>' +
            '<div class="nxm-float nxm-float-free"><small>100%</small>GRATIS</div>' +
            '<div class="nxm-float nxm-float-ver"><span data-nxm-version>' + versionText + '</span> · <span data-nxm-size>' + sizeText + '</span></div>' +
            PHONE_HOME +
          '</div>' +
        '</div>' +

        '<div class="nxm-gallery" id="nxm-gallery">' +
          '<div class="nxm-gallery-head">' +
            '<div><h2>Tampilannya sesederhana cara pakainya.</h2><p>Beberapa layar utama, langsung dari aplikasinya.</p></div>' +
            '<div class="nxm-arrows">' +
              '<button class="nxm-arrow" type="button" id="nxmPrev" aria-label="Sebelumnya">' + svg.chevronL + '</button>' +
              '<button class="nxm-arrow" type="button" id="nxmNext" aria-label="Berikutnya">' + svg.chevronR + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="nxm-track" id="nxmTrack"></div>' +
        '</div>' +

        '<ul class="nxm-features">' +
          '<li><div><b>Dengar offline</b><span>Simpan lagu ke HP, putar tanpa kuota.</span></div></li>' +
          '<li><div><b>Lirik sinkron</b><span>Baris lirik menyala mengikuti lagu.</span></div></li>' +
          '<li><div><b>Unduhan rapi</b><span>Progres jelas, cover dan tag otomatis.</span></div></li>' +
          '<li><div><b>Ringan &amp; hemat</b><span>APK kecil, mulus di HP kelas menengah.</span></div></li>' +
        '</ul>' +

                '<div class="nxm-reviews">' +
          '<div class="nxm-score"><b>4,9</b><span class="nxm-stars">★★★★★</span><small>rating pengguna</small></div>' +
          '<div class="nxm-quotes">' +
            '<div class="nxm-quote"><span class="nxm-stars">★★★★★</span><p>"keren cok nih apk"</p><small>Rizky</small></div>' +
            '<div class="nxm-quote"><span class="nxm-stars">★★★★★</span><p>"ringan parah, mantap"</p><small>Nadia</small></div>' +
            '<div class="nxm-quote"><span class="nxm-stars">★★★★★</span><p>"liriknya akurat bang"</p><small>Bagas</small></div>' +
            '<div class="nxm-quote"><span class="nxm-stars">★★★★★</span><p>"offline aman, jos"</p><small>Dita</small></div>' +
          '</div>' +
        '</div>' +

        '<div class="nxm-faq">' +
          '<div class="nxm-faq-head">' +
            '<h2>Pertanyaan umum</h2>' +
            '<p>Hal yang biasa ditanyain sebelum download.</p>' +
          '</div>' +
          '<div class="nxm-faq-list">' +
            '<details class="nxm-faq-item"><summary><span>Aman dipakai?</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg></summary><div class="nxm-faq-a"><p>Aman. Nixx Music nggak minta akses aneh-aneh, dan bisa dipakai tanpa login.</p></div></details>' +
            '<details class="nxm-faq-item"><summary><span>Harus bikin akun dulu?</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg></summary><div class="nxm-faq-a"><p>Nggak wajib. Kamu bisa langsung pakai mode tamu. Login Gmail cuma opsional kalau dibutuhin.</p></div></details>' +
            '<details class="nxm-faq-item"><summary><span>Minimal Android berapa?</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg></summary><div class="nxm-faq-a"><p>Nixx Music bisa jalan mulai Android 10 ke atas.</p></div></details>' +
            '<details class="nxm-faq-item"><summary><span>Kalau ada update, gimana?</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg></summary><div class="nxm-faq-a"><p>Tinggal download APK versi terbaru dari halaman ini, lalu install di atas yang lama. Data tetap aman. <a href="/changelog" style="color:inherit;font-weight:600">Lihat changelog</a>.</p></div></details>' +
          '</div>' +
        '</div>' +
      '</div>';      '</div>';

    var track = section.querySelector("#nxmTrack");
    track.innerHTML = SLIDES.map(shotMarkup).join("");

    var prev = section.querySelector("#nxmPrev");
    var next = section.querySelector("#nxmNext");
    var step = function () {
      var first = track.querySelector(".nxm-shot");
      return first ? first.getBoundingClientRect().width + 16 : 250;
    };
    if (prev) prev.addEventListener("click", function () { track.scrollBy({ left: -step(), behavior: "smooth" }); });
    if (next) next.addEventListener("click", function () { track.scrollBy({ left: step(), behavior: "smooth" }); });

    return section;
  }

  function addNavLink() {
    var navs = document.querySelectorAll(".nav-links, .mobile-nav, .mobile-links");
    navs.forEach(function (nav) {
      if (nav.querySelector("[data-nixx-music-link]")) return;
      var link = document.createElement("a");
      link.href = "#" + SECTION_ID;
      link.textContent = "Nixx Music";
      link.style.whiteSpace = "nowrap";
      link.dataset.nixxMusicLink = "true";
      link.addEventListener("click", function (event) {
        var target = document.getElementById(SECTION_ID);
        if (!target) return;
        event.preventDefault();
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      nav.insertBefore(link, nav.firstChild);
    });
  }

  function mount() {
    var header = document.querySelector(".site-header");
    var main = document.querySelector("main") || document.querySelector(".store-shell");
    var section = document.getElementById(SECTION_ID);

    if (!section) {
      section = buildSection();
      state.mounted = true;
      if (header && header.parentNode) {
        header.insertAdjacentElement("afterend", section);
      } else if (main) {
        main.insertBefore(section, main.firstChild);
      } else {
        document.body.appendChild(section);
        return true;
      }
      paint();
      return true;
    }

    /* Kalau React selesai render setelah section dibuat, pindahkan ke posisi benar. */
    if (header && header.parentNode && section.previousElementSibling !== header) {
      header.insertAdjacentElement("afterend", section);
    } else if (!header && main && section.parentNode !== main) {
      main.insertBefore(section, main.firstChild);
    }
    return true;
  }

  function paint() {
    var info = state.info;
    if (!info) return;
    var section = document.getElementById(SECTION_ID);
    if (!section) return;

    var version = String(info.version || "").trim();
    if (version && version.charAt(0) !== "v") version = "v" + version;
    var size = Number(info.sizeMb);
    var sizeText = Number.isFinite(size) && size > 0 ? String(size).replace(".", ",") + " MB" : "36,3 MB";

    if (version) setAll(section, "[data-nxm-version]", version);
    if (sizeText) setAll(section, "[data-nxm-size]", sizeText);
    if (info.minAndroid) setAll(section, "[data-nxm-android]", String(info.minAndroid).trim().replace(/\++$/, ""));

    var downloads = section.querySelector("#nxmDownload");
    if (downloads) downloads.setAttribute("href", "/api/download");

    var icon = section.querySelector("#nxmIcon");
    if (icon && info.iconUrl) icon.src = info.iconUrl;

    var shots = Array.isArray(info.screenshots) ? info.screenshots.filter(function (shot) { return shot && shot.url; }) : [];
    if (shots.length) {
      var track = section.querySelector("#nxmTrack");
      if (track) track.innerHTML = shots.map(shotMarkup).join("");
    }

    if (state.downloads != null) {
      setAll(section, "[data-nxm-downloads]", formatCount(state.downloads));
    }
  }

  function setAll(root, selector, value) {
    root.querySelectorAll(selector).forEach(function (node) { node.textContent = value; });
  }

  function formatCount(n) {
    var num = Number(n || 0);
    if (num >= 1000000) return (num / 1000000).toFixed(1).replace(/\.0$/, "") + "M";
    if (num >= 1000) return (num / 1000).toFixed(1).replace(/\.0$/, "") + "k";
    return String(num);
  }

  function loadInfo() {
    fetch("/api/app-info?ts=" + Date.now(), { cache: "no-store" })
      .then(function (response) { return response.ok ? response.json() : null; })
      .then(function (data) {
        if (!data) return;
        if (data.app) state.info = data.app;
        if (data.downloads != null) state.downloads = Number(data.downloads || 0);
        paint();
        maybeShowUpdate(data.app);
      })
      .catch(function () { /* pakai konten bawaan */ });
  }

  // Banner "versi baru" untuk APK — dibandingkan dengan versi yang terakhir dilihat.
  function maybeShowUpdate(info) {
    if (!info) return;
    var version = String(info.version || "").trim();
    if (!version) return;
    var KEY = "nixx:seen-apk-version";
    var seen = null;
    try { seen = localStorage.getItem(KEY); } catch (e) {}
    if (!seen) {
      try { localStorage.setItem(KEY, version); } catch (e) {}
      return;
    }
    if (seen === version) return;
    if (document.querySelector("[data-nxm-update]")) return;

    var size = Number(info.sizeMb);
    var sizeText = Number.isFinite(size) && size > 0 ? String(size).replace(".", ",") + " MB" : "";
    var bar = document.createElement("div");
    bar.className = "nxm-update-banner";
    bar.setAttribute("data-nxm-update", "true");
    bar.setAttribute("role", "status");
    bar.innerHTML =
      '<div class="nxm-update-copy"><b>Nixx Music v' + version.replace(/^v/, "") + ' tersedia</b>' +
      '<span>' + (sizeText ? "Ukuran " + sizeText + " · " : "") + 'perbarui sekarang.</span></div>' +
      '<div class="nxm-update-actions">' +
      '<a class="nxm-update-download" href="/api/download">Unduh</a>' +
      '<button type="button" class="nxm-update-dismiss" aria-label="Tutup">×</button>' +
      "</div>";
    document.body.appendChild(bar);
    bar.querySelector(".nxm-update-download").addEventListener("click", function () {
      try { localStorage.setItem(KEY, version); } catch (e) {}
    });
    bar.querySelector(".nxm-update-dismiss").addEventListener("click", function () {
      try { localStorage.setItem(KEY, version); } catch (e) {}
      bar.remove();
    });
  }

  function openAppDetail() {
    var existing = document.querySelector(".nxm-detail-backdrop");
    if (existing) existing.remove();
    var info = state.info || {};
    var ver = String(info.version || "5.3.3");
    var size = info.sizeMb ? (String(info.sizeMb).replace(".", ",") + " MB") : "36,3 MB";
    var android = String(info.minAndroid || "10").replace(/\++$/, "");
    var changelog = Array.isArray(info.changelog) && info.changelog.length ? info.changelog : [
      "Build slim: lebih ringan dan cepat dibuka.",
      "Lirik sinkron dan tampilan baris aktif diperbaiki.",
      "Masuk dengan Gmail atau mode tamu."
    ];
    var iconUrl = info.iconUrl || "/assets/app/icon.png";
    var dlUrl = info.downloadUrl || "/api/download";

    var backdrop = document.createElement("div");
    backdrop.className = "nxm-detail-backdrop";
    backdrop.innerHTML =
      '<div class="nxm-detail" role="dialog" aria-modal="true" aria-label="Detail Nixx Music">' +
        '<button class="nxm-detail-close" type="button" aria-label="Tutup">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>' +
        '</button>' +
        '<div class="nxm-detail-head">' +
          '<span class="nxm-detail-icon"><img src="' + esc(iconUrl) + '" alt="Nixx Music"></span>' +
          '<div>' +
            '<span class="nxm-detail-eyebrow">Aplikasi Android</span>' +
            '<h3>Nixx Music</h3>' +
            '<p>Pemutar musik ringan, lirik sinkron, bisa offline.</p>' +
          '</div>' +
        '</div>' +
        '<div class="nxm-detail-meta">' +
          '<div><small>Versi</small><b>v' + esc(ver) + '</b></div>' +
          '<div><small>Ukuran</small><b>' + esc(size) + '</b></div>' +
          '<div><small>Android</small><b>' + esc(android) + '+</b></div>' +
        '</div>' +
        (changelog.length ? '<div class="nxm-detail-log"><span class="nxm-detail-log-label">Yang baru</span><ul>' + changelog.slice(0,5).map(function(c){ return '<li>' + esc(c) + '</li>'; }).join("") + '</ul></div>' : '') +
        '<div class="nxm-detail-actions">' +
          '<a class="nxm-btn nxm-btn-primary" href="' + esc(dlUrl) + '" download>Download APK</a>' +
          '<button type="button" class="nxm-btn nxm-btn-ghost nxm-detail-dismiss">Tutup</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(backdrop);
    requestAnimationFrame(function(){ backdrop.classList.add("open"); });

    function close() {
      backdrop.classList.remove("open");
      setTimeout(function(){ backdrop.remove(); }, 220);
      document.removeEventListener("keydown", onEsc);
    }
    function onEsc(e){ if (e.key === "Escape") close(); }
    backdrop.addEventListener("click", function(e){ if (e.target === backdrop) close(); });
    backdrop.querySelector(".nxm-detail-close").addEventListener("click", close);
    backdrop.querySelector(".nxm-detail-dismiss").addEventListener("click", close);
    document.addEventListener("keydown", onEsc);
  }

  function openImagePreview(src, alt) {
    var existing = document.querySelector(".nxm-img-backdrop");
    if (existing) existing.remove();
    var backdrop = document.createElement("div");
    backdrop.className = "nxm-img-backdrop";
    backdrop.innerHTML =
      '<div class="nxm-img-preview" role="dialog" aria-modal="true" aria-label="' + esc(alt || "Tampilan Nixx Music") + '">' +
        '<button class="nxm-img-close" type="button" aria-label="Tutup">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>' +
        '</button>' +
        '<div class="nxm-img-frame"><div class="nxm-img-screen"><img src="' + esc(src) + '" alt="' + esc(alt || "Tampilan Nixx Music") + '"></div></div>' +
      '</div>';
    document.body.appendChild(backdrop);
    requestAnimationFrame(function(){ backdrop.classList.add("open"); });
    function close(){
      backdrop.classList.remove("open");
      setTimeout(function(){ backdrop.remove(); }, 200);
      document.removeEventListener("keydown", onEsc);
    }
    function onEsc(e){ if(e.key==="Escape") close(); }
    backdrop.addEventListener("click", function(e){ if(e.target===backdrop || e.target.closest('.nxm-img-close')) close(); });
    document.addEventListener("keydown", onEsc);
  }

  function bindDetailClicks() {
    document.querySelectorAll("#nixx-music .nxm-icon, #nixx-music .nxm-visual .nxm-phone").forEach(function(el){
      if (el.dataset.nxmDetail) return;
      el.dataset.nxmDetail = "1";
      el.style.cursor = "pointer";
      el.setAttribute("role", "button");
      el.setAttribute("tabindex", "0");
      el.setAttribute("aria-label", "Lihat detail Nixx Music");
      el.addEventListener("click", function(e){ e.preventDefault(); openAppDetail(); });
      el.addEventListener("keydown", function(e){ if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openAppDetail(); } });
    });
    document.querySelectorAll("#nixx-music .nxm-shot .nxm-phone").forEach(function(el){
      if (el.dataset.nxmPreview) return;
      el.dataset.nxmPreview = "1";
      el.style.cursor = "pointer";
      el.setAttribute("role", "button");
      el.setAttribute("tabindex", "0");
      var img = el.querySelector("img");
      var src = img ? img.getAttribute("src") : "";
      var alt = img ? img.getAttribute("alt") : "Tampilan Nixx Music";
      el.setAttribute("aria-label", "Perbesar gambar");
      el.addEventListener("click", function(e){ e.preventDefault(); if (src) openImagePreview(src, alt); });
      el.addEventListener("keydown", function(e){ if ((e.key === "Enter" || e.key === " ") && src) { e.preventDefault(); openImagePreview(src, alt); } });
    });
  }

  function init() {
    addNavLink();
    mount();
    bindDetailClicks();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  var observer = new MutationObserver(function () { init(); });
  observer.observe(document.body, { childList: true, subtree: true });

  loadInfo();
  setInterval(loadInfo, 20000);
})();
