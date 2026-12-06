const encoder = new TextEncoder();
const hashes = new Map();

async function hash(source) {
  let entry = hashes.get(source);
  if (!entry) {
    if (hashes.size >= 100) hashes.clear();
    entry = crypto.subtle.digest('SHA-256', encoder.encode(source)).then(bytes =>
      "'sha256-" + btoa(String.fromCharCode(...new Uint8Array(bytes))) + "'");
    hashes.set(source, entry);
  }
  return entry;
}

async function documentPolicy(html, allowTurnstile = false) {
  // Only pass the immutable Worker asset source into this function. Customer
  // metadata is interpolated separately and never contributes allowed scripts.
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)]
    .filter(([, attributes, source]) => source.trim() && !/\bsrc\s*=|type\s*=\s*["']application\/ld\+json/i.test(attributes))
    .map(([, , source]) => source.replace(/\r\n?/g, '\n'));
  const scriptHashes = [...new Set(await Promise.all(scripts.map(hash)))];
  const challenge = allowTurnstile ? " https://challenges.cloudflare.com" : "";
  return [
    "default-src 'self'",
    ["script-src 'self' 'wasm-unsafe-eval' https://cdn.jsdelivr.net/npm/ https://static.cloudflareinsights.com" + challenge, ...scriptHashes].join(' '),
    "script-src-attr 'none'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "img-src 'self' data: blob: https:",
    "media-src 'self' data: blob: https:",
    "font-src 'self' data: https://fonts.gstatic.com",
    "connect-src 'self' https://open.er-api.com https://api.country.is https://cdn.jsdelivr.net https://tessdata.projectnaptha.com https://cloudflareinsights.com" + challenge,
    "worker-src 'self' blob:", "frame-src 'self'" + challenge, "object-src 'none'",
    "base-uri 'self'", "form-action 'self'", "frame-ancestors 'self'",
  ].join('; ');
}

export async function protectAuraMenu(result, request, env, sourceHtml) {
  const headers = new Headers(result.headers);
  headers.set('Strict-Transport-Security', 'max-age=31536000');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('X-Frame-Options', 'SAMEORIGIN');
  headers.set('Permissions-Policy', 'camera=(), geolocation=(), microphone=(self)');
  if (env.STAGING === 'true') headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  const authPage = /^\/(?:signin|studio)(?:\.html|\/)?$/.test(new URL(request.url).pathname);
  if (authPage) {
    headers.set('Cache-Control', 'no-store');
    headers.set('Referrer-Policy', 'no-referrer');
  }
  const html = (headers.get('Content-Type') || '').includes('text/html');
  if (html) {
    if (sourceHtml === undefined && request.method === 'HEAD' && result.ok) {
      const source = await env.ASSETS.fetch(new Request(request.url, { method: 'GET' }));
      if (source.ok) sourceHtml = await source.text();
    }
    sourceHtml ??= result.body ? await result.clone().text() : '';
    headers.set('Content-Security-Policy', await documentPolicy(sourceHtml, /^\/signin(?:\.html)?\/?$/.test(new URL(request.url).pathname)));
  } else if (!(headers.get('Content-Type') || '').includes('javascript')) {
    headers.set('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'; base-uri 'none'");
  }
  return new Response(request.method === 'HEAD' ? null : result.body, {
    status: result.status, statusText: result.statusText, headers,
  });
}
