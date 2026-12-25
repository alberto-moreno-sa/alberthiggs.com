import { useEffect, useState, type RefObject } from "react";
import { usePrefersReducedMotion } from "~/hooks/usePrefersReducedMotion";

/**
 * Whether a station is in the middle band of the screen, for its slide-in.
 *
 * Starts true. The server has no idea where the viewport is, and a section
 * that ships hidden stays hidden for anyone without JavaScript. The observer's
 * first callback corrects the state right after mount; the sections that get
 * hidden by it are below the fold, so nothing on screen flickers. Under
 * reduced motion everything simply stays shown.
 */
export const useStationReveal = (ref: RefObject<HTMLElement | null>) => {
  const reducedMotion = usePrefersReducedMotion();
  const [active, setActive] = useState(true);

  useEffect(() => {
    if (reducedMotion) {
      setActive(true);
      return;
    }
    const el = ref.current;
    if (!el) return;
    // Sections run taller than the viewport, so a ratio threshold could never
    // fire; a shrunken root is what "in the middle of the screen" means.
    const observer = new IntersectionObserver(
      ([entry]) => setActive(entry.isIntersecting),
      { threshold: 0, rootMargin: "-22% 0px -22% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, reducedMotion]);

  return active;
};

/** The slide-in itself, on the station's content wrapper. */
export const revealClass = (active: boolean): string =>
  active
    ? "translate-y-0 opacity-100 transition-all duration-700 ease-out"
    : "translate-y-8 opacity-0 transition-all duration-700 ease-out";
