import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Link } from "@tanstack/react-router";
import { cn } from "~/lib/cn";
import {
  ciudadStore,
  useFlightPath,
  useLoadState,
  useStation,
  useViewer,
} from "../ciudadStore";
import { REFORMA, type Station } from "../copy";
import { stationAt } from "../corridor";
import { formatMetres } from "../geojson";
import { StationHeader } from "../StationHeader";
import { revealClass, useStationReveal } from "../useStationReveal";
import { useVeilHole } from "../useVeilHole";
import { ORBIT, clampPitch, pinchZoom, zoomLabel } from "../viewer";
import { BAND, BODY, CONTAINER, META } from "./panel";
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

const useMounted = (): boolean => {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
};

/**
 * Station 04: the city itself, in a frame.
 *
 * The home's "Reforma in 3D" section, rebuilt for this page. Nothing new is
 * drawn: the frame is a window in the stage veil (useVeilHole) through which
 * the same wire the whole page flies over is seen whole, centred and
 * undimmed, and while the frame is on screen the visitor has the camera —
 * drag to orbit, pinch or the buttons to zoom, the scrubber or play to walk
 * the fifty stations (ReformaControls; the maths in viewer.ts, read by
 * CityCanvas). Until they touch it the scroll keeps flying, as everywhere
 * else, so entering the frame is not a cut; leaving it gives the camera back.
 *
 * Static (server render, no WebGL, reduced motion): the header, the copy, the
 * figures and the link to the full viewer around an outlined frame; no
 * controls, nothing to hold.
 */
export const StationReforma = ({
  station,
  total,
  live,
}: {
  station: Station;
  total: number;
  live: boolean;
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const active = useStationReveal(sectionRef);
  const mounted = useMounted();
  const path = useFlightPath();
  const load = useLoadState();
  const viewer = useViewer();
  const current = useStation();
  const titleId = `${station.id}-title`;
  const count = path?.stations.length ?? DEFAULT_STATION_COUNT;
  const coords = path
    ? stationAt(current / Math.max(1, count - 1), path.stations)
    : null;

  useVeilHole(frameRef, live);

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
        ciudadStore.setPointer({
          x: e.clientX,
          y: e.clientY,
          nx: (e.clientX / window.innerWidth) * 2 - 1,
          ny: -(e.clientY / window.innerHeight) * 2 + 1,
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

  const note = !mounted
    ? null
    : !live
      ? "Live viewer off — it needs WebGL and motion"
      : !load.ready
        ? "Streaming the city…"
        : null;

  return (
    <section
      ref={sectionRef}
      id={station.id}
      aria-labelledby={titleId}
      data-active={active}
      className="relative py-24"
    >
      <div className={cn(CONTAINER, revealClass(active))}>
        <StationHeader station={station} total={total} titleId={titleId} />
        <p
          className={cn(
            BAND,
            BODY,
            "mt-6 max-w-(--ciudad-column) max-lg:py-4 lg:mt-8",
          )}
        >
          {REFORMA.intro}
        </p>

        {/* The frame spans the container. Its height follows its width
            (cqw), portrait on phones and 16:9 from lg, and is capped by the
            viewport so half of it can always be on screen. */}
        <div className="mt-8 @container lg:mt-10">
          <div
            ref={frameRef}
            className="relative h-[min(125cqw,62vh)] w-full border border-accent/40 sm:h-[min(70cqw,70vh)] lg:h-[min(56.25cqw,78vh)]"
          >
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
              lang="es"
              className={cn(CORNER, "left-3 top-3")}
            >
              Estación {station.index} · Visor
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
              lang="es"
              className={cn(CORNER, "bottom-3 left-3")}
            >
              {live ? (
                <>
                  Arrastra para girar
                  <span className="max-sm:hidden">
                    {" "}
                    · pellizca para acercar
                  </span>
                </>
              ) : (
                "Visor estático"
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
            to="/lab/survey"
            className="font-mono text-sm text-accent transition hover:text-accent-dim 2xl:text-base"
          >
            {REFORMA.fullViewer}
          </Link>
        </div>
      </div>
    </section>
  );
};
