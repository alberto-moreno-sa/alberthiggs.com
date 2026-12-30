import type { ReactNode } from "react";
import { cn } from "~/lib/cn";
import { CORNERS } from "../stations/panel";

/** The line along the top of a frame: what it is, and whose. */
export const FrameLabel = ({
  label,
  name,
}: {
  label: string;
  name: string;
}) => (
  <p className="flex justify-between gap-4 whitespace-nowrap px-3.5 pt-2.5 font-mono text-[11px] uppercase tracking-[0.1em]">
    <span className="text-accent/90">{label}</span>
    <span className="text-text-muted">{name}</span>
  </p>
);

/**
 * From `deck` up: a frame over the city, beside a card and joined to it by a
 * line as long as the gap between the two (`--deck-gap`).
 */
export const DeckFrame = ({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) => (
  <div
    className={cn(
      "relative border border-accent/35 bg-[#05070a]/94 max-deck:hidden",
      className,
    )}
  >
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
    {children}
  </div>
);
