import { useCallback, useState } from "react";
import { cn } from "~/lib/cn";
import { PreviewCanvas } from "./PreviewCanvas";
import type { Preview } from "./scene";

const CORNERS = [
  "-left-px -top-px border-l border-t",
  "-right-px -top-px border-r border-t",
  "-bottom-px -left-px border-b border-l",
  "-bottom-px -right-px border-b border-r",
];

/**
 * From `deck` up: a project's preview in a frame over the city, beside its
 * card and as tall as it, the two joined by a line. What is inside is out of
 * the flow, so it is the card that sets the height and never the canvas.
 */
export const PreviewFrame = ({
  preview,
  name,
  index,
  total,
}: {
  preview: Preview;
  name: string;
  /** From 1, as the header prints it. */
  index: number;
  total: number;
}) => {
  const [failed, setFailed] = useState(false);
  const fail = useCallback(() => setFailed(true), []);
  if (failed) return null;
  const count = (n: number) => String(n).padStart(2, "0");

  return (
    <div className="legacy-hidden relative min-h-80 border border-accent/35 bg-[#05070a]/94 max-deck:hidden noscript:hidden">
      {CORNERS.map((corner) => (
        <span
          key={corner}
          aria-hidden="true"
          className={cn("absolute h-3.5 w-3.5 border-accent", corner)}
        />
      ))}
      <span
        aria-hidden="true"
        className="absolute right-full top-1/2 h-px w-(--deck-gap) bg-linear-to-r from-accent to-accent/35 before:absolute before:-left-[3px] before:-top-[3px] before:h-[7px] before:w-[7px] before:rounded-full before:bg-accent"
      />
      <div className="absolute inset-0 flex flex-col">
        <p className="flex justify-between gap-4 whitespace-nowrap px-3.5 pt-2.5 font-mono text-[11px] uppercase tracking-[0.1em]">
          <span className="text-accent/90">
            Preview {count(index)} / {count(total)}
          </span>
          <span className="text-text-muted">{name}</span>
        </p>
        <PreviewCanvas
          preview={preview}
          onError={fail}
          className="min-h-0 flex-1"
        />
      </div>
    </div>
  );
};
