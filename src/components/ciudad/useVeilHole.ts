import { useEffect, type RefObject } from "react";
import { ciudadStore } from "./ciudadStore";
import { LABELS_ID } from "./landmarks";
import { holePolygon } from "./viewer";

/** The id CiudadHero gives the stage veil, so a frame can open it. */
export const VEIL_ID = "ciudad-veil";

/**
 * The id of the solid layer over the veil. On wide screens the veil only
 * covers the copy's column and leaves the city clear on the right; while a
 * frame is on screen this layer darkens everything around it instead, so the
 * frame reads as the one window onto the city.
 */
export const VEIL_SOLID_ID = "ciudad-veil-solid";

/**
 * How much of the viewport the frame has to fill for the surroundings to go
 * fully dark; below that the darkness scales with it, so scrolling into the
 * station is a fade, not a cut.
 */
const SOLID_AT = 0.45;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Opens the stage veil over `ref` while it is on screen.
 *
 * The veil is a fixed layer; the frame scrolls. While the frame is on screen
 * its viewport rectangle is cut out of the veil and of the solid layer every
 * animation frame with a `clip-path` (`holePolygon`), and the solid layer
 * fades in with how much of the frame shows, so inside it the city is seen
 * as the canvas draws it and around it everything is dark. One rectangle
 * read and two style writes a frame, and only while the frame shows: off
 * screen the loop stops and both cuts go, until a scroll or a resize brings
 * them back.
 */
export const useVeilHole = (
  ref: RefObject<HTMLElement | null>,
  enabled: boolean,
): void => {
  useEffect(() => {
    if (!enabled) return;
    const veil = document.getElementById(VEIL_ID);
    const solid = document.getElementById(VEIL_SOLID_ID);
    const labels = document.getElementById(LABELS_ID);
    const frame = ref.current;
    if (!veil || !frame) return;

    let raf = 0;
    let open = false;
    const close = () => {
      veil.style.clipPath = "";
      if (solid) {
        solid.style.clipPath = "";
        solid.style.opacity = "";
      }
      if (labels) labels.style.clipPath = "";
      ciudadStore.setFrame(null);
      open = false;
    };
    const update = () => {
      raf = 0;
      const r = frame.getBoundingClientRect();
      const vh = window.innerHeight;
      const onScreen =
        r.bottom > 0 && r.top < vh && r.right > 0 && r.left < window.innerWidth;
      if (!onScreen) {
        if (open) close();
        return;
      }
      const hole = holePolygon(r.left, r.top, r.right, r.bottom);
      veil.style.clipPath = hole;
      if (labels) {
        labels.style.clipPath = `inset(${r.top}px ${window.innerWidth - r.right}px ${vh - r.bottom}px ${r.left}px)`;
      }
      ciudadStore.setFrame({
        left: r.left,
        top: r.top,
        right: r.right,
        bottom: r.bottom,
      });
      if (solid) {
        const visible = Math.min(r.bottom, vh) - Math.max(r.top, 0);
        solid.style.clipPath = hole;
        solid.style.opacity = String(
          clamp01(visible / Math.min(r.height, vh * SOLID_AT)),
        );
      }
      open = true;
      // Keep following while on screen: the reveal transition moves the
      // frame without a scroll event.
      raf = requestAnimationFrame(update);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(raf);
      close();
    };
  }, [ref, enabled]);
};
