/* Detail produk — VVIP Key & Script NixxTeam */
(function () {
  "use strict";

  var OWNER_WHATSAPP = "6283182791150";
  var SITE = "https://www.nixx.lol";

  var KEYS = {
    "01": {
      id: "01",
      title: "VVIP Key / 1 Hari",
      price: "Rp10.000",
      badge: "VVIP KEY",
      description: "Akses singkat untuk mencoba semua fitur Nixx VVIP. Cocok buat kamu yang mau lihat dulu sebelum ambil paket lebih panjang.",
      image: "/assets/products/nixx-vip-03.jpg",
      features: [
        "Masa aktif 24 jam setelah aktivasi",
        "Key lisensi personal",
        "Status key bisa dicek online",
        "Panduan aktivasi",
        "Bantuan order lewat WhatsApp",
      ],
    },
    "02": {
      id: "02",
      title: "VVIP Key / 7 Hari",
      price: "Rp15.000",
      badge: "VVIP KEY",
      description: "Pilihan ringan untuk sesi Roblox mingguan. Aktif penuh tujuh hari tanpa perpanjangan otomatis.",
      image: "/assets/products/nixx-vip-01.jpg",
      features: [
        "Masa aktif 7 × 24 jam setelah aktivasi",
        "Key lisensi personal",
        "Detail tanggal aktivasi dan berakhir",
        "Bantuan prioritas",
        "Pembaruan dari kanal resmi",
      ],
    },
    "03": {
      id: "03",
      title: "VVIP Key / 30 Hari",
      price: "Rp25.000",
      badge: "PALING PAS",
      description: "Akses sebulan penuh untuk pemain aktif. Paling hemat dibanding paket harian dan mingguan.",
      image: "/assets/products/nixx-vip-03.jpg",
      features: [
        "Masa aktif 30 × 24 jam setelah aktivasi",
        "Key lisensi personal",
        "Detail status dan tanggal berakhir",
        "VIP support",
        "Akses informasi pembaruan resmi",
      ],
    },
    "04": {
      id: "04",
      title: "VVIP Key / Lifetime",
      price: "Rp50.000",
      badge: "LIFETIME",
      description: "Sekali beli, akses jangka panjang tanpa perpanjangan. Untuk yang serius main dan mau tenang.",
      image: "/assets/products/nixx-vip-04.jpg",
      features: [
        "Akses jangka panjang",
        "Key lisensi personal",
        "Pengecekan status key online",
        "Panduan aktivasi",
        "Support owner lewat WhatsApp",
      ],
    },
  };

  var esc = function (v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };

  var checkSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>';

  function setMeta(selector, attr, value) {
    var el = document.querySelector(selector);
    if (el) el.setAttribute(attr, value);
  }

  function applyMeta(opts) {
    document.title = opts.title;
    setMeta('meta[name="description"]', "content", opts.description);
    setMeta('meta[property="og:title"]', "content", opts.title);
    setMeta('meta[property="og:description"]', "content", opts.description);
    setMeta('meta[property="og:image"]', "content", opts.image);
    setMeta('meta[property="og:url"]', "content", opts.url);
    setMeta('meta[name="twitter:title"]', "content", opts.title);
    setMeta('meta[name="twitter:description"]', "content", opts.description);
    setMeta('meta[name="twitter:image"]', "content", opts.image);
    var canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) canonical.setAttribute("href", opts.url);
    var crumb = document.getElementById("pdCrumb");
    if (crumb) crumb.textContent = opts.crumb || opts.title;

    var ld = document.createElement("script");
    ld.type = "application/ld+json";
    ld.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Product",
      name: opts.title,
      description: opts.description,
      image: opts.image,
      brand: { "@type": "Brand", name: "Nixx Store" },
      offers: {
        "@type": "Offer",
        price: String(opts.priceValue),
        priceCurrency: "IDR",
        availability: "https://schema.org/InStock",
        url: opts.url,
      },
    });
    document.head.appendChild(ld);
  }

  function orderHref(title, price) {
    var msg = "Halo Nixx, saya mau order " + title + " (" + price + "). Mohon info langkah selanjutnya.";
    return "https://wa.me/" + OWNER_WHATSAPP + "?text=" + encodeURIComponent(msg);
  }

  function priceValue(price) {
    var digits = String(price || "").replace(/[^0-9]/g, "");
    return digits ? Number(digits) : 0;
  }

  function renderProduct(p, opts) {
    opts = opts || {};
    var main = document.getElementById("pdMain");
    var href = orderHref(p.title, p.price);
    var features = Array.isArray(p.features) ? p.features : [];
    var img = p.image || p.imageUrl || "/assets/products/nixx-vip-03.jpg";
    var badge = p.badge || "PRODUK NIXX";
    var metaHtml = "";
    if (opts.version) metaHtml += '<span>Versi<b>' + esc(opts.version) + "</b></span>";
    if (opts.category) metaHtml += '<span>Kategori<b>' + esc(opts.category) + "</b></span>";
    metaHtml += '<span>Pengiriman<b>Digital</b></span>';
    metaHtml += '<span>Dukungan<b>Owner langsung</b></span>';

    main.innerHTML =
      '<div class="pd-crumbs"><a href="/">Beranda</a><span>/</span><a href="/#products">Produk</a><span>/</span><span id="pdCrumb">' + esc(p.title) + "</span></div>" +
      '<div class="pd-hero">' +
        '<div class="pd-media">' +
          '<img src="' + esc(img) + '" alt="' + esc(p.title) + '" loading="eager" decoding="async">' +
          '<span class="pd-media-badge">' + esc(badge) + "</span>" +
        "</div>" +
        '<div class="pd-info">' +
          '<span class="pd-eyebrow">' + esc(opts.eyebrow || "Nixx Store") + "</span>" +
          '<h1 class="pd-title">' + esc(p.title) + "</h1>" +
          '<div class="pd-price">' + esc(p.price) + "<small>harga tetap</small></div>" +
          '<p class="pd-desc">' + esc(p.description) + "</p>" +
          '<div class="pd-meta">' + metaHtml + "</div>" +
          '<div class="pd-cta">' +
            '<a class="pd-btn pd-btn-primary" href="' + href + '" target="_blank" rel="noopener noreferrer">Order lewat WhatsApp ↗</a>' +
            '<a class="pd-btn pd-btn-ghost" href="/#products">Lihat produk lain</a>' +
          "</div>" +
          '<div class="pd-note"><span class="pd-dot"></span><span>Diproses manual oleh owner, biasanya cepat dibalas.</span></div>' +
        "</div>" +
      "</div>" +
      (features.length
        ? '<section class="pd-section"><h2>Yang kamu dapat</h2><ul class="pd-features">' +
          features.map(function (f) { return "<li>" + checkSvg + "<span>" + esc(f) + "</span></li>"; }).join("") +
          "</ul></section>"
        : "");

    applyMeta({
      title: p.title + " — " + p.price + " | Nixx Store",
      crumb: p.title,
      description: p.description,
      image: img.indexOf("http") === 0 ? img : SITE + img,
      url: SITE + "/produk?" + (opts.query || ""),
      priceValue: priceValue(p.price),
    });
  }

  function renderNotFound() {
    var main = document.getElementById("pdMain");
    main.innerHTML =
      '<div class="pd-empty">' +
        '<span class="pd-eyebrow">PRODUK</span>' +
        "<h1>Produk tidak ditemukan.</h1>" +
        "<p>Mungkin linknya sudah berubah. Balik ke beranda untuk lihat semua produk.</p>" +
        '<a class="pd-btn pd-btn-primary" href="/#products">Lihat semua produk</a>' +
      "</div>";
  }

  function renderIndex() {
    var main = document.getElementById("pdMain");
    var cards = Object.keys(KEYS).map(function (id) {
      var p = KEYS[id];
      return (
        '<a class="pd-features" style="text-decoration:none;display:block" href="/produk?key=' + id + '">' +
          '<article class="nixx-testimonial" style="height:100%">' +
            '<span class="pd-eyebrow">VVIP KEY</span>' +
            "<h3 style=\"margin:0;font-size:19px\">" + esc(p.title) + "</h3>" +
            '<strong style="font-size:18px">' + esc(p.price) + "</strong>" +
            '<p class="pd-desc" style="font-size:13px">' + esc(p.description) + "</p>" +
          "</article>" +
        "</a>"
      );
    }).join("");
    main.innerHTML =
      '<div class="pd-crumbs"><a href="/">Beranda</a><span>/</span><span>Produk</span></div>' +
      '<span class="pd-eyebrow">PRODUK NIXX</span>' +
      '<h1 class="pd-title" style="margin:10px 0 8px">Pilih produk.</h1>' +
      '<p class="pd-desc" style="margin-bottom:26px">Detail lengkap tiap paket VVIP Key. Script NixxTeam juga punya halaman sendiri dari kartu produk.</p>' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px">' + cards + "</div>";
    document.title = "Produk — Nixx Store";
    var crumb = document.getElementById("pdCrumb");
    if (crumb) crumb.textContent = "Produk";
  }

  function loadScript(id) {
    fetch("/api/scripts?ts=" + Date.now(), { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        var list = data && Array.isArray(data.scripts) ? data.scripts : [];
        var found = list.filter(function (p) { return String(p.id) === String(id); })[0];
        if (!found) return renderNotFound();
        renderProduct(
          {
            title: found.title,
            price: found.price,
            badge: found.badge || found.category || "SCRIPT NIXXTEAM",
            description: found.description,
            features: found.features,
            imageUrl: found.imageUrl,
          },
          {
            eyebrow: "SCRIPT NIXXTEAM",
            version: found.version,
            category: found.category,
            query: "id=" + encodeURIComponent(id),
          }
        );
        if (found.orderUrl) {
          var cta = document.querySelector(".pd-btn-primary");
          if (cta) cta.setAttribute("href", found.orderUrl);
        }
      })
      .catch(renderNotFound);
  }

  function start() {
    var params = new URLSearchParams(location.search);
    var key = params.get("key");
    var id = params.get("id");
    if (id) return loadScript(id);
    if (key && KEYS[key]) {
      var p = KEYS[key];
      renderProduct(p, { eyebrow: "VVIP KEY", query: "key=" + key });
      return;
    }
    renderIndex();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
