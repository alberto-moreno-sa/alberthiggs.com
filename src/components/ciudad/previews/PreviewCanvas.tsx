import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "~/hooks/usePrefersReducedMotion";
import { cn } from "~/lib/cn";
import { playPreview } from "./player";
import type { Preview } from "./scene";

/**
 * A preview's loop and the line under it. Under reduced motion it is one
 * picture. If the drawing cannot be fetched, `onError` says so and the frame
 * around it goes: an empty box explains nothing.
 */
export const PreviewCanvas = ({
  preview,
  className,
  onError,
}: {
  preview: Preview;
  className?: string;
  onError: () => void;
}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const still = usePrefersReducedMotion();
  const [what, source] = preview.caption;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    return playPreview(canvas, preview, {
      still,
      onError: (error) => {
        console.warn("[ciudad] Preview unavailable:", error);
        onError();
      },
    });
  }, [preview, still, onError]);

  return (
    <figure className="flex min-h-0 flex-1 flex-col">
      <canvas
        ref={ref}
        role="img"
        aria-label={preview.description}
        className={cn(
          "block w-full transition-opacity duration-500 starting:opacity-0",
          className,
        )}
      />
      {/* A phone has room for one: where it comes from, which is what the
          drawing itself does not say. */}
      <figcaption className="flex justify-between gap-4 whitespace-nowrap px-3.5 pb-2.5 pt-1 font-mono text-[10px] sm:text-[11px]">
        <span className="text-accent/90 max-sm:hidden">{what}</span>
        <span className="text-text-muted">{source}</span>
      </figcaption>
    </figure>
  );
};
