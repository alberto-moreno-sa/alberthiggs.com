import { cn } from "~/lib/cn";
import type { Station } from "./copy";
import { PLATE } from "./stations/panel";

export const StationHeader = ({
  station,
  total,
  titleId,
}: {
  station: Station;
  total: number;
  titleId: string;
}) => (
  <header className={cn(PLATE, "max-lg:py-4")}>
    <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent/90 lg:text-[clamp(11px,0.65vw,14px)]">
      Station {station.index} / {String(total).padStart(2, "0")} ·{" "}
      {station.label}
    </p>
    <h2
      id={titleId}
      className="mt-3 font-mono text-3xl font-bold tracking-tight sm:text-4xl lg:text-[clamp(40px,3.6vw,78px)] lg:leading-[1.05]"
    >
      {station.title}
    </h2>
  </header>
);
