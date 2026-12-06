import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const script = name => readFileSync(new URL(`../am2/${name}.js`, import.meta.url), 'utf8');
const markup = readFileSync(new URL('../signin.html', import.meta.url), 'utf8');
const settle = () => new Promise(resolve => setImmediate(resolve));

function page({ search = '', hash = '', user = null, loginStatus = 200, storage = {},
  capabilitiesStatus = 200, verifyStatuses = [200], lang = 'en' } = {}) {
  const elements = Object.fromEntries([...markup.matchAll(/\bid="([^"]+)"/g)].map(([, id]) => [id, {
    hidden: id === 'verifyPending', dataset: {}, value: '', classList: { toggle() {} },
  }]));
  elements.loginEmail.value = 'qa@example.test';
  elements.loginPassword.value = 'fixture-password-19';
  elements.loginPassword.type = 'password';
  elements.confirmPassword.value = elements.loginPassword.value;
  elements.fullName.value = 'Test Chef';
  const calls = [], redirects = [], history = [];
  const location = new URL('https://auramenu.space/signin.html' + search + hash);
  location.assign = location.replace = target => redirects.push(String(target));
  const site = { lang, init(copy) { this.copy = copy; }, t(key) { return this.copy[lang][key] || ''; }, onLang() {} };
  const context = {
    window: { AuraSite: site }, document: { getElementById: id => elements[id], querySelector: () => ({ dataset: {} }) },
    location, history: { replaceState: (_, __, path) => history.push(path) },
    URL, URLSearchParams, TextEncoder, AbortController, btoa, crypto, setTimeout, clearTimeout,
    sessionStorage: { setItem: (k, v) => { storage[k] = v; }, getItem: k => storage[k], removeItem: k => delete storage[k] },
    fetch: async (path, options) => {
      const body = options?.body ? JSON.parse(options.body) : null;
      calls.push({ path, body });
      let status = 200, data = {};
      if (path.endsWith('/capabilities')) {
        status = capabilitiesStatus;
        data = { turnstile: '', google: true };
      }
      if (path.endsWith('/session')) data = { user };
      if (path.endsWith('/login')) {
        status = loginStatus;
        if (status === 200) user = { emailVerified: true };
      }
      if (path.endsWith('/register')) user = { emailVerified: false };
      if (path.endsWith('/verify')) {
        status = verifyStatuses.shift();
        if (user && status === 200) user.emailVerified = true;
        data = { currentAccount: !!user };
      }
      return { ok: status === 200, status, json: async () => data };
    },
  };
  runInNewContext(script('signin-copy') + script('signin'), context);
  const submit = () => elements.loginForm.onsubmit({ preventDefault() {} });
  return { elements, site, calls, redirects, storage, submit, history };
}

test('native email login uses the shared adapter and opens the same verified Studio', async () => {
  const p = page();
  await settle();
  assert.equal(p.elements.loginSubmit.disabled, false);
  p.elements.remember.checked = true;
  await p.submit();
  assert.deepEqual(p.calls.find(c => c.path.endsWith('/login')).body, {
    email: 'qa@example.test', password: 'fixture-password-19', remember: true, turnstileToken: '',
  });
  assert.deepEqual(p.redirects, ['/studio.html?lang=en']);
  assert.equal(p.elements.loginPassword.value, '');
});

test('invalid credentials and API failures keep the form visible with actionable feedback', async () => {
  const p = page({ loginStatus: 401 });
  await settle(); await p.submit();
  assert.match(p.elements.msg.textContent, /Wrong email or password/);
  assert.equal(p.elements.loginSubmit.disabled, false);
  assert.equal(p.redirects.length, 0);
  const down = page({ capabilitiesStatus: 503 });
  await settle();
  assert.equal(down.elements.retryAuth.hidden, false);
  assert.match(down.elements.msg.textContent, /unavailable/);
  assert.equal(down.elements.loginForm.hidden, false);
});

test('registration validates confirmation and asks the shared service to send verification', async () => {
  const p = page({ search: '?mode=register' });
  await settle();
  p.elements.confirmPassword.value = 'different';
  await p.submit();
  assert.match(p.elements.msg.textContent, /do not match/);
  p.elements.confirmPassword.value = p.elements.loginPassword.value;
  p.elements.acceptTerms.checked = true;
  await p.submit();
  assert.equal(p.calls.find(c => c.path.endsWith('/register')).body.name, 'Test Chef');
  assert.equal(p.calls.find(c => c.path.endsWith('/register')).body.acceptTerms, true);
  assert.equal(p.elements.verifyPending.hidden, false);
  assert.ok(p.calls.some(c => c.path.endsWith('/send-verification')));
  assert.equal(p.redirects.length, 0);
});

