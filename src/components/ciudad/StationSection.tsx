import { useRef, type ReactNode } from "react";
import { cn } from "~/lib/cn";
import type { Station } from "./copy";
import { StationHeader } from "./StationHeader";
import { CONTAINER } from "./stations/panel";
import { revealClass, useStationReveal } from "./useStationReveal";

/**
 * One stop along the corridor: a section at least a viewport tall, whose
 * content slides in when it reaches the middle band of the screen. The content
 * is capped at `--ciudad-column` (40rem, 44rem from xl, 50rem from 2xl) so the
 * city stays in view beside it; the stage veil ends where the column does.
 *
 * Reached from the menu, it stops half its top padding under the bar (the
 * negative scroll margin, against the scroll-padding on <html>): the rest of
 * that padding would only push the content down the screen.
 */
export const StationSection = ({
  station,
  total,
  wide = false,
  children,
}: {
  station: Station;
  total: number;
  /** The content sets its own columns instead of taking the text column. */
  wide?: boolean;
  children: ReactNode;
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
      className="relative flex min-h-screen -scroll-mt-12 items-center py-24"
    >
      <div className={cn(CONTAINER, revealClass(active))}>
        <StationHeader station={station} total={total} titleId={titleId} />
        <div
          className={cn(
            "mt-4 space-y-6 lg:mt-8",
            !wide && "max-w-(--ciudad-column)",
          )}
        >
          {children}
        </div>
      </div>
    </section>
  );
};
