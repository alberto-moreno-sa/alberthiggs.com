import { createRouter as createTanStackRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
  // A placeholder. src/server.ts rewrites every nonce attribute on the way out
  // and sets the CSP header to match, so the value used at render time never
  // reaches the browser — which is what lets the rendered HTML be cached.
  //
  // Not `crypto.randomUUID()`: this runs in the browser too, as the client
  // entry builds its router before hydrating, and in Safari before 15.4 or
  // Chrome before 92 that function does not exist. A throw there is not a
  // missing nonce but a blank page — React 19 drops the server's document
  // when hydration fails (lib/legacyGate.ts). Any string will do; this one
  // is still fresh per render.
  const nonce =
    Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);

  return createTanStackRouter({
    routeTree,
    scrollRestoration: true,
    defaultPreload: "intent",
    // Not 0: with intent-preloading, a zero stale time means the preload
    // fetched on hover is already stale by the time the click lands, so the
    // loader runs twice. Content only changes when the CMS is edited.
    defaultPreloadStaleTime: 30_000,
    ssr: { nonce },
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
