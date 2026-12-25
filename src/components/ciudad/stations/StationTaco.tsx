import { useRef } from "react";
import { useScrollProgress } from "~/hooks/useScrollProgress";
import { cn } from "~/lib/cn";
import {
  IngredientText,
  type IngredientClasses,
} from "~/components/taco/IngredientText";
import { ProgressDots } from "~/components/taco/ProgressDots";
import { TacoVisual } from "~/components/taco/TacoVisual";
import { layerOpacity } from "~/components/taco/layers";
import type { Station } from "../copy";
import { StationHeader } from "../StationHeader";
import { revealClass, useStationReveal } from "../useStationReveal";
import { BAND, BODY, CONTAINER, META } from "./panel";

/** The home's ingredient copy on this page's type scale. */
const TEXT: IngredientClasses = {
  label: `font-mono uppercase tracking-wider text-accent/70 ${META}`,
  name: "mt-2 font-mono text-2xl font-bold text-text-primary lg:text-3xl 2xl:text-4xl",
  description: `mt-4 ${BODY}`,
};

/**
 * Station 04: the home's taco, built layer by layer over the city.
 *
 * Live (JavaScript, motion allowed): the home's mechanics as they are — a
 * 400vh track with a pinned viewport, `useScrollProgress` turning the scroll
 * into the layers' arrival. The copy sits in the text column, on the veil; the
 * taco on the right, over the city, on a dark halo so the wireframe does not
 * run through the salsa. Meanwhile the camera all but holds (`flightProgress`
 * in corridor.ts), so the taco is the protagonist.
 *
 * Static (server render, no JavaScript, reduced motion): no track and no
 * pin — a section like the others, every layer drawn, every ingredient listed,
 * so the metaphor is never cut to its last line.
 */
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
  const p = animate ? progress : 1;
  const titleId = `${station.id}-title`;

  const content = (
    <div className={cn(CONTAINER, revealClass(active))}>
      <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,var(--ciudad-column))_minmax(0,1fr)] lg:gap-16">
        <div>
          <StationHeader station={station} total={total} titleId={titleId} />
          <div className={cn(BAND, "mt-6 max-lg:py-5 lg:mt-8")}>
            <IngredientText progress={p} showAll={!animate} classes={TEXT} />
            {animate ? (
              <div className="mt-6">
                <ProgressDots progress={p} />
              </div>
            ) : null}
          </div>
        </div>

        <div className="flex justify-center lg:justify-end">
          {/* The wrapper carries the width: the SVG is `w-full`, and a
              shrink-to-fit wrapper would hand it only its 300 px default. On
              phones the height is capped so the whole pinned frame fits. */}
          <div className="relative w-full max-w-[280px] md:max-w-[320px] lg:max-w-[340px] xl:max-w-[400px] 2xl:max-w-[460px]">
            {/* A halo, not a panel: the taco keeps floating over the city,
                but the 1 px edges behind it fade out before they reach it.
                It arrives with the tortilla, so there is no dark hole while
                the taco has not started. */}
            <div
              aria-hidden="true"
              className="absolute -inset-[24%] rounded-full bg-[radial-gradient(closest-side,#05070a_40%,rgba(5,7,10,0.85)_65%,rgba(5,7,10,0)_100%)]"
              style={{ opacity: layerOpacity(p, 0) }}
            />
            <TacoVisual
              progress={p}
              className="relative max-h-[28vh] lg:max-h-none lg:max-w-none"
            />
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <section
      ref={sectionRef}
      id={station.id}
      aria-labelledby={titleId}
      data-active={active}
      className="relative"
    >
      {animate ? (
        <div ref={trackRef} className="relative h-[400vh]">
          {/* Below lg the frame starts under the HUD instead of centring:
              centred, a frame taller than the screen would climb into it. */}
          <div className="sticky top-0 flex h-screen overflow-hidden max-lg:items-start max-lg:pb-6 max-lg:pt-32 lg:items-center lg:py-16">
            {content}
          </div>
        </div>
      ) : (
        <div className="flex min-h-screen items-center py-24">{content}</div>
      )}
    </section>
  );
};
