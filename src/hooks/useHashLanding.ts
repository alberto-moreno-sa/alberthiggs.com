import { useEffect } from "react";

/** How long after opening the page may still be growing, ms. */
const SETTLES_IN = 2000;

/** What says the visitor has taken over. */
const MOVES = ["wheel", "touchstart", "pointerdown", "keydown"] as const;

/** Only the document's first page is opened by a link from outside. */
let opened = false;

/**
 * Keeps a link into the page (/#contacto) on its section while the page
 * settles.
 *
 * The router scrolls to the section as soon as it hydrates, and only then do
 * the taco's track, the viewer's controls and the fonts take their place
 * above it: the section moves on, by more than a screen, and the jump falls
 * short. So for the first moments, or until the visitor moves, every change
 * in the page's height lands on the section again; the observer runs before
 * the paint, so none of it is seen. And so does every scroll: the router's
 * own is a smooth one, and WebKit gives it one more step after being told to
 * land. Landing where the page already is scrolls nothing, so it ends there.
 *
 * A reload or a step back returns to where the visitor was, which is the
 * router's business and is left alone.
 */
export const useHashLanding = (): void => {
  useEffect(() => {
    if (opened) return;
    opened = true;

    const [entry] = performance.getEntriesByType("navigation");
    if ((entry as PerformanceNavigationTiming | undefined)?.type !== "navigate")
      return;
    const target = document.getElementById(window.location.hash.slice(1));
    if (!target) return;

    const land = () => target.scrollIntoView({ behavior: "instant" });
    const grown = new ResizeObserver(land);
    const stop = () => {
      grown.disconnect();
      clearTimeout(settled);
      window.removeEventListener("scroll", land);
      for (const move of MOVES) window.removeEventListener(move, stop);
    };
    const settled = setTimeout(stop, SETTLES_IN);
    for (const move of MOVES)
      window.addEventListener(move, stop, { passive: true });
    window.addEventListener("scroll", land, { passive: true });
    grown.observe(document.body);
    return stop;
  }, []);
};
