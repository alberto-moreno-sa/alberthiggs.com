import {
  useCallback,
  useMemo,
  useRef,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { cn } from "~/lib/cn";
import {
  INITIAL_VIEWER,
  type Nudge,
  alongPath,
  ciudadStore,
  clamp01,
  nearestStation,
  nudge,
  playheadLabel,
  stationIndex,
  useFlightPath,
  useLandmarks,
  useViewer,
  yawToward,
  zoomLabel,
} from "@alberthiggs/ciudad-viewer";
import type { Opening } from "../opening";

const BUTTON =
  "flex h-11 w-11 shrink-0 items-center justify-center rounded border border-white/15 bg-[#05070a]/80 font-mono text-sm text-text-primary transition hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-accent";

const LABEL =
  "font-mono text-[11px] uppercase tracking-[0.14em] lg:text-[clamp(11px,0.65vw,14px)]";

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

/** The movement keys, as buttons: a station back or on, a turn, a tilt. */
const MOVES: ReadonlyArray<{ what: Nudge; glyph: string; label: string }> = [
  { what: "back", glyph: "◁", label: "A station back" },
  { what: "forward", glyph: "▷", label: "A station on" },
  { what: "left", glyph: "↶", label: "Turn left" },
  { what: "right", glyph: "↷", label: "Turn right" },
  { what: "up", glyph: "△", label: "Tilt up" },
  { what: "down", glyph: "▽", label: "Tilt down" },
];

/**
 * The viewer frame's instruments, under it: play, the scrubber over the
 * flight stations, the movement keys (a station at a time, turn, tilt: the
 * same nudges the arrow keys on the frame make), the zoom. Everything
 * writes to the store; the canvas reads it in its own loop and the frame's
 * labels follow.
 *
 * The scrubber is a div, not an <input type=range>, so the ticks can show
 * where the fifty stations are; it still answers the keyboard as a slider
 * and Space or Enter on it plays. Nothing here listens at window level, so
 * the page's own keys keep working below the frame.
 */
export const ReformaControls = ({
  count,
  opening,
}: {
  count: number;
  opening?: Opening;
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
    ciudadStore.setViewer({
      t: clamp01((clientX - r.left) / r.width),
      playing: false,
      touched: true,
    });
  }, []);

  const seekStation = (i: number) =>
    ciudadStore.setViewer({
      t: Math.min(last, Math.max(0, i)) / last,
      playing: false,
      touched: true,
    });

  const togglePlay = () => {
    // Playing from the end starts the line over.
    const t = viewer.t >= 1 ? 0 : viewer.t;
    ciudadStore.setViewer({ playing: !viewer.playing, t, touched: true });
  };

  const move = (what: Nudge) =>
    ciudadStore.setViewer(nudge(ciudadStore.getViewer(), what, count));

  // Back to the opening view: where the frame opens, or else the flight — the
  // scroll's own pose, which drives the playhead again until the visitor
  // takes it.
  const reset = () =>
    ciudadStore.setViewer({
      ...INITIAL_VIEWER,
      active: true,
      t: ciudadStore.getProgress(),
      ...opening,
      touched: opening !== undefined,
    });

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
      label:
        g.names.length > 1
          ? `${g.names[0]} +${g.names.length - 1}`
          : g.names[0],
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
    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3 lg:flex-nowrap">
      <button
        type="button"
        onClick={togglePlay}
        aria-label={viewer.playing ? "Pause the flight" : "Fly the corridor"}
        aria-pressed={viewer.playing}
        className={BUTTON}
      >
        {viewer.playing ? "❚❚" : "▶"}
      </button>
      <span className={cn(LABEL, "min-w-[7ch] text-accent/80")}>
        {playheadLabel(viewer.t, count)}
      </span>
      <div className="relative flex-1 max-lg:order-last max-lg:basis-full">
        <div className="relative h-5">
          {marks.map((m) => (
            <button
              key={m.id}
              type="button"
              title={m.title}
              onClick={() =>
                ciudadStore.setViewer({
                  t: m.t,
                  yaw: m.yaw,
                  zoom: markZoom(),
                  playing: false,
                  touched: true,
                })
              }
              className="absolute bottom-0 -translate-x-1/2 whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.12em] text-accent/90 transition hover:text-accent focus-visible:outline-2 focus-visible:outline-accent"
              style={{ left: `${(m.t * 100).toFixed(2)}%` }}
            >
              {m.label}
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
      {/* Six buttons in a row: on the narrowest phones they close up and give
          a little, or the row would make the whole page wider than the screen. */}
      <div
        role="group"
        aria-label="Move the camera"
        className="flex min-w-0 items-center gap-2 max-lg:order-1 max-lg:basis-full max-[23rem]:gap-1 max-[23rem]:*:shrink"
      >
        {MOVES.map((m, i) => (
          <button
            key={m.what}
            type="button"
            onClick={() => move(m.what)}
            aria-label={m.label}
            title={m.label}
            className={cn(BUTTON, i % 2 === 0 && i > 0 && "ml-2")}
          >
            {m.glyph}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => move("out")}
          aria-label="Zoom out"
          className={BUTTON}
        >
          −
        </button>
        <span
          aria-hidden="true"
          className={cn(LABEL, "min-w-[5ch] text-center text-text-muted")}
        >
          {zoomLabel(viewer.zoom)}
        </span>
        <button
          type="button"
          onClick={() => move("in")}
          aria-label="Zoom in"
          className={BUTTON}
        >
          +
        </button>
        <button
          type="button"
          onClick={reset}
          aria-label="Back to the opening view"
          className={BUTTON}
        >
          ⟲
        </button>
      </div>
    </div>
  );
};
