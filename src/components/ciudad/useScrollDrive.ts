import { useEffect } from "react";
import { ciudadStore } from "./ciudadStore";
import { scrollProgress } from "./corridor";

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
      ciudadStore.setProgress(
        scrollProgress(window.scrollY, doc.scrollHeight, window.innerHeight),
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
