/**
 * A browser below the floor gets the server's page, and nothing else.
 *
 * The floor is what Tailwind v4 is built on — cascade layers, `@property`,
 * `color-mix()` and media-query ranges (`(width >= 64rem)`) — which is
 * Chrome 111, Safari 16.4 and Firefox 128. Below it the stylesheet applies
 * in part or not at all, and worse: React 19 treats an error thrown while
 * hydrating as a reason to throw the whole server-rendered document away and
 * render from scratch, and when that render throws too the page is left
 * blank. Seen on a real iPhone 12 on iOS 14 (BrowserStack, 2026-12-28): the
 * HTML arrived complete and readable, `crypto.randomUUID()` did not exist,
 * and the body ended up holding three script tags.
 *
 * So the Worker (server.ts) writes GATE_SCRIPT into every document's `<head>`
 * right after `<meta charset>`, before the stylesheet: it runs before anything
 * is painted, and where the floor is not met it marks `<html class="legacy">`
 * and sets `window.__legacyBrowser`. The client entry (client.tsx) then never
 * hydrates, and the `html.legacy` rules in styles.css — unlayered, so they are
 * the ones such a browser applies in full — turn the server's HTML into a
 * plain column of text on dark, with the notice in __root.tsx on top.
 *
 * The script is ES5 on purpose: the browsers it exists for cannot parse
 * arrow functions or template literals, and a script that fails to parse
 * gates nothing.
 */
export const LEGACY_CLASS = "legacy";

/** Set on `window` by the gate; read by the client entry before hydrating. */
export const LEGACY_FLAG = "__legacyBrowser";

export const GATE_SCRIPT =
  '(function(){var ok=false;try{ok=typeof CSSLayerBlockRule!=="undefined"&&typeof CSSPropertyRule!=="undefined"&&typeof CSS!=="undefined"&&!!CSS.supports&&CSS.supports("color","color-mix(in oklab,red,blue)")&&!!window.matchMedia&&matchMedia("(width >= 1px)").matches}catch(e){ok=false}if(!ok){document.documentElement.className+=" ' +
  LEGACY_CLASS +
  '";window.' +
  LEGACY_FLAG +
  "=true}})();";

/** The tag the Worker writes after `<meta charset>`; `nonce` is the request's own, as in its CSP header. */
export const legacyGateTag = (nonce: string): string =>
  `<script nonce="${nonce}">${GATE_SCRIPT}</script>`;

/**
 * Whether this browser was marked by the gate, or would be: the same four
 * checks, for a document the Worker did not write the gate into (an error
 * page is not cached and not rewritten) — the client must never hydrate
 * where the gate would have said no.
 */
export const isLegacyBrowser = (): boolean => {
  if ((window as unknown as Record<string, unknown>)[LEGACY_FLAG] === true)
    return true;
  try {
    return !(
      typeof CSSLayerBlockRule !== "undefined" &&
      typeof CSSPropertyRule !== "undefined" &&
      typeof CSS !== "undefined" &&
      CSS.supports("color", "color-mix(in oklab,red,blue)") &&
      matchMedia("(width >= 1px)").matches
    );
  } catch {
    return true;
  }
};
