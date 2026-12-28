import { cn } from "~/lib/cn";
import { TACO_LAYERS, activeLayerIndex, type TacoLayer } from "./layers";

/** Class names for the three lines of a layer's copy. */
export interface IngredientClasses {
  label: string;
  name: string;
  description: string;
}

/** The default sizes; the taco station passes its own scale. */
const DEFAULT: IngredientClasses = {
  label: "font-mono text-xs text-accent/70 tracking-wider uppercase",
  name: "text-2xl md:text-3xl font-bold font-mono mt-2 text-text-primary",
  description: "mt-4 text-text-secondary text-base leading-relaxed",
};

const Layer = ({
  layer,
  index,
  classes,
}: {
  layer: TacoLayer;
  index: number;
  classes: IngredientClasses;
}) => (
  <>
    <span className={classes.label}>
      {String(index + 1).padStart(2, "0")}. {layer.subtitle}
    </span>
    <h3 className={classes.name}>{layer.name}</h3>
    <p className={classes.description}>{layer.description}</p>
  </>
);

/**
 * The copy for the taco's layers.
 *
 * Driven by scroll, only the active layer shows, the others cross-fading
 * underneath it. With `showAll` every layer is listed in order — what the
 * server renders, and what a reader without JavaScript or with reduced motion
 * gets, so the metaphor is never cut to its last line.
 */
export const IngredientText = ({
  progress,
  showAll = false,
  classes = DEFAULT,
}: {
  progress: number;
  showAll?: boolean;
  classes?: IngredientClasses;
}) => {
  if (showAll) {
    return (
      <ol className="space-y-8">
        {TACO_LAYERS.map((layer, i) => (
          <li key={layer.id}>
            <Layer layer={layer} index={i} classes={classes} />
          </li>
        ))}
      </ol>
    );
  }

  const activeIndex = activeLayerIndex(progress);
  return (
    <div className="relative min-h-[200px]">
      {TACO_LAYERS.map((layer, i) => (
        <div
          key={layer.id}
          className={cn(
            "transition-opacity duration-500",
            i === activeIndex
              ? "opacity-100"
              : "opacity-0 pointer-events-none absolute inset-0",
          )}
        >
          <Layer layer={layer} index={i} classes={classes} />
        </div>
      ))}
    </div>
  );
};
