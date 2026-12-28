import { cityDataUrl } from "@alberthiggs/ciudad-viewer";

/**
 * Preload hints for the pages that draw the city. Its index and its streets
 * go out with the HTML, so both have landed by the time the canvas chunk
 * (three.js, loaded lazily) has evaluated and asks for them; left to the
 * viewer, that chain starts half a second later and the traffic with it.
 * `as: "fetch"` with `crossOrigin: "anonymous"` is what a plain `fetch()`
 * of the same origin looks like, which is what the viewer does; anything
 * else and the browser downloads the files twice. At low priority they
 * yield to the scripts the page needs first and still land in time. The
 * tiles are not here: the viewer picks them nearest the camera as it goes.
 */
export const cityPreloadLinks = [
  {
    rel: "preload",
    href: cityDataUrl("index.json"),
    as: "fetch",
    crossOrigin: "anonymous" as const,
    fetchPriority: "low" as const,
  },
  {
    rel: "preload",
    href: cityDataUrl("roads.bin"),
    as: "fetch",
    crossOrigin: "anonymous" as const,
    fetchPriority: "low" as const,
  },
];
