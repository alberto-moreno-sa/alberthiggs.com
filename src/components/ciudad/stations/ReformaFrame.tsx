import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { Link } from "@tanstack/react-router";
import { cn } from "~/lib/cn";
import {
  ORBIT,
  ciudadStore,
  clampPitch,
  formatMetres,
  keyNudge,
  nudge,
  pinchZoom,
  stationAt,
  useFlightPath,
  useLoadState,
  useStation,
  useVeilHole,
  useViewer,
  zoomLabel,
} from "@alberthiggs/ciudad-viewer";
import { REFORMA, type Station } from "../copy";
import { META } from "./panel";
import { ReformaControls } from "./ReformaControls";

/** Stations in index.json; shown before the client has fetched it. */
const DEFAULT_STATION_COUNT = 50;

/** How much of the frame must be on screen before it takes the camera. */
const ACTIVE_RATIO = 0.5;

/**
 * Corner labels inside the frame, in the HUD's voice. They sit on bright wire
 * with no veil, so each carries a dark halo.
 */
const CORNER =
  "pointer-events-none absolute font-mono text-[10px] uppercase leading-none tracking-[0.12em] text-accent/85 [text-shadow:0_0_6px_#05070a,0_0_3px_#05070a,0_1px_2px_#05070a] sm:text-[11px] lg:text-[clamp(11px,0.65vw,14px)]";

/** Viewfinder brackets at the frame's corners. */
const BRACKET = "pointer-events-none absolute h-4 w-4 border-accent/90";

/** The frame's own words, in its corners: Spanish on the page, English on the home. */
export interface FrameLabels {
  lang: "es" | "en";
  /** top left */
  title: string;
  /** bottom left while live, and the part of it only wide screens show */
  help: string;
  helpMore: string;
  /** bottom left while not live */
  still: string;
}

const useMounted = (): boolean => {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
};

/**
 * The city itself, in a frame: the live proof under the flyover project's
 * card in station 04 (StationProyectos).
 *
 * What the home's Reforma section shows, on this page. Nothing new is
 * drawn: the frame is a window in the stage veil (useVeilHole) through which
 * the same wire the whole page flies over is seen whole, centred and
 * undimmed, and while the frame is on screen the visitor has the camera —
 * drag to orbit, pinch or the buttons to zoom, the arrow keys on the frame
 * or the movement keys under it to turn, tilt and step along the line, the
 * scrubber or play to walk the fifty stations (ReformaControls; the maths
 * in viewer.ts, read by CityCanvas). The whole flight runs down the avenue
 * (avenue.ts), so the frame opens over it wherever the scroll is, and until
 * they touch it the scroll keeps flying: entering the frame is not a cut,
 * and leaving it gives the camera back.
 * It carries no prose of its own: the card above tells the story, the
 * figures and the link to the full viewer sit under the frame.
 *
 * Static (server render, no WebGL, reduced motion): the figures and the link
 * around an outlined frame; no controls, nothing to hold.
 *
 * With `full` (CiudadVisor, /lab/visor) the frame grows to fill its flex
 * parent instead of following its width, and the figures and the link to
 * the full viewer are left out: the page is the full viewer.
 *
 * With `stage` (the home's Reforma section, components/Reforma.tsx) the
 * canvas and its labels are drawn inside the frame rather than on a stage
 * behind the page: there is no veil to open, and the canvas picks in the
 * frame's own pixels. `labels` puts the corner words in the host's language.
 */
