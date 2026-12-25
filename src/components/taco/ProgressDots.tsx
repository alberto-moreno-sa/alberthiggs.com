import { cn } from "~/lib/cn";
import { TACO_LAYERS } from "./layers";

/** One dot per layer, lit once the scroll has reached it. */
export const ProgressDots = ({ progress }: { progress: number }) => (
  <div className="flex items-center gap-3">
    {TACO_LAYERS.map((layer) => (
      <div
        key={layer.id}
        className={cn(
          "w-2 h-2 rounded-full transition-all duration-300",
          progress >= layer.threshold ? "bg-accent scale-125" : "bg-border",
        )}
      />
    ))}
  </div>
);
