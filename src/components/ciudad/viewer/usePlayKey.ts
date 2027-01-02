import { useEffect, type RefObject } from "react";
import { ciudadStore } from "@alberthiggs/ciudad-viewer";
import { togglePlay } from "./controls";

const OWN_SPACE = "button, a, [role=slider]";

/** On a page Space scrolls, so it only plays with the focus inside `area`. */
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
      // The frame can keep the focus after scrolling away.
      if (!ciudadStore.getViewer().active) return;
      if (e.target instanceof Element && e.target.closest(OWN_SPACE)) return;
      e.preventDefault();
      if (!e.repeat) togglePlay();
    };
    on.addEventListener("keydown", onKeyDown);
    return () => on.removeEventListener("keydown", onKeyDown);
  }, [live, area]);
};
