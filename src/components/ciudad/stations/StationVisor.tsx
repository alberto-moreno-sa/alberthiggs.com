import { useEffect, useRef } from "react";
import { Link } from "@tanstack/react-router";
import { cn } from "~/lib/cn";
import { REFORMA, type Station } from "../copy";
import { StationHeader } from "../StationHeader";
import { revealClass, useStationReveal } from "../useStationReveal";
import { BODY, CONTAINER, PLATE } from "./panel";
import { ReformaFrame } from "./ReformaFrame";

/**
 * Where along the line the frame opens, 0–1: between the towers of Reforma.
 * By this far down the page the scroll has already flown past them.
 */
const OPENS_AT = 0.55;

/**
 * Station 05: the city itself, right after the projects.
 *
 * What it is and the way to the full viewer first; under them, spanning the
 * container, the frame (ReformaFrame) through which the same wire the page
 * flies over is seen whole and handled.
 *
 * It is the one station as wide as the page, so from lg up it runs under the
 * HUD: `onUnderHud` says when it does, for the page to clear the HUD away.
 */
export const StationVisor = ({
  station,
  total,
  live,
  onUnderHud,
}: {
  station: Station;
  total: number;
  live: boolean;
  onUnderHud: (under: boolean) => void;
}) => {
  const ref = useRef<HTMLElement>(null);
  const wideRef = useRef<HTMLDivElement>(null);
  const active = useStationReveal(ref);
  const titleId = `${station.id}-title`;

  // The HUD's lines end about 160 px down, inside the top quarter.
  useEffect(() => {
    const el = wideRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => onUnderHud(entry.isIntersecting),
      { rootMargin: "0px 0px -75% 0px" },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      onUnderHud(false);
    };
  }, [onUnderHud]);

  return (
    <section
      ref={ref}
      id={station.id}
      aria-labelledby={titleId}
      data-active={active}
      className="legacy-hidden relative py-24"
    >
      <div className={cn(CONTAINER, revealClass(active))}>
        <StationHeader station={station} total={total} titleId={titleId} />
        <div ref={wideRef}>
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
              className="shrink-0 whitespace-nowrap rounded-lg border border-accent bg-[#05070a]/85 px-8 py-3.5 text-center font-mono text-sm text-accent transition-all duration-300 hover:bg-accent hover:text-bg max-sm:w-full 2xl:text-base"
            >
              {REFORMA.fullViewer}
            </Link>
          </div>
          <ReformaFrame station={station} live={live} opensAt={OPENS_AT} />
        </div>
      </div>
    </section>
  );
};
