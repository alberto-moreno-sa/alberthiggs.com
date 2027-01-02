import { useRef, type ReactNode } from "react";
import { cn } from "~/lib/cn";
import type { Station } from "./copy";
import { StationHeader } from "./StationHeader";
import { CONTAINER } from "./stations/panel";
import { revealClass, useStationReveal } from "./useStationReveal";

export const StationSection = ({
  station,
  total,
  wide = false,
  children,
}: {
  station: Station;
  total: number;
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
