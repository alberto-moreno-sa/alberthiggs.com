import { createRouter as createTanStackRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
  // Placeholder: server.ts replaces every nonce. Not crypto.randomUUID(), which
  // Safari < 15.4 lacks: it would blank the page.
  const nonce =
    Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);

  return createTanStackRouter({
    routeTree,
    scrollRestoration: true,
    defaultPreload: "intent",
    // Above 0, so what was preloaded on hover is still fresh on click.
    defaultPreloadStaleTime: 30_000,
    ssr: { nonce },
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
