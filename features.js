(function () {
  "use strict";

  const OWNER_WHATSAPP = "6283182791150";
  const PRODUCTS = [
    {
      title: "VVIP Key / 1 Hari",
      price: "Rp10.000",
      features: [
        "Masa aktif 24 jam setelah aktivasi",
        "Key lisensi personal",
        "Status key dapat dicek online",
        "Panduan aktivasi",
        "Bantuan order melalui WhatsApp",
      ],
    },
    {
      title: "VVIP Key / 7 Hari",
      price: "Rp15.000",
      features: [
        "Masa aktif 7 × 24 jam setelah aktivasi",
        "Key lisensi personal",
        "Detail tanggal aktivasi dan berakhir",
        "Bantuan prioritas",
        "Pembaruan dari kanal resmi",
      ],
    },
    {
      title: "VVIP Key / 30 Hari",
      price: "Rp25.000",
      features: [
        "Masa aktif 30 × 24 jam setelah aktivasi",
        "Key lisensi personal",
        "Detail status dan tanggal berakhir",
        "VIP support",
        "Akses informasi pembaruan resmi",
      ],
    },
    {
      title: "VVIP Key / Lifetime",
      price: "Rp50.000",
      features: [
        "Akses jangka panjang",
        "Key lisensi personal",
        "Pengecekan status key online",
        "Panduan aktivasi",
        "Support owner melalui WhatsApp",
      ],
    },
  ];

  const escapeHtml = (value) =>
    String(value ?? "").replace(/[&<>'"]/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "'": "&#39;",
      '"': "&quot;",
    }[char]));

  const productForCard = (card) => {
    const text = card.textContent.toLowerCase();
    return PRODUCTS.find((product) => text.includes(product.title.toLowerCase().replace("vvip key / ", ""))) ||
      PRODUCTS.find((product) => text.includes(product.title.toLowerCase())) ||
      PRODUCTS[0];
  };

  function addScriptStoreLink() {
    if (document.querySelector('[data-nixx-script-store-link]')) return;
    const navs = document.querySelectorAll('.nav-links, .mobile-links, nav');
    navs.forEach((nav) => {
      if (nav.querySelector('[data-nixx-script-store-link]')) return;
      const link = document.createElement('a');
      link.href = '#nixx-script-store';
      link.textContent = 'Script Store';
      link.dataset.nixxScriptStoreLink = 'true';
      link.addEventListener('click', (e) => {
        e.preventDefault();
        document.querySelector('#nixx-script-store')?.scrollIntoView({behavior:'smooth', block:'start'});
      });
      nav.appendChild(link);
    });
  }

  function addFeatureHubLink() {
    document.querySelectorAll(".nav-links, .mobile-links").forEach((nav) => {
      if (nav.querySelector("[data-nixx-feature-link]")) return;
      const link = document.createElement("a");
      link.href = "#nixx-feature-hub";
      link.textContent = "Fitur";
      link.dataset.nixxFeatureLink = "true";
      link.addEventListener("click", (event) => {
        const target = document.querySelector("#nixx-feature-hub");
        if (!target) return;
        event.preventDefault();
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      nav.appendChild(link);
    });
  }

  const FEATURE_ICONS = {
    image: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="m4 17 5-4.5 4 3.5 3-2.5 4 3.5"/></svg>',
    music: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/></svg>',
    code: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m8 7-5 5 5 5"/><path d="m16 7 5 5-5 5"/><path d="m13 4-2 16"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.5l6.1-.9Z"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v10"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/></svg>',
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 21l1.9-5.4A8 8 0 1 1 21 12Z"/></svg>',
    game: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="7" width="19" height="10" rx="4"/><path d="M7 10v4M5 12h4"/><path d="M16.5 11.2h.01M18.5 13.2h.01"/></svg>',
    video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="12" height="12" rx="2"/><path d="m15 12 6-3.5v7L15 12Z"/></svg>',
    shop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h16l-1 11H5L4 9Z"/><path d="M8 9V7a4 4 0 0 1 8 0v2"/></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1"/></svg>',
  };

  const DEFAULT_FEATURES = [
    { id: "feat-cdn", title: "Nixx CDN", tag: "BARU", desc: "Upload gambar, langsung dapat link pendek nixx.lol.", href: "/cdn", cta: "Buka upload", icon: "image" },
    { id: "feat-music", title: "Nixx Music", tag: "GRATIS", desc: "Pemutar musik Android dengan lirik sinkron dan mode offline.", href: "/nixmusic", cta: "Lihat aplikasi", icon: "music" },
    { id: "feat-obfuscator", title: "Lua Obfuscator", tag: "TOOL", desc: "Rapikan dan lindungi source Lua langsung di browser.", href: "#nixx-lua-obfuscator", cta: "Buka tool", icon: "code" },
    { id: "feat-slot", title: "Slot fitur baru", tag: "SEGERA", desc: "Tempat fitur Nixx berikutnya. Mau fitur apa? Usul lewat Telegram.", href: "https://t.me/nixcooll", cta: "Usul fitur", icon: "plus", soon: true },
  ];

  let FEATURES = DEFAULT_FEATURES.slice();

  const safeFeatureHref = (value) => {
    const href = String(value ?? "").trim();
    if (!href) return "#";
    if (/^https?:\/\//i.test(href) || /^mailto:/i.test(href)) return href;
    if (href.startsWith("/") || href.startsWith("#")) return href;
    return "#";
  };

  function buildFeatureHub() {
    const section = document.createElement("section");
    section.id = "nixx-feature-hub";
    section.className = "nxf-hub";
    section.setAttribute("aria-label", "Pusat fitur Nixx");
    const cards = FEATURES.map((item) => {
      const href = safeFeatureHref(item.href);
      const external = /^https?:/i.test(href) ? ' target="_blank" rel="noopener noreferrer"' : "";
      const icon = FEATURE_ICONS[item.icon] || FEATURE_ICONS.star;
      return '<a class="nxf-card' + (item.soon ? " is-soon" : "") + '" href="' + escapeHtml(href) + '"' + external + '>' +
        '<span class="nxf-card-top"><span class="nxf-chip' + (item.soon ? " is-soon" : "") + '">' + escapeHtml(item.tag || "") + '</span>' +
        '<span class="nxf-arrow" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7"/><path d="M9 7h8v8"/></svg></span></span>' +
        '<span class="nxf-icon">' + icon + '</span>' +
        '<strong>' + escapeHtml(item.title || "") + '</strong>' +
        '<p>' + escapeHtml(item.desc || "") + '</p>' +
        '<span class="nxf-cta">' + escapeHtml(item.cta || "Buka") + ' <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg></span>' +
      '</a>';
    }).join("");
    section.innerHTML =
      '<div class="nxf-hub-inner">' +
        '<div class="nxf-hub-head">' +
          '<div>' +
            '<span class="nxf-hub-eyebrow">PUSAT FITUR</span>' +
            '<h2>Fitur Nixx,<br>tinggal pakai.</h2>' +
            '<p>Upload gambar langsung dapat link, putar musik, dan pakai tools lain. Fitur baru bakal muncul di sini.</p>' +
          '</div>' +
          '<a class="nxf-hub-more" href="/cdn">Buka upload gambar <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg></a>' +
        '</div>' +
        '<div class="nxf-hub-grid">' + cards + '</div>' +
      '</div>';
    section.addEventListener("click", (event) => {
      const link = event.target.closest?.('a[href^="#"]');
      if (!link) return;
      const target = document.querySelector(link.getAttribute("href"));
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    return section;
  }

  let featureLoadStarted = false;
  async function loadFeatureHub() {
    if (featureLoadStarted) return;
    featureLoadStarted = true;
    try {
      const response = await fetch(`/api/features?ts=${Date.now()}`, { cache: "no-store" });
      if (!response.ok) return;
      const data = await response.json();
      const list = Array.isArray(data?.features) ? data.features.filter((item) => item && item.title) : [];
      if (!list.length) return;
      FEATURES = list;
      const existing = document.getElementById("nixx-feature-hub");
      if (existing) existing.replaceWith(buildFeatureHub());
      else insertFeatureHub();
    } catch (error) {
      // Statis / offline: pakai daftar bawaan.
    }
  }
  window.addEventListener("nixx:features-updated", () => {
    featureLoadStarted = false;
    loadFeatureHub();
  });

  function insertFeatureHub() {
    const anchor = document.querySelector("main .marquee") || document.querySelector(".marquee") ||
      document.querySelector("main .hero") || document.querySelector(".hero");
    if (!anchor || !anchor.parentNode) return;
    const existing = document.getElementById("nixx-feature-hub");
    if (existing) {
      if (existing.previousElementSibling !== anchor) anchor.insertAdjacentElement("afterend", existing);
      return;
    }
    anchor.insertAdjacentElement("afterend", buildFeatureHub());
  }

  function addObfuscatorLink() {
    document.querySelectorAll(".nav-links, .mobile-links").forEach((nav) => {
      if (nav.querySelector("[data-nixx-obfuscator-link]")) return;
      const link = document.createElement("a");
      link.href = "#nixx-lua-obfuscator";
      link.textContent = "Lua Obfus";
      link.dataset.nixxObfuscatorLink = "true";
      link.addEventListener("click", (e) => {
        e.preventDefault();
        document.querySelector("#nixx-lua-obfuscator")?.scrollIntoView({behavior:"smooth", block:"start"});
      });
      nav.appendChild(link);
    });
  }

  function addNavLink() {
    document.querySelectorAll(".nav-links, .mobile-links").forEach((nav) => {
      if (nav.querySelector("[data-feature-license-link]")) return;
      const link = document.createElement("a");
      link.href = "#roblox-access";
      link.textContent = "Cek key";
      link.dataset.featureLicenseLink = "true";
      nav.appendChild(link);
    });
  }

  function openOrder(product) {
    closeModal();
    const backdrop = document.createElement("div");
    backdrop.className = "feature-extension feature-modal-backdrop";
    backdrop.innerHTML = `
      <div class="feature-modal" role="dialog" aria-modal="true" aria-labelledby="feature-order-title">
        <button class="feature-close" type="button" aria-label="Tutup">×</button>
        <span class="feature-eyebrow">DETAIL PRODUK</span>
        <h2 id="feature-order-title">${escapeHtml(product.title)}</h2>
        <p class="feature-price">${escapeHtml(product.price)}</p>
        <ul class="feature-list">${product.features.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
        <div class="feature-form">
          <label for="feature-buyer-name">Nama / username</label>
          <input id="feature-buyer-name" autocomplete="name" placeholder="Masukkan nama atau username" required>
          <label for="feature-buyer-note">Catatan (opsional)</label>
          <input id="feature-buyer-note" placeholder="Contoh: mau proses sekarang">
          <button class="feature-submit" type="button">Lanjut ke WhatsApp ↗</button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);

    const remove = () => backdrop.remove();
    backdrop.querySelector(".feature-close").addEventListener("click", remove);
    backdrop.addEventListener("click", (event) => {
      if (event.target === backdrop) remove();
    });
    const nameInput = backdrop.querySelector("#feature-buyer-name");
    backdrop.querySelector(".feature-submit").addEventListener("click", () => {
      const name = nameInput.value.trim();
      const note = backdrop.querySelector("#feature-buyer-note").value.trim();
      if (!name) {
        nameInput.focus();
        return;
      }
      const message = [
        `Halo Nixx, saya mau order ${product.title} (${product.price}).`,
        `Nama/username: ${name}.`,
        note ? `Catatan: ${note}` : "",
      ].filter(Boolean).join(" ");
      window.open(`https://wa.me/${OWNER_WHATSAPP}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
      remove();
    });
    document.addEventListener("keydown", function onEscape(event) {
      if (event.key === "Escape") {
        remove();
        document.removeEventListener("keydown", onEscape);
      }
    });
    nameInput.focus();
  }

  function statusCard(data, input) {
    const status = String(data.status || (data.active ? "active" : data.code || "unknown")).toUpperCase();
    const label = ({ ACTIVE: "AKTIF", ISSUED: "BELUM AKTIF", EXPIRED: "KEDALUWARSA", REVOKED: "DICABUT" })[status] || status;
    const expiry = data.expiresAt ? new Date(data.expiresAt).toLocaleString("id-ID") : "Belum diaktifkan";
    const plan = data.planDays ? `${data.planDays} Hari` : "-";
    return `
      <div class="feature-key-result ${data.active ? "is-active" : "is-inactive"}">
        <div class="feature-key-result-head"><strong>${escapeHtml(data.message || "Status key")}</strong><b>${label}</b></div>
        <div class="feature-key-grid">
          <span>Pembeli<strong>${escapeHtml(data.customer || "-")}</strong></span>
          <span>Paket<strong>${escapeHtml(plan)}</strong></span>
          <span>Berakhir<strong>${escapeHtml(expiry)}</strong></span>
          <span>Key<strong>${escapeHtml(data.key || input)}</strong></span>
        </div>
      </div>
    `;
  }

  function insertLicenseSection() {
    if (document.querySelector("#license-check") || !document.querySelector(".products-section")) return;
    const section = document.createElement("section");
    section.id = "license-check";
    section.className = "feature-extension feature-license-section";
    section.innerHTML = `
      <div class="feature-license-wrap">
        <div>
          <span class="feature-eyebrow">LICENSE STATUS</span>
          <h2>Cek key kamu.</h2>
          <p>Masukkan key untuk melihat status dan masa aktif dari server lisensi.</p>
        </div>
        <form class="feature-license-form">
          <label for="feature-license-key">License key</label>
          <div class="feature-license-input">
            <input id="feature-license-key" placeholder="NIXX-XXXX-XXXX-XXXX" autocomplete="off" required>
            <button class="feature-submit" type="submit">Cek key</button>
          </div>
          <output class="feature-license-output" role="status"></output>
        </form>
      </div>
    `;
    document.querySelector(".products-section").insertAdjacentElement("afterend", section);
    section.querySelector("form").addEventListener("submit", async (event) => {
      event.preventDefault();
      const input = section.querySelector("#feature-license-key");
      const output = section.querySelector(".feature-license-output");
      const key = input.value.trim();
      if (!key) return;
      output.innerHTML = `<div class="feature-key-loading">Memeriksa key...</div>`;
      try {
        const response = await fetch("/api/license/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ key }),
        });
        const data = await response.json();
        output.innerHTML = statusCard(data, key);
      } catch (error) {
        output.innerHTML = `<div class="feature-key-error">${escapeHtml(error.message || "API license belum tersambung.")}</div>`;
      }
    });
  }


  function insertRobloxAccessSection(){
    if(document.querySelector("#roblox-access") || !document.querySelector(".products-section")) return;
    const section=document.createElement("section");
    section.id="roblox-access";
    section.className="feature-extension feature-license-section nixx-roblox-access-section";
    section.innerHTML=`<div class="feature-license-wrap"><div><span class="feature-eyebrow">ROBLOX ACCESS</span><h2>Akses pakai username.</h2><p>Cukup masukkan username Roblox. Akses aktif 24 jam dan setelah habis bisa daftar lagi.</p><div class="nixx-access-points"><span>✓ Tanpa license key</span><span>✓ 1 akun Roblox = 1 akses aktif</span><span>✓ Reset otomatis setelah 24 jam</span></div></div><form class="feature-license-form nixx-roblox-access-form"><label for="nixx-roblox-username">Username Roblox</label><div class="feature-license-input"><input id="nixx-roblox-username" maxlength="20" autocomplete="off" placeholder="Contoh: Nixxcooll" required><button class="feature-submit" type="submit">Aktifkan Akses</button></div><output class="feature-license-output" role="status"></output></form></div>`;
    document.querySelector(".products-section").insertAdjacentElement("afterend",section);
    const form=section.querySelector("form"), input=section.querySelector("#nixx-roblox-username"), output=section.querySelector("output"), btn=section.querySelector("button");
    form.addEventListener("submit",async e=>{e.preventDefault(); const username=input.value.trim(); if(!username)return; btn.disabled=true; btn.textContent="Checking..."; output.innerHTML=`<div class="feature-key-loading">Mencari akun Roblox dan memeriksa akses...</div>`; try{const r=await fetch("/api/roblox/access",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username})}); const d=await r.json(); const exp=d.expiresAt?new Date(d.expiresAt).toLocaleString("id-ID"):"-"; output.innerHTML=`<div class="feature-key-result ${d.active?"is-active":"is-inactive"}"><div class="feature-key-result-head"><strong>${escapeHtml(d.message||"Status akses")}</strong><b>${d.active?"AKTIF":"DITOLAK"}</b></div><div class="feature-key-grid"><span>Username<strong>@${escapeHtml(d.username||username)}</strong></span><span>User ID<strong>${escapeHtml(d.userId||"-")}</strong></span><span>Berakhir<strong>${escapeHtml(exp)}</strong></span><span>Sisa<strong>${escapeHtml(formatAccessTime(d.remainingSeconds))}</strong></span></div></div>`;}catch(err){output.innerHTML=`<div class="feature-key-error">${escapeHtml(err.message||"Gagal menghubungi server.")}</div>`;}finally{btn.disabled=false;btn.textContent="Aktifkan Akses";}});
  }

  function formatAccessTime(sec){let s=Math.max(0,Math.floor(Number(sec)||0));const d=Math.floor(s/86400);s%=86400;const h=Math.floor(s/3600);s%=3600;const m=Math.floor(s/60);const x=s%60;return d?`${d}h ${h}j ${m}m`:h?`${h}j ${m}m ${x}d`:m?`${m}m ${x}d`:`${x}d`;}

  function closeModal() {
    document.querySelectorAll(".feature-modal-backdrop").forEach((modal) => modal.remove());
  }


  let announcementReady = false;

  async function insertAnnouncement() {
    if (announcementReady || document.querySelector("[data-nixx-announcement]")) return;
    announcementReady = true;
    try {
      const response = await fetch("/api/announcement?ts=" + Date.now(), { cache: "no-store" });
      if (!response.ok) return;
      const data = await response.json();
      const a = data.announcement;
      if (!a?.enabled || !a.text) return;
      if (document.querySelector("[data-nixx-announcement]")) return;
      const banner = document.createElement("div");
      banner.dataset.nixxAnnouncement = "true";
      banner.className = `nixx-announcement nixx-announcement-${(a.type || "info").replace(/[^a-z]/g, "")}`;
      banner.innerHTML = `<div class="nixx-announcement-inner"><span class="nixx-announcement-dot" aria-hidden="true"></span><p class="nixx-announcement-copy"><span class="nixx-announcement-label">Info terbaru</span><span class="nixx-announcement-text">${escapeHtml(a.text)}</span></p></div>`;
      document.body.prepend(banner);
    } catch (_) {
      // biar bisa dicoba lagi kalau request gagal
      announcementReady = false;
    }
  }

  function init() {
    addNavLink();
    addScriptStoreLink();
    addObfuscatorLink();
    addFeatureHubLink();
    insertFeatureHub();
    loadFeatureHub();
    insertLicenseSection();
    insertRobloxAccessSection();
    insertAnnouncement();
  }

  document.addEventListener("click", (event) => {
    const button = event.target.closest?.(".product-card button");
    if (button) {
      event.preventDefault();
      event.stopPropagation();
      openOrder(productForCard(button.closest(".product-card")));
    }
  }, true);

  const observer = new MutationObserver(init);
  observer.observe(document.body, { childList: true, subtree: true });
  init();
})();
// NIXXTEAM Script Product Store — rendered ABOVE the VVIP Key products.
(function initNixxScriptProductStore(){
  "use strict";
  let items=[]; let section=null; let loading=false;
  const esc=(v)=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const productFingerprint=(p)=>[p.title,p.price,p.badge,p.version,p.category,p.description,p.orderLabel,p.orderUrl,p.featured?"featured":"standard",...(Array.isArray(p.features)?p.features:[])].map(x=>String(x??"").trim().toLowerCase()).join("|");
  const uniqueProducts=(list)=>{const seen=new Set();return (Array.isArray(list)?list:[]).filter(p=>{const key=productFingerprint(p);if(seen.has(key))return false;seen.add(key);return true;});};
  const safeUrl=(v)=>{try{const u=new URL(String(v||""),location.origin);return /^https?:$/.test(u.protocol)?u.href:"";}catch{return "";}};
  const waitForProducts=()=>new Promise(resolve=>{const pick=()=>document.querySelector(".products-section")||document.querySelector('section[id="produk"]');if(pick())return resolve(pick());const observer=new MutationObserver(()=>{const el=pick();if(el){observer.disconnect();resolve(el);}});observer.observe(document.documentElement,{childList:true,subtree:true});setTimeout(()=>{observer.disconnect();resolve(pick());},12000);});
  async function ensureSection(){if(section?.isConnected)return section;const anchor=await waitForProducts();if(!anchor)return null;section=document.createElement("section");section.id="nixx-script-store";section.className="nixx-script-section nixx-script-products-top";section.dataset.nixxScriptStore="true";section.innerHTML=`<div class="nixx-script-inner"><div class="nixx-script-head"><div><span class="feature-eyebrow">PRODUK SCRIPT NIXXTEAM</span><h2>Produk Script.</h2><p>Script pilihan yang tampil otomatis di sini, lengkap dengan cover, harga, versi, dan detail produk.</p></div><span class="nixx-script-count">0 PRODUK</span></div><div class="nixx-script-grid"></div></div>`;anchor.insertAdjacentElement("beforebegin",section);return section;}
  function openDetail(product){document.querySelector("#nixxScriptProductModal")?.remove();const img=safeUrl(product.imageUrl);const features=Array.isArray(product.features)?product.features:[];const modal=document.createElement("div");modal.id="nixxScriptProductModal";modal.className="nixx-script-modal";modal.innerHTML=`<div class="nixx-script-modal-backdrop"></div><div class="nixx-script-modal-box"><button class="nixx-script-close" type="button">×</button>${img?`<img class="nixx-script-modal-cover" src="${esc(img)}" alt="${esc(product.title)}">`:''}<div class="nixx-script-modal-body"><span class="nixx-script-category">${esc(product.badge||product.category||"SCRIPT ROBLOX")}</span><h2>${esc(product.title)}</h2><strong class="nixx-script-modal-price">${esc(product.price)}</strong><p>${esc(product.description||"")}</p>${features.length?`<h3>Isi produk</h3><ul class="nixx-script-detail-list">${features.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:''}<div class="nixx-script-detail-meta"><span>Versi<b>${esc(product.version||"Latest")}</b></span><span>Kategori<b>${esc(product.category||"Script Roblox")}</b></span></div><div class="nixx-script-detail-actions"><a class="button button-primary" href="${esc(safeUrl(product.orderUrl)||`https://wa.me/6283182791150?text=${encodeURIComponent(`Halo Nixx, saya mau order ${product.title} (${product.price}).`)}`)}" target="_blank" rel="noopener noreferrer">${esc(product.orderLabel||"Order Sekarang")} ↗</a>${safeUrl(product.scriptUrl)?`<a class="button" href="${esc(safeUrl(product.scriptUrl))}" target="_blank" rel="noopener noreferrer">Lihat SC ↗</a>`:''}</div></div></div>`;document.body.appendChild(modal);const close=()=>modal.remove();modal.querySelector(".nixx-script-close").onclick=close;modal.querySelector(".nixx-script-modal-backdrop").onclick=close;}
  function render(){if(!section)return;section.hidden=!items.length;if(!items.length)return;section.querySelector(".nixx-script-count").textContent=`${items.length} PRODUK`;const grid=section.querySelector(".nixx-script-grid");grid.innerHTML=items.map((p,i)=>{const img=safeUrl(p.imageUrl);const feats=Array.isArray(p.features)?p.features:[];return `<article class="nixx-script-card ${p.featured?'is-featured':''}" data-index="${i}"><div class="nixx-script-media">${img?`<img class="nixx-script-cover" src="${esc(img)}" alt="${esc(p.title)}" loading="lazy">`:'<div class="nixx-script-cover nixx-script-cover-empty">NIXXTEAM</div>'}${p.featured?'<span class="nixx-featured">UNGGULAN</span>':''}</div><div class="nixx-script-body"><span class="nixx-script-category">${esc(p.badge||p.category||"SCRIPT ROBLOX")}</span><h3>${esc(p.title)}</h3><strong class="nixx-script-price">${esc(p.price)}</strong><p>${esc(p.description||"")}</p><div class="nixx-script-meta"><span>${esc(p.version||"Latest")}</span><span>${feats.length} FITUR</span></div><div class="nixx-script-actions"><a class="button nixx-detail-button" href="/produk?id=${encodeURIComponent(p.id)}">Lihat Detail</a><a class="button button-primary" href="${esc(safeUrl(p.orderUrl)||`https://wa.me/6283182791150?text=${encodeURIComponent(`Halo Nixx, saya mau order ${p.title} (${p.price}).`)}`)}" target="_blank" rel="noopener noreferrer">${esc(p.orderLabel||"Order Sekarang")} ↗</a></div></div></article>`;}).join("");}
  async function load(){if(loading)return;loading=true;try{if(!section)await ensureSection();const r=await fetch(`/api/scripts?ts=${Date.now()}`,{cache:"no-store"});if(!r.ok)return;const d=await r.json();items=uniqueProducts(d.scripts);render();}catch(_){}finally{loading=false;}}
  window.addEventListener("nixx:script-published",()=>load());load();setInterval(load,8000);document.addEventListener("visibilitychange",()=>{if(!document.hidden)load();});
})();


// NIXX UI polish — compact reseller + light/dark toggle.
(function initNixxUiPolish(){
  "use strict";
  function compactReseller(){
    const panel=document.querySelector("#reseller .reseller-panel");
    if(!panel || panel.dataset.nixxCompactReady) return;
    const left=panel.children[0];
    if(!left) return;
    left.innerHTML=`<span class="eyebrow">03 / bangun circle</span>
      <h2>Reseller Nixx.</h2>
      <p>Bangun store dan versi script kamu sendiri dalam satu paket.</p>
      <div class="nixx-mini-benefits">
        <div><b>🔑 Akses Reseller</b><span>Jual kembali akses Nixx.</span></div>
        <div><b>💻 Source Code</b><span>Edit dan kembangkan script.</span></div>
        <div><b>🛒 Web Store</b><span>Store siap dikembangkan.</span></div>
      </div>
      <div class="hero-actions"><a class="button button-dark" href="https://wa.me/6283182791150?text=${encodeURIComponent("Halo Nixx, saya mau gabung Reseller Nixx (Rp120.000).")}" target="_blank" rel="noopener noreferrer">Gabung Reseller ↗</a></div>`;
    panel.dataset.nixxCompactReady="1";
  }
  function addThemeToggle(){
    if(document.querySelector("[data-nixx-theme-toggle]")) return;
    const actions=document.querySelector(".nav-actions");
    if(!actions) return;

    const root=document.documentElement;
    const saved=localStorage.getItem("nixx-theme");
    const prefersDark=window.matchMedia?window.matchMedia("(prefers-color-scheme: dark)").matches:false;
    const initial=saved?saved==="dark":prefersDark;

    const button=document.createElement("button");
    button.type="button";
    button.className="nixx-theme-toggle";
    button.dataset.nixxThemeToggle="1";
    button.setAttribute("role","switch");
    button.innerHTML='<span class="nixx-theme-thumb" aria-hidden="true">'+
      '<svg class="nixx-theme-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.6v2.2M12 19.2v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.6 12h2.2M19.2 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/></svg>'+
      '<svg class="nixx-theme-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 14.3A8.6 8.6 0 0 1 9.7 3.5a8.6 8.6 0 1 0 10.8 10.8Z"/></svg>'+
      '</span>';

    const apply=(dark,animate)=>{
      if(animate){
        root.classList.add("nixx-theming");
        setTimeout(()=>root.classList.remove("nixx-theming"),420);
      }
      root.classList.toggle("dark",dark);
      document.body.classList.toggle("nixx-dark",dark);
      root.style.colorScheme=dark?"dark":"light";
      button.setAttribute("aria-checked",String(dark));
      button.setAttribute("aria-label",dark?"Aktifkan mode terang":"Aktifkan mode gelap");
      button.title=dark?"Mode terang":"Mode gelap";
    };

    apply(initial,false);
    button.addEventListener("click",()=>{
      const dark=!root.classList.contains("dark");
      apply(dark,true);
      localStorage.setItem("nixx-theme",dark?"dark":"light");
    });
    actions.prepend(button);
  }
  function buildSidebar(){
    const header=document.querySelector(".site-header .nav-wrap");
    const navLinks=document.querySelector(".nav-links");
    const actions=document.querySelector(".nav-actions");
    if(!header || !navLinks || !actions) return;

    let btn=document.querySelector("[data-nixx-menu]");
    if(!btn){
      btn=document.createElement("button");
      btn.type="button";
      btn.className="nixx-menu-btn";
      btn.dataset.nixxMenu="1";
      btn.setAttribute("aria-label","Buka menu");
      btn.setAttribute("aria-expanded","false");
      btn.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
      actions.prepend(btn);
    }

    let overlay=document.querySelector("[data-nixx-sidebar-overlay]");
    let drawer=document.querySelector("[data-nixx-sidebar]");
    if(!overlay){
      overlay=document.createElement("div");
      overlay.className="nixx-sidebar-overlay";
      overlay.dataset.nixxSidebarOverlay="1";
      document.body.appendChild(overlay);
    }
    if(!drawer){
      drawer=document.createElement("aside");
      drawer.className="nixx-sidebar";
      drawer.dataset.nixxSidebar="1";
      drawer.innerHTML=
        '<div class="nixx-sidebar-head">'+
          '<div class="nixx-sidebar-brand"><span class="nixx-sidebar-mark">N</span><span class="nixx-sidebar-name">nixx <small>store</small></span></div>'+
          '<button type="button" class="nixx-sidebar-close" aria-label="Tutup menu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button>'+
        '</div>'+
        '<nav class="nixx-sidebar-nav" aria-label="Menu navigasi"></nav>'+
        '<div class="nixx-sidebar-foot"><span>Nixx Store</span><span>VVIP · Script · Music</span></div>';
      document.body.appendChild(drawer);
    }

    const nav=drawer.querySelector(".nixx-sidebar-nav");
    const links=[...navLinks.querySelectorAll("a")].map(a=>({href:a.getAttribute("href")||"#", text:a.textContent.trim()}));
    if(!links.some(l=>l.href==="#nixx-feature-hub")) links.unshift({href:"#nixx-feature-hub", text:"Pusat Fitur"});
    if(!links.some(l=>l.href==="/cdn")) links.push({href:"/cdn", text:"Nixx CDN"});
    const key=links.map(l=>l.href+"|"+l.text).join("||");
    if(nav.dataset.key!==key){
      nav.dataset.key=key;
      nav.innerHTML=links.map(l=>{
        const isExternal = /^https?:/i.test(l.href);
        return '<a href="'+l.href.replace(/"/g,"&quot;")+'"'+(isExternal?" target=\"_blank\" rel=\"noopener noreferrer\"":"")+'><span>'+l.text.replace(/</g,"&lt;")+'</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></a>';
      }).join("");
    }

    const close=()=>{
      drawer.classList.remove("open");
      overlay.classList.remove("open");
      btn.setAttribute("aria-expanded","false");
      document.body.style.overflow="";
    };
    const open=()=>{
      drawer.classList.add("open");
      overlay.classList.add("open");
      btn.setAttribute("aria-expanded","true");
      document.body.style.overflow="hidden";
    };

    if(!btn.dataset.bound){
      btn.dataset.bound="1";
      btn.addEventListener("click",()=>drawer.classList.contains("open")?close():open());
    }
    if(!overlay.dataset.bound){
      overlay.dataset.bound="1";
      overlay.addEventListener("click",close);
    }
    const closeBtn=drawer.querySelector(".nixx-sidebar-close");
    if(closeBtn && !closeBtn.dataset.bound){ closeBtn.dataset.bound="1"; closeBtn.addEventListener("click",close); }
    if(!drawer.dataset.bound){
      drawer.dataset.bound="1";
      drawer.addEventListener("click",(e)=>{ const a=e.target.closest("a"); if(a) close(); });
      document.addEventListener("keydown",(e)=>{ if(e.key==="Escape") close(); });
    }
  }

  function buildDonation(){
    if(document.querySelector("[data-nixx-donate]")) return;
    const footer=document.querySelector("footer.site-footer, footer");
    if(!footer || !footer.parentNode) return;

    const sec=document.createElement("section");
    sec.className="nixx-donate";
    sec.dataset.nixxDonate="1";
    sec.setAttribute("aria-label","Dukungan");
    sec.innerHTML=
      '<div class="nixx-donate-inner">'+
        '<div class="nixx-donate-copy">'+
          '<span class="nixx-donate-eyebrow">Dukung Nixx</span>'+
          '<h2>Dukung project ini<br>tetap berkembang.</h2>'+
          '<p>Nixx Music dan tools di sini gratis dipakai. Kalau kamu terbantu, bisa kasih dukungan lewat Saweria atau Sociabuzz.</p>'+
        '</div>'+
        '<div class="nixx-donate-actions">'+
          '<a class="nixx-donate-card" href="https://saweria.co/nixxyes" target="_blank" rel="noopener noreferrer">'+
            '<span class="nixx-donate-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7.5A2.5 2.5 0 0 1 6.5 5h11A2.5 2.5 0 0 1 20 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z"/><path d="M4 9h16"/><path d="M7.5 15h3"/></svg></span>'+
            '<span class="nixx-donate-card-main"><b>Saweria</b><small>Tip cepat & simpel</small></span>'+
            '<span class="nixx-donate-arrow" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7"/><path d="M9 7h8v8"/></svg></span>'+
          '</a>'+
          '<a class="nixx-donate-card" href="https://sociabuzz.com/nixxyes" target="_blank" rel="noopener noreferrer">'+
            '<span class="nixx-donate-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-4.4-9.3-8.7C.6 8.4 2.3 5 5.7 4.4c2-.4 4 .3 5.3 1.9 1.3-1.6 3.3-2.3 5.3-1.9 3.4.6 5.1 4 3 7.9C19 16.6 12 21 12 21Z"/></svg></span>'+
            '<span class="nixx-donate-card-main"><b>Sociabuzz</b><small>Dukung lewat Sociabuzz</small></span>'+
            '<span class="nixx-donate-arrow" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7"/><path d="M9 7h8v8"/></svg></span>'+
          '</a>'+
        '</div>'+
      '</div>';

    footer.parentNode.insertBefore(sec, footer);
  }

  function addDeterrents(){
    if(window.__nixxGuard) return; window.__nixxGuard = true;
    document.addEventListener("contextmenu", (e) => {
      const t = e.target;
      if (t && (t.closest("input,textarea,[contenteditable='true']"))) return;
      e.preventDefault();
    });
    document.addEventListener("keydown", (e) => {
      const k = (e.key || "").toLowerCase();
      const ctrl = e.ctrlKey || e.metaKey;
      if (k === "f12") return e.preventDefault();
      if (ctrl && k === "u") return e.preventDefault();
      if (ctrl && k === "s") return e.preventDefault();
      if (ctrl && k === "p") return e.preventDefault();
      if (ctrl && e.shiftKey && ["i","j","c"].includes(k)) return e.preventDefault();
    });
    document.addEventListener("dragstart", (e) => {
      if (e.target && e.target.closest("img")) e.preventDefault();
    });
  }


  function buildMusicPlayer(){
    if (document.querySelector("[data-nixx-music-player]")) return;
    const tracks = [
      { title: "Blue", artist: "yung kai", src: "/assets/audio/blue-yung-kai.mp3" },
      { title: "First Love Flicker", artist: "Tunetrove", src: "/assets/audio/first-love-flicker.mp3" }
    ];
    let i = 0, playing = false;
    const audio = new Audio(tracks[0].src);
    audio.preload = "none";

    const wrap = document.createElement("div");
    wrap.className = "nixx-player";
    wrap.dataset.nixxMusicPlayer = "1";
    wrap.innerHTML =
      '<button type="button" class="nixx-player-toggle" aria-label="Putar musik" aria-pressed="false">' +
        '<svg class="nixx-player-icon-play" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l10-6.5z"/></svg>' +
        '<svg class="nixx-player-icon-pause" viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h3.5v14H7zm6.5 0H17v14h-3.5z"/></svg>' +
      '</button>' +
      '<div class="nixx-player-body">' +
        '<span class="nixx-player-label">Now playing</span>' +
        '<span class="nixx-player-title"></span>' +
      '</div>' +
      '<button type="button" class="nixx-player-next" aria-label="Lagu berikutnya">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 7l6 5-6 5V7z"/><path d="M13 7l6 5-6 5V7z"/></svg>' +
      '</button>';

    document.body.appendChild(wrap);
    const btn = wrap.querySelector(".nixx-player-toggle");
    const next = wrap.querySelector(".nixx-player-next");
    const title = wrap.querySelector(".nixx-player-title");
    const label = wrap.querySelector(".nixx-player-label");

    function render(){
      const t = tracks[i];
      title.textContent = t.title + " — " + t.artist;
      label.textContent = playing ? "Now playing" : "Music";
      btn.setAttribute("aria-pressed", String(playing));
      btn.setAttribute("aria-label", playing ? "Jeda musik" : "Putar musik");
      wrap.classList.toggle("is-playing", playing);
    }
    async function play(){
      try { await audio.play(); playing = true; } catch(e){ playing = false; }
      render();
    }
    function pause(){ audio.pause(); playing = false; render(); }
    function load(idx, autoplay){
      i = (idx + tracks.length) % tracks.length;
      audio.src = tracks[i].src;
      audio.load();
      if (autoplay) play(); else render();
    }
    btn.addEventListener("click", () => { playing ? pause() : play(); });
    next.addEventListener("click", () => load(i + 1, true));
    audio.addEventListener("ended", () => load(i + 1, true));
    audio.addEventListener("play", () => { playing = true; render(); });
    audio.addEventListener("pause", () => { playing = false; render(); });
    render();
  }

  function init(){compactReseller();addThemeToggle();buildSidebar();buildDonation();addDeterrents();buildMusicPlayer();}
  const observer=new MutationObserver(init); observer.observe(document.body,{childList:true,subtree:true}); init();
})();

/* ============================================================
   Nixx enhancements: product detail links + live testimonials
   ============================================================ */
(function initNixxEnhancements() {
  "use strict";

  var esc = function (v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };

  var starSvg = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4 6.2 20.5l1.1-6.5L2.6 9.4l6.5-.9L12 2.6z"/></svg>';

  /* --- Tautan "Lihat detail" pada kartu produk VVIP --- */
  function decorateProductCards() {
    var cards = document.querySelectorAll(".product-card");
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      if (card.getAttribute("data-nixx-detail")) continue;
      var testid = card.getAttribute("data-testid") || "";
      var match = testid.match(/card-product-([A-Za-z0-9]+)/);
      var key = match ? match[1] : String(i + 1).padStart(2, "0");
      var anchor = document.createElement("a");
      anchor.className = "nixx-card-detail-link";
      anchor.href = "/produk?key=" + encodeURIComponent(key);
      anchor.innerHTML = "Lihat detail " + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
      var detail = card.querySelector(".product-detail");
      if (detail) detail.insertAdjacentElement("afterend", anchor);
      else card.appendChild(anchor);
      card.setAttribute("data-nixx-detail", "1");
    }
  }

  /* --- Seksi testimoni dari Owner Panel --- */
  var testiSection = null;
  var lastTestimonials = [];

  function placeSection() {
    var anchor =
      document.querySelector("#faq") ||
      document.querySelector(".contact-section") ||
      document.querySelector("footer");
    if (testiSection && testiSection.isConnected) {
      if (anchor && anchor.parentNode && testiSection.nextElementSibling !== anchor) {
        anchor.parentNode.insertBefore(testiSection, anchor);
      }
      return testiSection;
    }
    var section = document.createElement("section");
    section.id = "nixx-testimonials";
    section.className = "nixx-testimonials";
    section.setAttribute("data-nixx-testimonials", "true");
    section.hidden = true;
    section.innerHTML =
      '<div class="nixx-testimonials-head">' +
        '<div><span class="feature-eyebrow">KATA PEMBELI</span><h2>Kata mereka yang sudah coba.</h2>' +
        '<p>Ulasan asli dari pembeli VVIP Key dan script NixxTeam.</p></div>' +
        '<span class="nixx-testimonials-count" data-testi-count>0 ULASAN</span>' +
      "</div>" +
      '<div class="nixx-testimonials-grid" data-testi-grid></div>';

    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(section, anchor);
    else {
      var main = document.querySelector("#root") || document.querySelector("main") || document.body;
      main.appendChild(section);
    }
    testiSection = section;
    return section;
  }

  function renderTestimonials(list) {
    var section = placeSection();
    if (!section) return;
    lastTestimonials = Array.isArray(list) ? list : [];
    var grid = section.querySelector("[data-testi-grid]");
    var count = section.querySelector("[data-testi-count]");
    var items = Array.isArray(list) ? list.slice(0, 12) : [];
    if (!items.length) {
      section.hidden = true;
      return;
    }
    section.hidden = false;
    if (count) count.textContent = items.length + " ULASAN";
    grid.innerHTML = items.map(function (item) {
      var rating = Math.min(5, Math.max(1, Math.round(Number(item.rating) || 5)));
      var stars = "";
      for (var s = 0; s < rating; s++) stars += starSvg;
      var initial = String(item.name || "N").trim().charAt(0).toUpperCase() || "N";
      return (
        '<article class="nixx-testimonial">' +
          '<div class="nixx-testimonial-stars" aria-label="' + rating + ' dari 5">' + stars + "</div>" +
          '<p class="nixx-testimonial-quote">&ldquo;' + esc(item.message) + '&rdquo;</p>' +
          '<div class="nixx-testimonial-person">' +
            '<span class="nixx-testimonial-avatar" aria-hidden="true">' + esc(initial) + "</span>" +
            "<div><b>" + esc(item.name) + "</b><span>" + esc(item.role || "Pembeli Nixx") + "</span></div>" +
          "</div>" +
        "</article>"
      );
    }).join("");
  }

  function loadTestimonials() {
    fetch("/api/testimonials?ts=" + Date.now(), { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data) return;
        renderTestimonials(data.testimonials);
      })
      .catch(function () {});
  }

  function tick() {
    decorateProductCards();
    var section = placeSection();
    if (section && lastTestimonials.length) {
      var grid = section.querySelector("[data-testi-grid]");
      if (grid && !grid.querySelector(".nixx-testimonial")) renderTestimonials(lastTestimonials);
    }
  }

  var observer = new MutationObserver(tick);
  observer.observe(document.body, { childList: true, subtree: true });
  tick();
  loadTestimonials();
  setInterval(loadTestimonials, 30000);
  window.addEventListener("nixx:testimonials-updated", loadTestimonials);
})();
