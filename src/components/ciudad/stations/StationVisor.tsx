import { useRef } from "react";
import { Link } from "@tanstack/react-router";
import { cn } from "~/lib/cn";
import { REFORMA, type Station } from "../copy";
import { PAGE_OPENING } from "../opening";
import { StationHeader } from "../StationHeader";
import { revealClass, useStationReveal } from "../useStationReveal";
import { BODY, CONTAINER, PLATE } from "./panel";
import { ReformaFrame } from "./ReformaFrame";
import { enterFullscreen } from "../viewer/fullscreen";

/**
 * Station 05: the city itself, right after the projects.
 *
 * What it is and the way to the full viewer first; under them, spanning the
 * container, the frame (ReformaFrame) through which the same wire the page
 * flies over is seen whole and handled. By this far down the page the scroll has
 * flown most of the line, so the frame goes back to where the page opened.
 */
export const StationVisor = ({
  station,
  total,
  live,
}: {
  station: Station;
  total: number;
  live: boolean;
}) => {
  const ref = useRef<HTMLElement>(null);
  const active = useStationReveal(ref);
  const titleId = `${station.id}-title`;

  return (
    <section
      ref={ref}
      id={station.id}
      aria-labelledby={titleId}
      data-active={active}
      className="legacy-hidden relative -scroll-mt-12 py-24"
    >
      <div className={cn(CONTAINER, revealClass(active))}>
        <StationHeader station={station} total={total} titleId={titleId} />
        <div
          className={cn(
            PLATE,
            "mt-4 flex flex-col items-start gap-6 max-lg:py-5 lg:mt-8 lg:flex-row lg:items-end lg:justify-between lg:gap-12",
          )}
        >
          <p className={cn(BODY, "lg:max-w-(--ciudad-column)")}>
            {REFORMA.description}
          </p>
          <Link
            to="/visor"
            // The press is what a browser lets the page take the screen with;
            // it stays taken while the viewer comes up. One that opens a tab
            // leaves this page as it is, and a still needs no more room.
            onClick={(e) => {
              if (live && !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey))
                void enterFullscreen();
            }}
            className="shrink-0 whitespace-nowrap rounded-lg border border-accent bg-[#05070a]/85 px-8 py-3.5 text-center font-mono text-sm text-accent transition-all duration-300 hover:bg-accent hover:text-bg max-sm:w-full 2xl:text-base"
          >
            {REFORMA.fullViewer}
          </Link>
        </div>
        <ReformaFrame station={station} live={live} opening={PAGE_OPENING} />
      </div>
    </section>
  );
};
