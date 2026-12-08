(() => {
  "use strict";

  const root = document.getElementById("menuRoot");
  const config = window.AURA_MENU_CONFIG;
  const templateFiles = {
    modern: "c.html",
    orbit: "b.html",
    maison: "a.html",
    taste3d: "d.html",
  };
  const copy = {
    tr: {
      loading: "Menü yükleniyor…",
      notFound: "Menü henüz yayında değil",
      notFoundText:
        "Bu adres bulunamadı veya menü hâlâ AuraDigital onayını bekliyor.",
      home: "AuraMenu ana sayfa",
    },
    en: {
      loading: "Loading menu…",
      notFound: "Menu is not live yet",
      notFoundText:
        "This address does not exist or the menu is still waiting for AuraDigital approval.",
      home: "AuraMenu home",
    },
    ar: {
      loading: "جارٍ تحميل القائمة…",
      notFound: "القائمة غير منشورة بعد",
      notFoundText:
        "هذا الرابط غير موجود أو أن القائمة ما زالت بانتظار موافقة AuraDigital.",
      home: "الصفحة الرئيسية",
    },
  };

  const esc = (value) =>
    String(value ?? "").replace(
      /[&<>'"]/g,
      (character) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          "'": "&#39;",
          '"': "&quot;",
        })[character],
    );

  function slug() {
    const query = new URLSearchParams(location.search).get("slug");
    if (query) return query.toLowerCase().replace(/[^a-z0-9-]/g, "");
    const part = location.pathname.split("/").filter(Boolean)[0] || "";
    return ["menu.html", "404.html", "index.html"].includes(part)
      ? ""
      : part.toLowerCase().replace(/[^a-z0-9-]/g, "");
  }

  function locked(message) {
    const language = localStorage.getItem("auraMenuUiLanguage") || "tr";
    const t = copy[language] || copy.tr;
    document.documentElement.lang = language;
    document.body.dir = language === "ar" ? "rtl" : "ltr";
    root.innerHTML = `<section class="menu-locked"><span>🔒</span><h1>${esc(t.notFound)}</h1><p>${esc(message || t.notFoundText)}</p><a href="/index.html?lang=${language}">${esc(t.home)}</a></section>`;
  }

  function analytics(menu, event, lang, item) {
    if (navigator.globalPrivacyControl || navigator.doNotTrack === "1") return;
    const query = new URLSearchParams(location.search);
    const isTouch = matchMedia("(pointer: coarse)").matches;
    const device = isTouch ? (Math.min(screen.width, screen.height) > 550 ? "tablet" : "mobile") : "desktop";
    const table = query.get("t") || query.get("table");
    const source = query.get("src") || (table ? "qr" : "direct");
    fetch(`${config.apiBase}/sites/${encodeURIComponent(menu.slug)}/analytics`, {
      method: "POST", credentials: "omit", keepalive: true, headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event, lang, item, source, device, table }),
    }).catch(() => {});
  }

  async function renderTemplate(menu) {
    // AuraMenu 2.0: the 30 collection IDs (std-01…pre-30) render with the shared menu engine (menu-v2.html).
    const v2 = window.AURAMENU_V2 && window.AURAMENU_V2.isV2(menu.templateId);
    const templateFile = v2 ? "" : Object.hasOwn(templateFiles,menu.templateId) ? templateFiles[menu.templateId] : templateFiles.modern;
    const frame = document.createElement("iframe");
    frame.className = "public-template-frame";
    frame.title = `${menu.businessName} menu`;
    document.body.className = "has-template-frame";
    root.innerHTML = "";
    root.append(frame);
    const targetOrigin = location.origin === "null" ? "*" : location.origin;
    const sendMenu = () =>
      frame.contentWindow?.postMessage(
        { type: "auramenu:render", menu, draft: false },
        targetOrigin,
      );
    window.addEventListener("message", (event) => {
      if (location.origin !== "null" && event.origin !== location.origin) return;
      if (event.source !== frame.contentWindow) return;
      if (event.data?.type === "auramenu:template-ready") sendMenu();
      if (event.data?.type === "auramenu:interaction") {
        analytics(menu, event.data.event, event.data.lang, event.data.item);
      }
    });
    frame.addEventListener("load", sendMenu);
    const frameUrl = new URL(v2 ? window.AURAMENU_V2.src(menu.templateId, "/") : `/${templateFile}?embedded=1`, location.href);
    const query = new URLSearchParams(location.search);
    const table = query.get("t") || query.get("table");
    if (table && /^[1-9][0-9]{0,3}$/.test(table)) frameUrl.searchParams.set("t", table);
    if (v2) frameUrl.searchParams.set("public", "1");
    frame.src = frameUrl.href;
  }

  async function load() {
    const id = slug();
    if (!id) {
      locked();
      return;
    }
    try {
      const endpoint = new URL(`${config.apiBase}/sites/${encodeURIComponent(id)}`, location.origin);
      endpoint.searchParams.set("_", String(Date.now()));
      const response = await fetch(endpoint, {
        headers: { Accept: "application/json" },
        cache: "no-store",
        credentials: "omit",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.menu) {
        locked(data.error);
        return;
      }
      const language = ["tr", "en", "ar", "fr"].includes(data.menu.menuLanguage)
        ? data.menu.menuLanguage
        : "tr";
      document.documentElement.lang = language;
      document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
      document.title = `${data.menu.businessName} — AuraMenu`;
      await renderTemplate(data.menu);
      analytics(data.menu, "view", language);
      // Offline copy for weak café Wi-Fi (network first; see /menu-sw.js).
      if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) navigator.serviceWorker.register("/menu-sw.js").catch(() => {});
    } catch {
      locked();
    }
  }

  load();
})();
