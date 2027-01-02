import { cityPreloadScript } from "@alberthiggs/ciudad-viewer";
import { LEGACY_FLAG } from "./legacyGate";

/**
 * Starts fetching the city's index and streets while the HTML is parsed. Not a
 * <link rel="preload">: WebKit doesn't reuse it for fetch() and downloads
 * twice. The Worker writes it, since React would place it after the stylesheet.
 */
export const CITY_PRELOAD_ATTR = "data-city-preload";

export const cityPreloadTag = (nonce: string): string =>
  `<script nonce="${nonce}">if(!window.${LEGACY_FLAG}){${cityPreloadScript()}}</script>`;

declare module "@tanstack/react-router" {
  interface StaticDataRouteOption {
    cityPreload?: boolean;
  }
}
