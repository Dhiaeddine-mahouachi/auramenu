/* AuraMenu sign-in: the AuraDigital account (one-time code + PKCE). auramenu.space keeps its own session cookie. */
(function () {
  "use strict";
  const S = window.AuraSite, $ = (id) => document.getElementById(id);
  const copy = {
    tr: { connect: "AuraDigital hesabınla giriş yap", connectNote: "Google veya e-posta ile. AuraHub ile aynı hesap. Hesabın yoksa bu adımda oluşturabilirsin.", legacy: "ya da eski AuraMenu hesabınla", errVerify: "Önce AuraDigital e-posta adresini doğrula, sonra tekrar dene.", errExpired: "Giriş bağlantısının süresi doldu. Lütfen tekrar dene.", title: "AuraMenu · Giriş", artA: "Selam şef!", artB: "Menün seni bekliyor.", artP: "Fiyatları güncelle, ürünü tükendi yap, tasarımı değiştir. Hepsi tek yerden.", kicker: "AuraMenu Studio", titleH: "Tekrar hoş geldin.", sub: "Menünü yönetmek için giriş yap.", email: "E-posta", password: "Şifre", show: "Göster", hide: "Gizle", remember: "Beni hatırla", forgot: "Şifremi unuttum", login: "Giriş yap", or: "veya", demo: "Demo Studio'yu dene", new: "Henüz menün yok mu?", create: "Menünü oluştur", verifyText: "E-postana gönderdiğimiz doğrulama bağlantısına tıkla, sonra tekrar dene.", resend: "Bağlantıyı tekrar gönder", sent: "Doğrulama bağlantısı gönderildi.", errEmpty: "E-posta ve şifreni gir.", errBad: "E-posta veya şifre hatalı.", errDown: "Hesap servisine şu an ulaşılamıyor. Biraz sonra tekrar dene.", busy: "Giriş yapılıyor…" },
    en: { connect: "Continue with your AuraDigital account", connectNote: "Google or email. The same account as AuraHub. No account yet? You can create one in this step.", legacy: "or with an older AuraMenu account", errVerify: "Verify your AuraDigital email first, then try again.", errExpired: "The sign-in link expired. Please try again.", title: "AuraMenu · Log in", artA: "Hey, chef!", artB: "Your menu is waiting.", artP: "Update prices, mark dishes sold out, switch designs. All in one place.", kicker: "AuraMenu Studio", titleH: "Welcome back.", sub: "Log in to manage your menu.", email: "Email", password: "Password", show: "Show", hide: "Hide", remember: "Remember me", forgot: "Forgot password", login: "Log in", or: "or", demo: "Try the demo Studio", new: "No menu yet?", create: "Create your menu", verifyText: "Click the verification link we emailed you, then try again.", resend: "Resend link", sent: "Verification link sent.", errEmpty: "Enter your email and password.", errBad: "Wrong email or password.", errDown: "The account service is unavailable right now. Please try again shortly.", busy: "Logging in…" },
    ar: { connect: "المتابعة بحساب AuraDigital", connectNote: "عبر Google أو البريد. نفس حساب AuraHub. ليس لديك حساب؟ يمكنك إنشاؤه في هذه الخطوة.", legacy: "أو بحساب AuraMenu القديم", errVerify: "أكّد بريد AuraDigital أولاً ثم حاول مجدداً.", errExpired: "انتهت صلاحية رابط الدخول. حاول مجدداً.", title: "AuraMenu · تسجيل الدخول", artA: "أهلاً يا شيف!", artB: "قائمتك بانتظارك.", artP: "حدّث الأسعار، علّم الأطباق النافدة، غيّر التصميم. كل ذلك من مكان واحد.", kicker: "استوديو AuraMenu", titleH: "مرحباً بعودتك.", sub: "سجّل الدخول لإدارة قائمتك.", email: "البريد الإلكتروني", password: "كلمة المرور", show: "إظهار", hide: "إخفاء", remember: "تذكرني", forgot: "نسيت كلمة المرور", login: "تسجيل الدخول", or: "أو", demo: "جرّب الاستوديو التجريبي", new: "ليس لديك قائمة؟", create: "أنشئ قائمتك", verifyText: "اضغط رابط التحقق الذي أرسلناه إلى بريدك ثم حاول مجدداً.", resend: "إعادة إرسال الرابط", sent: "تم إرسال رابط التحقق.", errEmpty: "أدخل بريدك وكلمة المرور.", errBad: "البريد أو كلمة المرور غير صحيحة.", errDown: "خدمة الحسابات غير متاحة الآن. حاول بعد قليل.", busy: "جارٍ تسجيل الدخول…" },
  };
  const verificationCopy = {
    tr: { verifyAction: "E-postayı doğrula", verifyTitle: "E-posta adresini doğrula.", verifySubtitle: "AuraDigital hesabını doğrulamak için aşağıdaki düğmeye bas.", verifyBusy: "E-posta doğrulanıyor…", verifyDone: "E-posta doğrulandı. Şimdi giriş yapabilirsin.", verifyInvalid: "Doğrulama bağlantısı geçersiz, kullanılmış veya süresi dolmuş. Yeni bir bağlantı iste." },
    en: { verifyAction: "Verify email", verifyTitle: "Verify your email.", verifySubtitle: "Confirm this address for your AuraDigital account.", verifyBusy: "Verifying your email…", verifyDone: "Email verified. You can sign in now.", verifyInvalid: "This verification link is invalid, used, or expired. Request a new link." },
    ar: { verifyAction: "تأكيد البريد الإلكتروني", verifyTitle: "أكّد بريدك الإلكتروني.", verifySubtitle: "أكّد هذا العنوان لحساب AuraDigital.", verifyBusy: "جارٍ تأكيد البريد الإلكتروني…", verifyDone: "تم تأكيد البريد الإلكتروني. يمكنك تسجيل الدخول الآن.", verifyInvalid: "رابط التأكيد غير صالح أو استُخدم أو انتهت صلاحيته. اطلب رابطًا جديدًا." },
  };
  const query = new URLSearchParams(location.search);
  const verification = query.get("mode") === "verify";
  const emailCopy = {
    en: { emailOr: "or with email", human: "Please complete the human verification.", rate: "Too many attempts. Please try again shortly.", connect: "Continue with Google or AuraDigital", connectNote: "Use the same account as AuraHub." },
    tr: { emailOr: "veya e-posta ile", human: "Lütfen insan doğrulamasını tamamla.", rate: "Çok fazla deneme. Biraz sonra tekrar dene.", connect: "Google veya AuraDigital ile devam et", connectNote: "AuraHub ile aynı hesabı kullan." },
    ar: { emailOr: "أو بالبريد الإلكتروني", human: "يرجى إكمال التحقق البشري.", rate: "محاولات كثيرة. حاول مجدداً بعد قليل.", connect: "المتابعة مع Google أو AuraDigital", connectNote: "استخدم الحساب نفسه في AuraHub." }
  };
  for (const l in copy) {
    Object.assign(copy[l], verificationCopy[l], emailCopy[l]);
    if (verification) {
      copy[l].titleH = copy[l].verifyTitle;
      copy[l].sub = copy[l].verifySubtitle;
    }
    copy[l].title_ = copy[l].title;
  }
  document.querySelector('[data-i18n="title"]').dataset.i18n = "titleH";
  S.init(copy);
  const t = (k) => copy[S.lang][k] || copy.en[k];
  const msg = (m, ok) => { $("msg").textContent = m || ""; $("msg").classList.toggle("is-ok", !!ok); };
  const next = () => { const n = new URLSearchParams(location.search).get("next"); return n && /^studio\.html(\?[^#\r\n]*)?$/i.test(n) && n.length <= 2048 ? n : `studio.html?lang=${S.lang}`; };
  // AuraDigital account: one-time code + PKCE; auramenu.space keeps its own session cookie.
  const ACCOUNTS = window.AURAMENU_ACCOUNTS_ORIGIN || "https://auradigitalworks.com";
  const b64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const rand = (n) => b64(crypto.getRandomValues(new Uint8Array(n)));
  const connect = async () => {
    $("auraConnect").disabled = true;
    try {
    const verifier = rand(32), state = rand(18);
    const challenge = b64(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
    sessionStorage.setItem("auramenuConnect", JSON.stringify({ verifier, state, next: next(), at: Date.now() }));
    location.assign(`${ACCOUNTS}/api/auramenu/connect?${new URLSearchParams({ challenge, state })}`);
    } catch { $("auraConnect").disabled = false; msg(t("errDown")); }
  };
  $("auraConnect").onclick = connect;
  const handoff = new URLSearchParams(location.hash.slice(1));
  if (verification) {
    if ($("normalLogin")) $("normalLogin").hidden = true;
    const token = handoff.get("token");
    const clearLink = () => {
      const url = new URL(location.href);
      url.searchParams.delete("mode");
      history.replaceState(null, "", url.pathname + url.search);
    };
    if (!/^[a-f0-9]{64}$/.test(token || "")) {
      clearLink();
      msg(t("verifyInvalid"));
      if ($("normalLogin")) $("normalLogin").hidden = false;
      initLogin();
      return;
    }
    const button = $("verifyEmail");
    button.hidden = false;
    button.disabled = false;
    $("auraConnect").hidden = true;
    button.onclick = async () => {
      button.disabled = true;
      msg(t("verifyBusy"));
      try {
        const response = await fetch("/api/auramenu/auth/verify", {
          method: "POST", cache: "no-store", credentials: "same-origin",
          headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }),
        });
        if (!response.ok && response.status !== 400) {
          msg(t("errDown"));
          button.disabled = false;
          return;
        }
        clearLink();
        msg(t(response.ok ? "verifyDone" : "verifyInvalid"), response.ok);
        button.hidden = true;
        $("auraConnect").hidden = false;
        if ($("normalLogin")) $("normalLogin").hidden = false;
        initLogin();
      } catch {
        msg(t("errDown"));
        button.disabled = false;
      }
    };
  } else if (handoff.get("state")) {
    initLogin();
    history.replaceState(null, "", location.pathname + location.search);
    let saved = null; try { saved = JSON.parse(sessionStorage.getItem("auramenuConnect") || "null"); sessionStorage.removeItem("auramenuConnect"); } catch {}
    if (!saved || saved.state !== handoff.get("state") || Date.now() - saved.at > 10 * 60 * 1000) msg(t("errExpired"));
    else if (handoff.get("error") === "verify") msg(t("errVerify"));
    else if (handoff.get("code")) {
      msg(t("busy"), true);
      fetch("/api/auramenu/connect/exchange", { method: "POST", cache: "no-store", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: handoff.get("code"), verifier: saved.verifier }) })
        .then((r) => (r.ok ? location.replace(saved.next) : msg(t("errExpired")))).catch(() => msg(t("errDown")));
    }
  } else if (query.get("from") === "hub") {
    // Always establish a fresh session from the signed-in Hub identity, even
    // when a different AuraMenu account was used on this device previously.
    const url = new URL(location.href);
    url.searchParams.delete("from");
    history.replaceState(null, "", url.pathname + url.search);
    initLogin();
    msg(t("busy"), true);
    void connect();
  } else {
    initLogin();
    fetch("/api/auramenu/account/session", { cache: "no-store", credentials: "same-origin", signal: AbortSignal.timeout(8000) })
      .then(r => r.ok ? r.json() : null).then(d => { if (d?.user?.emailVerified) location.replace(next()); else if (d?.user) showPending(); }).catch(() => {});
  }
  function showPending() {
    const pending = $("verifyPending");
    if (pending) pending.hidden = false;
    msg(t("errVerify"));
  }
  function initLogin() {
    const form = $("loginForm");
    if (!form || form.dataset.ready) return;
    form.dataset.ready = "1";
    const submit = $("loginSubmit"), widget = $("menuTurnstile");
    let capability, token = "", widgetId;
    const opts = { cache: "no-store", credentials: "same-origin" };
    const request = async (path, body) => fetch(path, { ...opts, method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(15000) });
    if ($("forgotPassword")) $("forgotPassword").href = ACCOUNTS + "/hub/forgot";
    const resetWidget = () => {
      token = "";
      if (widgetId !== undefined) { try { window.turnstile.reset(widgetId); } catch {} }
    };
    fetch("/api/auramenu/auth/capabilities", { ...opts, signal: AbortSignal.timeout(8000) })
      .then(r => { if (!r.ok) throw Error("Capabilities"); return r.json(); })
      .then(d => {
        capability = d;
        if (!d.turnstile) { submit.disabled = false; return; }
        widget.hidden = false;
        const mount = () => {
          try {
            widgetId = window.turnstile.render(widget, { sitekey: d.turnstile, theme: "auto", callback: value => { token = value; submit.disabled = false; }, "expired-callback": () => { token = ""; submit.disabled = true; }, "error-callback": () => { token = ""; submit.disabled = true; msg(t("human")); } });
          } catch { msg(t("errDown")); }
        };
        if (window.turnstile) mount();
        else {
          const script = document.createElement("script");
          script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
          script.async = true;
          script.onload = mount;
          script.onerror = () => msg(t("errDown"));
          document.head.append(script);
        }
      }).catch(() => msg(t("errDown")));
    form.onsubmit = async event => {
      event.preventDefault();
      if (submit.disabled || !capability) return;
      if (capability.turnstile && !token) { msg(t("human")); return; }
      submit.disabled = true;
      msg(t("busy"), true);
      try {
        const response = await request("/api/auramenu/auth/login", { email: $("loginEmail").value, password: $("loginPassword").value, turnstileToken: token });
        if (!response.ok) { msg(t(response.status === 401 ? "errBad" : response.status === 429 ? "rate" : response.status === 400 && capability.turnstile ? "human" : "errDown")); return; }
        $("loginPassword").value = "";
        const session = await fetch("/api/auramenu/account/session", { ...opts, signal: AbortSignal.timeout(8000) });
        if (!session.ok) throw Error("Session");
        const data = await session.json();
        if (data.user?.emailVerified) location.replace(next());
        else if (data.user) showPending();
        else msg(t("errDown"));
      } catch { msg(t("errDown")); }
      finally { resetWidget(); submit.disabled = !!capability.turnstile; }
    };
    $("resendVerify").onclick = async () => {
      const button = $("resendVerify"); button.disabled = true;
      try { const response = await request("/api/auramenu/auth/send-verification", {}); msg(t(response.ok ? "sent" : "errDown"), response.ok); }
      catch { msg(t("errDown")); }
      finally { button.disabled = false; }
    };
  }
})();
