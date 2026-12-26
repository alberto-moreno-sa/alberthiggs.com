import { cn } from "~/lib/cn";
import type { Station } from "./copy";
import { BAND } from "./stations/panel";

/**
 * "Estación 0n / 0N · Label" and the title. Outside the text column on
 * purpose: below lg its band then spans the whole viewport, not just the
 * column. From lg the title scales with the viewport (46 px at 1280, 52 at
 * 1440, 72 at 2000) so a wide screen does not read as small print.
 */
export const StationHeader = ({
  station,
  total,
  titleId,
}: {
  station: Station;
  total: number;
  titleId: string;
}) => (
  <header className={cn(BAND, "max-lg:py-5")}>
    <p
      lang="es"
      className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent/70 lg:text-[clamp(11px,0.65vw,14px)]"
    >
      Estación {station.index} / {String(total).padStart(2, "0")} ·{" "}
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
