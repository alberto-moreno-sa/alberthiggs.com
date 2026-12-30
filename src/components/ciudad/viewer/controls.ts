/** ciudad/viewer/controls.ts — What the viewer's controls share. */
import { INITIAL_VIEWER, ciudadStore } from "@alberthiggs/ciudad-viewer";
import type { Opening } from "../opening";

export const BUTTON =
  "flex h-11 w-11 shrink-0 items-center justify-center rounded border border-white/15 bg-[#05070a]/80 font-mono text-sm text-text-primary transition hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-accent";

export const LABEL =
  "font-mono text-[11px] uppercase tracking-[0.14em] lg:text-[clamp(11px,0.65vw,14px)]";

/** Stations on the line; shown before the client has it. */
export const DEFAULT_STATION_COUNT = 50;

/** What the keys do, for whoever arrives at the camera with them. */
export const VIEWER_KEYS =
  "Camera. The up and down arrows move, left and right or Q and E turn, Shift with up and down tilts, W, A, S and D move, plus and minus zoom, Space flies.";

/**
 * Back to the opening view: where the frame opens, or else the flight — the
 * scroll's own pose, which drives the playhead again until the visitor takes
 * it.
 */
export const openView = (opening?: Opening): void =>
  ciudadStore.setViewer({
    ...INITIAL_VIEWER,
    active: true,
    t: ciudadStore.getProgress(),
    ...opening,
    touched: opening !== undefined,
  });

/** Play or pause the flight; from the end of the line it starts over. */
export const togglePlay = (): void => {
  const { playing, t } = ciudadStore.getViewer();
  ciudadStore.setViewer({
    playing: !playing,
    t: t >= 1 ? 0 : t,
    // The flight goes down the avenue: it takes the camera back to it.
    ...(playing ? {} : { pan: INITIAL_VIEWER.pan }),
    touched: true,
  });
};
