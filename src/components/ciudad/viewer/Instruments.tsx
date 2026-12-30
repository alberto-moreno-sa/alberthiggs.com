import { useState } from "react";
import {
  KEEP_CLEAR_ATTR,
  playheadLabel,
  useFlightPath,
  useViewer,
} from "@alberthiggs/ciudad-viewer";
import { cn } from "~/lib/cn";
import type { Opening } from "../opening";
import { FlightBar } from "./FlightBar";
import { Glyph } from "./Glyph";
import { NavPad } from "./NavPad";
import { ScreenLink } from "./ScreenLink";
import { BUTTON, DEFAULT_STATION_COUNT, LABEL, togglePlay } from "./controls";

const keepClear = { [KEEP_CLEAR_ATTR]: "" };

/**
 * The viewer's controls, along the bottom of the city: the flight on the left,
 * the camera on the right. The same in the page's frame and on /visor, laid
 * over whatever holds them; between the controls the city can still be
 * handled.
 */
export const Instruments = ({
  opening,
  full = false,
}: {
  opening?: Opening;
  /** On /visor: the city has the whole window. */
  full?: boolean;
}) => {
  const viewer = useViewer();
  const path = useFlightPath();
  const count = path?.stations.length ?? DEFAULT_STATION_COUNT;
  /** On a small screen the hands do it all, and the pad waits behind its button. */
  const [pad, setPad] = useState(false);

  return (
    <div
      {...keepClear}
      className={cn(
        "legacy-hidden pointer-events-none absolute inset-x-0 bottom-0 cursor-default bg-linear-to-t from-[#05070a] from-15% via-[#05070a]/75 via-60% to-transparent px-4 pb-4 pt-16 lg:flex lg:items-end lg:gap-10",
        "[&_[role=slider]]:pointer-events-auto [&_a]:pointer-events-auto [&_button]:pointer-events-auto",
        full && "sm:px-6 sm:pb-6",
      )}
    >
      <div className="lg:min-w-0 lg:flex-1">
        <p
          aria-hidden="true"
          className={cn(
            LABEL,
            "mb-2 w-fit rounded-sm bg-[#05070a]/80 px-1.5 py-0.5 text-text-muted max-[23rem]:text-[10px] max-[23rem]:tracking-normal",
          )}
        >
          <span className="pointer-coarse:hidden">
            {full
              ? "Drag to turn · two fingers or W A S D to move · pinch or wheel to zoom"
              : "Drag to turn · two fingers to move · pinch to zoom"}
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
            <ScreenLink full={full} className={BUTTON} />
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
        opening={opening}
        full={full}
        className={cn(
          pad ? "grid" : "hidden",
          "max-lg:absolute max-lg:bottom-full max-lg:right-4 max-lg:-mb-12 lg:grid",
          full && "sm:max-lg:right-6",
        )}
      />
    </div>
  );
};
