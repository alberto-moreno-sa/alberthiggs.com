import { useEffect } from "react";
import { ciudadStore } from "./ciudadStore";
import { TACO_STATION_ID } from "./copy";
import { HOLD_DRIFT, flightProgress, type Hold } from "./corridor";

/**
 * The taco's section is a 250vh track with a 100vh pinned viewport, so it is
 * pinned — and the camera holds — while the section's top is above the
 * viewport and its bottom still below it. Without JavaScript or under reduced
 * motion the section is short and there is nothing to hold.
 */
const tacoHold = (viewportHeight: number): Hold | null => {
  const el = document.getElementById(TACO_STATION_ID);
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  const start = rect.top + window.scrollY;
  const end = start + rect.height - viewportHeight;
  return end > start ? { start, end, drift: HOLD_DRIFT } : null;
};

/**
 * Publish document scroll progress to the store, at most once a frame.
 *
 * A passive listener plus requestAnimationFrame is the whole scroll library:
 * the browser batches wheel events, we coalesce them to one store write, and
 * the canvas picks the value up in its own loop.
 */
export const useScrollDrive = (): void => {
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const doc = document.documentElement;
      const vh = window.innerHeight;
      ciudadStore.setProgress(
        flightProgress(window.scrollY, doc.scrollHeight, vh, tacoHold(vh)),
      );
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    update();
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(raf);
      ciudadStore.setProgress(0);
    };
  }, []);
};
