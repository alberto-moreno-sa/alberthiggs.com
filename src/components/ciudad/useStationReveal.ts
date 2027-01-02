import { useEffect, useState, type RefObject } from "react";
import { usePrefersReducedMotion } from "~/hooks/usePrefersReducedMotion";

/** Starts true, so the content shows without JavaScript. */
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
    // Sections are taller than the viewport: a ratio threshold would never
    // fire.
    const observer = new IntersectionObserver(
      ([entry]) => setActive(entry.isIntersecting),
      { threshold: 0, rootMargin: "-22% 0px -22% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, reducedMotion]);

  return active;
};

export const revealClass = (active: boolean): string =>
  active
    ? "translate-y-0 opacity-100 transition-all duration-700 ease-out"
    : "translate-y-8 opacity-0 transition-all duration-700 ease-out";
