import { useScrollProgress } from "~/hooks/useScrollProgress";
import { IngredientText } from "./taco/IngredientText";
import { ProgressDots } from "./taco/ProgressDots";
import { TacoVisual } from "./taco/TacoVisual";

/**
 * The home's taco: a 400vh track with a pinned viewport, the five layers
 * arriving as the reader scrolls. The layers, their copy and the drawing live
 * in `./taco`, shared with the /lab/ciudad station.
 */
const TacoBuilder = () => {
  const { ref, progress } = useScrollProgress();

  return (
    <section id="taco">
      <div ref={ref} className="relative h-[400vh]">
        <div className="sticky top-0 h-screen flex items-center overflow-hidden">
          <div className="mx-auto max-w-5xl px-6 w-full">
            {/* Section header */}
            <div className="absolute top-24 left-6 md:left-1/2 md:-translate-x-1/2 md:left-auto md:text-center">
              <span className="section-label">// taco</span>
              <h2 className="text-3xl sm:text-4xl font-bold font-mono mt-2">
                Build Your Taco
              </h2>
            </div>

            {/* Content: taco + text */}
            <div className="flex flex-col md:flex-row items-center gap-10 md:gap-16">
              {/* Taco SVG */}
              <div className="flex-1 flex justify-center">
                <TacoVisual progress={progress} />
              </div>

              {/* Ingredient text */}
              <div className="flex-1">
                <IngredientText progress={progress} />
              </div>
            </div>

            {/* Progress dots */}
            <div className="absolute bottom-12 left-1/2 -translate-x-1/2">
              <ProgressDots progress={progress} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default TacoBuilder;
