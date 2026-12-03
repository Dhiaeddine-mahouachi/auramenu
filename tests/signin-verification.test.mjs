import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../am2/signin.js', import.meta.url), 'utf8');
const token = 'a'.repeat(64);

function render(hash, statuses = [200]) {
  const elements = Object.fromEntries(['msg', 'auraConnect', 'verifyEmail'].map(id => [id, {
    hidden: id === 'verifyEmail', disabled: id === 'verifyEmail', classList: { toggle() {} },
  }]));
  const requests = [];
  const history = [];
  runInNewContext(source, {
    window: { AuraSite: { lang: 'en', init() {} } },
    document: { getElementById: id => elements[id], querySelector: () => ({ dataset: {} }) },
    location: new URL('https://staging.example.test/signin.html?mode=verify&lang=en' + hash),
    history: { replaceState: (_, __, path) => history.push(path) },
    URL, URLSearchParams,
    fetch: async (path, init) => {
      requests.push({ path, method: init.method, body: init.body });
      const status = statuses.shift();
      return { ok: status === 200, status };
    },
  });
  return { elements, requests, history };
}

test('verification page requires confirmation and submits the token to the same-origin endpoint', async () => {
  const { elements, requests, history } = render('#token=' + token);
  assert.deepEqual(requests, []);
  assert.equal(elements.verifyEmail.hidden, false);
  assert.equal(elements.auraConnect.hidden, true);
  await elements.verifyEmail.onclick();
  assert.deepEqual(requests, [{ path: '/api/auramenu/auth/verify', method: 'POST', body: JSON.stringify({ token }) }]);
  assert.deepEqual(history, ['/signin.html?lang=en']);
  assert.equal(elements.verifyEmail.hidden, true);
  assert.equal(elements.auraConnect.hidden, false);
  assert.match(elements.msg.textContent, /Email verified/);
});

test('verification clears invalid tokens and allows retry after a transient error', async () => {
  const invalid = render('#token=invalid');
  assert.deepEqual(invalid.history, ['/signin.html?lang=en']);
  assert.deepEqual(invalid.requests, []);
  const transient = render('#token=' + token, [503, 400]);
  await transient.elements.verifyEmail.onclick();
  assert.equal(transient.elements.verifyEmail.disabled, false);
  assert.deepEqual(transient.history, []);
  await transient.elements.verifyEmail.onclick();
  assert.deepEqual(transient.history, ['/signin.html?lang=en']);
  assert.match(transient.elements.msg.textContent, /invalid, used, or expired/);
});