export const ReformaFrame = ({
  station,
  live,
  full = false,
  stage,
  labels,
}: {
  station: Station;
  live: boolean;
  full?: boolean;
  /** Embedded: what to draw inside the frame (the canvas and its labels, or a still). */
  stage?: ReactNode;
  labels?: FrameLabels;
}) => {
  const words: FrameLabels = labels ?? {
    lang: "es",
    title: full ? "Visor · Reforma" : `Estación ${station.index} · Visor`,
    help: "Arrastra para girar",
    helpMore: " · flechas para moverte · pellizca para acercar",
    still: "Visor estático",
  };
  const frameRef = useRef<HTMLDivElement>(null);
  const mounted = useMounted();
  const path = useFlightPath();
  const load = useLoadState();
  const viewer = useViewer();
  const current = useStation();
  const count = path?.stations.length ?? DEFAULT_STATION_COUNT;
  const coords = path
    ? stationAt(current / Math.max(1, count - 1), path.stations)
    : null;

  // Embedded, the stage is inside the frame: nothing to cut a hole in.
  useVeilHole(frameRef, live && !stage);

  // The frame takes the camera once half of it is on screen and gives it back
  // when it leaves — or when the page does.
  useEffect(() => {
    if (!live) return;
    const el = frameRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= ACTIVE_RATIO) {
          if (!ciudadStore.getViewer().active) ciudadStore.activateViewer();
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
  }, [live]);

  // ── Orbit by hand ─────────────────────────────────────────────────────
  // One pointer turns the camera; two pinch the zoom. The layer lets vertical
  // touches through (`touch-pan-y`), so a thumb still scrolls the page and
  // only a sideways drag orbits.
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ distance: number; zoom: number } | null>(null);

  const pinchDistance = (): number => {
    const [a, b] = [...pointers.current.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  // The arrow keys move the camera while the frame has focus; the page's
  // own keys pass through untouched.
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const what = keyNudge(e.key, e.shiftKey);
    if (!what) return;
    e.preventDefault();
    ciudadStore.setViewer(nudge(ciudadStore.getViewer(), what, count));
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      pinch.current = {
        distance: pinchDistance(),
        zoom: ciudadStore.getViewer().zoom,
      };
    }
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) {
      // A free cursor: tell the canvas where, so it can name the building.
      if (e.pointerType === "mouse") {
        // The canvas picks in its own pixels: the viewport's on the page,
        // the frame's when the stage is drawn inside it.
        const box = stage
          ? e.currentTarget.getBoundingClientRect()
          : {
              left: 0,
              top: 0,
              width: window.innerWidth,
              height: window.innerHeight,
            };
        const x = e.clientX - box.left;
        const y = e.clientY - box.top;
        ciudadStore.setPointer({
          x,
          y,
          nx: (x / box.width) * 2 - 1,
          ny: -(y / box.height) * 2 + 1,
        });
      }
      return;
    }
    ciudadStore.setPointer(null);
    const next = { x: e.clientX, y: e.clientY };
    pointers.current.set(e.pointerId, next);
    const v = ciudadStore.getViewer();
    if (pointers.current.size >= 2 && pinch.current) {
      ciudadStore.setViewer({
        zoom: pinchZoom(
          pinch.current.zoom,
          pinch.current.distance,
          pinchDistance(),
        ),
        touched: true,
      });
      return;
    }
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    if (dx === 0 && dy === 0) return;
    ciudadStore.setViewer({
      yaw: v.yaw - dx * ORBIT.yawPerPx,
      pitch: clampPitch(v.pitch + dy * ORBIT.pitchPerPx),
      touched: true,
    });
  };

  const onPointerLeave = () => {
    ciudadStore.setPointer(null);
    ciudadStore.setHover(null);
  };

  const onPointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  // Embedded, what shows while the viewer is not live is the host's business.
  const note = !mounted
    ? null
    : !live
      ? stage
        ? null
        : "Live viewer off — it needs WebGL and motion"
      : !load.ready
        ? "Streaming the city…"
        : null;

  const grow = full ? "flex min-h-0 flex-1 flex-col" : undefined;

  return (
    <div role="group" aria-label="Live viewer of the corridor" className={grow}>
      <div className={grow}>
        {/* The frame spans the container. Its height follows its width
            (cqw), portrait on phones and 16:9 from lg, and is capped by the
            viewport so half of it can always be on screen; full screen it
            takes whatever height the page gives it. */}
        <div className={cn("@container", full ? grow : "mt-8 lg:mt-10")}>
          <div
            ref={frameRef}
            role={live ? "application" : undefined}
            aria-label={
              live
                ? "Camera. Arrow keys turn and step along the line, Shift with up and down tilts, plus and minus zoom."
                : undefined
            }
            tabIndex={live ? 0 : undefined}
            onKeyDown={live ? onKeyDown : undefined}
            className={cn(
              "relative w-full border border-accent/40 focus-visible:outline-2 focus-visible:outline-accent",
              full
                ? "min-h-0 flex-1"
                : "h-[min(125cqw,62vh)] sm:h-[min(70cqw,70vh)] lg:h-[min(56.25cqw,78vh)]",
            )}
          >
            {stage ? (
              <div className="absolute inset-0 overflow-hidden">{stage}</div>
            ) : null}

            {live ? (
              <div
                aria-hidden="true"
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerEnd}
                onPointerCancel={onPointerEnd}
                onPointerLeave={onPointerLeave}
                className="absolute inset-0 cursor-grab touch-pan-y select-none active:cursor-grabbing"
              />
            ) : null}

            <span
              className={cn(BRACKET, "-left-px -top-px border-l border-t")}
            />
            <span
              className={cn(BRACKET, "-right-px -top-px border-r border-t")}
            />
            <span
              className={cn(BRACKET, "-bottom-px -left-px border-b border-l")}
            />
            <span
              className={cn(BRACKET, "-bottom-px -right-px border-b border-r")}
            />

            <span
              aria-hidden="true"
              lang={words.lang}
              className={cn(CORNER, "left-3 top-3")}
            >
              {words.title}
            </span>
            <span
              aria-hidden="true"
              className={cn(CORNER, "right-3 top-3 text-right max-sm:hidden")}
            >
              {coords
                ? `E ${formatMetres(coords[0])} · N ${formatMetres(coords[1])}`
                : "E — · N —"}
            </span>
            <span
              aria-hidden="true"
              lang={words.lang}
              className={cn(CORNER, "bottom-3 left-3")}
            >
              {live ? (
                <>
                  {words.help}
                  <span className="max-sm:hidden">{words.helpMore}</span>
                </>
              ) : (
                words.still
              )}
            </span>
            <span aria-hidden="true" className={cn(CORNER, "bottom-3 right-3")}>
              Zoom {zoomLabel(viewer.zoom)}
            </span>

            {note ? (
              <p className="pointer-events-none absolute inset-0 flex items-center justify-center p-6 text-center font-mono text-xs uppercase tracking-[0.14em] text-text-muted">
                <span className="rounded bg-[#05070a]/85 px-3 py-2">
                  {note}
                </span>
              </p>
            ) : null}
          </div>
        </div>

        {live ? <ReformaControls count={count} /> : null}

        {full ? null : (
          <div className="mt-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 border-t border-white/10 pt-5">
            <dl className="flex flex-wrap gap-x-8 gap-y-3">
              {REFORMA.stats.map((s) => (
                <div key={s.label}>
                  <dt className={cn("font-mono text-text-muted", META)}>
                    {s.label}
                  </dt>
                  <dd className="font-mono text-base text-text-primary lg:text-lg 2xl:text-xl">
                    {s.value}
                  </dd>
                </div>
              ))}
            </dl>
            <Link
              to="/lab/visor"
              className="font-mono text-sm text-accent transition hover:text-accent-dim 2xl:text-base"
            >
              {REFORMA.fullViewer}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};
