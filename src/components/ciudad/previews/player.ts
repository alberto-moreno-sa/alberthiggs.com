/**
 * previews/player.ts — Runs a preview on a canvas.
 *
 * Nothing is fetched until the canvas is about to be on screen and nothing is
 * drawn while it is off it, so a page with five of them pays for the one being
 * looked at. A hidden canvas (the layout the screen does not use) never is, and
 * one that has gone by gives its pixels back: several megabytes each on a retina
 * screen, drawn again in one frame when it returns.
 */
import type { Preview } from "./scene";

/** Fetch this far before it is on screen. */
const AHEAD = "400px 0px";
/** Draw it, and keep its pixels, from here on: it is painted by the time it shows. */
const MARGIN = "120px 0px";
/** The loops are slow: half of a 60 Hz screen's frames go to the city. */
const FRAME_MS = 1000 / 31;
const MAX_RATIO = 2;
const FONTS = ['500 12px "JetBrains Mono"', '700 12px "JetBrains Mono"'];

export const playPreview = (
  canvas: HTMLCanvasElement,
  preview: Preview,
  { still, onError }: { still: boolean; onError: (error: unknown) => void },
): (() => void) => {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    onError(new Error("No 2D canvas"));
    return () => {};
  }

  let draw: Awaited<ReturnType<Preview["load"]>> | null = null;
  let stopped = false;
  let onScreen = false;
  let size = { w: 0, h: 0 };
  let frame = 0;
  let last = 0;
  let t = 0;

  const paint = () => {
    const { w, h } = size;
    if (!draw || w === 0 || h === 0) return;
    const ratio = Math.min(window.devicePixelRatio, MAX_RATIO);
    const [width, height] = [Math.round(w * ratio), Math.round(h * ratio)];
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    draw(ctx, w, h, still ? preview.still : t);
  };

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    const passed = now - last;
    if (passed < FRAME_MS) return;
    // After a pause it goes on from where it was, not from where it would be.
    t += Math.min(passed, 100) / 1000;
    last = now;
    paint();
  };

  const update = () => {
    cancelAnimationFrame(frame);
    if (stopped || !draw) return;
    if (!onScreen) {
      canvas.width = 0;
      canvas.height = 0;
      return;
    }
    paint();
    if (!still) frame = requestAnimationFrame(tick);
  };

  const near = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      near.disconnect();
      Promise.all([
        preview.load(),
        // Without the font it is drawn in the system's monospace.
        ...FONTS.map((font) => document.fonts.load(font).catch(() => [])),
      ])
        .then(([loaded]) => {
          draw = loaded;
          update();
        })
        .catch((error: unknown) => {
          if (!stopped) onError(error);
        });
    },
    { rootMargin: AHEAD },
  );
  const seen = new IntersectionObserver(
    (entries) => {
      // Several can come at once after a stall; the last is how things are.
      onScreen = entries[entries.length - 1].isIntersecting;
      update();
    },
    { rootMargin: MARGIN },
  );
  const measure = new ResizeObserver(([entry]) => {
    size = { w: entry.contentRect.width, h: entry.contentRect.height };
    if (still && onScreen) paint();
  });
  near.observe(canvas);
  seen.observe(canvas);
  measure.observe(canvas);

  return () => {
    stopped = true;
    cancelAnimationFrame(frame);
    near.disconnect();
    seen.disconnect();
    measure.disconnect();
  };
};
