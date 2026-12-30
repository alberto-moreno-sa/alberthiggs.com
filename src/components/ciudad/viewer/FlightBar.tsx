import {
  useCallback,
  useMemo,
  useRef,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import {
  alongPath,
  ciudadStore,
  nearestStation,
  returnTo,
  stationIndex,
  useFlightPath,
  useLandmarks,
  useViewer,
  yawToward,
} from "@alberthiggs/ciudad-viewer";
import { cn } from "~/lib/cn";
import { togglePlay } from "./controls";

/** Stations back from a tower that its mark flies to: ~150 m, so it rises between the camera and its look-ahead point. */
const LOOK_BACK = 4;
/** Marks closer than this share one, as a fraction of the line. */
const MARK_GAP = 0.12;
/** A mark flies out to here: a 240 m tower a kilometre off fits the frame, roof and label; the visitor can come closer. */
const MARK_ZOOM = 1;
/** …and a little farther when the frame is taller than wide, as on a phone, where it sees less of the sky. */
const MARK_ZOOM_PORTRAIT = 0.85;

/** The zoom a mark flies to, for the frame as it is now. */
const markZoom = (): number => {
  const f = ciudadStore.getFrame();
  const portrait = f ? f.right - f.left < f.bottom - f.top : false;
  return portrait ? MARK_ZOOM_PORTRAIT : MARK_ZOOM;
};

/**
 * The scrubber over the flight's stations, with a mark for the towers it
 * passes. Seeking takes the camera back to the avenue; moving over the city
 * by hand takes the playhead along with it.
 *
 * It is a div, not an <input type=range>, so the ticks can show where the
 * fifty stations are; it still answers the keyboard as a slider, and Space or
 * Enter on it plays.
 */
export const FlightBar = ({
  count,
  className,
}: {
  count: number;
  className?: string;
}) => {
  const viewer = useViewer();
  const path = useFlightPath();
  const landmarks = useLandmarks();
  const trackRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const last = Math.max(1, count - 1);
  const station = stationIndex(viewer.t, count);

  const seek = useCallback((clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.width <= 0) return;
    ciudadStore.setViewer(returnTo((clientX - r.left) / r.width));
  }, []);

  const seekStation = (i: number) => ciudadStore.setViewer(returnTo(i / last));

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    dragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    seek(e.clientX);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (dragging.current) seek(e.clientX);
  };
  const onPointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    dragging.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    switch (e.key) {
      case "ArrowLeft":
      case "ArrowDown":
        e.preventDefault();
        seekStation(station - 1);
        break;
      case "ArrowRight":
      case "ArrowUp":
        e.preventDefault();
        seekStation(station + 1);
        break;
      case "Home":
        e.preventDefault();
        seekStation(0);
        break;
      case "End":
        e.preventDefault();
        seekStation(last);
        break;
      case " ":
      case "Enter":
        e.preventDefault();
        togglePlay();
        break;
    }
  };

  // The towers found in the tiles, each over the station a few back from
  // it, so a press flies to where it rises ahead rather than to its foot.
  // Towers that would print on top of each other (the Torre Mayor group
  // stands within 220 m of the line, Diana and Libertad 80 m apart) share
  // one mark, led by the tallest of them.
  // The monuments get no mark: the page opens on the Ángel. Nor does a tower
  // behind the first station (Punta Reforma), which the flight never passes.
  const marks = useMemo(() => {
    if (!path) return [];
    const stops = landmarks
      .filter((l) => l.kind !== "monument" && alongPath([l.x, l.y], path) >= 0)
      .map((l) => ({
        ...l,
        t:
          Math.max(0, nearestStation(l.x, l.y, path.stations) - LOOK_BACK) /
          last,
      }))
      .sort((a, b) => b.published - a.published);
    const groups: Array<{
      id: string;
      t: number;
      yaw: number;
      names: string[];
    }> = [];
    for (const s of stops) {
      const near = groups.find((g) => Math.abs(g.t - s.t) < MARK_GAP);
      if (near) near.names.push(s.short);
      else
        groups.push({
          id: s.id,
          t: s.t,
          yaw: yawToward(s.t, [s.x, s.y], path),
          names: [s.short],
        });
    }
    return groups.map((g) => ({
      id: g.id,
      t: g.t,
      yaw: g.yaw,
      label: g.names[0],
      more: g.names.length > 1 ? ` +${g.names.length - 1}` : null,
      title: g.names.join(" · "),
    }));
  }, [landmarks, path, last]);

  // The ticks never change for a given line; keep them out of each re-render.
  const ticks = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={cn(
            "absolute top-1/2 w-px -translate-y-1/2",
            i % 10 === 0 ? "h-3 bg-accent/70" : "h-1.5 bg-accent/35",
          )}
          style={{ left: `${(i / last) * 100}%` }}
        />
      )),
    [count, last],
  );

  return (
    <div className={cn("relative", className)}>
      <div className="relative h-5">
        {marks.map((m) => (
          <button
            key={m.id}
            type="button"
            title={m.title}
            onClick={() =>
              ciudadStore.setViewer({
                ...returnTo(m.t),
                yaw: m.yaw,
                zoom: markZoom(),
              })
            }
            className="absolute bottom-0 -translate-x-1/2 whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.12em] text-accent/90 transition hover:text-accent max-[23rem]:tracking-normal focus-visible:outline-2 focus-visible:outline-accent"
            style={{ left: `${(m.t * 100).toFixed(2)}%` }}
          >
            {m.label}
            {/* On a phone the names alone just fit. */}
            <span className="max-sm:hidden">{m.more}</span>
          </button>
        ))}
      </div>
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label="Flight station"
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={station}
        aria-valuetext={`Station ${station} of ${last}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onKeyDown={onKeyDown}
        className="relative h-11 min-w-[12rem] cursor-pointer touch-none select-none focus-visible:outline-2 focus-visible:outline-accent"
      >
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-1/2 h-px bg-accent/30"
        />
        {ticks}
        <div
          aria-hidden="true"
          className="absolute inset-y-2 w-0.5 -translate-x-1/2 bg-accent shadow-[0_0_8px_rgba(102,217,237,0.8)]"
          style={{ left: `${(viewer.t * 100).toFixed(2)}%` }}
        />
      </div>
    </div>
  );
};
