import { useEffect, type RefObject } from "react";

/**
 * Says when the element at `ref` runs under the HUD, for the page to clear it
 * away: the HUD's lines end about 160 px down, inside the top quarter. An
 * element that is not displayed is never under it.
 */
export const useUnderHud = (
  ref: RefObject<HTMLElement | null>,
  onUnderHud: (under: boolean) => void,
): void => {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => onUnderHud(entries[entries.length - 1].isIntersecting),
      { rootMargin: "0px 0px -75% 0px" },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      onUnderHud(false);
    };
  }, [ref, onUnderHud]);
};
