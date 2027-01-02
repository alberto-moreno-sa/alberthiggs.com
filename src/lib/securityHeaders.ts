export const securityHeaders = (nonce: string): Record<string, string> => ({
  // Assets are hashed per build: a stale document would lose its stylesheet.
  "Cache-Control": "public, max-age=0, must-revalidate",

  "X-Frame-Options": "DENY",

  "X-Content-Type-Options": "nosniff",

  "Referrer-Policy": "strict-origin-when-cross-origin",

  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",

  "Strict-Transport-Security": "max-age=31536000; includeSubDomains; preload",

  "Content-Security-Policy": [
    "default-src 'self'",

    // No 'strict-dynamic': it blocks Cloudflare's email-decode script and
    // breaks the mailto links.
    `script-src 'self' 'nonce-${nonce}' https://www.googletagmanager.com https://www.google-analytics.com`,

    // Inline style attributes can't carry a nonce.
    "style-src 'self' 'unsafe-inline'",

    "font-src 'self'",

    // Wildcards because GA4 answers from regional hosts.
    "img-src 'self' data: https://*.google-analytics.com https://*.googletagmanager.com",
    "connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com",

    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; "),
});

export const isHtml = (headers: Headers): boolean =>
  (headers.get("Content-Type") ?? "").includes("text/html");

/** Files keep the Cache-Control of their route. */
export const withSecurityHeaders = (
  source: Headers,
  nonce: string,
): Headers => {
  const headers = new Headers(source);
  const keepsCache = !isHtml(source) && source.has("Cache-Control");
  for (const [name, value] of Object.entries(securityHeaders(nonce))) {
    if (name === "Cache-Control" && keepsCache) continue;
    headers.set(name, value);
  }
  return headers;
};