test('verification clears the token and opens Studio only for the verified browser account', async () => {
  const raw = 'a'.repeat(64);
  const p = page({ search: '?mode=verify', hash: '#token=' + raw, user: { emailVerified: false }, verifyStatuses: [503, 200] });
  assert.deepEqual(p.history, ['/signin.html?mode=verify']);
  assert.deepEqual(p.calls, []);
  await p.elements.verifyEmail.onclick();
  assert.match(p.elements.msg.textContent, /unavailable/);
  assert.equal(p.elements.verifyEmail.disabled, false);
  await p.elements.verifyEmail.onclick();
  assert.deepEqual(p.calls[0].body, { token: raw });
  assert.deepEqual(p.redirects, ['/studio.html?lang=en']);

  const otherBrowser = page({ search: '?mode=verify', hash: '#token=' + raw });
  await otherBrowser.elements.verifyEmail.onclick();
  assert.deepEqual(otherBrowser.redirects, ['/signin.html?lang=en&notice=verified&switch=1']);
});

test('recovery requests an email and resets on the AuraMenu origin', async () => {
  const forgot = page({ search: '?mode=forgot' });
  await settle(); await forgot.submit();
  assert.equal(forgot.calls.at(-1).path, '/api/auramenu/auth/forgot-password');
  assert.match(forgot.elements.msg.textContent, /reset link/);
  const reset = page({ search: '?mode=reset', hash: '#token=' + 'c'.repeat(64) });
  await reset.submit();
  assert.equal(reset.calls.at(-1).path, '/api/auramenu/auth/reset-password');
  assert.deepEqual(reset.redirects, ['/signin.html?lang=en&notice=reset']);
  const invalid = page({ search: '?mode=reset', hash: '#token=invalid' });
  assert.equal(invalid.elements.loginForm.hidden, true);
  assert.match(invalid.elements.msg.textContent, /invalid, used, or expired/);
});

test('Hub entry clears the prior session and starts a fresh PKCE handoff', async () => {
  const p = page({ search: '?from=hub&next=studio.html?demo=1', user: { emailVerified: true } });
  for (let i = 0; i < 30 && !p.redirects.length; i++) await new Promise(resolve => setTimeout(resolve, 10));
  const url = new URL(p.redirects[0]);
  assert.equal(url.pathname, '/api/auramenu/connect');
  assert.match(url.searchParams.get('challenge'), /^[A-Za-z0-9_-]{43}$/);
  const saved = JSON.parse(p.storage.auramenuConnect);
  assert.equal(saved.state, url.searchParams.get('state'));
  assert.equal(saved.next, '/studio.html?lang=en');
  assert.notEqual(saved.verifier, url.searchParams.get('challenge'));
  assert.ok(!p.calls.some(c => c.path.endsWith('/session')));
  assert.ok(p.calls.some(c => c.path.endsWith('/logout')));
});

test('handoff rejects stale state and successful entry rechecks the current session', async () => {
  const saved = JSON.stringify({ state: 'correct', verifier: 'fixture', at: Date.now(), next: '//unrelated.test' });
  const stale = page({ hash: '#state=incorrect&code=fixture', storage: { auramenuConnect: saved } });
  await settle();
  assert.match(stale.elements.msg.textContent, /expired/);
  assert.ok(!stale.calls.some(c => c.path.endsWith('/exchange')));
  const valid = page({ hash: '#state=correct&code=fixture', storage: { auramenuConnect: saved }, user: { emailVerified: true } });
  await settle();
  assert.deepEqual(valid.redirects, ['/studio.html?lang=en']);
});

test('a verified direct session opens Studio and rejects arbitrary next destinations', async () => {
  const p = page({ search: '?next=builder.html', user: { emailVerified: true } });
  await settle();
  assert.deepEqual(p.redirects, ['/studio.html?lang=en']);
});

test('the language packs cover each authentication mode in all four languages', () => {
  for (const lang of ['tr', 'en', 'ar', 'fr']) {
    const p = page({ search: '?mode=register', lang });
    for (const key of ['heading', 'subtitle', 'submit', 'password', 'google', 'forgotTitle', 'resetTitle', 'verifyTitle', 'errDown']) {
      assert.ok(p.site.t(key), `${lang}: ${key}`);
    }
  }
});
