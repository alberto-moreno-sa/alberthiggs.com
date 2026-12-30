import {
  playheadLabel,
  useViewer,
  zoomLabel,
  type Nudge,
} from "@alberthiggs/ciudad-viewer";
import { cn } from "~/lib/cn";
import type { Opening } from "../opening";
import { Compass } from "../viewer/Compass";
import { FlightBar } from "../viewer/FlightBar";
import { Glyph } from "../viewer/Glyph";
import { MoveButton } from "../viewer/MoveButton";
import { BUTTON, LABEL, togglePlay } from "../viewer/controls";

const MOVES: readonly Nudge[] = [
  "forward",
  "back",
  "left",
  "right",
  "up",
  "down",
];

/**
 * The viewer frame's instruments, under it: play, the scrubber over the
 * flight stations (FlightBar), the movement controls (a tap is a step, held
 * they keep going), the zoom, and the compass that leads back to where the
 * frame opened. Everything writes to the store; the canvas reads it in its
 * own loop. Nothing here listens at window level, so the page's own keys keep
 * working below the frame.
 */
export const ReformaControls = ({
  count,
  opening,
}: {
  count: number;
  opening?: Opening;
}) => {
  const viewer = useViewer();
  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3 lg:flex-nowrap">
      <button
        type="button"
        onClick={togglePlay}
        aria-label={viewer.playing ? "Pause the flight" : "Fly the corridor"}
        aria-pressed={viewer.playing}
        className={BUTTON}
      >
        <Glyph name={viewer.playing ? "pause" : "play"} />
      </button>
      <span className={cn(LABEL, "min-w-[7ch] text-accent/80")}>
        {playheadLabel(viewer.t, count)}
      </span>
      <FlightBar
        count={count}
        className="flex-1 max-lg:order-last max-lg:basis-full"
      />
      {/* Six buttons in a row: on the narrowest phones they close up and give
          a little, or the row would make the whole page wider than the screen. */}
      <div
        role="group"
        aria-label="Move the camera"
        className="flex min-w-0 items-center gap-2 max-lg:order-1 max-lg:basis-full max-[23rem]:gap-1 max-[23rem]:*:shrink"
      >
        {MOVES.map((what, i) => (
          <MoveButton
            key={what}
            what={what}
            className={i % 2 === 0 && i > 0 ? "ml-2" : undefined}
          />
        ))}
      </div>
      <div className="flex items-center gap-2">
        <MoveButton what="out" />
        <span
          aria-hidden="true"
          className={cn(LABEL, "min-w-[5ch] text-center text-text-muted")}
        >
          {zoomLabel(viewer.zoom)}
        </span>
        <MoveButton what="in" />
        <Compass opening={opening} />
      </div>
    </div>
  );
};
