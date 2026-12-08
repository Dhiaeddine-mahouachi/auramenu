import { games, gameVersion } from "./registry.mjs?v=1";

const labels = {
  en: ["Games", "Loading game…", "The game couldn’t load.", "Retry", "Back to menu", "Score", "Best", "Restart", "Pause", "Resume"],
  tr: ["Oyunlar", "Oyun yükleniyor…", "Oyun yüklenemedi.", "Tekrar dene", "Menüye dön", "Skor", "En iyi", "Yeniden başlat", "Duraklat", "Devam et"],
  fr: ["Jeux", "Chargement du jeu…", "Impossible de charger le jeu.", "Réessayer", "Retour au menu", "Score", "Record", "Rejouer", "Pause", "Reprendre"],
  ar: ["الألعاب", "جارٍ تحميل اللعبة…", "تعذّر تحميل اللعبة.", "أعد المحاولة", "العودة إلى القائمة", "النقاط", "الأفضل", "العب مجدداً", "إيقاف مؤقت", "متابعة"],
};

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function button(text, action, className = "am-btn2") {
  const node = element("button", text, className);
  node.type = "button";
  node.onclick = action;
  return node;
}

export function mount(dialog, panel, { lang, restaurant, theme, close }) {
  const [title, loading, error, retry, back, score, best, restart, pause, resume] = labels[lang] || labels.en;
  let cleanup;
  const stylesheet = element("link");
  stylesheet.rel = "stylesheet";
  stylesheet.href = new URL("./game-manager.css?v=1", import.meta.url).href;
  document.head.append(stylesheet);
  function dispose() {
    cleanup?.();
    cleanup = undefined;
  }

  function play(game) {
    dispose();
    const lifecycle = new AbortController();
    const { signal } = lifecycle;
    const url = new URL(game.entry, location.origin);
    url.searchParams.set("v", game.version);
    const [name, instructions] = game.labels[lang] || game.labels.en;
    const waiting = element("p", loading);
    waiting.setAttribute("role", "status");
    panel.replaceChildren(waiting, button(back, close));
    const timeout = window.setTimeout(() => fail("timeout"), 12000);
    cleanup = () => {
      window.clearTimeout(timeout);
      lifecycle.abort();
    };

    function fail(reason) {
      if (signal.aborted) return;
      dispose();
      dialog.classList.remove("am-sheet--chef");
      panel.hidden = false;
      const message = element("p", error);
      message.setAttribute("role", "alert");
      panel.replaceChildren(message, button(retry, () => play(game)), button(back, close));
      panel.querySelector("button").focus();
      console.warn("[AuraMenu games]", game.id, gameVersion, reason);
    }

    if (url.origin !== location.origin || game.version !== gameVersion) {
      fail("incompatible-entry");
      return;
    }

    if (game.format === "frame") {
      const frame = element("iframe", "", "am-chef-frame");
      frame.title = name;
      frame.allow = "autoplay";
      frame.classList.add("am-game-frame-loading");
      frame.tabIndex = -1;
      url.searchParams.set("lang", lang);
      url.searchParams.set("r", restaurant);
      frame.src = url.href;
      signal.addEventListener("abort", () => frame.remove(), { once: true });
      window.addEventListener("message", event => {
        if (event.source !== frame.contentWindow || event.origin !== url.origin) return;
        if (event.data?.type !== "auramenu-game" || event.data.version !== gameVersion) return;
        if (event.data.event === "ready") {
          window.clearTimeout(timeout);
          dialog.classList.add("am-sheet--chef");
          panel.hidden = true;
          frame.classList.remove("am-game-frame-loading");
          frame.removeAttribute("tabindex");
          frame.contentWindow.focus();
        } else if (event.data.event === "close") close();
        else if (event.data.event === "error") fail("runtime");
      }, { signal });
      frame.addEventListener("error", () => fail("asset-load"), { signal });
      panel.after(frame);
      return;
    }

    const script = element("script");
    script.src = url.href;
    script.addEventListener("error", () => fail("asset-load"), { signal });
    script.addEventListener("load", () => {
      if (signal.aborted) return;
      try {
        panel.replaceChildren(element("h2", name), element("p", instructions));
        panel.classList.add("am-game");
        const scores = element("div", "", "am-game-score");
        for (const [key, text] of [["score", score], ["best", best]]) {
          const line = element("span", text + ": ");
          const value = element("b", "0");
          value.dataset[key] = "";
          line.append(value);
          scores.append(line);
        }
        const canvas = element("canvas");
        canvas.width = canvas.height = 320;
        canvas.tabIndex = 0;
        canvas.setAttribute("aria-label", name);
        const pad = element("div", "", "am-game-pad");
        for (const [dir, icon] of [["up", "▲"], ["left", "◀"], ["down", "▼"], ["right", "▶"]]) {
          const control = button(icon, null, "");
          control.dataset.dir = dir;
          pad.append(control);
        }
        const reset = button(restart, null);
        reset.dataset.restart = "";
        const toggle = button(pause, null);
        panel.append(scores, canvas, pad, toggle, reset, button(back, close));
        window.AuraSnake.start(panel, theme, { signal, toggle, pause, resume });
        window.clearTimeout(timeout);
      } catch {
        fail("initialization");
      }
    }, { signal, once: true });
    signal.addEventListener("abort", () => script.remove(), { once: true });
    document.head.append(script);
  }

  panel.removeAttribute("aria-busy");
  panel.dir = lang === "ar" ? "rtl" : "ltr";
  panel.replaceChildren(element("h2", title));
  for (const game of games.filter(game => game.available)) {
    const [name, description] = game.labels[lang] || game.labels.en;
    const card = button("", () => play(game), "am-game-card");
    if (game.featured) card.classList.add("am-game-card--chef");
    card.dataset.g = game.id;
    const thumbnail = game.thumbnail.startsWith("/") ? element("img") : element("span", game.thumbnail, "am-game-ico");
    if (thumbnail instanceof HTMLImageElement) {
      thumbnail.src = new URL(game.thumbnail, location.origin).href;
      thumbnail.width = thumbnail.height = 64;
      thumbnail.alt = "";
    }
    const copy = element("span");
    copy.append(element("b", name), element("small", description));
    card.append(thumbnail, copy);
    panel.append(card);
  }
  panel.querySelector("button")?.focus();
  return () => { dispose(); stylesheet.remove(); };
}

export function openLegacy(trigger, menu) {
  if (document.querySelector(".am-legacy-game-dialog")) return;
  const lang = menu.menuLanguage;
  const dialog = element("dialog", "", "am-sheet am-sheet--games am-legacy-game-dialog");
  const inner = element("div", "", "am-sheet-in");
  const panel = element("div", "", "am-sheet-body am-games");
  const closeLabel = (labels[lang] || labels.en)[4];
  const closeButton = button("×", () => dialog.close(), "am-sheet-x");
  closeButton.setAttribute("aria-label", closeLabel);
  inner.append(closeButton, panel);
  dialog.append(inner);
  document.body.append(dialog);
  dialog.showModal();
  const cleanup = mount(dialog, panel, {
    lang,
    restaurant: menu.businessName,
    close: () => dialog.close(),
    theme: { accent: "#6E2037", accent2: "#D43B2E", surface: "#F8EFE2" },
  });
  dialog.addEventListener("close", () => {
    cleanup();
    dialog.remove();
    trigger.focus();
  }, { once: true });
}
