/* Nixx Store — PWA registration + update prompt + install hint */
(function () {
  "use strict";
  if (!("serviceWorker" in navigator)) return;

  var reloading = false;

  function toast(message, actionLabel, onAction) {
    var existing = document.querySelector("[data-nixx-pwa-toast]");
    if (existing) existing.remove();
    var bar = document.createElement("div");
    bar.className = "nixx-pwa-toast";
    bar.setAttribute("data-nixx-pwa-toast", "true");
    bar.setAttribute("role", "status");
    bar.innerHTML =
      '<span class="nixx-pwa-toast-text"></span>' +
      '<div class="nixx-pwa-toast-actions">' +
      '<button type="button" class="nixx-pwa-toast-action"></button>' +
      '<button type="button" class="nixx-pwa-toast-close" aria-label="Tutup">×</button>' +
      "</div>";
    bar.querySelector(".nixx-pwa-toast-text").textContent = message;
    var action = bar.querySelector(".nixx-pwa-toast-action");
    action.textContent = actionLabel;
    action.addEventListener("click", onAction);
    bar.querySelector(".nixx-pwa-toast-close").addEventListener("click", function () {
      bar.remove();
    });
    document.body.appendChild(bar);
    return bar;
  }

  navigator.serviceWorker
    .register("/sw.js", { scope: "/" })
    .then(function (registration) {
      if (registration.waiting && navigator.serviceWorker.controller) {
        toast("Versi baru Nixx Store tersedia.", "Muat ulang", function () {
          reloading = true;
          registration.waiting.postMessage("SKIP_WAITING");
        });
      }
      registration.addEventListener("updatefound", function () {
        var worker = registration.installing;
        if (!worker) return;
        worker.addEventListener("statechange", function () {
          if (worker.state === "installed" && navigator.serviceWorker.controller) {
            toast("Versi baru Nixx Store tersedia.", "Muat ulang", function () {
              reloading = true;
              worker.postMessage("SKIP_WAITING");
            });
          }
        });
      });
      // Cek pembaruan tiap kali tab kembali aktif (maks. sekali per 30 menit).
      var last = 0;
      document.addEventListener("visibilitychange", function () {
        if (document.hidden) return;
        var now = Date.now();
        if (now - last < 30 * 60 * 1000) return;
        last = now;
        registration.update().catch(function () {});
      });
    })
    .catch(function () {});

  navigator.serviceWorker.addEventListener("controllerchange", function () {
    if (reloading) window.location.reload();
  });

  // Install hint (Android/Chrome). Disembunyikan kalau sudah pernah ditutup.
  var deferredPrompt = null;
  var DISMISS_KEY = "nixx:install-dismissed";
  window.addEventListener("beforeinstallprompt", function (event) {
    event.preventDefault();
    deferredPrompt = event;
    var dismissed = false;
    try { dismissed = localStorage.getItem(DISMISS_KEY) === "1"; } catch (e) {}
    if (dismissed) return;

    var bar = document.createElement("div");
    bar.className = "nixx-install-hint";
    bar.setAttribute("data-nixx-install", "true");
    bar.innerHTML =
      '<div class="nixx-install-copy"><b>Pasang Nixx Store</b><span>Buka lebih cepat dari layar utama.</span></div>' +
      '<div class="nixx-install-actions">' +
      '<button type="button" class="nixx-install-yes">Pasang</button>' +
      '<button type="button" class="nixx-install-no" aria-label="Nanti saja">×</button>' +
      "</div>";
    document.body.appendChild(bar);

    bar.querySelector(".nixx-install-yes").addEventListener("click", function () {
      bar.remove();
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      deferredPrompt.userChoice.finally(function () { deferredPrompt = null; });
    });
    bar.querySelector(".nixx-install-no").addEventListener("click", function () {
      bar.remove();
      try { localStorage.setItem(DISMISS_KEY, "1"); } catch (e) {}
    });
  });
})();
