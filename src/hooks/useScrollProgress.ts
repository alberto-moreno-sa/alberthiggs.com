import { useEffect, useRef, useState } from "react";

/**
 * Progress (0–1) of the viewport through the element `ref` points at: 0 while
 * its top is at the top of the screen, 1 once its bottom is. Meant for a tall
 * track with a sticky child. Under reduced motion it reports 1 at once, so
 * everything the scroll would reveal is simply shown.
 *
 * `enabled` false leaves the value at 0 and listens to nothing; flipping it
 * on later (re)attaches, so a page that mounts the track only after
 * hydration still gets a first reading.
 */
export const useScrollProgress = (
  enabled = true,
): {
  ref: React.RefObject<HTMLDivElement | null>;
  progress: number;
} => {
  const ref = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    if (!enabled) return;

    // Respect prefers-reduced-motion
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motionQuery.matches) {
      setProgress(1);
      return;
    }

    const update = () => {
      const el = ref.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const totalScroll = rect.height - viewportHeight;
      if (totalScroll <= 0) return;

      const scrolled = -rect.top;
      const raw = scrolled / totalScroll;
      setProgress(Math.max(0, Math.min(1, raw)));
    };

    const onScroll = () => {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(update);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    update(); // initial check

    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(rafRef.current);
    };
  }, [enabled]);

  return { ref, progress };
};
