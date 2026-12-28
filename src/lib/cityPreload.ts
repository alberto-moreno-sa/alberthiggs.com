import { cityPreloadScript } from "@alberthiggs/ciudad-viewer";
import { LEGACY_FLAG } from "./legacyGate";

/**
 * The city's index and its streets go out with the HTML.
 *
 * The canvas chunk (three.js, loaded lazily) is what asks for `index.json`
 * and `roads.bin`; left to it, both start half a second after the HTML and
 * the first buildings and the traffic with them. So the Worker (server.ts)
 * writes the viewer's own inline script (`cityPreloadScript`) into the
 * `<head>` of the pages that draw the city: it starts the two `fetch()`
 * calls as the HTML is parsed, and the canvas takes the responses when it
 * mounts.
 *
 * It used to be two `<link rel="preload" as="fetch">`. Chromium and Firefox
 * reuse such a preload for the viewer's `fetch()`; WebKit never does, in any
 * of the variants tried (with and without `crossorigin`, with an
 * `AbortSignal`, with `cache: "force-cache"`, under `immutable` or
 * `no-cache`), so Safari and every iOS browser downloaded 180 KB twice. A
 * `fetch()` the page starts itself is one request per file in every engine,
 * with the same head start.
 *
 * Why the Worker and not React: an inline script waits for every stylesheet
 * above it, and React 19 renders the stylesheet ahead of any other child of
 * `<head>`, so a script rendered there starts the fetches a CSS download
 * later (~100 ms on a 40 ms round trip). Placed right after `<meta charset>`
 * it runs before the stylesheet is even requested. The routes that draw the
 * city declare `staticData: { cityPreload: true }`; the shell (__root.tsx)
 * turns that into CITY_PRELOAD_ATTR on `<html>`, which is what the Worker
 * reads, since it streams the document and cannot see a route. React never
 * renders the script, so hydration has nothing to match, and a client-side
 * navigation here just lets the canvas ask for the files itself.
 */
export const CITY_PRELOAD_ATTR = "data-city-preload";

/**
 * The tag the Worker writes after `<meta charset>`, behind the gate
 * (legacyGate.ts) that it writes just before: a browser the gate marked will
 * never draw the city, so it should not download 180 KB of it. `nonce` is
 * the request's own, as in its CSP header.
 */
export const cityPreloadTag = (nonce: string): string =>
  `<script nonce="${nonce}">if(!window.${LEGACY_FLAG}){${cityPreloadScript()}}</script>`;

declare module "@tanstack/react-router" {
  interface StaticDataRouteOption {
    /** The route draws the city: send its index and its streets with the HTML. */
    cityPreload?: boolean;
  }
}
