import { useId, type ReactNode } from "react";
import { cn } from "~/lib/cn";
import { ringRotation, scanFrontier, scanX, tickPath } from "./tacoScan";

const C = 200;
const ACCENT = "#66d9ed";
const BRIGHT = "#cfeff5";
const STAGE = "#05070a";
const TICKS = tickPath();

/**
 * The bed and the ring station 04's taco sits in: a square, viewBox 400.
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
    <div className={cn("relative aspect-square", className)}>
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

        <g
          className="font-mono uppercase"
          fontSize="9"
          letterSpacing="1.2"
          fill={ACCENT}
          opacity="0.8"
        >
          <text x="6" y="14">{`ESTACIÓN ${stationIndex}`}</text>
          <text x="394" y="14" textAnchor="end">
            Ø 140 MM
          </text>
          {easting ? <text x="6" y="394">{`E ${easting}`}</text> : null}
          <text x="394" y="394" textAnchor="end">
            {`SCAN ${Math.round(progress * 100)} %`}
          </text>
        </g>
      </svg>

      <div className="absolute inset-[16%]">{children}</div>
    </div>
  );
};
