import { useEffect, useRef, useState } from "react";

/** 0–1 as the viewport crosses `ref`. Always 1 under reduced motion. */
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
    update();

    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(rafRef.current);
    };
  }, [enabled]);

  return { ref, progress };
};
