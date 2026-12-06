/* AuraMenu authentication UI over the existing AuraDigital identity service. */
(function () {
  "use strict";

  const site = window.AuraSite;
  const $ = id => document.getElementById(id);
  const page = new URL(location.href);
  const fragment = new URLSearchParams(page.hash.slice(1));
  const requestedMode = page.searchParams.get("mode");
  const mode = ["register", "forgot", "reset", "verify"].includes(requestedMode) ? requestedMode : "login";
  const login = mode === "login", register = mode === "register", forgot = mode === "forgot";
  const reset = mode === "reset", verify = mode === "verify";
  const fromHub = page.searchParams.get("from") === "hub";
  const token = fragment.get("token") || "";
  const notice = page.searchParams.get("notice");
  const form = $("loginForm"), submit = $("loginSubmit"), google = $("auraConnect");
  const password = $("loginPassword"), confirmation = $("confirmPassword"), terms = $("acceptTerms");
  const widget = $("menuTurnstile"), retry = $("retryAuth");
  const accountsOrigin = window.AURAMENU_ACCOUNTS_ORIGIN || "https://auradigitalworks.com";
  const authPath = "/api/auramenu/auth/";
  let capabilities, widgetId, challengeToken = "", busy = false, widgetFailed = false;
  let currentMessage = "", messageOk = false;

  if (page.hash || fromHub || page.searchParams.has("notice")) {
    page.hash = "";
    page.searchParams.delete("from");
    page.searchParams.delete("notice");
    history.replaceState(null, "", page.pathname + page.search);
  }
  const copy = window.AuraMenuAuthCopy;
  const titles = { register: "register", forgot: "forgotTitle", reset: "resetTitle", verify: "verifyTitle" };
  const subtitles = { register: "registerSub", forgot: "forgotSub", reset: "resetSub", verify: "verifySubtitle" };
  const actions = { register: "register", forgot: "sendReset", reset: "savePassword" };
  for (const dictionary of Object.values(copy)) {
    dictionary.heading = dictionary[titles[mode] || "titleH"];
    dictionary.subtitle = dictionary[subtitles[mode] || "sub"];
    dictionary.submit = dictionary[actions[mode] || "login"];
    dictionary.title = "AuraMenu · " + dictionary.heading;
  }
  document.querySelector("h1").dataset.i18n = "heading";
  document.querySelector(".am-auth-sub").dataset.i18n = "subtitle";
  $("changeMode").href = login ? "/signin.html?mode=register" : "/signin.html";
  $("changeMode").dataset.i18n = login ? "register" : "login";
  const field = (id, input, visible) => {
    $(id).hidden = !visible;
    input.disabled = !visible;
    input.required = visible;
  };
  field("nameField", $("fullName"), register);
  field("emailField", $("loginEmail"), !reset && !verify);
  field("passwordField", password, login || register || reset);
  field("confirmField", confirmation, register || reset);
  field("termsField", terms, login || register);
  terms.required = register;
  if (!login) password.autocomplete = "new-password";
  $("loginOptions").hidden = !login;
  $("authDemo").hidden = $("demoDivider").hidden = !login;
  $("emailDivider").hidden = true;
  google.hidden = !login && !register;
  $("verifyEmail").hidden = !verify;
  form.hidden = verify;
  site.init(copy);

  function message(key, ok = false) {
    currentMessage = key;
    messageOk = ok;
    $("msg").textContent = site.t(key);
    $("msg").classList.toggle("is-ok", ok);
  }

  function updateControls() {
    submit.disabled = busy || (!reset && (!capabilities || widgetFailed || (Boolean(capabilities.turnstile) && !challengeToken)));
    google.disabled = busy || !capabilities?.google;
  }

  site.onLang(() => {
    message(currentMessage, messageOk);
    $("showPass").textContent = site.t(password.type === "password" ? "show" : "hide");
  });
  $("showPass").onclick = () => {
    password.type = password.type === "password" ? "text" : "password";
    $("showPass").textContent = site.t(password.type === "password" ? "show" : "hide");
  };

  const request = async (path, body, timeout = 12000) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      return await fetch(path, {
        cache: "no-store", credentials: "same-origin", signal: controller.signal,
        ...(body === undefined ? {} : {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
        }),
      });
    } finally {
      clearTimeout(timer);
    }
  };

  function studioPath(destination) {
    const target = new URL("/studio.html", page.origin);
    target.searchParams.set("lang", site.lang);
    if (destination && /^\/?studio\.html(?:\?[^#\r\n]*)?$/.test(destination) && destination.length <= 2048) {
      const options = new URL(destination, page.origin).searchParams;
      const id = options.get("id");
      if (id && /^[a-z0-9-]{1,80}$/i.test(id)) target.searchParams.set("id", id);
    }
    return target.pathname + target.search;
  }
  const next = () => studioPath(page.searchParams.get("next"));

  async function session(destination = next()) {
    const response = await request("/api/auramenu/account/session", undefined, 8000);
    if (!response.ok) throw Error("Session unavailable");
    const { user } = await response.json();
    if (user?.emailVerified) location.replace(destination);
    else if (user) showPending();
    return Boolean(user);
  }

  function showPending() {
    $("verifyPending").hidden = false;
    message("verifyText");
  }

  async function resend() {
    const button = $("resendVerify");
    button.disabled = true;
    try {
      const response = await request(authPath + "send-verification", {});
      message(response.ok ? "sent" : errorKey(response.status), response.ok);
    } catch {
      message("errDown");
    } finally {
      button.disabled = false;
    }
  }
  $("resendVerify").onclick = resend;

  function errorKey(status) {
    if (status === 429) return "rate";
    if (status === 401 && login) return "errBad";
    if (status === 409 && register) return "conflict";
    if (status === 400 && reset) return "verifyInvalid";
    if (status === 400) return "invalid";
    return "errDown";
  }

  function widgetError() {
    challengeToken = "";
    widgetFailed = true;
    retry.hidden = false;
    message("human");
    updateControls();
  }

  async function loadCapabilities() {
    retry.hidden = true;
    widgetFailed = false;
    try {
      const response = await request(authPath + "capabilities", undefined, 8000);
      if (!response.ok) throw Error("Capabilities unavailable");
      capabilities = await response.json();
      if (typeof capabilities.turnstile !== "string") throw Error("Invalid capabilities");
      if (login || register) {
        google.hidden = !capabilities.google;
        $("emailDivider").hidden = !capabilities.google;
        $("termsField").hidden = login && !capabilities.google;
      }
      if (capabilities.turnstile) {
        widget.hidden = false;
        if (!window.turnstile) {
          await new Promise((resolve, reject) => {
            const script = document.createElement("script");
            const timeout = setTimeout(() => {
              script.remove();
              reject(Error("Turnstile unavailable"));
            }, 10000);
            script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
            script.async = true;
            script.onload = () => { clearTimeout(timeout); resolve(); };
            script.onerror = () => { clearTimeout(timeout); script.remove(); reject(Error("Turnstile unavailable")); };
            document.head.append(script);
          });
        }
        window.turnstile.ready(() => {
          try {
          if (widgetId !== undefined) window.turnstile.remove(widgetId);
          widgetId = window.turnstile.render(widget, {
            sitekey: capabilities.turnstile,
            theme: "auto",
            size: "flexible",
            callback: value => { challengeToken = value; widgetFailed = false; retry.hidden = true; updateControls(); },
            "expired-callback": () => { challengeToken = ""; updateControls(); },
            "error-callback": widgetError,
          });
          } catch {
            widgetError();
          }
        });
      }
    } catch {
      capabilities = null;
      message("errDown");
      retry.hidden = false;
    }
    updateControls();
  }
  retry.onclick = loadCapabilities;

  form.onsubmit = async event => {
    event.preventDefault();
    if (submit.disabled) return;
    if (register || reset) {
      if (password.value !== confirmation.value) return message("mismatch");
      if (password.value.length < 12 || new TextEncoder().encode(password.value).length > 72) return message("weak");
    }
    busy = true;
    updateControls();
    message("busy", true);
    let body = { email: $("loginEmail").value, turnstileToken: challengeToken };
    if (login) Object.assign(body, { password: password.value, remember: $("remember").checked });
    if (register) Object.assign(body, { name: $("fullName").value, password: password.value, acceptTerms: terms.checked });
    if (reset) body = { token, password: password.value };
    const action = forgot ? "forgot-password" : reset ? "reset-password" : mode;
    try {
      const response = await request(authPath + action, body);
      if (!response.ok) return message(errorKey(response.status));
      password.value = confirmation.value = "";
      if (forgot) return message("resetSent", true);
      if (reset) return location.replace(`/signin.html?lang=${site.lang}&notice=reset`);
      if (!await session()) return message("errDown");
      if (register && !$("verifyPending").hidden) await resend();
    } catch {
      message("errDown");
    } finally {
      busy = false;
      challengeToken = "";
      if (widgetId !== undefined) {
        try { window.turnstile.reset(widgetId); } catch { widgetError(); }
      }
      updateControls();
    }
  };

  function randomUrlSafe(bytes) {
    return base64Url(crypto.getRandomValues(new Uint8Array(bytes)));
  }

  function base64Url(bytes) {
    return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  async function connect(useGoogle) {
    busy = true;
    updateControls();
    message("busy", true);
    try {
      const signedOut = await request("/api/auramenu/account/logout", {});
      if (!signedOut.ok) throw Error("Could not clear the previous session");
      const verifier = randomUrlSafe(32), state = randomUrlSafe(18);
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
      const handoff = "/api/auramenu/connect?" + new URLSearchParams({ challenge: base64Url(new Uint8Array(digest)), state });
      sessionStorage.setItem("auramenuConnect", JSON.stringify({ verifier, state, next: next(), at: Date.now() }));
      const path = useGoogle ? "/api/customer/google/start?" + new URLSearchParams({ acceptTerms: "true", next: handoff }) : handoff;
      location.assign(accountsOrigin + path);
    } catch {
      busy = false;
      updateControls();
      message("errDown");
    }
  }

  google.onclick = () => {
    if (!terms.checked) {
      terms.focus();
      return message("accept");
    }
    void connect(true);
  };

  async function completeHandoff() {
    try {
      const saved = JSON.parse(sessionStorage.getItem("auramenuConnect") || "null");
      sessionStorage.removeItem("auramenuConnect");
      if (!saved || saved.state !== fragment.get("state") || Date.now() - saved.at > 600000 || !fragment.get("code")) {
        message(fragment.get("error") === "verify" ? "verifyText" : "errExpired");
        return;
      }
      message("busy", true);
      const response = await request("/api/auramenu/connect/exchange", { code: fragment.get("code"), verifier: saved.verifier });
      if (!response.ok) return message(response.status === 400 ? "errExpired" : errorKey(response.status));
      if (!await session(studioPath(saved.next))) message("errDown");
    } catch {
      message("errDown");
    }
  }

  if (verify || reset) {
    if (!/^[a-f0-9]{64}$/.test(token)) {
      form.hidden = $("verifyEmail").hidden = true;
      message("verifyInvalid");
    } else if (verify) {
      const button = $("verifyEmail");
      button.onclick = async () => {
        button.disabled = true;
        try {
          const result = await request(authPath + "verify", { token });
          if (!result.ok) {
            if (result.status === 400) button.hidden = true;
            message(result.status === 400 ? "verifyInvalid" : errorKey(result.status));
            return;
          }
          button.hidden = true;
          // Another browser can verify the address, then sign in with the shared credentials.
          const { currentAccount } = await result.json();
          if (currentAccount) {
            await session();
          } else {
            location.replace(`/signin.html?lang=${site.lang}&notice=verified&switch=1`);
          }
        } catch {
          message("errDown");
        } finally {
          button.disabled = false;
        }
      };
    }
    updateControls();
    return;
  }

  if (notice === "reset") message("resetDone", true);
  if (notice === "verified") message("verifyDone", true);
  if (fragment.has("google")) message(fragment.get("google") === "off" ? "googleOff" : "googleFail");
  void loadCapabilities();
  if (fragment.has("state")) void completeHandoff();
  else if (fromHub) void connect(false);
  else if (login && !page.searchParams.has("switch") && !fragment.has("google")) void session().catch(() => {});
})();
