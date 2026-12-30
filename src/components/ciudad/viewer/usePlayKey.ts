import { useEffect, type RefObject } from "react";
import { ciudadStore } from "@alberthiggs/ciudad-viewer";
import { togglePlay } from "./controls";

/** On these Space is their own. */
const OWN_SPACE = "button, a, [role=slider]";

/**
 * Space plays the flight and pauses it: from anywhere on /visor, and in a
 * frame on a page, where Space scrolls, only with the focus inside `area` and
 * the frame on screen.
 */
export const usePlayKey = (
  live: boolean,
  area?: RefObject<HTMLElement | null>,
): void => {
  useEffect(() => {
    const on: HTMLElement | Window | null = area ? area.current : window;
    if (!live || !on) return;
    const onKeyDown = (event: Event) => {
      const e = event as KeyboardEvent;
      if (e.key !== " " || e.defaultPrevented) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      // Scrolled away, the frame keeps the focus but not the camera.
      if (!ciudadStore.getViewer().active) return;
      if (e.target instanceof Element && e.target.closest(OWN_SPACE)) return;
      e.preventDefault();
      // Held down it is still one press.
      if (!e.repeat) togglePlay();
    };
    on.addEventListener("keydown", onKeyDown);
    return () => on.removeEventListener("keydown", onKeyDown);
  }, [live, area]);
};
