import { useEffect, useRef } from "react";
import { cn } from "~/lib/cn";
import {
  ciudadStore,
  formatMetres,
  useFlightPath,
  useVeilHole,
  useViewer,
  useViewerGestures,
  viewerPlace,
} from "@alberthiggs/ciudad-viewer";
import { REFORMA, type Station } from "../copy";
import type { Opening } from "../opening";
import { META } from "./panel";
import { Instruments } from "../viewer/Instruments";
import { ViewerNote } from "../viewer/ViewerNote";
import { VIEWER_KEYS } from "../viewer/controls";
import { usePlayKey } from "../viewer/usePlayKey";
import { useViewerNote } from "../viewer/useViewerNote";

/** How much of the frame must be on screen before it takes the camera. */
const ACTIVE_RATIO = 0.5;

/**
 * Corner labels inside the frame, in the HUD's voice. They sit on bright wire
 * with no veil, so each carries a dark halo. On a small screen the open pad
 * reaches up to them, and they make way.
 */
const CORNER =
  "pointer-events-none absolute font-mono text-[10px] uppercase leading-none tracking-[0.12em] text-accent/85 [text-shadow:0_0_6px_#05070a,0_0_3px_#05070a,0_1px_2px_#05070a] transition-opacity max-lg:group-has-[[aria-expanded=true]]/frame:opacity-0 sm:text-[11px] lg:text-[clamp(11px,0.65vw,14px)]";

/** Viewfinder brackets at the frame's corners. */
const BRACKET = "pointer-events-none absolute h-4 w-4 border-accent/90";

/**
 * The city itself, in a frame, for station 05 (StationVisor). Nothing new is
 * drawn: the frame is a window in the stage veil (useVeilHole) through which
 * the same wire the whole page flies over is seen whole, centred and
 * undimmed, and while the frame is on screen the visitor has the camera, with
 * the hands and the controls /visor has: the trackpad, the mouse, the fingers
 * and the keys (useViewerGestures, in the engine) and, over the bottom of the
 * city, the flight and the pad (Instruments). The page keeps its scroll while
 * the frame only passes under the cursor; brought to the city, the cursor
 * takes it there. The whole flight runs down the avenue (avenue.ts), so the frame opens over it wherever the scroll is, and until
 * they touch it the scroll keeps flying. With `opening` the camera glides to that
 * view instead and waits. Leaving the frame gives the
 * camera back to the scroll.
 * It carries no prose of its own, only the figures under it: the station says
 * what it is and leads to the full viewer.
 *
 * Static (server render, no WebGL, reduced motion): the figures under an
 * outlined frame; no controls, nothing to hold.
 */
export const ReformaFrame = ({
  station,
  live,
  opening,
}: {
  station: Station;
  live: boolean;
  /** Must keep its identity between renders: a new one opens the frame again. */
  opening?: Opening;
}) => {
  const areaRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const path = useFlightPath();
  const viewer = useViewer();
  const coords = path ? viewerPlace(viewer, path) : null;

  useVeilHole(frameRef, live);
  useViewerGestures(frameRef, { enabled: live, area: areaRef });
  usePlayKey(live, areaRef);

  // The frame takes the camera once half of it is on screen and gives it back
  // when it leaves — or when the page does.
  useEffect(() => {
    if (!live) return;
    const el = frameRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= ACTIVE_RATIO) {
          if (ciudadStore.getViewer().active) return;
          ciudadStore.activateViewer();
          if (opening) ciudadStore.setViewer({ ...opening, touched: true });
        } else {
          ciudadStore.deactivateViewer();
        }
      },
      { threshold: [0, ACTIVE_RATIO, 1] },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      ciudadStore.deactivateViewer();
    };
  }, [live, opening]);

  const note = useViewerNote(live);

  return (
    <div
      role="group"
      aria-label="Live viewer of the corridor"
      className="legacy-hidden"
    >
      {/* The frame spans the container. Its height follows its width (cqw),
          portrait on phones and 16:9 from lg, and is capped by the viewport
          so half of it can always be on screen. */}
      <div className="@container mt-8 lg:mt-10">
        <div
          ref={areaRef}
          className={cn(
            "group/frame relative h-[max(20rem,min(125cqw,62vh))] w-full border border-accent/40 transition-colors sm:h-[max(20rem,min(70cqw,70vh))] lg:h-[min(56.25cqw,78vh)]",
            live && "hover:border-accent",
          )}
        >
          <div
            ref={frameRef}
            role={live ? "application" : undefined}
            aria-label={live ? VIEWER_KEYS : undefined}
            tabIndex={live ? 0 : undefined}
            className={cn(
              "absolute inset-0 focus-visible:outline-2 focus-visible:outline-accent",
              live &&
                "cursor-grab touch-pan-y select-none active:cursor-grabbing",
            )}
          />
          <span className={cn(BRACKET, "-left-px -top-px border-l border-t")} />
          <span
            className={cn(BRACKET, "-right-px -top-px border-r border-t")}
          />
          <span
            className={cn(BRACKET, "-bottom-px -left-px border-b border-l")}
          />
          <span
            className={cn(BRACKET, "-bottom-px -right-px border-b border-r")}
          />

          <span aria-hidden="true" className={cn(CORNER, "left-3 top-3")}>
            {`Station ${station.index} · Viewer`}
          </span>
          <span
            aria-hidden="true"
            className={cn(CORNER, "right-3 top-3 text-right max-sm:hidden")}
          >
            {coords
              ? `E ${formatMetres(coords[0])} · N ${formatMetres(coords[1])}`
              : "E — · N —"}
          </span>
          {live ? (
            <Instruments opening={opening} />
          ) : (
            <span aria-hidden="true" className={cn(CORNER, "bottom-3 left-3")}>
              Static viewer
            </span>
          )}

          {note ? <ViewerNote>{note}</ViewerNote> : null}
        </div>
      </div>

      <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3 border-t border-white/10 pt-5">
        {REFORMA.stats.map((s) => (
          <div key={s.label}>
            <dt className={cn("font-mono text-text-muted", META)}>{s.label}</dt>
            <dd className="font-mono text-base text-text-primary lg:text-lg 2xl:text-xl">
              {s.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
};
