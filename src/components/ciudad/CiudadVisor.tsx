import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Hud,
  KEEP_CLEAR_ATTR,
  ciudadStore,
  useVeilHole,
  useViewerGestures,
} from "@alberthiggs/ciudad-viewer";
import { cn } from "~/lib/cn";
import { HUD_LINES, VIEWER_STATION_ID } from "./copy";
import { PAGE_OPENING } from "./opening";
import { Stage } from "./Stage";
import { HUD_PLATE } from "./stations/panel";
import { useStageMode } from "./useStageMode";
import { Instruments } from "./viewer/Instruments";
import { ViewerNote } from "./viewer/ViewerNote";
import { takeView } from "./viewer/carry";
import { VIEWER_KEYS, openView } from "./viewer/controls";
import { usePlayKey } from "./viewer/usePlayKey";
import { useViewerNote } from "./viewer/useViewerNote";

const keepClear = { [KEEP_CLEAR_ATTR]: "" };

export const CiudadVisor = () => {
  const { live, still } = useStageMode();
  const frameRef = useRef<HTMLDivElement>(null);
  const [handed] = useState(takeView);

  useVeilHole(frameRef, live);
  useViewerGestures(frameRef, { enabled: live, roam: true });
  usePlayKey(live);

  useEffect(() => {
    if (!live) return;
    ciudadStore.activateViewer();
    openView(PAGE_OPENING);
    if (handed) ciudadStore.setViewer(handed);
    return () => ciudadStore.deactivateViewer();
  }, [live, handed]);

  useEffect(() => () => ciudadStore.resetAll(), []);

  const note = useViewerNote(live);

  return (
    <div className="ciudad fixed inset-0 touch-none overflow-hidden overscroll-none bg-[#05070a] text-text-primary">
      <Stage live={live} still={still} />

      <main id="main-content" className="absolute inset-0 z-10">
        <h1 className="sr-only">Reforma, live viewer</h1>
        <div
          ref={frameRef}
          role={live ? "application" : undefined}
          aria-label={live ? VIEWER_KEYS : undefined}
          tabIndex={live ? 0 : undefined}
          className={cn(
            "legacy-hidden absolute inset-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent/60",
            live && "cursor-grab touch-none select-none active:cursor-grabbing",
          )}
        >
          {note ? <ViewerNote>{note}</ViewerNote> : null}
        </div>
        {live ? <Instruments opening={PAGE_OPENING} full /> : null}
      </main>

      <Hud
        lines={HUD_LINES}
        still={still}
        className={cn(
          "legacy-hidden",
          HUD_PLATE,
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
