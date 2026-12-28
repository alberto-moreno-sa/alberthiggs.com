import { useEffect } from "react";
import { Link } from "@tanstack/react-router";
import { cn } from "~/lib/cn";
import { Hud, ciudadStore } from "@alberthiggs/ciudad-viewer";
import { HUD_LINES, STATIONS, VIEWER_STATION_ID } from "./copy";
import { Stage } from "./Stage";
import { useStageMode } from "./useStageMode";
import { CONTAINER } from "./stations/panel";
import { ReformaFrame } from "./stations/ReformaFrame";

/** The station whose frame this page is, where "Open full screen" leads from. */
const STATION = STATIONS.find((s) => s.id === VIEWER_STATION_ID) ?? STATIONS[0];

/**
 * /visor — the viewer frame on its own, as big as the screen.
 *
 * The same stage, HUD and frame as the home's station 05 (ReformaFrame
 * with `full`), and nothing to scroll: the frame fills what the HUD leaves
 * above it and the controls under it, takes the camera as soon as it mounts
 * and opens on the avenue (avenue.ts). "← back" returns to the station it
 * came from. Where the stage cannot be live the still stands in and the
 * frame says so, as on the page.
 */
export const CiudadVisor = () => {
  const { live, still } = useStageMode();

  // Leaving forgets everything, so the page starts clean, like CiudadHero.
  useEffect(() => () => ciudadStore.resetAll(), []);

  return (
    <div className="ciudad relative h-dvh overflow-hidden bg-[#05070a] text-text-primary">
      <Stage live={live} still={still} />
      <Hud lines={HUD_LINES} still={still} className="legacy-hidden" />

      <Link
        to="/"
        hash={VIEWER_STATION_ID}
        className="fixed left-4 top-4 z-20 rounded border border-white/10 bg-[#05070a]/85 px-3 py-1.5 font-mono text-xs text-white/70 transition hover:text-white sm:left-6 sm:top-6"
      >
        ← back
      </Link>

      <main
        id="main-content"
        className="relative z-10 flex h-full flex-col pb-4 pt-36 sm:pb-6 sm:pt-40"
      >
        <h1 className="sr-only">Reforma, live viewer</h1>
        <div className={cn(CONTAINER, "flex min-h-0 flex-1 flex-col")}>
          <ReformaFrame station={STATION} live={live} full />
        </div>
      </main>
    </div>
  );
};
