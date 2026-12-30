import { useRef } from "react";
import { useVeilHole } from "@alberthiggs/ciudad-viewer";
import { cn } from "~/lib/cn";
import { CORNERS } from "./panel";

/**
 * The Castillo from corner to corner: the view is drawn for the whole screen,
 * so here it is set smaller, and on a phone as small as its width takes.
 */
const VIEW = { x: 0.5, y: 0.48, zoom: 0.7, span: 0.86 };

/**
 * Below lg, a clear window onto the end of the flight, under the contact
 * card: the Castillo de Chapultepec from the corner of its terrace. The city runs
 * behind the copy there, so without the window the card covers the very
 * building the flight has come to. It opens the stage veil like the viewer's
 * frame does (useVeilHole), and the view follows it down the screen, but the
 * scroll keeps the camera. From lg up the city has its own side of the screen and this is
 * not displayed, which leaves the veil whole.
 */
export const CastleWindow = () => {
  const ref = useRef<HTMLDivElement>(null);
  useVeilHole(ref, true, VIEW);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="relative h-[52svh] min-h-64 max-w-(--ciudad-column) border border-accent/35 lg:hidden"
    >
      {CORNERS.map((corner) => (
        <span
          key={corner}
          className={cn("absolute h-3.5 w-3.5 border-accent", corner)}
        />
      ))}
      <p className="absolute left-2 top-2 bg-[#05070a]/85 px-1.5 py-1 font-mono text-[11px] uppercase leading-none tracking-[0.1em] text-accent">
        Castillo de Chapultepec
      </p>
    </div>
  );
};
