/**
 * Marks browsers below Tailwind v4's floor (Chrome 111, Safari 16.4, Firefox
 * 128). They keep the server's HTML: React 19 blanks the page when hydration
 * throws. The script must stay ES5.
 */
export const LEGACY_CLASS = "legacy";

export const LEGACY_FLAG = "__legacyBrowser";

export const GATE_SCRIPT =
  '(function(){var ok=false;try{ok=typeof CSSLayerBlockRule!=="undefined"&&typeof CSSPropertyRule!=="undefined"&&typeof CSS!=="undefined"&&!!CSS.supports&&CSS.supports("color","color-mix(in oklab,red,blue)")&&!!window.matchMedia&&matchMedia("(width >= 1px)").matches}catch(e){ok=false}if(!ok){document.documentElement.className+=" ' +
  LEGACY_CLASS +
  '";window.' +
  LEGACY_FLAG +
  "=true}})();";

export const legacyGateTag = (nonce: string): string =>
  `<script nonce="${nonce}">${GATE_SCRIPT}</script>`;

/** Repeats the gate's checks, for documents the Worker didn't write it into. */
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
