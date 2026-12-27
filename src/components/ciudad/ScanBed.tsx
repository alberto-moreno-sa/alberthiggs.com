import { useId, type ReactNode } from "react";
import { cn } from "~/lib/cn";
import { ringRotation, scanFrontier, scanX, tickPath } from "./tacoScan";

const C = 200;
const ACCENT = "#66d9ed";
const BRIGHT = "#cfeff5";
const STAGE = "#05070a";
const TICKS = tickPath();

/*
 * The corner labels are HTML rather than SVG text so they can have a size of
 * their own. From lg they scale with the bed — 2.25 % of its width, the 9 of
 * 400 the drawing used — so nothing changes there. Below lg they hold at
 * 10–12 px: a ring a third the size would have shrunk them to 6. There they
 * also hang 8 px past the square on each side, out of the ring's way; the
 * square itself is never seen, only the ring and the bed inside it.
 */
const LABELS =
  "pointer-events-none absolute inset-y-0 -inset-x-2 font-mono text-[clamp(10px,2.8vw,12px)] uppercase leading-none tracking-[0.1em] text-accent/80 lg:inset-[1.5%] lg:text-[2.25cqw] lg:tracking-[0.133em]";

/**
 * The bed and the ring station 05's taco sits in: a square, viewBox 400.
 *
 * The bed is a radial of the stage colour, near-opaque at the centre and
 * gone at the rim, so the city's wire stays out of the drawing without a
 * panel. The ring is the instrument around it — a dashed outer circle, an
 * inner one, a tick every 5°, a gapped crosshair — and turns 60° over the
 * track. Four corner labels speak in the HUD's voice; the scan line sweeps
 * the layer mid-reveal. `children` is the taco, inset 16 % of the square.
 *
 * Renders on the server too: at progress 1 the ring has turned, the scan
 * line is gone and the corner reads "SCAN 100 %".
 */
export const ScanBed = ({
  progress,
  stationIndex,
  easting,
  className,
  children,
}: {
  progress: number;
  /** "04": the station's index as the header prints it */
  stationIndex: string;
  /** "482 931": the HUD's easting for the current station, once it has one */
  easting: string | null;
  className?: string;
  children: ReactNode;
}) => {
  const gradient = useId();
  const frontier = scanFrontier(progress);

  return (
    <div className={cn("relative aspect-square @container", className)}>
      <svg
        viewBox="0 0 400 400"
        aria-hidden="true"
        className="absolute inset-0 block h-full w-full"
      >
        <defs>
          <radialGradient id={gradient}>
            <stop offset="0" stopColor={STAGE} stopOpacity="0.97" />
            <stop offset="0.62" stopColor={STAGE} stopOpacity="0.9" />
            <stop offset="1" stopColor={STAGE} stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx={C} cy={C} r="196" fill={`url(#${gradient})`} />

        <g
          fill="none"
          stroke={ACCENT}
          strokeWidth="1"
          transform={`rotate(${ringRotation(progress)} ${C} ${C})`}
        >
          <circle cx={C} cy={C} r="184" opacity="0.32" strokeDasharray="2 5" />
          <circle cx={C} cy={C} r="150" opacity="0.14" />
          <path d={TICKS} opacity="0.55" />
        </g>

        <path
          d="M200 8 V54 M200 346 V392 M8 200 H54 M346 200 H392"
          fill="none"
          stroke={ACCENT}
          strokeWidth="1"
          opacity="0.45"
        />

        {frontier !== null ? (
          <g transform={`translate(${scanX(frontier)} 0)`}>
            <rect
              x="-8"
              y="52"
              width="16"
              height="296"
              fill={ACCENT}
              opacity="0.09"
            />
            <line
              x1="0"
              y1="52"
              x2="0"
              y2="348"
              stroke={BRIGHT}
              strokeWidth="1"
              opacity="0.75"
            />
          </g>
        ) : null}
      </svg>

      <div aria-hidden="true" className={LABELS}>
        <span className="absolute left-0 top-0">{`ESTACIÓN ${stationIndex}`}</span>
        <span className="absolute right-0 top-0">Ø 140 MM</span>
        {easting ? (
          <span className="absolute bottom-0 left-0">{`E ${easting}`}</span>
        ) : null}
        <span className="absolute bottom-0 right-0">
          {`SCAN ${Math.round(progress * 100)} %`}
        </span>
      </div>

      <div className="absolute inset-[16%]">{children}</div>
    </div>
  );
};
