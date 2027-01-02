import { useEffect } from "react";

/** ms */
const SETTLES_IN = 2000;

const MOVES = ["wheel", "touchstart", "pointerdown", "keydown"] as const;

let opened = false;

/**
 * Keeps a deep link (/#contacto) on its section while the page above it grows,
 * until the visitor moves.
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
