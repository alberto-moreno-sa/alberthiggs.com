import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Hud,
  KEEP_CLEAR_ATTR,
  ciudadStore,
  playheadLabel,
  useFlightPath,
  useVeilHole,
  useViewer,
  useViewerGestures,
} from "@alberthiggs/ciudad-viewer";
import { cn } from "~/lib/cn";
import { HUD_LINES, VIEWER_STATION_ID } from "./copy";
import { PAGE_OPENING } from "./opening";
import { Stage } from "./Stage";
import { HUD_PLATE } from "./stations/panel";
import { useStageMode } from "./useStageMode";
import { FlightBar } from "./viewer/FlightBar";
import { Glyph } from "./viewer/Glyph";
import { FullscreenButton, NavPad } from "./viewer/NavPad";
import { ViewerNote } from "./viewer/ViewerNote";
import {
  BUTTON,
  DEFAULT_STATION_COUNT,
  LABEL,
  VIEWER_KEYS,
  openView,
  togglePlay,
} from "./viewer/controls";
import { exitFullscreen, toggleFullscreen } from "./viewer/fullscreen";
import { useViewerNote } from "./viewer/useViewerNote";

const keepClear = { [KEEP_CLEAR_ATTR]: "" };

/**
 * /visor — the city, edge to edge.
 *
 * The same stage as the page behind it, with nothing over it but the readout
 * and the controls, and nothing to scroll: the wheel, the trackpad, the
 * fingers and the keys are all the camera's (`roam` in useViewerGestures).
 * It opens on the view the page opens with, which is the one its frame shows,
 * so "Open full screen" there is the same picture getting larger. "← back"
 * returns to that station. Where the stage cannot be live the still stands
 * in, and a note says so.
 */
export const CiudadVisor = () => {
  const { live, still } = useStageMode();
  const frameRef = useRef<HTMLDivElement>(null);

  useVeilHole(frameRef, live);
  useViewerGestures(frameRef, { enabled: live, roam: true });

  useEffect(() => {
    if (!live) return;
    ciudadStore.activateViewer();
    openView(PAGE_OPENING);
    return () => ciudadStore.deactivateViewer();
  }, [live]);

  // The two keys that are not the camera's.
  useEffect(() => {
    if (!live) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat || e.metaKey || e.ctrlKey || e.altKey)
        return;
      if (e.key.toLowerCase() === "f") void toggleFullscreen();
      // On a button or a link Space is that button's.
      else if (
        e.key === " " &&
        !(e.target instanceof Element && e.target.closest("button, a"))
      ) {
        e.preventDefault();
        togglePlay();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [live]);

  // Nothing here leaves full screen without the controls, which a still has not.
  useEffect(() => {
    if (still) void exitFullscreen();
  }, [still]);

  // Leaving forgets everything, so the page starts clean, like CiudadHero,
  // and gives the screen back: the rest of the site is not made to fill it.
  // (In development React unmounts once for show, still on this address.)
  useEffect(
    () => () => {
      ciudadStore.resetAll();
      if (window.location.pathname !== "/visor") void exitFullscreen();
    },
    [],
  );

  const note = useViewerNote(live);

  return (
    <div className="ciudad fixed inset-0 touch-none overflow-hidden overscroll-none bg-[#05070a] text-text-primary">
      <Stage live={live} still={still} />

      <main id="main-content" className="absolute inset-0 z-10">
        <h1 className="sr-only">Reforma, live viewer</h1>
        <div
          ref={frameRef}
          role={live ? "application" : undefined}
          aria-label={
            live ? `${VIEWER_KEYS} Space flies, F is full screen.` : undefined
          }
          tabIndex={live ? 0 : undefined}
          className={cn(
            "legacy-hidden absolute inset-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent/60",
            live && "cursor-grab touch-none select-none active:cursor-grabbing",
          )}
        >
          {note ? <ViewerNote>{note}</ViewerNote> : null}
        </div>
        {live ? <Instruments /> : null}
      </main>

      <Hud
        lines={HUD_LINES}
        still={still}
        className={cn(
          "legacy-hidden",
          HUD_PLATE,
          // A phone on its side has no height for more than the facts.
          "[@media(max-height:30rem)]:[&>[aria-hidden]]:hidden",
        )}
      />
      <Link
        to="/"
        hash={VIEWER_STATION_ID}
        {...keepClear}
        className="fixed left-4 top-4 z-20 rounded border border-white/10 bg-[#05070a]/85 px-3 py-1.5 font-mono text-xs text-white/70 transition hover:text-white sm:left-6 sm:top-6"
      >
        ← back
      </Link>
    </div>
  );
};

/** The controls, along the bottom of the city: the flight on the left, the camera on the right. */
const Instruments = () => {
  const viewer = useViewer();
  const path = useFlightPath();
  const count = path?.stations.length ?? DEFAULT_STATION_COUNT;
  /** On a small screen the hands do it all, and the pad waits behind its button. */
  const [pad, setPad] = useState(false);

  return (
    <div
      {...keepClear}
      className="legacy-hidden pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-[#05070a] from-15% via-[#05070a]/75 via-60% to-transparent px-4 pb-4 pt-16 [&_[role=slider]]:pointer-events-auto [&_button]:pointer-events-auto sm:px-6 sm:pb-6 lg:flex lg:items-end lg:gap-10"
    >
      <div className="lg:min-w-0 lg:flex-1">
        <p
          aria-hidden="true"
          className={cn(
            LABEL,
            "mb-2 w-fit rounded-sm bg-[#05070a]/80 px-1.5 py-0.5 text-text-muted",
          )}
        >
          <span className="pointer-coarse:hidden">
            Drag to turn · two fingers or W A S D to move · pinch or wheel to
            zoom
          </span>
          <span className="pointer-fine:hidden">
            One finger turns · two move and zoom
          </span>
        </p>
        <div className="flex flex-wrap items-center gap-x-4 lg:flex-nowrap">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={
              viewer.playing ? "Pause the flight" : "Fly the corridor"
            }
            aria-pressed={viewer.playing}
            className={BUTTON}
          >
            <Glyph name={viewer.playing ? "pause" : "play"} />
          </button>
          <span className={cn(LABEL, "min-w-[7ch] text-accent/80")}>
            {playheadLabel(viewer.t, count)}
          </span>
          <div className="ml-auto flex gap-2 lg:hidden">
            <FullscreenButton />
            <button
              type="button"
              onClick={() => setPad(!pad)}
              aria-expanded={pad}
              aria-label="Camera controls"
              title="Camera controls"
              className={cn(BUTTON, pad && "border-accent text-accent")}
            >
              <Glyph name="pad" />
            </button>
          </div>
          <FlightBar
            count={count}
            className="basis-full lg:flex-1 lg:basis-auto"
          />
        </div>
      </div>
      <NavPad
        opening={PAGE_OPENING}
        className={cn(
          pad ? "grid" : "hidden",
          "max-lg:absolute max-lg:bottom-full max-lg:right-4 max-lg:-mb-12 sm:max-lg:right-6 lg:grid",
        )}
      />
    </div>
  );
};
