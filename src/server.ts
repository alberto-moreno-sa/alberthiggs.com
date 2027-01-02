import {
  createStartHandler,
  defaultStreamHandler,
} from "@tanstack/react-start/server";
import { CITY_PRELOAD_ATTR, cityPreloadTag } from "~/lib/cityPreload";
import { legacyGateTag } from "~/lib/legacyGate";
import { isHtml, withSecurityHeaders } from "~/lib/securityHeaders";
import { wwwRedirect } from "~/lib/wwwRedirect";

/**
 * Wraps Start's handler: security headers on every response (404 and 500 too),
 * HTML cached at the edge, www redirected.
 */
const handler = createStartHandler(defaultStreamHandler);

const HTML_TTL_SECONDS = 3600;

/**
 * A missing hashed asset belongs to another build: answer a plain 404,
 * uncached.
 */
const isMissingAsset = (request: Request, response: Response): boolean =>
  response.status === 404 &&
  new URL(request.url).pathname.startsWith("/assets/");

/**
 * Gives every response its own nonce, cached or not, and writes the inline
 * scripts of the <head>.
 */
const withNonce = (response: Response, nonce: string): Response => {
  let drawsCity = false;
  return new HTMLRewriter()
    .on(`html[${CITY_PRELOAD_ATTR}]`, {
      element() {
        drawsCity = true;
      },
    })
    .on("meta[charset]", {
      element(element) {
        element.after(
          legacyGateTag(nonce) + (drawsCity ? cityPreloadTag(nonce) : ""),
          { html: true },
        );
      },
    })
    .on("[nonce]", {
      element(element) {
        element.setAttribute("nonce", nonce);
      },
    })
    .transform(response);
};

/**
 * The cache "Purge Everything" clears. DOM's CacheStorage type lacks `default`.
 */
const edgeCache = (caches as unknown as { default: Cache }).default;

const isCacheableDocument = (request: Request, response: Response): boolean =>
  request.method === "GET" &&
  response.status === 200 &&
  isHtml(response.headers);

export default {
  async fetch(
    request: Request,
    env: unknown,
    ctx: ExecutionContext,
  ): Promise<Response> {
    const nonce = crypto.randomUUID();

    // The build id gives each deploy a cold cache.
    const keyUrl = new URL(request.url);
    keyUrl.searchParams.set("__b", __BUILD_ID__);
    const cacheKey = new Request(keyUrl.toString(), { method: "GET" });
    const cached =
      request.method === "GET" ? await edgeCache.match(cacheKey) : undefined;

    const response =
      wwwRedirect(request.url) ??
      cached ??
      (await (
        handler as (
          r: Request,
          e: unknown,
          c: ExecutionContext,
        ) => Promise<Response>
      )(request, env, ctx));

    if (isMissingAsset(request, response)) {
      return new Response("Not found", {
        status: 404,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    const headers = withSecurityHeaders(response.headers, nonce);
    headers.set("X-Cache", cached ? "HIT" : "MISS");

    const out = new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });

    if (!cached && isCacheableDocument(request, out)) {
      // Security headers are set on every serve, so they are not stored.
      const toStore = out.clone();
      const storeHeaders = new Headers(toStore.headers);
      storeHeaders.set("Cache-Control", `public, max-age=${HTML_TTL_SECONDS}`);
      ctx.waitUntil(
        edgeCache.put(
          cacheKey,
          new Response(toStore.body, {
            status: toStore.status,
            headers: storeHeaders,
          }),
        ),
      );
    }

    return isHtml(out.headers) && out.body ? withNonce(out, nonce) : out;
  },
};
