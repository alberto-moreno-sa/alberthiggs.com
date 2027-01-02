import { useEffect, useRef } from "react";
import { useScrollProgress } from "~/hooks/useScrollProgress";
import { cn } from "~/lib/cn";
import {
  IngredientText,
  type IngredientClasses,
} from "~/components/taco/IngredientText";
import { TacoVisual } from "~/components/taco/TacoVisual";
import { DRAWING_VIEW } from "~/components/taco/layers";
import {
  ciudadStore,
  formatMetres,
  stationAt,
  useFlightPath,
  useStation,
} from "@alberthiggs/ciudad-viewer";
import type { Station } from "../copy";
import { ScanBed } from "../ScanBed";
import { StationHeader } from "../StationHeader";
import { focusRamp, readout, tintStyle } from "../tacoScan";
import { revealClass, useStationReveal } from "../useStationReveal";
import { CONTAINER, PLATE } from "./panel";

const LABEL =
  "font-mono uppercase tracking-[0.14em] text-[11px] lg:text-[clamp(11px,0.65vw,14px)]";

const TEXT: IngredientClasses = {
  label: `${LABEL} text-accent/90`,
  name: "mt-2 font-mono text-2xl font-bold text-text-primary lg:text-[clamp(22px,1.8vw,36px)] lg:leading-tight",
  description:
    "mt-4 max-w-[42ch] text-base leading-relaxed text-text-secondary lg:text-[clamp(15px,0.95vw,20px)]",
};

const useEasting = (): string | null => {
  const station = useStation();
  const path = useFlightPath();
  if (!path) return null;
  const count = path.stations.length;
  const [x] = stationAt(station / Math.max(1, count - 1), path.stations);
  return formatMetres(x);
};

export const StationTaco = ({
  station,
  total,
  animate,
}: {
  station: Station;
  total: number;
  animate: boolean;
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const active = useStationReveal(sectionRef);
  const { ref: trackRef, progress } = useScrollProgress(animate);
  const easting = useEasting();
  const p = animate ? progress : 1;
  const titleId = `${station.id}-title`;

  useEffect(() => {
    ciudadStore.setFocus(animate ? focusRamp(progress) : 0);
  }, [animate, progress]);
  useEffect(() => () => ciudadStore.setFocus(0), []);

  const content = (
    <div className={cn(CONTAINER, revealClass(active))}>
      <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-x-[clamp(32px,6vw,140px)]">
        <div>
          <StationHeader station={station} total={total} titleId={titleId} />
          <div className={cn(PLATE, "mt-4 max-lg:py-5 lg:mt-8")}>
            <IngredientText progress={p} showAll={!animate} classes={TEXT} />
            {animate ? (
              <p
                aria-hidden="true"
                className={cn(
                  LABEL,
                  "mt-7 text-text-muted lg:mt-[clamp(28px,3vh,48px)]",
                )}
              >
                {readout(p)}
              </p>
            ) : null}
          </div>
        </div>

        <ScanBed
          progress={p}
          stationIndex={station.index}
          easting={easting}
          className="legacy-hidden max-lg:order-first max-lg:w-[min(56vw,34vh)] max-lg:justify-self-center lg:w-[clamp(300px,min(42vw,72vh),780px)] lg:justify-self-end"
        >
          <TacoVisual
            progress={p}
            viewBox={DRAWING_VIEW}
            layerStyle={tintStyle}
            className="h-full w-full max-w-none md:max-w-none"
          />
        </ScanBed>
      </div>
    </div>
  );

  return (
    <section
      ref={sectionRef}
      id={station.id}
      aria-labelledby={titleId}
      data-active={active}
      // Not only when `animate`: a deep link lands before that is known.
      className="relative -scroll-mt-20"
    >
      {animate ? (
        <div ref={trackRef} className="relative h-[250vh]">
          <div className="sticky top-0 flex h-screen overflow-hidden pt-[calc(var(--ciudad-bar)+2.5rem)] max-lg:items-start max-lg:pb-6 lg:items-center lg:pb-10">
            {content}
          </div>
        </div>
      ) : (
        <div className="flex min-h-screen items-center py-24">{content}</div>
      )}
    </section>
  );
};
